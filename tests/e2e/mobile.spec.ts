import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect, seedWalkthrough } from './fixtures';

// Navigation, layout stability, dialogs and copying — on Chromium and on
// WebKit with an iPhone profile (the iPhone's engine). Synthetic data only.
// What WebKit here can't show — the installed app's status bar, a real
// keyboard — is listed for checking on the phone in the README.

async function seed(page: Page, stops = 40): Promise<{ id: string; stopIds: string[] }> {
  await page.goto('/');
  return page.evaluate(async (n) => {
    const tripsPath = '/src/lib/trips.ts';
    const stopsPath = '/src/lib/stops.ts';
    const { createTrip, updateTrip, addCity } = await import(/* @vite-ignore */ tripsPath);
    const { addStop } = await import(/* @vite-ignore */ stopsPath);
    const id = await createTrip('custom');
    await updateTrip(id, { nameManual: 'Layout test' });
    await addCity(id, 'Bologna', 'EUR');
    const stopIds: string[] = [];
    for (let i = 1; i <= n; i += 1) stopIds.push(await addStop(id, `Stop ${i}`));
    return { id, stopIds };
  }, stops);
}

const pane = (page: Page) => page.locator('.screen-body');
const scrollTop = (page: Page) => pane(page).evaluate((el) => el.scrollTop);

test('Back from a stop returns to the same place in the list, then leaves the trip', async ({
  page,
}) => {
  const { id } = await seed(page);
  await page.goto('/#/');
  await page.getByRole('link', { name: /Layout test/ }).click();
  await page.getByRole('link', { name: 'Stops' }).click();
  await expect(page.getByRole('button', { name: 'Stop 40' })).toBeAttached();

  await page.getByRole('button', { name: 'Stop 30', exact: true }).scrollIntoViewIfNeeded();
  const before = await scrollTop(page);
  expect(before).toBeGreaterThan(200);
  await page.getByRole('button', { name: 'Stop 30', exact: true }).click();
  await expect(page.getByLabel('Stop name')).toHaveValue('Stop 30');

  // Back lives in the persistent header, not in the scrolling content.
  const backBtn = page.locator('header.topbar').getByRole('button', { name: 'Back to Stops' });
  await expect(backBtn).toBeVisible();
  await backBtn.click();
  await expect(page).toHaveURL(new RegExp(`#/trip/${id}/stops$`));
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(before - 4);
  expect(Math.abs((await scrollTop(page)) - before)).toBeLessThan(4);
  await expect(page.getByRole('button', { name: 'Stop 30', exact: true })).toBeFocused();

  // Tabs replace each other, so Back leaves the trip instead of walking tabs.
  await page.getByRole('link', { name: 'Expenses' }).click();
  await page.getByRole('link', { name: 'Plan' }).click();
  await page.locator('header.topbar').getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('link', { name: /New trip/ })).toBeVisible();
});

test('a deep link falls back to the natural parent, and List/Map is remembered', async ({
  page: seeder,
  context,
}) => {
  const { id, stopIds } = await seed(seeder, 3);
  // A cold start straight onto a stop: a new tab has no in-app history.
  const page = await context.newPage();
  await page.goto(`/#/trip/${id}/stops/${stopIds[1]}`);
  await expect(page.getByLabel('Stop name')).toHaveValue('Stop 2');
  await page.getByRole('button', { name: 'Back to Stops' }).click();
  await expect(page).toHaveURL(new RegExp(`#/trip/${id}/stops$`));
  await page.getByRole('tab', { name: 'Map' }).click();
  await page.getByRole('link', { name: 'Plan' }).click();
  await page.getByRole('link', { name: 'Stops' }).click();
  await expect(page.getByRole('tab', { name: 'Map' })).toHaveAttribute('aria-selected', 'true');
  await page.locator('header.topbar').getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/#\/$/);
});

test('the bars stay put: only the pane scrolls, never the document', async ({ page }) => {
  const { id } = await seed(page);
  await page.goto(`/#/trip/${id}/stops`);
  await expect(page.getByRole('button', { name: 'Stop 40' })).toBeAttached();
  const vp = page.viewportSize()!;
  const top = await page.locator('header.topbar').boundingBox();
  const tabs = await page.locator('nav.tabbar').boundingBox();
  expect(top!.y).toBeCloseTo(0, 0);
  expect(tabs!.y + tabs!.height).toBeCloseTo(vp.height, 0);

  await pane(page).evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.evaluate(() => window.scrollTo(0, 400)); // a stray document scroll
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => document.scrollingElement!.scrollTop)).toBe(0);
  expect(await page.locator('header.topbar').boundingBox()).toEqual(top);
  expect(await page.locator('nav.tabbar').boundingBox()).toEqual(tabs);
  expect(await scrollTop(page)).toBeGreaterThan(500);

  // Typing in a field and leaving it puts nothing out of place.
  await page.getByRole('button', { name: 'Stop 40' }).click();
  const name = page.getByLabel('Stop name');
  await name.fill('Stop 40 renamed');
  await name.blur();
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await page.locator('header.topbar').boundingBox()).toEqual(top);
});

test('no double-tap zoom on controls; pinch zoom is never disabled', async ({ page }) => {
  const { id } = await seed(page, 1);
  await page.goto(`/#/trip/${id}/expenses`);
  const meta = await page.locator('meta[name=viewport]').getAttribute('content');
  expect(meta).not.toMatch(/maximum-scale|user-scalable/);
  for (const sel of ['a.tab', 'button.btn', 'html']) {
    expect(
      await page
        .locator(sel)
        .first()
        .evaluate((el) => getComputedStyle(el).touchAction),
    ).toBe('manipulation');
  }
});

test('the expense sheet is a modal dialog in the top layer, above the bars', async ({ page }) => {
  const { id } = await seed(page, 1);
  await page.goto(`/#/trip/${id}/expenses`);
  await page.getByRole('button', { name: 'Add' }).click();
  const dialog = page.locator('dialog.modal[open]');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((d) => d.matches(':modal'))).toBe(true);
  const vp = page.viewportSize()!;
  const box = (await dialog.boundingBox())!;
  expect(box.y).toBeCloseTo(0, 0);
  expect(box.height).toBeCloseTo(vp.height, 0);
  // Where the tab bar sits, the dialog is what receives the tap.
  const hit = await page.evaluate(
    ([x, y]) => !!document.elementFromPoint(x, y)?.closest('dialog'),
    [vp.width / 2, vp.height - 10],
  );
  expect(hit).toBe(true);
  await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
});

/**
 * The sheet is fixed to the layout viewport, so when the on-screen keyboard
 * opens iOS pans the page rather than resizing it: the only way a field in the
 * bottom half can come into view is for the sheet's own scroll pane to make
 * room for the keyboard. Every long form in this app is one of these sheets,
 * and none of them did — so tapping a field low down put it behind the keyboard
 * with nowhere to scroll to.
 *
 * The keyboard cannot be summoned in a headless browser, but its height is one
 * custom property (`--kb`, set from visualViewport), so what the fix has to do
 * is testable: with a keyboard's worth of height taken away, the last field
 * must still be scrollable clear of it.
 */
test('a sheet makes room for the on-screen keyboard', async ({ page }) => {
  const { id } = await seed(page, 1);
  await page.goto(`/#/trip/${id}/expenses`);
  await page.getByRole('button', { name: 'Add' }).click();
  const body = page.locator('dialog.modal[open] .modal-body');
  await body.locator('details summary', { hasText: 'More details' }).click();
  const notes = page.locator('#notes');

  const scrollable = async () => body.evaluate((el) => el.scrollHeight);
  const before = await scrollable();

  // A 320px keyboard: the pane must have 320px more to scroll through, so the
  // field that was at the bottom can come up above it.
  await page.evaluate(() => document.documentElement.style.setProperty('--kb', '320px'));
  expect(await scrollable()).toBeGreaterThanOrEqual(before + 320);

  // And it really does clear the keyboard, with the whole pane scrolled down.
  const box = (await body.boundingBox())!;
  const kbTop = box.y + box.height - 320;
  await body.evaluate((el) => (el.scrollTop = el.scrollHeight));
  expect((await notes.boundingBox())!.y).toBeLessThan(kbTop);
});

test('copying happens inside the tap; a refused copy shows the text to copy by hand', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as any;
    w.copies = [];
    w.refuse = false;
    // A tap's permission lasts while it's handled: mark that window.
    document.addEventListener(
      'click',
      () => {
        w.inTap = true;
        setTimeout(() => (w.inTap = false), 0);
      },
      true,
    );
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) => {
          w.copies.push({ text, inTap: w.inTap === true });
          return w.refuse ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve();
        },
      },
    });
  });
  const { id } = await seed(page, 1);
  await page.goto(`/#/trip/${id}/prompt`);
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  await expect(page.getByText('Prompt copied')).toBeVisible();
  const [first] = await page.evaluate(() => (window as any).copies);
  expect(first.inTap).toBe(true);
  expect(first.text).toContain('Traveller profile');

  await page.evaluate(() => ((window as any).refuse = true));
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  const sheet = page.locator('dialog.modal[open]');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByLabel('Text to copy')).toHaveValue(/Traveller profile/);
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
});

test('resume clears a stale keyboard inset and resizing keeps the whole tab bar on screen', async ({
  page,
}) => {
  const { id } = await seed(page, 1);
  await page.goto(`/#/trip/${id}/stops`);
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, 'height', { configurable: true, value: 300 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--kb')))
    .not.toBe('0px');
  // Safari/PWA may restore its viewport on return without a resize event.
  await page.evaluate(() => {
    delete (window.visualViewport as any).height;
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--kb')))
    .toBe('0px');
  for (const size of [
    { width: 375, height: 667 },
    { width: 667, height: 375 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    const bar = (await page.locator('nav.tabbar').boundingBox())!;
    expect(bar.y + bar.height).toBeCloseTo(size.height, 0);
    for (const name of ['Plan', 'Stops', 'Expenses', 'Export']) {
      await expect(page.getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
    }
  }
  // Zoom is the user's viewport, not a keyboard to compensate for.
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, 'scale', { configurable: true, value: 2 });
    document.documentElement.style.setProperty('--kb', '0px');
    Object.defineProperty(window.visualViewport!, 'height', { configurable: true, value: 300 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--kb'))).toBe(
    '0px',
  );
});

// ---- The original and the changed screens, small, large, light and dark ----

/** Anything wider than its pane, any control off the side, any text under AA contrast. */
const faults = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const dialog = [...document.querySelectorAll<HTMLElement>('dialog[open]')].at(-1);
    const root: HTMLElement = dialog ?? document.querySelector('.app-shell')!;
    const visible = (el: Element) =>
      (el as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ??
      !!(el as HTMLElement).offsetParent;
    const name = (el: Element) =>
      `${el.tagName.toLowerCase()}.${el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : ''} “${(el.textContent ?? '').trim().slice(0, 40)}”`;

    if (document.documentElement.scrollWidth > innerWidth + 1) out.push('the document is too wide');
    for (const pane of root.querySelectorAll('.screen-body, .modal-body, .modal-head, .topbar'))
      if (pane.scrollWidth > pane.clientWidth + 1) {
        const edge = pane.getBoundingClientRect().right;
        const wide = [...pane.querySelectorAll('*')].find(
          (e) => visible(e) && e.getBoundingClientRect().right > edge + 1,
        );
        out.push(`${name(pane)} scrolls sideways at ${wide ? name(wide) : '?'}`);
      }
    for (const el of root.querySelectorAll('button, a, input, select, textarea, summary')) {
      if (!visible(el) || el.closest('.viewer-scroll, .stops-map, .leaflet-container')) continue;
      // A strip that scrolls by itself (the quick picks) is reached by scrolling it.
      let strip = el.parentElement;
      while (strip && strip !== root && !/auto|scroll/.test(getComputedStyle(strip).overflowX))
        strip = strip.parentElement;
      if (strip && strip !== root && !strip.matches('.screen-body, .modal-body')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2) continue; // visually hidden file inputs: their label is the control
      if (r.left < -1 || r.right > innerWidth + 1) out.push(`${name(el)} is off the side`);
    }

    type C = [number, number, number, number];
    const parse = (v: string): C => {
      const n = v.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
      const s = /^color\(srgb/.test(v) ? 255 : 1;
      return [n[0] * s, n[1] * s, n[2] * s, n[3] ?? 1];
    };
    const over = (top: C, under: C): C => {
      const a = top[3] + under[3] * (1 - top[3]);
      const ch = (i: number) =>
        a ? (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a : 0;
      return [ch(0), ch(1), ch(2), a];
    };
    const lum = (c: C) => {
      const f = (v: number) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const seen = new Set<string>();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement!;
      if (!n.textContent!.trim() || !visible(el)) continue;
      if (el.closest('option, svg, :disabled, [aria-disabled="true"], .btn--disabled, .trip-cover'))
        continue;
      const style = getComputedStyle(el);
      let back: C = [0, 0, 0, 0];
      let faded = 1;
      for (let a: Element | null = el; a; a = a.parentElement) {
        const s = getComputedStyle(a);
        back = over(back, parse(s.backgroundColor));
        faded *= Number(s.opacity);
      }
      back = over(back, parse(getComputedStyle(document.body).backgroundColor));
      const ink = parse(style.color);
      ink[3] *= faded;
      const [x, y] = [lum(over(ink, back)), lum(back)].sort((a, b) => b - a);
      const ratio = (x + 0.05) / (y + 0.05);
      const px = parseFloat(style.fontSize);
      const large = px >= 24 || (px >= 18.66 && Number(style.fontWeight) >= 700);
      const key = `${style.color} ${ratio.toFixed(2)}`;
      if (ratio < (large ? 3 : 4.5) - 0.01 && !seen.has(key)) {
        seen.add(key);
        out.push(`${name(el)} reads at ${ratio.toFixed(2)}:1`);
      }
    }
    return out;
  });

const LONG = 'A very long airline booking confirmation, as the airline named it when it was sent';

// 320 is a small iPhone (and 1280 zoomed to 400%); 640 is 1280 zoomed to 200%.
for (const [width, scheme] of [
  [320, 'light'],
  [390, 'dark'],
  [640, 'light'],
  [1280, 'dark'],
] as const)
  test(`every changed screen fits, reads and works by keyboard at ${width}px, ${scheme}`, async ({
    page,
  }) => {
    test.skip(
      test.info().project.name === 'mobile-chromium',
      'the sizes are set here; one Chromium and WebKit',
    );
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 780 });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.clock.setFixedTime(new Date('2027-03-11T12:00:00Z'));
    await page.goto('/');
    const fine = async (where: string) => {
      await page.waitForTimeout(80);
      expect([where, await faults(page)]).toEqual([where, []]);
      if (test.info().project.name === 'mobile-safari') {
        const path = test.info().outputPath(`${where.replace(/\W+/g, '-')}.png`);
        await page.screenshot({ path, scale: 'css' });
        await test.info().attach(where, { path, contentType: 'image/png' });
      }
    };
    await fine('home, empty');
    const t = await seedWalkthrough(page);
    // Long words everywhere a name can be long.
    await page.evaluate(
      async ([trip, long]) => {
        const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
        const { addExpense } = await import(/* @vite-ignore */ '/src/lib/expenses.ts');
        const legs = await db.cities.where('tripId').equals(trip).sortBy('order');
        await db.cities.update(legs[1].id, { name: 'Llanfairpwllgwyngyllgogerychwyrndrobwll' });
        await addExpense(trip, {
          cityId: null,
          shared: true,
          destination: 'Verona',
          date: '2027-02-01',
          category: 'Transportation',
          subcategory: 'Flight',
          description: long,
          paymentMethod: 'Online Payment',
          amountGBP: 41.5,
          amountLocal: 0,
          currency: 'GBP',
          fxRate: null,
          notes: '',
        });
      },
      [t.trip, LONG] as const,
    );
    await page.reload();
    await expect(page.locator('.trip-card').first()).toBeVisible();
    await fine('home');

    await page.goto('/#/new');
    await page
      .getByLabel('Or a flight you found (a link, optional)')
      .fill(
        'https://www.google.com/travel/flights?q=Flights%20from%20STN%20to%20FAO%20on%202027-03-12',
      );
    await fine('new trip');

    await page.goto('/#/opp/zz-testhaven');
    await expect(page.locator('.opt')).toHaveCount(2);
    for (const d of await page.locator('details.opt-work > summary').all()) await d.click();
    await fine('comparing options');

    const sheet = page.locator('dialog.modal[open]').last();
    await page.getByRole('button', { name: 'Add an option' }).click();
    await fine('typing an option');
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.modal[open]')).toHaveCount(0);

    await page.goto(`/#/trip/${t.trip}/plan`);
    const docs = page.getByRole('region', { name: 'Tickets and documents' });
    await docs.locator('input[type="file"]').setInputFiles([
      {
        name: `${LONG}.pdf`,
        mimeType: 'application/pdf',
        buffer: readFileSync('tests/fixtures/reliability/sample-ticket.pdf'),
      },
      {
        name: 'IMG_0042.PNG',
        mimeType: 'image/png',
        buffer: readFileSync('tests/fixtures/reliability/sample.png'),
      },
    ]);
    await docs.getByRole('button', { name: `Match ${LONG}.pdf` }).click();
    await docs.getByLabel('What it is for').selectOption({ label: `${LONG}, £41.50` });
    await expect(docs.getByRole('status')).toContainText('Matched to');
    await fine('plan, with documents');

    // By keyboard alone: the file picker, the original, and back.
    await docs.locator('input[type="file"]').focus();
    await expect(docs.locator('.doc-add')).toHaveCSS('outline-style', 'solid');
    const original = docs.getByRole('button', { name: `Open ${LONG}.pdf` });
    await original.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Document' })).toBeVisible();
    await fine('a document');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Document' })).toHaveCount(0);
    await expect(original).toBeFocused();
    await docs.getByRole('button', { name: 'Open IMG_0042.PNG' }).press('Enter');
    await fine('a screenshot');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /^Ticket Verona → .*: Book it$/ }).press('Enter');
    await expect(sheet.getByLabel('Booking reference')).toBeVisible();
    await fine('booking a ticket');
    await sheet.getByLabel('Booking reference').scrollIntoViewIfNeeded();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.modal[open]')).toHaveCount(0);

    await page.getByRole('button', { name: /^Adjust Home/ }).press('Enter');
    await fine('a departure');
    await page.keyboard.press('Escape');

    await page.getByRole('tab', { name: 'Journal' }).click();
    await expect(page.locator('.journal-open').first()).toBeVisible();
    await fine('the journal');

    await page.goto(`/#/trip/${t.trip}/expenses`);
    await expect(page.locator('.expense-row')).toHaveCount(1);
    await fine('expenses');
    await page.locator('.expense-row').press('Enter');
    await expect(sheet.getByLabel('Pays for')).toBeVisible();
    await fine('an expense');
    await page.keyboard.press('Escape');

    await page.goto(`/#/trip/${t.trip}/edit`);
    await expect(page.locator('.leg')).toHaveCount(2);
    await fine('editing the trip');
    await page.goto('/#/settings');
    await fine('settings');
    await page.goto('/#/insights');
    await fine('insights');
  });

test('the inactive tabs are legible, and the active one is not told by colour alone', async ({
  page,
}) => {
  await page.goto('/');
  const t = await seedWalkthrough(page);
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`/#/trip/${t.trip}/plan`);
    await expect(page.locator('.tabbar .tab')).toHaveCount(4);
    expect(await faults(page)).toEqual([]);
    await expect(page.locator('.tab--active')).toHaveAttribute('aria-current', 'page');
  }
});
