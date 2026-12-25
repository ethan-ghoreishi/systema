import { describe, expect, it } from 'vitest';
import { documentsFor, isDocument, targetsOf } from '../../src/lib/attachments';
import { photoManifest } from '../../src/lib/export';
import { recentDescriptions, recentOperators } from '../../src/lib/expense-defaults';
import type { City, Expense, Photo, Trip } from '../../src/lib/db';
import type { DocLink } from '../../src/lib/sync';

const doc = (id: string, over: Partial<Photo> = {}): Photo => ({
  id,
  tripId: 't1',
  stopId: null,
  expenseId: null,
  kind: 'receipt',
  blob: new Blob(),
  createdAt: 1,
  ...over,
});
const link = (docId: string, kind: DocLink['kind'], ref: string): DocLink => ({
  docId,
  tripId: 't1',
  kind,
  ref,
  at: 1,
});

describe('what a document is for', () => {
  const ticket = doc('ticket');
  const old = doc('old', { expenseId: 'e1' }); // saved before links existed
  const loose = doc('loose');
  const docs = [ticket, old, loose];
  const links = [
    link('ticket', 'need', 'flight:c1'),
    link('ticket', 'expense', 'e1'),
    link('old', 'need', 'hotel:c1'),
    link('gone', 'expense', 'e1'),
  ];

  it('finds a booking’s and a payment’s documents, an older receipt included', () => {
    const of = (kind: DocLink['kind'], ref: string) =>
      documentsFor(docs, links, { kind, ref }).map((d) => d.id);
    expect(of('need', 'flight:c1')).toEqual(['ticket']);
    expect(of('need', 'hotel:c1')).toEqual(['old']);
    expect(of('expense', 'e1')).toEqual(['ticket', 'old']);
    expect(of('expense', 'e2')).toEqual([]);
    // A need key and an expense id of the same text are different things.
    expect(of('need', 'e1')).toEqual([]);
  });

  it('names everything one document serves, bookings first', () => {
    expect(targetsOf(ticket, links)).toEqual([
      { kind: 'need', ref: 'flight:c1' },
      { kind: 'expense', ref: 'e1' },
    ]);
    expect(targetsOf(old, links)).toEqual([
      { kind: 'need', ref: 'hotel:c1' },
      { kind: 'expense', ref: 'e1' },
    ]);
    expect(targetsOf(loose, links)).toEqual([]);
    // Linked again to the expense it already names: still one.
    expect(targetsOf(old, [link('old', 'expense', 'e1')])).toHaveLength(1);
  });

  // An older receipt names its expense on its own row, which is never
  // rewritten: taking it off (or moving it) is said by a link row of its own.
  it('takes an older receipt off its own expense, or moves it, by saying so', () => {
    const off = { ...link('old', 'expense', 'e1'), off: true as const };
    const moved = [off, link('old', 'expense', 'e2')];
    const of = (ls: DocLink[], ref: string) =>
      documentsFor([old], ls, { kind: 'expense', ref }).map((d) => d.id);
    expect(of([], 'e1')).toEqual(['old']);
    expect(of([off], 'e1')).toEqual([]);
    expect(targetsOf(old, [off])).toEqual([]);
    // Moved: on the new one only, never on both.
    expect(of(moved, 'e1')).toEqual([]);
    expect(of(moved, 'e2')).toEqual(['old']);
    expect(targetsOf(old, moved)).toEqual([{ kind: 'expense', ref: 'e2' }]);
    // Replacement reads this same selection: unmatched, legacy-only, and a
    // booking plus the implicit payment with another match already taken off.
    const booking = link(old.id, 'need', 'flight:c1');
    const takenOff = { ...link(old.id, 'need', 'hotel:c1'), off: true as const };
    expect(targetsOf(old, [booking, takenOff])).toEqual([
      { kind: 'need', ref: booking.ref },
      { kind: 'expense', ref: 'e1' },
    ]);
    expect(targetsOf(old, [booking, takenOff, off])).toEqual([{ kind: 'need', ref: booking.ref }]);
    expect(targetsOf(loose, [booking, off])).toEqual([]);
    // Put back later: a link again over the "taken off".
    expect(of([link('old', 'expense', 'e1')], 'e1')).toEqual(['old']);
    // A taken-off row never makes another document be for anything.
    expect(of([{ ...link('ticket', 'expense', 'e1'), off: true }], 'e1')).toEqual(['old']);
    expect(
      documentsFor([ticket], [{ ...link('ticket', 'need', 'k'), off: true }], {
        kind: 'need',
        ref: 'k',
      }),
    ).toEqual([]);
  });

  it('is never one of the trip’s photographs', () => {
    expect(
      [ticket, doc('p', { kind: 'stop' }), doc('c', { kind: 'cover' })].map(isDocument),
    ).toEqual([true, false, false]);
    expect(photoManifest(docs, [], [], [])).toEqual([]);
  });
});

describe('words used before', () => {
  let n = 0;
  const paid = (description: string, over: Partial<Expense> = {}): Expense => ({
    id: `e${(n += 1)}`,
    tripId: 't1',
    cityId: null,
    date: '',
    destination: '',
    category: 'Transportation',
    subcategory: 'Local Transport (Abroad)',
    description,
    paymentMethod: '',
    amountGBP: 1,
    amountLocal: 0,
    notes: 'a private note',
    currency: 'GBP',
    fxRate: null,
    skeleton: false,
    order: n,
    createdAt: n,
    ...over,
  });

  it('offers what was bought under the same heading, newest first, once each', () => {
    const rows = [
      paid('Metro pass'),
      paid('ATV day pass'),
      paid('metro pass '),
      paid('Local Transport (Abroad)'), // the default, not a choice
      paid('Duomo', { subcategory: 'Museum' }),
      paid('Placeholder', { skeleton: true }),
      paid('Outbound flight'), // the app's own words
      paid('  '),
    ];
    expect(recentDescriptions(rows, 'Local Transport (Abroad)')).toEqual([
      'metro pass',
      'ATV day pass',
    ]);
    expect(recentDescriptions(rows, 'Museum')).toEqual(['Duomo']);
    expect(recentDescriptions(rows, 'Hotel')).toEqual([]);
    expect(
      recentDescriptions(
        Array.from({ length: 9 }, (_, i) => paid(`Shop ${i}`)),
        'Local Transport (Abroad)',
      ),
    ).toHaveLength(6);
  });

  it('keeps the London end’s operators apart from the ones abroad', () => {
    const trip = (id: string, createdAt: number, over: Partial<Trip>) =>
      ({ id, createdAt, ...over }) as Trip;
    const trips = [
      trip('a', 1, { outbound: { transport: 'Thameslink' }, homeward: { transport: 'Taxi' } }),
      trip('b', 2, {
        outbound: { transport: 'National Express' },
        homeward: { transport: 'taxi' },
      }),
    ];
    const cities = [
      { tripId: 'a', entry: { transport: 'Aerobús' }, exit: { transport: '' } },
      { tripId: 'b', exit: { transport: 'Marconi Express' } },
    ] as City[];
    expect(recentOperators(trips, cities, 'uk')).toEqual([
      'National Express',
      'taxi',
      'Thameslink',
    ]);
    expect(recentOperators(trips, cities, 'abroad')).toEqual(['Marconi Express', 'Aerobús']);
  });
});
