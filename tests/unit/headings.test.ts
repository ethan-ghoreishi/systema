import { describe, it, expect } from 'vitest';
import {
  extractHeadings,
  extractSections,
  slugify,
  splitPlanByCity,
  composeCityBlock,
  cityBlock,
  cityOfHeading,
  plansByCity,
} from '../../src/lib/headings';
import { cityIds, extractStopsFromPlan, guideBackfill, newStopCandidates } from '../../src/lib/stops';
import { revisedStop, samePlanPlaces, scopedCandidates, scopePool } from '../../src/lib/plan-revision';
import type { City, Stop } from '../../src/lib/db';

const replaceCityBlock = (...args: Parameters<typeof composeCityBlock>) => composeCityBlock(...args).text;

describe('splitPlanByCity', () => {
  it('splits a two-city plan on level-1 headings', () => {
    const md = '# Barcelona\n## Route\n### Sagrada\n# Bologna\n## Route\n### Towers';
    const segs = splitPlanByCity(md);
    expect(segs.map((s) => s.city)).toEqual(['Barcelona', 'Bologna']);
    expect(segs[0].text).toContain('Sagrada');
    expect(segs[1].text).toContain('Towers');
    expect(segs[0].text).not.toContain('Bologna');
  });

  it('returns [] when there are no level-1 headings', () => {
    expect(splitPlanByCity('## Route\n### Stop')).toEqual([]);
  });

  it('ignores # inside fenced code', () => {
    const md = '# Rome\n```\n# not a city\n```\ntext';
    expect(splitPlanByCity(md).map((s) => s.city)).toEqual(['Rome']);
  });
});

describe('slugify', () => {
  it('slugs and de-duplicates', () => {
    const used = new Set<string>();
    expect(slugify('Operating System', used)).toBe('operating-system');
    expect(slugify('Operating System', used)).toBe('operating-system-1');
  });

  it('strips punctuation and falls back for empties', () => {
    const used = new Set<string>();
    expect(slugify('Food & Cost — Estimate!', used)).toBe('food-cost-estimate');
    expect(slugify('!!!', used)).toBe('section');
  });
});

describe('extractHeadings', () => {
  it('extracts ATX headings with depth and slug', () => {
    const md = '# Title\n\nintro\n\n## Operating System\n\ntext\n\n### Route\n';
    expect(extractHeadings(md).map((h) => [h.depth, h.text, h.slug])).toEqual([
      [1, 'Title', 'title'],
      [2, 'Operating System', 'operating-system'],
      [3, 'Route', 'route'],
    ]);
  });

  it('ignores headings inside fenced code blocks', () => {
    const md = '# Real\n\n```\n# Not a heading\n```\n\n## Also real';
    expect(extractHeadings(md).map((h) => h.text)).toEqual(['Real', 'Also real']);
  });

  it('strips trailing hashes', () => {
    expect(extractHeadings('## Heading ##')[0].text).toBe('Heading');
  });
});

describe('extractSections', () => {
  it('attaches the body text between headings', () => {
    const md = '## A\nline one\nline two\n### B\ninner\n## C';
    const sections = extractSections(md);
    expect(sections.map((s) => [s.depth, s.text, s.body])).toEqual([
      [2, 'A', 'line one\nline two'],
      [3, 'B', 'inner'],
      [2, 'C', ''],
    ]);
  });

  it('keeps fenced code in bodies without treating it as headings', () => {
    const md = '## A\n```\n# not a heading\n```\ntail';
    const sections = extractSections(md);
    expect(sections).toHaveLength(1);
    expect(sections[0].body).toContain('# not a heading');
    expect(sections[0].body).toContain('tail');
  });
});

describe('replaceCityBlock — paste one city at a time', () => {
  const order = ['Bologna', 'Barcelona'];
  it('adds a heading to a pasted plan and keeps itinerary order', () => {
    let plan = replaceCityBlock('', 'Barcelona', '## Route\n\n### Sagrada Família', order);
    expect(plan).toBe('# Barcelona\n\n## Route\n\n### Sagrada Família\n');
    plan = replaceCityBlock(plan, 'Bologna', '# Bologna\n\n## Route\n\n### Archiginnasio', order);
    expect(splitPlanByCity(plan).map((s) => s.city)).toEqual(['Bologna', 'Barcelona']);
  });

  it("replaces only that city's block, keeping an overview above", () => {
    const plan = 'Trip overview\n\n# Bologna\n\nold\n\n# Barcelona\n\nkeep\n';
    const next = replaceCityBlock(plan, 'Bologna', '# Bologna: the red city\n\nnew', order);
    expect(next).toBe('Trip overview\n\n# Bologna: the red city\n\nnew\n\n# Barcelona\n\nkeep\n');
    expect(cityBlock(next, 'Barcelona', order)).toBe('# Barcelona\n\nkeep');
  });


  it('keeps pasted prose and refuses conflicting or multiple headings', () => {
    const plan = '# Bologna\n\nold\n\n# Barcelona\n\nkeep\n';
    expect(replaceCityBlock(plan, 'Barcelona', 'Sure!\n# Barcelona\n\nnew', order)).toBe(
      '# Bologna\n\nold\n\n# Barcelona\nSure!\n\nnew\n',
    );
    for (const wrong of ['# A day of porticoes', '# Barcelona', '# BOLOGNA / barcelona', '# Bologna\n# Bologna again']) {
      expect(() => replaceCityBlock(plan, 'Bologna', wrong, order)).toThrow(/Use one heading/);
    }
    // An answer left inside an open fence would swallow Barcelona's block.
    expect(() => replaceCityBlock(plan, 'Bologna', '# Bologna\n~~~\n# Other', order)).toThrow(
      /Review the whole trip/,
    );
  });

  // Family: every reader of a city's plan reads all its blocks — the Plan tab's
  // city filter (plansByCity) and the city's prompt and plan check (cityBlock).
  it("reads a returning city's plan from every block, once per city", () => {
    const vsv = ['Vienna', 'Salzburg', 'Vienna'];
    const plan =
      'Overview\n# Vienna\n### Belvedere\n# Salzburg\n### Fortress\n# Vienna\n### Prater\n# Getting home\nTrain';
    expect(cityBlock(plan, 'Vienna', vsv)).toBe('# Vienna\n### Belvedere\n\n# Vienna\n### Prater');
    expect(cityBlock(plan, 'Salzburg', vsv)).toBe('# Salzburg\n### Fortress');
    expect(cityBlock(plan, 'Graz', vsv)).toBeUndefined();
    expect(plansByCity(plan, vsv)).toEqual([
      { city: 'Vienna', text: 'Overview\n# Vienna\n### Belvedere\n\n# Vienna\n### Prater' },
      { city: 'Salzburg', text: '# Salzburg\n### Fortress' },
      { city: 'Getting home', text: '# Getting home\nTrain' },
    ]);
  });
});

// Family "Repeated-city plans remain readable and complete in every consumer".
// Reading is the baseline's, unchanged: a `# heading` belongs to the longest
// trip city it contains (cityOfHeading). The Plan filter, cityBlock (prompts and
// plan needs), Stop extraction and a revision's scope all use that one rule, so
// they can never disagree; only a city's several blocks are now read together.
describe('one reading of city headings for every consumer', () => {
  const stopFor = (name: string, city: string) =>
    ({ id: name, tripId: 't', cityId: null, name, notes: '', checklist: [], visited: true, order: 0, createdAt: 1, planSource: { name, notes: '', checklist: [], city } }) as Stop;
  const legs = (names: string[]) =>
    names.map((name, order) => ({ id: `${name}-${order}`, tripId: 't', name, currency: 'EUR', order }));
  const cases: { plan: string; names: string[]; city: string; places: string[]; label: string }[] = [
    { plan: '# Vienna2027\n## Route\n### Belvedere\n# Salzburg\n## Route\n### Fortress\n# VIENNAWEEKEND\n## Prater\nWheel', names: ['Vienna', 'Salzburg', 'Vienna'], city: 'Vienna', places: ['Belvedere', 'Prater'], label: 'VIENNAWEEKEND' },
    { plan: '# Verona\n### Arena\n# TIRANAWEEKEND\n### Pyramid', names: ['Verona', 'Tirana'], city: 'Tirana', places: ['Pyramid'], label: 'TIRANAWEEKEND' },
    { plan: '# Day 1 in Tirana\n### Pyramid\n# Verona\n### Arena', names: ['Verona', 'Tirana'], city: 'Tirana', places: ['Pyramid'], label: 'Day 1 in Tirana' },
    { plan: '# Venice — tours\n### Arsenal\n# Nice\n### Port\n# Venice day two\n### Rialto', names: ['Venice', 'Nice', 'Tours'], city: 'Venice', places: ['Arsenal', 'Rialto'], label: 'Venice — tours' },
    { plan: '# Yorktown\n### Museum', names: ['York', 'New York'], city: 'York', places: ['Museum'], label: 'Yorktown' },
  ];
  it.each(cases)('$label is $city in the filter, prompts, plan needs, extraction and scope', ({ plan, names, city, places, label }) => {
    expect(cityOfHeading(label, names)).toBe(city);
    const block = cityBlock(plan, city, names)!;
    for (const place of places) expect(block).toContain(place);
    const chip = plansByCity(plan, names).find((s) => s.city === city)!;
    for (const place of places) expect(chip.text).toContain(place);
    const extracted = extractStopsFromPlan(plan, names).filter((c) => places.includes(c.name));
    expect(extracted.map((c) => c.city)).toEqual(places.map(() => city));
    // An unassigned Stop read from that heading before the trip had legs is still the city's.
    expect(scopePool([stopFor(places[0], label)], legs(names), city)).toHaveLength(1);
  });
  it('a lower heading naming a city is read inside its level-1 block', () => {
    const plan = '# Verona\n## Route\n### Tirana – Café\nCoffee\n### Arena\nRoman';
    const names = ['Verona', 'Tirana'];
    expect(cityBlock(plan, 'Tirana', names)).toBeUndefined();
    expect(extractStopsFromPlan(plan, names).map((c) => [c.name, c.city])).toEqual([
      ['Tirana – Café', 'Verona'],
      ['Arena', 'Verona'],
    ]);
  });
});

// Family "Scoped plan text agrees with the reviewed scope and saved base".
// A one-city write may change only that city's one block, or add one. Reading
// stays generous; this write refuses whenever it cannot show that, and the
// draft stays with the traveller. Each row is a counterexample from a sealed
// review of this lane (or its everyday sibling) with its required outcome.
// Review 8: a returning city's places under day headings, with no Route
// section, reached the Plan filter, city prompt and plan needs but not Stops.
it("reads a returning city's day-nested places in every consumer", () => {
  const names = ['Vienna', 'Salzburg', 'Vienna'];
  const plan = '# Vienna2027\n## Route\n### Belvedere\n# Salzburg\n### Fortress\n# VIENNAWEEKEND\n### Day 1\n#### Prater\nWheel';
  expect(cityBlock(plan, 'Vienna', names)).toContain('#### Prater');
  expect(JSON.stringify(plansByCity(plan, names).find((s) => s.city === 'Vienna'))).toContain('Prater');
  const read = (text: string) => extractStopsFromPlan(text, names).map((c) => [c.name, c.city]);
  expect(read(plan)).toEqual([['Belvedere', 'Vienna'], ['Fortress', 'Salzburg'], ['Prater', 'Vienna']]);
  // Renaming it is a route change, not formatting.
  expect(read(plan.replace('Prater', 'Prater Park'))).not.toEqual(read(plan));
  // Places beside day headings, or under a Route, read as before.
  expect(read('# Vienna\n### Day 1\n### Prater\n### Belvedere')).toEqual([['Prater', 'Vienna'], ['Belvedere', 'Vienna']]);
  expect(read('# Vienna\n## Route\n### Day 1\n#### Prater')).toEqual([['Prater', 'Vienna']]);
  for (const [layout, additional] of [
    ['### Coffee House\n### Day 1\n#### Prater', []],
    ['## Route\n### Coffee House\n### Day 1\n#### Prater', []],
    ['## Day 1\n### Coffee House\n### Day 2\n#### Prater', []],
    ['## Route\n### Coffee House\n### Day 1\n#### Prater\n### Day 2\n#### Other place', [['Other place', 'Vienna']]],
  ] as const) {
    const returned = plan.slice(0, plan.indexOf('### Day 1')) +
      layout.replace('#### Prater', '#### Prater\nAnchor: Wheel');
    expect(read(returned)).toEqual([
      ['Belvedere', 'Vienna'], ['Fortress', 'Salzburg'], ['Coffee House', 'Vienna'], ['Prater', 'Vienna'], ...additional,
    ]);
    expect(read(returned.replace('Prater', 'Augarten'))[3]).toEqual(['Augarten', 'Vienna']);
    const prater = { id: 'prater', name: 'Prater', cityId: null } as Stop;
    expect(newStopCandidates(returned, [prater], names).map((candidate) => candidate.name))
      .toEqual(['Belvedere', 'Fortress', 'Coffee House', ...additional.map(([place]) => place)]);
    expect(guideBackfill(returned, [prater], names))
      .toEqual([{ id: 'prater', patch: { guide: { anchor: 'Wheel' } } }]);
  }
  const route = '## Route\n### Coffee House';
  const otherSection = '## Cultural insight moments\n### Day 9\n#### Imagined place';
  const prefix = plan.slice(0, plan.indexOf('### Day 1'));
  for (const day of ['## Day 2\n### Prater', '## Day 2\n### Day 3\n#### Prater']) {
    for (const parts of [[route, day], [day, route]]) {
      const returned = prefix + parts.map((part) =>
        part === day ? `${part}\nAnchor: Wheel` : part,
      ).join('\n') + `\n${otherSection}`;
      const expected = parts.map((part) => part === day ? 'Prater' : 'Coffee House');
      expect(read(returned)).toEqual([
        ['Belvedere', 'Vienna'], ['Fortress', 'Salzburg'], ...expected.map((place) => [place, 'Vienna']),
      ]);
      expect(read(returned.replace('Prater', 'Augarten')).slice(2)).toEqual(
        expected.map((place) => [place === 'Prater' ? 'Augarten' : place, 'Vienna']),
      );
      expect(newStopCandidates(returned, [], names).map((candidate) => candidate.name).slice(2))
        .toEqual(expected);
      expect(guideBackfill(returned, [{ id: 'prater', name: 'Prater', cityId: null } as Stop], names))
        .toEqual([{ id: 'prater', patch: { guide: { anchor: 'Wheel' } } }]);
    }
  }

  // Review 11: a place directly inside a day, at whatever level, reads whole,
  // nested details included, exactly as it does under a Route.
  const visit = (depth: number) => `${'#'.repeat(depth)} Visit details\nAnchor: Big wheel\n` +
    'Book ahead: Wheel tickets\nLocation: 48.2166, 16.3958\n- [ ] Ride at dusk';
  const place = (depth: number) => `${'#'.repeat(depth)} Prater\n${visit(depth + 1)}`;
  const whole = {
    name: 'Prater', checklist: [{ text: 'Ride at dusk', done: false }], lat: 48.2166, lng: 16.3958,
    guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets', city: 'Vienna',
  };
  const praterOf = (text: string) => extractStopsFromPlan(text, names).find((c) => c.name === 'Prater');
  const cities = names.map((name) => ({ name }) as City);
  const known = { id: 'prater', name: 'Prater', cityId: null } as Stop;
  for (const layout of [
    `${route}\n${place(3)}`, // the control: under Route
    `${route}\n## Day 2\n${place(3)}`,
    `## Day 2\n${place(3)}\n${route}`,
    `${route}\n## Day 2\n${place(4)}`,
    `## Day 2\n${place(4)}\n${route}`,
    `## Day 1\n### Coffee House\n## Day 2\n${place(3)}`,
    `## Day 1\n### Coffee House\n## Day 2\n${place(4)}`,
    `${route}\n### Day 2\n${place(4)}`,
    `${route}\n### Day 2\n${place(5)}`,
    `## Route\n${place(4)}\n### Coffee House`, // directly inside Route, a level skipped
  ]) {
    const returned = prefix + layout;
    expect(praterOf(returned)).toMatchObject(whole);
    expect(praterOf(returned)?.notes).toMatch(/^#+ Visit details$/);
    expect(read(returned).slice(2).map(([name]) => name).sort()).toEqual(['Coffee House', 'Prater']);
    for (const [from, to] of [['Wheel tickets', 'Tower tickets'], [' Prater', ' Prater Park'], ['dusk', 'dawn'], ['16.3958', '16.3959']])
      expect(samePlanPlaces(returned, returned.replace(from, to), cities)).toBe(false);
    expect(newStopCandidates(returned, [known], names).map((c) => c.name)).toEqual(['Belvedere', 'Fortress', 'Coffee House']);
    expect(guideBackfill(returned, [known], names)).toEqual([{
      id: 'prater', patch: { lat: 48.2166, lng: 16.3958, guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets' },
    }]);
  }
  // With no heading inside a Route, plain headings read as before: each its own text.
  expect(praterOf(`${prefix}### Coffee House\n${place(3)}`)).toEqual({
    name: 'Prater', notes: '', checklist: [], city: 'Vienna',
  });

  // Review 12: a Route that holds only an overview, a list or empty days has
  // no place in it, so the block reads flat as on main and 2ddc52c (a Route
  // heading the old reading counted stays a place: a Stop may carry its name).
  // A Route-level heading beside a day is a place only once a day, or the
  // days' child level, holds one (review 9's Coffee House rows above).
  const glance = '## The route at a glance\nBelvedere, Naschmarkt, Prater.\n## Places\n### Belvedere\nUpper palace\n' +
    '### Naschmarkt\nMarket\n### Prater\nWheel\nBook ahead: Wheel tickets';
  const listed = '## Route\n1. Belvedere\n2. Prater\n## Belvedere\nUpper palace\n## Prater\nWheel\nBook ahead: Wheel tickets';
  const emptyDay = '## Route\n### Day 1\nBelvedere, then Prater.\n## Belvedere\nUpper palace\n## Prater\nWheel\nBook ahead: Wheel tickets';
  // An empty Route beside a day with a place: the day's place and its siblings, as at 2ddc52c.
  const besideDay = '## Route\nBelvedere, then Prater.\n## Day 1\n### Belvedere\nUpper palace\n## Prater\nWheel\nBook ahead: Wheel tickets';
  for (const [text, city, places] of [
    [`# Vienna\n${glance}`, 'Vienna', ['Belvedere', 'Naschmarkt', 'Prater']],
    [`# Vienna\n${listed}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
    [listed, undefined, ['Route', 'Belvedere', 'Prater']],
    [`# Vienna\n${emptyDay}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
    [`# Vienna\n${besideDay}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
    [`# Vienna\n${emptyDay.replace('## Route\n', '## Route\n### Overview\nTwo days on foot.\n')}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
  ] as const) {
    expect(extractStopsFromPlan(text, names).map((c) => [c.name, c.city])).toEqual(places.map((p) => [p, city]));
    expect(praterOf(text)).toMatchObject({ notes: 'Wheel', bookAhead: 'Wheel tickets' });
    for (const [from, to] of [['Prater\nWheel', 'Prater Park\nWheel'], ['Wheel tickets', 'Night tickets']])
      expect(samePlanPlaces(text, text.replace(from, to), cities)).toBe(false);
    expect(newStopCandidates(text, [known], names).map((c) => c.name)).toEqual(places.filter((p) => p !== 'Prater'));
    expect(guideBackfill(text, [known], names)).toEqual([{ id: 'prater', patch: { bookAhead: 'Wheel tickets' } }]);
  }
  // Main read a place at the days' child level under a Route-level heading. It
  // now rides inside that heading, so changing it is still a route change.
  const underOverview = '# Vienna\n## Route\n### Day 1\nOn foot.\n### Overview\n#### Prater\nWheel\nBook ahead: Wheel tickets';
  expect(extractStopsFromPlan(underOverview, names).map((c) => c.name)).toEqual(['Overview']);
  for (const [from, to] of [['Prater\nWheel', 'Prater Park\nWheel'], ['Wheel tickets', 'Night tickets']])
    expect(samePlanPlaces(underOverview, underOverview.replace(from, to), cities)).toBe(false);

  // Review 13: days used as dividers between a Route's own places read as on
  // main. A ### outside a day sets the level, so the Route heading (or Stops,
  // which cleans to "s") is never invented as a place.
  const legs = [{ id: 'v', name: 'Vienna' }, { id: 't', name: 'Tirana' }] as City[];
  const legNames = legs.map((c) => c.name);
  const fromMain = [
    { id: 'b', name: 'Belvedere', cityId: 'v' }, { id: 'p', name: 'Prater', cityId: 'v' },
    { id: 's', name: 'Skanderbeg Square', cityId: 't' },
  ] as Stop[];
  const dividers = '# Vienna\n## Route\nTwo easy days on foot.\n### Day 1\nRingstrasse side.\n### Belvedere\nUpper palace\n' +
    '### Day 2\nLeopoldstadt.\n### Prater\nWheel\nBook ahead: Wheel tickets\n# Tirana\n## Route\n### Skanderbeg Square\nCentre';
  for (const text of [dividers, dividers.replaceAll('## Route', '## Stops')]) {
    const read = extractStopsFromPlan(text, legNames);
    expect(read.map((c) => [c.name, c.city])).toEqual([['Belvedere', 'Vienna'], ['Prater', 'Vienna'], ['Skanderbeg Square', 'Tirana']]);
    expect(read[0].notes).toBe('Upper palace');
    expect(scopedCandidates(read, 'Vienna').map((c) => c.name)).toEqual(['Belvedere', 'Prater']);
    expect(newStopCandidates(text, fromMain, legNames, cityIds(legs))).toEqual([]);
    expect(guideBackfill(text, fromMain, legNames, cityIds(legs))).toEqual([{ id: 'p', patch: { bookAhead: 'Wheel tickets' } }]);
    // The Route's intro is formatting; a place's own text is a route change.
    expect(samePlanPlaces(text, text.replace('Two easy days', 'Three easy days'), legs)).toBe(true);
    expect(samePlanPlaces(text, text.replace('Wheel\n', 'Big wheel\n'), legs)).toBe(false);
  }
  const plain = '## Route\n### Day 1\n### Belvedere\nUpper palace\n### Prater\nWheel';
  expect(extractStopsFromPlan(plain).map((c) => [c.name, c.city])).toEqual([['Belvedere', undefined], ['Prater', undefined]]);
  // Siblings: a standalone day beside the dividers, and a Route-level place
  // that keeps its nested Visit details.
  expect(extractStopsFromPlan(`${plain}\n## Day 3\n### Augarten\nPorcelain`).map((c) => c.name)).toEqual(['Belvedere', 'Prater', 'Augarten']);
  const details = plain.replace('Upper palace', 'Upper palace\n##### Visit details\nAnchor: Upper palace');
  expect(extractStopsFromPlan(details).map((c) => c.name)).toEqual(['Belvedere', 'Prater']);
  expect(extractStopsFromPlan(details)[0]).toMatchObject({ guide: { anchor: 'Upper palace' } });

  // A trip extracted before this reading: the previous fallback read a day's
  // place without its nested details, and missed a place a level down. The
  // first revision fills only what the traveller left as the plan wrote it.
  const upgraded = `${prefix}## Day 1\n### Prater\nWheel\n${visit(4)}\n### Hofburg\nPalace\n${visit(4)}` +
    '\n## Day 2\n#### Augarten\nPorcelain';
  const [, , nextPrater, nextHofburg] = extractStopsFromPlan(upgraded, names);
  const before = (name: string, notes: string) =>
    ({ id: name, name, notes, cityId: null, checklist: [], planSource: { name, notes, checklist: [], city: 'Vienna' } }) as unknown as Stop;
  const left = { ...before('Prater', 'Wheel'), visited: true, checklist: [{ id: 'own', text: 'Photo', done: true }] };
  const edited = {
    ...before('Hofburg', 'Palace'), notes: 'My notes', bookAhead: 'Booked already', guide: { anchor: 'Mine' }, lat: 1, lng: 2,
  };
  expect(revisedStop(left, nextPrater)).toMatchObject({
    notes: 'Wheel\n\n#### Visit details', guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets',
    lat: 48.2166, lng: 16.3958, visited: true,
    checklist: [{ id: 'own', text: 'Photo', done: true }, { text: 'Ride at dusk', done: false, fromPlan: true }],
  });
  expect(revisedStop(edited, nextHofburg)).toMatchObject({
    notes: 'My notes', bookAhead: 'Booked already', guide: { anchor: 'Mine' }, lat: 1, lng: 2,
    checklist: [{ text: 'Ride at dusk', done: false, fromPlan: true }],
  });
  expect(newStopCandidates(upgraded, [left, edited], names).map((c) => c.name))
    .toEqual(['Belvedere', 'Fortress', 'Augarten']);
});

describe('a one-city write changes only its own block, or refuses', () => {
  const vt = ['Verona', 'Tirana'];
  const saved = 'Overview  \r\n\r\n# Verona\r\n## Route\r\n### Arena\r\nold  \r\n\r\n# Tirana\r\n## Route\r\n### Pyramid\r\n';
  it.each([
    ['keeps every other byte, CRLF and an introduction', saved, 'Verona', vt, 'Intro words.\n# Verona\n## Route\n### Castelvecchio',
      'Overview  \r\n\r\n# Verona\nIntro words.\n## Route\n### Castelvecchio\r\n\r\n# Tirana\r\n## Route\r\n### Pyramid\r\n'],
    ['adds a missing city after a route place that names it (P1, review 7)', '# Verona\n## Route\n### Tirana – Café\nCoffee\n### Arena\nRoman', 'Tirana', vt, '# Tirana\n## Route\n### Pyramid',
      '# Verona\n## Route\n### Tirana – Café\nCoffee\n### Arena\nRoman\n\n# Tirana\n## Route\n### Pyramid\n'],
    ['allows prose that mentions another city', '# Verona\nTrain from Tirana at 9.\n# Tirana\nx', 'Verona', vt, 'Bus to Tirana instead',
      '# Verona\n\nBus to Tirana instead\n# Tirana\nx'],
    ['inserts between two visits of a returning city', '# Vienna\none\n\n# Vienna\ntwo\n', 'Salzburg', ['Vienna', 'Salzburg', 'Vienna'], 'new',
      '# Vienna\none\n\n# Salzburg\n\nnew\n\n# Vienna\ntwo\n'],
    ['replaces a legacy qualified block', '# Tirana2027\nPyramid', 'Tirana', vt, 'new', '# Tirana\n\nnew'],
  ])('%s', (_, plan, city, names, answer, expected) => {
    expect(replaceCityBlock(plan, city, answer, names)).toBe(expected);
  });
  it.each([
    ['a level-two neighbour inside the block (review 6)', '# Verona\n### Arena\n## Tirana\n### Pyramid', 'Verona', vt, '# Verona\n### Arena', /could belong to another city/],
    ['a level-two answer for another city (review 6)', saved, 'Verona', vt, '## Tirana\n## Route\n### Pyramid', /could belong to another city/],
    ['an underlined neighbour heading (review 5)', '# Verona\nold\n\nTirana\n======\n### Pyramid', 'Verona', vt, '# Verona\nnew', /may not read as it shows/],
    ['an indented answer heading (review 5)', saved, 'Verona', vt, '   # Tirana\n### Market', /Review the whole trip/],
    ['a neighbour inside mismatched fences (review 5)', '# Verona\n````\n```\n# Tirana\n````\n### Pyramid', 'Verona', vt, '# Verona\nnew', /may not read as it shows/],
    ['two cities in one answer heading (review 4)', saved, 'Verona', vt, '# VERONA / tirana\n## Route\n### Arena', /could belong to another city/],
    ['two cities in the saved heading', '# Verona / Tirana2027\nPyramid', 'Verona', vt, 'new', /could belong to another city/],
    ['an answer heading naming another city (review 1)', saved, 'Verona', vt, '# Notes about Tirana\nBus', /Use one heading/],
    ['an unknown level-1 answer heading (review 1)', saved, 'Verona', vt, '# Day 1\n### Arena', /Use one heading/],
    ['a repeated answer heading (review 1)', saved, 'Verona', vt, '# Verona\n### Arena\n# Verona again\n### Bridge', /Use one heading/],
    ['two saved blocks for the city', '# Verona\na\n# Tirana\nb\n# Verona — evening\nc', 'Verona', vt, 'new', /more than one block/],
    ['a city with several visits', '# Vienna\none\n', 'Vienna', ['Vienna', 'Salzburg', 'Vienna'], 'new', /several visits/],
    ['a city no longer on the trip', saved, 'Bari', vt, 'new', /no longer on the trip/],
    ['an HTML heading for another city', '# Verona\n<h2>Tirana</h2>\nPyramid', 'Verona', vt, 'new', /could belong to another city/],
    ['a heading inside a list item', saved, 'Verona', vt, '- # Tirana\n### Market', /Review the whole trip/],
    ['a quoted heading', saved, 'Verona', vt, '> ## Tirana\n### Market', /could belong to another city/],
    ['an underlined paragraph naming another city', '# Verona\nTirana and\nmore\n---\nx', 'Verona', vt, 'new', /could belong to another city/],
    ['an answer whose open fence would swallow the next block', saved, 'Verona', vt, '# Verona\n```\ncode', /another block starts or ends/],
    // Displayed heading and cross-block link cases use the browser's actual renderer.
    ['raw HTML that could wrap the next block', saved, 'Verona', vt, '# Verona\n<details>\n\nOpen', /HTML in this city/],
    ['raw HTML in the block replaced', '# Verona\n<div>\n\nold\n\n# Tirana\nx\n\n</div>', 'Verona', vt, 'new', /HTML in this city/],
  ])('refuses %s', (_, plan, city, names, answer, why) => {
    expect(() => replaceCityBlock(plan, city, answer, names)).toThrow(why);
  });
});
