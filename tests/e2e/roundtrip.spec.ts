import type { BrowserContext, Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FakeNas, device, priorRelease, sync } from './nas-fake';

// Every field this version added must survive the real paths: a ZIP backup
// restored on a fresh device, and NAS sync between two devices — including
// deletions. Synthetic data only.

const MODS = [
  '/src/lib/db.ts',
  '/src/lib/trips.ts',
  '/src/lib/stops.ts',
  '/src/lib/moments.ts',
  '/src/lib/photos.ts',
  '/src/lib/expenses.ts',
  '/src/lib/export.ts',
  '/src/lib/opportunities.ts',
  '/src/lib/options.ts',
  '/src/lib/attachments.ts',
];

async function load(page: Page) {
  if (!page.url().startsWith('http')) await page.goto('/');
  await page.evaluate(async (paths) => {
    const mods = await Promise.all(paths.map((p) => import(/* @vite-ignore */ p)));
    (window as any).m = Object.assign((window as any).m ?? {}, ...mods);
  }, MODS);
}

/** A destination under consideration, with one option from a finder search. */
async function seedOpportunity(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const m = (window as any).m;
    const { rows } = m.parseFinderCsv(
      'City,Country,Out date,Back date,Trip,£/usable h,True £pp,Fare £pp,Status,Usable h,Ground,Cities,Overnight,Paid nights,Out,Out flights,Out £pp,Back,Back flights,Back £pp,Out link,Back link,Checked,Notes\n' +
        'Faro,Portugal,2027-02-12,2027-02-13,Fri→Sat · 1 night,4.99,96.0,34.5,OK,19.2,31h15,FAO 19h,Hotel ×1,1,LTN→FAO 09:25→12:15,Ryanair 5767,19.0,FAO→LTN 19:30→22:20,easyJet 2412,15.5,https://example.test/o,https://example.test/b,2027-01-20 00:46,',
    );
    await m.addFinderRows(
      rows.map((r: any) => ({
        ...r,
        option: { ...r.option, finderAssumptions: { travellers: 2, destTransferPP: 12 } },
      })),
    );
    const opp = await m.db.opportunities.toCollection().first();
    await m.updateOpportunity(opp.id, { research: 'Próximo bus 16 into town, ~20 min, €2.35.' });
    // One written by hand, as a Google Flights search arrives.
    await m.putOption(opp.id, {
      id: 'manual-1',
      source: 'manual',
      outDate: '2027-03-05',
      backDate: '2027-03-07',
      outRoute: ['STN', 'FAO'],
      backRoute: ['FAO', 'STN'],
      outFarePP: 24,
      backFarePP: 31,
      paidNights: 2,
      note: 'Cabin bag only',
    });
    return opp.id;
  });
}

/** One trip using every new field, plus a moment with a photo. */
async function seedRich(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const m = (window as any).m;
    const trip = await m.createTrip('two-city');
    await m.applyStopoverScenario(
      trip,
      1,
      { name: 'Bologna', currency: 'EUR' },
      { name: 'Barcelona', currency: 'EUR' },
    );
    const [blq, bcn] = await m.db.cities.where('tripId').equals(trip).sortBy('order');
    await m.updateCity(blq.id, {
      tz: 'Europe/Rome',
      arrival: '2026-10-16T09:00',
      departure: '2026-10-16T19:00',
      entry: { transport: 'Marconi Express', journeyMin: 20, transferRef: 'ME-7712' },
      exit: {
        ...blq.exit,
        hub: 'BLQ',
        journeyMin: 25,
        bufferMin: 75,
        notes: 'Marconi Express',
        transferRef: 'NX-5521',
        transferAt: '16:40',
        transferArr: '17:05',
        approachMin: 12,
        ticketBy: 'flight:outbound',
        link: 'https://example.test/hop',
      },
    });
    await m.updateCity(bcn.id, {
      tz: 'Europe/Madrid',
      base: {
        name: 'Hotel Gòtic',
        address: 'Carrer de Jaume I',
        checkIn: '2026-10-16T22:00',
        bookingRef: 'HG-8841',
      },
    });
    await m.updateTrip(trip, {
      outbound: { at: '2026-10-16T06:10', hub: 'LGW', ref: 'ABC123', checkedIn: true },
      homeward: {
        transport: 'National Express',
        journeyMin: 70,
        transferRef: 'NX-9001',
        at: '2026-10-18T00:35',
        tz: 'Europe/London',
      },
      prep: { done: ['charge:devices'], extra: ['Water the plants'] },
    });
    const stop = await m.addStop(trip, 'Archiginnasio', blq.id);
    await m.updateStop(stop, {
      guide: { anchor: 'Anatomical Theatre', lookFor: ['arms', 'statues', 'canopy'] },
      bookAhead: 'Timed entry, book a week ahead',
      booked: true,
      bookingRef: 'AR-2210',
    });
    await m.toggleVisited(await m.db.stops.get(stop));
    await m.addExpense(trip, {
      cityId: null,
      shared: true,
      destination: 'Bologna/Barcelona',
      date: '2026-10-16',
      category: 'Transportation',
      subcategory: 'Flight',
      description: 'Flights',
      paymentMethod: 'Online Payment',
      amountGBP: 90,
      amountLocal: 0,
      currency: 'GBP',
      fxRate: null,
      need: 'flight:inbound',
      needLeg: bcn.id,
      notes: '',
    });
    await m.addExpense(trip, {
      cityId: blq.id,
      destination: 'Bologna',
      date: '2026-10-16',
      category: 'Experiences',
      subcategory: 'Museum',
      description: 'Archiginnasio',
      paymentMethod: 'Cash Payment',
      amountGBP: 4,
      amountLocal: 3,
      currency: 'EUR',
      fxRate: null,
      gbpManual: true,
      fxDate: '2026-10-16',
      notes: '',
    });
    const moment = await m.addMoment({
      tripId: trip,
      cityId: blq.id,
      title: 'Portico concert',
      note: 'Strangers singing',
      at: 1_792_150_000_000,
      stopId: stop,
    });
    await m.addPhotos([new Blob(['moment photo'], { type: 'image/jpeg' })], {
      tripId: trip,
      kind: 'stop',
      stopId: stop,
      momentId: moment,
      tz: 'Europe/Rome',
    });
    return trip;
  });
}

/** Every record, without device bookkeeping (timestamps, upload flags, blobs). */
const snapshot = (page: Page) =>
  page.evaluate(async () => {
    const { db } = (window as any).m;
    const clean = (rows: any[]) =>
      rows
        .map(({ updatedAt: _u, backedUp: _b, blob: _x, ...r }: any) => r)
        .sort((a: any, b: any) => (a.id < b.id ? -1 : 1));
    const photos = await db.photos.toArray();
    return {
      trips: clean(await db.trips.toArray()),
      cities: clean(await db.cities.toArray()),
      stops: clean(await db.stops.toArray()),
      expenses: clean((await db.expenses.toArray()).filter((e: any) => !e.skeleton)),
      moments: clean(await db.moments.toArray()),
      opportunities: clean(await db.opportunities.toArray()),
      photos: clean(photos),
      photoBytes: await Promise.all(photos.map((p: any) => p.blob.text())),
    };
  });

async function freshDevice(makeContext: () => Promise<BrowserContext>): Promise<Page> {
  const context = await makeContext();
  const page = context.pages()[0] ?? (await context.newPage());
  await load(page);
  return page;
}

test('every new field survives a ZIP backup restored on a fresh device', async ({
  page,
  makeContext,
}) => {
  await load(page);
  await seedRich(page);
  await seedOpportunity(page);
  const original = await snapshot(page);
  expect(original.moments).toHaveLength(1);
  expect(original.opportunities[0].options[0]).toMatchObject({ finderPP: 96, usableH: 19.2 });
  expect(original.photos[0]).toMatchObject({ momentId: original.moments[0].id, kind: 'stop' });

  const zip = Buffer.from(
    await page.evaluate(async () =>
      Array.from(new Uint8Array(await (await (window as any).m.buildZipBackup()).arrayBuffer())),
    ),
  );
  const fresh = await freshDevice(makeContext);
  await fresh.evaluate(() => (location.hash = '/settings'));
  await fresh
    .locator('input[type="file"][accept*=".zip"]')
    .setInputFiles({ name: 'systema-backup.zip', mimeType: 'application/zip', buffer: zip });
  await expect(fresh.getByRole('status')).toContainText('1 moment(s)');
  await fresh.getByRole('button', { name: 'Restore these records' }).click();
  await expect(fresh.getByRole('status')).toContainText('Added 1 trip(s)');
  expect(await snapshot(fresh)).toEqual(original);
});

test('every new field syncs between devices; deleting a moment or a trip reaches the other', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await load(phone);
  const trip = await seedRich(phone);
  const opp = await seedOpportunity(phone);
  expect((await sync(phone)).ok).toBe(true);

  const mac = await device(makeContext, nas);
  await load(mac);
  expect((await sync(mac)).ok).toBe(true);
  expect(await snapshot(mac)).toEqual(await snapshot(phone));

  // The Mac deletes the moment: its photo goes too, on both devices.
  await mac.evaluate(async () => {
    const { db, deleteMoment } = (window as any).m;
    await deleteMoment((await db.moments.toCollection().first()).id);
  });
  await sync(mac);
  await sync(phone);
  const afterMoment = await snapshot(phone);
  expect(afterMoment.moments).toEqual([]);
  expect(afterMoment.photos).toEqual([]);

  // Deleting the trip removes its moments, legs and stops everywhere.
  await phone.evaluate(async () => {
    const { addMoment, db } = (window as any).m;
    const t = (await db.trips.toCollection().first()).id;
    await addMoment({ tripId: t, cityId: null, title: 'Late one', at: 1 });
  });
  await sync(phone);
  await sync(mac);
  expect((await snapshot(mac)).moments).toHaveLength(1);
  await phone.evaluate((id) => (window as any).m.deleteTrip(id), trip);
  expect((await snapshot(phone)).moments).toEqual([]);
  await sync(phone);
  await sync(mac);
  const gone = await snapshot(mac);
  expect([gone.trips, gone.cities, gone.stops, gone.moments]).toEqual([[], [], [], []]);
  // A destination under consideration belongs to no trip, so deleting the trip
  // leaves it — and what was learned about the place — exactly where it was.
  expect(gone.opportunities).toHaveLength(1);
  expect(gone.opportunities[0].research).toContain('Próximo bus');

  // Deleting the idea itself reaches the other device like any other deletion.
  await mac.evaluate((id) => (window as any).m.deleteOpportunity(id), opp);
  await sync(mac);
  await sync(phone);
  expect((await snapshot(phone)).opportunities).toEqual([]);
});

// ---- Documents: one original, shared by a booking and its payment ----

const TICKET = readFileSync('tests/fixtures/reliability/sample-ticket.pdf');
const SCREENSHOT = readFileSync('tests/fixtures/reliability/sample.png');
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const TICKET_SHA = '71de06de858fe06946a7d447793893751490b06cd017a21ce9f5c2f0cd78efcf';

/** A trip with a middle leg, its payment, and two documents nobody has placed yet. */
async function seedDocuments(page: Page) {
  return page.evaluate(
    async ([pdf, png]) => {
      const m = (window as any).m;
      const trip = await m.createTrip('custom');
      const verona = await m.addCity(trip, 'Verona', 'EUR');
      await m.addCity(trip, 'Tirana', 'ALL');
      const expense = await m.addExpense(trip, {
        cityId: null,
        shared: true,
        destination: 'Verona/Tirana',
        date: '2027-02-01',
        category: 'Transportation',
        subcategory: 'Flight',
        description: 'Verona to Tirana',
        paymentMethod: 'Online Payment',
        amountGBP: 41.5,
        amountLocal: 0,
        currency: 'GBP',
        fxRate: null,
        notes: '',
      });
      const file = (bytes: number[], name: string, type: string) =>
        new File([new Uint8Array(bytes)], name, { type });
      const { ids, refused } = await m.addDocuments(trip, [
        file(pdf, 'Verona Tirana ticket.pdf', 'application/pdf'),
        file(png, 'IMG_0042.PNG', 'image/png'),
        new File(['<svg onload="x"/>'], 'sneaky.svg', { type: 'image/svg+xml' }),
        new File([], 'nothing.pdf', { type: 'application/pdf' }),
      ]);
      return { trip, verona, expense, ticket: ids[0], shot: ids[1], saved: ids.length, refused };
    },
    [Array.from(TICKET), Array.from(SCREENSHOT)] as const,
  );
}

/** What a device holds of them: name, type and bytes of each original, and every link. */
const documents = (page: Page) =>
  page.evaluate(async () => {
    const { db } = (window as any).m;
    const docs = await db.photos.filter((p: any) => p.kind === 'receipt').toArray();
    const out = [];
    for (const d of docs.sort((a: any, b: any) => a.createdAt - b.createdAt)) {
      const digest = await crypto.subtle.digest('SHA-256', await d.blob.arrayBuffer());
      out.push({
        id: d.id,
        name: d.name,
        mime: d.mime,
        type: d.blob.type,
        expenseId: d.expenseId,
        sha: [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join(''),
      });
    }
    // The links in force: one taken off is kept as a row saying so.
    const links = (await db.kv.where('key').startsWith('doc-link:').toArray())
      .filter((r: any) => !r.value.off)
      .map((r: any) => `${r.value.docId} ${r.value.kind} ${r.value.ref}`)
      .sort();
    return { docs: out, links };
  });

test('a ticket is stored once, shared, unlinked and recovered byte for byte', async ({
  page,
  makeContext,
}) => {
  expect(sha(TICKET)).toBe(TICKET_SHA);
  await load(page);
  const t = await seedDocuments(page);
  // A file that is not a picture or a PDF is refused by its bytes, and says so.
  expect([t.saved, t.refused]).toEqual([
    2,
    ['sneaky.svg is not a picture or a PDF', 'nothing.pdf is empty'],
  ]);
  const originals = [
    {
      id: t.ticket,
      name: 'Verona Tirana ticket.pdf',
      mime: 'application/pdf',
      type: 'application/pdf',
      expenseId: null,
      sha: TICKET_SHA,
    },
    {
      id: t.shot,
      name: 'IMG_0042.PNG',
      mime: 'image/png',
      type: 'image/png',
      expenseId: null,
      sha: sha(SCREENSHOT),
    },
  ];
  expect(await documents(page)).toEqual({ docs: originals, links: [] });

  // One PDF for the booking and its payment; the screenshot for the payment.
  const need = { kind: 'need', ref: `flight:${t.verona}` };
  const payment = { kind: 'expense', ref: t.expense };
  await page.evaluate(
    async ([t, need, payment]) => {
      const m = (window as any).m;
      await m.linkDocument(t.ticket, need);
      await m.linkDocument(t.ticket, payment);
      await m.linkDocument(t.ticket, payment); // again: still one link
      await m.linkDocument(t.shot, payment);
    },
    [t, need, payment] as const,
  );
  const shared = [
    `${t.ticket} expense ${t.expense}`,
    `${t.ticket} need flight:${t.verona}`,
    `${t.shot} expense ${t.expense}`,
  ].sort();
  expect(await documents(page)).toEqual({ docs: originals, links: shared });

  // Private by default: no journal photograph, no cover, no export pack.
  const shown = await page.evaluate(async (trip) => {
    const m = (window as any).m;
    const photos = await m.db.photos.where('tripId').equals(trip).toArray();
    const pack = m.buildTripPack({
      trip: await m.db.trips.get(trip),
      cities: await m.db.cities.toArray(),
      stops: [],
      expenses: await m.db.expenses.toArray(),
      photos,
    });
    return { manifest: m.photoManifest(photos, [], [], []).length, pack };
  }, t.trip);
  expect(shown.manifest).toBe(0);
  expect(shown.pack).not.toContain('Photos (attached');
  expect(shown.pack).not.toContain('ticket.pdf');

  // ZIP: a fresh device gets the same bytes, names and links, and nothing twice.
  const zip = Buffer.from(
    await page.evaluate(async () =>
      Array.from(new Uint8Array(await (await (window as any).m.buildZipBackup()).arrayBuffer())),
    ),
  );
  expect(zip.includes(`photos/${t.ticket}.pdf`)).toBe(true);
  const fresh = await freshDevice(makeContext);
  const restore = (p: Page) =>
    p.evaluate(async (bytes) => {
      const m = (window as any).m;
      const read = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
      const { photos, links, missingPhotos, damagedPhotos } = await m.importBackup(
        read.backup,
        read.files,
      );
      return { photos, links, missingPhotos, damagedPhotos };
    }, Array.from(zip));
  expect(await restore(fresh)).toEqual({
    photos: 2,
    links: 3,
    missingPhotos: 0,
    damagedPhotos: 0,
  });
  expect(await documents(fresh)).toEqual({ docs: originals, links: shared });
  expect(await restore(fresh)).toMatchObject({ photos: 0, links: 0 });

  // Unlinking one owner, then deleting the other: the originals stay.
  await page.evaluate(
    async ([t, payment]) => {
      const m = (window as any).m;
      await m.unlinkDocument(t.ticket, payment);
      await m.deleteExpense(t.expense);
    },
    [t, payment] as const,
  );
  expect(await documents(page)).toEqual({
    docs: originals,
    links: [`${t.ticket} need flight:${t.verona}`],
  });

  // Deleting the original is its own act, and takes its links with it.
  await page.evaluate((id) => (window as any).m.deleteDocument(id), t.ticket);
  expect(await documents(page)).toEqual({ docs: [originals[1]], links: [] });
  // A whole trip goes with everything in it.
  await page.evaluate(async (t) => {
    const m = (window as any).m;
    await m.linkDocument(t.shot, { kind: 'need', ref: 'flight:outbound' });
    await m.deleteTrip(t.trip);
  }, t);
  expect(await documents(page)).toEqual({ docs: [], links: [] });

  // …and a backup still brings all of it back, as it was.
  await restore(page);
  expect(await documents(page)).toEqual({ docs: originals, links: shared });
});

test('documents and their links survive the NAS, a move on one device and an unlink on another', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const t = await seedDocuments(phone);
  const need = { kind: 'need', ref: `flight:${t.verona}` };
  const payment = { kind: 'expense', ref: t.expense };
  await phone.evaluate(
    async ([t, need, payment]) => {
      const m = (window as any).m;
      await m.linkDocument(t.ticket, need);
      await m.linkDocument(t.ticket, payment);
    },
    [t, need, payment] as const,
  );
  expect((await sync(phone)).ok).toBe(true);
  const mac = await device(makeContext, nas);
  expect((await sync(mac)).ok).toBe(true);
  expect(await documents(mac)).toEqual(await documents(phone));

  // The Mac moves the ticket to another booking; the phone unlinks the payment
  // and gives the screenshot to it instead. Neither undoes the other.
  await mac.evaluate(
    async ([t, need]) =>
      (window as any).m.moveDocument(t.ticket, need, { kind: 'need', ref: 'flight:outbound' }),
    [t, need] as const,
  );
  await phone.evaluate(
    async ([t, payment]) => {
      const m = (window as any).m;
      await m.unlinkDocument(t.ticket, payment);
      await m.linkDocument(t.shot, payment);
    },
    [t, payment] as const,
  );
  await sync(mac);
  await sync(phone);
  await sync(mac);
  const links = [`${t.ticket} need flight:outbound`, `${t.shot} expense ${t.expense}`].sort();
  expect((await documents(phone)).links).toEqual(links);
  expect(await documents(mac)).toEqual(await documents(phone));

  // Deleted on the Mac while the phone gives it another use it can't know of:
  // the shared original is kept, with the link that kept it.
  await mac.evaluate((id) => (window as any).m.deleteDocument(id), t.shot);
  await phone.evaluate(
    async (t) => (window as any).m.linkDocument(t.shot, { kind: 'need', ref: 'transfer-uk:out' }),
    t,
  );
  await sync(mac);
  await sync(phone);
  await sync(mac);
  await sync(mac);
  expect((await documents(phone)).docs.map((d) => d.id)).toEqual([t.ticket, t.shot]);
  expect(await documents(mac)).toEqual(await documents(phone));

  // With no use anywhere else, the deletion reaches the other device.
  await phone.evaluate((id) => (window as any).m.deleteDocument(id), t.ticket);
  await sync(phone);
  await sync(mac);
  expect((await documents(mac)).docs.map((d) => d.id)).toEqual([t.shot]);
});

test('a link taken off or moved stays that way when an earlier backup or snapshot is restored', async ({
  page,
  makeContext,
}) => {
  await load(page);
  const t = await seedDocuments(page);
  const verona = { kind: 'need', ref: `flight:${t.verona}` };
  const payment = { kind: 'expense', ref: t.expense };
  const outbound = { kind: 'need', ref: 'flight:outbound' };
  await page.evaluate(
    async ([t, verona, payment]) => {
      const m = (window as any).m;
      await m.linkDocument(t.ticket, verona);
      await m.linkDocument(t.ticket, payment);
      await m.linkDocument(t.shot, verona);
    },
    [t, verona, payment] as const,
  );
  // The earlier copies: a full file, and a data snapshot as the NAS keeps them.
  const earlier = await page.evaluate(async () => {
    const m = (window as any).m;
    return {
      zip: Array.from(new Uint8Array(await (await m.buildZipBackup()).arrayBuffer())),
      data: await m.buildDataBackup(),
    };
  });
  // The ticket taken off its booking; the screenshot moved to the flight out.
  await page.evaluate(
    async ([t, verona, outbound]) => {
      const m = (window as any).m;
      await m.unlinkDocument(t.ticket, verona);
      await m.moveDocument(t.shot, verona, outbound);
    },
    [t, verona, outbound] as const,
  );
  const now = [`${t.shot} need flight:outbound`, `${t.ticket} expense ${t.expense}`].sort();
  expect((await documents(page)).links).toEqual(now);
  // Restored over it: the NAS snapshot, then the file with blanks filled.
  const added = await page.evaluate(async (e) => {
    const m = (window as any).m;
    const fromData = (await m.importBackup(e.data)).links;
    const read = await m.readBackupFile(new Blob([new Uint8Array(e.zip)]));
    const fromFile = (await m.importBackup(read.backup, read.files, { fillEmpty: true })).links;
    return [fromData, fromFile];
  }, earlier);
  expect(added).toEqual([0, 0]);
  expect((await documents(page)).links).toEqual(now);
  // Another device restoring the earlier file and syncing never undoes it either.
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await phone.evaluate(async (e) => {
    const m = (window as any).m;
    const read = await m.readBackupFile(new Blob([new Uint8Array(e.zip)]));
    await m.importBackup(read.backup, read.files);
  }, earlier);
  const mac = await device(makeContext, nas);
  await mac.evaluate(async (e) => {
    const m = (window as any).m;
    const read = await m.readBackupFile(new Blob([new Uint8Array(e.zip)]));
    await m.importBackup(read.backup, read.files);
  }, earlier);
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  await mac.evaluate(
    async ([t, verona, outbound]) => {
      const m = (window as any).m;
      await m.unlinkDocument(t.ticket, verona);
      await m.moveDocument(t.shot, verona, outbound);
    },
    [t, verona, outbound] as const,
  );
  await sync(mac);
  await sync(phone);
  await phone.evaluate((e) => (window as any).m.importBackup(e.data), earlier);
  await sync(phone);
  await sync(mac);
  for (const p of [phone, mac]) expect((await documents(p)).links).toEqual(now);
});

test('the previous release carries documents and links through its own edit, push and backup', async ({
  makeContext,
}, info) => {
  test.setTimeout(120_000);
  test.skip(info.project.name !== 'chromium', 'one engine is enough to run another release');
  const prior = await priorRelease();
  test.skip(!prior, 'the previous release is not in this checkout (shallow clone)');
  try {
    const nas = new FakeNas();
    const phone = await device(makeContext, nas);
    const t = await seedDocuments(phone);
    await phone.evaluate(async (t) => {
      const m = (window as any).m;
      await m.linkDocument(t.ticket, { kind: 'need', ref: `flight:${t.verona}` });
      await m.linkDocument(t.ticket, { kind: 'expense', ref: t.expense });
    }, t);
    const before = await documents(phone);
    expect((await sync(phone)).ok).toBe(true);

    // The previous release reads it, holds the same bytes and pushes its own edit.
    const old = await device(makeContext, nas, prior!.url);
    // It really is the other release: it has no notion of documents at all.
    expect(await old.evaluate(() => typeof (window as any).m.addDocuments)).toBe('undefined');
    expect((await sync(old)).message).toContain('2 photos downloaded');
    expect((await documents(old)).links).toEqual(before.links);
    expect((await documents(old)).docs.map((d) => [d.id, d.sha, d.name])).toEqual(
      before.docs.map((d) => [d.id, d.sha, d.name]),
    );
    await old.evaluate(
      (id) => (window as any).m.updateTrip(id, { planText: 'written on 0.1' }),
      t.trip,
    );
    const posts = nas.dataPosts;
    expect((await sync(old)).message).toContain('your changes sent');
    expect(nas.dataPosts).toBe(posts + 1);

    // This release reads that snapshot back, on the device and on a fresh one.
    expect((await sync(phone)).ok).toBe(true);
    expect(await documents(phone)).toEqual(before);
    const fresh = await device(makeContext, nas);
    expect((await sync(fresh)).ok).toBe(true);
    expect(await documents(fresh)).toEqual(before);
    expect(
      await fresh.evaluate(
        async (id) => (await (window as any).m.db.trips.get(id)).planText,
        t.trip,
      ),
    ).toBe('written on 0.1');

    // A backup file written by the previous release restores whole in this one.
    const zip = await old.evaluate(async () =>
      Array.from(new Uint8Array(await (await (window as any).m.buildZipBackup()).arrayBuffer())),
    );
    const restored = await freshDevice(makeContext);
    const r = await restored.evaluate(async (bytes) => {
      const m = (window as any).m;
      const read = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
      return m.importBackup(read.backup, read.files);
    }, zip);
    expect([r.photos, r.links]).toEqual([2, 2]);
    expect(await documents(restored)).toEqual(before);

    // The other way: this release's file holds what each document is for,
    // which the previous one would drop on restore and could never put back
    // in its own next backup. It refuses the file before writing anything.
    const ours = await phone.evaluate(async () =>
      Array.from(new Uint8Array(await (await (window as any).m.buildZipBackup()).arrayBuffer())),
    );
    const oldFresh = await device(makeContext, new FakeNas(), prior!.url);
    const refused = await oldFresh.evaluate(async (bytes) => {
      const m = (window as any).m;
      try {
        const read = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
        await m.importBackup(read.backup, read.files);
        return 'restored';
      } catch (err) {
        return String((err as Error).message);
      }
    }, ours);
    expect(refused).toContain('not a version 1 systema backup');
    expect(await documents(oldFresh)).toEqual({ docs: [], links: [] });
    // This release restores it whole.
    const ownRestore = await freshDevice(makeContext);
    await ownRestore.evaluate(async (bytes) => {
      const m = (window as any).m;
      const read = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
      await m.importBackup(read.backup, read.files);
    }, ours);
    expect(await documents(ownRestore)).toEqual(before);

    // It deletes the payment: the shared original is not its to delete.
    await old.evaluate((id) => (window as any).m.deleteExpense(id), t.expense);
    await sync(old);
    await sync(phone);
    expect((await documents(phone)).docs).toEqual(before.docs);
    // A legacy receipt it deletes with its expense, shared here with a booking,
    // comes back to both: the link was one it could not know about.
    const legacy = await old.evaluate(async (trip) => {
      const m = (window as any).m;
      const expense = await m.addExpense(trip, {
        cityId: null,
        destination: 'Verona',
        date: '2027-02-02',
        category: 'Food',
        subcategory: 'Café',
        description: 'Coffee',
        paymentMethod: 'Card Payment',
        amountGBP: 3,
        amountLocal: 0,
        currency: 'GBP',
        fxRate: null,
        notes: '',
      });
      const photo = await m.addPhoto(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 9])]), {
        tripId: trip,
        expenseId: expense,
        kind: 'receipt',
      });
      return { expense, photo };
    }, t.trip);
    await sync(old);
    await sync(phone);
    await phone.evaluate(
      (id) => (window as any).m.linkDocument(id, { kind: 'need', ref: 'flight:outbound' }),
      legacy.photo,
    );
    await sync(phone);
    await old.evaluate((id) => (window as any).m.deleteExpense(id), legacy.expense);
    await sync(old);
    await sync(phone);
    await sync(old);
    await sync(old);
    for (const p of [phone, old])
      expect((await documents(p)).docs.map((d) => d.id)).toContain(legacy.photo);

    // A document the NAS has no file for: the previous release can't fetch it
    // and would push a list without it. The receiver refuses that push before
    // writing anything; the edit stays on that device and goes up once the
    // file can be had (or the device is updated).
    const ticket = t.ticket;
    const file = nas.photos.get(ticket)!;
    nas.photos.delete(ticket);
    const late = await device(makeContext, nas, prior!.url);
    await sync(late);
    expect((await documents(late)).docs.map((d) => d.id)).not.toContain(ticket);
    await late.evaluate(
      (id) => (window as any).m.updateTrip(id, { planText: 'late edit on 0.1' }),
      t.trip,
    );
    const linksOnNas = () =>
      nas
        .latest()
        .settings.filter((r: { key: string }) => r.key.startsWith('doc-link:'))
        .map((r: { key: string }) => r.key)
        .sort();
    const linked = linksOnNas();
    const stopped = await sync(late);
    expect(stopped.ok).toBe(false);
    expect(stopped.message).toContain('leaves out 1 original');
    expect(nas.latest().photosMeta.map((p: { id: string }) => p.id)).toContain(ticket);
    expect(linksOnNas()).toEqual(linked);
    expect(
      await late.evaluate(
        async (id) => (await (window as any).m.db.trips.get(id)).planText,
        t.trip,
      ),
    ).toBe('late edit on 0.1');
    nas.photos.set(ticket, file);
    expect((await sync(late)).ok).toBe(true);
    expect(nas.latest().trips.find((x: { id: string }) => x.id === t.trip).planText).toBe(
      'late edit on 0.1',
    );
    expect(nas.latest().photosMeta.map((p: { id: string }) => p.id)).toContain(ticket);
    expect(linksOnNas()).toEqual(linked);
  } finally {
    prior!.close();
  }
});

test('the previous release cannot drop an original nobody holds yet, through a file or any receiver', async ({
  makeContext,
}, info) => {
  test.setTimeout(120_000);
  test.skip(info.project.name !== 'chromium', 'one engine is enough to run another release');
  const prior = await priorRelease();
  test.skip(!prior, 'the previous release is not in this checkout (shallow clone)');
  try {
    // A receiver from before version 4, which takes any list it is sent.
    const nas = new FakeNas();
    nas.version = 3;
    const phone = await device(makeContext, nas);
    await load(phone);
    const trip = await phone.evaluate(async () => {
      const m = (window as any).m;
      const trip = await m.createTrip('custom');
      // An unassigned PDF known only by its record: not on this device, not on the NAS.
      const away = {
        id: 'away-pdf-0001',
        tripId: trip,
        stopId: null,
        expenseId: null,
        kind: 'receipt',
        name: 'ticket.pdf',
        bytes: 4,
        sha256: 'ab'.repeat(32),
        createdAt: 5,
      };
      await m.db.kv.put({ key: 'local:outstandingPhotos', value: { [away.id]: away } });
      return trip;
    });
    expect((await sync(phone)).ok).toBe(true);
    const listed = () => nas.latest().photosMeta.map((p: { id: string }) => p.id);
    expect(listed()).toEqual(['away-pdf-0001']);
    expect(nas.latest().version).toBe(2);

    // The previous release reads none of it, so it pushes no shortened list.
    const old = await device(makeContext, nas, prior!.url);
    const posts = nas.dataPosts;
    const refused = await sync(old);
    expect(refused.ok).toBe(false);
    expect(refused.message).toContain('not a version 1 systema backup');
    expect(nas.dataPosts).toBe(posts);
    expect(listed()).toEqual(['away-pdf-0001']);

    // Nor does it restore this release's file of it.
    const zip = await phone.evaluate(async () =>
      Array.from(new Uint8Array(await (await (window as any).m.buildZipBackup()).arrayBuffer())),
    );
    const restored = await old.evaluate(async (bytes) => {
      const m = (window as any).m;
      try {
        const read = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
        await m.importBackup(read.backup, read.files);
        return 'restored';
      } catch (err) {
        return String((err as Error).message);
      }
    }, zip);
    expect(restored).toContain('not a version 1 systema backup');
    expect(await old.evaluate(async () => (window as any).m.db.trips.count())).toBe(0);
    // Given up on purpose, it is listed as deleted, and the copy is one the
    // previous release reads again.
    await phone.evaluate(async (trip) => {
      const m = (window as any).m;
      await m.nasBackup.giveUpPhoto('away-pdf-0001');
      await m.updateTrip(trip, { planText: 'given up' });
    }, trip);
    expect((await sync(phone)).ok).toBe(true);
    expect([nas.latest().version, listed()]).toEqual([1, []]);
    expect((await sync(old)).ok).toBe(true);
  } finally {
    prior!.close();
  }
});
