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
function splitByH1(markdown: string): { pre: string; segments: PlanSegment[] } {
  const lines = markdown.split(/\r?\n/);
  const segments: PlanSegment[] = [];
  let current: PlanSegment | null = null;
  const pre: string[] = [];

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
    }

    const h1 = !inFence && line.match(/^#\s+(.+?)\s*#*\s*$/);
    if (h1) {
      if (current) segments.push(current);
      current = { city: h1[1].trim(), text: line };
    } else if (current) {
      current.text += `\n${line}`;
    } else {
      pre.push(line);
    }
  }
  if (current) segments.push(current);
  return { pre: pre.join('\n'), segments };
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
  if (pre.trim()) segments[0].text = `${pre}\n${segments[0].text}`;
  return segments;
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
  if (!city) return;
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
  return blocks.length ? blocks.map((s) => s.text).join('\n\n') : undefined;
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

/**
 * Put one city's plan into the trip plan: replacing that city's `# City`
 * block if there is one (see headingCity), else inserting it in itinerary
 * order (`order`: the legs' city names). The pasted text is made to start
 * with a `# City` heading for that city and no other, so the city filter and
 * stop extraction always find it. Everything pasted is this city's: words
 * before its heading go under it, and any other `#` heading in it stays as a
 * bold line — never a heading a Stop could be read from — so the plan keeps
 * one block per city and loses nothing pasted. Anything else in the plan —
 * other cities, an overview above them, a block that is no city's — is kept.
 */
export function replaceCityBlock(
  planText: string,
  city: string,
  pasted: string,
  order: string[],
): string {
  const name = city.trim();
  const { pre, segments } = splitByH1(pasted.trim());
  const [first, ...rest] = segments;
  // A heading that is not this city's own stays as words, not as a section.
  const bold = (line: string) => `**${line.replace(/^#\s+/, '').replace(/\s*#*\s*$/, '')}**`;
  const demote = (s: PlanSegment) => {
    const text = s.text.trim();
    const nl = text.indexOf('\n');
    return nl < 0 ? bold(text) : `${bold(text.slice(0, nl))}${text.slice(nl)}`;
  };
  let block = `# ${name}\n\n${pre.trim()}`;
  if (first) {
    const text = first.text.trim();
    const nl = text.indexOf('\n');
    const line = nl < 0 ? text : text.slice(0, nl);
    const body = nl < 0 ? '' : text.slice(nl + 1);
    const named = citiesNamed(first.city, order);
    const own = headingCity(first.city, order)?.toLowerCase() === name.toLowerCase();
    const head = own ? line : named.length ? `# ${name}` : `# ${name} — ${first.city}`;
    // A heading naming a city, but not as this one's, stays as a line of it.
    const moved = !own && named.length ? bold(line) : '';
    const lead = pre.trim();
    block =
      lead || moved
        ? [head, lead, moved, body.trim()].filter(Boolean).join('\n\n')
        : `${head}\n${body}`.trim();
  }
  block = [block, ...rest.map(demote)].join('\n\n').trim();

  const plan = splitByH1(planText);
  const key = (heading: string) => headingCity(heading, order)?.toLowerCase();
  const target = name.toLowerCase();
  const rank = (heading: string) => {
    const k = key(heading);
    const i = order.findIndex((c) => c.trim().toLowerCase() === k);
    return i < 0 ? Infinity : i;
  };
  const mine = order.findIndex((c) => c.trim().toLowerCase() === target);
  const out = plan.segments.filter((s) => key(s.city) !== target).map((s) => s.text.trim());
  // Where the city has a block, its answer takes the first one's place, so a
  // trip returning to a city keeps its order; a city new to the plan goes in
  // itinerary order.
  const was = plan.segments.findIndex((s) => key(s.city) === target);
  const at =
    was >= 0
      ? was
      : plan.segments
          .filter((s) => key(s.city) !== target)
          .findIndex((s) => rank(s.city) > (mine < 0 ? Infinity : mine));
  out.splice(at < 0 ? out.length : at, 0, block);
  return [plan.pre.trim(), ...out].filter(Boolean).join('\n\n') + '\n';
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
