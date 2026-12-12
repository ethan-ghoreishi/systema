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
import { extractStopsFromPlan, guideBackfill, newStopCandidates } from '../../src/lib/stops';
import { samePlanPlaces, scopePool } from '../../src/lib/plan-revision';
import type { City, Stop } from '../../src/lib/db';

const replaceCityBlock = (...args: Parameters<typeof composeCityBlock>) =>
  composeCityBlock(...args).text;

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
    for (const wrong of [
      '# A day of porticoes',
      '# Barcelona',
      '# BOLOGNA / barcelona',
      '# Bologna\n# Bologna again',
    ]) {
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
    ({
      id: name,
      tripId: 't',
      cityId: null,
      name,
      notes: '',
      checklist: [],
      visited: true,
      order: 0,
      createdAt: 1,
      planSource: { name, notes: '', checklist: [], city },
    }) as Stop;
  const legs = (names: string[]) =>
    names.map((name, order) => ({
      id: `${name}-${order}`,
      tripId: 't',
      name,
      currency: 'EUR',
      order,
    }));
  const cases: { plan: string; names: string[]; city: string; places: string[]; label: string }[] =
    [
      {
        plan: '# Vienna2027\n## Route\n### Belvedere\n# Salzburg\n## Route\n### Fortress\n# VIENNAWEEKEND\n## Prater\nWheel',
        names: ['Vienna', 'Salzburg', 'Vienna'],
        city: 'Vienna',
        places: ['Belvedere', 'Prater'],
        label: 'VIENNAWEEKEND',
      },
      {
        plan: '# Verona\n### Arena\n# TIRANAWEEKEND\n### Pyramid',
        names: ['Verona', 'Tirana'],
        city: 'Tirana',
        places: ['Pyramid'],
        label: 'TIRANAWEEKEND',
      },
      {
        plan: '# Day 1 in Tirana\n### Pyramid\n# Verona\n### Arena',
        names: ['Verona', 'Tirana'],
        city: 'Tirana',
        places: ['Pyramid'],
        label: 'Day 1 in Tirana',
      },
      {
        plan: '# Venice — tours\n### Arsenal\n# Nice\n### Port\n# Venice day two\n### Rialto',
        names: ['Venice', 'Nice', 'Tours'],
        city: 'Venice',
        places: ['Arsenal', 'Rialto'],
        label: 'Venice — tours',
      },
      {
        plan: '# Yorktown\n### Museum',
        names: ['York', 'New York'],
        city: 'York',
        places: ['Museum'],
        label: 'Yorktown',
      },
    ];
  it.each(cases)(
    '$label is $city in the filter, prompts, plan needs, extraction and scope',
    ({ plan, names, city, places, label }) => {
      expect(cityOfHeading(label, names)).toBe(city);
      const block = cityBlock(plan, city, names)!;
      for (const place of places) expect(block).toContain(place);
      const chip = plansByCity(plan, names).find((s) => s.city === city)!;
      for (const place of places) expect(chip.text).toContain(place);
      const extracted = extractStopsFromPlan(plan, names).filter((c) => places.includes(c.name));
      expect(extracted.map((c) => c.city)).toEqual(places.map(() => city));
      // An unassigned Stop read from that heading before the trip had legs is still the city's.
      expect(scopePool([stopFor(places[0], label)], legs(names), city)).toHaveLength(1);
    },
  );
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

// Stop extraction inside a city block is main's (cfe3ec5), unchanged. Reviews
// 8 to 14 each found a layout that a wider reading of day headings misread, so
// that reading was withdrawn: every block, each visit of a returning city
// included, is read and tagged with its city, and within a block the places are
// exactly the ones main read. Every consumer (Plan and Research review, Review
// Stops, Extract, Apply, new-place detection, guide backfill and the
// formatting-only guard) reads through extractStopsFromPlan.
it('Stop extraction reads every city block as main does in every consumer', () => {
  const names = ['Vienna', 'Salzburg', 'Vienna'];
  const cities = names.map((name) => ({ name }) as City);
  const read = (text: string) => extractStopsFromPlan(text, names).map((c) => [c.name, c.city]);
  // A returning city under qualified headings, one visit read flat and the
  // other through its Route: both visits are Vienna's, and a Route place keeps
  // its nested details.
  const plan =
    '# A morning in Vienna\n### Belvedere\nGarden side\n### Naschmarkt\nMarket\n' +
    '# Salzburg\n## Route\n### Fortress\n# ViennaWeekend, day two\n## Route\n### Prater\nWheel\n' +
    '### Hofburg\nPalace\n#### Visit details\nAnchor: Courtyard\nBook ahead: Treasury tickets\n- [ ] Sisi rooms';
  expect(read(plan)).toEqual([
    ['Belvedere', 'Vienna'],
    ['Naschmarkt', 'Vienna'],
    ['Fortress', 'Salzburg'],
    ['Prater', 'Vienna'],
    ['Hofburg', 'Vienna'],
  ]);
  const hofburg = { id: 'h', name: 'Hofburg', cityId: null, checklist: [] } as unknown as Stop;
  expect(newStopCandidates(plan, [hofburg], names).map((c) => c.name)).toEqual([
    'Belvedere',
    'Naschmarkt',
    'Fortress',
    'Prater',
  ]);
  expect(guideBackfill(plan, [hofburg], names)).toEqual([
    { id: 'h', patch: { guide: { anchor: 'Courtyard' }, bookAhead: 'Treasury tickets' } },
  ]);
  for (const [from, to] of [
    ['Treasury', 'Crown'],
    ['Naschmarkt', 'Karmelitermarkt'],
    ['Wheel', 'Big wheel'],
  ])
    expect(samePlanPlaces(plan, plan.replace(from, to), cities)).toBe(false);
  expect(samePlanPlaces(plan, plan.replace('# Salzburg', '# Salzburg\nTwo nights.'), cities)).toBe(
    true,
  );

  // Each sealed counterexample, with main's places. No layout gains a place
  // main did not read, and changing a place that is read is a route change.
  for (const [text, places] of [
    // Review 14: a day inside another section, with and without a city heading.
    [
      '# Vienna\n## Places\n### Belvedere\n## Cultural insight moments\n### Day 9\n#### Imagined place\nBook ahead: Hypothetical ticket',
      ['Belvedere'],
    ],
    [
      '## Places\n### Belvedere\n## Cultural insight moments\n### Day 9\n#### Imagined place\nBook ahead: Hypothetical ticket',
      ['Belvedere'],
    ],
    [
      '# Vienna\n## Route\n### Belvedere\n## Cultural insight moments\n### Day 9\n#### Imagined place',
      ['Belvedere'],
    ],
    // Review 14: a Route or Stops of day dividers beside a standalone day.
    ['## Route\n### Day 1\n## Day 2\n### Belvedere', ['Belvedere']],
    ['## Stops\n### Day 1\n## Day 2\n### Belvedere', ['Belvedere']],
    // Review 13: days as dividers between a Route's own places; the Route is never a place.
    [
      '# Vienna\n## Route\nTwo easy days on foot.\n### Day 1\nRingstrasse side.\n### Belvedere\nUpper palace\n### Day 2\nLeopoldstadt.\n### Prater\nWheel',
      ['Belvedere', 'Prater'],
    ],
    [
      '## Stops\n### Day 1\n### Belvedere\nUpper palace\n### Prater\nWheel',
      ['Belvedere', 'Prater'],
    ],
    // Review 12: a Route of only an overview or a list reads its sibling headings, as main did.
    [
      '# Vienna\n## The route at a glance\nBelvedere, Prater.\n## Places\n### Belvedere\nUpper palace\n### Prater\nWheel',
      ['Belvedere', 'Prater'],
    ],
    [
      '# Vienna\n## Route\n1. Belvedere\n2. Prater\n## Belvedere\nUpper palace\n## Prater\nWheel',
      ['Route', 'Belvedere', 'Prater'],
    ],
    // Main's limits, kept. The fallback ignores headings below ###.
    // Within Route, days determine the heading depth used for places.
    ['# VIENNAWEEKEND\n### Day 1\n#### Prater\nWheel', []],
    [
      '# Vienna\n## Route\n### Coffee House\n## Day 2\n### Prater\n#### Visit details\nAnchor: See the wheel',
      ['Coffee House'],
    ],
    [
      '## Route\n### Prater\n## Day 1\n#### Transport Museum\nBook ahead: Museum tickets',
      ['Prater'],
    ],
    [
      '## Route\n### Prater\n### Day 1\n#### Transport Museum\nBook ahead: Museum tickets',
      ['Transport Museum'],
    ],
    [
      '## Route\n### Belvedere\n#### Cultural insight moments\n##### Day 9\n###### Imagined place',
      ['Imagined place'],
    ],
  ] as const) {
    expect(extractStopsFromPlan(text, names).map((c) => c.name)).toEqual(places);
    expect(newStopCandidates(text, [], names).map((c) => c.name)).toEqual(places);
    for (const place of places)
      expect(samePlanPlaces(text, text.replace(`# ${place}`, `# ${place} Park`), cities)).toBe(
        false,
      );
  }
  const shallowDay = '# VIENNAWEEKEND\n## Day 1\n### Prater\nWheel\nBook ahead: Wheel tickets';
  const deepDay = shallowDay.replace('### Prater', '#### Prater');
  expect(read(shallowDay)).toEqual([['Prater', 'Vienna']]);
  expect(read(deepDay)).toEqual([]);
  expect(
    samePlanPlaces(shallowDay, shallowDay.replace('Wheel tickets', 'Night tickets'), cities),
  ).toBe(false);
  expect(samePlanPlaces(deepDay, deepDay.replace('Wheel tickets', 'Night tickets'), cities)).toBe(
    true,
  );
});

// Family "Scoped plan text agrees with the reviewed scope and saved base".
// A one-city write may change only that city's one block, or add one. Reading
// stays generous; this write refuses whenever it cannot show that, and the
// draft stays with the traveller. Each row is a counterexample from a sealed
// review of this lane (or its everyday sibling) with its required outcome.
describe('a one-city write changes only its own block, or refuses', () => {
  const vt = ['Verona', 'Tirana'];
  const saved =
    'Overview  \r\n\r\n# Verona\r\n## Route\r\n### Arena\r\nold  \r\n\r\n# Tirana\r\n## Route\r\n### Pyramid\r\n';
  it.each([
    [
      'keeps every other byte, CRLF and an introduction',
      saved,
      'Verona',
      vt,
      'Intro words.\n# Verona\n## Route\n### Castelvecchio',
      'Overview  \r\n\r\n# Verona\nIntro words.\n## Route\n### Castelvecchio\r\n\r\n# Tirana\r\n## Route\r\n### Pyramid\r\n',
    ],
    [
      'adds a missing city after a route place that names it (P1, review 7)',
      '# Verona\n## Route\n### Tirana – Café\nCoffee\n### Arena\nRoman',
      'Tirana',
      vt,
      '# Tirana\n## Route\n### Pyramid',
      '# Verona\n## Route\n### Tirana – Café\nCoffee\n### Arena\nRoman\n\n# Tirana\n## Route\n### Pyramid\n',
    ],
    [
      'allows prose that mentions another city',
      '# Verona\nTrain from Tirana at 9.\n# Tirana\nx',
      'Verona',
      vt,
      'Bus to Tirana instead',
      '# Verona\n\nBus to Tirana instead\n# Tirana\nx',
    ],
    [
      'inserts between two visits of a returning city',
      '# Vienna\none\n\n# Vienna\ntwo\n',
      'Salzburg',
      ['Vienna', 'Salzburg', 'Vienna'],
      'new',
      '# Vienna\none\n\n# Salzburg\n\nnew\n\n# Vienna\ntwo\n',
    ],
    [
      'replaces a legacy qualified block',
      '# Tirana2027\nPyramid',
      'Tirana',
      vt,
      'new',
      '# Tirana\n\nnew',
    ],
  ])('%s', (_, plan, city, names, answer, expected) => {
    expect(replaceCityBlock(plan, city, answer, names)).toBe(expected);
  });
  it.each([
    [
      'a level-two neighbour inside the block (review 6)',
      '# Verona\n### Arena\n## Tirana\n### Pyramid',
      'Verona',
      vt,
      '# Verona\n### Arena',
      /could belong to another city/,
    ],
    [
      'a level-two answer for another city (review 6)',
      saved,
      'Verona',
      vt,
      '## Tirana\n## Route\n### Pyramid',
      /could belong to another city/,
    ],
    [
      'an underlined neighbour heading (review 5)',
      '# Verona\nold\n\nTirana\n======\n### Pyramid',
      'Verona',
      vt,
      '# Verona\nnew',
      /may not read as it shows/,
    ],
    [
      'an indented answer heading (review 5)',
      saved,
      'Verona',
      vt,
      '   # Tirana\n### Market',
      /Review the whole trip/,
    ],
    [
      'a neighbour inside mismatched fences (review 5)',
      '# Verona\n````\n```\n# Tirana\n````\n### Pyramid',
      'Verona',
      vt,
      '# Verona\nnew',
      /may not read as it shows/,
    ],
    [
      'two cities in one answer heading (review 4)',
      saved,
      'Verona',
      vt,
      '# VERONA / tirana\n## Route\n### Arena',
      /could belong to another city/,
    ],
    [
      'two cities in the saved heading',
      '# Verona / Tirana2027\nPyramid',
      'Verona',
      vt,
      'new',
      /could belong to another city/,
    ],
    [
      'an answer heading naming another city (review 1)',
      saved,
      'Verona',
      vt,
      '# Notes about Tirana\nBus',
      /Use one heading/,
    ],
    [
      'an unknown level-1 answer heading (review 1)',
      saved,
      'Verona',
      vt,
      '# Day 1\n### Arena',
      /Use one heading/,
    ],
    [
      'a repeated answer heading (review 1)',
      saved,
      'Verona',
      vt,
      '# Verona\n### Arena\n# Verona again\n### Bridge',
      /Use one heading/,
    ],
    [
      'two saved blocks for the city',
      '# Verona\na\n# Tirana\nb\n# Verona — evening\nc',
      'Verona',
      vt,
      'new',
      /more than one block/,
    ],
    [
      'a city with several visits',
      '# Vienna\none\n',
      'Vienna',
      ['Vienna', 'Salzburg', 'Vienna'],
      'new',
      /several visits/,
    ],
    ['a city no longer on the trip', saved, 'Bari', vt, 'new', /no longer on the trip/],
    [
      'an HTML heading for another city',
      '# Verona\n<h2>Tirana</h2>\nPyramid',
      'Verona',
      vt,
      'new',
      /could belong to another city/,
    ],
    [
      'a heading inside a list item',
      saved,
      'Verona',
      vt,
      '- # Tirana\n### Market',
      /Review the whole trip/,
    ],
    [
      'a quoted heading',
      saved,
      'Verona',
      vt,
      '> ## Tirana\n### Market',
      /could belong to another city/,
    ],
    [
      'an underlined paragraph naming another city',
      '# Verona\nTirana and\nmore\n---\nx',
      'Verona',
      vt,
      'new',
      /could belong to another city/,
    ],
    [
      'an answer whose open fence would swallow the next block',
      saved,
      'Verona',
      vt,
      '# Verona\n```\ncode',
      /another block starts or ends/,
    ],
    // Displayed heading and cross-block link cases use the browser's actual renderer.
    [
      'raw HTML that could wrap the next block',
      saved,
      'Verona',
      vt,
      '# Verona\n<details>\n\nOpen',
      /HTML in this city/,
    ],
    [
      'raw HTML in the block replaced',
      '# Verona\n<div>\n\nold\n\n# Tirana\nx\n\n</div>',
      'Verona',
      vt,
      'new',
      /HTML in this city/,
    ],
  ])('refuses %s', (_, plan, city, names, answer, why) => {
    expect(() => replaceCityBlock(plan, city, answer, names)).toThrow(why);
  });
});
