import { test as base, type BrowserContext, type Page } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Fresh browser contexts for each test ("devices"). WebKit only stores Blobs
 * in IndexedDB for persistent profiles — as the installed iPhone app has — so
 * WebKit contexts get a throwaway persistent profile; photo paths then run on
 * the iPhone's engine too. Service workers stay off (tested separately).
 */
type ContextExtras = { timezoneId?: string; locale?: string };

export const test = base.extend<{
  makeContext: (extra?: ContextExtras) => Promise<BrowserContext>;
}>({
  makeContext: async ({ browser, browserName, playwright }, use, info) => {
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL } =
      info.project.use;
    const options = {
      viewport,
      userAgent,
      deviceScaleFactor,
      isMobile,
      hasTouch,
      baseURL,
      serviceWorkers: 'block' as const,
    };
    const made: BrowserContext[] = [];
    await use(async (extra = {}) => {
      const ctx =
        browserName === 'webkit'
          ? await playwright.webkit.launchPersistentContext(
              mkdtempSync(join(tmpdir(), 'systema-e2e-')),
              { ...options, ...extra },
            )
          : await browser.newContext({ ...options, ...extra });
      made.push(ctx);
      return ctx;
    });
    for (const ctx of made) await ctx.close();
  },
  context: async ({ makeContext }, use) => use(await makeContext()),
  page: async ({ context }, use) => use(context.pages()[0] ?? (await context.newPage())),
});

export { expect } from '@playwright/test';

/**
 * The disposable trip the owner's walkthrough uses, and the browser journeys
 * beside it: London → Verona → Tirana → London on three separate tickets, an
 * early timed coach, a landing after midnight, two journal pictures and two
 * ways of getting somewhere whose fares and estimates disagree. Synthetic
 * throughout; every expected value is in docs/iphone-mac-acceptance.md.
 */
export async function seedWalkthrough(page: Page) {
  return page.evaluate(async () => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const { createTrip, addCity, updateTrip, recomputeTripDerived } =
      await load('/src/lib/trips.ts');
    const { addPhotos } = await load('/src/lib/photos.ts');
    const { addMoment } = await load('/src/lib/moments.ts');
    await db.open();
    const trip = await createTrip('custom');
    await updateTrip(trip, {
      nameManual: 'ZZ Verona and Tirana',
      outbound: {
        at: '2027-03-12T06:30',
        tz: 'Europe/London',
        mode: 'flight',
        hub: 'STN',
        number: 'ZZ 101',
        transport: 'Coach',
        transferAt: '03:02',
        transferArr: '04:20',
        approachMin: 34,
        contingencyMin: 15,
        prepareMin: 45,
      },
      homeward: {
        at: '2027-03-15T00:35',
        tz: 'Europe/London',
        hub: 'STN',
        transport: 'Coach',
        transferAt: '01:05',
        transferArr: '02:20',
      },
    });
    const verona = await addCity(trip, 'Verona', 'EUR', {
      tz: 'Europe/Rome',
      arrival: '2027-03-12T09:35',
      departure: '2027-03-13T19:40',
      exit: { mode: 'flight', hub: 'VRN', number: 'ZZ 202' },
    });
    const tirana = await addCity(trip, 'Tirana', 'ALL', {
      tz: 'Europe/Tirane',
      arrival: '2027-03-13T21:20',
      departure: '2027-03-14T22:55',
      exit: { mode: 'flight', hub: 'TIA', number: 'ZZ 303' },
    });
    await recomputeTripDerived(trip);

    const picture = (words: string, colour: string) =>
      new Promise<File>((resolve) => {
        const c = document.createElement('canvas');
        c.width = 900;
        c.height = 600;
        const g = c.getContext('2d')!;
        g.fillStyle = colour;
        g.fillRect(0, 0, 900, 600);
        g.fillStyle = '#ffffff';
        g.font = '700 96px sans-serif';
        g.textAlign = 'center';
        g.fillText(words, 450, 330);
        c.toBlob(
          (b) => resolve(new File([b!], `${words}.png`, { type: 'image/png' })),
          'image/png',
        );
      });
    const moment = (title: string, at: number) =>
      addMoment({ tripId: trip, cityId: verona, title, note: '', at });
    const first = await moment('Courtyard music', Date.parse('2027-03-12T12:00:00Z'));
    const second = await moment('Market hall', Date.parse('2027-03-12T15:00:00Z'));
    const add = async (momentId: string, words: string, colour: string) =>
      (
        await addPhotos([await picture(words, colour)], {
          tripId: trip,
          momentId,
          kind: 'stop',
        })
      )[0] as string;
    const inline = await add(first, 'INLINE', '#1f6f6b');
    const leftover = await add(second, 'LEFTOVER', '#7a3b1d');
    const ref = `P-${inline.replace(/-/g, '').slice(0, 6)}`;
    const para = 'A paragraph of the journal, long enough that the page scrolls. '.repeat(12);
    await updateTrip(trip, {
      journalText: `# Two cities\n\n${para}\n\n${para}\n\n[photo: ${ref}]\n\n${para}\n\n${para}`,
    });

    await db.opportunities.put({
      id: 'zz-testhaven',
      city: 'Testhaven',
      country: 'Portugal',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      options: [
        {
          id: 'zz-lowfare',
          source: 'manual',
          outDate: '2027-04-09',
          backDate: '2027-04-10',
          outRoute: ['STN', 'FAO'],
          backRoute: ['FAO', 'STN'],
          outDep: '09:00',
          outArr: '11:50',
          backDep: '19:30',
          backArr: '22:20',
          outFarePP: 15.5,
          backFarePP: 18.5,
          paidNights: 1,
          overnight: 'Hotel ×1',
        },
        {
          id: 'zz-lowtotal',
          outDate: '2027-04-17',
          backDate: '2027-04-17',
          outRoute: ['STN', 'FAO'],
          backRoute: ['FAO', 'STN'],
          outDep: '07:00',
          outArr: '09:50',
          backDep: '20:30',
          backArr: '23:20',
          outFarePP: 22,
          backFarePP: 30,
          finderFarePP: 52,
          finderPP: 78,
          usableH: 10.1,
          groundH: 10.67,
          cities: 'FAO 10h',
          paidNights: 0,
          overnight: 'Same day',
          checked: '2026-11-20 09:00',
        },
      ],
    });
    return { trip, verona, tirana, inline, leftover };
  });
}
