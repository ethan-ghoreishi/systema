import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures';

// City-by-city research and visit anchors. Synthetic plans only.

const bologna = `# Bologna

## Route

### Archiginnasio
- The old university's seat.
Anchor: Start in the Anatomical Theatre.
Minimum visit: 15 minutes: the theatre, then the stair.
Look for: coats of arms; the skinless statues; the canopy.
Stretch: the Stabat Mater hall.
Exit rule: skip the corridors.
- [ ] Count the coats of arms on one bay
Location: 44.4935, 11.3431

### Piazza Maggiore
- The civic stage.
Location: 44.4938, 11.3426
`;
const barcelona = `## Route

### Sagrada Família
- A cathedral still being built.
Location: 41.4036, 2.1744
`;

test('research one city at a time, paste each answer, and see its anchors', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).copies = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (t: string) => ((window as any).copies.push(t), Promise.resolve()),
      },
    });
  });
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const path = '/src/lib/trips.ts';
    const { createTrip, applyStopoverScenario } = await import(/* @vite-ignore */ path);
    const id = await createTrip('two-city');
    await applyStopoverScenario(
      id,
      1,
      { name: 'Bologna', currency: 'EUR' },
      { name: 'Barcelona', currency: 'EUR' },
    );
    return id;
  });
  await page.goto(`/#/trip/${id}/prompt`);
  await expect(page.getByText('not researched yet')).toHaveCount(2);

  await page.getByRole('button', { name: 'Research Bologna' }).click();
  await expect(page.getByRole('status')).toContainText('Bologna prompt copied');
  const [prompt] = await page.evaluate(() => (window as any).copies);
  expect(prompt).toContain('City: **Bologna**');
  expect(prompt).not.toContain('City: **Barcelona**');

  await page.getByRole('button', { name: 'Paste Bologna plan' }).click();
  await page.getByLabel('Plan text').fill(bologna);
  await page.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await page.getByRole('button', { name: 'Apply plan' }).click();
  await expect(page.getByRole('status')).toContainText('Plan and Stops updated.');
  await expect(page.getByText('plan in · 2 stops')).toBeVisible();

  await page.getByRole('button', { name: 'Paste Barcelona plan' }).click();
  await page.getByLabel('Plan text').fill(barcelona);
  await page.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await page.getByRole('button', { name: 'Apply plan' }).click();
  await expect(page.getByRole('status')).toContainText('Plan and Stops updated.');

  const plan = await page.evaluate(async (id) => {
    const path = '/src/lib/db.ts';
    const { db } = await import(/* @vite-ignore */ path);
    return (await db.trips.get(id)).planText as string;
  }, id);
  expect(plan.indexOf('# Bologna')).toBeLessThan(plan.indexOf('# Barcelona'));

  await page.goto(`/#/trip/${id}/stops`);
  await page.getByRole('button', { name: /Archiginnasio/ }).click();
  const anchor = page.getByRole('region', { name: 'Visit anchor' });
  await expect(anchor).toContainText('Begin: Start in the Anatomical Theatre.');
  await expect(anchor).toContainText('Minimum visit: 15 minutes');
  await expect(anchor.getByRole('listitem')).toHaveCount(3);
  await expect(anchor).toContainText('Can skip: skip the corridors.');
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue(
    "- The old university's seat.",
  );
});

// Family: every prompt the screen makes — the preview, the whole-trip copy and
// download, and each city's copy — and the form itself describe the party from
// the trip's size now, while the companions line is the app's own wording. A
// sync that changes the party reaches an open screen; typed answers stay.
test('every prompt on an open screen describes the party from the trip size now', async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as any).copies = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (t: string) => ((window as any).copies.push(t), Promise.resolve()),
      },
    });
  });
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, applyStopoverScenario, updateTrip } = await import(
      /* @vite-ignore */ '/src/lib/trips.ts'
    );
    const id = await createTrip('two-city');
    await applyStopoverScenario(
      id,
      1,
      { name: 'Bologna', currency: 'EUR' },
      { name: 'Barcelona', currency: 'EUR' },
    );
    await updateTrip(id, { partySize: 2 });
    return id;
  });
  const party = (size: number) =>
    page.evaluate(
      async ([id, size]) => {
        const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
        await db.trips.update(id, { partySize: size });
      },
      [id, size] as const,
    );
  const copies = () => page.evaluate(() => (window as any).copies as string[]);

  await page.goto(`/#/trip/${id}/prompt`);
  const companions = page.getByLabel('Companions');
  await expect(companions).toHaveValue('travelling as a party of 2');
  await page.getByLabel('Base / hotel (optional)').fill('Hotel Touring');
  await page.getByText('Or the whole trip in one prompt').click();
  await page.getByRole('button', { name: 'Copy whole-trip prompt' }).click();
  await expect.poll(async () => (await copies()).length).toBe(1);
  expect((await copies())[0]).toContain('Companion context: travelling as a party of 2');

  // Another device makes it three, with the screen open and the answers saved.
  await party(3);
  const preview = page.locator('.pack-preview');
  await expect(preview).toContainText('Companion context: party of 3');
  await expect(companions).toHaveValue('party of 3');
  await expect(page.getByLabel('Base / hotel (optional)')).toHaveValue('Hotel Touring');
  await page.getByRole('button', { name: 'Research Bologna' }).click();
  await page.getByRole('button', { name: 'Copy whole-trip prompt' }).click();
  await expect.poll(async () => (await copies()).length).toBe(3);
  for (const copy of (await copies()).slice(1)) {
    expect(copy).toContain('Companion context: party of 3');
    expect(copy).toContain('Hotel Touring');
  }
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download (.md)' }).click();
  const file = await (await download).path();
  expect(readFileSync(file, 'utf8')).toContain('Companion context: party of 3');

  // A line you typed is yours: the party changing again leaves it.
  await companions.fill('');
  await companions.pressSequentially('party of 2, with a child');
  await expect(companions).toHaveValue('party of 2, with a child');
  await party(4);
  await expect(preview).toContainText('Companion context: party of 2, with a child');

  await companions.fill('party of 3');
  await expect(preview).toContainText('Companion context: party of 3');
  await page.getByRole('button', { name: 'Research Bologna' }).click();
  await expect.poll(async () => (await copies()).at(-1)).toContain('Companion context: party of 3');
  await expect
    .poll(() =>
      page.evaluate(async (id) => {
        const { db } = await import('/src/lib/db.ts');
        return (await db.trips.get(id))?.promptPrefs?.companions;
      }, id),
    )
    .toBe('party of 3');
  await expect(preview).toContainText('Companion context: party of 3');
  await page.getByRole('button', { name: 'Copy whole-trip prompt' }).click();
  await expect.poll(async () => (await copies()).at(-1)).toContain('Companion context: party of 3');
  const typedDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download (.md)' }).click();
  expect(readFileSync(await (await typedDownload).path(), 'utf8')).toContain(
    'Companion context: party of 3',
  );

  // Start a clean form, then edit only the hotel while another device updates
  // the saved companions. Both copy routes and the download read the saved
  // value, and copying merges only the field edited here.
  await page.reload();
  await page.getByText('Or the whole trip in one prompt').click();
  await page.getByLabel('Base / hotel (optional)').fill('Local hotel draft');
  const setWho = (who: string) =>
    page.evaluate(
      async ([id, who]) => {
        const { db } = await import('/src/lib/db.ts');
        const current = (await db.trips.get(id))!;
        await db.trips.update(id, { promptPrefs: { ...current.promptPrefs!, companions: who } });
      },
      [id, who] as const,
    );
  const saved = () =>
    page.evaluate(async (id) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.trips.get(id))!.promptPrefs;
    }, id);
  await setWho('with my sister, both slow walkers');
  await expect(preview).toContainText('Companion context: with my sister, both slow walkers');
  await expect(companions).toHaveValue('with my sister, both slow walkers');
  await page.getByRole('button', { name: 'Research Bologna' }).click();
  await expect
    .poll(saved)
    .toMatchObject({ hotel: 'Local hotel draft', companions: 'with my sister, both slow walkers' });
  expect((await copies()).at(-1)).toContain('Companion context: with my sister, both slow walkers');
  await setWho('travelling with friends');
  await expect(preview).toContainText('Companion context: travelling with friends');
  await page.getByRole('button', { name: 'Copy whole-trip prompt' }).click();
  await expect
    .poll(async () => (await copies()).at(-1))
    .toContain('Companion context: travelling with friends');
  expect(await saved()).toMatchObject({
    hotel: 'Local hotel draft',
    companions: 'travelling with friends',
  });
  const freshDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download (.md)' }).click();
  expect(readFileSync(await (await freshDownload).path(), 'utf8')).toContain(
    'Companion context: travelling with friends',
  );
});
