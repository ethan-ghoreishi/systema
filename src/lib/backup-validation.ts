import type { Backup } from './export';
import {
  CONFLICT,
  RESOLVED_CONFLICT,
  TOMBSTONE,
  SYNC_TABLES,
  DOC_LINK,
  bookingTarget,
  docLink,
  type SyncRecords,
} from './sync';
import { isIsoDay } from './tz';

/**
 * Reject malformed data before any write. Optional legacy fields stay optional,
 * and every field added since is optional too: the previous version's
 * validator (tests/unit/fixtures) must keep accepting what this one writes.
 */
export function validateBackup(value: unknown): asserts value is Backup {
  // Name the offending row, so a failed restore can be diagnosed and repaired.
  const fail = (where: string) => {
    throw new Error(`Invalid or unsupported systema backup (${where}). No data imported.`);
  };
  const object = (v: unknown): v is Record<string, any> =>
    !!v && typeof v === 'object' && !Array.isArray(v);
  const strings = (r: Record<string, any>, keys: string) =>
    keys.split(' ').every((k) => typeof r[k] === 'string');
  const numbers = (r: Record<string, any>, keys: string) =>
    keys.split(' ').every((k) => typeof r[k] === 'number' && Number.isFinite(r[k]));
  const optional = (r: Record<string, any>, keys: string, type: string) =>
    keys.split(' ').every((k) => r[k] === undefined || typeof r[k] === type);
  const optionalNumbers = (r: Record<string, any>, keys: string) =>
    keys
      .split(' ')
      .every((k) => r[k] === undefined || (typeof r[k] === 'number' && Number.isFinite(r[k])));
  const coord = (v: unknown, max: number) =>
    v === undefined || (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max);
  const guide = (v: unknown) =>
    v === undefined ||
    (object(v) &&
      optional(v, 'anchor minimum stretch exit', 'string') &&
      (v.lookFor === undefined ||
        (Array.isArray(v.lookFor) && v.lookFor.every((s: unknown) => typeof s === 'string'))));
  const source = (v: unknown) =>
    v === undefined ||
    (object(v) &&
      strings(v, 'name notes') &&
      optional(v, 'city bookAhead', 'string') &&
      coord(v.lat, 90) &&
      coord(v.lng, 180) &&
      guide(v.guide) &&
      Array.isArray(v.checklist) &&
      v.checklist.every(
        (c: unknown) => object(c) && strings(c, 'text') && typeof c.done === 'boolean',
      ));
  const departPlan = (v: unknown) =>
    v === undefined ||
    (object(v) &&
      optional(
        v,
        'mode hub terminal number ref transferRef notes from transport at tz transferAt transferArr coveredBy ticketBy link day',
        'string',
      ) &&
      optionalNumbers(v, 'journeyMin approachMin bufferMin contingencyMin prepareMin') &&
      optional(v, 'checkedIn payOnDay ticketOnDay', 'boolean') &&
      // A day read on its own, so it has to be one (see isIsoDay).
      (v.day === undefined || isIsoDay(v.day)) &&
      (v.throughTicket === undefined || ['outbound', 'return'].includes(v.throughTicket)));
  // Version 2 is version 1 holding document links, which a reader before
  // them would drop (see buildZipBackup): only that reader refuses it.
  if (!object(value) || value.app !== 'systema' || (value.version !== 1 && value.version !== 2))
    fail('not a version 1 or 2 systema backup');
  const data = value as Record<string, any>;
  const rows = (key: string, idKey: string, check: (r: Record<string, any>) => boolean) => {
    const list = data[key];
    if (!Array.isArray(list)) return fail(`${key} missing`);
    const ids = new Set<string>();
    for (const [i, row] of list.entries()) {
      if (
        !object(row) ||
        typeof row[idKey] !== 'string' ||
        !row[idKey].trim() ||
        ids.has(row[idKey]) ||
        !check(row)
      )
        fail(`${key} row ${i + 1}${typeof row?.[idKey] === 'string' ? `, ${row[idKey]}` : ''}`);
      ids.add(row[idKey]);
    }
  };
  rows(
    'trips',
    'id',
    (r) =>
      strings(r, 'name type startDate endDate returnFlightAt status planText') &&
      numbers(r, 'partySize order createdAt updatedAt') &&
      r.partySize > 0 &&
      typeof r.accommodation === 'boolean' &&
      ['same-day', 'airport-sleep', 'weekend', 'custom'].includes(r.type) &&
      ['planning', 'active', 'done'].includes(r.status) &&
      optional(r, 'nameManual journalText coverPhotoId preset opportunityId optionId', 'string') &&
      departPlan(r.outbound) &&
      departPlan(r.homeward) &&
      (r.prep === undefined ||
        (object(r.prep) &&
          ['done', 'extra', 'skipped'].every(
            (k) =>
              r.prep[k] === undefined ||
              (Array.isArray(r.prep[k]) && r.prep[k].every((v: unknown) => typeof v === 'string')),
          ) &&
          (r.prep.groups === undefined ||
            (object(r.prep.groups) &&
              Object.values(r.prep.groups).every((v) => typeof v === 'string'))))) &&
      (r.coverMode === undefined || ['auto', 'map', 'route-card', 'photo'].includes(r.coverMode)) &&
      (r.promptPrefs === undefined ||
        (object(r.promptPrefs) &&
          optional(
            r.promptPrefs,
            'mode pace budget companions hotel constraints pastVisits notes',
            'string',
          ) &&
          (r.promptPrefs.interests === undefined ||
            (Array.isArray(r.promptPrefs.interests) &&
              r.promptPrefs.interests.every((v: unknown) => typeof v === 'string'))))),
  );
  rows(
    'cities',
    'id',
    (r) =>
      strings(r, 'tripId name currency') &&
      numbers(r, 'order') &&
      optional(r, 'arrival departure tz', 'string') &&
      (r.sleep === undefined || ['none', 'airport', 'hotel'].includes(r.sleep)) &&
      departPlan(r.exit) &&
      departPlan(r.entry) &&
      (r.base === undefined ||
        (object(r.base) &&
          optional(r.base, 'name address checkIn checkOut bookingRef', 'string') &&
          coord(r.base.lat, 90) &&
          coord(r.base.lng, 180))),
  );
  rows(
    'stops',
    'id',
    (r) =>
      strings(r, 'tripId name notes') &&
      numbers(r, 'order createdAt') &&
      (r.cityId === null || typeof r.cityId === 'string') &&
      typeof r.visited === 'boolean' &&
      (r.lat === undefined ||
        (typeof r.lat === 'number' && Number.isFinite(r.lat) && Math.abs(r.lat) <= 90)) &&
      (r.lng === undefined ||
        (typeof r.lng === 'number' && Number.isFinite(r.lng) && Math.abs(r.lng) <= 180)) &&
      Array.isArray(r.checklist) &&
      r.checklist.every(
        (c: unknown) =>
          object(c) &&
          strings(c, 'id text') &&
          typeof c.done === 'boolean' &&
          optional(c, 'fromPlan', 'boolean'),
      ) &&
      optionalNumbers(r, 'visitedAt') &&
      optional(r, 'tz legName bookAhead bookingRef', 'string') &&
      optional(r, 'booked offPlan', 'boolean') &&
      source(r.planSource) &&
      (r.guide === undefined ||
        (object(r.guide) &&
          optional(r.guide, 'anchor minimum stretch exit', 'string') &&
          (r.guide.lookFor === undefined ||
            (Array.isArray(r.guide.lookFor) &&
              r.guide.lookFor.every((v: unknown) => typeof v === 'string'))))),
  );
  rows(
    'expenses',
    'id',
    (r) =>
      strings(
        r,
        'tripId date destination category subcategory description paymentMethod notes currency',
      ) &&
      numbers(r, 'amountGBP amountLocal order createdAt') &&
      (r.cityId === null || typeof r.cityId === 'string') &&
      typeof r.skeleton === 'boolean' &&
      optional(r, 'fxPending gbpManual shared', 'boolean') &&
      optional(r, 'fxDate need needLeg', 'string') &&
      (r.quote === undefined ||
        (object(r.quote) &&
          typeof r.quote.amountGBP === 'number' &&
          Number.isFinite(r.quote.amountGBP) &&
          optional(r.quote, 'note', 'string'))) &&
      (r.fxRate === null ||
        (typeof r.fxRate === 'number' && Number.isFinite(r.fxRate) && r.fxRate > 0)),
  );
  if (data.moments !== undefined)
    rows(
      'moments',
      'id',
      (r) =>
        strings(r, 'tripId title note') &&
        numbers(r, 'at createdAt') &&
        (r.timePrecision === undefined ||
          ['date', 'approximate', 'unknown'].includes(r.timePrecision)) &&
        optional(r, 'tz legName', 'string') &&
        coord(r.lat, 90) &&
        coord(r.lng, 180) &&
        (r.cityId === null || typeof r.cityId === 'string') &&
        (r.stopId === null || typeof r.stopId === 'string'),
    );
  if (data.opportunities !== undefined) {
    const option = (v: unknown) =>
      object(v) &&
      typeof v.id === 'string' &&
      !!v.id.trim() &&
      // Not refused for not being a real day: a version that read dates more
      // loosely may hold one, and refusing would stop its every sync. Every
      // reader takes such a date as unknown, and the option says so (blockers).
      strings(v, 'outDate backDate') &&
      ['outRoute', 'backRoute'].every(
        (k) => Array.isArray(v[k]) && v[k].every((a: unknown) => typeof a === 'string'),
      ) &&
      optional(
        v,
        'outDep outArr backDep backArr outFlights backFlights cities overnight checked outLink backLink note outFareCcy backFareCcy',
        'string',
      ) &&
      optionalNumbers(
        v,
        'outArrDay backArrDay outFarePP backFarePP outFareLocal backFareLocal finderFarePP finderPP usableH groundH paidNights scenario',
      ) &&
      (v.source === undefined || v.source === 'manual') &&
      (v.finderAssumptions === undefined ||
        (object(v.finderAssumptions) &&
          optionalNumbers(
            v.finderAssumptions,
            'travellers destTransferPP hotelPerNight bagStoragePerDay esimPerTrip earlyDepPenalty',
          )));
    rows(
      'opportunities',
      'id',
      (r) =>
        strings(r, 'city') &&
        numbers(r, 'createdAt') &&
        optional(r, 'country research', 'string') &&
        Array.isArray(r.options) &&
        r.options.every(option) &&
        new Set(r.options.map((o: { id: string }) => o.id)).size === r.options.length,
    );
  }
  rows('fxRates', 'code', (r) => numbers(r, 'rate fetchedAt') && r.rate > 0 && strings(r, 'date'));
  rows(
    'settings',
    'key',
    (r) =>
      'value' in r &&
      (!r.key.startsWith(DOC_LINK) || docLink(r as { key: string; value: unknown }) !== null) &&
      (![TOMBSTONE, RESOLVED_CONFLICT].some((prefix) => r.key.startsWith(prefix)) ||
        Number.isFinite(r.value)) &&
      (!r.key.startsWith(CONFLICT) ||
        r.value === null ||
        (object(r.value) &&
          SYNC_TABLES.includes(r.value.table) &&
          strings(r.value, 'recordId label keptDevice otherDevice') &&
          numbers(r.value, 'at') &&
          object(r.value.fields) &&
          Object.entries(r.value.fields).every(
            ([field, choice]) =>
              !['__proto__', 'constructor', 'prototype'].includes(field) && object(choice),
          ))),
  );
  const photoMeta = (r: Record<string, any>) =>
    strings(r, 'id tripId kind') &&
    numbers(r, 'createdAt') &&
    ['stop', 'receipt', 'cover'].includes(r.kind) &&
    (r.stopId === null || typeof r.stopId === 'string') &&
    (r.expenseId === null || typeof r.expenseId === 'string') &&
    (r.momentId === undefined || r.momentId === null || typeof r.momentId === 'string') &&
    optionalNumbers(r, 'takenAt bytes') &&
    optional(r, 'sha256 name mime', 'string');
  if (!Array.isArray(data.photos)) fail('photos missing');
  const photoIds = new Set<string>();
  for (const [i, p] of data.photos.entries()) {
    if (
      !object(p) ||
      !object(p.meta) ||
      !photoMeta(p.meta) ||
      !p.meta.id.trim() ||
      photoIds.has(p.meta.id) ||
      typeof p.dataUrl !== 'string' ||
      !/^data:[^,]*;base64,[A-Za-z0-9+/]*={0,2}$/.test(p.dataUrl)
    )
      fail(`photos row ${i + 1}`);
    photoIds.add(p.meta.id);
  }
  if (data.photosMeta !== undefined) rows('photosMeta', 'id', photoMeta);
  const backup = value as Backup;
  validateTripOwnership([
    {
      ...backup,
      kv: backup.settings,
      photosMeta: [...backup.photos.map((p) => p.meta), ...(backup.photosMeta ?? [])],
    },
  ]);
  const sync = data.sync;
  if (
    sync !== undefined &&
    !(
      object(sync) &&
      strings(sync, 'id device deviceName') &&
      numbers(sync, 'at') &&
      Array.isArray(sync.history) &&
      sync.history.every((h: unknown) => typeof h === 'string') &&
      (sync.clock === undefined ||
        (object(sync.clock) &&
          Object.values(sync.clock).every(
            (n: unknown) => typeof n === 'number' && Number.isFinite(n),
          )))
    )
  )
    fail('sync lineage');
}

/** Check references in both directions, including local links whose target is only now arriving. */
export function validateTripOwnership(sets: SyncRecords[], sources = sets): void {
  const owners = (table: 'cities' | 'stops' | 'expenses' | 'moments' | 'photosMeta') => {
    const rows = sources.flatMap((s) => (s[table] ?? []) as { id: string; tripId: string }[]);
    const map = new Map<string, string>();
    for (const r of rows) {
      if (map.has(r.id) && map.get(r.id) !== r.tripId) invalid();
      map.set(r.id, r.tripId);
    }
    return sources === sets
      ? map
      : new Map(sets.flatMap((s) => (s[table] ?? []).map((r) => [r.id, r.tripId] as const)));
  };
  function invalid(label = 'record'): never {
    throw new Error(
      `Backup IDs belong to different trips on this device: ${label} links to another trip. No data imported.`,
    );
  }
  const cities = owners('cities');
  const stops = owners('stops');
  const expenses = owners('expenses');
  const moments = owners('moments');
  const photos = owners('photosMeta');
  const check = (
    map: Map<string, string>,
    id: string | null | undefined,
    trip: string,
    label: string,
  ) => {
    if (id && map.has(id) && map.get(id) !== trip) invalid(label);
  };
  const booking = (ref: string | undefined, trip: string, label: string) => {
    const target = bookingTarget(ref);
    if (target) check(target.table === 'cities' ? cities : stops, target.id, trip, label);
  };
  for (const s of sets) {
    for (const trip of s.trips) {
      check(photos, trip.coverPhotoId, trip.id, 'trip cover');
      for (const plan of [trip.outbound, trip.homeward]) {
        booking(plan?.coveredBy, trip.id, 'transfer coverage');
        booking(plan?.ticketBy, trip.id, 'ticket coverage');
      }
    }
    for (const city of s.cities) {
      for (const plan of [city.entry, city.exit]) {
        booking(plan?.coveredBy, city.tripId, 'transfer coverage');
        booking(plan?.ticketBy, city.tripId, 'ticket coverage');
      }
    }
    for (const expense of s.expenses) {
      booking(expense.need, expense.tripId, 'payment booking');
      check(cities, expense.needLeg, expense.tripId, 'payment departure');
    }
    for (const row of [...s.stops, ...s.expenses, ...(s.moments ?? [])])
      check(cities, row.cityId, row.tripId, row.id);
    for (const m of s.moments ?? []) check(stops, m.stopId, m.tripId, `moment ${m.id}`);
    for (const p of s.photosMeta) {
      check(stops, p.stopId, p.tripId, `photo ${p.id}`);
      check(expenses, p.expenseId, p.tripId, `photo ${p.id}`);
      check(moments, p.momentId, p.tripId, `photo ${p.id}`);
    }
    for (const row of s.kv) {
      const link = docLink(row);
      if (link) {
        check(photos, link.docId, link.tripId, `document ${link.docId}`);
        if (link.kind === 'expense')
          check(expenses, link.ref, link.tripId, `document ${link.docId}`);
        else booking(link.ref, link.tripId, `document ${link.docId}`);
      }
    }
  }
}
