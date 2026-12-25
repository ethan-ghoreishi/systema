import type { BrowserContext, Page, Route } from '@playwright/test';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * An in-test NAS receiver, faithful to nas/systema-backup.php: snapshots are
 * files named by second (a same-second push overwrites), `latest` is the
 * highest name, 60 are kept, photos are write-once by id, 404 when missing.
 * Shared by several browser contexts, it lets two "devices" sync for real.
 */
export class FakeNas {
  files = new Map<string, string>();
  photos = new Map<string, Buffer>();
  second = Date.UTC(2026, 9, 1, 9, 0, 0) / 1000;
  /** Advance the receiver clock one second per snapshot (false: collide). */
  advance = true;
  dataPosts = 0;
  photoPosts = 0;
  /** Fail photo uploads once this many have been stored (simulated outage). */
  failPhotoPostsAfter = Infinity;
  /** Photos that always fail, with the HTTP status to answer. */
  failPhotos = new Map<string, number>();
  /** Bodies above this arrive empty, as PHP does past post_max_size. */
  maxBody = Infinity;
  /**
   * 1 = the original receiver (no listing, no hashes); 2 = adds both; 3 = also
   * takes the token in the X-Systema-Token header, 4 = refuses the token it
   * ships with. Below 3 the header is refused, as an un-updated receiver
   * refuses it.
   */
  version: 1 | 2 | 3 | 4 = 4;
  /** Requests whose token arrived in the URL rather than the header. */
  tokenInUrl = 0;
  /** Pushes refused because the NAS had moved on. */
  staleRefusals = 0;
  /** No answer at all (NAS asleep, away from home). */
  unreachable = false;
  /**
   * Bodies above this get the connection cut mid-upload — what a proxy limit
   * (or PHP printing a warning before its headers) looks like to a browser.
   */
  cutOffAbove = Infinity;
  latestOverride: { status: number; body: string } | null = null;
  /** A stored photo's size and digest can't be had just now (HTTP 503). */
  metaDown = false;
  /** The bytes to answer a photo download with, in place of the stored ones. */
  serve = new Map<string, Buffer>();
  /** Store the next data push, then go out of reach instead of replying. */
  loseDataReply = false;
  /** Refuse every push as stale, however fresh it is. */
  alwaysStale = false;
  /** Refuse data pushes in the receiver's own words, writing nothing (HTTP status, error). */
  refuseData: { status: number; error: string } | null = null;

  handle = async (route: Route) => {
    if (this.unreachable) return route.abort('failed');
    const req = route.request();
    const url = new URL(req.url());
    // Like the NAS's web server: anything but the receiver is a page without
    // the receiver's CORS headers.
    if (url.pathname !== '/systema-backup.php')
      return route.fulfill({ status: 404, contentType: 'text/html', body: '<h1>404</h1>' });
    const kind = url.searchParams.get('kind');
    const id = url.searchParams.get('id') ?? '';
    const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      // Before version 3 the receiver doesn't allow the token header, so the
      // browser blocks any request carrying it — as it does for a real NAS
      // still running the older file.
      'Access-Control-Allow-Headers':
        this.version >= 3 ? 'Content-Type, X-Systema-Token' : 'Content-Type',
    };
    const json = (status: number, obj: unknown) =>
      route.fulfill({
        status,
        headers: cors,
        contentType: 'application/json',
        body: JSON.stringify(obj),
      });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (req.method() === 'GET' && !kind)
      return json(200, {
        ok: true,
        service: 'systema-backup',
        ...(this.version > 1 ? { version: this.version, maxBody: 0, writable: true } : {}),
      });
    const header = this.version >= 3 ? (await req.allHeaders())['x-systema-token'] : undefined;
    if (!header && url.searchParams.get('token') === 'synthetic') this.tokenInUrl += 1;
    if ((header ?? url.searchParams.get('token')) !== 'synthetic')
      return json(403, { ok: false, error: 'bad token' });

    if (req.method() === 'GET') {
      if (kind === 'latest') {
        if (this.latestOverride)
          return route.fulfill({
            ...this.latestOverride,
            headers: cors,
            contentType: 'application/json',
          });
        const name = [...this.files.keys()].sort().at(-1);
        if (!name)
          return url.searchParams.get('empty') === 'ok' && this.version >= 3
            ? json(200, { ok: false, empty: true, error: 'no snapshots yet' })
            : json(404, { ok: false, error: 'no snapshots yet' });
        return route.fulfill({
          headers: cors,
          contentType: 'application/json',
          body: this.files.get(name),
        });
      }
      if (kind === 'photos' && this.version >= 2)
        return json(200, {
          ok: true,
          photos: [...this.photos].map(([pid, b]) => ({ id: pid, ext: 'png', bytes: b.length })),
        });
      const photo = this.serve.get(id) ?? this.photos.get(id);
      if (kind === 'photo' && photo && url.searchParams.get('meta') === '1' && this.version >= 2)
        return this.metaDown
          ? json(503, { ok: false, error: 'busy' })
          : json(200, { ok: true, bytes: photo.length, sha256: sha(photo) });
      if (kind === 'photo' && photo)
        return route.fulfill({ headers: cors, contentType: 'image/png', body: photo });
      return json(404, { ok: false, error: 'not found' });
    }

    let body = req.postDataBuffer() ?? Buffer.alloc(0);
    if (body.length > this.cutOffAbove) return route.abort('connectionreset');
    if (body.length > this.maxBody) {
      if (this.version >= 2) return json(413, { ok: false, error: 'larger than post_max_size' });
      body = Buffer.alloc(0); // PHP drops it before the script runs
    }
    if (!body.length) return json(400, { ok: false, error: 'empty body' });
    if (kind === 'probe' && this.version >= 2) return json(200, { ok: true, bytes: body.length });
    if (kind === 'data') {
      let snapshot: any;
      try {
        snapshot = JSON.parse(body.toString());
      } catch {
        return json(400, { ok: false, error: 'not JSON' });
      }
      // Compare and swap, as the version 3 receiver does: a push whose parent
      // is no longer the newest snapshot here is refused, so the newest one is
      // never missing another device's work.
      const parent = url.searchParams.get('parent') ?? '';
      if (this.refuseData)
        return json(this.refuseData.status, { ok: false, error: this.refuseData.error });
      if (this.alwaysStale) {
        this.staleRefusals += 1;
        return json(200, { ok: false, stale: true, error: 'a newer snapshot is already here' });
      }
      if (this.version >= 3 && parent) {
        const newest = [...this.files.keys()].sort().at(-1);
        const current = newest ? (JSON.parse(this.files.get(newest)!).sync?.id ?? '') : '';
        const expected = parent === 'none' ? '' : parent;
        const known = parent === 'none' ? !!newest : current !== '';
        if (known && current !== expected) {
          this.staleRefusals += 1;
          // 200, as the receiver does: an error body can be replaced by a
          // proxy before the app ever sees it.
          return json(200, { ok: false, stale: true, error: 'a newer snapshot is already here' });
        }
      }
      // Version 4 refuses a push that leaves out an original the newest
      // snapshot lists without recording it as deleted.
      const newest = [...this.files.keys()].sort().at(-1);
      if (this.version >= 4 && newest) {
        const ids = (s: any) =>
          new Set<string>([
            ...(s.photosMeta ?? []).map((m: any) => m.id),
            ...(s.photos ?? []).map((p: any) => p.meta.id),
          ]);
        const kept = ids(snapshot);
        for (const r of snapshot.settings ?? [])
          if (String(r.key).startsWith('deleted-photo:'))
            kept.add(r.key.slice('deleted-photo:'.length));
        const dropped = [...ids(JSON.parse(this.files.get(newest)!))].filter((i) => !kept.has(i));
        if (dropped.length)
          return json(200, {
            ok: false,
            error: `nothing was stored: this push leaves out ${dropped.length} original(s) the NAS lists. If this device runs an older systema, update it, then sync again`,
          });
      }
      if (this.advance) this.second += 1;
      const stamp = new Date(this.second * 1000).toISOString().replace(/[-:]/g, '').slice(0, 15);
      const name = `systema-data-${stamp.replace('T', '-')}.json`;
      this.files.set(name, body.toString());
      for (const old of [...this.files.keys()].sort().slice(0, Math.max(0, this.files.size - 60)))
        this.files.delete(old);
      this.dataPosts += 1;
      if (this.loseDataReply) {
        this.loseDataReply = false;
        this.unreachable = true;
        return route.abort('connectionreset');
      }
      return json(200, { ok: true, stored: name });
    }
    if (kind === 'photo') {
      if (this.failPhotos.has(id))
        return json(this.failPhotos.get(id)!, { ok: false, error: 'write failed' });
      if (this.photos.size >= this.failPhotoPostsAfter)
        return json(500, { ok: false, error: 'write failed' });
      this.photoPosts += 1;
      const existing = this.photos.get(id);
      if (existing && url.searchParams.get('replace') !== '1')
        return json(
          200,
          this.version >= 2
            ? { ok: true, existed: true, bytes: existing.length, sha256: sha(existing) }
            : { ok: true },
        );
      this.photos.set(id, body);
      return json(
        200,
        this.version >= 2 ? { ok: true, bytes: body.length, sha256: sha(body) } : { ok: true },
      );
    }
    return json(400, { ok: false, error: 'unknown kind' });
  };

  latest(): any {
    const name = [...this.files.keys()].sort().at(-1);
    return name ? JSON.parse(this.files.get(name)!) : null;
  }
}

/** A fresh "device": its own browser context (own IndexedDB) wired to the NAS. */
export async function device(
  makeContext: () => Promise<BrowserContext>,
  nas: FakeNas | { url: string },
  /** Another origin's app (the previous release); the one under test by default. */
  origin = '',
): Promise<Page> {
  const context = await makeContext();
  if (nas instanceof FakeNas) await context.route('https://nas.test/**', nas.handle);
  const nasUrl = nas instanceof FakeNas ? 'https://nas.test/systema-backup.php' : nas.url;
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(`${origin}/`);
  await page.evaluate(async (nasUrl) => {
    const paths = [
      '/src/lib/db.ts',
      '/src/lib/trips.ts',
      '/src/lib/stops.ts',
      '/src/lib/photos.ts',
      '/src/lib/expenses.ts',
      '/src/lib/moments.ts',
      '/src/lib/export.ts',
      '/src/lib/nas.svelte.ts',
      '/src/lib/settings.svelte.ts',
      // Not in the previous release.
      '/src/lib/attachments.ts',
    ];
    const mods = await Promise.all(
      paths.map((p) => import(/* @vite-ignore */ p).catch(() => ({}))),
    );
    const m = Object.assign({}, ...mods);
    m.settingsStore.current = { nasUrl, nasToken: 'synthetic' };
    // Tests drive every sync explicitly; no debounced background syncs.
    m.nasBackup.schedule = () => {};
    m.nasBackup.retryDelays = [0, 0];
    (window as any).m = m;
  }, nasUrl);
  return page;
}

/** Run one sync on a device and return its outcome message. */
export async function sync(page: Page): Promise<{ ok: boolean; message: string }> {
  return page.evaluate(() => (window as any).m.nasBackup.sync());
}

/**
 * A real nas/systema-backup.php, one receiver folder per call, when a PHP
 * server is running (CI): SYSTEMA_PHP_URL serves SYSTEMA_PHP_ROOT.
 */
export function phpReceiver(
  receiver = 'nas/systema-backup.php',
  /** Another token (or none: as shipped), and another place to keep things. */
  over: { token?: string; base?: string } = { token: 'synthetic' },
): { url: string; dir: string } | null {
  const root = process.env.SYSTEMA_PHP_ROOT;
  const base = process.env.SYSTEMA_PHP_URL;
  if (!root || !base) return null;
  const name = `r${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  let php = readFileSync(receiver, 'utf8');
  // Whatever placeholder the receiver version ships with (the frozen ones keep theirs).
  if (over.token !== undefined)
    php = php.replace(/^\$TOKEN = '[^']*';$/m, () => `$TOKEN = '${over.token}';`);
  if (over.base !== undefined)
    php = php.replace(/^\$BASE = .*;$/m, () => `$BASE = '${over.base}';`);
  writeFileSync(join(dir, 'systema-backup.php'), php);
  return { url: `${base}/${name}/systema-backup.php`, dir };
}

/** The release this version replaces, as it was published. */
const PRIOR = '2910caea3f83859d420b61f11f22c734efa72386';

/**
 * The previous release itself, running from its own source: the reader and
 * writer a phone still has for days after an update ships. Null where the
 * history isn't there to take it from (a shallow checkout).
 */
export async function priorRelease(
  revision = PRIOR,
): Promise<{ url: string; close: () => void } | null> {
  const dir = mkdtempSync(join(tmpdir(), 'systema-prior-'));
  try {
    execFileSync('git', ['cat-file', '-e', `${revision}^{commit}`], { stdio: 'ignore' });
    const tar = execFileSync('git', ['archive', revision], { maxBuffer: 64e6 });
    execFileSync('tar', ['-x', '-C', dir], { input: tar });
  } catch {
    return null;
  }
  symlinkSync(join(process.cwd(), 'node_modules'), join(dir, 'node_modules'));
  // Its own dependency cache, so it never disturbs the server under test.
  writeFileSync(
    join(dir, 'prior.config.mjs'),
    `import { mergeConfig } from 'vite';
import base from './vite.config.ts';
export default (env) => mergeConfig(base(env), {
  cacheDir: './.vite-prior',
  server: { port: 0, host: '127.0.0.1', hmr: false, fs: { strict: false } },
});
`,
  );
  // The server itself, not a shell around it, so closing it leaves nothing behind.
  const vite = join(dir, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(process.execPath, [vite, '--config', 'prior.config.mjs'], {
    cwd: dir,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' }, // the address is read from its output
  });
  const url = await new Promise<string>((resolve, reject) => {
    let out = '';
    const seen = (b: Buffer) => {
      out += b.toString();
      const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (m) resolve(m[0]);
    };
    child.stdout.on('data', seen);
    child.stderr.on('data', seen);
    child.on('exit', () => reject(new Error(`The previous release did not start: ${out}`)));
    setTimeout(() => reject(new Error(`The previous release did not start: ${out}`)), 60_000);
  });
  return { url, close: () => void child.kill() };
}
