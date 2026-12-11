import { marked } from 'marked';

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

interface Block {
  city: string;
  start: number;
  end: number;
}

/**
 * Split on level-1 (`# City`) headings outside fenced code — how plans have
 * always been read. Blocks are offsets into the original text, so a writer can
 * keep every other byte, line endings included.
 */
function splitByH1(markdown: string): { pre: string; blocks: Block[] } {
  const blocks: Block[] = [];
  let inFence = false;
  let fenceMarker = '';
  let at = 0;
  for (const raw of markdown.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    const line = raw.replace(/\r?\n$/, '');
    const fence = line.match(/^\s*(```|~~~)/);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceMarker = fence[1];
      } else if (fence[1] === fenceMarker) {
        inFence = false;
        fenceMarker = '';
      }
    }
    const h1 = !inFence && line.match(/^#\s+(.+?)\s*#*\s*$/);
    if (h1) {
      if (blocks.length) blocks[blocks.length - 1].end = at;
      blocks.push({ city: h1[1].trim(), start: at, end: markdown.length });
    }
    at += raw.length;
  }
  return { pre: markdown.slice(0, blocks[0]?.start ?? markdown.length), blocks };
}

const blockText = (markdown: string, b: Block) =>
  markdown.slice(b.start, b.end).replace(/\r\n/g, '\n').trimEnd();

/**
 * Split a plan into per-city segments on level-1 (`# City`) headings — the
 * shape the multi-city research prompt asks for (one self-contained plan per
 * city). Fenced code is ignored. Returns [] when there are no `#` headings, so
 * single-city plans render whole and unchanged.
 */
export function splitPlanByCity(markdown: string): PlanSegment[] {
  const { pre, blocks } = splitByH1(markdown);
  const segments = blocks.map((b) => ({ city: b.city, text: blockText(markdown, b) }));
  // Don't lose any content that appeared before the first city heading.
  if (segments.length && pre.trim())
    segments[0].text = pre.replace(/\r\n/g, '\n') + segments[0].text;
  return segments;
}

/**
 * Which known city a `# heading` names (longest match, so "Bologna Centrale"
 * isn't taken for "Bologna" when both are legs); undefined if none. Every
 * reader — the Plan filter, prompts, plan needs, Stop extraction and a
 * revision's scope — uses this one rule.
 */
export function cityOfHeading(heading: string, cityNames: string[]): string | undefined {
  const t = heading.toLowerCase();
  let best: string | undefined;
  for (const c of cityNames) {
    const name = c.trim();
    if (name && t.includes(name.toLowerCase()) && (!best || name.length > best.length)) best = name;
  }
  return best;
}

const key = (name: string) => name.trim().toLowerCase();

/**
 * A city's plan: every `# City` block for `city` — a trip that returns to a
 * city may have a block per visit — joined in plan order; undefined if none.
 */
export function cityBlock(planText: string, city: string, cityNames: string[]): string | undefined {
  const blocks = splitByH1(planText).blocks.filter(
    (b) => key(cityOfHeading(b.city, cityNames) ?? '') === key(city),
  );
  return blocks.length ? blocks.map((b) => blockText(planText, b)).join('\n\n') : undefined;
}

/**
 * A plan read city by city: each city once, with all its blocks, in the order
 * the cities first appear. A block with no known city stands on its own.
 */
export function plansByCity(planText: string, cityNames: string[]): PlanSegment[] {
  const out: PlanSegment[] = [];
  for (const s of splitPlanByCity(planText)) {
    const city = cityOfHeading(s.city, cityNames) ?? s.city;
    const had = out.find((o) => key(o.city) === key(city));
    if (had) had.text = `${had.text}\n\n${s.text}`;
    else out.push({ city, text: s.text });
  }
  return out;
}

/** Every trip city a line names; a name inside a longer one ("Nice" in "Venice") is the longer. */
function citiesIn(line: string, cityNames: string[]): string[] {
  let rest = line.toLowerCase();
  const out: string[] = [];
  for (const name of [...new Set(cityNames.map(key).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  )) {
    if (!rest.includes(name)) continue;
    out.push(name);
    rest = rest.split(name).join(' ');
  }
  return out;
}

/**
 * Lines that could show as a heading however the Markdown is rendered: `#`
 * lines, also inside quotes, lists or code; `<h1>`–`<h6>`; and every line of
 * a paragraph underlined with `===` or `---`. Generous on purpose — a writer
 * that is unsure refuses.
 */
function possibleHeadings(markdown: string): string[] {
  const lines = markdown.split(/\r?\n/);
  const out = new Set<number>();
  lines.forEach((line, i) => {
    if (/^[\s>]*(?:(?:[-*+]|\d+[.)])[\s>]+)*#/.test(line) || /<h[1-6]\b/i.test(line)) out.add(i);
    if (i && /^[\s>]*(?:=+|-+)[ \t]*$/.test(line))
      for (let j = i - 1; j >= 0 && lines[j].trim(); j -= 1) out.add(j);
  });
  return [...out].map((i) => lines[i]);
}

/** The renderer shows exactly the level-1 headings the plan is read by. */
function readsAsRendered(markdown: string): boolean {
  const read = splitByH1(markdown).blocks.map((b) => b.city);
  const shown: string[] = [];
  let html = false;
  marked.walkTokens(marked.lexer(markdown), (t) => {
    if (t.type === 'heading' && t.depth === 1) shown.push(t.text.trim());
    if (t.type === 'html' && /<h1\b/i.test(t.raw)) html = true;
  });
  return !html && shown.length === read.length && shown.every((s, i) => s === read[i]);
}

/** Raw HTML can open a tag that wraps or hides the blocks after it. */
function hasHtml(markdown: string): boolean {
  let html = false;
  marked.walkTokens(marked.lexer(markdown), (t) => {
    if (t.type === 'html') html = true;
  });
  return html;
}

/** The page as it shows, cut where each level-1 heading starts: before the first, then one per heading. */
function shownBlocks(markdown: string): string[] {
  const html = marked.parse(markdown, { async: false }) as string;
  const parts = html.split(/(?=<h1>)/);
  return html.startsWith('<h1>') ? ['', ...parts] : parts;
}

const ENTITY: Record<string, string> = {
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  amp: '&',
};

/** Each heading's text as the page shows it (emphasis, entities, image text), or null if unsure. */
function shownHeadings(html: string): string[] | null {
  const texts = [...html.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/g)].map((m) =>
    m[1]
      .replace(/<img\b[^>]*\balt="([^"]*)"[^>]*>/g, ' $1 ')
      .replace(/<[^>]+>/g, '')
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&(lt|gt|quot|apos|nbsp|amp);/g, (_, n: string) => ENTITY[n]),
  );
  return texts.some((t) => /&[A-Za-z][A-Za-z0-9]*;/.test(t)) ? null : texts;
}

/**
 * Put one city's plan into the trip plan without touching any other byte:
 * replace that city's one `# City` block, or insert one in itinerary order
 * when it has none. Plans are still READ generously (cityOfHeading); this
 * WRITE refuses — and the caller keeps the draft — unless it can show the
 * change is the city's alone:
 * - the city is on one leg and has at most one block;
 * - the renderer and the reader agree on every level-1 heading, before and after;
 * - nothing that could show as a heading, in the block replaced or the
 *   answer, names another trip city, read raw or as the page shows it;
 * - neither holds raw HTML, which could wrap or hide the blocks after it;
 * - the answer has at most one `# heading`, and it names this city;
 * - read again, the result is the old blocks with only this one replaced or added,
 *   and every other part of the page shows exactly as before (a link
 *   definition can reach across blocks).
 * Words before the answer's heading move under it; a headingless answer gets
 * `# City`.
 */
export function replaceCityBlock(
  planText: string,
  city: string,
  pasted: string,
  order: string[],
): string {
  const mine = key(city);
  if (!pasted.trim()) throw new Error('Paste a city plan before applying');
  const legs = order.filter((name) => key(name) === mine).length;
  if (legs !== 1)
    throw new Error(
      legs
        ? 'This city has several visits. Review the whole trip'
        : 'This city is no longer on the trip',
    );
  const owner = (heading: string) => key(cityOfHeading(heading, order) ?? '');
  const plan = splitByH1(planText);
  const answer = splitByH1(pasted);
  const own = plan.blocks.filter((b) => owner(b.city) === mine);
  if (own.length > 1)
    throw new Error(`${city} has more than one block in this plan. Review the whole trip`);
  const [heading] = answer.blocks;
  if (answer.blocks.length > 1 || (heading && owner(heading.city) !== mine))
    throw new Error(`Use one heading for ${city}, or review the whole trip`);
  if (!readsAsRendered(planText) || !readsAsRendered(pasted))
    throw new Error('A city heading here may not read as it shows. Review the whole trip');
  const old = own[0];
  const removed = old ? planText.slice(old.start, old.end) : '';
  if (
    [...possibleHeadings(removed), ...possibleHeadings(pasted)].some((line) =>
      citiesIn(line, order).some((name) => name !== mine),
    )
  )
    throw new Error('A heading could belong to another city. Review the whole trip');
  if (hasHtml(removed) || hasHtml(pasted))
    throw new Error('HTML in this city’s plan could change how others show. Review the whole trip');

  const nl = /\r\n|\n/.exec(planText || pasted)?.[0] ?? '\n';
  let block = `# ${city.trim()}${nl}${nl}${pasted}`;
  if (heading) {
    const lineEnd = pasted.indexOf('\n', heading.start) + 1 || pasted.length;
    const line = pasted.slice(heading.start, lineEnd);
    block = (/\n$/.test(line) ? line : line + nl) + answer.pre + pasted.slice(lineEnd);
  }
  block = block.replace(/(?:\r?\n[ \t]*)+$/, '');

  const parts = plan.blocks.map((b) => planText.slice(b.start, b.end));
  let pre = plan.pre;
  let at = old ? plan.blocks.indexOf(old) : -1;
  if (old) {
    parts[at] = block + (removed.match(/(?:\r?\n[ \t]*)*$/)?.[0] ?? '');
  } else {
    // The k-th block of a city is its k-th visit; insert before the first later visit.
    const position = new Map<string, number>();
    const visit = plan.blocks.map((b) => {
      const k = owner(b.city);
      const legsOf = order.flatMap((name, i) => (key(name) === k ? [i] : []));
      const n = position.get(k) ?? 0;
      position.set(k, n + 1);
      return legsOf.length ? legsOf[Math.min(n, legsOf.length - 1)] : Infinity;
    });
    const me = order.findIndex((name) => key(name) === mine);
    const next = visit.findIndex((i) => i > me);
    at = next < 0 ? parts.length : next;
    const before = at ? parts[at - 1] : pre;
    const gap = !before || before.endsWith(nl + nl) ? '' : before.endsWith(nl) ? nl : nl + nl;
    if (at) parts[at - 1] += gap;
    else pre += gap;
    parts.splice(at, 0, block + (next < 0 ? nl : nl + nl));
  }
  const result = pre + parts.join('');
  const read = splitByH1(result);
  if (
    !readsAsRendered(result) ||
    read.pre !== pre ||
    read.blocks.length !== parts.length ||
    read.blocks.some((b, i) => result.slice(b.start, b.end) !== parts[i])
  )
    throw new Error(
      'This answer would change where another block starts or ends. Review the whole trip',
    );
  const before = shownBlocks(planText);
  const after = shownBlocks(result);
  const others = (shown: string[]) => shown.filter((_, i) => i !== at + 1);
  const kept = old ? others(before) : before;
  if (after.length !== kept.length + 1 || others(after).some((html, i) => html !== kept[i]))
    throw new Error(
      'This answer would change how another part of the plan shows. Review the whole trip',
    );
  const shown = [...(old ? [before[at + 1]] : []), after[at + 1]].map(shownHeadings);
  if (shown.some((texts) => !texts))
    throw new Error('A city heading here may not read as it shows. Review the whole trip');
  if (shown.flat().some((text) => citiesIn(text!, order).some((name) => name !== mine)))
    throw new Error('A heading could belong to another city. Review the whole trip');
  return result;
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
