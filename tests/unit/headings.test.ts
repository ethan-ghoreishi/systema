import { describe, it, expect } from 'vitest';
import {
  extractHeadings,
  extractSections,
  slugify,
  splitPlanByCity,
  replaceCityBlock,
  citiesNamed,
  cityBlock,
  plansByCity,
} from '../../src/lib/headings';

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
    expect(cityBlock(next, 'Barcelona', order)).toBe('# Barcelona\n\nkeep\n');
  });

  it('names a mislabelled heading after the city', () => {
    const next = replaceCityBlock('', 'Bologna', '# A day of porticoes\n\ntext', order);
    expect(next.startsWith('# Bologna — A day of porticoes')).toBe(true);
  });

  it('keeps one block per city, naming one city, and loses nothing pasted', () => {
    const plan = '# Bologna\n\nold\n\n# Barcelona\n\nkeep\n';
    const heads = (p: string) => p.split('\n').filter((l) => /^#\s/.test(l));
    // Words before the heading go under it, not into the city before.
    const chatter = replaceCityBlock(plan, 'Barcelona', 'Sure!\n# Barcelona\n\nnew', order);
    expect(chatter).toBe('# Bologna\n\nold\n\n# Barcelona\n\nSure!\n\nnew\n');
    // The other city's heading, or two cities', becomes a bold line of this one:
    // kept to read, never a heading that a place could be read from.
    for (const wrong of ['# Barcelona: day two', '# Bologna and Barcelona']) {
      const next = replaceCityBlock(plan, 'Bologna', `${wrong}\n\nnew`, order);
      expect(heads(next)).toEqual(['# Bologna', '# Barcelona']);
      expect(next).toContain(`**${wrong.slice(2)}**`);
      expect(cityBlock(next, 'Barcelona', order)).toBe('# Barcelona\n\nkeep\n');
    }
    const inner = replaceCityBlock(
      plan,
      'Bologna',
      '# Bologna\n\none\n\n# Bologna again\n\ntwo',
      order,
    );
    expect(heads(inner)).toEqual(['# Bologna', '# Barcelona']);
    expect(inner).toContain('**Bologna again**\n\ntwo');
  });

  it('puts a city answer where its block was, so a returning city keeps its order', () => {
    const vsv = ['Vienna', 'Salzburg'];
    const plan = '# Vienna\n\none\n\n# Salzburg\n\nold\n\n# Vienna\n\ntwo\n';
    expect(replaceCityBlock(plan, 'Salzburg', 'new', vsv)).toBe(
      '# Vienna\n\none\n\n# Salzburg\n\nnew\n\n# Vienna\n\ntwo\n',
    );
    // The returning city's answer is its whole plan: one block, where its first was.
    expect(replaceCityBlock(plan, 'Vienna', 'both', vsv)).toBe(
      '# Vienna\n\nboth\n\n# Salzburg\n\nold\n',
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

  it('uses the leading whole city name for qualified and repeated blocks', () => {
    const names = ['Venice', 'Nice', 'Tours', 'York', 'New York'];
    const plan =
      '# Venice — tours\n### Arsenal\n# Nice\n### Port\n# Venice day two\n### Rialto\n# New York 2\n### Park';
    expect(plansByCity(plan, names).map((s) => s.city)).toEqual(['Venice', 'Nice', 'New York']);
    expect(cityBlock(plan, 'Venice', names)).toBe(
      '# Venice — tours\n### Arsenal\n\n# Venice day two\n### Rialto',
    );
    expect(cityBlock(plan, 'Nice', names)).toBe('# Nice\n### Port');
    expect(cityBlock(plan, 'York', names)).toBeUndefined();
    expect(cityBlock('# Venice — Tours\n### Arsenal', 'Venice', names)).toBeUndefined();
    expect(cityBlock('# Yorktown\n### Museum', 'York', names)).toBeUndefined();
    const edited = replaceCityBlock(plan, 'Venice', '### Basilica', names);
    expect(edited.match(/^# Venice/gm)).toEqual(['# Venice']);
    expect(cityBlock(edited, 'New York', names)?.trim()).toBe('# New York 2\n### Park');
  });

  it('counts a city inside a longer one it names once', () => {
    expect(citiesNamed('Bologna Centrale at dawn', ['Bologna', 'Bologna Centrale'])).toEqual([
      'Bologna Centrale',
    ]);
    expect(citiesNamed('Vienna, then Vienna', ['Vienna', 'Salzburg', 'Vienna'])).toEqual([
      'Vienna',
    ]);
    expect(citiesNamed('Verona — Tirana', ['Verona', 'Tirana'])).toHaveLength(2);
  });
});
