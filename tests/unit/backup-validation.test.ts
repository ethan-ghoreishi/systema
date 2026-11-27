import { expect, it } from 'vitest';
import type { SyncRecords } from '../../src/lib/sync';
import { validateBackup, validateTripOwnership } from '../../src/lib/backup-validation';

it('validates backup versions, identities, amounts, photo sources and ownership before import', () => {
  const empty = {
    app: 'systema',
    version: 1,
    trips: [],
    cities: [],
    stops: [],
    expenses: [],
    fxRates: [],
    settings: [],
    photos: [],
  };
  expect(() => validateBackup(empty)).not.toThrow();
  // Version 2: a backup file holding document links (see buildZipBackup).
  expect(() => validateBackup({ ...empty, version: 2 })).not.toThrow();
  for (const invalid of [
    null,
    { ...empty, version: 3 },
    { ...empty, stops: {} },
    { ...empty, fxRates: [{ code: 'EUR', rate: 0, date: '2026-09-17', fetchedAt: 0 }] },
    {
      ...empty,
      photos: [
        {
          meta: {
            id: 'p',
            tripId: 't',
            kind: 'cover',
            stopId: null,
            expenseId: null,
            createdAt: 0,
          },
          dataUrl: 'https://example.com/image.png',
        },
      ],
    },
    {
      ...empty,
      settings: [
        { key: 'duplicate', value: 1 },
        { key: 'duplicate', value: 2 },
      ],
    },
  ])
    expect(() => validateBackup(invalid)).toThrow('Invalid or unsupported');
  // Orphaned or dangling rows are harmless and must not block a restore.
  expect(() =>
    validateBackup({
      ...empty,
      cities: [{ id: 'orphan', tripId: 'missing', name: 'Test', currency: 'EUR', order: 0 }],
    }),
  ).not.toThrow();
  expect(() => validateBackup({ ...empty, sync: { id: 'x' } })).toThrow('sync lineage');
});

it('accepts the exact record shape the history importer script emits', () => {
  // Mirrors scripts/import-travel-spending.mjs output, so a restore of the
  // imported ledger can't be refused by validation.
  const trip = {
    id: 't1',
    name: 'Vienna (Oct 2024)',
    type: 'custom',
    startDate: '2024-10-03',
    endDate: '2024-10-06',
    partySize: 2,
    returnFlightAt: '',
    accommodation: true,
    status: 'done',
    planText: '',
    order: -1,
    createdAt: 1,
    updatedAt: 1,
  };
  const backup = {
    app: 'systema',
    version: 1,
    exportedAt: '2026-10-01T00:00:00.000Z',
    trips: [trip],
    cities: [{ id: 'c1', tripId: 't1', name: 'Vienna', currency: 'EUR', order: 0 }],
    stops: [
      {
        id: 's1',
        tripId: 't1',
        cityId: null,
        name: 'Belvedere Museum',
        notes: '',
        checklist: [],
        visited: true,
        order: 0,
        createdAt: 1,
      },
    ],
    expenses: [
      {
        id: 'e1',
        tripId: 't1',
        cityId: null,
        date: '2024-10-04',
        destination: 'Vienna',
        category: 'Experiences',
        subcategory: 'Museum',
        description: 'Belvedere Museum Entry',
        paymentMethod: 'Card Payment',
        amountGBP: 30.5,
        amountLocal: 36,
        notes: '',
        currency: 'EUR',
        fxRate: null,
        skeleton: false,
        order: 0,
        createdAt: 1,
      },
    ],
    fxRates: [],
    settings: [],
    photos: [],
  };
  expect(() => validateBackup(backup)).not.toThrow();
  // Failures name the offending row so a refused restore can be diagnosed.
  expect(() => validateBackup({ ...backup, trips: [{ ...trip, partySize: 0 }] })).toThrow(
    'trips row 1, t1',
  );
});

it('refuses a malformed document link, or one into another trip, before any write', () => {
  const trip = (id: string) => ({
    id,
    name: '',
    type: 'custom',
    startDate: '',
    endDate: '',
    partySize: 2,
    returnFlightAt: '',
    accommodation: false,
    status: 'planning',
    planText: '',
    order: 0,
    createdAt: 1,
    updatedAt: 1,
  });
  const expense = {
    id: 'e1',
    tripId: 't1',
    cityId: null,
    date: '',
    destination: '',
    category: '',
    subcategory: '',
    description: '',
    paymentMethod: '',
    notes: '',
    currency: 'GBP',
    amountGBP: 1,
    amountLocal: 0,
    fxRate: null,
    skeleton: false,
    order: 0,
    createdAt: 1,
  };
  const doc = (tripId: string) => ({
    id: 'doc-00001',
    tripId,
    kind: 'receipt',
    stopId: null,
    expenseId: null,
    name: 'ticket.pdf',
    mime: 'application/pdf',
    createdAt: 1,
  });
  const link = (over: object = {}, key = 'doc-link:doc-00001:expense:e1') => ({
    key,
    value: { docId: 'doc-00001', tripId: 't1', kind: 'expense', ref: 'e1', at: 1, ...over },
  });
  const backup = (over: object) => ({
    app: 'systema',
    version: 1,
    trips: [trip('t1'), trip('t2')],
    cities: [],
    stops: [],
    expenses: [expense],
    fxRates: [],
    settings: [link()],
    photos: [],
    photosMeta: [doc('t1')],
    ...over,
  });
  expect(() => validateBackup(backup({}))).not.toThrow();
  // A link may dangle (its document or payment deleted on another device).
  expect(() => validateBackup(backup({ photosMeta: [], expenses: [] }))).not.toThrow();
  // Any other synced row is nobody's business here.
  expect(() =>
    validateBackup(backup({ settings: [{ key: 'conflict:x', value: null }] })),
  ).not.toThrow();
  for (const settings of [
    [link({ kind: 'trip' })],
    [link({ ref: 7 })],
    [link({ at: 'now' })],
    [link({}, 'doc-link:another:expense:e1')],
    [{ key: 'doc-link:doc-00001:expense:e1', value: null }],
  ])
    expect(() => validateBackup(backup({ settings }))).toThrow('settings row 1');
  for (const bad of [
    { photosMeta: [doc('t2')] },
    { expenses: [{ ...expense, tripId: 't2' }] },
    { photosMeta: [{ ...doc('t1'), name: 7 }] },
    { photosMeta: [{ ...doc('t1'), kind: 'document' }] },
  ])
    expect(() => validateBackup(backup(bad))).toThrow('No data imported');
});

it('validates the journey and option fields this version adds', () => {
  const city = (exit: object) => ({
    app: 'systema',
    version: 1,
    trips: [],
    cities: [{ id: 'c1', tripId: 't1', name: 'Verona', currency: '', order: 0, exit }],
    stops: [],
    expenses: [],
    fxRates: [],
    settings: [],
    photos: [],
  });
  expect(() =>
    validateBackup(
      city({ approachMin: 0, ticketBy: 'flight:outbound', ticketOnDay: true, link: 'https://x' }),
    ),
  ).not.toThrow();
  for (const exit of [
    { approachMin: '34' },
    { approachMin: Infinity },
    { ticketBy: 1 },
    { ticketOnDay: 'yes' },
    { link: {} },
    // A departure's day is read on its own, so it has to be a day.
    { day: '2027-13-01' },
    { day: '2027-02-30' },
    { day: '12/03/2027' },
  ])
    expect(() => validateBackup(city(exit))).toThrow('cities row 1');
  expect(() => validateBackup(city({ day: '2027-03-12' }))).not.toThrow();
});

it('checks every newly resolved reference in both trip orders while keeping unresolved references', () => {
  const empty: SyncRecords = {
    trips: [],
    cities: [],
    stops: [],
    expenses: [],
    moments: [],
    photosMeta: [],
    kv: [],
  };
  const edges = [
    ['stops', 'cityId', 'cities'],
    ['expenses', 'cityId', 'cities'],
    ['moments', 'cityId', 'cities'],
    ['moments', 'stopId', 'stops'],
    ['photosMeta', 'stopId', 'stops'],
    ['photosMeta', 'expenseId', 'expenses'],
    ['photosMeta', 'momentId', 'moments'],
    ['kv', 'docId', 'photosMeta'],
    ['kv', 'ref', 'expenses'],
  ] as const;
  for (const [from, field, to] of edges) {
    const link = {
      docId: 'doc-b',
      kind: 'expense',
      ref: 'payment-b',
      tripId: 'b',
      at: 1,
      [field]: 'target-a',
    };
    const row =
      from === 'kv'
        ? { key: 'doc-link:' + link.docId + ':expense:' + link.ref, value: link }
        : { id: 'source-b', tripId: 'b', [field]: 'target-a' };
    const a = { ...empty, [to]: [{ id: 'target-a', tripId: 'a' }] };
    const b = { ...empty, [from]: [row] };
    expect(() => validateTripOwnership([b])).not.toThrow();
    for (const sides of [
      [a, b],
      [b, a],
    ])
      expect(() => validateTripOwnership(sides), from + '.' + field).toThrow('another trip');
  }
});
