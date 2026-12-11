import { marked } from 'marked';

export interface Heading {
  depth: number; // 1–6
  text: string;
  slug: string;
}

/** GitHub-style slug, de-duplicated against `used`. */
export function slugify(text: string, used: Set<string>): string {
  let base = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!base) base = 'section';

  let slug = base;
  let n = 1;
  while (used.has(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  used.add(slug);
  return slug;
}

export interface Section extends Heading {
  /** Text between this heading and the next heading (any depth), trimmed. */
  body: string;
}

/** Use the renderer's block grammar, retaining offsets into the original (possibly CRLF) paste. */
function readHeadings(markdown: string) {
  const tokens = marked.lexer(markdown);
  const starts = [0, ...Array.from(markdown.matchAll(/\r\n?|\n/g), (m) => m.index + m[0].length)];
  const headings: (Heading & { start: number; bodyStart: number })[] = [];
  const used = new Set<string>();
  let line = 0;
  let openFence = false;
  let uncertain = tokens.map((t) => t.raw).join('') !== markdown.replace(/\r\n?/g, '\n');
  for (const token of tokens) {
    const lines = token.raw.split('\n');
    if (token.type === 'heading') {
      const text = token.text.trim();
      headings.push({
        depth: token.depth,
        text,
        slug: slugify(text, used),
        start: starts[line],
        bodyStart: starts[line + token.raw.trimEnd().split('\n').length] ?? markdown.length,
      });
      // A link target, for example, can name a different city from its visible label.
      if (
        token.depth === 1 &&
        (token.tokens?.some((t) => t.type !== 'text') || /&[#\w]+;/.test(text))
      )
        uncertain = true;
    }
    if (token.type === 'code') {
      const fence = /^ {0,3}(`{3,}|~{3,})/.exec(lines[0])?.[1];
      if (
        fence &&
        !lines
          .slice(1)
          .some((s) => new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \\t]*$`).test(s))
      )
        openFence = true;
    }
    marked.walkTokens([token], (child) => {
      if (
        child.type === 'html' ||
        child.type === 'def' ||
        (child !== token && child.type === 'heading' && child.depth === 1)
      )
        uncertain = true;
    });
    line += lines.length - 1;
  }
  return { headings, openFence, uncertain };
}

export function extractHeadings(markdown: string): Heading[] {
  return readHeadings(markdown).headings.map(({ depth, text, slug }) => ({ depth, text, slug }));
}

export function extractSections(markdown: string): Section[] {
  const { headings } = readHeadings(markdown);
  return headings.map(({ depth, text, slug, bodyStart }, i) => ({
    depth,
    text,
    slug,
    body: markdown
      .slice(bodyStart, headings[i + 1]?.start)
      .trim()
      .replace(/\r\n?/g, '\n'),
  }));
}

export interface PlanSegment {
  city: string;
  text: string;
}

function splitByH1(markdown: string) {
  const { headings, openFence, uncertain } = readHeadings(markdown);
  const cities = headings.filter((h) => h.depth === 1);
  return {
    pre: markdown.slice(0, cities[0]?.start),
    segments: cities.map((h, i) => ({
      city: h.text,
      text: markdown.slice(h.start, cities[i + 1]?.start),
      headerLength: h.bodyStart - h.start,
    })),
    openFence,
    uncertain,
  };
}

/**
 * Split a plan into per-city segments on level-1 (`# City`) headings — the
 * shape the multi-city research prompt asks for (one self-contained plan per
 * city). Fenced code is ignored. Returns [] when there are no `#` headings, so
 * single-city plans render whole and unchanged.
 */
export function splitPlanByCity(markdown: string): PlanSegment[] {
  const { pre, segments } = splitByH1(markdown);
  if (segments.length === 0) return [];
  // Don't lose any content that appeared before the first city heading.
  if (pre.trim()) segments[0].text = pre + segments[0].text;
  return segments.map((s) => ({ city: s.city, text: s.text.trimEnd() }));
}

const nameCharacter = /[\p{L}\p{M}]/u;
const namesByLength = (cities: string[]) =>
  [...new Set(cities.map((city) => city.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );

/** Find complete city names, without counting a name inside a longer one. */
export function citiesNamed(heading: string, cityNames: string[], matchCase = false): string[] {
  let remaining = matchCase ? heading : heading.toLowerCase();
  const out: string[] = [];
  for (const city of namesByLength(cityNames)) {
    const word = matchCase ? city : city.toLowerCase();
    for (let at = remaining.indexOf(word); at >= 0; at = remaining.indexOf(word, at + 1)) {
      const end = at + word.length;
      if (nameCharacter.test(remaining.charAt(at - 1)) || nameCharacter.test(remaining.charAt(end)))
        continue;
      if (!out.includes(city)) out.push(city);
      remaining = remaining.slice(0, at) + ' '.repeat(word.length) + remaining.slice(end);
    }
  }
  return out;
}

/**
 * A city heading starts with its full name. In a qualifier, a second name
 * in its recorded spelling is a city label ("Venice — Tours"). Ordinary
 * lower-case prose such as "Venice — tours" is part of the leading city's title.
 */
export function headingCity(heading: string, cityNames: string[]): string | undefined {
  const label = heading.replace(/^[^\p{L}\p{N}]+/u, '');
  const lower = label.toLowerCase();
  const names = namesByLength(cityNames);
  const city = names.find(
    (name) =>
      lower.startsWith(name.toLowerCase()) && !nameCharacter.test(label.charAt(name.length)),
  );
  // Older saved plans can name the city later in a heading.
  if (!city) {
    const named = citiesNamed(label, names);
    return named.length === 1 ? named[0] : undefined;
  }
  const qualifier = label.slice(city.length);
  const hasOther = citiesNamed(qualifier, names, label !== label.toUpperCase()).some(
    (other) => other.toLowerCase() !== city.toLowerCase(),
  );
  return hasOther ? undefined : city;
}

/**
 * A city's plan: every `# City` block for `city` — a trip that returns to a
 * city may have a block per visit — joined in plan order; undefined if none.
 */
export function cityBlock(planText: string, city: string, cityNames: string[]): string | undefined {
  const k = city.trim().toLowerCase();
  const blocks = splitByH1(planText).segments.filter(
    (s) => headingCity(s.city, cityNames)?.toLowerCase() === k,
  );
  return blocks.length ? blocks.map((s) => s.text.trimEnd()).join('\n\n') : undefined;
}

/**
 * A plan read city by city: each city once, with all its blocks, in the order
 * the cities first appear. A block is a city's when its heading is
 * (headingCity); any other block stands on its own under its heading.
 */
export function plansByCity(planText: string, cityNames: string[]): PlanSegment[] {
  const out: PlanSegment[] = [];
  for (const s of splitPlanByCity(planText)) {
    const city = headingCity(s.city, cityNames) ?? s.city;
    const had = out.find((o) => o.city.toLowerCase() === city.toLowerCase());
    if (had) had.text = `${had.text.trimEnd()}\n\n${s.text}`;
    else out.push({ city, text: s.text });
  }
  return out;
}

/** Replace one block without reserialising any of the surrounding Markdown. */
export function replaceCityBlock(
  planText: string,
  city: string,
  pasted: string,
  order: string[],
): string {
  const key = (name: string) => name.trim().toLowerCase();
  if (!pasted.trim()) throw new Error('Paste a city plan before applying');
  const mine = key(city);
  const legs = order.filter((name) => key(name) === mine);
  if (legs.length !== 1)
    throw new Error(
      legs.length
        ? 'This city has several visits. Review the whole trip'
        : 'This city is no longer on the trip',
    );

  const plan = splitByH1(planText);
  const answer = splitByH1(pasted);
  const owns = (heading: string) => citiesNamed(heading, order).map(key);
  const existing = plan.segments.filter((s) => owns(s.city).includes(mine));
  if (plan.uncertain || answer.uncertain)
    throw new Error('This Markdown has an uncertain city boundary. Review the whole trip');
  if (plan.openFence || answer.openFence)
    throw new Error('Close the open code block before applying a city plan');
  if (existing.length > 1 || existing.some((s) => owns(s.city).length !== 1))
    throw new Error('This city has more than one possible block. Review the whole trip');

  const [first] = answer.segments;
  if (answer.segments.length > 1 || (first && owns(first.city).join() !== mine))
    throw new Error(`Use one heading for ${city}, or review the whole trip`);

  const nl = (planText || pasted).includes('\r\n') ? '\r\n' : '\n';
  let block: string;
  if (first) {
    const headerLength = first.headerLength;
    block = /[\r\n]$/.test(first.text.slice(0, headerLength))
      ? first.text.slice(0, headerLength) + answer.pre + first.text.slice(headerLength)
      : first.text + (answer.pre ? nl + answer.pre : '');
  } else {
    block = `# ${city}${nl}${nl}${answer.pre}`;
  }
  block = block.replace(/(?:\r?\n[ \t]*)+$/, '');

  // Record the intended raw blocks first. Re-lexing the join catches interactions
  // across a splice, such as the previous paragraph becoming part of a Setext heading.
  const parts = plan.segments.map((s) => ({ city: s.city, text: s.text }));
  let pre = plan.pre;
  const old = existing[0];
  if (old) {
    const separator = old.text.match(/(?:\r?\n[ \t]*)+$/)?.[0] ?? '';
    parts[plan.segments.indexOf(old)] = { city: first?.city ?? city, text: block + separator };
  } else {
    const later = order.slice(order.findIndex((name) => key(name) === mine) + 1).map(key);
    const next = parts.findIndex((s) =>
      later.includes(headingCity(s.city, order)?.toLowerCase() ?? ''),
    );
    const at = next < 0 ? parts.length : next;
    const before = at ? parts[at - 1].text : pre;
    const gap = !before || before.endsWith(nl + nl) ? '' : before.endsWith(nl) ? nl : nl + nl;
    if (at) parts[at - 1].text += gap;
    else pre += gap;
    parts.splice(at, 0, { city: first?.city ?? city, text: block + (next < 0 ? nl : nl + nl) });
  }
  const result = pre + parts.map((s) => s.text).join('');
  const read = splitByH1(result);
  if (
    read.uncertain ||
    read.openFence ||
    read.pre !== pre ||
    read.segments.length !== parts.length ||
    read.segments.some((s, i) => s.city !== parts[i].city || s.text !== parts[i].text)
  )
    throw new Error('This Markdown changes a city boundary. Review the whole trip');
  return result;
}
