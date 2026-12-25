---
id: 20261225-make-ticket-changes-safe-and-verify-syst-2539
contractId: 20261225-make-ticket-changes-safe-and-verify-syst-2539
patchId: 5fb68301537a859f94fcc558fbb4d327368bcbec
reviewer: claude
state: sealed
verdict: approve
createdAt: 2026-12-25T04:32:06.700Z
sealedAt: 2026-12-25T04:40:36.837Z
---

# Review: Make ticket changes safe and verify Systema releases before merge

> A fresh-eyes review, bound to one exact diff. If the code changes after this,
> the seal breaks and the review must be redone — the maths checks, not the chat.
> A Fresh Reviewer is a NEW session that did not build this diff.
> The same provider is fine — what must not be reused is the session that wrote
> the code, because it already believes the diff is right.

- **Contract:** 20261225-make-ticket-changes-safe-and-verify-syst-2539
- **Issue:** https://github.com/ethan-ghoreishi/systema/issues/36
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Diff patch-id:** `5fb68301537a859f94fcc558fbb4d327368bcbec`
- **Computed by:** prismatica 0.13.0 · build sha256:20755b1b381377fd · installed package, not registry-verified

## The Delta this change was framed from

# Open and edit the selected journey with its shared purchase available separately. Manage a saved file where it is listed, change its matches or choose a replacement, and remove an original only by a clearly scoped action.

_approved · about "prepare-bookings-and-departures" step 2_

## Today

Opening the covered ground return opens the payment owner's journey. Delete is hidden under Match, and correcting a file takes several separate steps.

## Instead

Open and edit the selected journey with its shared purchase available separately. Manage a saved file where it is listed, change its matches or choose a replacement, and remove an original only by a clearly scoped action.

## Keep

- A reference alone records a reservation without spending. One purchase keeps its original ledger row, and a document can serve several places from one private original.

## New assumptions

_none_

## Show me

Before review, run the actual Check and shared PHP/PWA command on the committed implementation. A known malformed input must fail the same formatting entry that Check calls. An absent receiver or skipped expected case must fail the release command, and a deliberate failing PWA assertion must reach a non-zero exit. Use disposable local controls and restore the clean candidate before gathering positive evidence. Review the workflow itself to prove those exits fail the required job and branch dispatch cannot deploy. After owner-approved publication, use the final PR run to confirm this wiring with the new steps and required receiver, PWA and previous-client cases all executed. No intentionally broken PR, extra review or second full local matrix is needed.

First test the two payment writers. Recreate the stale Expenses case with £17 typed before a £22 shared purchase arrives. The stale save must leave exactly the same £22 expense ID and retain the draft. Change a covered return from 22:30 to 23:40 with an arrival after midnight. After reload the outbound is still 04:00, the purchase is still £22, and home information uses the new next-day arrival while leave-by remains tied to the outbound. Extend the existing Playwright titles 'departure details prefill Price it; return tickets keep their two timetables through payment and editing' and 'Add expense for a booking fills the row waiting for it, and never pays for it twice'. Use the unit coverage case and existing city-transfer, separate-ticket, payment removal and legacy controls to cover the sibling directions and reference-only cases without repeating the whole UI for each. Check the booking and document links, the Next departure and Home timing consumers, and reuse existing calendar and cost tests for unaffected behaviour. If the stale or direct writer can still pay the covered side, fix the save boundary before review.

First replace a PDF with distinct bytes and two matches. Deliberately fail a write after one mutation and verify that no changes persist. On success, the new file serves the original booking and expense by their unchanged IDs. The old PDF remains readable from the trip and an earlier unlink does not become a new match. Add the exact browser title 'managing a shared document preserves its booking and expense through replacement and deletion'. Use one booking and one expense. Also check unmatched files and legacy matches through the unit selection assertions. Check invalid file, cancel, global delete and one offline reader, and reuse existing privacy tests. In the existing two-device document journey, let replacement metadata arrive while one upload fails, then retry and verify the new bytes and old file, with no duplicate matches. Restore an earlier ZIP once and verify it preserves the transfer, and reuse the existing delete-versus-concurrent-use and real previous-writer checks. The frozen previous-writer journey predates current document support. Exercise one bounded write-back using the immediately preceding app from the lane baseline as well, to verify that a document-aware older client can make an independent edit while carrying the old and new originals and link decisions. If either device loses access to the old file during replacement, or a restored file regains a moved match, fix the lifecycle before adding UI polish.

Record the exact implementation revision, literal browser titles, projects and pass/skip/retry outcomes beside the existing acceptance notes. Keep the actual PHP, PWA and prior-writer results and link the final PR run. The Vitest titles prove the two state rules, the browser results prove interaction and persistence, and the owner observations cover branch settings and native device behaviour. Run focused failures before final Check to shorten feedback cycles. Hand off one coherent patch with the point of failure and proof route for each safeguard.



## Re-review after a rejection — scoped to the rework

The last review of this contract asked for changes. This is NOT the whole plan
restated: it is what changed since the previously reviewed head, the findings
that review recorded, and the paths the rework touched — read any file you need
from the lane. The same Check already bound to this head is not to be rerun
wholesale.

**Approved intent:** `.prismatica/intents/20261225-make-ticket-changes-safe-and-verify-syst-2539.md`

**What changed since the previously reviewed head:**

```diff
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index 5ba5ba357f8340085600310ff357b4b7985e65c3..5630cb149a144bc97796b53447cd1634760d50aa 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -443,32 +443,52 @@ and existing document journeys. None of the 12 cases was skipped or retried.
 The shared release command also passed all 42 PHP cases and both PWA cases,
 with no skips or retries, on correction `8ca692cb59dcf1b0f61c0eda4efca8b7f26d04a1`.
 
-The sealed review of `64580bc` asked for three booking and payment corrections.
-Each commit holds the fix, its proof and what the earlier test missed.
+The sealed reviews of `64580bc` and `44216b7` asked for four booking and payment
+corrections. Each commit holds the fix, its proof and what the earlier test
+missed.
 
-| Rule that now holds                                                                                                                                                                                   | Checked on                                                                                            | Exact test                                                                                                                                                                    | Commit               |
-| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
-| Only choosing a booking under **Pays for** claims it. Any other edit of a recorded payment saves                                                                                                      | A hotel, a UK ride and the old `transfer:<city>` key in the Expenses sheet; other keys share the line | Add expense for a booking fills the row waiting for it, and never pays for it twice                                                                                           | `7b4a3e1`            |
-| Saving a purchase leaves its ride pointing at no other, and the ride it covers pointing at it. Saving only new times changes neither, and only the tick, or the ticket going, releases the other ride | The UK return in the booking form, all four ground rides through `bookNeed`; flights use `ticketBy`   | departure details prefill Price it; return tickets keep their two timetables through payment and editing; counts the other direction as held when one return ticket covers it | `ae1a8d9`, `d86ff46` |
-| A payment belongs to its own ride first and then covers the other, with or without a booking key                                                                                                      | All four ground rides; hotels, timed entries and flights read as before                               | The same two tests                                                                                                                                                            | `088f50e`            |
+| Rule that now holds                                                                                                                                                                                   | Checked on                                                                                                                                                        | Exact test                                                                                                                                                                    | Commit               |
+| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
+| Only choosing a booking under **Pays for** claims it. Any other edit of a recorded payment saves                                                                                                      | A hotel, a UK ride and the old `transfer:<city>` key in the Expenses sheet; other keys share the line                                                             | Add expense for a booking fills the row waiting for it, and never pays for it twice                                                                                           | `7b4a3e1`            |
+| Saving a purchase leaves its ride pointing at no other, and the ride it covers pointing at it. Saving only new times changes neither, and only the tick, or the ticket going, releases the other ride | The UK return in the booking form, all four ground rides through `bookNeed`; flights use `ticketBy`                                                               | departure details prefill Price it; return tickets keep their two timetables through payment and editing; counts the other direction as held when one return ticket covers it | `ae1a8d9`, `d86ff46` |
+| A payment belongs to its own ride first and then covers the other, with or without a booking key                                                                                                      | All four ground rides; hotels, timed entries and flights read as before                                                                                           | The same two tests                                                                                                                                                            | `088f50e`            |
+| One reference on both rides is one ticket, in capitals or not. The other ride has a ticket of its own when it has its own payment, a different reference, or a reference this ride lacks              | The UK return in the booking form, all four ground rides through `bookNeed`, and an older way out with its reference in the flight's slot; flights use `ticketBy` | The same two tests                                                                                                                                                            | `f13334c`, `219ff4d` |
 
 The first pass at the second rule still released the other ride when a fare was
 corrected and that ride had its own payment, and it lost the fare's return
 wording. Its comparison had tried one save at a time. `d86ff46` corrects both.
-
-On `d86ff465f3a257ceba26fc84e4de5dcf86dd06ac`, with Node 24.21.0 and Playwright
-1.61.1 on macOS, both browser tests passed in Chromium and iPhone-profile WebKit
-(`playwright-report/family-rework.json`). `npm run test:release` passed all 42
-PHP cases and both PWA cases. There were no skips or retries. Thirteen separate
-reversals of these fixes, in disposable copies, each failed the named test.
-
-Disposable comparisons with the baseline covered 432 combinations of pointers,
-references, payments and a missing arrival, then 3,312 sequences of up to two
-steps, including deleting the other ride's payment. Saves this change refuses on
-purpose were left out. No ride held before is now asked for again, and no return
-fare loses its wording. The comparisons are not kept here and are not acceptance
-evidence. One rare case still reads as it did on the baseline: a way in paid
-without a booking key does not cover the way out once its leg has no arrival.
+The first pass at the fourth rule left an older way out's reference in its
+flight's slot. `219ff4d` moves it to the ride, as the baseline did.
+
+On `219ff4da64f74579c265acb68d7a175bdf84b7a1`, with Node 24.21.0 and Playwright
+1.61.1 on macOS, both browser tests and the existing one for older transfer
+references passed in Chromium and iPhone-profile WebKit
+(`playwright-report/one-ticket.json`). `npm run test:release` passed all 42 PHP
+cases and both PWA cases. There were no skips or retries. The code before the
+fourth fix, and eight ways of getting that fix wrong, each failed one of the same
+two tests in disposable copies. Thirteen separate reversals of the first three
+fixes had each failed the named test on `d86ff46`. They were not repeated.
+
+Earlier disposable comparisons with the baseline, up to `d86ff46`, covered 432
+combinations of pointers, references, payments and a missing arrival, then 3,312
+sequences of up to two steps, including deleting the other ride's payment. In
+those, no ride held before was asked for again and no return fare lost its
+wording. They left out the saves this change refuses, which is how a wrong
+refusal got through. A third comparison, of 31,680 saves on the four rides at
+`219ff4d`, included them. The 334 that were wrongly refused are now stored, read
+and paid as on the baseline, and every other refusal has an intended reason. Of
+the other saves, 69 are stored differently from `d86ff46`, all as on the baseline.
+The comparisons are not kept here and are not acceptance evidence.
+
+Two rare cases in older records remain:
+
+- A way in paid without a booking key does not cover the way out once its leg has
+  no arrival, as on the baseline.
+- A way out keeps its reference in its flight's slot until its ticket is saved or
+  first shared. Only its payment shows whose it is, so if that is deleted first,
+  the flight reads as booked and the ride does not. The baseline did the same,
+  though it also moved the reference when only times were saved, or when a ticket
+  already shared was saved again.
 
 Before the transition merge, the owner confirms main requires a PR with zero
 additional GitHub approvals, no bypass, an up-to-date branch and the required
diff --git a/src/lib/needs.ts b/src/lib/needs.ts
index b252f8765e58e8bddbfd68684e9f55ae3105cc2e..cdf86f0b01d8e969cab4e3be14c79be5bf5a854c 100644
--- a/src/lib/needs.ts
+++ b/src/lib/needs.ts
@@ -582,8 +582,8 @@ export function tripNeeds(
   const ukBack =
     paid(expenses, 'transfer-uk:back', 'Airport transfer (UK) — return') ??
     older.get('transfer-uk:back');
-  // A ride is on its partner's ticket while that ticket is paid or reserved. Where
-  // older records point both ways, a reference on each is a ticket each.
+  // A ride is on its partner's ticket while that ticket is paid or reserved. Where older
+  // records point both ways and each has a reference, nothing says which one holds it.
   const coverageHeld = (
     key: string,
     plan: DepartPlan | undefined,
@@ -1123,9 +1123,14 @@ export async function bookNeed(
       throw new Error(
         'This journey is on a shared ticket. Open that ticket to change the purchase.',
       );
+    // One reference on both rides, in capitals or not, is one ticket. A different one
+    // there, or none here to match it, is a ticket of its own.
+    const otherRef = details.other?.transferRef?.trim();
     if (
       input.bothWays === true &&
-      (!partner || partner.paymentId || (!details.bothWays && details.other?.transferRef?.trim()))
+      (!partner ||
+        partner.paymentId ||
+        (!details.bothWays && otherRef && otherRef.toLowerCase() !== ref?.toLowerCase()))
     )
       throw new Error('The other journey is unavailable or already has a ticket of its own.');
     // Left as it was, the tick still stands, even where the other ride has since been
@@ -1241,9 +1246,9 @@ export async function bookNeed(
         await db.cities.update(leg.id, {
           ...(inbound && journeyChanged ? { entry: merge(leg.entry) } : {}),
           ...(!inbound && journeyChanged
-            ? { exit: merge(paying || input.ref !== undefined ? details.plan : leg.exit) }
+            ? { exit: merge(purchase ? details.plan : leg.exit) }
             : {}),
-          ...(inbound && coverageChanged ? { exit: { ...leg.exit, coveredBy: nextCoverage } } : {}),
+          ...(inbound && coverageChanged ? { exit: coverage } : {}),
           ...(!inbound && coverageChanged ? { entry: coverage } : {}),
         });
     }
diff --git a/tests/e2e/booking-workflow.spec.ts b/tests/e2e/booking-workflow.spec.ts
index d3f7b15c9500648b67f300caa9d34b2e9e65275b..f04122bc6fc237be1fa4df9039267187a928b22f 100644
--- a/tests/e2e/booking-workflow.spec.ts
+++ b/tests/e2e/booking-workflow.spec.ts
@@ -167,14 +167,14 @@ test('departure details prefill Price it; return tickets keep their two timetabl
       };
     }, id);
   expect((await state()).rows).toHaveLength(0);
-  // The separate reservation is cleared deliberately before joining the purchase.
-  await page.evaluate(async (id) => {
-    const { db } = await import('/src/lib/db.ts');
-    const trip = (await db.trips.get(id))!;
-    await db.trips.update(id, { homeward: { ...trip.homeward, transferRef: undefined } });
-  }, id);
+  // It is one ticket after all, so this ride gets the reference the other one has.
+  await page.getByLabel('Booking reference', { exact: true }).fill('HOME');
   await save(page);
   await expect(need(page, 'Getting to STN')).toContainText('£22');
+  expect((await state()).homeward).toMatchObject({
+    transferRef: 'HOME',
+    coveredBy: 'transfer-uk:out',
+  });
   const ticket = await page.evaluate(async (id) => {
     const { db } = await import('/src/lib/db.ts');
     const { addDocuments } = await import('/src/lib/attachments.ts');
@@ -334,14 +334,17 @@ test('departure details prefill Price it; return tickets keep their two timetabl
       // Save on this ride, then: each ride's stored pointer, what each reads as,
       // and every payment with the ride it is for and whether it is worded as a return.
       const name = (key?: string) => (key === own ? 'own' : key === other ? 'other' : key);
+      const uk = own.startsWith('transfer-uk');
+      const plans = async () => {
+        const { trip, city } = await stored();
+        const rides = uk ? [trip.outbound, trip.homeward] : [city.entry, city.exit];
+        return first ? rides : rides.reverse();
+      };
       const save = async (input: object) => {
         await bookNeed((await stored()).trip, (await needs())[0], { amountGBP: 0, ...input });
-        const { trip, city, rows } = await stored();
-        const plans = own.startsWith('transfer-uk')
-          ? [trip.outbound, trip.homeward]
-          : [city.entry, city.exit];
+        const rows = (await stored()).rows.filter((e) => e.amountGBP);
         return {
-          pointers: (first ? plans : plans.reverse()).map((plan) => name(plan?.coveredBy)),
+          pointers: (await plans()).map((plan) => name(plan?.coveredBy)),
           reads: (await needs()).map((n) => `${n.state}${n.coveredBy ? ' on the other' : ''}`),
           paid: rows.map((e) => [name(e.need), e.amountGBP, e.description.endsWith('(Return)')]),
         };
@@ -369,7 +372,33 @@ test('departure details prefill Price it; return tickets keep their two timetabl
       // Paid for itself before booking keys: still its own payment to correct.
       await start({ coveredBy: other }, { transferRef: 'THEIRS' }, [17, {}]);
       const older = await save({ amountGBP: 18 });
-      results.push({ ticked, timesOnly, corrected, alone, unticked, older });
+      // One reference on both rides is one ticket: priced or not, stored on both or typed
+      // now, or still in the flight's slot, where an older way out kept it. Each ride has
+      // its own copy as it was written, and none is left behind to pass for the flight's.
+      const ref = { transferRef: 'NX123' };
+      const slot = { ref: 'NX123' };
+      const named: [number, object] = [0, { need: `transfer:${cityId}`, notes: 'Booking NX123' }];
+      const joined = [];
+      for (const [mine, theirs, input, row] of [
+        [ref, ref, {}],
+        [ref, ref, { amountGBP: 22 }],
+        [{}, ref, { amountGBP: 22, ref: 'nx123' }],
+        ...(uk ? [] : [[first ? ref : slot, first ? slot : ref, {}, named] as const]),
+      ] as const) {
+        await start(mine, theirs, row);
+        const saved = await save({ bothWays: true, ...input });
+        const refs = (await plans()).map((plan) => ({ ...plan, coveredBy: undefined }));
+        joined.push({ ...saved, refs });
+      }
+      // A different reference there, or none here to match it, is a ticket of its own.
+      const separate = [];
+      for (const mine of [{ transferRef: 'OTHER' }, {}]) {
+        await start(mine, ref);
+        const before = JSON.stringify(await stored());
+        const refused = await save({ bothWays: true, amountGBP: 22 }).catch((e) => e.message);
+        separate.push({ refused, unchanged: JSON.stringify(await stored()) === before });
+      }
+      results.push({ ticked, timesOnly, corrected, alone, unticked, older, joined, separate });
     }
     return results;
   });
@@ -408,6 +437,21 @@ test('departure details prefill Price it; return tickets keep their two timetabl
         reads: ['paid', 'booked'],
         paid: [['own', 18, false]],
       },
+      joined: [
+        { paid: [], transferRef: 'NX123' },
+        { paid: [['own', 22, worded]], transferRef: 'NX123' },
+        { paid: [['own', 22, worded]], transferRef: 'nx123' },
+        ...(worded ? [] : [{ paid: [], transferRef: 'NX123' }]),
+      ].map(({ paid, transferRef }) => ({
+        pointers: [undefined, 'own'],
+        reads: [paid.length ? 'paid' : 'booked', 'booked on the other'],
+        paid,
+        refs: [{ transferRef }, { transferRef: 'NX123' }],
+      })),
+      separate: Array(2).fill({
+        refused: expect.stringContaining('already has a ticket of its own'),
+        unchanged: true,
+      }),
     })),
   );
 });
diff --git a/tests/unit/needs.test.ts b/tests/unit/needs.test.ts
index d0f6f8f780388f65c8fbb9062ac912ad32eec371..71a0743170b11f15b47ac9ff3065dec5d770edca 100644
--- a/tests/unit/needs.test.ts
+++ b/tests/unit/needs.test.ts
@@ -395,10 +395,16 @@ describe('what is left before a trip', () => {
       expect(
         rides(crossed.mine, { ...crossed.theirs, transferRef: 'OLD' }, [expense({ need: own })]),
       ).toEqual(['paid', `booked on ${own}`]);
-      // Two references are two tickets.
-      expect(
-        rides({ ...crossed.mine, transferRef: 'A' }, { ...crossed.theirs, transferRef: 'B' }),
-      ).toEqual(['booked', 'booked']);
+      // With a reference on each, the same one or not, neither can be named the holder.
+      for (const transferRef of ['A', 'B'])
+        expect(
+          rides({ ...crossed.mine, transferRef: 'A' }, { ...crossed.theirs, transferRef }),
+        ).toEqual(['booked', 'booked']);
+      // With one pointer it can, even where the covered ride has a copy of the reference.
+      expect(rides({ transferRef: 'A' }, { ...crossed.theirs, transferRef: 'A' })).toEqual([
+        'booked',
+        `booked on ${own}`,
+      ]);
 
       // A payment with no booking key is still its own ride's, and still covers the other.
       const older = expense({
```

**Paths the rework touched:**

- `docs/iphone-mac-acceptance.md`
- `src/lib/needs.ts`
- `tests/e2e/booking-workflow.spec.ts`
- `tests/unit/needs.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
f13334c Family: one reference on both rides is one ticket

Invariant: the other ride has a ticket of its own when it has its own payment,
or a reference that this save does not leave here too. The same reference on
both rides is one return ticket.

bookNeed took any reference on the other ride to mean a separate ticket, so
"The same ticket covers the way back" was refused for a return whose one
reference was on both rides. The way through was to erase it from the other
ride. The two are now compared, ignoring case because each is typed by hand,
and the other ride's copy is left as it was written.

What the last rework missed: this refusal came in with this change, next to the
pointers that rework corrected. Every test with a reference on both rides used
two different ones, and the comparison with the baseline left out the saves
this change refuses, which is where the fault was. This time the refusals were
compared too, over 31,680 saves on all four rides. The 334 wrong ones now read
and pay as they did on the baseline. Every other save is as it was.

Siblings probed: an older way out with its reference still in the flight's
slot, ticked from either ride; a reference that differs only in case; and
unticking, then ticking again.

Consumers: bookNeed is the only writer, behind both booking forms, for
transfer-uk:out, transfer-uk:back, transfer-in and transfer-out. Checked clean:
- coverageHeld. Pointers both ways with the same reference name no holder.
  Treating them as one ticket would leave each ride covered by the other, with
  no purchase to open, so both stay open to edit.
- Expenses, documents, Insights and the home screens read whose ticket a ride
  is on, never the reference. The departure editor and backups only store it.
- Flights use ticketBy and are untouched.
Still refused, as planned: a different reference, a reference only on the other
ride, a payment of its own, and purchase edits on a covered ride.

Proof: 'departure details prefill Price it; return t
… (truncated)

47c0477 Bind the one-reference evidence to f13334c

Adds the fourth correction to the booking and payment evidence: the rule, what
was checked, the tests, and the runs on f13334c. It also says why the earlier
comparison could not show the fault: it left out the saves this change refuses.

Records one limit found while checking older records. A way out can still have
its reference in its flight's slot, and deleting its payment then makes that
flight read as booked. The baseline does this too until a save moves the
reference. Curing it means changing expenses.ts or readiness.ts, which are
outside this change.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QFUx93MfuJQjnF2f1hMkEg

219ff4d Family: one reference on both rides is one ticket (second pass)

Invariant: a ride's reference belongs to the ride. Saving its ticket, or first
putting it on the other ride's ticket, takes an older reference out of the
flight's slot.

f13334c let an older way out join the way in's ticket but left its reference in
the flight's slot, where only the old payment row says whose it is. Deleting
that row then made the flight home read as booked with the coach's reference.
Ticking from the way out left it there too when bookNeed was called with no
price or reference; the form always sends the reference. The baseline moved it
in both cases, and 4abf538 stopped doing so. Both writes now start from the plan
as it is read, which removes a special case.

This corrects 47c0477, which said the cure lay outside this change. That is true
only of a ride whose ticket has not been saved since.

What the first pass missed: it checked what each save reads as and passed over
nine that were stored differently from the baseline. The contrasting case was
the next step, deleting the old row.

Checked over the same 31,680 saves. The 334 that were wrongly refused are now
stored, read and paid exactly as on the baseline. 69 others changed: each is now
stored as on the baseline, and reads and pays as before. No refusal changed.
With only the code changed, the other 35 tests in booking-workflow.spec.ts
passed; the one failure was f13334c's own expectation that the slot stays put.

Proof: 'departure details prefill Price it; return tickets keep their two
timetables through payment and editing' now reads both rides' stored references,
so undoing either edit fails it. 'editing a legacy transfer keeps its reference
out of the flight slot when restamping its payment' already held the rule for a
priced save.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QFUx93MfuJQjnF2f1hMkEg

a89f8b5 Bind the one-reference evidence to 219ff4d

Replaces the evidence for f13334c with the runs on the second pass, and corrects
what 47c0477 said about older records: saving or first sharing a ticket does move
its reference out of the flight's slot. What remains is a ride whose ticket has
not been saved since.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QFUx93MfuJQjnF2f1hMkEg

804c455 Say which commit each booking comparison and reversal ran on

The evidence paragraph for 219ff4d also carried last round's thirteen reversals
and first two comparisons, which ran up to d86ff46 and were not repeated. It now
says so, and that only the saves corrected this round are stored differently.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QFUx93MfuJQjnF2f1hMkEg

e1f33a5 Record the passing Checks at 47c0477, a89f8b5 and 804c455

Written by the Prismatica CLI. 219ff4d is the final code and tests, and 804c455
the final evidence.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01QFUx93MfuJQjnF2f1hMkEg
```

**Findings from the previous review:**

```json
[
  {
    "family": "One reference on both rides is one ticket",
    "summary": "bookNeed in src/lib/needs.ts:1126-1130 refuses 'The same ticket covers the way back' whenever the other ride has any stored reference. It never compares that reference with this ride's own (ref, line 1111), so a return ticket whose single reference is recorded on both rides is refused as 'already has a ticket of its own'. Baseline saves it as one payment covering both rides. The plan keeps only 'a genuine separate payment or reservation' separate, and ac-2 says a return fare covers its eligible partner. The only way through is to erase the other ride's stored reference, and that booked ride then reads 'not booked yet' until the purchase is saved. Instances, all refused on HEAD and accepted on fe0a6fe: transfer-uk:out, transfer-uk:back, transfer-in:<city> and transfer-out:<city>, reproduced in the booking sheet with an amount, both with the reference already on both rides and with it typed in the same save; the same four with the box ticked and no amount, reproduced through bookNeed; and transfer-in:<city> when the way out's reference is still in the flight's slot (legExit), reproduced through bookNeed. Clean, refused as planned: different references, a reference only on the other ride, an other ride with its own payment, and purchase changes on a covered ride. Clean, no change needed: rides already covered, crossed pointers in coverageHeld (needs.ts:597), flights with ticketBy or throughTicket, ExpenseCapture, DepartureEditor, TripDocuments, insights.ts and backup validation. Fix: refuse on the other ride's reference only when it differs from the reference this save leaves on this ride, and keep the stored reference. Extend the four-ride table in 'departure details prefill Price it; return tickets keep their two timetables through payment and editing' with the same reference on both rides, with and without an amount, beside the existing different-reference refusal.",
    "counterexample": "Trip with a coach to STN at 04:00 and a coach home at 22:30. In Before you go, save booking reference NX123 on 'Getting to STN', then NX123 on 'Getting home from STN'. Open 'Getting to STN', enter 22, tick 'The same ticket covers the way back' and save. HEAD says 'Not saved: The other journey is unavailable or already has a ticket of its own.' and records no payment. On fe0a6fe the same steps save one £22 payment, the outbound reads paid and the return reads booked on the shared ticket."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.

## Check against the contract

- [ ] **ac-1** — Verification handover. The owner confirms the main PR requirement with zero extra approvals, strict Actions-sourced Gate and main-only Pages policy. The reviewed implementation has a green local Check and release proof with the negative controls below. After publication, the owner checks the expanded Gate and actual case results on the final PR head before exact-head merge. A failed, skipped, pending or stale required result blocks this transition. _(proof: manual:OWNER)_
- [ ] **ac-2** — A return fare covers one eligible partner when paid or reserved. A stale pointer alone cannot settle it, and independent paid or reserved evidence keeps its identity and direction. Use the named Vitest case for derivation and the required real writer/UI evidence below for saved timetable fields and the one original expense. _(proof: counts the other direction as held when one return ticket covers it)_
- [ ] **ac-3** — Effective document matches include valid legacy expense associations and exclude links already taken off. The selection used to transfer associations is checked in Vitest. The required browser and two-device evidence below establishes rollback, actual bytes, delete and restore. _(proof: takes an older receipt off its own expense, or moves it, by saying so)_
- [ ] **ac-4** — On a disposable installed iPhone preview, one brief pass with a synthetic PDF confirms the native Files picker, reopening the corrected PDF offline, and editing the selected return with the native time input. Automated evidence carries the ledger, sync, recovery and regression checks. _(proof: manual:OWNER)_

## Flow impact — detected vs reported

**Detected from the diff:**

- **prepare-bookings-and-departures** — touched via src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/TripDocuments.svelte, src/lib/needs.ts, src/lib/attachments.ts
- **record-and-review-expenses** — touched via src/components/ExpenseCapture.svelte
- **research-and-revise-trip-plan** — touched via src/lib/needs.ts

**Possibly affected (shares a mechanic with a detected flow):**

- **back-up-and-restore-device** — shares entity "Trip" with "prepare-bookings-and-departures"
- **capture-moments-and-photos** — shares entity "Stop" with "prepare-bookings-and-departures"
- **compare-travel-costs** — shares entity "Trip" with "prepare-bookings-and-departures"
- **consider-destinations-and-choose-trip** — shares entity "Trip" with "prepare-bookings-and-departures"
- **create-and-edit-trip** — shares entity "Trip" with "prepare-bookings-and-departures"
- **export-trip-and-save-journal** — shares entity "Trip" with "prepare-bookings-and-departures"
- **follow-stops-and-record-visits** — shares entity "Stop" with "prepare-bookings-and-departures"
- **install-work-offline-and-update** — shares entity "Trip" with "prepare-bookings-and-departures"
- **sync-devices-and-resolve-conflicts** — shares entity "Trip" with "prepare-bookings-and-departures"

**What the agent reported:**

## prepare-bookings-and-departures — truth-proposed

The covered ground ride now edits its own timetable, with the shared purchase separate. Manage shows document uses and guards replacement and deletion. The proposal maps the writer, UI and sync tests.

## record-and-review-expenses — truth-proposed

Pays for checks current coverage inside the save transaction and preserves a refused draft. The proposal maps the named browser case.

## research-and-revise-trip-plan — unchanged

The shared needs file still exposes the same ticket and departure identity interfaces to plan revision. The edited branches handle ground coverage and booking saves; plan parsing and revision writes do not use those branches.

## back-up-and-restore-device — unchanged

Originals and link decisions retain the existing ZIP format, tombstones and add-only recovery. The targeted earlier-ZIP and deleted-original restore cases exercised these paths.

## capture-moments-and-photos — unchanged

The new actions require a receipt in its original trip and operate on private document links. Moment and trip photograph writers keep their existing paths.

## compare-travel-costs — unchanged

The purchase and its price stay in the original expense. Existing coverage-based and legacy-return fare attribution passed the named cost case.

## consider-destinations-and-choose-trip — unchanged

Option and quote inputs, parties, chosen routes and prices keep their existing data. The booking changes affect the selected ground ride and its own purchase.

## create-and-edit-trip — unchanged

Trip and city plans still use their existing fields. The return journey proves an Edit trip timetable prefills the booking and that saving the return leaves the outbound intact.

## export-trip-and-save-journal — unchanged

Both originals retain the private receipt kind. The format, journal and trip-pack filters are unchanged and the document journey verifies private bytes and backup links.

## follow-stops-and-record-visits — unchanged

Stop booking and time or visit writes retain their existing branch. Booking document matches still use the same trip and Stop identity checks.

## install-work-offline-and-update — unchanged

The same original viewer opens corrected bytes offline; production update and cold offline cases remain required. No service worker application code changed.

## sync-devices-and-resolve-conflicts — unchanged

Replacement uses existing immutable originals and link decisions. The named two-device and baseline writer cases cover partial uploads, retry, concurrent reuse and write-back.

## Read these claims with this in mind

- **back-up-and-restore-device** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts
- **capture-moments-and-photos** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts
- **create-and-edit-trip** — reported unaffected, but its own mapped tests changed here: tests/e2e/booking-workflow.spec.ts
- **sync-devices-and-resolve-conflicts** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts

A test can change for refactoring or coverage without any behaviour change, and
behaviour can change without a test moving — so this decides nothing. It is here
because a reviewer weighing "unaffected" should be weighing it against this.


**Gaps between detected and reported:**

_None — the report matches what was detected._

## Flow truth this change touches

### prepare-bookings-and-departures — Works now (update proposed)

Proposed step changes:
  Systema Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
    Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals, with the traveller's own list (Getting ready) under the derived lines in the same card: Add is always offered, the list opens a week before the recorded start, including a date-only trip and folds from the trip's start — setting off for a booked ride to the airport or station that meets the departure buffer, or leaving home, or the first day in the zone that supplied it — also while the page stays open; a line just added shows the list until the next return to the app or that start, and a reword under way keeps it in view. Tickets and documents is open before the trip and folded from the same start. The departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home. A timed return alone supplies no start. A timed ride advances the fold only when the corresponding transfer is booked or paid.
    Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved; a fold or unfold of the traveller's own is kept for the session.
− Traveller Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt.
−   Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is.
−   Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied.
+ Traveller Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt. Open either direction of a shared ground return to edit that ride, and use Open shared ticket to edit the purchase.
+   Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is. The covered ride shows its own departure and arrival and can open the shared documents.
+   Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied. A ride-only edit changes its own timetable. One original purchase continues to cover both directions while booked or paid; a separately held ticket keeps its own direction.
  Traveller Mark check-in or preparation items, add, reword or delete personal items, or put irrelevant ones aside.
    Shows: The remaining preparation updates; the derived lines' count and states never change; adding or rewording onto a line already there is refused by name, and a failed save (the trip deleted elsewhere) says so and keeps the typed text. Unsaved Add and reword text is kept for the session and is where it was on return; a reword whose line another device changes keeps its words, to add as a line of their own; a trip a sync deletes leaves them on the trip list to copy or dismiss. A tick, skip, restore, delete or reword aimed at a removed line or its replacement in another section is refused. A suggestion keeps other typed words in place. A pending Add, reword or recovery save leaves newer input available. Tick, skip and restore check that the rule still applies to the stored legs. Finish or cancel an open reword before starting another, including during recovery.
    Changes: Preparation choices are written to the trip as stored, so quick ticks or an intervening sync never undo each other; Trip.prep keeps its shape; a personal line never writes an expense, quote or booking reference; check-in persists on the departure; unsaved words stay on this device for the session, never synced or backed up.
+ Traveller Use Manage on a saved file in Tickets and documents to review its uses, match it, take it off a place, replace it, or confirm deletion.
+   Shows: The list shows where the file is used. After replacement both files remain available with the trip and the new file serves the checked matches.
+   Changes: Replacement adds a new private original and moves the current matches in one transaction. A stale selection or failed write leaves the earlier file and matches intact. Confirmed deletion applies to the selected original and its current uses.

Touchpoints: src/components/tabs/PlanTab.svelte, src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/PersonalPrep.svelte, src/components/NextDeparture.svelte, src/components/TripDocuments.svelte, src/components/AttachmentViewer.svelte, src/lib/needs.ts, src/lib/prep.ts, src/lib/readiness.ts, src/lib/quotes.ts, src/lib/attachments.ts, src/lib/db.ts, src/routes/Home.svelte, src/lib/trip-shape.ts

Evidence: 3 steps: 3 manually verified

### record-and-review-expenses — Works now (update proposed)

Proposed step changes:
  Traveller Enter an amount, choose a purchase template, category or a description used before, and confirm city or whole-trip scope.
    Shows: The sheet supplies relevant defaults, recent descriptions for that heading and editable details.
    Changes: The purchase remains a draft; a reused description is copied, not shared.
− Traveller Save the purchase with any receipts or saved documents and the booking it pays for, reviewing any duplicate warning.
−   Shows: The expense appears or the draft remains with an error; missing rates are labelled pending; its documents open from it, offline.
−   Changes: Expense, new documents and links save together; a manual GBP amount is retained; deleting the expense leaves its documents with the trip.
+ Traveller Save the purchase with any receipts or saved documents and the booking it pays for, reviewing any duplicate warning.
+   Shows: The expense appears or the draft remains with an error; missing rates are labelled pending; its documents open from it, offline. If the chosen journey became covered by another purchase while the draft was open, the sheet explains why and keeps the draft.
+   Changes: Expense, new documents and links save together; a manual GBP amount is retained; deleting the expense leaves its documents with the trip. A covered journey cannot receive a second payment through a stale booking choice.
  Systema Show real spending totals and resolve pending conversion when rates become available.
    Shows: Unpriced entries are counted separately from priced totals.
    Changes: Rate resolution changes only the still-matching pending expense; estimates remain separate from spending.

Touchpoints: src/components/ExpenseCapture.svelte, src/components/tabs/ExpensesTab.svelte, src/components/Keypad.svelte, src/lib/expenses.ts, src/lib/expense-defaults.ts, src/lib/money.ts, src/lib/fx.ts, src/lib/photos.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### research-and-revise-trip-plan — Works now

Touchpoints: src/routes/PromptBuilder.svelte, src/components/tabs/PlanTab.svelte, src/components/PastePlanDialog.svelte, src/components/PlanRevision.svelte, src/lib/prompt.ts, src/lib/plan-revision.ts, src/lib/stops.ts, src/lib/headings.ts, src/lib/copy.svelte.ts, src/lib/db.ts, src/lib/needs.ts, src/lib/markdown.ts

Evidence: 3 steps: 3 code inferred

## Also look for

- Anything outside the contract's scope or non-goals.
- Silent failures, swallowed errors, missing edge cases.
- Secrets, unsafe defaults, and anything risky for the tier.

## The builder's family proof plan

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Close each family in this round

Independently probe the user-visible result on this patch. For subtle work,
derive a sibling case the builder's test could miss, including after a redesign.
A bound Check tells you which configured checks passed. Judge the current
behaviour even when the builder and the earlier reviewer agree.
Missing or inadequate material evidence is a finding.
Accept equivalent usable evidence from any committed location.

A counterexample is one instance of an invariant. For every finding: name the
invariant it breaks (its family), sweep the repository for every instance of
that invariant — each consumer, sibling function and caller, not only this
diff — and list every instance you found plus the consumers you checked and
found clean. One round that names the whole family saves a round per instance.

## How to finish

Review only — change no files, run no fixes, write no records. Verify builder
claims and earlier findings on the current patch.

End your reply with exactly `SAFE TO SEAL` or `DO NOT SEAL` on its own
final line, and say why. That is a recommendation to the owner, who records
the outcome — sealing is never the reviewer's to do.

If your verdict is `DO NOT SEAL`, make the hand-off self-contained: save your findings as ONE JSON array to EXACTLY this reserved file — if you are a Claude Code session, this lane's own scope hook allows writing only this one path outside the lane, so it is also the only place you CAN write it (a reviewer on a different provider's own sandbox is not covered by this):

`/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261225-make-ticket-changes-safe-and-verify-syst-2539/findings.json`

with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Then report two things verbatim: the exact temporary file path, and the exact command, using this change's own contract id (shown above as **Contract**): `prismatica seal <id> --request-changes --findings <that path>`. The owner should never have to reconstruct that JSON from your prose by hand.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
