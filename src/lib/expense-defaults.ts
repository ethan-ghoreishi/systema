import type { City, DepartPlan, Expense, Trip } from './db';
import { tripPresets } from './presets';
import { subcategories } from './vocab';

/**
 * Quick capture: the likely category from a template or a recent expense,
 * and everything else defaulted — so a metro ticket is amount + one tap.
 * Pure; the taxonomy stays the Travel Spending sheet's (vocab.ts).
 */

export interface ExpenseTemplate {
  key: string;
  label: string;
  category: string;
  subcategory: string;
  description?: string;
  paymentMethod?: string;
  /** Trip-wide by default (flights, the UK end of an airport run). */
  shared?: boolean;
}

export const TEMPLATES: ExpenseTemplate[] = [
  {
    key: 'local',
    label: 'Metro / bus / tram',
    category: 'Transportation',
    subcategory: 'Local Transport (Abroad)',
  },
  { key: 'groceries', label: 'Groceries', category: 'Food', subcategory: 'Grocery Shopping' },
  { key: 'museum', label: 'Museum', category: 'Experiences', subcategory: 'Museum' },
  {
    key: 'cathedral',
    label: 'Cathedral / church',
    category: 'Experiences',
    subcategory: 'Cathedral',
  },
  { key: 'landmark', label: 'Landmark', category: 'Experiences', subcategory: 'Landmark' },
  {
    key: 'transfer',
    label: 'Airport transfer',
    category: 'Transportation',
    subcategory: 'Airport Transfer (Abroad)',
  },
  {
    key: 'train',
    label: 'Regional train',
    category: 'Transportation',
    subcategory: 'Regional Train (Abroad)',
  },
  {
    key: 'transfer-uk',
    label: 'Airport transfer (UK)',
    category: 'Transportation',
    subcategory: 'Airport Transfer (UK)',
    shared: true,
  },
  {
    key: 'flight',
    label: 'Flight',
    category: 'Transportation',
    subcategory: 'Flight',
    paymentMethod: 'Online Payment',
    shared: true,
  },
  {
    key: 'hotel',
    label: 'Hotel',
    category: 'Accommodation',
    subcategory: 'Hotel',
    paymentMethod: 'Online Payment',
  },
];

// The likeliest subcategory when only the category is tapped (grocery-first).
const LIKELY: Record<string, string> = {
  Transportation: 'Local Transport (Abroad)',
  Accommodation: 'Hotel',
  Experiences: 'Museum',
  Food: 'Grocery Shopping',
  'Personal & Financial Expenses': 'Other Personal Items',
};

const newestFirst = (expenses: Expense[]) =>
  expenses.filter((e) => !e.skeleton).sort((a, b) => b.createdAt - a.createdAt);

/** The payment method used last — in this trip if any, else anywhere. */
export function lastPaymentMethod(expenses: Expense[], tripId: string): string {
  const all = newestFirst(expenses);
  return (
    all.find((e) => e.tripId === tripId && e.paymentMethod)?.paymentMethod ??
    all.find((e) => e.paymentMethod)?.paymentMethod ??
    'Card Payment'
  );
}

/** The subcategory to preselect for a category: the last one used with it, else the likeliest. */
export function likelySubcategory(category: string, expenses: Expense[]): string {
  const used = newestFirst(expenses).find((e) => e.category === category)?.subcategory;
  const valid = subcategories[category] ?? [];
  if (used && valid.includes(used)) return used;
  return LIKELY[category] ?? valid[0] ?? '';
}

/** Distinct, first spelling kept, in the order given. */
function distinct(values: string[], limit: number): string[] {
  const seen = new Set<string>();
  return values
    .map((v) => v.trim())
    .filter((v) => v && !seen.has(v.toLowerCase()) && !!seen.add(v.toLowerCase()))
    .slice(0, limit);
}

// Words the app writes itself, which nobody typed to be reused.
const SEEDED = new Set(
  [
    ...tripPresets.flatMap((p) => p.skeleton.map((r) => r.description)),
    'Airport transfer (UK) (Return)',
  ].map((d) => d.toLowerCase()),
);

/**
 * What was bought under this subcategory before, newest first: the shop, the
 * operator, the pass. A suggestion is only text to start from — choosing one
 * copies it, so editing it here never reaches the payment it came from.
 */
export function recentDescriptions(expenses: Expense[], subcategory: string, limit = 6): string[] {
  return distinct(
    newestFirst(expenses)
      .filter((e) => e.subcategory === subcategory)
      .map((e) => e.description)
      .filter(
        (d) =>
          d.trim().toLowerCase() !== subcategory.toLowerCase() &&
          !SEEDED.has(d.trim().toLowerCase()),
      ),
    limit,
  );
}

/** Who you have travelled with to and from airports: newest trips first, the London end apart. */
export function recentOperators(
  trips: Trip[],
  cities: City[],
  where: 'uk' | 'abroad',
  limit = 6,
): string[] {
  const how = (p: DepartPlan | undefined) => p?.transport ?? '';
  return distinct(
    [...trips]
      .sort((a, b) => b.createdAt - a.createdAt)
      .flatMap((t) =>
        where === 'uk'
          ? [how(t.outbound), how(t.homeward)]
          : cities.filter((c) => c.tripId === t.id).flatMap((c) => [how(c.entry), how(c.exit)]),
      ),
    limit,
  );
}

/**
 * Trip-wide rather than one city's spend. Older rows have no flag: the
 * sheet's convention, a 'CityA/CityB' destination, reads as shared.
 */
export function isShared(e: Pick<Expense, 'shared' | 'cityId' | 'destination'>): boolean {
  return e.shared ?? (!e.cityId && e.destination.includes('/'));
}

/** The sheet's Destination text for a trip-wide expense: 'Bologna/Barcelona'. */
export function sharedDestination(cities: City[]): string {
  const names: string[] = [];
  for (const c of [...cities].sort((a, b) => a.order - b.order)) {
    const n = c.name.trim();
    if (n && !names.some((x) => x.toLowerCase() === n.toLowerCase())) names.push(n);
  }
  return names.join('/');
}

/**
 * The leg an expense belongs to: its own link, else (older and imported rows)
 * the trip's city its Destination names exactly. Shared ones belong to none.
 */
export function expenseCityId(
  e: Pick<Expense, 'shared' | 'cityId' | 'destination'>,
  cities: City[],
): string | null {
  if (isShared(e)) return null;
  if (e.cityId) return e.cityId;
  const dest = e.destination.trim().toLowerCase();
  const matches = cities.filter((c) => c.name.trim().toLowerCase() === dest);
  return matches.length === 1 ? matches[0].id : null;
}

/**
 * An expense this one would probably duplicate: same trip, same date, same
 * amount in the same currency, and the same subcategory or description.
 */
export function findDuplicate(
  candidate: Pick<
    Expense,
    'tripId' | 'date' | 'currency' | 'amountLocal' | 'amountGBP' | 'subcategory' | 'description'
  >,
  expenses: Expense[],
  ignoreId?: string,
): Expense | undefined {
  const gbp = candidate.currency === 'GBP';
  return expenses.find(
    (e) =>
      e.id !== ignoreId &&
      !e.skeleton &&
      e.tripId === candidate.tripId &&
      e.date === candidate.date &&
      e.currency === candidate.currency &&
      (gbp ? e.amountGBP === candidate.amountGBP : e.amountLocal === candidate.amountLocal) &&
      (e.subcategory === candidate.subcategory ||
        (!!candidate.description.trim() &&
          e.description.trim().toLowerCase() === candidate.description.trim().toLowerCase())),
  );
}

/**
 * The £ was typed by hand: never re-priced from a rate. Older rows have no
 * flag — a non-GBP row with a £ amount but no rate behind it (a hand entry,
 * or a sheet import) reads as manual.
 */
export function isManualGBP(
  e: Pick<Expense, 'gbpManual' | 'currency' | 'fxRate' | 'fxPending' | 'amountGBP' | 'skeleton'>,
): boolean {
  if (e.skeleton) return false;
  return (
    e.gbpManual ?? (e.currency !== 'GBP' && e.fxRate == null && !e.fxPending && e.amountGBP > 0)
  );
}
