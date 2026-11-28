import { test, expect } from '@playwright/test';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The installed app must never reload under the user mid-entry when a new
// version deploys; it applies the update once they're back on Home.

const build = (version: string) =>
  execSync('npx vite build --outDir dist-pwa --emptyOutDir', {
    env: { ...process.env, APP_VERSION: version },
    stdio: 'ignore',
  });

test('an update waits while an expense is being entered, then applies on Home', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto('/systema/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by build A's service worker
  await page.evaluate(() => (location.hash = '/settings'));
  await expect(page.getByText('build-a', { exact: true })).toBeVisible();

  // Mid-entry: a new trip's expense capture open, an amount typed.
  await page.evaluate(() => (location.hash = '/new'));
  await page.getByRole('button', { name: /Day trip/ }).click();
  await expect(page.getByRole('heading', { name: 'Edit trip' })).toBeVisible();
  const trip = await page.evaluate(() => location.hash.split('/')[2]);
  await page.evaluate((id) => (location.hash = `/trip/${id}/expenses`), trip);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  for (const key of ['4', '2']) await page.getByRole('button', { name: key, exact: true }).click();
  await expect(page.getByText('£42', { exact: true })).toBeVisible();
  await page.evaluate(() => ((window as any).sameDocument = true));

  build('build-b');
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
  // Build B installs and takes control; the old version reloaded right here.
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state), { timeout: 30_000 })
    .toBe('activated');
  await page.waitForTimeout(5_000);
  expect(await page.evaluate(() => (window as any).sameDocument)).toBe(true);
  await expect(page.getByText('£42', { exact: true })).toBeVisible(); // draft intact

  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.evaluate(() => (location.hash = '/'));
  await expect
    .poll(() => page.evaluate(() => (window as any).sameDocument ?? 'reloaded'), {
      timeout: 15_000,
    })
    .toBe('reloaded');
  await page.evaluate(() => (location.hash = '/settings'));
  await expect(page.getByText('build-b', { exact: true })).toBeVisible();
});

// The tickets have to open at the gate: a cold start of the cached app with no
// connection at all, from the booking and from the payment, byte for byte.
test('saved tickets reopen from a booking and an expense after a cold start offline', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  const pdf = readFileSync('tests/fixtures/reliability/sample-ticket.pdf');
  const png = readFileSync('tests/fixtures/reliability/sample.png');
  const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
  await page.goto('/systema/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();

  // Online: a trip from a place alone, two documents, one booking paid for.
  await page.getByRole('link', { name: /new trip/i }).click();
  await page.getByLabel('Where to?').fill('Verona');
  await page.getByRole('button', { name: 'Save and add the rest later' }).click();
  const docs = page.getByRole('region', { name: 'Tickets and documents' });
  await docs.locator('input[type="file"]').setInputFiles([
    { name: 'ticket.pdf', mimeType: 'application/pdf', buffer: pdf },
    { name: 'IMG_0042.PNG', mimeType: 'image/png', buffer: png },
  ]);
  await expect(docs.getByRole('status')).toHaveText('2 saved with the trip.');
  await page.getByRole('button', { name: 'Ticket out: Book it' }).click();
  const sheet = page.locator('dialog.modal[open]');
  await sheet.getByLabel('What it cost, for everyone').fill('38');
  await sheet.getByLabel('Use one already saved').selectOption({ label: 'ticket.pdf' });
  await expect(sheet.getByRole('button', { name: 'Open ticket.pdf' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(/£38.00 is in Expenses/)).toBeVisible();
  await page.getByRole('link', { name: 'Expenses', exact: true }).click();
  await page.locator('.expense-row', { hasText: 'Outbound flight' }).click();
  for (const name of ['ticket.pdf', 'IMG_0042.PNG'])
    await sheet.getByLabel('Use one already saved').selectOption({ label: name });
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);

  // Gone, and the network with it: a new document from the cache alone.
  await page.close();
  await context.setOffline(true);
  const cold = await context.newPage();
  await cold.goto('/systema/');
  await expect(cold.getByText('Offline', { exact: true })).toBeVisible();
  await cold.locator('.trip-card', { hasText: 'Verona' }).click();
  await cold.locator('.before-done > summary').click();
  await cold.getByRole('button', { name: 'Open ticket.pdf for Ticket out' }).click();
  const bytes = (selector: string, attr: string) =>
    cold.locator(selector).evaluate(async (el, attr) => {
      const buf = await (await fetch(el.getAttribute(attr)!)).arrayBuffer();
      const d = await crypto.subtle.digest('SHA-256', buf);
      return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }, attr);
  const viewer = 'dialog[aria-label="Document"]';
  await expect(cold.getByRole('link', { name: 'Open the PDF' })).toBeVisible();
  expect(await bytes(`${viewer} a[target="_blank"]`, 'href')).toBe(sha(pdf));
  await cold.keyboard.press('Escape');
  await expect(cold.locator(viewer)).toHaveCount(0);

  await cold.getByRole('link', { name: 'Expenses', exact: true }).click();
  await cold.locator('.expense-row', { hasText: 'Outbound flight' }).click();
  await cold.getByRole('button', { name: 'Open ticket.pdf' }).click();
  expect(await bytes(`${viewer} a[target="_blank"]`, 'href')).toBe(sha(pdf));
  await cold.keyboard.press('Escape');
  await cold.getByRole('button', { name: 'Open IMG_0042.PNG' }).click();
  const photo = 'dialog[aria-label="Photograph"] img';
  await expect(cold.locator(photo)).toBeVisible();
  expect(await bytes(photo, 'src')).toBe(sha(png));
  expect(
    await cold.locator(photo).evaluate((i: HTMLImageElement) => i.naturalWidth),
  ).toBeGreaterThan(0);
});
