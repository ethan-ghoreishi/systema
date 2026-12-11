import { marked, type Token } from 'marked';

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
  cityHeading: string | undefined;
}

/** Use the renderer's block grammar, retaining offsets into the original (possibly CRLF) paste. */
function readHeadings(markdown: string, cityNames: string[] = []) {
  const tokens = marked.lexer(markdown);
  const starts = [0, ...Array.from(markdown.matchAll(/\r\n?|\n/g), (m) => m.index + m[0].length)];
  const headings: (Heading & {
    start: number;
    bodyStart: number;
    label: string;
    cityBoundary: boolean;
    plain: boolean;
  })[] = [];
  const parser = new marked.Parser();
  const renderer = new marked.TextRenderer();
  const labelOf = (text: string, inline?: Token[]) =>
    (inline ? parser.parseInline(inline, renderer) : text).trim();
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
        label: labelOf(text, token.tokens),
        cityBoundary: false,
        plain: !token.tokens?.some((t) => t.type !== 'text'),
      });
      if (/&[#\w]+;/.test(text)) uncertain = true;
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
        (child !== token &&
          child.type === 'heading' &&
          (child.depth === 1 ||
            citiesNamed(labelOf(child.text, child.tokens), cityNames).length > 0 ||
            /&[#\w]+;/.test(child.text)))
      )
        uncertain = true;
    });
    line += lines.length - 1;
  }
  let currentCity: string | undefined;
  for (const [i, h] of headings.entries()) {
    const named = citiesNamed(h.label, cityNames);
    // Lower headings can label a city too. Leave ordinary place and route
    // headings inside their block unless they label a city or head a subsection.
    const label = h.label.replace(/^[^\p{L}\p{N}]+/u, '');
    h.cityBoundary =
      h.depth === 1 ||
      named.some((city) => {
        const suffix = label.slice(city.length);
        return (
          (city !== currentCity && headings[i + 1]?.depth > h.depth) ||
          (label.toLowerCase().startsWith(city.toLowerCase()) &&
            (!suffix || /^[\s]*[^\s\p{L}\p{M}]/u.test(suffix) || camelSuffix(label, city.length)))
        );
      });
    if (h.cityBoundary) {
      currentCity = headingCity(h.label, cityNames);
      if (!h.plain) uncertain = true;
    }
  }
  return { headings, openFence, uncertain };
}

export function extractHeadings(markdown: string): Heading[] {
  return readHeadings(markdown).headings.map(({ depth, text, slug }) => ({ depth, text, slug }));
}

export function extractSections(markdown: string, cityNames: string[] = []): Section[] {
  const { headings } = readHeadings(markdown, cityNames);
  return headings.map(({ depth, text, slug, bodyStart, cityBoundary, label }, i) => ({
    depth,
    text,
    slug,
    cityHeading: cityBoundary ? label : undefined,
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

function splitByCity(markdown: string, cityNames: string[]) {
  const { headings, openFence, uncertain } = readHeadings(markdown, cityNames);
  const cities = headings.flatMap((h, i) => (h.cityBoundary ? [i] : []));
  return {
    pre: markdown.slice(0, headings[cities[0]]?.start),
    preHeadings: headings.slice(0, cities[0]),
    segments: cities.map((at, i) => {
      const h = headings[at];
      const next = cities[i + 1];
      return {
        city: h.label,
        text: markdown.slice(h.start, headings[next]?.start),
        headerLength: h.bodyStart - h.start,
        nested: headings.slice(at + 1, next),
      };
    }),
    openFence,
    uncertain,
  };
}

/**
 * Split at city boundaries in document order. Without known city names,
 * level-1 headings provide the boundaries for legacy plans.
 */
export function splitPlanByCity(markdown: string, cityNames: string[] = []): PlanSegment[] {
  const { pre, segments } = splitByCity(markdown, cityNames);
  if (segments.length === 0) return [];
  // Don't lose any content that appeared before the first city heading.
  if (pre.trim()) segments[0].text = pre + segments[0].text;
  return segments.map((s) => ({ city: s.city, text: s.text.trimEnd() }));
}

const nameCharacter = /[\p{L}\p{M}]/u;
const camelSuffix = (label: string, at: number) =>
  /\p{Lu}/u.test(label.charAt(at)) &&
  (/\p{Ll}/u.test(label.charAt(at - 1)) || /\p{Ll}/u.test(label.charAt(at + 1)));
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
      if (
        nameCharacter.test(remaining.charAt(at - 1)) ||
        (nameCharacter.test(remaining.charAt(end)) && !camelSuffix(heading, end))
      )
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
      lower.startsWith(name.toLowerCase()) &&
      (!nameCharacter.test(label.charAt(name.length)) || camelSuffix(label, name.length)),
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
 * A city's plan: every block for `city` — a trip that returns to a
 * city may have a block per visit — joined in plan order; undefined if none.
 */
export function cityBlock(planText: string, city: string, cityNames: string[]): string | undefined {
  const k = city.trim().toLowerCase();
  const blocks = splitByCity(planText, cityNames).segments.filter(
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
  for (const s of splitPlanByCity(planText, cityNames)) {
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

  const plan = splitByCity(planText, order);
  const answer = splitByCity(pasted, order);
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
  const possiblyOther = [
    ...answer.preHeadings,
    ...(first?.nested ?? []),
    ...(existing[0]?.nested ?? []),
  ];
  if (possiblyOther.some((h) => owns(h.label).some((name) => name !== mine)))
    throw new Error(`A heading could belong to another city. Review the whole trip`);
  if (
    !existing.length &&
    [...plan.preHeadings, ...plan.segments.flatMap((s) => s.nested)].some((h) =>
      owns(h.label).includes(mine),
    )
  )
    throw new Error(`A heading could already belong to ${city}. Review the whole trip`);

  const nl = /\r\n?|\n/.exec(planText || pasted)?.[0] ?? '\n';
  let block: string;
  if (first) {
    const headerLength = first.headerLength;
    block = /[\r\n]$/.test(first.text.slice(0, headerLength))
      ? first.text.slice(0, headerLength) + answer.pre + first.text.slice(headerLength)
      : first.text + (answer.pre ? nl + answer.pre : '');
  } else {
    block = `# ${city}${nl}${nl}${answer.pre}`;
  }
  const ending = /(?:(?:\r\n?|\n)[ \t]*)+$/;
  block = block.replace(ending, '');

  // Record the intended raw blocks first. Re-lexing the join catches interactions
  // across a splice, such as the previous paragraph becoming part of a Setext heading.
  const parts = plan.segments.map((s) => ({ city: s.city, text: s.text }));
  let pre = plan.pre;
  const old = existing[0];
  if (old) {
    const separator = old.text.match(ending)?.[0] ?? '';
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
  const read = splitByCity(result, order);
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
