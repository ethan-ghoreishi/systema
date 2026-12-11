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
    expect(() => replaceCityBlock(plan, 'Bologna', '# Bologna\n~~~\n# Other', order)).toThrow(/Close the open code block/);
  });

  it('replaces another city in place without moving the returning visits', () => {
    const vsv = ['Vienna', 'Salzburg', 'Vienna'];
    const plan = '  Preamble\r\n\r\n# Vienna\r\none  \r\n\r\n# Salzburg\r\nold\r\n\r\n# Vienna\r\ntwo  \r\n';
    expect(replaceCityBlock(plan, 'Salzburg', 'new', vsv)).toBe(
      '  Preamble\r\n\r\n# Vienna\r\none  \r\n\r\n# Salzburg\r\n\r\nnew\r\n\r\n# Vienna\r\ntwo  \r\n',
    );
    expect(() => replaceCityBlock(plan, 'Vienna', 'both', vsv)).toThrow(/several visits/);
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
    expect(cityBlock('# A morning in Venice\n## Route\n### Arsenal', 'Venice', names)).toContain('Arsenal');
    expect(() => replaceCityBlock(plan, 'Venice', '### Basilica', names)).toThrow(/possible block/);
  });

  it('uses rendered city boundaries and preserves the original neighbouring Markdown', () => {
    const names = ['Verona', 'Tirana'];
    const other = 'Tirana\r\n======\r\n## Route\r\n### Pyramid  \r\n';
    const base = 'Overview\r\n\r\n  # Verona\r\nold\r\n\r\n' + other;
    const draft = 'Intro\n\nVerona\n======\n## Route\n### Arena\n~~~~\n~~~\n# example\n~~~~';
    const saved = replaceCityBlock(base, 'Verona', draft, names);
    expect(saved).toBe('Overview\r\n\r\nVerona\n======\nIntro\n\n## Route\n### Arena\n~~~~\n~~~\n# example\n~~~~\r\n\r\n' + other);
    expect(extractSections(saved).map((h) => h.text)).toEqual(['Verona', 'Route', 'Arena', 'Tirana', 'Route', 'Pyramid']);
    for (const wrong of ['   # Tirana', 'Tirana\n===', '> # Tirana', '<h1>Tirana</h1>', '# Verona\n````\n```'])
      expect(() => replaceCityBlock(base, 'Verona', wrong, names)).toThrow();
    expect(cityBlock('# Tirana2027\nPyramid', 'Tirana', names)).toContain('Pyramid');
    expect(replaceCityBlock('# Tirana2027\nPyramid', 'Tirana', 'new', names)).toBe('# Tirana\n\nnew');
    expect(() => replaceCityBlock('# Verona / Tirana2027\nPyramid', 'Verona', 'new', names)).toThrow();
  });

  it('uses city ownership at every heading level while leaving route headings inside the city', () => {
    const names = ['Verona', 'Tirana'];
    const answer = '# Verona\n## Route\n### Verona Arena\nNew';
    for (const heading of ['## Tirana', 'Tirana\n------', '### A day in Tirana', '#### TiranaWeekend']) {
      const other = `${heading}\n##### Pyramid\nKeep this  \n`;
      const base = `Overview\n\n# Verona\nOld\n\n${other}`;
      const saved = replaceCityBlock(base, 'Verona', answer, names);
      expect(saved).toBe(`Overview\n\n${answer}\n\n${other}`);
      expect(cityBlock(saved, 'Tirana', names)).toBe(other.trimEnd());
      expect(cityBlock(saved, 'Verona', names)).toBe(answer);
      expect(() => replaceCityBlock(base, 'Verona', other, names)).toThrow(/Use one heading/);
    }
    for (const heading of ['## **Tirana**', '> ### Tirana', '## Verona / tiranaWeekend'])
      expect(() => replaceCityBlock('# Verona\nOld', 'Verona', `${heading}\n### Pyramid`, names)).toThrow();
    const ambiguous = '## Another morning in Tirana\nA walk by the river';
    expect(() => replaceCityBlock(`# Verona\nOld\n${ambiguous}`, 'Verona', answer, names)).toThrow(/could belong/);
    expect(() => replaceCityBlock('# Verona\nOld', 'Verona', `${answer}\n${ambiguous}`, names)).toThrow(/could belong/);
    expect(() => replaceCityBlock(`# Verona\nOld\n${ambiguous}`, 'Tirana', 'Pyramid', names)).toThrow(/could already belong/);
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
