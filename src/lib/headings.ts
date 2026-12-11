/**
 * Pure Markdown heading parsing. Used for the Plan tab's auto contents list and
 * (later) the optional deterministic "split plan into stops by heading" helper.
 * No AI, no library — just heading lines, skipping fenced code blocks.
 */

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

/**
 * Split the document into heading-delimited sections, each carrying the text
 * that follows it (up to the next heading). Fenced code is ignored for
 * heading detection but kept in bodies.
 */
export function extractSections(markdown: string): Section[] {
  const lines = markdown.split(/\r?\n/);
  const used = new Set<string>();
  const out: Section[] = [];
  let current: Section | null = null;
  let buf: string[] = [];

  let inFence = false;
  let fenceMarker = '';

  const flush = () => {
    if (current) {
      current.body = buf.join('\n').trim();
      out.push(current);
    }
    buf = [];
  };

  for (const line of lines) {
    const fence = line.match(/^\s*(```|~~~)/);
    if (fence) {
      const marker = fence[1];
      if (!inFence) {
        inFence = true;
        fenceMarker = marker;
      } else if (marker === fenceMarker) {
        inFence = false;
        fenceMarker = '';
      }
      buf.push(line);
      continue;
    }

    const m = !inFence && line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (m) {
      flush();
      const depth = m[1].length;
      const text = m[2].trim();
      current = { depth, text, slug: slugify(text, used), body: '' };
    } else {
      buf.push(line);
    }
  }
  flush();

  return out;
}

export interface PlanSegment {
  city: string;
  text: string;
}

/** Split on level-1 (`# City`) headings: what precedes them, and each block. */
function splitByH1(markdown: string) {
  const segments: PlanSegment[] = [];
  let start = 0;
  let city: string | undefined;
  let pre = markdown;
  let fenceMarker: string | undefined;
  for (const row of markdown.matchAll(/[^\n]*(?:\n|$)/g)) {
    const line = row[0].replace(/\r?\n$/, '');
    const fence = line.match(/^\s*(```|~~~)/)?.[1];
    if (fence) {
      if (!fenceMarker) fenceMarker = fence;
      else if (fenceMarker === fence) fenceMarker = undefined;
      continue;
    }
    const h1 = !fenceMarker && line.match(/^#\s+(.+?)\s*#*\s*$/);
    if (!h1) continue;
    if (city !== undefined) segments.push({ city, text: markdown.slice(start, row.index) });
    else pre = markdown.slice(0, row.index);
    city = h1[1].trim();
    start = row.index;
  }
  if (city !== undefined) segments.push({ city, text: markdown.slice(start) });
  return { pre, segments, openFence: !!fenceMarker };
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
  return segments.map((s) => ({ ...s, text: s.text.trimEnd() }));
}

const nameCharacter = /[\p{L}\p{M}\p{N}]/u;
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
  const mine = key(city);
  const legs = order.filter((name) => key(name) === mine);
  if (legs.length !== 1)
    throw new Error(legs.length ? 'This city has several visits. Review the whole trip' : 'This city is no longer on the trip');

  const plan = splitByH1(planText);
  const answer = splitByH1(pasted);
  const owns = (heading: string) => citiesNamed(heading, order).map(key);
  const existing = plan.segments.filter((s) => owns(s.city).includes(mine));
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
    const headerLength = first.text.indexOf('\n') + 1;
    block = headerLength
      ? first.text.slice(0, headerLength) + answer.pre + first.text.slice(headerLength)
      : first.text + (answer.pre ? nl + answer.pre : '');
  } else {
    block = `# ${city}${nl}${nl}${answer.pre}`;
  }
  block = block.replace(/(?:\r?\n[ \t]*)+$/, '');

  if (existing.length) {
    const old = existing[0];
    const separator = old.text.match(/(?:\r?\n[ \t]*)+$/)?.[0] ?? '';
    return plan.pre + plan.segments.map((s) => s === old ? block + separator : s.text).join('');
  }

  const later = order.slice(order.findIndex((name) => key(name) === mine) + 1).map(key);
  const after = plan.segments.findIndex((s) => {
    const owners = owns(s.city);
    return owners.length === 1 && later.includes(owners[0]);
  });
  const at = after < 0 ? plan.segments.length : after;
  const before = plan.pre + plan.segments.slice(0, at).map((s) => s.text).join('');
  const separator = !before || before.endsWith(nl + nl) ? '' : before.endsWith(nl) ? nl : nl + nl;
  return before + separator + block + nl + (after < 0 ? '' : nl) +
    plan.segments.slice(at).map((s) => s.text).join('');
}

/** Extract ATX (`#`-style) headings, ignoring anything inside fenced code. */
export function extractHeadings(markdown: string): Heading[] {
  const lines = markdown.split(/\r?\n/);
  const used = new Set<string>();
  const out: Heading[] = [];

  let inFence = false;
  let fenceMarker = '';

  for (const line of lines) {
    const fence = line.match(/^\s*(```|~~~)/);
    if (fence) {
      const marker = fence[1];
      if (!inFence) {
        inFence = true;
        fenceMarker = marker;
      } else if (marker === fenceMarker) {
        inFence = false;
        fenceMarker = '';
      }
      continue;
    }
    if (inFence) continue;

    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (m) {
      const depth = m[1].length;
      const text = m[2].trim();
      out.push({ depth, text, slug: slugify(text, used) });
    }
  }

  return out;
}
