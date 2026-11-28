# NAS sync and backup — Synology setup

systema syncs and backs itself up through your Synology **automatically**:
whenever the receiver is reachable it uploads new photos (each once, verified
by size and SHA-256), merges in the NAS's newest snapshot, and pushes a new
snapshot if the NAS lacks anything. Every device you set up (iPhone, Mac) does
the same, so they stay in step.

Tickets, receipts and screenshots travel exactly as photos do: one file each,
by id, with what they are for kept in the snapshot. The word _photo_ below means
those too. A PDF is stored under a `.jpg` name, like anything else the receiver
has no name for; its bytes are the PDF, and systema reads that from them.

When something fails, Settings → **Backup** says what, in one line — never just
"normal": couldn't reach the NAS (away from home, NAS asleep), the token was
refused, nothing at that address, a photo too large for the receiver, the
receiver couldn't write. A photo that keeps failing is listed with its reason
and retried with a growing wait (5 minutes, doubling, up to 6 hours) — or at
once with **Retry failed only** — while everything else, and the data, still
backs up: that is a **partly backed up** state, shown as such. A failure of the
receiver itself (token, address, unreachable) pushes and replaces nothing; it
retries on the next change, reconnect, or app open. A push whose answer never came
back is **not confirmed** — the NAS may hold it, and the next sync reads what is
there and carries on — and one refused twice because another device keeps saving
is **not finished**; neither is ever shown as backed up.

An original the NAS lists but does not hold — or holds damaged — is never quietly
dropped. It stays in the list this device sends, whatever else is pushed and
however often the app restarts, and every sync looks for it again, until it
arrives or you tap **Stop looking** for it in Settings (a deletion, on every
device — or, if it arrived since the list was shown, nothing: it is kept). A
deletion made while a restore is fetching stands; the restore never undoes it.
Nothing is stored unless it is the original: its size and SHA-256 must be the
ones recorded when it was saved. Photos from before those were recorded are
accepted on their size and said to be unproven — in sync results and in
**Check NAS copy** — and their copy on the NAS is never replaced, since nothing
proves which bytes are the photo. Receiver version 4 refuses a push that leaves
out an original the NAS lists without recording it as deleted, so a device on an
older version that could not fetch one cannot make the NAS forget it: that
device says the push was refused, keeps its work, and goes through once it has
the file or is updated.

How two devices combine: each keeps the last few snapshots it agreed with the
NAS, so changes merge three ways. Edits to different things combine. The same
thing edited on both keeps the newer edit, and the other appears in
**Settings → Edits made on two devices** for you to choose. A deletion applies
unless the other device edited that record meanwhile (then the edit wins).
Photos only leave through an explicit delete — never because a snapshot lacks
them.

If both devices push before either sees the other's snapshot, the one that
lands second would leave the NAS with a newest snapshot missing the first's
work. Each push names the snapshot it was merged from, and the receiver
(version 3 on) refuses one that has since been overtaken — nothing written — so
that device reads what landed, merges it and pushes that. Against
an older receiver the two snapshots do fork, and the merge falls back to the
newest snapshot both devices really share (which is why a few are kept, not
one), so an edit a device had already pushed is not undone. Past even that, the
difference is listed to review rather than applied quietly, and nothing is
deleted.

Each snapshot also carries a counter per device, saying how much of that
device's work it includes. It is what lets a phone that has been away for
months be recognised as behind rather than ahead, so records deleted while it
was gone are not carried back in. The list of recent snapshot ids does the same
job but only remembers its last 200, which a long absence outruns.

No credentials live in the app or this repo: the app stores only the receiver
URL and a token you choose, on-device. The token is sent in the
`X-Systema-Token` request header, so it does not appear in the NAS's web
access log; a receiver older than version 3 reads it from `?token=` instead,
and the app falls back to that by itself when it meets one.

## What runs on the NAS

One PHP file — [`nas/systema-backup.php`](../nas/systema-backup.php) — that only
ever writes inside its own `systema-backups/` folder:

```
web/
  systema-backup.php        <- the receiver (edit $TOKEN before use)
  systema-backups/
    data/                   <- JSON snapshots (newest 60, plus the newest of each of
                               the last 90 days that has one)
    photos/                 <- one file per photo, by id
```

### Keep the backup folder out of the web

As installed, `systema-backups/` sits next to the receiver, inside the `web`
share, so the web server can serve its files as ordinary static files — the
receiver's token guards the script, not the folder. What stands in the way is
their names: every photo is named by a random id, and every snapshot carries 64
bits of randomness after its timestamp. Listing the folder is refused by Web
Station, and the receiver writes a `.htaccess` deny rule and a blank
`index.html` into the folder (Apache honours the first; nginx ignores it). A
name that leaks is still a file anyone can fetch. Two ways to close that:

**A folder outside the web root (version 4 makes this one line).** Nothing can
serve what is not under it.

1. Close systema on every device, so that none syncs while the folder moves.
2. Create a folder the web server can write but does not serve, e.g. a new shared
   folder `systema-private` (Control Panel → Shared Folder), with read/write for
   the `http` group — the user Web Station's PHP runs as.
3. In File Station, **move** `web/systema-backups` into it.
4. In `systema-backup.php`, set
   `$BASE = '/volume1/systema-private/systema-backups';` and save it.
5. Wait a minute. PHP can keep running the previous copy of the script for a
   few seconds after it changes, and a sync then would start a new, empty
   `systema-backups` beside it, splitting your copy in two.
6. In systema, **Test connection**, then **Check NAS copy**: it must find every
   photo it found before, and `web/systema-backups` must not have come back.

To go back, close systema everywhere, move the folder to `web` again, restore
the line `$BASE = __DIR__ . '/systema-backups';` and wait the same minute
before syncing. Nothing in the app, the snapshots or
the photos knows where they are kept, so either direction changes nothing else.
If Web Station's PHP profile restricts `open_basedir`, add the new folder to it,
or the receiver reports that it can't write.

**Or a deny rule for the path.** Web Station's own dialogs (DSM 7) offer no field
for it — access control profiles are by address, not by path — so it has to go in
the nginx configuration for the portal that serves `web`:

```nginx
location ^~ /systema-backups/ { deny all; }
```

**Check which you have — with a real file.** A refused listing, a working token
or a `200` from the receiver proves nothing about the files. Take the name of one
that exists (File Station → `systema-backups/photos`) and ask for it directly, on
every address the NAS answers on (the LAN one included):

```sh
curl -sI https://<yours>/systema-backups/photos/<that name> | head -1
curl -sI http://192.168.0.20/systema-backups/photos/<that name> | head -1
```

`403` or `404` is closed. `200` means anyone who knows the name has the file. Do
the same for one snapshot in `data/`.

_What has been verified, and what has not:_ the automated receiver tests run real
PHP with PHP's own web server, which — like nginx without a rule — serves every
file under its root. They show a stored photo and snapshot being fetched with no
token while the folder is beside the script, refused once it is moved out with
`$BASE`, the app carrying on across the move, and the move undone. They say
nothing about any particular NAS: only the check above does.

Snapshots written before the random tail keep their older names until they age
out — and that takes longer than it sounds: the daily copies are the newest of
each of the last 90 **days that have a snapshot**, not the last 90 calendar
days, so on a NAS that is synced on some days and not others they can sit
there for months. Checked live on 2026-10-30, six from months earlier were
still present, named to the second (`systema-data-YYYYMMDD-HHMMSS.json`) with
no random tail — a name of that shape is the one thing in the folder that
could be guessed, and guessing one hands over the ids of every photo it
lists. If yours still has any, renaming each to the current shape
(`…-HHMMSS-NNNNNN-<16 hex>.json`) is enough: nothing ever asks for a snapshot
by name — the app only asks for the newest — so the receiver and every device
carry on unchanged.

## One-time DSM setup (~10 minutes)

The receiver must be reachable **over HTTPS with a valid certificate**, because
the app is served from an HTTPS page (browsers block anything less). Synology
provides all of it for free:

1. **Web Station + PHP** — Package Center → install _Web Station_ and a _PHP_
   package. In Web Station, create the default web portal if asked, and enable
   the PHP profile for it. This creates the shared folder `web`.
2. **Copy the receiver** — put `systema-backup.php` in the `web` shared folder
   (File Station, or from the Mac: the `web` share via Finder → Connect to
   Server). **Edit `$TOKEN`** in the file to a long random string first.
3. **DDNS** — Control Panel → External Access → DDNS → Add → service provider
   _Synology_, pick a hostname like `<yours>.synology.me`. This tracks your
   changing home IP automatically (no fixed IP needed).
4. **Certificate** — Control Panel → Security → Certificate → Add → _Get a
   certificate from Let's Encrypt_, domain = your `synology.me` hostname. DSM
   renews it automatically.
5. **Router** (optional but recommended) — forward external port **443** to the
   NAS port 443 (Web Station's HTTPS port). With it, backups also run away from
   home; without it, they run on home wifi only (if your router supports NAT
   loopback for your hostname).
6. **Test** — open `https://<yours>.synology.me/systema-backup.php` in a
   browser: it should show `{"ok":true,"service":"systema-backup"}`.

Then in systema → **Settings → NAS sync**: paste that URL and the same token,
Save, tap **Test connection**, then **Sync now** in the Backup card ("Last
success" gets a time). Do this on every device. A new or reset device merges
the NAS copy before it ever pushes, so it can't replace it. **Check NAS copy**
verifies the snapshot and that every photo it lists is on the NAS at the right
size and (from version 2) with the right SHA-256, and names any that are missing; photos this device still holds are
queued to upload again — it changes nothing else.

**Updating the receiver (recommended):** the app works with the original
`systema-backup.php` and every version since. The current version (4) also

- reports every stored photo's size **and SHA-256**, so the app verifies a
  photo landed intact before counting it — and replaces a damaged copy, but
  only with one whose recorded SHA-256 proves it is the photo as it was taken
  (a device whose own copy is damaged, or one too old to have a digest, never
  overwrites the NAS);
- refuses a data push that would drop an original the NAS lists without
  recording it as deleted (nothing is written; the device keeps its work);
- lets the app confirm a photo whose upload reply was lost (by its hash)
  instead of sending it again;
- lists the photos it holds, so **Check NAS copy** is one request and names
  exactly which photos are missing;
- answers a size probe and reports its upload limit and whether
  `display_errors` is on, for **Test connection**;
- reports an upload over PHP's limit as HTTP 413 with the limit.

Version 4 refuses a token nobody chose. The token it ships with is in a public
repository; a receiver left on it (or on an empty one) used to let in anyone who
sent the same words. Now everything but the version check is refused until
`$TOKEN` is changed, and **Test connection** says that is why. If yours was never
changed, sync stops on updating — nothing is lost — until you set a token in the
file and the same one in Settings on each device. A token you did choose keeps
working, in the header or (older apps) in the URL. The open version check creates
nothing on disk and says nothing about what is stored: the version, PHP's limits,
whether the folder can be written and whether a token has been set.

Version 3 adds two things:

- it reads the token from the `X-Systema-Token` header, so it stays out of the
  NAS's access log. The app tries the header first and falls back to `?token=`
  on its own, so an un-updated receiver keeps working — it just keeps logging
  the token. The app re-tries the header once a day, so updating the receiver
  is enough; nothing needs changing on the phone or the Mac;
- it refuses a data push whose parent snapshot has been overtaken by another
  device (nothing written), so the newest snapshot on the NAS is never one
  that is missing what another device pushed moments earlier. The refusal is
  an ordinary 200 carrying a flag, because DSM's nginx replaces the body of an
  error reply with its own page — and drops the CORS headers with it, which
  would leave the app unable to read the answer at all.

It also keeps two snapshots pushed in the same second, never serves a
half-written file, and keeps a daily snapshot for 90 days. To update, keep a copy
of the old file **outside `web`** (it holds your token), copy the new one over it,
and set `$TOKEN` — and `$BASE`, if you moved the folder — again. To go back, put
the old file back: the folder's layout has not changed.

The current receiver also keeps **one file per photo**: an upload whose name
differs from a copy already stored (an older app named some PNGs `.jpg`) is
treated as that photo's copy, never written beside it. Older receivers can
store a second file in that rare case; the bytes are the same and nothing is
lost, but updating avoids it.

### HEIC, HEIF and other photo formats on the NAS

Photos are stored exactly as taken — HEIC and HEIF included, never converted.
Every receiver version names files `.jpg`, `.png` or `.webp` only, so a HEIC
or HEIF photo (and anything systema can't identify) is stored under a `.jpg`
name, as it always has been. The bytes are the original; systema reads the
real format from them when it downloads or restores a photo, so no receiver
update is needed. If you copy files off the NAS by hand, an app that opens
files by content (Preview, Photos) shows them correctly; one that trusts the
extension may not.

An older version of the app does the same, but types a downloaded HEIC as
JPEG. Its bytes are still the original, and this version recognises it.

### PHP settings that matter for photos

In Web Station → Script Language Settings → your PHP profile:

- **`post_max_size` and `upload_max_filesize`: 64M or more.** iPhone photos
  are often 3–15 MB (48 MP ones more). Over the limit, PHP either drops the
  upload or prints a warning.
- **`display_errors`: off.** With it on, PHP prints that over-the-limit
  warning _before_ the receiver's headers, which strips the CORS header: the
  browser reports the upload as failed even though the file may have been
  stored. (systema copes — it confirms such a photo by its hash on the next
  try — but it's noise you don't want.)

If a reverse proxy sits in front of Web Station, its body limit (nginx
`client_max_body_size`) needs the same headroom: it refuses with a 413 that
has no CORS headers, which the browser can only report as a failed connection.

### Test connection

Settings → Backup → **Test connection** checks, in order, and says what to do
at the first failure:

1. **Address** — a valid `https://` URL (an `http://` one is blocked by the
   browser from an HTTPS app);
2. **Receiver** — something answers at that path and it is the systema
   receiver; it tells _no connection_ (wrong address, port closed from this
   network, NAS off, untrusted certificate) apart from _the browser blocked the
   reply_ (CORS headers missing). Browsers don't tell an app which certificate
   problem it is: open the URL in Safari — a certificate warning there means the
   certificate;
   The address it shows is the full path it called. If the saved address
   isn't the receiver (just the host, a folder, or a copy of the file
   somewhere Web Station doesn't serve), it looks for the receiver at the
   host's `/systema-backup.php` and switches to it once your token works there;
3. **Token** — accepted, refused, or never changed from the one it shipped with;
4. **Upload size** — a real upload the size of your largest photo (the
   receiver writes nothing for it) arrives intact.

The token never appears in any message, log or backup file. From version 3 on
it travels in the `X-Systema-Token` header, so it stays out
of the NAS's own access log too; only against an older receiver does the app
fall back to putting it in the URL, where that log can pick it up.

## If `synology.me` won't connect (CGNAT / ISP blocks inbound)

Many home ISPs (especially UK ones) put you behind **CGNAT** or block inbound
443, so `https://<you>.synology.me/…` never connects from outside — and often
not from inside either (no NAT loopback). Two hard rules make this the usual
sticking point:

- The app is served over **HTTPS**, so it can only call an **`https://`** URL
  with a **valid certificate**. `http://192.168.0.20/…` is blocked by the
  browser as mixed content, even on home wifi. `https://192.168.0.20/…` fails
  too, because the certificate is issued for the `synology.me` name, not the IP.
- So you need the NAS reachable at an **`https://` name with a valid cert**,
  from anywhere, without relying on your ISP's inbound.

**The clean fix: Tailscale** (free, no port-forwarding, works behind CGNAT):

1. **NAS:** Package Center → install **Tailscale** → sign in.
2. **iPhone:** install the **Tailscale** app → sign in to the same account →
   turn it on.
3. On the NAS, let Tailscale terminate HTTPS for its own name — a boot-up
   task in Task Scheduler (run as root) is enough:

   ```sh
   /var/packages/Tailscale/target/bin/tailscale serve https:443 / http://localhost:80
   ```

   That is what this NAS runs. Tailscale holds the certificate for
   `https://ds220.tailXXXX.ts.net` itself and renews it: neither DSM's
   certificate store nor DSM's TLS is in the path, so a certificate sitting in
   DSM for that same name (expired or not) decides nothing here.

4. Web Station still serves the request `serve` forwards. On this NAS a Web
   Station portal for the `.ts.net` name answers on HTTP port 80 — the port
   `serve` forwards to — so `https://ds220.tailXXXX.ts.net/systema-backup.php`
   returns `{"ok":true,...}` in the phone's browser. It is DSM's nginx that
   serves it, which is why the receiver's "an error body is replaced by DSM's
   own page" rule applies on this route too.

   **Never point `tailscale cert`'s output into `web`.** `tailscale cert
--cert-file … --key-file …` writes a real TLS **private key**, and anything
   in `web` is served as a static file to the whole home network and the whole
   tailnet. Nothing needs those files — `serve` uses its own copy — so if you
   want them exported at all, write them somewhere outside the web root, e.g.
   `/volume1/homes/<you>/tailscale-cert/`. (Found live on this NAS on
   2026-10-30: `http://<nas>/tailscale.key` served the key for the `.ts.net`
   name, written there by two boot-up tasks.)

5. In systema → **Settings → NAS sync**, use that `.ts.net` URL. Now
   backups and restores work from anywhere the phone has Tailscale on — no
   port-forwarding, no cert warning, no ISP dependency.

Until Tailscale is set up, use the manual fallback below (it needs no HTTPS at
all).

## On your own wifi, without Tailscale

A laptop at home doesn't need Tailscale to reach the NAS — but it does need an
`https://` address with a certificate the browser trusts, and the NAS's LAN IP
has none. DSM already serves one: QuickConnect gives the NAS a
`https://<your-id>.direct.quickconnect.to` name with a real Let's Encrypt
certificate that Synology renews by itself, and nginx presents that certificate
on the LAN IP as soon as a request asks for that name. What is missing is only
the name's address: public DNS points it at your home's public IP, which most
UK ISPs refuse inbound (and few routers loop back from inside).

So point the name at the NAS on this machine, and nothing else changes:

```sh
echo "192.168.0.20 <your-id>.direct.quickconnect.to" | sudo tee -a /etc/hosts
```

Then use `https://<your-id>.direct.quickconnect.to/systema-backup.php` as the
receiver URL in Settings. Measured on this NAS (2026-10-30): a valid
certificate, the receiver's CORS headers intact, `{"ok":true,…,"version":3}`,
in both Chromium and WebKit from the live GitHub Pages origin.

- **Nothing on the NAS changes**, and the Tailscale `.ts.net` route is
  untouched — it is a different name, so the iPhone carries on as it is.
- **Undo** by deleting that line from `/etc/hosts`.
- **Chrome asks once.** A page on `https://…github.io` reaching an address on
  your own network needs Chrome's local-network permission; allow it when
  asked. Refused, the request fails exactly like no connection at all, which is
  what Test connection then reports. Safari does not ask.
- It is a **home-wifi** route: away from home that name no longer resolves to
  the NAS while the line is there. It doesn't reach it from outside anyway.

The same line works for a `synology.me` DDNS name with a Let's Encrypt
certificate, if you have one. It does **not** work for the LAN IP on its own
(`https://192.168.0.20/…`): DSM's default certificate is issued for the name
`synology`, so every browser refuses it until that device is told to make an
exception, one browser at a time.

## Zero-setup fallback (works today, manual)

Until the receiver is up — or any time you want a belt-and-braces copy:

- **iPhone:** Settings → _Download full backup (.zip)_ → Files app → _Connect
  to Server_ → `smb://192.168.0.20` → save into `home/systema-backups/manual/`.
- **Mac:** download the same file and drop it in the mounted
  `homes/ethan/systema-backups/manual/` folder.

The ZIP holds the data plus every photo as an ordinary image file, so it opens
anywhere. It is built without loading all photos into memory. Each photo is
named for what its bytes are — `.heic`, `.heif`, `.jpg`, `.png`, `.webp`,
`.pdf`, or `.bin` for a file systema can't identify — and restoring reads the format from
the bytes, so a backup from an older version (which named HEIC `.jpg`) restores
correctly too. An older version of the app restores a new backup's HEIC photos
with no type; they are intact, and show wherever that browser can decode HEIC.

## Restoring — getting everything onto a (new) phone

1. **NAS:** enter the receiver URL and token in Settings, then **Sync now**. A
   new device simply receives everything — trips, stops, expenses, journals and
   photos — and pushes nothing of its own until it has something new.
2. **Backup file:** Settings → _Restore from a backup file_ → pick a `.zip` (or
   an older `.json`), e.g. from `systema-backups/manual/` via Files → Connect to
   Server. It is checked first (every checksum, every record) and shows what it
   would add; nothing is written until you tap _Restore these records_.
3. **Paste from clipboard:** a `.json` backup copied on the Mac (Universal
   Clipboard) — same check and preview.

Add-only restore keeps existing travel dates and other recorded fields. Missing
legs can supply the dates shown and used for sorting without rewriting the
recorded dates. A deliberate itinerary edit saves newly supplied dates.
Restore can also recover an original with verified bytes. To move edits
between devices, use NAS sync. A file in the
backup that is not the original recorded for it (the wrong bytes, cut short,
empty) is counted and left out, even when the ZIP's own checksum is right. Every
original a restore means to bring back and cannot store — absent from the file,
damaged, or not reached because the restore stopped part-way — is remembered
before anything is written and listed under **Backup** (with or without NAS
sync) until it arrives from the NAS or another file, or you stop looking for it;
choosing the same file again finishes a restore that stopped. **Also fill in
blank fields** fills a group of fields that only mean something together (an
amount with its currency and rate, a map pin) only where all of it is blank here,
and then whole from the backup. A full backup leaves out, and names, any photo
this device itself holds damaged, and any original it lists but does not hold;
Settings and Home then say the last backup file is missing them.

**Documents and older versions of the app.** Full backup files and NAS snapshots
use version 2 when they contain an unassigned document, a document link (including
a removal), or an outstanding original. The previous app refuses these copies
before importing records or publishing a replacement snapshot. This applies on
older receivers too. If it says “not a version 1 systema backup”, keep the app
and its local data, update it, then retry the restore or sync. Its unsent edits
remain on that device. Historical version 1 files still restore in the current
app. A file without a recorded digest can supply a missing original, with its
verification status shown. It cannot undo an existing original deletion on an
existing trip solely by matching the file size.

**Getting back something deleted** (deletions sync to every device): restore
the last backup file that had it, or pick an older snapshot from
`web/systema-backups/data/` on the NAS (they are plain JSON, named by date) in
_Restore from a backup file_ — the trip's photos come back from the NAS too.

## Security notes

- The receiver answers only requests with a token you chose (version 4; earlier
  ones also accept the one they ship with) and reads and writes only inside the
  folder `$BASE` names. It never touches anything else.
- Don't port-forward DSM itself (5000/5001) — only 443 for Web Station.
- Keep `$TOKEN` out of the repo; it lives in the PHP file on the NAS and in
  the app's on-device settings.
- Everything in the `web` share is a static file to anyone who can reach the
  web server — on this setup that is the home network over plain HTTP and
  every device on the tailnet. Keys, certificates and `.bak` copies of a
  receiver (which would hand over `$TOKEN` as plain text) have no business
  there.

**Check NAS copy** compares snapshots and checks their files separately. It
keeps a damaged held copy and queues it for recovery. **Sync now** also checks
held originals listed on the NAS and tries to fetch verified replacements.
After recovery, readable previous copies are available in Backup on that device.
Automatic sync retries known gaps without scanning every held file.

**Recovery around an upgrade.** Before a release that writes version 2, keep a
verified pre-upgrade ZIP outside the app and retain the matching NAS snapshot
and originals. Keep sync paused if you need to revert the app. The previous
release can restore that version-1 ZIP in a separate app origin. If version 2
has been written, keep newer device edits and the newer backup too. Reopen
or restore those with a version-2-compatible build before resuming sync.
Check both devices for unsent edits before choosing a recovery point.
