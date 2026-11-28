import { describe, it, expect } from 'vitest';
import {
  buildTripPack,
  buildJournalingPrompt,
  buildMemoryPrompt,
  photoManifest,
  blankFieldPatch,
  descendsFrom,
  mergeClocks,
  JOURNAL_PROMPT,
  type Backup,
  type PackPhoto,
} from '../../src/lib/export';
import type { City, Expense, Moment, Stop, Trip } from '../../src/lib/db';
import { photoRef } from '../../src/lib/photos';

function trip(over: Partial<Trip> = {}): Trip {
  return {
    id: 't',
    name: 'Copenhagen',
    type: 'weekend',
    startDate: '2026-06-26',
    endDate: '2026-06-28',
    partySize: 2,
    returnFlightAt: '',
    accommodation: true,
    status: 'planning',
    planText: '# Thesis\nTrust designed into surfaces.',
    order: 0,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  };
}

function stop(over: Partial<Stop> = {}): Stop {
  return {
    id: 's',
    tripId: 't',
    cityId: null,
    name: 'Carlsberg',
    notes: 'system reading',
    checklist: [{ id: 'i', text: 'inscription', done: true }],
    visited: true,
    order: 0,
    createdAt: 0,
    ...over,
  };
}

function exp(over: Partial<Expense> = {}): Expense {
  return {
    id: 'e',
    tripId: 't',
    cityId: null,
    date: '',
    destination: '',
    category: 'Food',
    subcategory: 'Snacks',
    description: '',
    paymentMethod: '',
    amountGBP: 5,
    amountLocal: 0,
    notes: '',
    currency: 'GBP',
    fxRate: null,
    skeleton: false,
    order: 0,
    createdAt: 0,
    ...over,
  };
}

describe('buildTripPack', () => {
  const twoPhotos: PackPhoto[] = [
    { id: 'p1aaaa00-0000', stopId: 's', kind: 'stop', createdAt: Date.UTC(2026, 5, 27, 14, 32) },
    { id: 'p2bbbb00-0000', stopId: 's', kind: 'stop', createdAt: Date.UTC(2026, 5, 27, 15, 10) },
  ];
  const pack = (over: Partial<Parameters<typeof buildTripPack>[0]> = {}) =>
    buildTripPack({
      trip: trip(),
      cities: [],
      stops: [stop()],
      expenses: [exp()],
      photos: twoPhotos,
      ...over,
    });

  it('includes title, plan, ticked stops with notes, photos and expense total', () => {
    const md = pack();
    expect(md).toContain('# Trip pack: Copenhagen');
    expect(md).toContain('## Plan');
    expect(md).toContain('Trust designed into surfaces.');
    expect(md).toContain('### Carlsberg (visited)');
    expect(md).toContain('- [x] inscription');
    expect(md).toContain('system reading');
    expect(md).toContain(`_2 photos: ${photoRef('p1aaaa00-0000')}, ${photoRef('p2bbbb00-0000')}_`);
    expect(md).toContain('## Photos (attached in this order)');
    expect(md).toContain(`1. [photo: ${photoRef('p1aaaa00-0000')}] Carlsberg,`);
    expect(md).toContain('**Total:** £5.00');
    expect(md).toContain('- Food: £5.00');
  });

  it('omits empty sections', () => {
    const md = pack({ trip: trip({ planText: '' }), stops: [], expenses: [], photos: [] });
    expect(md).not.toContain('## Plan');
    expect(md).not.toContain('## Stops');
    expect(md).not.toContain('## Photos');
    expect(md).not.toContain('## Expenses');
    expect(md).not.toContain('## Unplanned');
  });

  it('keeps Moments separate from place visits, with their own photos', () => {
    const cities: City[] = [
      {
        id: 'c',
        tripId: 't',
        name: 'Copenhagen',
        currency: 'DKK',
        order: 0,
        tz: 'Europe/Copenhagen',
      },
    ];
    const moments: Moment[] = [
      {
        id: 'm',
        tripId: 't',
        cityId: 'c',
        title: 'Harbour swim',
        note: 'strangers sharing the ladder',
        at: Date.UTC(2026, 5, 27, 12, 0),
        stopId: null,
        createdAt: 0,
      },
    ];
    const md = pack({
      cities,
      stops: [stop({ cityId: 'c', visitedAt: Date.UTC(2026, 5, 27, 10, 0) })],
      moments,
      photos: [
        ...twoPhotos,
        {
          id: 'm1cccc00-0000',
          stopId: null,
          momentId: 'm',
          kind: 'stop',
          createdAt: Date.UTC(2026, 5, 27, 12, 5),
        },
      ],
    });
    expect(md).toContain('## Places visited');
    expect(md).toContain('1. Sat 27 Jun, 12:00, Carlsberg (Copenhagen)');
    expect(md.split('## Places visited')[1].split('## Moments')[0]).not.toContain('Harbour swim');
    expect(md).toContain('## Moments (recorded time order)');
    expect(md).toContain(
      `- Sat 27 Jun, 14:00, Copenhagen: **Harbour swim**. strangers sharing the ladder [photos: ${photoRef('m1cccc00-0000')}]`,
    );
    // The moment's photo is in the manifest under the moment, not the stop.
    expect(md).toContain(`[photo: ${photoRef('m1cccc00-0000')}] Copenhagen, Harbour swim,`);
  });

  it('preserves linked Moment context without adding a second visit', () => {
    // The leg carries its own zone, so the stamp doesn't follow the machine's.
    const cities: City[] = [
      {
        id: 'c',
        tripId: 't',
        name: 'Copenhagen',
        currency: 'DKK',
        order: 0,
        tz: 'Europe/Copenhagen',
      },
    ];
    const at = Date.UTC(2026, 5, 27, 12, 0);
    const visited = stop({ cityId: 'c', visitedAt: Date.UTC(2026, 5, 27, 10, 0) });
    const moments: Moment[] = [
      {
        id: 'm',
        tripId: 't',
        cityId: 'c',
        title: 'The guide stopped mid-sentence',
        note: '',
        at,
        stopId: visited.id,
        createdAt: 0,
      },
    ];
    const md = pack({ cities, stops: [visited], moments, photos: [] });
    expect(md).toContain(`**The guide stopped mid-sentence** (at ${visited.name})`);
    expect(md).not.toContain('off-plan: The guide stopped');
  });

  it('exports untimed places by leg without numbering them or borrowing a linked Moment time', () => {
    const cities: City[] = [
      { id: 'bcn', tripId: 't', name: 'Barcelona', currency: 'EUR', order: 0 },
      { id: 'blq', tripId: 't', name: 'Bologna', currency: 'EUR', order: 1 },
    ];
    const stops = [
      stop({ id: 'blq-stop', name: 'Square', cityId: 'blq', order: 0 }),
      stop({ id: 'bcn-stop', name: 'Cathedral', cityId: 'bcn', order: 1 }),
    ];
    const md = pack({
      cities,
      stops,
      photos: [],
      moments: [
        {
          id: 'm',
          tripId: 't',
          cityId: 'blq',
          title: 'Concert',
          note: 'Keep this observation',
          at: 100,
          stopId: 'blq-stop',
          createdAt: 100,
        },
      ],
    });
    const visits = md.split('## Places visited')[1].split('## Moments')[0];
    expect(visits).toContain('Actual visit order is unknown');
    expect(visits).toContain('#### Barcelona\n\n- Cathedral');
    expect(visits.indexOf('Cathedral')).toBeLessThan(visits.indexOf('Square'));
    expect(visits).not.toMatch(/\d+\. /);
    expect(visits).not.toContain('Concert');
    expect(md).toContain('Keep this observation');
    const memory = buildMemoryPrompt(
      trip(),
      cities,
      stops,
      [],
      [
        {
          id: 'm',
          tripId: 't',
          cityId: 'blq',
          title: 'Concert',
          note: 'Keep this observation',
          at: 100,
          stopId: 'blq-stop',
          createdAt: 100,
        },
      ],
    );
    expect(memory).toContain(visits.trim());
    expect(memory).toContain('never as recorded visit times');
    expect(memory).toContain('Concert. Keep this observation (at Square)');
    expect(JOURNAL_PROMPT).toContain('Never infer a visit time from a linked Moment');
  });

  it('does not use em-dashes', () => {
    expect(pack()).not.toContain('—');
  });
});

describe('photoManifest', () => {
  it('numbers photos in the order they were taken, leaving receipts out', () => {
    const m = photoManifest(
      [
        { id: 'late', stopId: null, kind: 'stop', createdAt: 1, takenAt: 300 },
        { id: 'early', stopId: null, kind: 'stop', createdAt: 2, takenAt: 100 },
        { id: 'receipt', stopId: null, kind: 'receipt', createdAt: 0 },
      ],
      [],
      [],
      [],
    );
    expect(m.map((e) => [e.n, e.id])).toEqual([
      [1, 'early'],
      [2, 'late'],
    ]);
  });
});

describe('buildJournalingPrompt', () => {
  it('prefixes the prompt and appends the pack', () => {
    const p = buildJournalingPrompt('PACK_BODY');
    expect(p.startsWith(JOURNAL_PROMPT)).toBe(true);
    expect(p).toContain('PACK_BODY');
    expect(p).not.toContain('—');
  });
});

describe('blankFieldPatch', () => {
  it('offers only the fields this device left blank, and never identity', () => {
    const existing = {
      id: 'keep',
      tripId: 'trip-1',
      createdAt: 1,
      updatedAt: 2,
      journalText: '',
      planText: 'mine, written here',
      notes: undefined as string | undefined,
      checklist: [] as string[],
      visited: false,
      order: 0,
    };
    const incoming = {
      ...existing,
      id: 'other',
      tripId: 'trip-2',
      createdAt: 9,
      updatedAt: 9,
      journalText: 'reconstructed journal',
      planText: 'the backup plan',
      notes: 'recovered note',
      checklist: ['one'],
      visited: true,
      order: 7,
    };
    expect(blankFieldPatch(existing, incoming)).toEqual({
      journalText: 'reconstructed journal',
      notes: 'recovered note',
      checklist: ['one'],
    });
  });

  it('proposes nothing when the backup itself has nothing to add', () => {
    expect(blankFieldPatch({ journalText: 'here' }, { journalText: '' })).toEqual({});
    expect(blankFieldPatch({ journalText: '' }, { journalText: '' })).toEqual({});
  });

  // Fields that only mean something together fill together, or not at all.
  it('fills a coupled group only where all of it is blank, and then whole', () => {
    // A manual EUR payment gains no zloty rate, and no zloty rate line in its notes.
    const euros = {
      id: 'e1',
      currency: 'EUR',
      amountLocal: 20,
      amountGBP: 17,
      gbpManual: true,
      fxRate: null as number | null,
      fxDate: undefined as string | undefined,
      date: '2027-01-10',
      notes: '',
      paymentMethod: '',
    };
    const zloty = {
      ...euros,
      currency: 'PLN',
      amountLocal: 85,
      amountGBP: 17,
      gbpManual: false,
      fxRate: 0.2,
      fxDate: '2027-01-09',
      notes: 'Milk bar · FX: 1 PLN = £0.2',
      paymentMethod: 'Card Payment',
    };
    expect(blankFieldPatch(euros, zloty, 'expenses')).toEqual({
      notes: 'Milk bar',
      paymentMethod: 'Card Payment',
    });
    expect(
      blankFieldPatch({ ...euros, notes: '' }, { ...zloty, notes: 'FX: 1 PLN = £0.2' }, 'expenses'),
    ).toEqual({ paymentMethod: 'Card Payment' });
    // Half a pin here: the backup's other half would make a place neither had.
    const stop = {
      id: 's1',
      lat: 51.5 as number | undefined,
      lng: undefined as number | undefined,
    };
    expect(blankFieldPatch(stop, { ...stop, lat: 45.4, lng: 11.9 }, 'stops')).toEqual({});
    expect(
      blankFieldPatch({ ...stop, lat: undefined }, { ...stop, lat: 45.4, lng: 11.9 }, 'stops'),
    ).toEqual({ lat: 45.4, lng: 11.9 });
    // A visit and its time; a cover and the photo it names.
    expect(
      blankFieldPatch(
        { id: 's1', visited: false, visitedAt: undefined as number | undefined },
        { id: 's1', visited: true, visitedAt: 5 },
        'stops',
      ),
    ).toEqual({});
    expect(
      blankFieldPatch(
        { id: 't1', coverMode: 'auto', coverPhotoId: undefined as string | undefined },
        { id: 't1', coverMode: 'photo', coverPhotoId: 'p1' },
        'trips',
      ),
    ).toEqual({});
  });

  it('fills a leg’s times only where the result is the backup’s own leg', () => {
    const here = {
      id: 'c1',
      tz: 'Europe/Rome',
      arrival: '2027-03-12T17:00' as string | undefined,
      departure: undefined as string | undefined,
    };
    const backup = { ...here, arrival: '2027-03-12T08:00', departure: '2027-03-12T10:00' };
    // 17:00 here beside the backup's 10:00 would leave before it arrives.
    expect(blankFieldPatch(here, backup, 'cities')).toEqual({});
    // The same arrival here: the backup's departure completes the backup's leg.
    expect(blankFieldPatch({ ...here, arrival: '2027-03-12T08:00' }, backup, 'cities')).toEqual({
      departure: '2027-03-12T10:00',
    });
    // Nothing here, or another zone here: whole, or not at all.
    expect(blankFieldPatch({ id: 'c1' }, backup, 'cities')).toEqual({
      tz: 'Europe/Rome',
      arrival: '2027-03-12T08:00',
      departure: '2027-03-12T10:00',
    });
    expect(
      blankFieldPatch({ ...here, arrival: undefined, tz: 'Europe/London' }, backup, 'cities'),
    ).toEqual({});
  });
});

describe('descendsFrom', () => {
  const snap = (id: string, history: string[] = []): Backup =>
    ({
      sync: { id, device: 'd', deviceName: 'Phone', at: 1, history },
    }) as unknown as Backup;

  it('recognises the same snapshot and a descendant of it', () => {
    expect(descendsFrom(snap('a'), snap('a'))).toBe(true);
    expect(descendsFrom(snap('a'), snap('c', ['a', 'b']))).toBe(true);
  });

  // Two devices pushing from one snapshot: neither push descends from the
  // other, so neither may be read as having everything the other has.
  it('rejects a sibling snapshot and a lineage-less one', () => {
    expect(descendsFrom(snap('s1', ['s0']), snap('s2', ['s0']))).toBe(false);
    expect(descendsFrom(snap('a'), null)).toBe(false);
    expect(descendsFrom(snap('a'), {} as Backup)).toBe(false);
    expect(descendsFrom({} as Backup, snap('a'))).toBe(false);
  });

  it('accepts the identical object, for a backup with no lineage at all', () => {
    const legacy = {} as Backup;
    expect(descendsFrom(legacy, legacy)).toBe(true);
  });

  // The counters answer the same question as the history list, but for an
  // absence of any length. Saying "yes" wrongly would delete records, so it
  // only ever says yes when every device's count is reached.
  const clocked = (id: string, clock: Record<string, number>): Backup =>
    ({
      sync: { id, device: 'd', deviceName: 'n', at: 1, history: [], clock },
    }) as unknown as Backup;

  it('reads the counters when the history no longer reaches back', () => {
    const away = clocked('old', { phone: 3, mac: 10 });
    expect(descendsFrom(away, clocked('now', { phone: 3, mac: 510 }))).toBe(true);
    expect(descendsFrom(away, clocked('now', { phone: 3, mac: 10 }))).toBe(true);
    // Behind on any one device is not ahead.
    expect(descendsFrom(away, clocked('now', { phone: 2, mac: 999 }))).toBe(false);
    expect(descendsFrom(away, clocked('now', { mac: 999 }))).toBe(false);
    // Siblings: each has work the other has not seen.
    expect(descendsFrom(clocked('s1', { phone: 1 }), clocked('s2', { mac: 1 }))).toBe(false);
  });

  it('will not guess when either side keeps no counters', () => {
    const plain = { sync: { id: 'a', device: 'd', deviceName: 'n', at: 1, history: [] } };
    expect(descendsFrom(clocked('old', { phone: 1 }), plain as unknown as Backup)).toBe(false);
    expect(descendsFrom(plain as unknown as Backup, clocked('new', { phone: 9 }))).toBe(false);
  });

  it('carries every device forward at its highest count', () => {
    expect(mergeClocks({ phone: 2, mac: 1 }, { phone: 1, mac: 7 }, undefined)).toEqual({
      phone: 2,
      mac: 7,
    });
    expect(mergeClocks(undefined)).toEqual({});
    // A snapshot that arrives with nonsense in it cannot raise a count.
    expect(mergeClocks({ phone: 2 }, { phone: NaN, mac: 'x' } as never)).toEqual({ phone: 2 });
  });
});

it('exports retained places with their notes and photos outside the current planned route', () => {
  const pack = buildTripPack({
    trip: trip(),
    cities: [],
    stops: [
      stop({ id: 'active', name: 'Active', visited: false }),
      stop({ id: 'retained', name: 'Retained', offPlan: true, notes: 'Keep this memory' }),
    ],
    expenses: [],
    photos: [],
  });
  const planned = pack.split('## Stops (planned order)')[1].split('## Retained places')[0];
  expect(planned).toContain('### Active');
  expect(planned).not.toContain('Retained');
  expect(pack).toContain('## Retained places (off the current route)');
  expect(pack).toContain('Keep this memory');
  expect(pack).toContain('## Places visited');
});
