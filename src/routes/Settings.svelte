<script lang="ts">
  import { onMount } from 'svelte';
  import TopBar from '../components/TopBar.svelte';
  import { scrollMemory } from '../lib/ui-memory';
  import { router } from '../lib/router.svelte';
  import ConflictList from '../components/ConflictList.svelte';
  import { settingsStore } from '../lib/settings.svelte';
  import { db } from '../lib/db';
  import { connectivity } from '../lib/connectivity.svelte';
  import { nasBackup, type PhotoFailure } from '../lib/nas.svelte';
  import { backoffMs } from '../lib/nas-diagnostics';
  import { OUTSTANDING_KEY, RECOVERY_COPY, photoRef } from '../lib/photos';
  import { tripDisplayName } from '../lib/trip-shape';
  import { liveQuery } from 'dexie';
  import {
    buildZipBackup,
    importBackup,
    importNote,
    PartialRestoreError,
    readBackupFile,
    type Backup,
    type ImportResult,
  } from '../lib/export';
  import type { PhotoMeta } from '../lib/sync';
  import { downloadBlob } from '../lib/download';
  import { todayIso } from '../lib/sheet';

  const s = settingsStore;
  const version = __APP_VERSION__;

  let persisted = $state<boolean | null>(null);
  let standalone = $state<boolean>(false);
  let canInstall = $state<boolean>(false);
  let deferredPrompt: any = null;

  // A secure (HTTPS) page cannot call an insecure (http://) endpoint.
  // Hidden by default: the field sits on a screen that gets shown and screenshot.
  let showToken = $state(false);
  const nasUrlMixed = $derived(
    location.protocol === 'https:' && /^http:\/\//i.test(s.current.nasUrl.trim()),
  );

  onMount(() => {
    standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true;

    if (navigator.storage?.persisted) {
      void navigator.storage.persisted().then((p) => (persisted = p));
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e;
      canInstall = true;
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  });

  async function requestPersist(): Promise<void> {
    if (navigator.storage?.persist) {
      persisted = await navigator.storage.persist();
    }
  }

  async function install(): Promise<void> {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    canInstall = false;
  }

  // ---- Backup health ----
  const when = (ms: number | null) =>
    ms
      ? new Date(ms).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
      : 'Never';
  let unsynced = $state<number | null>(null);
  let counted = 0;
  async function refreshUnsynced(): Promise<void> {
    const mine = ++counted;
    const n = await nasBackup.unsyncedChanges().catch(() => null);
    if (mine === counted) unsynced = n; // a slow earlier count never lands late
  }
  // Every sync records an attempt, so this recounts after the automatic ones
  // too — most changes are pushed by a sync nothing on this page started.
  $effect(() => {
    void nasBackup.lastAttempt;
    void refreshUnsynced();
  });

  let status = $state('');
  let busy = $state(false);
  async function run(label: string, task: () => Promise<string>): Promise<void> {
    busy = true;
    status = label;
    try {
      status = await task();
    } catch (err) {
      const why = `Failed: ${(err instanceof Error ? err.message : String(err)).replace(/\.$/, '')}.`;
      // Say only what is known: a restore that stopped part-way kept what it
      // had saved, and other tasks speak for themselves.
      status =
        err instanceof PartialRestoreError
          ? `${why} It stopped part-way: ${describe(err.result, false)} Choose the same file again to finish.`
          : why;
    } finally {
      busy = false;
      void refreshUnsynced();
    }
  }

  const syncNow = () => run('Syncing…', async () => (await nasBackup.sync()).message);
  const retryFailed = () =>
    run('Uploading the failed photos…', async () => (await nasBackup.retryFailed()).message);
  const giveUp = (id: string) =>
    confirm(
      `Stop looking for ${photoRef(id)}? It is recorded as deleted on every device. Only a backup file that holds it can bring it back.`,
    ) &&
    run('Updating…', async () =>
      (await nasBackup.giveUpPhoto(id)) === 'held'
        ? `A local copy of ${photoRef(id)} is held, so it is kept.`
        : `${photoRef(id)} is no longer looked for.`,
    );

  // Originals something lists and this device doesn't hold: what a restore or
  // a sync left to come (kept until they arrive or are given up), with what
  // the NAS said of each where it was asked.
  const outstandingQ = liveQuery(async () =>
    Object.values(((await db.kv.get(OUTSTANDING_KEY))?.value ?? {}) as Record<string, PhotoMeta>),
  );
  const recoveredCopies = liveQuery(() =>
    db.kv.where('key').startsWith(RECOVERY_COPY).primaryKeys(),
  );
  const heldPhotos = liveQuery(() => db.photos.toCollection().primaryKeys());
  const notHere = $derived.by(() => {
    const held = new Set($heldPhotos ?? []);
    const queued = new Set(($outstandingQ ?? []).map((m) => m.id));
    const said = nasBackup.missing?.items ?? [];
    const waiting = ($outstandingQ ?? []).filter((m) => !said.some((x) => x.id === m.id));
    return [
      ...said.map((m) => ({
        id: m.id,
        tripId: m.tripId,
        held: held.has(m.id),
        localRecovery: held.has(m.id) && queued.has(m.id),
        canGiveUp: !m.unchecked && !held.has(m.id),
        why: m.unchecked
          ? 'The NAS could not confirm this file. Check again later.'
          : m.damaged
            ? "The NAS has a file for it, but not the original's bytes."
            : 'The NAS has no file for it.',
      })),
      ...waiting.map((m) => ({
        id: m.id,
        tripId: m.tripId,
        held: held.has(m.id),
        localRecovery: held.has(m.id),
        canGiveUp: !held.has(m.id),
        why: held.has(m.id)
          ? 'The local copy is kept. A verified original is still needed.'
          : nasBackup.configured
            ? 'Not on this device yet; every sync looks for it.'
            : 'Not on this device: a backup file that holds it can bring it back.',
      })),
    ];
  });
  const missingHere = $derived(notHere.filter((m) => !m.held).length);
  const heldForRecovery = $derived(notHere.filter((m) => m.localRecovery).length);
  const nasToCheck = $derived(notHere.length - missingHere - heldForRecovery);
  const testConnection = () =>
    run('Testing the connection…', async () => {
      const r = await nasBackup.testConnection();
      return r.ok
        ? 'Connection test passed.'
        : 'Connection test found a problem — see the ✗ above.';
    });

  // The honest one-line state of the backup, never "normal" for a real fault.
  const failedList = $derived(Object.entries(nasBackup.failures).map(([id, f]) => ({ id, ...f })));
  const health = $derived.by((): { tone: 'ok' | 'warn' | 'calm'; text: string } => {
    const a = nasBackup.lastAttempt;
    const n = failedList.length;
    if (nasBackup.running) return { tone: 'calm', text: 'Syncing…' };
    if (!a) return { tone: 'calm', text: 'Not synced from this device yet.' };
    if (!a.ok) {
      const where = when(a.at);
      if (a.unconfirmed || a.kind === 'stale' || a.accepted || a.savedHere)
        return { tone: 'warn', text: `${a.message.replace(/\.?$/, '.')} (${where})` };
      if (a.kind === 'offline' || a.kind === 'unreachable')
        return {
          tone: 'calm',
          text: `Couldn't reach the NAS (${where}). It retries by itself; if you're on the network it should be reachable from, Test connection.`,
        };
      return {
        tone: 'warn',
        text: `Last sync failed (${where}): ${nasBackup.lastError || a.message}`,
      };
    }
    if (n || a.partial || notHere.length)
      return {
        tone: 'warn',
        text: `Partly backed up: data saved ${when(nasBackup.lastSyncAt)}${[
          n ? `; ${n} photo${n === 1 ? '' : 's'} from this device not on the NAS` : '',
          missingHere
            ? `; ${missingHere} original${missingHere === 1 ? '' : 's'} listed but not on this device`
            : '',
          heldForRecovery
            ? `; ${heldForRecovery} held original${heldForRecovery === 1 ? '' : 's'} awaiting recovery`
            : '',
          nasToCheck ? `; ${nasToCheck} NAS file${nasToCheck === 1 ? '' : 's'} to check` : '',
        ].join('')}.`,
      };
    return { tone: 'ok', text: `Backed up ${when(a.at)}.` };
  });
  const nextTry = (f: PhotoFailure) => {
    const at = f.lastAt + backoffMs(f.attempts);
    return at <= Date.now() ? 'on the next sync' : `after ${when(at)}`;
  };
  const tripsQ = liveQuery(() => db.trips.toArray());
  const citiesQ = liveQuery(() => db.cities.toArray());
  const tripName = (tripId: string) => {
    const t = ($tripsQ ?? []).find((x) => x.id === tripId);
    return t
      ? tripDisplayName(
          t,
          ($citiesQ ?? []).filter((c) => c.tripId === tripId),
        )
      : 'a trip';
  };
  const checkNas = () =>
    run(
      'Checking the NAS copy…',
      async () =>
        (await nasBackup.check((d, t) => (status = `Checking photos on the NAS… ${d}/${t}`)))
          .message,
    );
  const downloadFull = () =>
    run('Preparing backup…', async () => {
      const damaged: PhotoMeta[] = [];
      const absent: PhotoMeta[] = [];
      let unverified = 0;
      const blob = await buildZipBackup(
        (d, t) => (status = `Preparing backup… ${d}/${t} files`),
        (m) => damaged.push(m),
        (m) => absent.push(m),
        () => unverified++,
      );
      downloadBlob(`systema-backup-${todayIso()}.zip`, blob);
      await nasBackup.recordFileBackup(damaged.length + absent.length);
      const named = (ms: PhotoMeta[]) =>
        ms.map((m) => `${photoRef(m.id)} (${tripName(m.tripId)})`).join(', ');
      return `${
        damaged.length || absent.length
          ? `Backup ready, without every original (${(blob.size / 1e6).toFixed(1)} MB).`
          : `Backup ready (${(blob.size / 1e6).toFixed(1)} MB).`
      } Save it in Files, somewhere off this device.${unverified ? ` ${unverified} original(s) could not be verified against a digest.` : ''}${
        damaged.length
          ? ` ${damaged.length} photo(s) on this device no longer match what was saved, and were left out: ${named(damaged)}. A copy on the NAS or another device may still be good.`
          : ''
      }${
        absent.length
          ? ` ${absent.length} original(s) it lists are not on this device, so it holds only their records: ${named(absent)}.`
          : ''
      }`;
    });

  // ---- Restore from a file: check it, show what it would add, then confirm ----
  // Raw state: the backup must reach IndexedDB as plain data, not a proxy.
  let pending = $state.raw<{ backup: Backup; files: Map<string, Blob> } | null>(null);
  // Off by default: a restore adds, and only says otherwise when asked to.
  let fillEmpty = $state(false);
  // Every record kind the restore can add has to count here: one left out and
  // a backup holding only that kind would read as "already on this device"
  // and write nothing.
  const changes = (r: ImportResult) =>
    r.trips +
    r.cities +
    r.stops +
    r.expenses +
    r.moments +
    r.opportunities +
    r.photos +
    r.links +
    r.strongerIdentities +
    r.decisions +
    r.filled;
  const describe = (r: ImportResult, preview: boolean) =>
    changes(r) === 0
      ? `No new records ${preview ? 'to add' : 'added'}.${importNote(r)}`
      : `${preview ? 'This backup would add' : 'Added'} ${r.trips} trip(s), ${r.cities ? `${r.cities} leg(s), ` : ''}${r.stops} stop(s), ${r.expenses} expense(s), ${r.moments ? `${r.moments} moment(s), ` : ''}${r.opportunities ? `${r.opportunities} destination(s) considered, ` : ''}${r.photos} photo(s)${r.links ? `, ${r.links} document link(s)` : ''}.${importNote(r)}`;

  function inspect(file: Blob): Promise<void> {
    pending = null;
    return run('Checking the backup…', async () => {
      const read = await readBackupFile(
        file,
        (d, t) => (status = `Checking the backup… ${d}/${t}`),
      );
      const preview = await importBackup(read.backup, read.files, { dryRun: true, fillEmpty });
      // A NAS snapshot can hold nothing new but the originals it lists: those
      // are worth restoring too, from the NAS.
      const wanted = preview.outstanding;
      if (changes(preview) || wanted.length) pending = read;
      return `Backup checked: ${preview.damagedPhotos ? 'the records are intact, some photo files are not' : preview.unverifiedPhotos || preview.missingPhotos || wanted.length ? 'records checked' : 'intact'}. ${describe(preview, true)}${wanted.length ? ` ${wanted.length} photo(s) it lists are not on this device and not in it whole: they stay listed, and can be fetched from the NAS.` : ''}`;
    });
  }

  const confirmImport = () =>
    run('Restoring…', async () => {
      const { backup, files } = pending!;
      const r = await importBackup(backup, files, { fillEmpty });
      pending = null;
      // What the restore could not store itself — a NAS snapshot carries
      // photo records without their files — it has already remembered: fetch
      // those now where the NAS is in reach. A trip just restored gets all of
      // its photos back; on one already here, a photo deleted on purpose
      // stays deleted.
      const metas = r.outstanding;
      if (metas.length && !(nasBackup.configured && navigator.onLine))
        return `${describe(r, false)} ${metas.length} photo(s) it lists are not on this device: they are remembered, and ${nasBackup.configured ? 'come down on the next sync with the NAS' : 'a backup file that holds them can still bring them back'}.`;
      // The records are in by now, whatever happens to the files.
      const got = metas.length
        ? await nasBackup.restorePhotos(metas)
        : { fetched: 0, unproven: 0, missing: [] };
      const missing =
        nasBackup.missing?.items.filter((item) => got.missing.some((m) => m.id === item.id)) ?? [];
      const damaged = missing.filter((m) => m.damaged).length;
      const unchecked = missing.filter((m) => m.unchecked).length;
      const absent = missing.length - damaged - unchecked;
      return `${describe(r, false)}${got.fetched ? ` ${got.fetched} photo(s) fetched from the NAS.` : ''}${got.unproven ? ` ${got.unproven} photo(s) fetched from the NAS without a verified digest.` : ''}${absent ? ` ${absent} photo(s) this backup lists are absent from the NAS.` : ''}${damaged ? ` ${damaged} photo(s) on the NAS do not match the recorded originals.` : ''}${unchecked ? ` ${unchecked} photo(s) could not be verified and are still awaiting recovery.` : ''}${got.stopped ? ` Fetching its photos from the NAS stopped (${got.stopped}). What arrived is kept; the rest are remembered, and come down on the next sync.` : ''}`;
    });

  async function onImportFile(e: Event): Promise<void> {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) await inspect(file);
  }

  async function pasteImport(): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) status = 'Clipboard is empty.';
      else await inspect(new Blob([text]));
    } catch {
      status = 'Could not read the clipboard — use the file import instead.';
    }
  }
</script>

<div class="screen-frame">
  <TopBar title="Settings" onBack={() => router.back('/')} />

  <div class="screen-body" use:scrollMemory={router.path}>
    <ConflictList />

    <div class="card" id="backup">
      <h2 class="section-title">Backup</h2>
      {#if nasBackup.configured}
        <p class="backup-state backup-state--{health.tone}">{health.text}</p>
        <div class="status-row">
          <span class="status-key">Last attempt</span>
          <span class="status-val"
            >{nasBackup.lastAttempt
              ? `${when(nasBackup.lastAttempt.at)} · ${nasBackup.lastAttempt.ok ? (nasBackup.lastAttempt.partial ? 'partly backed up' : 'backed up') : 'failed'}`
              : 'Never'}</span
          >
        </div>
        <div class="status-row">
          <span class="status-key">Last success</span>
          <span class="status-val">{when(nasBackup.lastSyncAt ?? nasBackup.lastDataAt)}</span>
        </div>
        <div class="status-row">
          <span class="status-key">Changes not on the NAS yet</span>
          <span class="status-val">{nasBackup.running ? '…' : (unsynced ?? '—')}</span>
        </div>
        <div class="status-row">
          <span class="status-key">Photos on the NAS</span>
          <span class="status-val"
            >{nasBackup.photosBacked}/{nasBackup.photosTotal}{nasBackup.progress
              ? ` · uploading ${nasBackup.progress.done}/${nasBackup.progress.total}`
              : ''}</span
          >
        </div>
        {#if failedList.length}
          <details class="backup-list" open>
            <summary>
              {failedList.length} photo{failedList.length > 1 ? 's' : ''} from this device not uploaded
            </summary>
            {#each failedList as f (f.id)}
              <div class="backup-item">
                <span class="backup-item-head"
                  >{photoRef(f.id)} · {tripName(f.tripId)} · {(f.bytes / 1e6).toFixed(1)} MB</span
                >
                <span class="hint">{f.error}</span>
                <span class="hint">Tried {f.attempts}×; next automatic try {nextTry(f)}.</span>
              </div>
            {/each}
          </details>
        {/if}
      {:else}
        <p class="hint">
          NAS sync isn't set up on this device — download a backup file regularly, or set it up
          below.
        </p>
      {/if}
      {#if $recoveredCopies?.length}
        <details>
          <summary>Previous copies kept after photo recovery</summary>
          {#each $recoveredCopies as key (key)}
            <button
              class="btn btn--ghost btn--sm"
              onclick={async () => {
                const saved = await db.kv.get(key);
                if (saved?.value instanceof Blob)
                  downloadBlob(
                    `previous-${photoRef(key.slice(RECOVERY_COPY.length).split(':')[0])}.bin`,
                    saved.value,
                  );
              }}
              >Save previous copy of {photoRef(
                key.slice(RECOVERY_COPY.length).split(':')[0],
              )}</button
            >
          {/each}
        </details>
      {/if}
      {#if notHere.length}
        <details class="backup-list">
          <summary>
            {#if missingHere}
              {missingHere} photo{missingHere === 1 ? '' : 's'} listed but not here yet
            {/if}
            {#if heldForRecovery}
              {missingHere ? ' · ' : ''}{heldForRecovery}
              held original{heldForRecovery === 1 ? '' : 's'} awaiting recovery
            {/if}
            {#if nasToCheck}
              {missingHere || heldForRecovery ? ' · ' : ''}{nasToCheck}
              NAS file{nasToCheck === 1 ? '' : 's'} to check
            {/if}
          </summary>
          <p class="hint">
            {nasBackup.missing ? `Last looked for ${when(nasBackup.missing.at)}. ` : ''}They stay
            listed until recovered or deliberately given up. If you still have the device that took
            them, check it. A backup file with the originals can also bring them back.
          </p>
          {#each notHere as m (m.id)}
            <div class="backup-item">
              <span class="backup-item-head">{photoRef(m.id)} · {tripName(m.tripId)}</span>
              <span class="hint">{m.why}</span>
              {#if m.canGiveUp}
                <button
                  class="btn btn--ghost btn--sm"
                  disabled={busy || nasBackup.running}
                  onclick={() => giveUp(m.id)}>Stop looking for {photoRef(m.id)}</button
                >
              {/if}
            </div>
          {/each}
        </details>
      {/if}
      <div class="status-row">
        <span class="status-key">Last backup file</span>
        <span class="status-val"
          >{when(nasBackup.lastFileBackupAt)}{nasBackup.lastFileBackupAt &&
          nasBackup.fileBackupLeftOut
            ? ` · ${nasBackup.fileBackupLeftOut} original${nasBackup.fileBackupLeftOut === 1 ? '' : 's'} not in it`
            : ''}</span
        >
      </div>
      <div class="cluster cluster--wrap">
        {#if nasBackup.configured}
          <button class="btn btn--primary" onclick={syncNow} disabled={busy || nasBackup.running}>
            {nasBackup.running ? 'Syncing…' : 'Sync now'}
          </button>
          {#if failedList.length}
            <button
              class="btn btn--ghost"
              onclick={retryFailed}
              disabled={busy || nasBackup.running}>Retry failed only</button
            >
          {/if}
          <button class="btn btn--ghost" onclick={testConnection} disabled={busy}
            >Test connection</button
          >
          <button class="btn btn--ghost" onclick={checkNas} disabled={busy}>Check NAS copy</button>
        {/if}
        <button class="btn btn--ghost" onclick={downloadFull} disabled={busy}>
          Download full backup (.zip)
        </button>
      </div>
      {#if nasBackup.lastTest && nasBackup.configured}
        <div class="checks" aria-label="Connection test">
          <span class="hint">Connection test, {when(nasBackup.lastTest.at)}:</span>
          {#each nasBackup.lastTest.checks as c (c.label)}
            <div class="check-line" class:check-line--bad={!c.ok}>
              <span class="check-mark" aria-hidden="true">{c.ok ? '✓' : '✗'}</span>
              <span><strong>{c.label}.</strong> {c.detail}</span>
            </div>
          {/each}
        </div>
      {/if}
      {#if status}<p class="hint hint--ok" role="status">{status}</p>{/if}
    </div>

    <div class="card">
      <h2 class="section-title">Restore from a backup file</h2>
      <p class="hint">
        Pick a backup (.zip, or a .json from an older version). It's checked first and nothing is
        written until you confirm. Restoring only adds what this device doesn't have — it never
        replaces anything here.
      </p>
      <label class="btn btn--ghost" class:btn--disabled={busy}>
        Choose backup file
        <input
          type="file"
          accept=".zip,.json,application/zip,application/json"
          hidden
          onchange={onImportFile}
          disabled={busy}
        />
      </label>
      <button class="btn btn--ghost" onclick={pasteImport} disabled={busy}>
        Paste a .json backup from the clipboard
      </button>
      <label class="switch">
        <input type="checkbox" bind:checked={fillEmpty} disabled={busy || !!pending} />
        <span class="hint">
          Also fill in blank fields on records I already have — a reconstructed journal, say.
          Anything already filled in here is left alone.
        </span>
      </label>
      {#if pending}
        <button class="btn btn--primary" onclick={confirmImport} disabled={busy}>
          Restore these records
        </button>
      {/if}
    </div>

    <div class="card">
      <h2 class="section-title">NAS sync</h2>
      <p class="hint">
        Keeps this device and your other devices in step through a NAS you host, and backs
        everything up there: a snapshot after changes, each photo once. Edits from two devices
        combine; if the same thing was changed on both, the newer edit is kept and the other is
        listed above for you to choose. Setup:
        <a
          href="https://github.com/ethan-ghoreishi/systema/blob/main/docs/nas-backup-setup.md"
          target="_blank"
          rel="noreferrer">docs/nas-backup-setup.md</a
        >.
      </p>

      <div>
        <label class="label" for="nas-url">Backup receiver URL</label>
        <input
          id="nas-url"
          class="field"
          class:field--warn={nasUrlMixed}
          type="url"
          inputmode="url"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          placeholder="https://your-nas.synology.me/systema-backup.php"
          bind:value={s.current.nasUrl}
        />
        {#if nasUrlMixed}
          <p class="hint hint--warn">
            This app runs over HTTPS, so it can only call an <strong>https://</strong> address with
            a valid certificate — a plain <code>http://192.168.x.x</code> URL is blocked by the
            browser (mixed content), even on home wifi. If your ISP blocks inbound (so
            <code>synology.me</code> won't load), the robust fix is Tailscale — see the setup guide.
          </p>
        {/if}
      </div>

      <div>
        <label class="label" for="nas-token">Backup token</label>
        <div class="cluster cluster--mid">
          <input
            id="nas-token"
            class="field grow"
            type={showToken ? 'text' : 'password'}
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="Same value as $TOKEN in the receiver"
            bind:value={s.current.nasToken}
          />
          <button
            class="btn btn--ghost btn--sm"
            type="button"
            aria-pressed={showToken}
            onclick={() => (showToken = !showToken)}>{showToken ? 'Hide' : 'Show'}</button
          >
        </div>
        <p class="hint">
          Kept on this device only. It is sent to the receiver in a request header, so it stays out
          of the NAS's access log (receivers before version 3 still take it in the URL).
        </p>
      </div>

      <div class="save-bar">
        <button class="btn btn--primary" onclick={() => s.save()} disabled={s.saving}>
          {s.saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>

    <div class="card">
      <h2 class="section-title">App &amp; storage</h2>

      <div class="status-row">
        <span class="status-key">Connection</span>
        <span class="status-val">{connectivity.online ? 'Online' : 'Offline'}</span>
      </div>
      <div class="status-row">
        <span class="status-key">Installed</span>
        <span class="status-val">{standalone ? 'Yes — running as an app' : 'Not yet'}</span>
      </div>
      <div class="status-row">
        <span class="status-key">Persistent storage</span>
        <span class="status-val">
          {persisted === null ? 'Unknown' : persisted ? 'Granted' : 'Not granted'}
        </span>
      </div>

      {#if persisted === false}
        <button class="btn btn--ghost" onclick={requestPersist}>Request persistent storage</button>
        <p class="hint">Helps stop the browser evicting your local data under storage pressure.</p>
      {/if}

      {#if canInstall}
        <button class="btn btn--ghost" onclick={install}>Install app</button>
      {:else if !standalone}
        <p class="hint">
          To install on iPhone: tap the Share icon in Safari, then “Add to Home Screen”.
        </p>
      {/if}

      <div class="status-row">
        <span class="status-key">Version</span>
        <span class="status-val">{version}</span>
      </div>
    </div>
  </div>
</div>
