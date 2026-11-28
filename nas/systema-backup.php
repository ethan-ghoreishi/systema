<?php
/**
 * systema backup receiver — runs on the Synology (Web Station + PHP).
 *
 * Accepts two kinds of POST from the systema PWA and writes ONLY inside its
 * own backup folder next to this file:
 *   ?kind=data   body = full JSON snapshot  -> systema-backups/data/…json
 *   ?kind=photo  body = one image blob      -> systema-backups/photos/<id>.<ext>
 *
 * A data push says which snapshot it was merged from (?parent=). If the NAS
 * has a newer one the push is refused — "stale", nothing written — and the app
 * merges again, so the newest snapshot here is never one that is missing
 * another device's work. An app that sends no parent is allowed through
 * unchecked. A push that leaves out an original the newest snapshot lists,
 * without recording it as deleted, is refused too: it would make the NAS
 * forget that original.
 *
 * Photos are idempotent (same id never written twice, unless the app asks to
 * replace a copy whose size or SHA-256 doesn't match the original). Every
 * photo reply carries the stored file's size and SHA-256, so the app verifies
 * what landed before it counts a photo as backed up. Data snapshots are
 * pruned to the most recent $KEEP_DATA files plus the newest one of each of
 * the last $KEEP_DAYS days, so older states stay recoverable. Every file is
 * written to a temporary name and renamed into place, so a half-written file
 * is never served. Nothing is ever read or deleted outside this folder.
 *
 * Diagnostics (used by the app's Test connection):
 *   GET  (no kind)        version, upload size limit, whether the folder is
 *                         writable and a token has been set; writes nothing
 *   POST ?kind=probe      echoes the size it received, writes nothing
 *   GET  ?kind=photos     every stored photo's id and size (the remote manifest)
 *   GET  ?kind=photo&meta=1  one stored photo's size and SHA-256
 * A POST larger than PHP's post_max_size: where PHP drops the body it is
 * reported as HTTP 413 with the limit, not as a mysterious empty body. Keep
 * display_errors off (see docs/nas-backup-setup.md).
 *
 * The token is read from the X-Systema-Token header, or from ?token= for app
 * versions that still send it there. Keeping it out of the URL keeps it out of
 * the web server's access log.
 *
 * SETUP: set $TOKEN to a long random string, and enter the same value in
 * systema -> Settings -> NAS sync. Until it is changed every request but the
 * version check is refused. See docs/nas-backup-setup.md.
 */

$TOKEN = 'CHANGE ME: a long random string';
$KEEP_DATA = 60; // most recent data snapshots to keep
$KEEP_DAYS = 90; // plus the newest snapshot of each of this many days
// Where everything is kept. Beside this file is inside the web root, so the web
// server — not this script and not the token — decides whether its files can
// be fetched directly. A folder outside every web root cannot be, e.g.
//   $BASE = '/volume1/systema-private/systema-backups';
// Moving there and back is moving the folder and changing this line; see
// docs/nas-backup-setup.md, which also says how to check which one you have.
$BASE = __DIR__ . '/systema-backups';
$VERSION = 4;

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
// X-Systema-Token: the app sends the token in this header instead of the URL
// from version 3 on, so it stays out of the web server's access log. The
// preflight that costs is cached for a day.
header('Access-Control-Allow-Headers: Content-Type, X-Systema-Token');
header('Access-Control-Max-Age: 86400');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { // CORS preflight
  http_response_code(204);
  exit;
}

/** Write via a temporary file and rename: readers never see a partial file. */
function write_atomic($file, $body) {
  $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (file_put_contents($tmp, $body) === false) {
    return false;
  }
  if (!rename($tmp, $file)) {
    @unlink($tmp);
    return false;
  }
  return true;
}

function reply($code, $payload) {
  http_response_code($code);
  echo json_encode($payload);
  exit;
}

/** php.ini sizes like "8M" in bytes. */
function ini_bytes($key) {
  $v = trim((string) ini_get($key));
  if ($v === '') {
    return 0;
  }
  $n = (float) $v;
  switch (strtoupper(substr($v, -1))) {
    case 'G': $n *= 1024;
    case 'M': $n *= 1024;
    case 'K': $n *= 1024;
  }
  return (int) $n;
}

/**
 * Whether this copy has been given a token of its own. The one it ships with
 * is in a public repository, so anybody who has read it would be let in: until
 * it is changed, nothing but the version check below answers.
 */
function token_set($token) {
  return trim($token) !== '' && !in_array($token, [
    'CHANGE ME: a long random string',
    'CHANGE-ME-to-a-long-random-string', // as earlier versions shipped it
  ], true);
}

/**
 * The token, from the X-Systema-Token header (current app) or the ?token=
 * query (older app versions, which must keep working).
 */
function token_ok($token) {
  $sent = $_SERVER['HTTP_X_SYSTEMA_TOKEN'] ?? $_GET['token'] ?? '';
  return token_set($token) && is_string($sent) && hash_equals($token, $sent);
}

/**
 * Keep the backup folder from being served as static files: the receiver's
 * token guards this script, not the web root it sits in. Apache honours
 * .htaccess; on nginx (Web Station's default) these stop a directory listing
 * only — see docs/nas-backup-setup.md for the one-line nginx rule.
 */
function protect_folder($dir) {
  if (!is_dir($dir)) {
    return;
  }
  if (!file_exists($dir . '/.htaccess')) {
    @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
  }
  if (!file_exists($dir . '/index.html')) {
    @file_put_contents($dir . '/index.html', '');
  }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $kind = $_GET['kind'] ?? '';
  if ($kind === '') {
    // Open to anyone who can reach this address, so it says nothing about what
    // is stored and touches nothing: the folder is made by the first upload.
    reply(200, [
      'ok' => true,
      'service' => 'systema-backup',
      'version' => $VERSION,
      'maxBody' => ini_bytes('post_max_size'),
      // On, a body over post_max_size makes PHP print a warning before this
      // script's headers: the reply loses its CORS header and the app sees
      // the upload fail, although the file may have been stored.
      'displayErrors' => (bool) ini_get('display_errors'),
      'writable' => is_writable(is_dir($BASE) ? $BASE : dirname($BASE)),
      'tokenSet' => token_set($TOKEN),
    ]);
  }
  if (!token_ok($TOKEN)) {
    reply(403, ['ok' => false, 'error' => 'bad token']);
  }

  // Newest data snapshot — how a fresh install restores everything.
  if ($kind === 'latest') {
    $files = glob($BASE . '/data/systema-data-*.json');
    if (!$files) {
      // An app that sends empty=ok is told there is nothing here with an
      // ordinary 200. A 404 would be right, but a proxy in front of PHP
      // (DSM's own nginx among them) replaces an error body with its own
      // page and drops the CORS headers with it, so the app could not read
      // the answer at all and reported the NAS as unreachable. Apps that
      // don't send it still get the 404 they expect.
      if (($_GET['empty'] ?? '') === 'ok') {
        reply(200, ['ok' => false, 'empty' => true, 'error' => 'no snapshots yet']);
      }
      reply(404, ['ok' => false, 'error' => 'no snapshots yet']);
    }
    sort($files);
    readfile(end($files));
    exit;
  }

  // Every stored photo: the remote manifest a check compares against.
  if ($kind === 'photos') {
    $out = [];
    foreach (glob($BASE . '/photos/*.*') ?: [] as $f) {
      $name = basename($f);
      if (!preg_match('/^([a-zA-Z0-9-]{8,64})\.(jpg|png|webp)$/', $name, $m)) {
        continue;
      }
      $out[] = ['id' => $m[1], 'ext' => $m[2], 'bytes' => filesize($f)];
    }
    reply(200, ['ok' => true, 'photos' => $out]);
  }

  // One photo by id, so restores can re-fetch images pushed earlier.
  if ($kind === 'photo') {
    $id = $_GET['id'] ?? '';
    if (!preg_match('/^[a-zA-Z0-9-]{8,64}$/', $id)) {
      reply(400, ['ok' => false, 'error' => 'bad id']);
    }
    $matches = glob($BASE . '/photos/' . $id . '.*');
    $matches = array_values(array_filter($matches ?: [], function ($f) {
      return substr($f, -4) !== '.tmp';
    }));
    if (!$matches) {
      reply(404, ['ok' => false, 'error' => 'not found']);
    }
    $file = $matches[0];
    // ?meta=1: just its size and SHA-256 — lets the app confirm a copy whose
    // upload reply was lost, without sending the photo again.
    if (($_GET['meta'] ?? '') === '1') {
      reply(200, ['ok' => true, 'bytes' => filesize($file), 'sha256' => hash_file('sha256', $file)]);
    }
    $ext = pathinfo($file, PATHINFO_EXTENSION);
    $types = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
    header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
    readfile($file);
    exit;
  }

  reply(400, ['ok' => false, 'error' => 'unknown kind']);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  reply(405, ['ok' => false, 'error' => 'POST only']);
}
if (!token_ok($TOKEN)) {
  reply(403, ['ok' => false, 'error' => 'bad token']);
}

$kind = $_GET['kind'] ?? '';
$body = file_get_contents('php://input');
if ($body === false || strlen($body) === 0) {
  // PHP drops a body larger than post_max_size before this script runs.
  if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    reply(413, [
      'ok' => false,
      'error' => 'larger than the PHP limit post_max_size (' . ini_get('post_max_size') . ')',
      'maxBody' => ini_bytes('post_max_size'),
    ]);
  }
  reply(400, ['ok' => false, 'error' => 'empty body']);
}

if ($kind === 'probe') {
  reply(200, ['ok' => true, 'bytes' => strlen($body)]);
}

@mkdir($BASE . '/data', 0770, true);
@mkdir($BASE . '/photos', 0770, true);
protect_folder($BASE);

/** The newest stored snapshot, decoded, or null if there is none to read. */
function newest_snapshot($dir) {
  $files = glob($dir . '/systema-data-*.json');
  if (!$files) {
    return null;
  }
  sort($files);
  $snapshot = json_decode((string) @file_get_contents(end($files)), true);
  return is_array($snapshot) ? $snapshot : null;
}

/** The newest stored snapshot's own id, or '' if there is none to read. */
function newest_id($dir) {
  $snapshot = newest_snapshot($dir);
  return isset($snapshot['sync']['id']) ? (string) $snapshot['sync']['id'] : '';
}

/** The ids of the originals a snapshot lists, embedded or not. */
function listed_originals($snapshot) {
  $ids = [];
  foreach ((array) ($snapshot['photosMeta'] ?? []) as $m) {
    if (isset($m['id'])) {
      $ids[(string) $m['id']] = true;
    }
  }
  foreach ((array) ($snapshot['photos'] ?? []) as $p) {
    if (isset($p['meta']['id'])) {
      $ids[(string) $p['meta']['id']] = true;
    }
  }
  return $ids;
}

/**
 * How many originals the newest snapshot lists that this one neither lists
 * nor records as deleted ('deleted-photo:<id>').
 */
function dropped_originals($current, $incoming) {
  if (!is_array($current) || !is_array($incoming)) {
    return 0;
  }
  $kept = listed_originals($incoming);
  foreach ((array) ($incoming['settings'] ?? []) as $row) {
    $key = (string) ($row['key'] ?? '');
    if (strpos($key, 'deleted-photo:') === 0) {
      $kept[substr($key, strlen('deleted-photo:'))] = true;
    }
  }
  return count(array_diff_key(listed_originals($current), $kept));
}

if ($kind === 'data') {
  if (json_decode($body) === null) {
    reply(400, ['ok' => false, 'error' => 'not JSON']);
  }
  // One push at a time, so the check below and the write that follows it
  // can't be split by another device's push.
  $lock = @fopen($BASE . '/data/.push.lock', 'c');
  if ($lock) {
    flock($lock, LOCK_EX);
  }
  $release = function () use ($lock) {
    if ($lock) {
      flock($lock, LOCK_UN);
      fclose($lock);
    }
  };
  // Compare and swap: the app says which snapshot it merged from. If the
  // newest one here isn't that, it has not seen what another device pushed in
  // the meantime, and storing this would make a snapshot the newest that is
  // missing their work. Refuse; the app merges again and pushes that. Unsure
  // (an app that sends no parent, a snapshot without an id) means allow.
  $parent = (string) ($_GET['parent'] ?? '');
  if ($parent !== '') {
    $current = newest_id($BASE . '/data');
    $expected = $parent === 'none' ? '' : $parent;
    $known = $parent === 'none' ? glob($BASE . '/data/systema-data-*.json') !== [] : $current !== '';
    if ($known && $current !== $expected) {
      $release();
      // HTTP 200, not a 4xx: a reverse proxy (DSM's own nginx among them)
      // may replace an error body with its own page and drop the CORS
      // headers with it, leaving the browser unable to read the reply at
      // all. The flag is what the app reads; nothing was written.
      reply(200, [
        'ok' => false,
        'stale' => true,
        'error' => 'a newer snapshot is already on the NAS',
      ]);
    }
  }
  // An original stays listed until a push records it as deleted. A writer
  // that rebuilds the list from the files it holds (the app before this
  // receiver's version, on a device the NAS had no file to give) would make the NAS
  // forget one, and what it was for with it. Refused, nothing written: that
  // device keeps its work, and its push goes through once it is updated.
  $dropped = dropped_originals(newest_snapshot($BASE . '/data'), json_decode($body, true));
  if ($dropped > 0) {
    $release();
    reply(200, [
      'ok' => false,
      'error' => 'nothing was stored: this push leaves out ' . $dropped . ' original(s) the NAS lists. If this device runs an older systema, update it, then sync again',
    ]);
  }
  // Microseconds keep two devices pushing in the same second from overwriting
  // each other; names still sort chronologically. The random tail is what
  // keeps a snapshot from being fetched by anyone who can reach the web
  // server: this folder sits in the web root, so its files are served as
  // ordinary static files, and only their names stand between a snapshot and
  // whoever asks for it (photos have always been named by random id). Listing
  // the folder is refused, so a name cannot be discovered that way.
  $micro = (int) (fmod(microtime(true), 1) * 1000000);
  $file = $BASE . '/data/systema-data-' . date('Ymd-His') . sprintf('-%06d', $micro)
    . '-' . bin2hex(random_bytes(8)) . '.json';
  if (!write_atomic($file, $body)) {
    $release();
    reply(500, ['ok' => false, 'error' => 'write failed']);
  }
  // Prune: keep the newest $KEEP_DATA, plus the newest of each recent day.
  $files = glob($BASE . '/data/systema-data-*.json');
  rsort($files);
  $keep = array_slice($files, 0, $KEEP_DATA);
  $days = [];
  foreach ($files as $f) {
    $day = substr(basename($f), strlen('systema-data-'), 8);
    if (!isset($days[$day]) && count($days) < $KEEP_DAYS) {
      $days[$day] = true;
      $keep[] = $f;
    }
  }
  foreach (array_diff($files, $keep) as $old) {
    @unlink($old);
  }
  $release();
  reply(200, ['ok' => true, 'stored' => basename($file), 'bytes' => strlen($body)]);
}

if ($kind === 'photo') {
  $id = $_GET['id'] ?? '';
  $ext = $_GET['ext'] ?? 'jpg';
  if (!preg_match('/^[a-zA-Z0-9-]{8,64}$/', $id)) {
    reply(400, ['ok' => false, 'error' => 'bad id']);
  }
  if (!in_array($ext, ['jpg', 'png', 'webp'], true)) {
    $ext = 'jpg';
  }
  $file = $BASE . '/photos/' . $id . '.' . $ext;
  // One file per photo: a copy stored under another extension (an older app
  // named some PNGs .jpg) is this photo's copy, and a replace overwrites it.
  $stored = array_values(array_filter(glob($BASE . '/photos/' . $id . '.*') ?: [], function ($f) {
    return substr($f, -4) !== '.tmp';
  }));
  if ($stored) {
    $file = $stored[0];
  }
  // A stored copy is kept unless the app found it damaged and asks to replace it.
  if (file_exists($file) && ($_GET['replace'] ?? '') !== '1') {
    reply(200, [
      'ok' => true,
      'stored' => basename($file),
      'existed' => true,
      'bytes' => filesize($file),
      'sha256' => hash_file('sha256', $file),
    ]);
  }
  if (!write_atomic($file, $body)) {
    reply(500, ['ok' => false, 'error' => 'write failed']);
  }
  reply(200, [
    'ok' => true,
    'stored' => basename($file),
    'bytes' => strlen($body),
    'sha256' => hash('sha256', $body),
  ]);
}

reply(400, ['ok' => false, 'error' => 'unknown kind']);
