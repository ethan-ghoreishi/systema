import { describe, expect, it } from 'vitest';
import type { City, Expense, Moment, Stop, Trip } from '../../src/lib/db';
import { legOrderProblem } from '../../src/lib/trip-shape';
import {
  countDifferences,
  docLink,
  docLinkKey,
  mergeRecords,
  same,
  type PhotoMeta,
  type SyncRecords,
} from '../../src/lib/sync';

function trip(over: Partial<Trip> = {}): Trip {
  return {
    id: 't1',
    name: '',
    type: 'custom',
    startDate: '',
    endDate: '',
    partySize: 2,
    returnFlightAt: '',
    accommodation: false,
    status: 'planning',
    planText: 'Base plan',
    order: 0,
    createdAt: 1,
    updatedAt: 1,
    ...over,
  };
}

function stop(over: Partial<Stop> = {}): Stop {
  return {
    id: 's1',
    tripId: 't1',
    cityId: null,
    name: 'Belvedere',
    notes: '',
    checklist: [],
    visited: false,
    order: 0,
    createdAt: 1,
    ...over,
  };
}

function moment(over: Partial<Moment> = {}): Moment {
  return {
    id: 'm1',
    tripId: 't1',
    title: 'Coffee by the river',
    note: '',
    createdAt: 1,
    ...over,
  } as Moment;
}

function photo(id: string): PhotoMeta {
  return { id, tripId: 't1', stopId: null, expenseId: null, kind: 'cover', createdAt: 1 };
}

function recs(over: Partial<SyncRecords> = {}): SyncRecords {
  return { trips: [], cities: [], stops: [], expenses: [], kv: [], photosMeta: [], ...over };
}

const base = recs({ trips: [trip()], stops: [stop()] });

describe('mergeRecords — combining two devices against their common base', () => {
  it('takes one-sided changes from each side without conflict', () => {
    const local = recs({ trips: [trip()], stops: [stop({ visited: true, updatedAt: 5 })] });
    const remote = recs({ trips: [trip({ planText: 'Mac plan', updatedAt: 9 })], stops: [stop()] });
    const { merged, conflicts } = mergeRecords(base, local, remote, true);
    expect(conflicts).toEqual([]);
    expect(merged.trips[0].planText).toBe('Mac plan');
    expect(merged.stops[0].visited).toBe(true);
  });

  it('merges different fields of the same record edited on both devices', () => {
    const local = recs({ trips: [trip()], stops: [stop({ visited: true, updatedAt: 5 })] });
    const remote = recs({ trips: [trip()], stops: [stop({ notes: 'Mac notes', updatedAt: 9 })] });
    const { merged, conflicts } = mergeRecords(base, local, remote, true);
    expect(conflicts).toEqual([]);
    expect(merged.stops[0]).toMatchObject({ visited: true, notes: 'Mac notes', updatedAt: 9 });
  });

  it('keeps the newer value of a field edited on both, and returns the other as a conflict', () => {
    const local = recs({ trips: [trip({ planText: 'Phone plan', updatedAt: 20 })] });
    const remote = recs({ trips: [trip({ planText: 'Mac plan', updatedAt: 10 })] });
    const { merged, conflicts } = mergeRecords(base, local, remote, true);
    expect(merged.trips[0].planText).toBe('Phone plan');
    expect(conflicts).toEqual([
      {
        table: 'trips',
        recordId: 't1',
        fields: { planText: { kept: 'Phone plan', other: 'Mac plan' } },
        keptLocal: true,
      },
    ]);
    const flipped = mergeRecords(base, remote, local, true);
    expect(flipped.merged.trips[0].planText).toBe('Phone plan');
    expect(flipped.conflicts[0].keptLocal).toBe(false);
  });

  it('reports no conflict when both made the same edit, or only bookkeeping differs', () => {
    const local = recs({ trips: [trip({ planText: 'Same', order: 3, updatedAt: 20 })] });
    const remote = recs({ trips: [trip({ planText: 'Same', order: 7, updatedAt: 10 })] });
    expect(mergeRecords(base, local, remote, true).conflicts).toEqual([]);
    expect(same(trip({ updatedAt: 1 }), trip({ updatedAt: 99 }))).toBe(true);
  });

  it('keeps a local deletion when the remote copy is unchanged', () => {
    const local = recs({ trips: [trip()] });
    const { merged } = mergeRecords(base, local, base, true);
    expect(merged.stops).toEqual([]);
  });

  it('brings back a record deleted here but edited on the other device (edit wins)', () => {
    const local = recs({ trips: [trip()] });
    const remote = recs({ trips: [trip()], stops: [stop({ notes: 'Edited on Mac' })] });
    expect(mergeRecords(base, local, remote, true).merged.stops[0].notes).toBe('Edited on Mac');
  });

  it('applies a remote deletion only when the remote descends from the base', () => {
    const remote = recs({ trips: [trip()] });
    expect(mergeRecords(base, base, remote, true).merged.stops).toEqual([]);
    // Unknown lineage (legacy snapshot, collision, history cap): union, never delete.
    expect(mergeRecords(base, base, remote, false).merged.stops).toHaveLength(1);
  });

  it('keeps a local edit when the other device deleted the record', () => {
    const local = recs({ trips: [trip()], stops: [stop({ notes: 'Phone notes' })] });
    const remote = recs({ trips: [trip()] });
    expect(mergeRecords(base, local, remote, true).merged.stops[0].notes).toBe('Phone notes');
  });

  it('unions everything with no base, conflicting only on fields that differ', () => {
    const local = recs({ trips: [trip({ planText: 'Phone', updatedAt: 5 })], stops: [stop()] });
    const remote = recs({
      trips: [trip({ planText: 'Mac', updatedAt: 9 }), trip({ id: 't2' })],
    });
    const { merged, conflicts } = mergeRecords(null, local, remote, false);
    expect(merged.trips.map((t) => t.id).sort()).toEqual(['t1', 't2']);
    expect(merged.stops).toHaveLength(1);
    expect(merged.trips.find((t) => t.id === 't1')!.planText).toBe('Mac');
    expect(conflicts.map((c) => Object.keys(c.fields))).toEqual([['planText']]);
  });

  it('a fresh device simply receives everything', () => {
    const { merged, conflicts } = mergeRecords(null, recs(), base, false);
    expect(conflicts).toEqual([]);
    expect(countDifferences(merged, base)).toBe(0);
  });

  it('is a no-op when nothing changed anywhere', () => {
    const { merged, conflicts } = mergeRecords(base, base, base, true);
    expect(conflicts).toEqual([]);
    expect(countDifferences(merged, base)).toBe(0);
  });

  it('never deletes a photo because a snapshot lacks it; only a tombstone removes it', () => {
    const local = recs({ photosMeta: [photo('p1'), photo('p2')] });
    const withPhotos = recs({ photosMeta: [photo('p1'), photo('p2')] });
    const remote = recs({ photosMeta: [photo('p3')] });
    expect(
      mergeRecords(withPhotos, local, remote, true)
        .merged.photosMeta.map((p) => p.id)
        .sort(),
    ).toEqual(['p1', 'p2', 'p3']);
    const tombstoned = recs({
      photosMeta: [photo('p3')],
      kv: [{ key: 'deleted-photo:p1', value: 5 }],
    });
    expect(
      mergeRecords(withPhotos, local, tombstoned, true)
        .merged.photosMeta.map((p) => p.id)
        .sort(),
    ).toEqual(['p2', 'p3']);
  });

  it('keeps a trip deleted on one device if the other added data to it meanwhile', () => {
    const local = recs(); // trip and stop deleted here
    const remote = recs({ trips: [trip()], stops: [stop(), stop({ id: 's2', name: 'New' })] });
    const { merged } = mergeRecords(base, local, remote, true);
    expect(merged.trips.map((t) => t.id)).toEqual(['t1']);
    expect(merged.stops.map((s) => s.id)).toEqual(['s2']);
  });

  // Two devices that push from the same snapshot make siblings: neither push
  // descends from the other, so a device's newest base holds its own edits and
  // can no longer tell the two sides apart. The merge must not read "unchanged
  // here since my base" as "the remote changed it".
  it('never silently reverts an edit of its own when lineage is unknown', () => {
    const pushed = trip({ planText: 'Phone plan', updatedAt: 10 });
    const ownPush = recs({ trips: [pushed] });
    const sibling = recs({
      trips: [trip({ planText: 'Original plan', nameManual: 'Mac', updatedAt: 11 })],
    });
    const { merged, conflicts } = mergeRecords(ownPush, ownPush, sibling, false);
    // The Mac's one-sided addition arrives; the phone's edit is not thrown away
    // without being offered for review.
    expect(merged.trips[0].nameManual).toBe('Mac');
    expect(conflicts).toEqual([
      {
        table: 'trips',
        recordId: 't1',
        fields: { planText: { kept: 'Original plan', other: 'Phone plan' } },
        keptLocal: false,
      },
    ]);
  });

  // The older base is still a common ancestor of both siblings, which is what
  // nas.svelte.ts keeps a short chain of bases for.
  it('merges both devices cleanly when given the base they really share', () => {
    const shared = recs({ trips: [trip({ planText: 'Original plan', updatedAt: 1 })] });
    const local = recs({ trips: [trip({ planText: 'Phone plan', updatedAt: 10 })] });
    const sibling = recs({
      trips: [trip({ planText: 'Original plan', nameManual: 'Mac', updatedAt: 11 })],
    });
    const { merged, conflicts } = mergeRecords(shared, local, sibling, true);
    expect(conflicts).toEqual([]);
    expect(merged.trips[0]).toMatchObject({ planText: 'Phone plan', nameManual: 'Mac' });
  });

  it('keeps a deletion it already pushed when a sibling snapshot still has the record', () => {
    const shared = recs({ trips: [trip()], stops: [stop()] });
    const local = recs({ trips: [trip()] }); // the stop was deleted and pushed
    const sibling = recs({ trips: [trip({ nameManual: 'Mac', updatedAt: 11 })], stops: [stop()] });
    expect(mergeRecords(shared, local, sibling, true).merged.stops).toEqual([]);
  });

  // Clearing a field is an edit. With no base the two sides can be told apart
  // by, "it is empty here" is not permission to put the old text back.
  it('never replaces a cleared field without asking, whatever empty looks like', () => {
    for (const [cleared, had] of [
      ['', 'Long notes'],
      [null, 'Long notes'],
    ] as const) {
      const local = recs({ stops: [stop({ notes: cleared as string, updatedAt: 50 })] });
      const remote = recs({ stops: [stop({ notes: had, updatedAt: 40 })] });
      const { merged, conflicts } = mergeRecords(null, local, remote, false);
      expect(merged.stops[0].notes).toBe(cleared); // the newer edit, the clear
      expect(conflicts).toHaveLength(1);
      expect(conflicts[0].fields.notes).toEqual({ kept: cleared, other: had });
    }
    // An emptied list is a value too.
    const item = { id: 'a', text: 'Ticket', done: false };
    const { merged, conflicts } = mergeRecords(
      null,
      recs({ stops: [stop({ checklist: [], updatedAt: 50 })] }),
      recs({ stops: [stop({ checklist: [item], updatedAt: 40 })] }),
      false,
    );
    expect(merged.stops[0].checklist).toEqual([]);
    expect(conflicts[0].fields.checklist).toEqual({ kept: [], other: [item] });
  });

  // A field the other device simply doesn't carry is not a disagreement: there
  // is nothing of this device's to displace, so it arrives without a question.
  it('takes a field one side has never had, without asking', () => {
    const local = recs({ trips: [trip({ updatedAt: 50 })] });
    const remote = recs({ trips: [trip({ nameManual: 'Mac name', updatedAt: 40 })] });
    const { merged, conflicts } = mergeRecords(null, local, remote, false);
    expect(merged.trips[0].nameManual).toBe('Mac name');
    expect(conflicts).toEqual([]);
  });

  // Photo tombstones and conflict rows are sync's own bookkeeping: two devices
  // deleting the same photo differ only in when, which is nothing to review.
  it('never asks about a kv row', () => {
    const withPhoto = recs({ photosMeta: [photo('p1')] });
    const local = recs({ kv: [{ key: 'deleted-photo:p1', value: 5 }], photosMeta: [photo('p1')] });
    const remote = recs({ kv: [{ key: 'deleted-photo:p1', value: 9 }], photosMeta: [photo('p1')] });
    const { merged, conflicts } = mergeRecords(withPhoto, local, remote, true);
    expect(conflicts).toEqual([]);
    expect(merged.photosMeta).toEqual([]);
  });

  it('counts differing records for the unsynced-changes indicator', () => {
    const local = recs({ trips: [trip({ planText: 'Edited' })], stops: [] });
    expect(countDifferences(local, base)).toBe(2);
    expect(countDifferences(base, null)).toBe(2);
  });

  // What Settings shows as "Changes not on the NAS yet": counted as the push
  // counts, so a device whose data is all on the NAS reads zero even when the
  // NAS lists photos this device doesn't hold.
  it('reads zero for the unsynced-changes indicator once everything is on the NAS', () => {
    const synced = recs({
      trips: [trip()],
      stops: [stop()],
      photosMeta: [photo('p1'), photo('p2')],
    });
    expect(countDifferences(synced, synced, true)).toBe(0);
    // The NAS lists two more photos; their files are on another device. Not
    // ours to send, and no sync could ever take the number down.
    const nas = recs({
      trips: [trip()],
      stops: [stop()],
      photosMeta: [photo('p1'), photo('p2'), photo('p3'), photo('p4')],
    });
    expect(countDifferences(synced, nas, true)).toBe(0);
    expect(countDifferences(synced, nas)).toBe(2); // the old count, which never cleared
    // Real pending changes still count: an edit, a local deletion, a new photo.
    const changed = recs({
      trips: [trip({ planText: 'Edited', updatedAt: 9 })],
      photosMeta: [photo('p1'), photo('p2'), photo('p5')],
    });
    expect(countDifferences(changed, nas, true)).toBe(3);
  });

  it('never counts a photo the other side has but this one lacks as something to send', () => {
    const remote = recs({ photosMeta: [photo('p1')] });
    expect(countDifferences(recs(), remote)).toBe(1);
    expect(countDifferences(recs(), remote, true)).toBe(0);
    expect(countDifferences(recs({ photosMeta: [photo('p2')] }), remote, true)).toBe(1);
  });
});

// ---- Values that only mean something together ----

function payment(over: Partial<Expense> = {}): Expense {
  return {
    id: 'e1',
    tripId: 't1',
    cityId: 'c1',
    date: '2027-01-10',
    destination: 'Verona',
    category: 'Food',
    subcategory: 'Café',
    description: 'Coffee',
    paymentMethod: 'Card Payment',
    amountGBP: 8.6,
    amountLocal: 10,
    notes: 'with Mina · FX: 1 EUR = £0.86',
    currency: 'EUR',
    fxRate: 0.86,
    fxDate: '2027-01-08',
    fxPending: false,
    gbpManual: false,
    skeleton: false,
    order: 0,
    createdAt: 1,
    updatedAt: 100,
    ...over,
  };
}

describe('coupled fields stay one coherent group', () => {
  const pins = (a: Partial<Stop>, b: Partial<Stop>, baseRow: Stop | null, descends = true) =>
    mergeRecords(
      baseRow ? recs({ trips: [trip()], stops: [baseRow] }) : null,
      recs({ trips: [trip()], stops: [stop(a)] }),
      recs({ trips: [trip()], stops: [stop(b)] }),
      descends,
    );

  it('with no common base, takes a group whole from one side, never stitched', () => {
    // One device has the stop linked to a place; the other, an older copy that
    // has its own pin: neither holds the other's group, so it is reviewed.
    const place = { lat: 51.5, lng: -0.1 };
    const linked = pins(
      { visited: true, visitedAt: 50, updatedAt: 9 },
      { ...place, updatedAt: 8 },
      null,
    );
    expect(linked.merged.stops[0]).toMatchObject({ visited: true, visitedAt: 50, ...place });
    // A group one side never carried at all is taken from the side that has it.
    const half = mergeRecords(
      null,
      recs({ trips: [trip()], moments: [moment({ stopId: 's1', cityId: 'c1', updatedAt: 9 })] }),
      recs({
        trips: [trip()],
        moments: [moment({ lat: 45.4, lng: 11.9, tz: 'Europe/Rome', updatedAt: 8 })],
      }),
      false,
    );
    const got = half.merged.moments![0];
    // Linked to a stop *and* carrying a pin of its own is a place neither device held.
    expect(got.stopId && got.lat !== undefined).toBe(false);
    expect(got).toMatchObject({ stopId: 's1', cityId: 'c1' });
    expect(half.conflicts).toHaveLength(1);
    expect(Object.keys(half.conflicts[0].fields).sort()).toEqual(
      ['cityId', 'lat', 'legName', 'lng', 'stopId', 'tz'].sort(),
    );
    // One side holding all the other does and more (a field added later) is no conflict.
    const richer = pins(
      { visited: true, visitedAt: 50, updatedAt: 1 },
      { visited: true, updatedAt: 1 },
      null,
      false,
    );
    expect(richer.merged.stops[0]).toMatchObject({ visited: true, visitedAt: 50 });
    expect(richer.conflicts).toEqual([]);
  });

  it('records every part of a conflicting group, the parts that agreed included', () => {
    const m = pins(
      { lat: 51, lng: 1, updatedAt: 200 },
      { lat: 52, lng: 1, updatedAt: 300 },
      stop({ lat: 50, lng: 0 }),
    );
    expect(m.merged.stops[0]).toMatchObject({ lat: 52, lng: 1 });
    expect(m.conflicts[0].fields).toEqual({
      lat: { kept: 52, other: 51 },
      lng: { kept: 1, other: 1 },
    });
  });
});

describe('a leg stays one that arrives before it leaves', () => {
  const leg = (over: Partial<City> = {}): City => ({
    id: 'c1',
    tripId: 't1',
    name: 'Verona',
    currency: 'EUR',
    order: 0,
    tz: 'Europe/Rome',
    arrival: '2027-03-12T08:00',
    departure: '2027-03-12T20:00',
    updatedAt: 1,
    ...over,
  });
  const at = (c: City) => recs({ trips: [trip()], cities: [c] });

  it('never builds a leg from one device’s arrival and the other’s departure', () => {
    // From 08:00–20:00, one device moved the arrival to 17:00, the other the
    // departure to 10:00. Each is a leg that makes sense; the two together
    // would leave at 10:00 having arrived at 17:00.
    const later = leg({ arrival: '2027-03-12T17:00', updatedAt: 5 });
    const earlier = leg({ departure: '2027-03-12T10:00', updatedAt: 9 });
    for (const descends of [true, false])
      for (const [l, r] of [
        [later, earlier],
        [earlier, later],
      ]) {
        const { merged, conflicts } = mergeRecords(at(leg()), at(l), at(r), descends);
        const got = merged.cities[0];
        expect(legOrderProblem(got)).toBeUndefined();
        // The newer device's whole leg, and the other's whole leg on record.
        expect([got.arrival, got.departure]).toEqual(['2027-03-12T08:00', '2027-03-12T10:00']);
        expect(conflicts).toHaveLength(1);
        expect(conflicts[0].fields).toMatchObject({
          arrival: { kept: '2027-03-12T08:00', other: '2027-03-12T17:00' },
          departure: { kept: '2027-03-12T10:00', other: '2027-03-12T20:00' },
          tz: { kept: 'Europe/Rome', other: 'Europe/Rome' },
        });
      }
  });

  it('still takes a change only one device made', () => {
    const moved = leg({ departure: '2027-03-12T22:00', updatedAt: 5 });
    const { merged, conflicts } = mergeRecords(at(leg()), at(moved), at(leg()), true);
    expect(merged.cities[0].departure).toBe('2027-03-12T22:00');
    expect(conflicts).toEqual([]);
  });
});

it('keeps coupled financial values from a coherent edit during merge', () => {
  const money = (e: Expense) => ({
    amountGBP: e.amountGBP,
    amountLocal: e.amountLocal,
    currency: e.currency,
    fxRate: e.fxRate,
    fxDate: e.fxDate,
    fxPending: e.fxPending,
    gbpManual: e.gbpManual,
    date: e.date,
  });
  const both = (b: Expense, x: Expense, y: Expense, descends = true) => {
    const one = mergeRecords(
      recs({ trips: [trip()], expenses: [b] }),
      recs({ trips: [trip()], expenses: [x] }),
      recs({ trips: [trip()], expenses: [y] }),
      descends,
    );
    const other = mergeRecords(
      recs({ trips: [trip()], expenses: [b] }),
      recs({ trips: [trip()], expenses: [y] }),
      recs({ trips: [trip()], expenses: [x] }),
      descends,
    );
    return { one, other, a: one.merged.expenses[0], b: other.merged.expenses[0] };
  };
  const was = payment();
  // This device: the receipt said 12 zloty, at the zloty's own rate.
  const zloty = payment({
    amountLocal: 12,
    amountGBP: 2.4,
    currency: 'PLN',
    fxRate: 0.2,
    fxDate: '2027-01-09',
    notes: 'with Mina · FX: 1 PLN = £0.2',
    updatedAt: 200,
  });
  // That device: the same euros, but the bank charged £9.15.
  const manual = payment({
    amountGBP: 9.15,
    fxRate: null,
    fxDate: undefined,
    gbpManual: true,
    notes: 'with Mina',
    updatedAt: 300,
  });

  // Both moved the money: one device's whole answer, never half of each — and
  // the other's whole answer kept to choose from, whichever device merges.
  const m = both(was, zloty, manual);
  expect(money(m.a)).toEqual(money(manual));
  expect(money(m.b)).toEqual(money(manual));
  expect(m.a.notes).toBe('with Mina');
  expect(m.one.conflicts).toHaveLength(1);
  const chosen = { ...m.a } as Record<string, unknown>;
  for (const [f, v] of Object.entries(m.one.conflicts[0].fields)) chosen[f] = v.other;
  expect(money(chosen as unknown as Expense)).toEqual(money(zloty));
  expect(chosen.notes).toBe('with Mina · FX: 1 PLN = £0.2');

  // The same instant on both clocks: still one coherent answer, the same one
  // on both devices, with the other recoverable from either.
  const tie = both(was, { ...zloty, updatedAt: 300 }, manual);
  expect(money(tie.a)).toEqual(money(tie.b));
  expect([money(zloty), money(manual)]).toContainEqual(money(tie.a));
  expect([tie.one.conflicts.length, tie.other.conflicts.length]).toEqual([1, 1]);
  expect(tie.one.conflicts[0].fields).toEqual(tie.other.conflicts[0].fields);

  // Notes written on one device and money on the other are different edits:
  // both are taken, with the rate's line following the money.
  const noted = payment({ notes: 'with Mina, second cup · FX: 1 EUR = £0.86', updatedAt: 400 });
  for (const row of [both(was, zloty, noted).a, both(was, zloty, noted).b]) {
    expect(money(row)).toEqual(money(zloty));
    expect(row.notes).toBe('with Mina, second cup · FX: 1 PLN = £0.2');
  }
  expect(both(was, zloty, noted).one.conflicts).toEqual([]);

  // A payment waiting for its rate, priced on one device while the other
  // corrects the amount: never the old price on the new amount.
  const pending = payment({
    amountGBP: 0,
    fxRate: null,
    fxDate: undefined,
    fxPending: true,
    notes: '',
  });
  const priced = payment({ notes: 'FX: 1 EUR = £0.86', updatedAt: 200 });
  const corrected = { ...pending, amountLocal: 25, updatedAt: 300 };
  const p = both(pending, priced, corrected);
  for (const row of [p.a, p.b]) expect(money(row)).toEqual(money(corrected));
  expect(p.one.conflicts[0].fields.amountGBP).toEqual({ kept: 0, other: 8.6 });

  // The date chooses the rate, so it moves with a foreign amount…
  const redated = payment({
    date: '2027-01-03',
    fxRate: 0.9,
    fxDate: '2027-01-02',
    amountGBP: 9,
    notes: 'with Mina · FX: 1 EUR = £0.9',
    updatedAt: 250,
  });
  const d = both(was, redated, manual);
  expect(money(d.a)).toEqual(money(manual));
  expect(d.one.conflicts[0].fields.date).toEqual({ kept: '2027-01-10', other: '2027-01-03' });
  // …and not with pounds, where the two corrections are independent.
  const gbp = payment({
    currency: 'GBP',
    amountLocal: 0,
    amountGBP: 4,
    fxRate: null,
    fxDate: undefined,
    notes: '',
  });
  const g = both(
    gbp,
    { ...gbp, date: '2027-01-09', updatedAt: 200 },
    { ...gbp, amountGBP: 4.5, updatedAt: 300 },
  );
  expect([g.a.date, g.a.amountGBP, g.one.conflicts.length]).toEqual(['2027-01-09', 4.5, 0]);

  // Where it was spent, and what on: each a pair that has to agree.
  const shared = payment({
    cityId: null,
    shared: true,
    destination: 'Verona/Tirana',
    updatedAt: 200,
  });
  const moved = payment({ cityId: 'c2', destination: 'Tirana', updatedAt: 300 });
  const scope = both(was, shared, moved);
  expect([scope.a.cityId, scope.a.shared, scope.a.destination]).toEqual([
    'c2',
    undefined,
    'Tirana',
  ]);
  expect(scope.one.conflicts[0].fields.shared).toEqual({ kept: undefined, other: true });
  const museum = payment({ category: 'Experiences', subcategory: 'Museum', updatedAt: 300 });
  const snack = payment({ subcategory: 'Snacks', updatedAt: 200 });
  const what = both(was, museum, snack);
  expect([what.a.category, what.a.subcategory]).toEqual(['Experiences', 'Museum']);

  // The other records whose fields are one fact: a pin, a visit, a moment's
  // time and place. Never one device's latitude with the other's longitude.
  const b = stop({ lat: 45.4, lng: 11, visited: true, visitedAt: 10, updatedAt: 100 });
  const north = stop({ ...b, lat: 45.5, updatedAt: 200 });
  const far = stop({ ...b, lat: 41.3, lng: 19.8, updatedAt: 150 });
  const unticked = stop({ ...b, visited: false, visitedAt: undefined, updatedAt: 150 });
  const retimed = stop({ ...b, visitedAt: 20, updatedAt: 200 });
  const stops = (l: Stop, r: Stop) =>
    mergeRecords(
      recs({ trips: [trip()], stops: [b] }),
      recs({ trips: [trip()], stops: [l] }),
      recs({ trips: [trip()], stops: [r] }),
      true,
    );
  for (const [l, r] of [
    [north, far],
    [far, north],
  ]) {
    const s = stops(l, r).merged.stops[0];
    expect([s.lat, s.lng]).toEqual([45.5, 11]);
  }
  expect(stops(far, north).conflicts[0].fields.lng).toEqual({ kept: 11, other: 19.8 });
  const visit = stops(unticked, retimed).merged.stops[0];
  expect([visit.visited, visit.visitedAt]).toEqual([true, 20]);
  const moment = (over: Partial<Moment>): Moment => ({
    id: 'm1',
    tripId: 't1',
    cityId: 'c1',
    title: 'Music',
    note: '',
    at: 1000,
    stopId: null,
    lat: 45.4,
    lng: 11,
    createdAt: 1,
    updatedAt: 100,
    ...over,
  });
  const linked = moment({ stopId: 's1', cityId: 'c2', updatedAt: 200 });
  delete linked.lat;
  delete linked.lng;
  const pinned = moment({ lat: 45.6, lng: 11.2, updatedAt: 300 });
  const mm = mergeRecords(
    recs({ trips: [trip()], moments: [moment({})] }),
    recs({ trips: [trip()], moments: [linked] }),
    recs({ trips: [trip()], moments: [pinned] }),
    true,
  ).merged.moments![0];
  expect([mm.stopId, mm.cityId, mm.lat, mm.lng]).toEqual([null, 'c1', 45.6, 11.2]);

  // With no shared past, a row that merely lacks an older version's fields is
  // completed rather than argued over; a real difference stays whole.
  const older = payment({ gbpManual: undefined, fxDate: undefined, updatedAt: 50 });
  const union = mergeRecords(null, recs({ expenses: [older] }), recs({ expenses: [was] }), false);
  expect(union.conflicts).toEqual([]);
  expect(money(union.merged.expenses[0])).toEqual(money(was));
  const apart = mergeRecords(
    null,
    recs({ expenses: [zloty] }),
    recs({ expenses: [manual] }),
    false,
  );
  expect(money(apart.merged.expenses[0])).toEqual(money(manual));
  expect(apart.conflicts).toHaveLength(1);
});

describe('documents and what they are for', () => {
  const doc = (id: string): PhotoMeta => ({ ...photo(id), kind: 'receipt' });
  const link = (docId: string, kind: 'need' | 'expense', ref: string) => {
    const value = { docId, tripId: 't1', kind, ref, at: 1 };
    return { key: docLinkKey(value), value };
  };
  const start = recs({
    trips: [trip()],
    expenses: [payment()],
    kv: [link('doc-00001', 'need', 'flight:outbound'), link('doc-00001', 'expense', 'e1')],
    photosMeta: [doc('doc-00001')],
  });

  it('merges a move on one device with an unlink on another, in either order', () => {
    const moved = recs({
      ...start,
      kv: [link('doc-00001', 'need', 'flight:c1'), link('doc-00001', 'expense', 'e1')],
    });
    const unlinked = recs({ ...start, kv: [link('doc-00001', 'need', 'flight:outbound')] });
    for (const [l, r] of [
      [moved, unlinked],
      [unlinked, moved],
    ])
      expect(mergeRecords(start, l, r, true).merged.kv.map((k) => k.key)).toEqual([
        'doc-link:doc-00001:need:flight:c1',
      ]);
  });

  it('keeps an original deleted on one device and given a new use on another', () => {
    const tomb = { key: 'deleted-photo:doc-00001', value: 5 };
    const deleted = recs({ ...start, kv: [tomb], photosMeta: [] });
    const reused = recs({ ...start, kv: [...start.kv, link('doc-00001', 'need', 'hotel:c1')] });
    for (const [l, r] of [
      [deleted, reused],
      [reused, deleted],
    ]) {
      const m = mergeRecords(start, l, r, true).merged;
      expect(m.photosMeta.map((p) => p.id)).toEqual(['doc-00001']);
      expect(m.kv.map((k) => k.key)).toEqual(['doc-link:doc-00001:need:hotel:c1']);
    }
    // Deleted with nothing else using it: gone, on both.
    for (const [l, r] of [
      [deleted, start],
      [start, deleted],
    ]) {
      const m = mergeRecords(start, l, r, true).merged;
      expect([m.photosMeta, m.kv]).toEqual([[], [tomb]]);
    }
  });

  it('keeps a later original deletion ahead of an old link in either no-base merge order', () => {
    const tomb = { key: 'deleted-photo:doc-00001', value: 2000 };
    const gone = recs({ ...start, photosMeta: [], kv: [tomb] });
    for (const at of [1000, 2000, 3000]) {
      const row = link('doc-00001', 'need', 'flight:outbound');
      row.value.at = at;
      const other = recs({ ...start, kv: [row] });
      for (const [a, b] of [
        [gone, other],
        [other, gone],
      ]) {
        const m = mergeRecords(null, a, b, false).merged;
        expect(m.kv).toEqual(at > 2000 ? [row] : [tomb]);
        expect(m.photosMeta.map((p) => p.id)).toEqual(at > 2000 ? ['doc-00001'] : []);
      }
    }
  });

  it('a link to something gone never brings a document, or its trip, back', () => {
    // An older version deletes the trip and tombstones its originals, but
    // knows nothing of the links.
    const tomb = { key: 'deleted-photo:doc-00001', value: 5 };
    const gone = recs({ kv: [...start.kv, tomb] });
    for (const [l, r] of [
      [start, gone],
      [gone, start],
    ]) {
      const m = mergeRecords(start, l, r, true).merged;
      expect([m.trips, m.photosMeta]).toEqual([[], []]);
    }
  });

  it('a link that only says it was taken off keeps nothing alive', () => {
    const tomb = { key: 'deleted-photo:doc-00001', value: 5 };
    const off = link('doc-00001', 'expense', 'e1');
    const offRow = { key: off.key, value: { ...off.value, off: true } };
    const deleted = recs({ ...start, kv: [tomb], photosMeta: [] });
    const takenOff = recs({ ...start, kv: [offRow] });
    for (const [l, r] of [
      [deleted, takenOff],
      [takenOff, deleted],
    ]) {
      const m = mergeRecords(start, l, r, true).merged;
      expect(m.photosMeta).toEqual([]);
      expect(m.kv.map((k) => k.key)).toContain(tomb.key);
      expect(m.kv).toContainEqual(offRow);
    }
    expect(docLink(offRow)).toEqual(offRow.value);
  });

  it('a link taken off on one device and made again on another: the later word stands', () => {
    const made = link('doc-00001', 'need', 'flight:outbound');
    const off = { key: made.key, value: { ...made.value, at: 5, off: true as const } };
    const again = { key: made.key, value: { ...made.value, at: 9 } };
    const offLater = { key: made.key, value: { ...made.value, at: 12, off: true as const } };
    const run = (a: typeof made, b: typeof made) =>
      [
        [a, b],
        [b, a],
      ].map(
        ([l, r]) =>
          mergeRecords(start, recs({ ...start, kv: [l] }), recs({ ...start, kv: [r] }), true).merged
            .kv[0].value,
      );
    expect(run(off, again)).toEqual([again.value, again.value]);
    expect(run(offLater, again)).toEqual([offLater.value, offLater.value]);
  });

  it('reads only a well-formed link as one', () => {
    const good = link('doc-00001', 'need', 'flight:outbound');
    expect(docLink(good)).toEqual(good.value);
    expect(docLink({ key: good.key, value: { ...good.value, off: false } })).toBeNull();
    expect(docLink({ key: 'doc-link:other:need:flight:outbound', value: good.value })).toBeNull();
    for (const value of [
      null,
      'x',
      {},
      { ...good.value, kind: 'trip' },
      { ...good.value, at: 'now' },
    ])
      expect(docLink({ key: good.key, value })).toBeNull();
  });
});

it('follows the merged Moment in either device order while retaining the original identity', () => {
  const original = {
    ...photo('p1'),
    kind: 'stop' as const,
    momentId: 'm1',
    stopId: 'a',
    bytes: 4,
    sha256: 'digest',
  };
  const before = recs({
    trips: [trip()],
    moments: [moment({ stopId: 'a' })],
    photosMeta: [original],
  });
  const moved = recs({
    ...before,
    moments: [moment({ stopId: 'b' })],
    photosMeta: [{ ...original, stopId: 'b', sha256: undefined }],
  });
  for (const [local, remote] of [
    [before, moved],
    [moved, before],
  ]) {
    expect(mergeRecords(before, local, remote, true).merged.photosMeta).toEqual([
      { ...original, stopId: 'b' },
    ]);
  }
});
