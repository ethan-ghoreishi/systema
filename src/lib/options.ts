import type { Opportunity, TripOption } from './db';
import { MODE_DEFAULTS } from './readiness';
import { isIsoDay, wallParts } from './tz';
import type { MeasuredCost } from './insights';
import { currencyForCountry } from './currencies';
import { parseMoney, MONEY_HINT } from './money';
import { newId } from './ids';

/**
 * Comparing realistic ways to make a trip, without holding them in your head.
 *
 * The Cheap-Trip Finder already answers "which trips are cheap and when is it
 * light?" — it ranks on true cost per usable hour, meaning between 08:00 and
 * 20:00 local rather than daylight as such. None of that is
 * recomputed here. What it cannot know is you: what getting to Stansted has
 * actually cost you, what you actually pay for a hotel night, what a transfer
 * in that city came to last time. So this module takes the finder's figure and
 * **re-prices the few inputs the ledger has measured**, names the assumptions
 * it had to leave standing, and says the difference in plain words.
 *
 * Pure: every function takes data and returns data.
 */

// The finder's own cost assumptions, from tripfinder/engine.py — the values a
// re-priced figure is measured against, and the fallback when a search did not
// say. A search's own `.config.json` carries the two that are configurable
// (`dest_transfer_pp`, `hotel_per_night`) plus how many travellers it priced
// for; those are read at import and kept on the option, so a re-priced figure
// is measured against the run it came from rather than against these.
// ponytail: the per-airport origin transfers are hard-coded in engine.py, not
// in the config, so they stay mirrored here. If they drift, the adjustment
// reads slightly off and the stated assumption is the giveaway; putting them in
// the config (and so in the hand-off) would be the fix.
export const FINDER_ORIGIN_TRANSFER_PP: Record<string, number> = {
  LHR: 6,
  LGW: 8,
  LCY: 4,
  STN: 9.5,
  LTN: 9,
  SEN: 11,
};
export const FINDER_DEFAULT_TRANSFER_PP = 8;
export const FINDER_DEST_TRANSFER_PP = 12;
export const FINDER_HOTEL_PER_NIGHT = 60;
/** For the whole party: bag storage on a hotel-less city day, and one eSIM. */
export const FINDER_BAG_STORAGE_PER_DAY = 6;
export const FINDER_ESIM_PER_TRIP = 3;
/** For the party, when the London departure is before 06:30 (no train that early). */
export const FINDER_EARLY_DEP_PENALTY = 25;
export const FINDER_EARLY_DEP_BEFORE = '06:30';

/** A fare older than this is a guess, not a price. */
export const STALE_FARE_DAYS = 14;

/** What one search actually priced for, read from the `.config.json` beside it. */
export interface FinderAssumptions {
  travellers?: number;
  destTransferPP?: number;
  hotelPerNight?: number;
  bagStoragePerDay?: number;
  esimPerTrip?: number;
  earlyDepPenalty?: number;
}

/**
 * The results file a search's settings say they wrote (`csv_path`), as a file
 * name in lower case — how a settings file is matched to its own table and
 * never to another search's. Undefined where it does not say.
 */
export function finderConfigTable(text: string): string | null | undefined {
  try {
    const config = JSON.parse(text);
    if (!config || !Object.hasOwn(config, 'csv_path')) return undefined;
    const path = config.csv_path;
    return typeof path === 'string' && path.trim()
      ? path.trim().split(/[\\/]/).at(-1)!.toLowerCase() || null
      : null;
  } catch {
    return undefined;
  }
}

/** A party size that can be priced for: a whole number of people, at least one. */
export const partyOf = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1 ? v : undefined;

/**
 * Read a search's `<name>.config.json`. Only the figures that decide a
 * re-priced total are taken; the rest of the run's settings are the finder's
 * business. A figure it leaves out is the usual allowance; one it gives that
 * cannot be a price (negative, not a number) makes the file unreadable, never
 * a silent fall back to the allowance for that line alone.
 */
export function parseFinderConfig(text: string): FinderAssumptions | null {
  let cfg: Record<string, unknown>;
  try {
    cfg = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return null;
  if ('csv_path' in cfg && !(typeof cfg.csv_path === 'string' && finderConfigTable(text)))
    return null;
  let bad = false;
  const n = (v: unknown) => {
    if (v === undefined || v === null) return undefined;
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return v;
    bad = true;
    return undefined;
  };
  // The finder itself refuses fewer than one traveller: a figure 'per person'
  // for nobody, or for 2.5 people, is no party to price for.
  if (cfg.travellers != null && partyOf(cfg.travellers) === undefined) return null;
  const out: FinderAssumptions = {
    travellers: partyOf(cfg.travellers),
    destTransferPP: n(cfg.dest_transfer_pp),
    hotelPerNight: n(cfg.hotel_per_night),
    bagStoragePerDay: n(cfg.bag_storage_per_day),
    esimPerTrip: n(cfg.esim_per_trip),
    earlyDepPenalty: n(cfg.early_dep_penalty),
  };
  return !bad && Object.values(out).some((v) => v !== undefined) ? out : null;
}

/**
 * Which of the settings files picked with a results table are that table's:
 * the one whose `csv_path` names it, or — where a file says nothing of its
 * table — the one named `<table>.config.json`. A file that says it wrote
 * another table is that table's, whatever it is called; two that both claim
 * this one leave it unclear which run priced it ('ambiguous').
 */
export function finderConfigFor(
  table: string,
  configs: { name: string; text: string }[],
): { text: string } | 'ambiguous' | null {
  const file = table.toLowerCase();
  const stem = file.replace(/\.csv$/i, '');
  const mine = configs.filter((c) => {
    const says = finderConfigTable(c.text);
    return says !== undefined ? says === file : c.name.toLowerCase() === `${stem}.config.json`;
  });
  if (mine.length > 1) return 'ambiguous';
  return mine[0] ? { text: mine[0].text } : null;
}

/**
 * An imported link, if it is an ordinary web address. A CSV is just a file —
 * it can say anything, including `javascript:`, and these end up behind a tap.
 * Checked again where they are rendered: rows restored from a backup or merged
 * from the NAS never passed through an import.
 */
export function safeLink(url: string | undefined): string | undefined {
  if (!url?.trim()) return undefined;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined;
  } catch {
    return undefined;
  }
}

/** What an address states in plain words about the flight it is for. */
export interface LinkFacts {
  from: string;
  to: string;
  /** 'YYYY-MM-DD', where it says one. */
  date?: string;
  /** Into a London airport from elsewhere: the flight home, not the one out. */
  home?: true;
}

/** The airports a trip leaves from and comes home to. */
export const LONDON_AIRPORTS = new Set(['STN', 'LTN', 'LGW', 'LHR', 'LCY', 'SEN']);

/**
 * The airports and date written out in a flight-search address — the kind the
 * finder makes, and Google Flights takes: `q=Flights from STN to FAO on
 * 2027-03-12`. Only those words are read. Nothing is fetched, and an address
 * that says it in a code of its own (most of them do) says nothing here: the
 * link is kept as it is, and the rest is the traveller's to add.
 */
export function flightLinkFacts(link: string | undefined): LinkFacts | null {
  const safe = safeLink(link);
  if (!safe) return null;
  const u = new URL(safe);
  if (!/(?:^|\.)google\.[a-z.]+$/.test(u.hostname) || !u.pathname.startsWith('/travel/flights'))
    return null;
  const q = u.searchParams.get('q') ?? '';
  const from = q.match(/\bfrom ([A-Z]{3})\b/)?.[1];
  const to = q.match(/\bto ([A-Z]{3})\b/)?.[1];
  const date = q.match(/\bon (\d{4}-\d{2}-\d{2})\b/)?.[1];
  if (!from || !to || from === to) return null;
  return {
    from,
    to,
    ...(isIsoDay(date) ? { date } : {}),
    ...(LONDON_AIRPORTS.has(to) && !LONDON_AIRPORTS.has(from) ? { home: true as const } : {}),
  };
}

// ---- Reading the finder's CSV ----

const TAB_IN_CELL =
  'That table has a tab inside a cell, so its columns cannot be told apart. Pick the .csv file the search saved.';
/** The line a notebook puts under a table it shows: not a row of it. */
const CAPTION = /^\d+ rows? [×x] \d+ columns?$/;

/**
 * JupyterLab's Tab view of a saved results file shows each line of the file
 * whole, so a copy of it is a TAB before the header line and a row number and
 * a TAB before every other line — each line of a note that runs over several
 * lines included. Without those it is the saved file, line for line, and is
 * read as the file is. null when the text is not that shape. A line that has
 * lost its number, or any other TAB, is refused: never guessed at, never stored.
 */
function fromTabView(src: string): string | null {
  const lines = src.split('\n');
  const at = lines.findIndex((l) => l.trim());
  if (at < 0 || !/^\t[^\t]+$/.test(lines[at])) return null;
  const file = lines.slice(at, lines.findLastIndex((line) => line !== '') + 1).map((line, i) => {
    if (i === 0) return line.slice(1);
    const number = /^\d+\t/.exec(line);
    if (!number)
      throw new OptionParseError(
        `Line ${at + i + 1} of that copy has no row number in front of it, so it cannot be told which row it belongs to. Pick the .csv file the search saved.`,
      );
    return line.slice(number[0].length);
  });
  if (file.some((line) => line.includes('\t'))) throw new OptionParseError(TAB_IN_CELL);
  return '\n'.repeat(at) + file.join('\n') + '\n';
}

/**
 * Read a saved delimited table, including cells framed by quotes. The raw
 * numbered clipboard view has its own row boundary and bypasses quoting.
 */
function tableRows(
  src: string,
  delimiter: string,
  numberedCsv = false,
): { rows: string[][]; tabs: number } {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let closedQuote = false;
  let fresh = true; // nothing of this cell read yet
  let tabs = 0;
  const endCell = () => {
    row.push(cell.trim());
    cell = '';
    closedQuote = false;
    fresh = true;
  };
  let line = 1;
  let start = 1;
  const endRow = () => {
    endCell();
    if (numberedCsv && rows.length && row.length !== rows[0].length)
      throw new OptionParseError(
        `Line ${start} of that copy has ${row.length} cells; the header has ${rows[0].length}. Pick the .csv file the search saved.`,
      );
    if (!numberedCsv || rows.length || row.some(Boolean)) rows.push(row);
    row = [];
    start = line + 1;
  };
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '\t' && delimiter !== '\t') {
      tabs += 1;
      cell += ch;
      fresh = false;
    } else if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
        closedQuote = true;
      } else cell += ch;
    } else if (ch === '"' && fresh) {
      quoted = true;
      fresh = false;
    } else if (ch === delimiter) endCell();
    else if (ch === '\n') {
      endRow();
    } else {
      if (numberedCsv && (closedQuote || ch === '"'))
        throw new OptionParseError(
          `Line ${line} of that copy has an invalid quoted cell. Pick the .csv file the search saved.`,
        );
      cell += ch;
      fresh = false;
    }
    if (ch === '\n') line += 1;
  }
  if (quoted) {
    const reason = numberedCsv
      ? `Line ${start} of that copy starts a quoted cell that never closes.`
      : 'A quotation mark in that table is never closed, so its rows cannot be told apart.';
    throw new OptionParseError(`${reason} Pick the .csv file the search saved instead.`);
  }
  if (cell || row.length || !src.endsWith('\n')) endRow();
  return { rows: numberedCsv ? rows : rows.filter((r) => r.some((c) => c)), tabs };
}

/** What a notebook shows for nothing. */
const blankCell = (v: string | undefined) =>
  !v || /^(?:nan|none|nat|<na>|null)$/i.test(v) ? undefined : v;

/**
 * The columns this reads, by the names the finder writes. A heading typed or
 * re-saved as 'Out Date' or 'out  date' is the same column; two headings that
 * are the same column are a table that cannot say which one it means.
 */
const COLUMNS = [
  'City',
  'Country',
  'Out date',
  'Back date',
  'Trip',
  '£/usable h',
  'True £pp',
  'Fare £pp',
  'Status',
  'Usable h',
  'Ground',
  'Cities',
  'Overnight',
  'Paid nights',
  'Out',
  'Out flights',
  'Out £pp',
  'Back',
  'Back flights',
  'Back £pp',
  'Out link',
  'Back link',
  'Checked',
  'Notes',
  'In',
  'Fits',
  'Price',
  'Calendar £pp',
];
const fold = (c: string) => c.trim().replace(/\s+/g, ' ').toLowerCase();
const COLUMN = new Map(COLUMNS.map((c) => [fold(c), c]));
/** A heading as the column it names, where it names one this reads. */
const column = (c: string) => COLUMN.get(fold(c)) ?? c;

const isHeader = (r: string[]) => {
  const names = r.map(column);
  return names.includes('City') && names.includes('Out date');
};

/** Every column a search writes into its results, in the order it writes them. */
const RESULT_COLUMNS = COLUMNS.slice(0, COLUMNS.indexOf('Notes') + 1);

/**
 * JupyterLab's Comma view, copied: a TAB-led header, then a row number, a TAB
 * and the cells' literal text on every line. A TAB inside a cell looks just
 * like the TAB between two cells, so a row is taken only at the header's full
 * width and with the time the search checked it in the Checked column. The
 * search writes that time on every result, so a shifted row is refused rather
 * than stored. A plain TAB copy, with no TAB before its header, is read as
 * before (finderTable).
 */
function numberedTsv(src: string): string[][] | undefined {
  const lines = src.split('\n');
  const at = lines.findIndex((line) => line.startsWith('\t') && isHeader(line.split('\t')));
  if (at < 0) return;
  const head = lines[at].split('\t').map((cell) => cell.trim()).slice(1);
  const checked = head.findIndex((c) => column(c) === 'Checked');
  const rows = lines.slice(at + 1, lines.findLastIndex((line) => !!line.trim()) + 1);
  const body: string[][] = [];
  for (const [i, line] of rows.entries()) {
    const caption = /^(\d+) rows? [×x] (\d+) columns?$/.exec(line.trim());
    if (i === rows.length - 1 && caption && +caption[1] === i && +caption[2] === head.length)
      continue;
    const number = /^\d+\t/.exec(line);
    if (!number) {
      throw new OptionParseError(
        `Line ${at + i + 2} of that copy has no row number. Pick the .csv file the search saved, or copy it from JupyterLab’s Tab view.`,
      );
    }
    const cells = line.slice(number[0].length).split('\t').map((cell) => cell.trim());
    if (cells.length !== head.length)
      throw new OptionParseError(
        `Line ${at + i + 2} of that copy has ${cells.length} cells; the header has ${head.length}. Pick the .csv file the search saved, or copy it from JupyterLab’s Tab view.`,
      );
    if (checked >= 0 && !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(cells[checked]))
      throw new OptionParseError(
        `Line ${at + i + 2} of that copy has “${cells[checked]}” where the search writes the time it Checked the fares, so a cell may hold a TAB. Pick the .csv file the search saved, or copy it from JupyterLab’s Tab view.`,
      );
    body.push(cells);
  }
  return [head, ...body];
}

/**
 * The table and its header, as cells under the columns they belong to.
 *
 * The same results arrive two ways: as the file a search saves (commas), and
 * as the table copied out of a notebook or a spreadsheet (tabs). Copied from a
 * notebook it also has a row number in front of every row and — because that
 * column's heading is blank, and a browser drops it — nothing above it. Read
 * by position, every value then sits one column too far left, and a fare is
 * somebody's daylight. So the row length has to say which it is; where it
 * can't, the table is refused rather than guessed at.
 */
function finderTable(text: string): { head: string[]; body: string[][] } {
  const pasted = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const file = fromTabView(pasted);
  const numbered = file == null ? numberedTsv(pasted) : undefined;
  let [head, ...body]: [string[]?, ...string[][]] = numbered ?? [];
  for (const delimiter of file == null ? ['\t', ','] : [',']) {
    if (head) break;
    const { rows, tabs } = tableRows(file ?? pasted, delimiter, file != null);
    const at = rows.findIndex(isHeader);
    if (at < 0) continue;
    // Read with commas, a TAB is never the file's: refused, never stored.
    if (tabs) throw new OptionParseError(TAB_IN_CELL);
    head = rows[at];
    body = rows.slice(at + 1);
    break;
  }
  if (!head)
    throw new OptionParseError(
      'That does not look like a Cheap-Trip Finder table. Paste the table including its header row (City, Country, Out date…), or pick the .csv file the search saved.',
    );
  const written = head;
  head = head.map(column);
  if (head.some((c) => /^(?:\.{3}|…)$/.test(c)))
    throw new OptionParseError(
      'That copy left columns out: the notebook hides some of a wide table behind “…”. Pick the .csv file the search saved, which has them all.',
    );
  const named = head.filter(Boolean);
  const twice = named.find((c, i) => named.indexOf(c) !== i);
  if (twice) {
    const as = [...new Set(written.filter((c, i) => head![i] === twice))];
    throw new OptionParseError(
      `That table has two columns called “${twice}”${as.length > 1 ? ` (written ${as.map((c) => `“${c}”`).join(' and ')})` : ''}, so it cannot be told which is meant. Pick the .csv file the search saved.`,
    );
  }
  // A numbered view shows a header and rows cut to the same width as a whole
  // table, so one is read only with every column a search writes.
  if ((numbered || file != null) && head.includes('Out') && head.includes('Back')) {
    const missing = RESULT_COLUMNS.filter((c) => !head!.includes(c));
    if (missing.length)
      throw new OptionParseError(
        `That copy has no ${missing.map((c) => `“${c}”`).join(', ')} column${missing.length > 1 ? 's' : ''}, so its rows may be cut short. Pick the .csv file the search saved, or copy the whole table.`,
      );
  }
  // A notebook's caption under the table ("3 rows × 24 columns") is not a
  // row of it. Anything else is, and has to line up (see parseFinderCsv).
  if (!numbered && file == null)
    body = body.filter((r) => !(r.filter(Boolean).length === 1 && CAPTION.test(r.find(Boolean)!)));
  const width = head.length;
  const startsWithNumber = (r: string[]) => /^\d+$/.test(r[0]);
  if (!numbered && body.some((r) => r.length === width + 1)) {
    if (!body.every((r) => startsWithNumber(r) && r.length <= width + 1))
      throw new OptionParseError(
        'The rows of that table are not all as wide as its header, so its columns cannot be lined up. Pick the .csv file the search saved.',
      );
    body = body.map((r) => r.slice(1));
  }
  const city = head.indexOf('City');
  for (const [i, r] of body.entries())
    if (r.length > width || (!numbered && city === 0 && startsWithNumber(r)))
      throw new OptionParseError(
        `Row ${i + 1} of that table does not line up with its header. Pick the .csv file the search saved.`,
      );
  return { head, body };
}

/** An hours or nights figure: '19.2', '19,2'. Never read by dropping its separator. */
const num = (v: string | undefined): number | undefined =>
  v ? (parseMoney(v) ?? undefined) : undefined;

/** A time of day as it reads on a ticket: 00:00 to 23:59. */
const CLOCK = /^(?:[01]?\d|2[0-3]):[0-5]\d$/;

/** 'STN→NTE 06:00→08:25' or 'TNG→BCN→LHR 07:30→20:05 (via BCN 8h25)'. */
function parseLeg(v: string): {
  route: string[];
  dep?: string;
  arr?: string;
  arrDay?: number;
} {
  const m = v.match(/^([A-Z]{3}(?:→[A-Z]{3})+)\s+(\d{1,2}:\d{2})→(\d{1,2}:\d{2})(\+\d)?/);
  if (!m) return { route: [] };
  // 29:90 is not a time anything leaves at: refused, never carried into a trip.
  for (const t of [m[2], m[3]])
    if (!CLOCK.test(t))
      throw new OptionParseError(
        `“${v}”: ${t} is not a time of day. The search writes 06:00; pick the .csv file it saved.`,
      );
  return {
    route: m[1].split('→'),
    dep: m[2].padStart(5, '0'),
    arr: m[3].padStart(5, '0'),
    ...(m[4] ? { arrDay: Number(m[4].slice(1)) } : {}),
  };
}

/** 'Hotel ×1' / '4 · back via BCN, …' — the leading number is the stopover scenario. */
function parseScenario(overnight: string): number | undefined {
  const m = overnight.match(/^([1-4])\s*·/);
  return m ? Number(m[1]) : undefined;
}

/** 'TNG 10h + BCN* 8h' → 2. '—' → 0. How many places the trip is costed for. */
export function cityCount(cities: string | undefined): number {
  if (!cities || cities.trim() === '—') return 0;
  return cities.split('+').filter((s) => s.trim()).length;
}

export interface ParsedRow {
  city: string;
  country?: string;
  option: TripOption;
  /** The finder's budget verdict, e.g. 'OK' or 'OVER +£12'. Informational. */
  status?: string;
  notes?: string;
}

export class OptionParseError extends Error {}

export interface ParsedSearch {
  rows: ParsedRow[];
  /** Rows that named a trip but had no flights to make it with. */
  skipped: number;
  /** The run's own cost assumptions, where its `.config.json` came too. */
  assumptions?: FinderAssumptions;
}

/**
 * Read Cheap-Trip Finder rows — the saved `.csv`, or the same table copied out
 * of a notebook or a spreadsheet, header and all. The header is required:
 * guessing at unlabelled columns is how a fare ends up in the daylight column.
 *
 * A search writes more than one table. The price map (`…_price_map.csv`) and
 * the older calendar exports have the same first four columns as the results,
 * so a header test alone reads them as a hundred destinations with no flights
 * and no fares. A real results row says which airports, at what time — so that
 * is what is required, of the table and of each row.
 */
export function parseFinderCsv(text: string): ParsedSearch {
  const { head, body } = finderTable(text);
  if (!head.includes('Out'))
    throw new OptionParseError(
      head.some((c) => c === 'Fits' || c === 'Price' || c === 'Calendar £pp')
        ? 'That is the search’s price map — the fares it found while looking, not the trips it worked out. Pick the file of the same name without "_price_map", which has the flights and times in it.'
        : 'That table has no flights in it, so there is nothing to compare. Pick the search’s own results .csv (its header runs "…Out,Out flights,Out £pp,Back…").',
    );
  if (!head.includes('Back'))
    throw new OptionParseError(
      head.includes('In')
        ? 'That is an older search format, from before the results table settled. Run the search again to get a table this can read.'
        : 'That table has no “Back” column, so there is no way home in it. Pick the search’s own results .csv.',
    );
  const at = (r: string[], name: string) => {
    const i = head.indexOf(name);
    return i < 0 ? undefined : blankCell(r[i]);
  };
  const out: ParsedRow[] = [];
  let skipped = 0;
  for (const [i, r] of body.entries()) {
    const city = at(r, 'City');
    const outDate = at(r, 'Out date');
    // A row cut short, or a stray line, is refused: never dropped unseen.
    if (!city || !outDate)
      throw new OptionParseError(
        `Row ${i + 1} of that table${city ? ` (${city})` : ''} has no ${city ? 'outbound date' : 'city'}, so it is not a whole trip. Pick the .csv file the search saved.`,
      );
    // A return day the table leaves blank is not known: never the outbound's.
    const backDate = at(r, 'Back date') ?? '';
    for (const d of [outDate, backDate].filter(Boolean))
      // A calendar day that exists: 2027-02-30 is a typing mistake, not the 2nd of March.
      if (!isIsoDay(d))
        throw new OptionParseError(
          `${city}: “${d}” is not a date this can read. The search writes 2027-03-12; a spreadsheet may have changed it. Pick the .csv file the search saved.`,
        );
    const o = parseLeg(at(r, 'Out') ?? '');
    const b = parseLeg(at(r, 'Back') ?? '');
    // No flights either way is a search that did not finish for this trip, not
    // a trip you could take: importing it makes a destination you cannot act on.
    if (!o.route.length || !b.route.length) {
      skipped += 1;
      continue;
    }
    for (const field of ['Out £pp', 'Back £pp', 'Fare £pp', 'True £pp']) {
      const value = at(r, field);
      if (value && parseMoney(value) == null)
        throw new OptionParseError(`${city}: ${field} is invalid or ambiguous. ${MONEY_HINT}`);
    }
    const overnight = at(r, 'Overnight') ?? '';
    const option: TripOption = {
      id: newId(),
      outDate,
      backDate,
      outRoute: o.route,
      backRoute: b.route,
      outDep: o.dep,
      outArr: o.arr,
      backDep: b.dep,
      backArr: b.arr,
      ...(o.arrDay ? { outArrDay: o.arrDay } : {}),
      ...(b.arrDay ? { backArrDay: b.arrDay } : {}),
      outFlights: at(r, 'Out flights'),
      backFlights: at(r, 'Back flights'),
      outFarePP: num(at(r, 'Out £pp')),
      backFarePP: num(at(r, 'Back £pp')),
      finderFarePP: num(at(r, 'Fare £pp')),
      finderPP: num(at(r, 'True £pp')),
      usableH: num(at(r, 'Usable h')),
      groundH: parseGroundHours(at(r, 'Ground')),
      cities: at(r, 'Cities'),
      overnight: overnight || undefined,
      paidNights: num(at(r, 'Paid nights')),
      ...(parseScenario(overnight) ? { scenario: parseScenario(overnight) } : {}),
      checked: at(r, 'Checked'),
      outLink: safeLink(at(r, 'Out link')),
      backLink: safeLink(at(r, 'Back link')),
    };
    out.push({
      city,
      country: at(r, 'Country'),
      option,
      status: at(r, 'Status'),
      notes: at(r, 'Notes'),
    });
  }
  if (!out.length)
    throw new OptionParseError(
      skipped
        ? `That table has ${skipped} trip${skipped === 1 ? '' : 's'} in it but no flights for any of them — the search had not found fares yet. Run it again, or pick a finished search.`
        : 'No trips found in that table. Check it has at least one row under the header.',
    );
  return { rows: out, skipped };
}

/** '32h40' → 32.67. */
export function parseGroundHours(v: string | undefined): number | undefined {
  const m = v?.match(/^(\d+)h(\d{2})?$/);
  if (!m) return num(v);
  return Math.round((Number(m[1]) + Number(m[2] ?? 0) / 60) * 100) / 100;
}

// ---- Hard constraints ----

/**
 * Reasons an option cannot work at all, as sentences. The finder's own rows
 * clear these by construction; a typed or edited option may not. Being over
 * the search's budget is not here: that is a fact to weigh, not a refusal.
 */
export function blockers(o: TripOption): string[] {
  const out: string[] = [];
  // Read nowhere as a day (see isIsoDay), so nothing about it can be checked.
  if ([o.outDate, o.backDate].some((d) => d && !isIsoDay(d)))
    out.push('A date here is not a real day. Check it in Edit.');
  const reversed = isIsoDay(o.backDate) && isIsoDay(o.outDate) && o.backDate < o.outDate;
  if (reversed) out.push('The return is dated before the outbound.');
  if (o.groundH != null && o.groundH <= 0) out.push('There is no time on the ground.');
  // The actual days: an outbound landing after midnight (+1) is on the next
  // one, and a return that same morning before it has nothing to leave from.
  // Each clock is local to its own airport, so the two are read against each
  // other only where they share one; between two airports (an open jaw) a
  // clock gap smaller than their zones can differ by says nothing either way.
  const lands = dated(o.outDate, o.outArr, o.outArrDay);
  const leaves = dated(o.backDate, o.backDep);
  const [landAt, leaveFrom] = [o.outRoute.at(-1), o.backRoute[0]];
  if (!reversed && lands != null && leaves != null) {
    const gap = (leaves - lands) / 3_600_000;
    if (!landAt || !leaveFrom) {
      if (gap <= ZONE_SPREAD_H)
        out.push('Check the airports and local times before choosing this connection.');
    } else if (landAt === leaveFrom) {
      if (gap <= 0) out.push('You would leave before you land.');
    } else if (gap <= ZONE_SPREAD_H)
      out.push(
        `You land at ${landAt} and leave from ${leaveFrom}, each time local to its airport: under ${ZONE_SPREAD_H} hours apart on the clock, the return may leave before you land. Check both times.`,
      );
  }
  return out;
}

// shortcut: no airport zone table, so two airports' clocks are assumed within
// 5 hours of each other (Atlantic to the Gulf); add zones if searches go wider.
const ZONE_SPREAD_H = 5;

/**
 * A day, a clock time and the days added to it, as one comparable figure (ms,
 * the clock read as if UTC); undefined if either is unknown or not a real date.
 */
function dated(day: string | undefined, hhmm: string | undefined, plus = 0): number | undefined {
  if (!isIsoDay(day) || !hhmm || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hhmm.padStart(5, '0')))
    return undefined;
  return Date.parse(`${day}T${hhmm.padStart(5, '0')}Z`) + plus * 86_400_000;
}

// ---- Re-pricing against the ledger ----

export interface Facts {
  /** Per person, one journey, by London IATA code. */
  ukTransfer: Record<string, MeasuredCost>;
  /**
   * Per person, one visit (both directions), by lower-cased city name — and by
   * 'name|CUR', which is what tells two places of one name apart.
   */
  destTransfer: Record<string, MeasuredCost>;
  /** For a whole party of `partySize`, per night. */
  hotelNight: MeasuredCost | null;
  /**
   * How many people a figure is divided between when nothing else says. The
   * household's usual number, not a reading taken off some other trip: an
   * option priced for two by a search that said two is not evidence about the
   * next one. A search that stated its own `travellers` overrides this.
   */
  partySize: number;
}

export interface Adjustment {
  label: string;
  /** What kind of cost it is, for saying why two rankings differ. */
  kind: 'transfers' | 'nights' | 'allowances';
  /** Read from your own payments, or a figure allowed for where there are none. */
  source: 'history' | 'allowance';
  /** £ per person, added to the finder's figure. */
  deltaPP: number;
  /** The plain-English basis, e.g. '£12 each, the middle of 9 past journeys'. */
  basis: string;
}

/** '£12 each, the middle of 9 past journeys (£5.95–£16.50)' — never 'the middle' of one. */
function basisOf(m: MeasuredCost, each: string, thing: string): string {
  const n = m.samples;
  const spread = m.low === m.high ? '' : ` (${pounds(m.low)}–${pounds(m.high)})`;
  const from = n === 1 ? `from 1 past ${thing}` : `the middle of ${n} past ${thing}s`;
  const when = m.latest ? wallParts(m.latest) : undefined;
  const latest = when ? `, latest ${when.month.slice(0, 3)} ${when.y}` : '';
  return `${pounds(m.perPerson)} ${each}, ${from}${spread}${latest}`;
}

/** '£10', '£34.50' — pennies only where there are any. */
export function pounds(n: number): string {
  return `£${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

export interface PricedOption {
  option: TripOption;
  /**
   * 'finder' — the search's own true cost with the measured inputs swapped in.
   * 'parts' — a hand-written option, added up from the fares it states plus
   * what the ledger knows. Both carry the same allowances (transfers, nights,
   * eSIM, bag storage, an early start), so the two figures can be ranked
   * against each other; the card still says which was used.
   */
  basis: 'finder' | 'parts';
  blockers: string[];
  /**
   * The whole fare as quoted, per person: the search's own total where there
   * is one, else both legs. Null until both are known — a lone leg is not a
   * cheap fare, and a fare of £0 is a fare.
   */
  farePP: number | null;
  /** The one leg that has a fare, when the other has none. */
  partFarePP: number | null;
  /** The finder's true cost per person, untouched. */
  finderPP: number | null;
  /** The finder's figure with the measured inputs swapped in. */
  totalPP: number | null;
  adjustments: Adjustment[];
  /** Finder assumptions nothing here could improve on, named rather than hidden. */
  assumed: string[];
  unknown: string[];
  party: number;
  usableH: number | null;
  groundH: number | null;
  /** £ per usable hour (08:00–20:00 local), on the re-priced total. */
  perHour: number | null;
  /** When you would leave home, and be back — minutes-of-day, with the day offset. */
  leaveHome: { time: string; dayBefore: boolean } | null;
  homeBy: { time: string; dayAfter: boolean } | null;
  /** Days since the fare was checked, when it is known. */
  fareAgeDays: number | null;
}

/** Drop only estimates whose inputs changed; keep the original quote's other history. */
export function invalidateOptionEstimates(next: TripOption, original: TripOption): TripOption {
  const changed = (keys: (keyof TripOption)[]) =>
    keys.some((key) => JSON.stringify(next[key]) !== JSON.stringify(original[key]));
  const timingChanged = changed([
    'outDate',
    'backDate',
    'outRoute',
    'backRoute',
    'outDep',
    'outArr',
    'backDep',
    'backArr',
    'outArrDay',
    'backArrDay',
  ]);
  const result = { ...next };
  if (timingChanged) {
    delete result.usableH;
    delete result.groundH;
  }
  if (
    original.finderPP != null &&
    (timingChanged ||
      changed([
        'outFarePP',
        'backFarePP',
        'outFareLocal',
        'backFareLocal',
        'outFareCcy',
        'backFareCcy',
        'paidNights',
        'overnight',
        'finderAssumptions',
      ]))
  ) {
    delete result.finderPP;
    result.source = 'manual';
  }
  // The search's fare is for the flights it found at the prices it found them.
  if (
    timingChanged ||
    changed([
      'outFarePP',
      'backFarePP',
      'outFareLocal',
      'backFareLocal',
      'outFareCcy',
      'backFareCcy',
    ])
  )
    delete result.finderFarePP;
  return result;
}

export function accommodationUndecided(o: TripOption): boolean {
  // Nights unknown *and* nothing said about the night at all. A row that names
  // its arrangement ("Hotel ×1", "Airport sleep") was priced on that before
  // this existed and still is: only a blank one is genuinely undecided.
  return (
    o.source === 'manual' &&
    // Only two known days can span a night: a lone one says nothing of it.
    !!o.outDate &&
    o.backDate > o.outDate &&
    o.paidNights == null &&
    !o.overnight?.trim()
  );
}

function addMinutes(hhmm: string, delta: number): { time: string; day: number } {
  const [h, m] = hhmm.split(':').map(Number);
  let total = h * 60 + m + delta;
  let day = 0;
  while (total < 0) {
    total += 1440;
    day -= 1;
  }
  while (total >= 1440) {
    total -= 1440;
    day += 1;
  }
  return {
    time: `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`,
    day,
  };
}

/**
 * The whole comparison for one option: what it really costs you, what had to
 * stay an assumption, and the hours either end of the day.
 *
 * For a finder row the cost is the finder's own figure plus one adjustment per
 * input the ledger has measured. Rebuilding its total here would mean copying
 * its whole model and then disagreeing with it over rounding; adjusting it
 * keeps one number authoritative and makes every change visible.
 *
 * A hand-written option has no such figure, and leaving it blank would park
 * every option typed from a Google Flights search at the bottom of the list.
 * So its parts are added up instead — the fares you state plus the same
 * transfer and hotel inputs — and `basis` says which arithmetic was used.
 */
export function priceOption(
  o: TripOption,
  facts: Facts,
  city = '',
  now = Date.now(),
  country = '',
): PricedOption {
  const legFares = [o.outFarePP, o.backFarePP];
  const whole = legFares.every((v) => v != null);
  const farePP =
    o.finderFarePP ?? (whole ? round2((o.outFarePP ?? 0) + (o.backFarePP ?? 0)) : null);
  const partFarePP = farePP == null ? (o.outFarePP ?? o.backFarePP ?? null) : null;
  const adjustments: Adjustment[] = [];
  const assumed: string[] = [];
  const unknown: string[] = [];

  // A hand-written option has no finder figure to adjust, so its parts are
  // added up instead: the fares it states, plus the same inputs, measured where
  // the ledger can and named as an allowance where it cannot.
  const parts = o.source === 'manual';
  const party = partyOf(o.finderAssumptions?.travellers) ?? Math.max(1, facts.partySize);
  const destWas = o.finderAssumptions?.destTransferPP ?? FINDER_DEST_TRANSFER_PP;
  const hotelWas = o.finderAssumptions?.hotelPerNight ?? FINDER_HOTEL_PER_NIGHT;
  // Whose figure it is: the search's own settings said it, or the usual
  // allowance is standing in for what they left out.
  const destWhose =
    o.finderAssumptions?.destTransferPP != null ? "this search's" : "the finder's usual";
  const hotelWhose =
    o.finderAssumptions?.hotelPerNight != null ? "this search's" : "the finder's usual";

  const outHub = o.outRoute[0];
  const backHub = o.backRoute[o.backRoute.length - 1];
  for (const [hub, which] of [
    [outHub, 'out'],
    [backHub, 'back'],
  ] as const) {
    if (!hub) continue;
    const m = facts.ukTransfer[hub];
    const was = FINDER_ORIGIN_TRANSFER_PP[hub] ?? FINDER_DEFAULT_TRANSFER_PP;
    if (!m) {
      if (parts)
        adjustments.push({
          label: `${hub} transfer ${which}`,
          kind: 'transfers',
          source: 'allowance',
          deltaPP: was,
          basis: `£${was} each, the usual allowance — your own trips have not priced it`,
        });
      else assumed.push(`${hub} transfer at the finder's £${was} each way`);
      continue;
    }
    adjustments.push({
      label: `${hub} transfer ${which}`,
      kind: 'transfers',
      source: 'history',
      deltaPP: round2(parts ? m.perPerson : m.perPerson - was),
      basis: basisOf(m, 'each', 'journey'),
    });
  }

  // The destination transfer, where this city has been visited before. Only
  // the named city can be looked up: a two-city row's second place is an
  // airport code, so its transfer keeps the finder's assumption, said plainly.
  // A visited city is a leg, and a leg carries no country — but it carries the
  // currency spent there, so a destination whose country is known is matched
  // on both, and a name visited under two currencies matches nothing without.
  const cities = o.cities ? cityCount(o.cities) : parts ? 1 : 0;
  const key = city.trim().toLowerCase();
  const spends = country.trim() ? currencyForCountry(country) : '';
  const destMeasured = key ? facts.destTransfer[spends ? `${key}|${spends}` : key] : undefined;
  if (cities > 0 && destMeasured) {
    adjustments.push({
      label: `transfer in ${city}`,
      kind: 'transfers',
      source: 'history',
      deltaPP: round2(parts ? destMeasured.perPerson : destMeasured.perPerson - destWas),
      basis: basisOf(destMeasured, 'each for the visit', 'visit'),
    });
  } else if (cities > 0 && parts) {
    adjustments.push({
      label: `transfer in ${city || 'the destination'}`,
      kind: 'transfers',
      source: 'allowance',
      deltaPP: destWas,
      basis: `£${destWas} each, both ways — the usual allowance, nothing here measures it`,
    });
  } else if (cities > 0) {
    assumed.push(`the transfer in ${city || 'the destination'} at ${destWhose} £${destWas} each`);
  }
  if (cities > 1) {
    if (parts)
      adjustments.push({
        label: "second city's transfer",
        kind: 'transfers',
        source: 'allowance',
        deltaPP: destWas * (cities - 1),
        basis: `£${destWas} each per city — the search allowance`,
      });
    else assumed.push(`the second city's transfer at ${destWhose} £${destWas} each`);
  }

  const nights = o.paidNights ?? Number(o.overnight?.match(/^Hotel ×(\d+)$/i)?.[1] ?? 0);

  // The three allowances the finder adds for the party and nothing here can
  // measure. For its own rows they are already inside `finderPP`; a
  // hand-written option has to carry them too, or a typed option would always
  // undercut an imported one and the ranking would be a lie. They are money
  // set aside, never things the trip is said to need.
  if (parts) {
    const esim = o.finderAssumptions?.esimPerTrip ?? FINDER_ESIM_PER_TRIP;
    if (esim > 0)
      adjustments.push({
        label: 'eSIM',
        kind: 'allowances',
        source: 'allowance',
        deltaPP: round2(esim / party),
        basis: `${pounds(esim)} for the party, allowed for as the finder does — you may not need it`,
      });
    const bag = o.finderAssumptions?.bagStoragePerDay ?? FINDER_BAG_STORAGE_PER_DAY;
    if (bag > 0 && nights === 0)
      adjustments.push({
        label: 'somewhere for a bag',
        kind: 'allowances',
        source: 'allowance',
        deltaPP: round2(bag / party),
        basis: `${pounds(bag)} for the party, allowed for with no room booked — you may not need it`,
      });
    const early = o.finderAssumptions?.earlyDepPenalty ?? FINDER_EARLY_DEP_PENALTY;
    if (early > 0 && o.outDep && o.outDep < FINDER_EARLY_DEP_BEFORE)
      adjustments.push({
        label: 'early start',
        kind: 'allowances',
        source: 'allowance',
        deltaPP: round2(early / party),
        basis: `${pounds(early)} for the party, allowed for before ${FINDER_EARLY_DEP_BEFORE}, when getting there can cost more — check what actually runs`,
      });
  }

  if (accommodationUndecided(o)) unknown.push('Overnight accommodation has not been decided.');
  if (nights > 0) {
    const label = `${nights} hotel night${nights === 1 ? '' : 's'}`;
    // A room's price is for the people who shared it: what two paid for a
    // night says nothing about three.
    const hotel = party === facts.partySize ? facts.hotelNight : null;
    if (hotel) {
      const perPersonNight = hotel.perPerson / party;
      adjustments.push({
        label,
        kind: 'nights',
        source: 'history',
        deltaPP: round2((perPersonNight - (parts ? 0 : hotelWas / party)) * nights),
        basis: basisOf(hotel, `a night for ${party === 1 ? 'one' : 'the party'}`, 'stay'),
      });
    } else if (parts) {
      adjustments.push({
        label,
        kind: 'nights',
        source: 'allowance',
        deltaPP: round2((hotelWas / party) * nights),
        basis: `£${hotelWas} a night for the party — the usual allowance, nothing here measures it`,
      });
    } else {
      assumed.push(`the hotel at ${hotelWhose} £${hotelWas} a night`);
    }
  }

  // One fare typed is not a trip: the other might be most of it, so a partial
  // sum would rank as the cheapest. It stays unknown until both are in.
  const base = parts ? farePP : (o.finderPP ?? null);
  const totalPP =
    base == null || unknown.length
      ? null
      : round2(base + adjustments.reduce((a, x) => a + x.deltaPP, 0));

  const flight = MODE_DEFAULTS.flight;
  const leave = o.outDep
    ? addMinutes(o.outDep, -(flight.bufferMin + flight.journeyMin + flight.contingencyMin))
    : null;
  const back = o.backArr ? addMinutes(o.backArr, flight.journeyMin) : null;

  return {
    option: o,
    basis: parts ? 'parts' : 'finder',
    blockers: blockers(o),
    farePP,
    partFarePP,
    finderPP: o.finderPP ?? null,
    totalPP,
    adjustments,
    assumed,
    unknown,
    party,
    usableH: o.usableH ?? null,
    groundH: o.groundH ?? null,
    perHour: totalPP != null && o.usableH ? Math.round((totalPP / o.usableH) * 100) / 100 : null,
    leaveHome: leave ? { time: leave.time, dayBefore: leave.day < 0 } : null,
    homeBy: back ? { time: back.time, dayAfter: back.day > 0 } : null,
    fareAgeDays: fareAgeDays(o.checked, now),
  };
}

/** How long ago the fare was checked, in whole days. Null when unknown. */
export function fareAgeDays(checked: string | undefined, now = Date.now()): number | null {
  if (!checked) return null;
  const t = Date.parse(checked.trim().replace(' ', 'T'));
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((now - t) / 86_400_000));
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// ---- Ordering and plain words ----

export type OptionSort = 'fare' | 'cost' | 'daylight' | 'perHour';

export const SORT_LABEL: Record<OptionSort, string> = {
  fare: 'Lowest fare',
  cost: 'Lowest estimate',
  daylight: 'Most daytime',
  perHour: 'Best per hour',
};

export const optionMetric = (r: PricedOption, by: OptionSort): number | null =>
  by === 'fare' ? r.farePP : by === 'cost' ? r.totalPP : by === 'daylight' ? r.usableH : r.perHour;

/** Earliest first, with no date yet after every date. */
const byDate = (a: PricedOption, b: PricedOption) =>
  (firstDay(a.option) || '9999').localeCompare(firstDay(b.option) || '9999') ||
  (a.option.outDep ?? '').localeCompare(b.option.outDep ?? '');

/**
 * Order the options, with a blocked one and an unknown figure last — an
 * unknown is not a bad score, so it never beats a real one either way. Equal
 * figures go by date, and stay equal (see `leaders`).
 */
export function sortPriced(rows: PricedOption[], by: OptionSort): PricedOption[] {
  const better = by === 'daylight' ? -1 : 1;
  return [...rows].sort((a, b) => {
    if (!!a.blockers.length !== !!b.blockers.length) return a.blockers.length ? 1 : -1;
    const [ka, kb] = [optionMetric(a, by), optionMetric(b, by)];
    if (ka == null && kb == null) return byDate(a, b);
    if (ka == null) return 1;
    if (kb == null) return -1;
    return (ka - kb) * better || byDate(a, b);
  });
}

const hours = (h: number) =>
  Math.abs(h) >= 10 ? `${Math.round(h)} h` : `${Math.round(h * 10) / 10} h`;
const money = (n: number) =>
  `£${Math.abs(n) >= 10 ? Math.round(Math.abs(n)) : Math.round(Math.abs(n) * 100) / 100}`;

function minutesOfDay(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

/**
 * How this option differs from the one being compared against, in a sentence.
 * Only differences that could change the decision are mentioned: pennies and
 * a few minutes are noise.
 */
export function describeDifference(
  row: PricedOption,
  best: PricedOption,
  by: OptionSort = 'cost',
): string {
  if (row.option.id === best.option.id) return '';
  const bits: string[] = [];
  // Judged on what the list is ordered by: a fare is quoted, a total is not.
  const fare = by === 'fare';
  const [mine, theirs] = fare ? [row.farePP, best.farePP] : [row.totalPP, best.totalPP];
  if (mine == null || theirs == null)
    bits.push(fare ? 'fare not complete' : 'cost not worked out yet');
  else {
    const d = mine - theirs;
    const what = fare ? 'fare' : 'estimate';
    bits.push(
      Math.abs(d) < 1 ? `about the same ${what}` : `${what} ${money(d)} ${d > 0 ? 'more' : 'less'}`,
    );
  }
  if (row.usableH != null && best.usableH != null) {
    const d = row.usableH - best.usableH;
    if (Math.abs(d) >= 0.5) bits.push(`${hours(d)} ${d > 0 ? 'more' : 'less'} daytime`);
  }
  const a = row.leaveHome;
  const b = best.leaveHome;
  if (a && b) {
    const d = minutesOfDay(a.time) - minutesOfDay(b.time);
    if (Math.abs(d) >= 45)
      bits.push(
        `you leave home at ${a.time}${a.dayBefore ? ' the night before' : ''} rather than ${b.time}`,
      );
  }
  if (!bits.length) return 'Much the same trip.';
  return `${bits[0][0].toUpperCase()}${bits[0].slice(1)}${bits.length > 1 ? `, ${bits.slice(1).join(' and ')}` : ''}.`;
}

const KIND_WORD: Record<Adjustment['kind'], string> = {
  transfers: 'transfers',
  nights: 'nights',
  allowances: 'allowances',
};

/** What an estimate adds to its fare, and how much of it is which kind of cost. */
function beyondFare(r: PricedOption): { total: number; words: string } {
  const total = round2(r.totalPP! - r.farePP!);
  const sums = new Map<string, number>();
  // For a search's row its own allowances are inside the figure it gave.
  if (r.basis === 'finder' && r.finderPP != null)
    sums.set("the search's own allowances", round2(r.finderPP - r.farePP!));
  for (const a of r.adjustments)
    sums.set(KIND_WORD[a.kind], round2((sums.get(KIND_WORD[a.kind]) ?? 0) + a.deltaPP));
  const words = [...sums]
    .filter(([, v]) => v !== 0)
    .sort(([, x], [, y]) => Math.abs(y) - Math.abs(x))
    .map(([k, v]) => `${k} ${v < 0 ? '−' : ''}${pounds(Math.abs(v))}`)
    .join(', ');
  return { total, words };
}

/**
 * Why the lowest fare is not the lowest estimate, in the figures that turned
 * it round. Empty when the same option leads both, or they cannot be compared.
 */
export function explainReversal(rows: PricedOption[]): string {
  const able = rows.filter((r) => !r.blockers.length && r.farePP != null && r.totalPP != null);
  if (new Set(able.map((r) => r.party)).size !== 1) return '';
  const [fare] = sortPriced(able, 'fare');
  const [cost] = sortPriced(able, 'cost');
  if (!fare || fare === cost || fare.farePP! >= cost.farePP! || cost.totalPP! >= fare.totalPP!)
    return '';
  const [a, b] = [beyondFare(fare), beyondFare(cost)];
  return `${optionDates(fare.option)} has the lower fare (${pounds(fare.farePP!)} against ${pounds(cost.farePP!)}) and ${optionDates(cost.option)} the lower estimate (${pounds(cost.totalPP!)} against ${pounds(fare.totalPP!)}). Beyond the fare, the first adds ${pounds(a.total)} each (${a.words || 'nothing'}) and the second ${pounds(b.total)} (${b.words || 'nothing'}).`;
}

/**
 * 'Fri 11 – Sat 12 Dec' from the option's dates, built from the calendar parts
 * rather than from Intl: engines word the same request differently (WebKit on
 * Linux writes 'Sat, 13 Feb'), and two of those joined by a dash read badly.
 */
export function optionDates(o: TripOption): string {
  const dayOf = (p: NonNullable<ReturnType<typeof wallParts>>) =>
    `${p.weekday.slice(0, 3)} ${p.day}`;
  const withMonth = (p: NonNullable<ReturnType<typeof wallParts>>) =>
    `${dayOf(p)} ${p.month.slice(0, 3)}`;
  if (!isIsoDay(o.outDate)) {
    // The way back known on its own is still a day to see and weigh.
    const back = isIsoDay(o.backDate) ? wallParts(o.backDate) : undefined;
    return back
      ? `Back ${withMonth(back)}, way out not set`
      : o.outDate || o.backDate || 'No date yet';
  }
  const a = wallParts(o.outDate);
  if (!a) return o.outDate;
  // Not known is not the same day: a return nobody gave is said to be missing.
  if (!o.backDate) return `${withMonth(a)}, return not set`;
  const b = o.backDate !== o.outDate ? wallParts(o.backDate) : undefined;
  if (!b) return withMonth(a);
  return `${a.month === b.month ? dayOf(a) : withMonth(a)} – ${withMonth(b)}`;
}

/**
 * The fares as they were really quoted: '38 JOD + €62 each (£42 + £54)'. Two
 * tickets bought separately are often sold in two currencies, and a figure
 * that only ever shows sterling cannot be checked against either receipt.
 */
export function fareWords(o: TripOption): string {
  const leg = (local?: number, ccy?: string, pp?: number) => {
    if (local != null && ccy) return `${local} ${ccy}`;
    return pp == null ? '' : pounds(pp);
  };
  const parts = [
    leg(o.outFareLocal, o.outFareCcy, o.outFarePP),
    leg(o.backFareLocal, o.backFareCcy, o.backFarePP),
  ].filter(Boolean);
  if (!parts.length) return '';
  const native = parts.join(' + ');
  const sterling =
    o.outFareCcy || o.backFareCcy
      ? [o.outFarePP, o.backFarePP]
          .filter((v): v is number => v != null)
          .map(pounds)
          .join(' + ')
      : '';
  return `${native} each${sterling ? ` (${sterling})` : ''}`;
}

/** 'STN → NTE, back NTE → STN' — the airports, which decide the London end. */
export function optionRoute(o: TripOption): string {
  const out = o.outRoute.join(' → ');
  const back = o.backRoute.join(' → ');
  if (!out && !back) return '';
  return back && back !== [...o.outRoute].reverse().join(' → ') ? `${out} · back ${back}` : out;
}

/**
 * One leg as a row can be judged by: airports, the clock at both ends, the
 * service, and the change of planes where there is one. The facts that decide
 * whether a cheap fare is a trip you would actually take.
 */
export function optionLeg(o: TripOption, which: 'out' | 'back'): string {
  const route = which === 'out' ? o.outRoute : o.backRoute;
  if (!route.length) return '';
  const dep = which === 'out' ? o.outDep : o.backDep;
  const arr = which === 'out' ? o.outArr : o.backArr;
  const day = (which === 'out' ? o.outArrDay : o.backArrDay) ?? 0;
  const flights = which === 'out' ? o.outFlights : o.backFlights;
  const bits = [route.join(' → ')];
  if (dep && arr) bits.push(`${dep}–${arr}${day ? ` +${day}` : ''}`);
  if (route.length > 2) bits.push(`change at ${route.slice(1, -1).join(', ')}`);
  else if (route.length === 2) bits.push('direct');
  if (flights) bits.push(flights);
  return bits.join(' · ');
}

// ---- The whole opportunity ----

export interface OpportunityView {
  rows: PricedOption[];
  /** The leading option under the chosen order, blockers aside. */
  best: PricedOption | null;
  /** Every option that shares the leading figure: more than one is a tie, and says so. */
  leaders: string[];
  /** Why the fare and the estimate put different options first. */
  reversal: string;
  /** Options whose outbound date has gone — still here, just not in the running. */
  past: PricedOption[];
  pastCount: number;
}

/** The first day an option is known to travel: out, else back. */
export const firstDay = (o: TripOption) =>
  isIsoDay(o.outDate) ? o.outDate : isIsoDay(o.backDate) ? o.backDate : '';

/** Still ahead: its first known day is today or later, or it has no day yet. */
const isAhead = (o: TripOption, today: string) => !firstDay(o) || firstDay(o) >= today;

/**
 * Price and order every option of an opportunity. Dates that have gone are set
 * aside rather than dropped: the fares and the comparison are what you learned
 * about this place, and a window that closed is still worth seeing when the
 * next search comes in.
 */
export function viewOpportunity(
  opp: Opportunity,
  facts: Facts,
  by: OptionSort = 'fare',
  now = Date.now(),
): OpportunityView {
  const today = new Date(now).toISOString().slice(0, 10);
  const priced = opp.options.map((o) => priceOption(o, facts, opp.city, now, opp.country));
  const rows = sortPriced(
    priced.filter((r) => isAhead(r.option, today)),
    by,
  );
  const past = [...priced.filter((r) => !isAhead(r.option, today))].sort((a, b) =>
    firstDay(b.option).localeCompare(firstDay(a.option)),
  );
  const eligible = rows.filter((r) => !r.blockers.length && optionMetric(r, by) != null);
  const best =
    by === 'daylight' || new Set(eligible.map((r) => r.party)).size < 2
      ? (eligible[0] ?? null)
      : null;
  return {
    rows,
    best,
    leaders: best
      ? eligible
          .filter((r) => optionMetric(r, by) === optionMetric(best, by))
          .map((r) => r.option.id)
      : [],
    reversal: explainReversal(rows),
    past,
    pastCount: past.length,
  };
}

/**
 * Whether an opportunity has quietly become history: no option still ahead of
 * us and no trip chosen from it. Nothing to tidy — it just stops asking.
 */
export function isPast(opp: Opportunity, chosen: boolean, now = Date.now()): boolean {
  if (chosen) return false;
  const today = new Date(now).toISOString().slice(0, 10);
  return !opp.options.some((o) => isAhead(o, today));
}
