# systema

One offline-first PWA that runs your travel workflow — before, during and after
a trip — so you can offload memory and admin and stay present. Hold the
itinerary you generated in Claude, read it and tick it off offline, and log
expenses with almost no friction into a format that matches your sheet.

**Single app, not a suite. No marginal cost beyond an existing Claude
subscription.**

- **Two core jobs:** (1) frictionless expense capture into your sheet's format;
  (2) hold the itinerary so you can read it, tick things off and add photos,
  fully offline.
- **Offline-first installable PWA** — iPhone first, also fine on desktop.
- **Local-first** — IndexedDB is the source of truth on the device.
- **Static front end, hosted free** — no application server.
- **Bring-your-own-Claude** — the AI handoff is plain text in / plain text out,
  done in your own Claude subscription. The app calls **no** paid API.
- **No application server** — the app is the ledger. Expenses live in IndexedDB
  and export to CSV in your master sheet's column format when you reconcile.
  Optional: sync and backup through a Synology NAS you host (a token-gated PHP
  receiver) — the iPhone and the Mac stay in step; no third-party accounts, no
  API keys.

## Stack

| Concern       | Choice                                                   |
| ------------- | -------------------------------------------------------- |
| Framework     | Svelte 5 (runes)                                         |
| Build / dev   | Vite                                                     |
| Language      | TypeScript                                               |
| PWA / offline | `vite-plugin-pwa` (Workbox)                              |
| Local store   | Dexie.js over IndexedDB                                  |
| Plan render   | `marked` + `DOMPurify` (offline Markdown, sanitised)     |
| Routing       | Tiny hash router (no server rewrites; offline-safe)      |
| FX            | Frankfurter (ECB, no key), cached locally (Phase 2)      |
| Backup / sync | Self-hosted NAS (3-way merge) + ZIP backup files         |
| Tests         | Vitest (unit) + Playwright (Chromium + WebKit e2e)       |
| Styling       | Hand-rolled CSS design tokens                            |
| Host          | GitHub Pages (Cloudflare Pages is a drop-in alternative) |

## App shape

- **Home** — current trips first, then the **Trip journal**, then
  **Considering** (destinations being weighed, which are not trips yet);
  trips marked Done shelve into a **Trip
  journal** section (everything kept: plan, stops, notes, photos, expenses,
  journal). Each card names itself from its legs (e.g. `Barcelona → Bologna`);
  a trip about to move shows its next leave-by time. Covers: a single city's
  route sketch, a photo, or — for a multi-city trip — a journey card (cities,
  dates, rhythm); your choice per trip.
- **Insights** (`#/insights`) — decisions, not charts: what a day on the
  ground, food, an airport transfer (per person) or a place visited cost in
  each city — one question at a time, from each leg's real hours and each
  expense's own city, every figure with its sample size and nothing called
  "best" — plus airport-transfer notes, each trip's rhythm against its plan,
  per-category and per-trip totals, and what the numbers rest on (trip-wide
  spend kept apart, never split; unlinked and unpriced rows disclosed). An
  all-trips CSV exports in the master-sheet column format; the Google sheet is
  updated by pasting CSV when reconciling, not by a live service.
- **History import** — `scripts/import-travel-spending.mjs` converts a dump of
  the legacy Travel Spending sheet into a backup file the app imports (trips,
  cities with currencies, expenses, and visited stops inferred from ticket
  purchases). Generated files contain personal data — never commit them.
- **New trip** starts from a place, or a flight's link, and nothing else:
  **Save and add the rest later**. Dates, currency, money and bookings stay blank
  until they are known, and coming back is the same trip, not a new one. A link
  is kept exactly as it is and never fetched; where its address says the airports
  and date in words (the finder's own links do) they are offered, and used only
  when confirmed. The patterns (day trip, city break, two-city stopover…) are
  still there, and take what was typed with them.
- **Considering → Compare → Choose → a trip.** Add a destination by hand and
  type an option — a link alone is a start — or, when a finder search looks
  serious, pick the files it saved on Home (its `.csv` and, beside it, its
  `.config.json`, which says what that run priced for — used only for the table
  it names or sits beside, and only once it has been read; what it leaves out is
  called the usual allowance) and tick the trips worth
  comparing. The same table pastes from the file, the notebook or a spreadsheet
  without saying which: a notebook's row numbers, which a copy leaves without a
  heading, are lined up rather than read as a column. From JupyterLab, copy
  the **Tab** view: it shows each line of the file whole after its row number,
  so it keeps the file's fields, literal quotes and notes with a line break. A
  stray tab or malformed quoting in a Tab-view row is refused before import,
  and the copy needs the complete results header (City through Notes), so a
  header and rows clipped to the same width are refused with the header's line
  number. Start a paste with the table header. The preview uses that header
  to choose the format, and every refusal the header decides comes before any
  row is read. A copied table inside a note never becomes a new
  import, and a stray tab in CSV fails before preview. The **Comma** view
  is refused whole, including when its column names are quoted or a note
  opens with a quotation mark. Its cells
  cannot show whether a TAB belongs to a cell. A pandas `to_clipboard` copy has
  the same shape. Plain TAB copies without the extra blank header cell can
  still carry quoted multiline notes. Complete rows from an unfinished search
  count towards the preview's skipped rows.

  On Home, **Earlier Finder imports** opens destinations whose names once
  picked up a clipboard row number. Choose an original entry to read or edit
  its research, compare its options, or choose a trip. Existing links still
  open that entry. New results go to a clean destination for the city and
  country. Paste the results again to refresh its options with their existing
  IDs and notes. Each earlier entry has its own link and import number, even
  when two source rows had the same number. A result goes to the destination
  with the same city and the same country; a blank country counts as a country
  of its own. A countryless result never joins a known country, and the order
  of rows never changes where they go. A research prompt claims a previous
  visit only for a destination with no country, from a completed trip to its
  city chosen from it or from no destination. No trip records a country, and
  an older device can add one to a destination after its trip was chosen, so a
  destination with a country never claims a visit: its prompt says none is
  confirmed and not to assume a first one. Choosing an option still belongs to
  its original entry.
  A table that can't be
  lined up is refused — as is one with two headings for one column (`Out date`
  and `Out Date`) or a time no clock shows. A blank return day stays unknown. The search's price map and its older calendar exports
  share their first four columns with the results, so they are refused by name
  rather than imported as destinations with no flights; a row the search never
  found flights for is left out and counted. Each destination becomes an
  **Opportunity** — durable knowledge about the place, which outlives every
  fare — holding the **options** being weighed: one dates/airports/fares
  configuration each. An option written by hand is added up from its own parts
  — the fares you state (each in the currency it was really sold in, converted
  at the day's rate) plus your measured transfers and nights and the same party
  allowances the finder carries, so the two figures can be ranked against each
  other — and each card says which arithmetic it used; clock times are labelled
  with the airport whose time they are, and a return can never be dated before
  its outbound;
  where its dates span a night it asks where that night is spent, so an airport
  sleep typed by hand becomes the same trip shape a finder row would.
  Two places of the same name in different countries stay two destinations.
  **The fare comes first, and is never mixed with the rest.** It is per person,
  as quoted — the search's own total where there is one, since its legs are
  rounded apart — and it stands whether or not anything else is known. A leg with
  no fare makes it incomplete, never cheap; £0 is a fare. The **estimate** beside
  it is arithmetic, called that, with each line marked _your history_ or
  _allowance_ (nothing allowed for is something you must buy). Order by lowest
  fare, lowest estimate, most daytime or best per hour; ties say so, and where
  the lowest fare is not the lowest estimate the figures that turned it round are
  a tap away. Home shows both, each with its own dates.
  The finder has already ranked the world on true cost per usable hour (its hours
  are those between 08:00 and 20:00 local, not daylight), and none of that is
  recomputed; what it cannot know is
  you, so each figure is **re-priced from your own ledger** (what Stansted has
  really cost you, what you really pay for a hotel night, what a transfer in
  that city came to last time), with every substitution and every assumption
  left standing spelled out in plain words — no score, no weights. Your history is like with like: a room's price comes from the same size of party
  and from one stay at a time, what was paid for it over the nights it is known
  to have lasted (a stay with no dates is no sample),
  a visit's transfers from both directions, a payment still waiting for its rate
  from nowhere, and a city's name from the country's currency where two places
  share it — with how many payments, their spread and the latest one named.
  Alongside the
  money: the daytime hours on the ground, the clock time you would leave home
  (not a flat "early departure" penalty) and when you would be back, a sentence
  saying how each option differs from the leading one, and a warning when a fare
  is a fortnight old. Changing airports, dates, times, fares or hotel nights
  invalidates the affected search estimates. A hand-written overnight option
  with accommodation still undecided has no cost ranking and must name its
  sleeping arrangement before it can be chosen. Party sizes and allowances are
  visible; different party sizes receive no best-cost claim.
  **Choose this** lays out an ordinary trip — legs, times,
  airports, flight numbers, connections, the landing time back home, the hotel
  night, the destination's currency, and for a two-city row the stopover
  scenario — and says plainly what the row could not tell it. Nothing is priced:
  a quoted fare is not a payment, so the fares travel as **quotes** beside the
  ledger rows they will settle, and Book it offers the figure when the ticket is
  really bought — never counted in a total, an insight or the exported sheet
  until it is paid. Choosing throws nothing away: the options that
  lost, the dates that have gone and what you learned about the place are all
  still there, and the trip's Plan tab links back to them. A destination leaves
  Considering only while a trip from it is still to happen — once that trip is
  Done the place is open again, research and all. An opportunity with no dates
  still ahead and no trip chosen quietly reads as past.
  **Copy a research prompt** gives you a prompt for just the gaps that could
  change the decision (the way in from each airport and what it costs, anything
  closed on those dates, what must be booked), to run in whichever AI assistant
  you use and paste back. Editing an option keeps everything the edit does not
  touch — the search's own figures, its links, when the fare was checked — and a
  fare you change yourself replaces the search's total rather than sitting
  under it.

- **Before you go** — a card on the Plan tab: what is still unresolved, worked
  out rather than ticked. Every journey between places has its ticket: out, home
  and each hop in between, bought apart or not. One that rides on another ticket
  (a connection, a return) says whose, is held when that is, and is never a second
  thing to buy; a train or coach can be one you buy when you get there. A payment
  and a document belong to the flight they bought, so adding or moving a city
  never hands them to another one. Every line is derived from the trip itself, in the
  state its own record puts it: **planned** (you know how you are getting there
  and will pay on the day), **booked** (a reference, or a reservation that cost
  nothing — a free timed entry), **paid** (the ledger has it). A ride you buy at
  the machine is settled once you know which ride it is; a bed, a seat or a
  timed entry is not settled until it is held, so a hotel merely named reads as
  "chosen, not booked". Each thing's reference lives on the thing itself — a
  coach reference is never read as a booked flight. The list shrinks as the trip
  comes together and empties itself at the end. **Book it** records a booking
  once: the fare goes into Expenses — in whatever currency it was charged — and
  the mode, the ride's own departure and arrival times and its reference go onto
  the journey, so leave-by stops being a guess and £22 is never typed twice.
  Knowing how you are travelling is not the same as holding a ticket: a ride
  counts as sorted once it is booked, or once you say it is bought on the day
  and name the ride with its times or duration. A return purchase shares ticket
  coverage, never the other direction's timetable. Coverage follows the payment
  or reservation; deleting a payment keeps genuine booking references. Booking
  details and their payment are saved together or rolled back together. Choosing
  a trip likewise creates all its rows together. Unsupported currencies require
  a GBP amount before saving; supported currencies may await their day's rate.
  Anything sorted but not yet paid for keeps a **Price it** button, so a coach
  bought last week never has to be hunted down in Expenses. A
  return ticket is one purchase — tick "the same ticket covers the way back" and
  it settles both journeys without pretending they are one.
  Checking in is the one plain tick (the airline's window leaves no trace in the
  data), and it only appears within 48 hours of the flight. Under the derived
  lines, in the same card, is your own list (**Getting ready**, below); nothing
  on it ever settles a line above it, a payment or a booking.
- **Tickets and documents** — screenshots and PDFs, saved to the trip the moment
  they are picked from Photos or Files and matched later, to as many bookings and
  payments as they serve. One original is stored once; taking it off a booking,
  or deleting the expense it was a receipt for, leaves it with the trip, and only
  deleting it (or the trip) removes it. They open from the trip, the booking, the
  next departure and the reopened expense with no connection. Private: never in
  the journal, a cover, the trip pack or the shared photos. The card is open
  before the trip and folded from its start — leaving home (setting off for a
  booked ride to the airport or station, where its time plausibly meets the
  departure), or the first day in the zone that supplied it when leaving has no time — also with the app left open, when Next departure
  carries the next ticket; a fold or unfold of your own is kept until the app is
  closed.
- **Getting ready** — the half of a trip no booking covers: food, charging, the
  bag, the flat. Not a list copied from the last trip — ten rules, each shown
  with the fact about _this_ trip that earned it, so a 04:00 dash is fed and
  packed nothing like a four-night multi-city break and an airport sleep gets
  what only that night needs. Food runs in order (buy it, make it, take it out
  of the fridge). Anything the rules miss you add by hand, in the
  section you choose, and it is offered again on your next trip. A line that
  does not apply is put aside and kept, so it returns if the trip changes; a
  line of your own can be reworded or deleted; a step that waits on another says
  which one, in words. It is the second half of **Before you go**: **Add your
  own** is always there, the list opens a week before the recorded start,
  including trips with a date only, and
  folds away again once the trip is under way (from the same start as **Tickets
  and documents**), and a fold of your own wins. Adding a line shows the list
  until you next come back to the app or the trip starts; a reword under way
  keeps its line in view. A timed ride can bring the start forward once the
  booking is held or paid and the ride allows the departure buffer. A timed
  return alone supplies no start. A tick, skip, restore, delete or reword aimed at a line moved to a different
  section or removed elsewhere is refused. This includes rules that cease to
  apply when the legs change. Finish or cancel a reword before editing a
  second line, including when the first line changes on another device. The wording and section identify
  your line, so an identical replacement in the same section looks the same.
  Each tick and edit is made to the trip as stored, so two quick ticks, or a
  sync landing between them, never undo each other. A line already on the list
  is refused by name. Suggestions and saves keep other words you are typing.
  A save that fails — the trip
  deleted on another device, say — says so and keeps what you typed. Words
  typed and not yet saved are kept for the session: back on the tab they are
  where you left them; a reword whose line another device changes keeps its
  words, to add as a line of their own; and a trip a sync deletes leaves them
  on the trip list, to copy or dismiss.
- A trip is described by its **legs** — each city with its arrival and
  departure (as printed on the tickets, in that city's own time zone), where you
  slept (nothing / airport / hotel), an optional hotel/base, how you get in from
  the airport, and how you leave (airport or station, terminal, flight number,
  booking reference, how you get there and how long it takes, how early you want
  to be there). Getting in and getting out are two journeys, kept apart.
  Leaving home is a departure too, and so is getting home from the airport —
  both edited together on the trip's London end. A booked coach or train has its
  own departure and arrival printed on the ticket: given those, leave-by counts
  back from the service itself instead of from an assumed journey length — less
  the time it takes to reach it, then your spare minutes, which are not the same
  thing: past the spare it says when you must go. It says which it used, says
  when the time to reach it was never set, and warns when the ride reaches the
  airport later than you asked to be there. When you land and when you are home
  are two times; the second is given only when the ride home is known. From those the app derives the trip's shape (same-day dash,
  airport sleep, city break, multi-city, **two-city stopover** 1–4…), dates and
  name — so nothing has to be kept in sync by hand. A departure before its own
  arrival is refused, with how to fix it; other timing clashes are explained.
- **Two-City Stopover** is a starting point (New trip): pick one of the four
  scenarios from the flight finder, name the stopover and the destination, and
  the legs, the hotel night and the protected hop are laid out; drift from the
  pattern (land by ~11:00, hop after ~18:00 or before ~10:00, home after
  ~18:00) is noted, never blocked.
- Inside a trip, four tabs only:
  1. **Plan** — your pasted itinerary, rendered and readable offline, with an
     auto contents list and, at the top, a calm **Next departure** card: the
     next airport or station departure not yet gone (not the final flight
     home), `leave by = departure − buffer − journey − spare`, in plain words
     and stages (Later · Prepare · Leave by · Time to go · Plan B), refreshed
     once a minute — no ticking clock. Adjust changes the plan in a few taps;
     Calendar reminders saves an .ics with a "get ready" and a "leave now"
     alert per departure. A **Research prompt** builder pre-fills copy-ready
     Claude prompts — for a multi-city trip **one city at a time** (Research
     Bologna, Paste Bologna plan, then Barcelona), each with only that city's
     hours, base and transfers — in a format the app imports automatically.
     Your answers are kept for next time, except a companions line still in
     the app's own words ("party of 3"), which follows the trip's party size.
     Two modes: _plan a new route_, or _I already have the plan_. Once a
     journal is saved, the tab grows a Plan | Journal toggle.
  2. **Stops** — an ordered, tickable list of places grouped by city, with
     notes, discovery checklists, photos and, for major sites, a **visit
     anchor** (where to begin, the 10–20 minute version, three things to look
     for, a stretch, what can be skipped), plus off-plan moments in their
     city. Once you have left a city — its departure has passed, or the time
     you set off for its booked ride to the airport or station, and another leg
     follows — its places start folded under a heading with their count and
     how many are visited; a city with no departure time never folds, a fold or
     unfold of your own is kept while you open places and come back, and
     **Reorder plan** shows every city. **List | Map | Visited** keeps the planned route separate from actual
     visit history. **Go** opens Google Maps directions to the saved pin;
     **Find** searches by name and city when there is no pin. The map numbers
     show planned order, joined by straight sequence lines, with a separate
     Transfers overview. Drag pins or edit their coordinates in a stop. Map
     tiles need a connection unless already cached. Visited keeps **places visited** separate from **Moments**. Recorded
     visit times have their own order; untimed places are grouped by leg and
     listed in planned order for reference, with actual order explicitly unknown.
     Open a place to correct a late marking in its city's time zone, or clear an
     incorrect time. New markings on past or completed trips stay untimed.
     Linked Moments remain accessible at their place, without supplying its visit
     time. If notes or a pin change elsewhere while the editor is open, a stale
     save is refused and the draft stays available to copy before reloading.
     Unvisited places stay with the trip, ready for another visit. One tap
     **extracts stops from the plan**. Use **Paste revised plan** to review the
     new order, match renamed places, and apply the plan and Stops together.
     On a multi-city trip, choose a city or **The whole trip's plan** before
     reviewing a paste. The Research prompt's **Paste Verona plan** already
     selects Verona. A one-city revision replaces just that city's `# Verona`
     block, or adds one if it has none, and leaves every other city's text and
     Stops as they were (an added block may get a blank line before it). A headerless answer
     gets a city heading. The review refuses, keeps the draft and offers
     whole-trip review when the answer names another city or has several
     blocks, when the trip returns to the selected city or its plan has two
     blocks, when any heading in the replaced block or the answer (at any
     level, underlined, quoted, or once rendered, so emphasis or an entity
     cannot hide a name) names another city, when either holds raw HTML, or
     when the rendered page would show a level-1 heading the plan is not read
     by or any other part would show differently in **All cities** or a city
     filter. A link written in the overview or another city that jumps into
     the block being replaced or added also requires whole-trip review. Links that
     still reach the same place in the retained plan can stay, and the
     automatic contents list keeps working. A jump written in the plan or
     journal scrolls to that heading in the view you are reading and never
     leaves the Plan tab; the contents list scrolls to the plan's own
     heading even when it shares a name with one of the app's.
     Applying a paste leaves an Edit plan
     draft in place, to reopen against the plan it was written on.
     Reading is unchanged: a city's plan is every `# heading` that contains
     its name, so older headings such as **A morning in Verona**,
     **Verona2027** or **VERONAWEEKEND** stay in the Plan filter, city prompt,
     plan check and Stop extraction, and a returning city's blocks are read
     together. A lower heading that names a city stays part of its `#` block.
     Extract and Review Stops use the trip's city order when a saved heading
     matches equal-length city names. Within each block, extraction keeps its
     existing Route and fallback rules. For example, with only `## Day 1` and
     `### Belvedere`, it reads Belvedere. At `#### Belvedere` the place stays
     in the plan and can be added by hand.
     A recovered Stop can keep its visit and Moment link even when its
     original city heading was recorded before the trip had legs.
     **Edit plan** saves formatting verbatim when the extracted places are
     the same. For changes to the route, use **Review Stops for whole trip**.
     **Review Stops from plan** on the Stops tab uses the saved text. **Extract
     stops from the plan** asks you to try again if that text changed before
     it could write. Apply
     checks that the saved plan, legs and Stops still match the review. If
     they changed, the draft stays available. If the saved plan changed while
     you were away from **Edit plan**, reopening shows your draft for copying
     and offers to load the saved plan. Re-paste a missing city's plan
     to bring back its places and history from **Kept off the route**.
     When two of your places could be the same plan entry (a city the trip
     returns to, or a renamed place), the review asks which one it is, or
     whether it is new, before it applies. A city the trip visits twice never
     decides a new place's leg: it stays unassigned until you choose.
     Omitted places stay under **Kept off the route**, with visits, bookings,
     photos and Moments intact. Unchanged imported text updates; personal edits
     and existing pins stay. Missing pins can be filled from the new plan.
     Discovery items the plan wrote and you never ticked go when a revision no
     longer lists them; ticked items, your own and older ones stay.
     A place added by hand joins the leg the planned route ends in (or the leg
     you pick beside the box) and sits with that leg's places. Photos are kept
     exactly as taken, HEIC included; one this browser can't show offers
     **Save the original**. If storage fills part-way through a batch, the
     photos saved stay and **Retry** offers only the rest.
     Plan edits save after review; journal text still autosaves. Research
     prompts derive default companion wording from the current party size
     without rewriting what you type. Copying a prompt saves only the answers
     you changed, and untouched answers follow the saved trip.
  3. **Expenses** — capture is an amount and one tap: stable quick picks set the category; city, currency, date, destination and
     payment default from the leg you're in; the rest is under More details.
     What was bought under a heading before is offered as a tap; choosing it
     copies the words, so editing one never touches the other. **Pays for** ties
     a payment to the ticket or ride it bought, so nothing is entered twice.
     Trip-wide spend is an explicit choice. New entries get a likely-duplicate
     warning; editing saves the same record directly. Description names the
     purchase and defaults to the subcategory on new entries; Notes hold optional
     context. Invalid or ambiguous amounts cannot be saved.
     Non-GBP amounts save with no £ needed and **price themselves from the
     day's ECB rate** when online; a £ typed by hand is never re-priced.
  - **What happened?** (the spark in a trip's header) keeps something off the
    plan in seconds — a place found by accident, a changed plan, a missed bus,
    an encounter, with photos from the camera or the library. Open a Moment
    from List or Visited to view, enlarge, save or delete its photos. Optional
    map coordinates are in the editor; Stops → Map also places Moments by tap.
    Date-only and approximate memories keep their calendar date across cities;
    making a memory exact requires an actual clock time.
  4. **Export** — journaling prompt prefilled with the trip pack (recorded place visits,
     Moments in their own time order, a numbered photo list with stable references to attach
     in order; photo
     placeholders included), a **reconstruction prompt** for pre-app trips
     (expense trail as memory scaffold), journal paste-back and per-trip CSV.
- **Settings** (gear on Home) — backup health (last sync, changes not yet on
  the NAS, photos uploaded, last backup file), Sync now, Check NAS copy, full
  backup download (.zip), restore from a file (checked and previewed first,
  optionally filling blank fields on records already here),
  edits made on two devices to review, NAS sync setup, storage/install status.

## Develop

Use Node 24, as pinned in `.node-version`.

```bash
npm ci
npm run dev          # http://localhost:5173 (service worker enabled)
```

Other scripts:

```bash
npm run check        # svelte-check + tsc type-checking
npm run test         # unit tests (Vitest)
npm run test:e2e     # Playwright smoke (run `npx playwright install` once)
npm run test:release # isolated real PHP receiver and production PWA journeys
npm run build        # production build -> dist/ (manifest + service worker)
npm run preview      # serve the production build locally
npm run format       # Prettier
npm run lint         # Prettier and ESLint
```

## Testing

`npm run test` (Vitest) covers the pure logic: zone maths across clock
changes, leave-by and stages, .ics output, chronology, the two-city scenarios,
per-city prompts, plan blocks, anchors, `Book ahead:` lines, place visit history and planned Moment placement,
journal photo references, quick-capture defaults and duplicates, CSV round trip
(text a spreadsheet would run is exported as text; numbers stay numbers), coupled
fields in a merge (money, currency and its rate; a pin; a visit), documents and
their links, tickets for every hop and who covers them, insights, what the London airports and a hotel night have really cost, reading
and re-pricing a finder search (and refusing its price map), the four states of
the Before-you-go list, which preparation each trip shape earns,
NAS failure classes, EXIF — what a saved expense's £ comes to (a corrected
price stays corrected), leave-by from a booked coach's own timetable, the
fare as it was really quoted in two currencies, which section a line of
preparation belongs in — and that a snapshot from this version still passes
the **previous version's** validator and merge (frozen in
`tests/unit/fixtures`).

`npm run test:e2e` (Playwright) runs every flow on Chromium **and on WebKit
with an iPhone profile** (the iPhone's engine): Back and scroll restore, the
fixed shell (the document never scrolls, the bars never move), double-tap
policy, the expense `<dialog>` in the top layer, copying inside the tap and
the fallback sheet, itinerary zones and refusals, city-local maps and covers,
moments and library imports, quick capture and the CSV, a finder search through
to a chosen trip and a booked coach, a destination and an option written by
hand, a quoted fare through booking to a corrected price in Expenses, a sheet
making room for the on-screen keyboard, a trip from a place alone, documents
from capture to recovery, the journal's photographs enlarged, every changed
screen at four widths in light and dark (nothing off the side, AA contrast,
keyboard and focus), v3 → v4 → v5 database upgrades, and NAS sync, partial backups, retries and diagnostics against a fake
receiver. The Chromium compatibility cases require full Git history to run the
previous writer and the document-aware baseline. `npm run test:release` requires
PHP CLI and the Playwright browsers. It starts an isolated loopback receiver
and exercises current, previous and original PHP scripts, then runs the two
production PWA journeys. The required PR Gate runs the same command. The
Playwright reports keep the test titles, projects and outcomes in
`playwright-report/`, with failure traces in `test-results/`.
The [travel reliability closure](docs/travel-reliability-closure.md) lists the
focused proof route for Stop identity, plan revisions and photo originals.

### Tickets and documents

Open the covered ride in Before you go to change its times. Use **Open shared
ticket** to change its payment, reference or return coverage. The return ride
can arrive after midnight without moving the outbound leave-by time.

In Tickets and documents, **Manage** shows where a file is used. **Replace
file** lets you choose a new file, move those matches and keep the previous
original with the trip. **Take off** removes one match. **Delete document**
removes the original from the trip and synced devices after confirmation.

### On the iPhone (what emulation can't show)

Use the [physical iPhone acceptance](docs/iphone-mac-acceptance.md): 14–16
minutes on a disposable preview address with sync off and one synthetic trip
restored from a file, for the Files and Photos pickers, a PDF in the installed
app, pinch zoom, a cold start in Airplane Mode, a copy out of JupyterLab, folds
and kept words through Google Maps and app switches, and the iPhone keyboard.
It also names the automated test behind each guarantee it does not repeat. The longer check from the previous
release (Maps, Visited, camera, two devices) follows it.

See the [focused reliability review](docs/reliability-review.md) for confirmed
findings, compatibility decisions and the limits of automated iPhone evidence.

## Hosting

GitHub Pages serves a project site from `/<repo>/`, so the production build uses
`base: '/systema/'` (see [`vite.config.ts`](vite.config.ts)). The
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) workflow builds
and publishes on every push to `main`.

If you deploy to a custom domain, a user/organisation page, or Cloudflare Pages,
change `prodBase` to `'/'` in `vite.config.ts`.

## Deploy

Live at **https://ethan-ghoreishi.github.io/systema/**. The
[workflow](.github/workflows/deploy.yml) builds and deploys on every push to
`main` — just `git push`.

Hosting notes:

- GitHub Pages is free for **public** repos. On the Free plan a **private** repo
  can't use Pages — either keep it public (this repo has no secrets; the NAS
  URL/token live only on-device) or host the private repo on **Cloudflare Pages**
  (also free, the brief's named alternative).
- If the repo name isn't `systema`, set `prodBase` in `vite.config.ts` to
  `/<repo>/` so the Pages base path matches.

## Project structure

```
src/
  app.css                  Design tokens + base styles
  App.svelte               Shell + hash routing
  main.ts                  Mounts the app
  components/
    AppShell.svelte        Outer frame (centred, full height)
    TopBar.svelte          Per-screen top bar
    Icon.svelte            Inline icon set
    Keypad.svelte          Numeric keypad
    ExpenseCapture.svelte  Quick expense capture (native <dialog>)
    CopySheet.svelte       Text the clipboard refused, to copy or share by hand
    CurrencyField.svelte   Which currency a place is priced in (a real picker)
    NextDeparture.svelte   The calm leave-by card
    DepartureEditor.svelte A departure's plan (native <dialog>)
    MomentCapture.svelte   "What happened?" (native <dialog>)
    PastePlanDialog.svelte Paste one city's plan
    FinderImport.svelte    Take a Cheap-Trip Finder search (paste or .csv)
    BeforeYouGo.svelte     What is still unresolved, derived from the trip
    BookNeed.svelte        Record a booking: travel detail and expense at once
    TripDocuments.svelte   A trip's tickets and receipts: add, match, open
    AttachmentViewer.svelte One photo, screenshot or PDF, enlarged
    PhotoPicker.svelte     Take photo / Choose from library
    UpdateToast.svelte     Update / offline-ready toast
    TripCover.svelte       Trip cover (route sketch / photo / ribbon)
    CoverPicker.svelte     Choose/upload a trip's cover
    tabs/                  PlanTab, StopsTab, ExpensesTab, ExportTab
  routes/
    Home.svelte            Trip list + new trip
    NewTrip.svelte         A place, a flight link, or a pattern to start from
    Trip.svelte            Four-tab trip frame
    TripEdit.svelte        Legs editor + details + cover
    Opportunity.svelte     One destination, its options compared
    Settings.svelte        Backup health, restore, conflicts, NAS setup, storage
    NotFound.svelte
  lib/
    db.ts                  Dexie schema (Trip/City/Stop/Expense/Photo)
    router.svelte.ts       Reactive hash router
    connectivity.svelte.ts Online/offline state
    settings.ts            Settings model (pure, testable)
    settings.svelte.ts     Settings store (IndexedDB-backed)
    trips.ts               Trip + leg mutations, derived-field sync
    trip-shape.ts          Pure: name/shape/dates/nights from legs
    presets.ts             Starting-point templates (plain data)
    cover.ts               Pure SVG cover generators (sketch/ribbon)
    markdown.ts            Plan rendering (marked + DOMPurify)
    headings.ts            Pure heading parsing (contents list + split helper)
    tz.ts                  Pure: zoned wall clock ↔ instant (Intl), zone suggestions
    readiness.ts           Pure: leave-by, stages, next departure, .ics reminders
    moments.ts             Moments + place history + planned-list grouping
    exif.ts                Pure: a JPEG's capture time
    expense-defaults.ts    Pure: quick picks, defaults, trip-wide, duplicates
    nas-diagnostics.ts     Pure: failure classes, explanations, backoff, redaction
    copy.svelte.ts         Copy inside the tap, with a selectable fallback sheet
    ui-memory.ts           Per-screen scroll/view memory (session only)
    viewport.ts            On-screen keyboard handling, apart from layout
    currencies.ts          Currency suggestions
    format.ts              Pure helpers
    ids.ts                 UUID helper
    expenses.ts            Expense mutations + summaries
    sheet.ts               Travel Spending row formatting
    money.ts               Currency display helpers
    vocab.ts               Expense controlled vocabularies
    fx.ts                  Frankfurter FX + local cache
    stops.ts               Stop + checklist mutations, plan extraction
    photos.ts              Photo blobs (add / delete / download), originals checked
    attachments.ts         Documents, and what each one is for
    prompt.ts              Research-prompt builder (pure text assembly)
    export.ts              Trip pack, ZIP backup, add-only restore (+ dry run)
    zip.ts                 Minimal store-only ZIP (CRC-checked, ZIP64 when needed)
    sync.ts                Pure three-way merge for device-to-device sync
    conflicts.ts           Edits made on two devices: list + resolve
    backup-validation.ts   Backup/snapshot shape checks before any write
    nas.svelte.ts          NAS sync (photos first, merge, push), health, check
    download.ts            Clipboard + file download helpers
nas/systema-backup.php     Token-gated NAS receiver (self-hosted)
docs/nas-backup-setup.md   Synology setup + Tailscale/CGNAT notes
tests/
  unit/                    Vitest
  unit/fixtures/            The previous version's validator and merge (frozen)
  e2e/                     Playwright, Chromium + WebKit (iPhone profile): app
                           flows, layout, sync (fake NAS + real PHP), backups,
                           data safety, the v3 → v4 upgrade
  pwa/                     Update-while-editing test on two production builds
```

## Security & cost guarantees

- The app is the ledger. Your data lives in IndexedDB on the device and exports
  to CSV (per-trip or all-trips) in the master-sheet column format when you
  reconcile. **No trip data is sent anywhere** except the NAS you host. Two
  third parties are contacted, neither with anything of yours: `frankfurter.dev`
  for the day's ECB rate (it is told a currency pair) and
  `tile.openstreetmap.org` for map tiles on the Stops map (it is told which map
  squares you look at, which implies the city). The app calls no AI API.
- The app stores only the NAS receiver URL and its token, on this device. No
  other secrets, no accounts, no API keys.
- **Sync between devices (iPhone + Mac):** each device syncs through the NAS
  and keeps the last few snapshots it agreed on, so changes merge three ways
  instead of "last device wins": edits to different things combine; the same
  thing edited on both keeps the newer edit and lists the other in Settings to
  choose from; a deletion applies unless the other device edited the record.
  Values that only mean something together (an amount, its currency and the rate
  behind it; a pin; a visit and its time) are taken whole from one device, never
  half from each, and choosing the other version is refused once what is there
  has moved on.
  Clearing a field is an edit like any other — never an empty space for the
  other device's old text to flow back into.
  Coming back to the app syncs when the last attempt is over a minute old, so a
  leg changed on the Mac reaches an open research prompt on the iPhone without
  a tap once that change is on the NAS.
  Two devices pushing at the same moment would otherwise leave the NAS with a
  newest snapshot that is missing one of them: each push says which snapshot
  it was merged from, and the receiver (version 3) refuses one that has been
  overtaken (nothing written), so that device merges what landed and sends
  that instead. Against
  an older receiver the fork can still happen, and the merge then falls back to
  the newest snapshot both devices really share, so an edit one had already
  pushed is not undone; past even that, the difference is listed to review
  rather than applied quietly, and nothing is deleted. Each snapshot also
  carries a count of how much of each device's work it holds, so a device
  returning after months away is still known to be behind rather than ahead:
  what was deleted while it was gone stays deleted.
  Each photo uploads on its own and counts as backed up only once its size and
  SHA-256 are verified; one that keeps failing is listed with its reason and
  retried with a growing wait, while the data and every other photo still back
  up (an explicit partial-success state). Photos never leave because a
  snapshot lacks them (only an explicit delete does), and download one at a
  time. What comes down is stored only if it is the original that was recorded;
  one the NAS lacks or holds damaged stays listed — through other pushes, a
  restart, an interrupted or offline restore — until it arrives or you stop
  looking for it. A sync refused twice, or sent with no answer, says exactly that
  and is never shown as done. A new, reset or empty device merges before it pushes, so it can't
  replace the NAS copy; an idle sync writes and pushes nothing. A device still
  on the previous version keeps syncing safely: every new field is optional,
  and a snapshot without the newer tables deletes nothing.
- **Backup files:** Settings → Download full backup gives a ZIP — the data
  plus every photo, ticket and receipt as a normal image or PDF file — built one photo at a time, so the
  size of the library doesn't decide whether it works (ZIP64 past 4 GB), and a
  photo the device momentarily can't read is retried instead of failing the
  whole backup. Restore checks every checksum and shows what would be added before
  writing; it only ever adds what the device lacks, and only files whose bytes
  are the ones recorded (the rest are counted and left out; an interrupted restore
  says what it kept, and every original it could not store stays listed until it
  arrives or is given up). Older .json backups and NAS
  snapshot files restore too (a snapshot's photos are fetched from the NAS). A
  file or NAS snapshot with document links, an unassigned document, or an
  outstanding original uses version 2. The previous app refuses it before
  restore or sync. Update that device and retry to include its local edits.
  A document taken off a booking stays off after restore. Settings identifies
  original files whose digest could not be verified. A restore that would link
  records across trips is refused.
  One opt-in box, off by default, also fills fields a record here has left
  **blank** (an empty journal, say) from the backup — never over anything
  already written, and a group of fields that only mean something together
  only whole, so no information can be displaced; the preview counts them.
- **Test connection** tells apart the address, no connection, a CORS block, a
  refused token (or a receiver still on the token it shipped with, which refuses
  everyone) and an upload size limit. **Check NAS copy** verifies the NAS
  snapshot and that every photo it lists is on the NAS and is the one recorded
  (size, and digest where the receiver can say), names
  the missing ones, and queues any this device holds to upload again. The token
  is sent in a request header, not in the URL, so it stays out of the NAS's
  access log (a receiver older than version 3 only reads it from the URL — the
  app notices, falls back, and re-tries the header once a day so updating the
  receiver is enough to stop it); it never appears in a message, a stored
  diagnostic or a backup, and the Settings field keeps it hidden until you
  tap Show. The receiver's backup folder sits in the web root, so its files are
  served as ordinary static files, with only their names in the way: photos
  have always been named by random id, and snapshots now carry one too, while
  listing the folder is refused. The receiver also writes a deny rule and a
  blank index into the folder, which Apache honours and nginx does not — for a
  complete block, move the folder out of the web root (one line in the receiver,
  and reversible) or add the one-line nginx rule; the setup guide says how, and
  how to check which you have. See [`docs/nas-backup-setup.md`](docs/nas-backup-setup.md).
- The Cheap-Trip Finder hand-off is a **paste or a local file**, read on the
  device. systema never calls the finder, Google Flights or any fare service,
  and monitors no prices: the links on an option open Google Flights in your
  browser so you can re-check a fare yourself.
- No paid hosting, no metered AI, no paid backend. If a feature would need
  ongoing payment, it isn't built — a free alternative is used or it's flagged.

## Build phases

- [x] **Phase 0** — scaffold, installable PWA shell, design tokens, Settings, CI.
- [x] **Phase 1** — data model, Home + create-by-preset, four-tab trip frame,
      Plan tab (Markdown render + auto contents list + departure countdown).
- [x] **Phase 2** — Expenses tab (keypad, dependent chips, FX cache, per-person
      helper, skeleton rows, running total + per-category summary). Non-GBP rows
      price themselves from the day's ECB rate when online.
- [x] **Phase 3** — Stops tab (ordered tickable list, notes, checklist, local
      photos, reorder) + deterministic "split plan by headings".
- [x] **Phase 4** — Export tab (trip-pack Markdown + prefilled journaling prompt;
      full JSON backup and import for device transfer).
- [x] **Phase 5** — PWA polish: prompt-style update + offline-ready toast,
      precache + FX runtime cache, persistent-storage request, install flow.

**All phases complete.** See [Deploy](#deploy) to publish.

## Parked (future options)

Reading text out of documents, a file manager across trips, tags, fare
monitoring, hotel search,
weather, a configurable scoring model for options, a separate saved-places
library. Also parked: strict JSON itinerary import, an accreting lens library, a configurable template
engine, AI-assisted candidate sorting, logistics beyond the countdown, journal
import, and photo-to-lens tagging. Deliberately not built — kept simple.

Restore and manual Sync check held originals against their recorded identity,
even when the manifest agrees. A damaged local copy stays in place until a
verified replacement arrives. Settings offers any readable previous copies
for download. Routine background sync transfers changes and retries known
problems without re-reading the whole photo library.
