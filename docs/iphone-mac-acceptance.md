# Systema: physical iPhone acceptance

About 14–16 minutes, after a few minutes of setup on the Mac. It covers only
what a browser on a Mac cannot show: the Files and Photos pickers, a PDF in the
installed app, pinch zoom, a real cold start in Airplane Mode, a copy out of
JupyterLab, folds and typed words that survive Google Maps and an app switch,
and the iPhone keyboard. NAS sync, backup damage, migration and hostile files
are covered by automated checks; do not repeat them by hand (the last section
names the test behind each guarantee of this release). Sync stays off
throughout, so the foreground sync that pulls another device's changes when the
app comes back, and words kept when a sync renames their line or deletes their
trip, rest on the automated fake-NAS checks alone.

Everything here is synthetic and disposable. The preview has its own web
address, so it has its own storage: your installed Systema, its trips and your
NAS are not involved. **Stop at any unexpected loss or duplicate**, and note the
step and exactly what the screen says.

## Setup on the Mac (once)

From the lane, build the preview, its one restore file and the sample PDF into
a throwaway folder:

```sh
npm ci && npm run build
P=$(mktemp -d) && mkdir "$P/systema" && cp -R dist/. "$P/systema/"
SYSTEMA_WALKTHROUGH_OUT="$P" npx playwright test \
  tests/e2e/travel-reliability.spec.ts -g "walkthrough file" --project=chromium
ls "$P"        # sample-ticket.pdf  systema  systema-walkthrough.zip
python3 -m http.server 4173 -d "$P"
```

The test that writes the file also restores it on a fresh browser and checks
every value below, so a wrong fixture fails here and not on the phone.

The phone needs an `https://` address for the app to work offline, and which one
is your choice. If the Mac is on your tailnet, `tailscale serve 4173` in a second
Terminal window keeps it between your own devices. Otherwise a temporary tunnel,
such as `cloudflared tunnel --url http://localhost:4173`, goes through an outside
service: it would carry the built app and the synthetic files above, and nothing
typed on the phone, which stays in its own storage. Below,
`https://preview.example` stands for the address it prints.

On the iPhone, in Safari:

1. Open `https://preview.example/sample-ticket.pdf`, then Share → **Save to
   Files**. Open `https://preview.example/systema-walkthrough.zip` and let it
   download to Files.
2. Open `https://preview.example/systema/`, then Share → **Add to Home Screen**,
   named **ZZ Systema**. Open it from that icon and stay in it: Safari and the
   installed app keep separate storage.
3. **Settings** (top right) → Backup should say **NAS sync isn't set up on this
   device**. Leave it that way. Under **Restore from a backup file**, choose
   **Choose backup file** and pick `systema-walkthrough.zip`. Expect _Backup
   checked: intact_ with 1 trip, 2 legs, 2 moments, 1 destination and 2 photos.
   Tap **Restore these records**.

## 1. Compare fares, then start a trip from almost nothing (3 minutes)

- Home → **Considering**. The **Testhaven, Portugal** card reads _2 options ·
  lowest fare £34 each, Fri 9 – Sat 10 Apr · lowest estimate about £78 each, Sat
  17 Apr_. Open it.
- **Lowest fare** is chosen. First card: **Fri 9 – Sat 10 Apr**, **£34 each,
  fare**, _Estimate about £97 each, added up from its parts_, _Lowest fare
  here._
- Tap **Lowest estimate**. First card is now **Sat 17 Apr**: **£52 each, fare**,
  _Estimate about £78 each, from the search's own total_. Open **Why the lowest
  fare isn't the lowest estimate**: £34 against £52, £78 against £96.50, with
  £62.50 and £26 beyond the fare.
- Back → **New trip**. Type **Zagreb** in **Where to?** and tap **Save and add
  the rest later**. Expect **So far: Zagreb · no dates yet**. Go Home, close the
  app from the app switcher and open it again.
- The **Zagreb** card says **No dates yet**. Open it → **Add a place, dates or a
  flight**. Zagreb is already there. Type **Ljubljana** in **Add a city**, tap
  **+**, then **Done**. Expect **Zagreb → Ljubljana**, and one card for it on
  Home.

## 2. One prepared trip, three tickets, one original (4 minutes)

- Home → **ZZ Verona and Tirana**. **Next departure** reads **Leave for STN by
  Fri 12 Mar, 02:13.**, _It takes 34 min to reach_, and _Flight home lands Mon
  15 Mar, 00:35 at STN · home at 02:20._
- **Before you go** lists **Ticket out**, **Ticket Verona → Tirana** and
  **Ticket home**.
- **Tickets and documents → Add a ticket or receipt → Choose Files**, and pick
  `sample-ticket.pdf`. Expect _1 saved with the trip._ and _Not matched yet_.
- **Ticket Verona → Tirana → Book it**. Enter **41.50** in **What it cost, for
  everyone** and **SAMPLE-MID-7** in **Booking reference**, then **Save**. Expect
  _£41.50 is in Expenses_.
- Back at **Tickets and documents**, tap **Match** beside the PDF. Under **What
  it is for** choose **Ticket Verona → Tirana**, then, in the same list, **Flight
  — Verona to Tirana, £41.50**. The row reads _For Ticket Verona → Tirana ·
  Flight — Verona to Tirana, £41.50_, and there is still one PDF.
- **Add a ticket or receipt → Photo Library**, and pick any harmless screenshot.
  Expect a second row, with its picture.
- **Expenses** has one payment, **Flight — Verona to Tirana, £41.50**. Open it:
  **Open sample-ticket.pdf** is under **Tickets and receipts**. **Cancel**, close
  the app, open it again and look once more: one payment, two documents.

## 3. Offline, from cold (3 minutes)

- Still online, open **ZZ Verona and Tirana → Plan** once more. Turn on Airplane
  Mode (Wi-Fi off), close the app from the app switcher, and open it. Expect the
  **Offline** mark and the same trips.
- **Plan → Before you go → … already sorted**: tap the document button beside
  **Ticket Verona → Tirana**. Expect _SPECIMEN - NOT VALID FOR TRAVEL_, on the
  page or with **Open the PDF**; failing both, **Share or save the original** →
  Quick Look or Files. Note which worked. **Close document** returns to the same
  line.
- **Tickets and documents**: open the screenshot, pinch to zoom, **Zoom in**, and
  **Close photo**.
- **Plan → Journal**. Scroll to the green **INLINE** picture and tap it: the
  enlarged picture is INLINE. Pinch, then **Close photo**: the journal is where
  you left it. Do the same with the brown **LEFTOVER** picture under **More
  photographs**; expect LEFTOVER, and the same place after closing.
- Turn Airplane Mode off.

## 4. A copied finder table, a kept fold and a line of your own (6 minutes)

The walkthrough trip is in the future, so **Tickets and documents** is open as
in step 2; from the trip's start — leaving home, or its first day when that has
no time — it starts folded and needs one tap.

- On the Mac, open today's Finder results `.csv` in JupyterLab and choose the
  **Tab** delimiter view: each line shows whole, after its row number. Select
  the header and a few rows and copy. In the preview's Home → **Add a finder
  search** → **Or paste the table**, paste and tap **Read the table**, then
  **Add**. Expect one destination per city, with no number in front of any
  name. Paste the same copy again: expect no new destination, and the message
  to say the options came in with a fresher fare. Copy once from the
  **Comma** view (cells, with row numbers) and paste it: expect it refused,
  naming the Tab view and the saved file. The preview is disposable, so these
  destinations go with it.
- If the disposable preview has numbered destinations, open **Earlier Finder
  imports** on Home and tap one. Its research and options should still open
  under their original record. If two entries share the same city, country and
  source row number, their import numbers distinguish the two links.
- In **ZZ Verona and Tirana → Plan**, open **Paste plan** and paste this
  starter itinerary. Choose **The whole trip's plan**, review and apply.

  ```md
  # Verona

  ## Route

  ### Arena

  # Tirana

  ## Route

  ### Pyramid
  ```

- Open **Paste revised plan**. Paste `# Verona`, `## Route`, `### Arena` and
  `See it at dusk.` on separate lines. Check that **Review Stops** waits until
  you choose **Verona's plan**. Review and apply. **Pyramid** still appears in
  Tirana's plan and Stops.
- On the iPhone, in **ZZ Verona and Tirana → Stops**, tap the **Verona** heading
  to fold it. The heading shows how many places it holds. Open **Pyramid**, tap
  **Find in Google Maps**, return to ZZ Systema and tap **Done**. Verona is still
  folded. Tap it again to unfold.
- **Plan → Tickets and documents**: tap the heading to fold it, and again to
  open it.
- **Plan → Before you go**: under the derived lines, tap **Add your own**, type
  a line with the iPhone keyboard (for example _Pick up the parcel_) and tap
  **Add**. It appears under **Getting ready** with its own tick; tap **Edit**,
  reword it, **Save**. The count beside **Before you go** has not changed.
- Tap **Edit** on it again and type a few words without saving. Open **Stops**
  and come back to **Plan**: the words are still in the box, with the list
  open. Tap **Cancel**: the list folds, as it does for a trip more than a week
  away.
- Add another line, so the list shows. Switch to another app for a moment and
  back to ZZ Systema: the list has folded again, as it would have.

## What the automated checks prove for this release

Each guarantee is proved by the tests named beside it; the browser ones go in
the way a person does, through the screens, a fake NAS and the clock.
`npx playwright test -g "<name>"` or `npx vitest -t "<name>"` runs one. The
browser tests run in Chromium and in WebKit with an iPhone profile, which does
not establish native iPhone or live NAS behaviour.

| Guarantee                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Named evidence                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan and Research use explicit scope. Apply preserves other cities and refuses a stale review. Legacy headings and every repeated visit remain readable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `an explicitly scoped revision preserves every other city's plan and Stops`, `both paste routes honour explicit scope and keep the plan structure`, `the city paste keeps its target and saved base through concurrent edits`                                                               |
| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read every block, each tagged with its city, and within a block read exactly the places main read: a Route place keeps everything nested under it (a Visit details heading with anchor, booking, location and tasks), so a changed detail is a route change. Without Route, `### Belvedere` under `## Day 1` can become a Stop, while `#### Belvedere` stays in the plan. Editing an unread place saves the Markdown without Stop writes. When a saved heading matches equal-length city names, Extract and Review Stops use itinerary order and reapplying the saved plan keeps one copy of the Stop and its booking instruction. | `reads a returning city's plan from every block, once per city`, `Stop extraction reads every city block as main does in every consumer`, `both paste routes honour explicit scope and keep the plan structure`                                                                             |
| A one-city write keeps the draft and offers whole-trip review when a jump link in the overview or another city would point into the replaced block, before or after the change. Links that keep their targets in the retained plan and generated contents links still work: clicking either in All cities or a city's view scrolls to the plan's own heading and stays on the Plan tab, even beside an app heading with the same id. Review compares all-cities and filtered views and refuses ambiguous headings. The empty Stops list checks the saved plan before adding places or filling guides.                                                                                                                                                                                                     | `a one-city write changes only its own block, or refuses`, `one-city Apply preserves other rendered plans and refuses ambiguous headings`, `both paste routes honour explicit scope and keep the plan structure`, `Extract Stops refuses stale text before adding places or filling guides` |
| Reopening Edit plan after a saved-plan change, a city paste included, restores the draft against its original base and blocks review. Loading the newer saved text requires an explicit choice.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `the city paste keeps its target and saved base through concurrent edits`                                                                                                                                                                                                                   |
| Re-pasting a missing city restores its Stops and links, including a visit recorded under a qualified heading before legs existed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `re-pasting a lost city brings its kept-off-route places back with their visits`                                                                                                                                                                                                            |
| Both Finder entry points choose the table format from its opening header. A complete tab-separated table hidden inside a quoted CSV note cannot become the preview. The saved CSV and numbered Tab view preserve valid quotes and multiline cells. Truncated numbered headers and rows give the physical line and the saved CSV fallback. Plain TAB copies still preserve quoted multiline notes, and TAB-led copies of cells are refused. Every refusal the header decides (Comma view, price map, older format, missing or repeated columns) comes before a row is read, so a note opening with a literal quote cannot replace it.                                                                                                                                                                      | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line`                                                                                                                                  |
| Earlier imports with identical row numbers open separately. A research prompt claims a previous visit only for a destination with no country, from a completed trip to its city chosen from it or from none; a destination with a country claims none, since nothing records its country when the trip was chosen. Each option stays with its original destination. New imports file under the same city and country (a blank country is its own), whatever the row order, and refresh that clean destination on repetition.                                                                                                                                                                                                                                                                              | `earlier Finder destinations stay usable and repeat imports refresh the clean destination`, `Finder chosen badges, removal warnings and research links use the destination and option pair`                                                                                                 |
| A known-country import files quotes separately from an existing countryless destination. When an older device gives that destination a country and sync brings it here, no entry claims its completed trip, that destination included. A planned trip is never a claimed visit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `Finder imports cannot supply country evidence for an earlier completed trip`, `a planned destination never becomes an asserted previous visit in the research prompt`                                                                                                                      |
| Preparation writes keep bookings separate and protect drafts, including a reword orphaned by sync. Rules are checked against the current legs on every tick, skip and restore.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `a personal line in Before you go can be edited and never settles a booking`, `a personal line is changed only while its words are on the list`                                                                                                                                             |
| Travel folds follow recorded dates and use booked or paid rides that satisfy the departure buffer. A planned coach or a lone return supplies no earlier start. Explicit choices survive navigation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `while travelling, finished cities and documents start folded and a choice survives opening a stop`, `a fold follows the trip start and the time now, and only your choice overrides it`                                                                                                    |
| Prompt outputs use current saved facts and literal active answers. Foreground sync updates the open prompt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `every prompt on an open screen describes the party from the trip size now`, `returning to the app pulls another device leg change into an open prompt`                                                                                                                                     |

The browser tests use isolated records. The physical iPhone and JupyterLab
steps remain owner acceptance.

## Clean up

Delete the **ZZ Systema** icon (its data goes with it), the two files in Files
and the screenshot if it was made for this; stop the tunnel and the server, and
delete the folder `$P`. Nothing else was touched.

---

# The longer iPhone and Mac check from the previous release

Kept for the behaviours it covers that the walkthrough above does not (Google
Maps hand-off, Visited, the camera, two devices through the NAS). It is not
part of this release's acceptance. One difference since it was written: a place
added to a trip has no currency until you choose one, so the time zone may need
**set the zone** rather than **Yes**.

Allow about 20 minutes. Use only the disposable trip **ZZ Reliability test**.
This covers the remaining physical-device checks and recent Stops, Visited,
Moments and booking improvements. Parser edge cases, ZIP restoration, old PHP
receivers and database migrations are covered by automation; do not repeat them
with your travel records.

Use your normal Mac browser and the installed iPhone app. Keep the NAS reachable
on both devices, using your usual Wi-Fi or Tailscale connection. Settings must
already have your normal NAS configuration; no receiver changes are needed.
If sync reports a fault, stop the cross-device checks and keep the disposable
trip until the fault is understood. Do not clear browser storage or restore an
old backup to resolve it.

## 1. Update both devices and create the fixture on Mac (3 minutes)

- Open [Systema](https://ethan-ghoreishi.github.io/systema/) on Mac. Go back to
  the trips Home screen, then open **Settings**. After the release update has
  applied, **Version** should show this release's commit. Repeat in the installed
  iPhone app. Both must show the same version before continuing. If an old
  version remains, return to Home, leave the app and reopen it while online.
- On Mac, return to Home and choose **New trip → Day trip**. In Edit trip,
  enter **Bologna** in **Add a city**, then press the adjacent **+** (Add city).
  The Bologna leg should appear.
- Set **Arrival** to **5 November 2026, 09:00**, **Departure** to
  **6 November 2026, 19:00**, and the leg's time zone to **Europe/Rome**. Accept
  the suggested zone with **Yes**, or use **set the zone**. If doing this after
  6 November, use today's date for Arrival and tomorrow for Departure instead.
  Set **Custom name (optional)** to **ZZ Reliability test** and **Status** to
  **Active**, then press **Done**. Expect the named trip and four bottom tabs.
- Choose **Plan → Paste plan**, paste the following, then press **Done**:

  ```markdown
  # Bologna

  ## Route

  ### Piazza Maggiore

  Location: 44.4938, 11.3426
  Test square. Look for the arcade entrance.

  ### Archiginnasio

  Location: 44.4935, 11.3431
  Test courtyard.
  ```

- Choose **Stops → List → Extract 2 stops from the plan**. Expect Piazza
  Maggiore first and Archiginnasio second. Return Home, then **Settings →
  Backup → Sync now** on Mac. Expect a successful sync. Repeat **Sync now** on
  iPhone, return Home and open **ZZ Reliability test → Stops**. Expect both stops.

## 2. Google Maps handoff and return, in both iPhone modes (3 minutes)

- In the installed iPhone app, choose **Stops → List → Piazza Maggiore → Directions in Google Maps**.
  Google Maps should open directions to the saved pin in central Bologna.
  Do not start navigation. Return using the app switcher. Expect the same Stop
  detail, with Plan, Stops, Expenses and Export fully visible after the keyboard
  is closed. Opening Maps must not mark the Stop visited.
- In Stop detail, expand **Map location**. Expect latitude **44.4938** and
  longitude **11.3426**. Choose **Find by name instead**. Expect a Bologna-qualified
  search. Return to Systema, then use the header's **Stops** back button. Expect
  the list at the same place. Choose **Map**; the pins and lines represent the
  planned sequence, not walking directions.
- Open the same Systema URL in iPhone **Safari**. Safari and the installed app
  can have separate local storage. If the trip is missing, use Safari's
  **Settings → Sync now** first. Open **ZZ Reliability test → Stops → List** and
  repeat just the **Piazza Maggiore → Directions in Google Maps → return** handoff. Expect the entire
  tab bar above Safari's controls. Continue the remaining steps in the installed app.

## 3. Visited remembers visits without changing the plan (2 minutes)

- In **Stops → List**, mark **Archiginnasio** visited first, then **Piazza Maggiore**.
  Choose **Visited**. Expect Archiginnasio before Piazza Maggiore. Choose **List**;
  expect the original planned order, Piazza Maggiore first.
- Choose **Visited → Archiginnasio → Change visit time**. Set **Actual visit time**
  to **5 November 2026, 10:00** (or your fixture's Arrival date at 10:00), then
  **Save visit time**. Expect that time in Europe/Rome. Open **Change visit time**
  again and choose **Clear visit time**. Expect the Stop to stay visited, labelled
  **Visit time unknown**, without a numbered position among timed visits.
  Return using the header's **Stops** button.

## 4. Capture a real-camera Moment, dismiss the keyboard and resume (3 minutes)

- Tap the top sparkle button (**What happened?**). Enter **Courtyard music** in
  **Place or event** and **Keyboard and camera test** in **Why it mattered**.
  Expect **Now** and the current Bologna time without having to enter a date.
- Choose **Archiginnasio** under **Part of a planned stop?**, then **Take photo**.
  Photograph a harmless object and accept the photo. Expect **1 photo to add**
  and your typed text still present after returning from the camera. Press **Save**.
  Expect one Moment attached to Archiginnasio, without marking another place visited.
  Briefly turn on Airplane Mode with Wi-Fi off and open Archiginnasio's detail.
  Expect its note and saved test photo to remain available offline. Restore the network.
- Open **Stops → List → Piazza Maggiore**. Type **North arcade test** into **Notes**.
  Dismiss the keyboard with its Done control, or tap the heading. Expect **Saved ✓**
  briefly and the complete four-tab bar. Switch to another app for 10 seconds,
  return, scroll, and rotate the phone then back where the OS permits it. Expect
  no half-hidden icons or lost note. A portrait-locked installed app may stay portrait.

## 5. Historical Moments and truthful export (2 minutes)

- On iPhone, tap the pencil (**Edit trip**). Set Bologna **Arrival** to
  **16 October 2026, 09:00**, **Departure** to **17 October 2026, 19:00**, and
  **Status → Done**, then **Done**. This changes only the disposable trip.
- Tap **What happened?**, enter **An undated conversation**, then **Save** without
  opening the date controls. Expect **Event time unknown** under **Stops → Visited**.
- Open that Moment, choose **change → When did it happen? → Approximate date**,
  enter **16 October 2026** in **When**, then **Save**. Expect **Around Fri 16 Oct**,
  without an invented clock time. Reopen it, choose **change → Not sure when → Save**.
  Expect **Event time unknown** again.
- Choose **Export → Preview trip pack**. Expect this Moment explicitly untimed,
  Archiginnasio's visit time unknown, and the camera Moment keeping its original
  timestamp. Changing trip dates must not rewrite existing history.

## 6. A reservation, a decimal comma payment and one Expenses row (2 minutes)

- Open the pencil (**Edit trip**). Set **Departure** to **13 February 2027, 19:00**
  first, then **Arrival** to **12 February 2027, 09:00**. Set **Status → Planning**,
  then **Done**. Expect Before you go to return while the existing history stays intact.
  Choose **Plan → Before you go → Ticket out → Book it**. Enter
  **TEST-REF-1250** in **Booking reference**, leave **What it cost, for everyone**
  blank, then **Save**. Expect **booked**, with no new paid expense.
- Expand **… already sorted** if Ticket out has moved there. Open its **Price it** button.
  Set **Paid in → GBP** and paste **12,50** into **What it cost, for everyone**.
  Press **Save**. Expect **£12.50** recorded in Expenses, not £1,250.
- Choose **Expenses** and open the paid **Outbound flight** row. Expect **£12.5**
  in the amount display. Using the keypad, press **Delete** until it is empty,
  then **1 → 3 → . → 5 → 0 → Save**. Expect one paid row worth **£13.50**.
  Return to **Plan**, expand **… already sorted**, and open Ticket out with **Edit**.
  Expect **13.5** in its amount field. Press **Cancel**. Do not enter it a second time in Expenses.

## 7. The real NAS carries the changes and protects an open draft (4 minutes)

- On iPhone go Home, then **Settings → Backup → Sync now**. Expect success and no
  failed photo. On Mac, **Settings → Sync now**, then open the disposable trip.
  Expect the £13.50 payment, untimed Moment, visited Stop and photo to have arrived.
  If **Check NAS copy** is quick for your library, run it once; it should report
  no missing files. For a large library, leave the full check for later.
- On iPhone open **Stops → List → Piazza Maggiore**. Put iPhone into Airplane
  Mode with Wi-Fi off, leaving that detail open. Expect its saved note to remain
  visible offline. On Mac open the same Stop and change **Notes** to
  **Mac entrance correction**. Wait for **Saved ✓**, then go Home and
  **Settings → Sync now** on Mac. Expect a successful sync.
- Turn Airplane Mode off on iPhone and restore your normal Wi-Fi/Tailscale
  connection. Return to the same open Stop detail and wait 10 seconds. Coming
  back online schedules a sync. Keep the old draft on screen for the next action.
- Add **phone addition** to the old iPhone note. Once the remote correction has
  synced, expect **Autosave paused**, an alert that the field changed elsewhere,
  and your draft still visible. Copy it if wanted, then choose **Reload saved
  details (discards draft)**. Expect **Mac entrance correction**. If the remote
  change has not arrived, stop here and report the sync result rather than
  continuing to type. The automated suite separately verifies deletion while
  a detail remains open, so there is no need to reproduce that race manually.

## 8. Safe cleanup (1 minute)

- On iPhone leave the Stop, open the pencil (**Edit trip**), verify the title is
  **ZZ Reliability test**, then choose **Delete trip** and confirm.
  Expect only that disposable trip to disappear. Go **Home → Settings → Sync now**.
- On Mac run **Settings → Sync now**. Expect **ZZ Reliability test** to disappear.
  If you used iPhone Safari separately in check 2, sync there too. Leave all real
  trips, the NAS settings and existing backup files alone. The harmless test
  photo remains in the phone's Photos library if the camera saved it; remove
  that photograph separately only if you want to.

If anything fails, note the device, Safari or installed mode, Settings Version,
step number and exact message. For the clipped navigation fault, take a
screenshot before closing the app, including whether the keyboard was just open.

### Ticket changes on a disposable installed iPhone

1. Open a synthetic trip with a shared return fare. Under **Tickets and
   documents**, tap **Manage**, **Replace file**, then choose a different
   synthetic PDF in Files and tap **Replace document**. The earlier file stays
   in the trip.
2. Turn on Airplane Mode. Open the corrected PDF from its booking and from
   Tickets and documents. Use the PDF viewer to check that it is the corrected
   copy.
3. In **Before you go**, open the covered return under **Already sorted**.
   Change its departure or arrival using the native time input, save and
   reopen it. Check **Open shared ticket** still opens the original purchase.

### Ticket and release evidence

Keep `playwright-report/browser.json`, `php.json` and `pwa.json` with the
implementation revision used by local Prismatica Check and
`npm run test:release`. Keep failure traces from `test-results/`. The required
PR job uploads the same reports. Check the literal browser titles and projects
below, including first-attempt status and retries.

| Behaviour                                                                  | Exact test                                                                                                                                              | Project                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Return timetable, original payment and overnight home arrival              | departure details prefill Price it; return tickets keep their two timetables through payment and editing                                                | Chromium and mobile Safari |
| Both payment writers reject stale coverage and preserve the draft          | Add expense for a booking fills the row waiting for it, and never pays for it twice                                                                     | Chromium and mobile Safari |
| Replacement rollback, original bytes and scoped deletion                   | managing a shared document preserves its booking and expense through replacement and deletion                                                           | Chromium and mobile Safari |
| Partial upload, retry, earlier ZIP restore and concurrent reuse            | documents and their links survive the NAS, a move on one device and an unlink on another                                                                | Chromium and mobile Safari |
| Earlier document-aware writer carries both originals and the moved matches | the document-aware baseline writes back without losing either original or reviving moved matches                                                        | Chromium                   |
| Frozen previous writer keeps offline edits through upgrade                 | the previous writer retains offline edits until it can restore and sync linked originals after updating                                                 | Chromium                   |
| Frozen previous writer cannot drop a pending original                      | the previous release cannot drop an original nobody holds yet, through a file or any receiver                                                           | Chromium                   |
| Production update and cold offline opening                                 | an update waits while an expense is being entered, then applies on Home / saved tickets reopen from a booking and an expense after a cold start offline | Chromium                   |

Local proof for implementation `4abf538298b645f5b621927bdc05a6829155f813`
used Node 24.21.0 and Playwright 1.61.1 on macOS.

- The focused report `playwright-report/focused-node24.json` records 12
  Chromium passes and nine iPhone-profile WebKit passes. The three older-writer
  cases passed in Chromium and were intentionally skipped in WebKit. There
  were no retries. Chromium used the offline switch. The WebKit test blocked
  HTTP and HTTPS requests after its offline switch produced internal errors on
  local Blob reads in the first probe.
- `npm run test:release` on that commit passed all 42 PHP cases, 14 in each
  project, and both production Chromium PWA cases. There were no skips or
  retries. The receiver tests used temporary loopback storage.
- Disposable controls rejected a malformed file through `npm run lint`, a
  missing PHP binary, a PHP server that could not bind, a wholly skipped
  receiver suite and a failing assertion after the real PWA offline checks.
  The workflow checks confirmed the release exit is blocking and that only
  main can reach the Pages build and deployment jobs.

The first bound Check on `bf996af` found eight keyboard failures. Manage
showed two active file pickers when the keyboard path expected one. Replace
file now switches the picker. In `playwright-report/picker-rework.json`, the
four exact `every changed screen fits, reads and works by keyboard` cases
at 320px light, 390px dark, 640px light and 1280px dark passed in both
Chromium and iPhone-profile WebKit. Both engines also passed the replacement
and existing document journeys. None of the 12 cases was skipped or retried.
The shared release command also passed all 42 PHP cases and both PWA cases,
with no skips or retries, on correction `8ca692cb59dcf1b0f61c0eda4efca8b7f26d04a1`.

The sealed reviews of `64580bc` and `44216b7` asked for four booking and payment
corrections. Each commit holds the fix, its proof and what the earlier test
missed.

| Rule that now holds                                                                                                                                                                                   | Checked on                                                                                                                                                        | Exact test                                                                                                                                                                    | Commit               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Only choosing a booking under **Pays for** claims it. Any other edit of a recorded payment saves                                                                                                      | A hotel, a UK ride and the old `transfer:<city>` key in the Expenses sheet; other keys share the line                                                             | Add expense for a booking fills the row waiting for it, and never pays for it twice                                                                                           | `7b4a3e1`            |
| Saving a purchase leaves its ride pointing at no other, and the ride it covers pointing at it. Saving only new times changes neither, and only the tick, or the ticket going, releases the other ride | The UK return in the booking form, all four ground rides through `bookNeed`; flights use `ticketBy`                                                               | departure details prefill Price it; return tickets keep their two timetables through payment and editing; counts the other direction as held when one return ticket covers it | `ae1a8d9`, `d86ff46` |
| A payment belongs to its own ride first and then covers the other, with or without a booking key                                                                                                      | All four ground rides; hotels, timed entries and flights read as before                                                                                           | The same two tests                                                                                                                                                            | `088f50e`            |
| One reference on both rides is one ticket, in capitals or not. The other ride has a ticket of its own when it has its own payment, a different reference, or a reference this ride lacks              | The UK return in the booking form, all four ground rides through `bookNeed`, and an older way out with its reference in the flight's slot; flights use `ticketBy` | The same two tests                                                                                                                                                            | `f13334c`, `219ff4d` |

The first pass at the second rule still released the other ride when a fare was
corrected and that ride had its own payment, and it lost the fare's return
wording. Its comparison had tried one save at a time. `d86ff46` corrects both.
The first pass at the fourth rule left an older way out's reference in its
flight's slot. `219ff4d` moves it to the ride, as the baseline did.

On `219ff4da64f74579c265acb68d7a175bdf84b7a1`, with Node 24.21.0 and Playwright
1.61.1 on macOS, both browser tests and the existing one for older transfer
references passed in Chromium and iPhone-profile WebKit
(`playwright-report/one-ticket.json`). `npm run test:release` passed all 42 PHP
cases and both PWA cases. There were no skips or retries. The code before the
fourth fix, and eight ways of getting that fix wrong, each failed one of the same
two tests in disposable copies. Thirteen separate reversals of the first three
fixes had each failed the named test on `d86ff46`. They were not repeated.

Earlier disposable comparisons with the baseline, up to `d86ff46`, covered 432
combinations of pointers, references, payments and a missing arrival, then 3,312
sequences of up to two steps, including deleting the other ride's payment. In
those, no ride held before was asked for again and no return fare lost its
wording. They left out the saves this change refuses, which is how a wrong
refusal got through. A third comparison, of 31,680 saves on the four rides at
`219ff4d`, included them. The 334 that were wrongly refused are now stored, read
and paid as on the baseline, and every other refusal has an intended reason. Of
the other saves, 69 are stored differently from `d86ff46`, all as on the baseline.
The comparisons are not kept here and are not acceptance evidence.

Two rare cases in older records remain:

- A way in paid without a booking key does not cover the way out once its leg has
  no arrival, as on the baseline.
- A way out keeps its reference in its flight's slot until its ticket is saved or
  first shared. Only its payment shows whose it is, so if that is deleted first,
  the flight reads as booked and the ride does not. The baseline did the same,
  though it also moved the reference when only times were saved, or when a ticket
  already shared was saved again.

Before the transition merge, the owner confirms main requires a PR with zero
additional GitHub approvals, no bypass, an up-to-date branch and the required
Actions-sourced `prismatica-gate` check with administrators included. Verify
that only main can deploy to the Pages environment. Check the expanded Gate
on the final PR head and its current GitHub test merge, including the shared
release step and the intended Chromium previous-writer cases. Record that
run alongside the local proof. Hold the merge if that evidence or protection
is missing, stale, skipped or failing.

After the exact-head Prismatica merge, compare the tree of that tested GitHub
merge commit with the tree of the main revision deployed by the Pages run
using `git rev-parse '<commit>^{tree}'` for each revision. On the real Pages
origin, open the app in a disposable browser profile and check that the Home
shell renders and Settings shows the deployed main SHA in **Version**. Record
those read-only observations before the release passport. If the deployment
is wrong, the owner uses a checked revert through the protected PR route.
