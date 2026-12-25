import { db, type City, type DepartPlan, type Expense, type Stop, type Trip } from './db';
import { cityBlock } from './headings';
import { newId } from './ids';
import { lastPaymentMethod, sharedDestination } from './expense-defaults';
import { withFxNote } from './expenses';
import { researchCities } from './prompt';
import { legExit, tripDepartures } from './readiness';
import { safeLink } from './options';
import { todayIso } from './sheet';
import { same } from './sync';

/**
 * "Before you go": what is still unresolved, worked out from the trip rather
 * than kept as a list to tick.
 *
 * Nothing here is a task. Each need names a thing that has to exist before
 * departure, and how far along it is comes from the trip's own data: a booking
 * reference, a hotel actually held, a payment in the ledger. So a 25-item
 * checklist shrinks to the few things actually outstanding, and the list
 * empties itself as the trip comes together — nothing to mark off, nothing to
 * go stale.
 *
 * Four states, because three of them are different things and conflating them
 * is how a trip reads as ready when it is not:
 *
 * - **open** — nothing known.
 * - **planned** — you know how you are doing it. The coach is the 9:05; you
 *   have not bought a ticket. Enough for a ride you pay for on the day,
 *   nowhere near enough for a bed or a seat.
 * - **booked** — it is held: there is a reference, or a reservation that cost
 *   nothing (a timed entry).
 * - **paid** — the ledger has the payment.
 *
 * The one thing no data can answer is checking in: the window differs by
 * airline and leaves no trace, so it is a plain tick (DepartPlan.checkedIn),
 * and it only appears once the flight is close.
 */

/** How far ahead of a flight checking in starts being worth asking about. */
const CHECKIN_WINDOW_MS = 48 * 3_600_000;

export type NeedKind =
  | 'flight'
  | 'transfer-uk'
  | 'transfer'
  | 'hotel'
  | 'plan'
  | 'book'
  | 'checkin';

/** See the module note. 'settled' is for the ones that are simply there or not. */
export type NeedState = 'open' | 'planned' | 'booked' | 'paid' | 'settled';

export const STATE_WORD: Record<NeedState, string> = {
  open: 'not sorted',
  planned: 'planned, not booked',
  booked: 'booked',
  paid: 'paid',
  settled: 'done',
};

/**
 * Whether a state settles a need. A ride you buy at the machine is sorted once
 * you know which ride it is — but only once you have said that is what it is:
 * picking "Coach" from a list is choosing how to travel, not holding a ticket,
 * and a trip that reads as sorted because of it is a trip you miss. A bed, a
 * seat on a plane or a timed entry is never sorted until it is actually held,
 * however firm the intention; `payOnDay` is only ever true of a flight's kind
 * when the service is a train, coach or ferry (see tickets).
 */
export function settles(kind: NeedKind, state: NeedState, payOnDay = false): boolean {
  if (state === 'open') return false;
  if (state === 'planned')
    return payOnDay && (kind === 'transfer' || kind === 'transfer-uk' || kind === 'flight');
  return true;
}

/**
 * Rides nobody books: you walk, you tap in, you flag one down. Saying so is
 * what settles them, and these say it for themselves.
 */
const NEVER_BOOKED = /\b(walk|walking|metro|underground|tube|on foot)\b/i;

export function groundJourneySpecified(plan: DepartPlan): boolean {
  const clock = (s?: string) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s ?? '');
  return (
    !!plan.transport?.trim() &&
    ((Number.isFinite(plan.journeyMin) && Number(plan.journeyMin) > 0) ||
      (clock(plan.transferAt) && clock(plan.transferArr) && plan.transferAt !== plan.transferArr))
  );
}

/** What the booking sheet should write into the ledger for this need. */
export interface BookSpec {
  category: string;
  subcategory: string;
  description: string;
  /** Trip-wide (flights, the UK end) rather than one city's spend. */
  shared?: boolean;
  cityId?: string | null;
  /** Ask for how you get there and how long it takes, as well as the money. */
  asksTransport?: boolean;
  /** Ask where you are staying. */
  asksPlace?: boolean;
}

export interface Need {
  /** Stable across rebuilds, and what a booked expense is stamped with. */
  key: string;
  kind: NeedKind;
  label: string;
  detail: string;
  state: NeedState;
  /** `settles(kind, state)` — nothing more to do about this one before leaving. */
  done: boolean;
  /** Why it reads as done — shown in the settled list, so nothing is mysterious. */
  evidence?: string;
  /** Present when money settles it. */
  book?: BookSpec;
  /** Present when it is settled somewhere else in the app instead. */
  href?: string;
  /** For a check-in tick or a ticket: the departure it belongs to. */
  departureKey?: string;
  /**
   * The need whose purchase covers this one — a return ticket, or a through
   * connection. Held with it, edited through it, and never a thing to buy of
   * its own.
   */
  coveredBy?: string;
  /**
   * What a document for this is linked to, when that isn't the key: the home
   * ticket is kept by the leg it leaves from, which a later city can't change.
   */
  docKey?: string;
  /** The payment that settles a ticket, whichever key it was stamped with. */
  paymentId?: string;
  /** A ticket's waiting row (holding its quote), whichever key it was stamped with. */
  waitingId?: string;
}

/** The link target a document for this need is filed under (see attachments.ts). */
export const needDocRef = (n: Pick<Need, 'key' | 'docKey'>) => n.docKey ?? n.key;

/**
 * The need a ledger row pays or waits for. A ticket's by the row itself — its
 * key ('flight:inbound') can name another flight by now, and a row for one
 * that has gone answers for none; anything else by its key, which is its own.
 */
export function needForRow(needs: Need[], row: Pick<Expense, 'id' | 'need'>): Need | undefined {
  // Before the two directions were told apart, the way out was `transfer:<leg>`.
  const key = row.need?.replace(/^transfer:/, 'transfer-out:');
  return (
    needs.find((n) => n.paymentId === row.id || n.waitingId === row.id) ??
    (key && !key.startsWith('flight:') ? needs.find((n) => n.key === key) : undefined)
  );
}

/**
 * The payment that settles a need: one stamped with it, or — for a row
 * captured before stamps existed, or typed by hand — an unstamped one whose
 * description is exactly the one this need seeds. Those words only ever come
 * from the preset, so the match is safe, and without it a trip whose flights
 * were paid for last month would be asked to book them again.
 *
 * `also` names a key this need has taken over from, so a transfer paid for
 * before the two directions were told apart still reads as paid.
 */
const paid = (
  expenses: Expense[],
  key: string,
  description?: string,
  also?: string,
): Expense | undefined =>
  expenses.find((e) => isPayment(e) && (e.need === key || (!!also && e.need === also))) ??
  (description
    ? expenses.find(
        (e) =>
          isPayment(e) &&
          e.need == null &&
          !e.needLeg &&
          !e.cityId &&
          e.category === 'Transportation' &&
          e.subcategory === (key.startsWith('flight:') ? 'Flight' : 'Airport Transfer (UK)') &&
          e.description.trim().toLowerCase() === description.toLowerCase(),
      )
    : undefined);

export function isPayment(e: Expense): boolean {
  return !e.skeleton && (e.amountGBP > 0 || (!!e.fxPending && e.amountLocal > 0));
}

export const isWaitingExpense = (e: Expense): boolean =>
  !!e.skeleton && e.amountGBP === 0 && e.amountLocal === 0 && !e.fxPending;

const isHomePayment = (e: Expense) =>
  e.need === 'flight:inbound' ||
  (e.need == null &&
    !e.cityId &&
    e.category === 'Transportation' &&
    e.subcategory === 'Flight' &&
    e.description.trim().toLowerCase() === 'inbound flight');

/**
 * Which leg's departure a home ticket was bought for: what it was stamped
 * with, else the one whose reference its note carries. Undefined where neither
 * says, or the leg has gone — then it is the flight home, whichever that is.
 */
function homeTicketLeg(e: Expense, legs: City[]): string | undefined {
  // Stamped for a leg that has since gone: it bought that departure, no other.
  if (e.needLeg) return e.needLeg;
  const named = legs.filter((c) => {
    const ref = c.exit?.ref?.trim();
    return ref && e.notes.split(' · ').some((s) => s.trim() === `Booking ${ref}`);
  });
  // One reference on several flights is one booking for them: it still says
  // the flight home, where that is one of them.
  return named.length && named.at(-1)!.id !== legs.at(-1)!.id ? named[0].id : undefined;
}

/**
 * The payment for the ticket out of one leg, wherever that leg now sits. A
 * ticket is for a flight, not for a position: adding a city after the last one
 * or moving a leg keeps each payment with the departure it bought.
 */
function ticketPayment(expenses: Expense[], leg: City, legs: City[]): Expense | undefined {
  return expenses.find((e) => isPayment(e) && forDeparture(e, leg.id, legs));
}

/**
 * A row (paid or waiting) is for the ticket out of this leg: stamped with it,
 * or stamped for the ticket home while this leg's departure was that.
 */
function forDeparture(e: Expense, legId: string, legs: City[]): boolean {
  const last = legId === legs[legs.length - 1]?.id;
  return (
    e.need === `flight:${legId}` ||
    (isHomePayment(e) && (homeTicketLeg(e, legs) ?? (last ? legId : '')) === legId)
  );
}

/** The waiting row (and any quote it holds) for a ticket, wherever its leg now sits. */
function waitingTicketRow(
  expenses: Expense[],
  t: { key: string; departureKey?: string },
  legs: City[],
): Expense | undefined {
  return expenses.find(
    (e) =>
      e.need != null &&
      isWaitingExpense(e) &&
      (t.departureKey && t.departureKey !== 'outbound'
        ? forDeparture(e, t.departureKey, legs)
        : e.need === t.key),
  );
}

/**
 * Say which departure each statement about the ticket home was made about,
 * before an edit that could make another leg the last one — the payment, the
 * row holding its quote, and any ticket said to be part of it — so each stays
 * with the flight it was about. Call inside the caller's transaction (with
 * db.expenses, db.cities and db.trips), with the legs as they are before it.
 */
export async function anchorHomeTicket(tripId: string, legs: City[]): Promise<void> {
  if (!legs.length) return;
  const rows = await db.expenses.where('tripId').equals(tripId).toArray();
  const ordered = legs
    .map((c) => ({ ...c, exit: legExit(c, rows) }))
    .sort((a, b) => a.order - b.order);
  const last = ordered.at(-1)!;
  // The departure each was already read as being for — the one its booking
  // reference names, else the flight home as it is now — written down.
  for (const e of rows)
    if ((e.need === 'flight:inbound' || (isPayment(e) && isHomePayment(e))) && !e.needLeg)
      await db.expenses.update(e.id, { needLeg: homeTicketLeg(e, ordered) ?? last.id });
  const anchored = (plan: DepartPlan | undefined): DepartPlan | undefined =>
    plan?.ticketBy === 'flight:inbound' || (!plan?.ticketBy && plan?.throughTicket === 'return')
      ? { ...plan, ticketBy: `flight:${last.id}` }
      : undefined;
  for (const leg of ordered) {
    const exit = anchored(leg.exit);
    if (exit) await db.cities.update(leg.id, { exit });
  }
  const trip = await db.trips.get(tripId);
  const outbound = anchored(trip?.outbound);
  if (outbound) await db.trips.update(tripId, { outbound });
}

// ---- The services between places ----

const SERVICE: Record<string, { word: string; subcategory: string }> = {
  flight: { word: 'Flight', subcategory: 'Flight' },
  train: { word: 'Train', subcategory: 'Regional Train (Abroad)' },
  bus: { word: 'Coach', subcategory: 'Regional Bus (Abroad)' },
  ferry: { word: 'Ferry', subcategory: 'Ferry / Boat' },
  other: { word: 'Ticket', subcategory: 'Local Transport (Abroad)' },
};

interface Ticket {
  key: string;
  label: string;
  /** 'outbound', or the leg it leaves. */
  departureKey: string;
  plan: DepartPlan;
  ref?: string;
  row?: Expense;
  detail: string;
  service: { word: string; subcategory: string };
  description: string;
  docKey?: string;
  /** The ticket this one rides on, where the trip says so. */
  by?: string;
}

/**
 * Every service the trip takes: out, each hop between two places, and home. A
 * hop between different places needs a ticket like any other flight — unless
 * it is said to be on another one.
 */
function tickets(trip: Trip, legs: City[], expenses: Expense[]): Ticket[] {
  const ob = trip.outbound ?? {};
  const last = legs[legs.length - 1];
  const serviceOf = (plan: DepartPlan) => SERVICE[plan.mode ?? 'flight'] ?? SERVICE.flight;
  // Out and home go by whatever the departure says; the words a flight was
  // always recorded under stay, so its older payments still match.
  const ends = (plan: DepartPlan, way: 'Outbound' | 'Inbound') => {
    const service = serviceOf(plan);
    return {
      service,
      description:
        service === SERVICE.flight
          ? `${way} flight`
          : `${service.word} ${way === 'Outbound' ? 'out' : 'home'}`,
    };
  };
  // The ticket home is named by the leg it leaves, so what is said about it
  // stays with that departure when a leg is added after it (anchorHomeTicket).
  const by = (k: string | undefined) =>
    k && last && k === `flight:${last.id}` ? 'flight:inbound' : k;
  const out: Ticket[] = [
    {
      key: 'flight:outbound',
      label: 'Ticket out',
      departureKey: 'outbound',
      plan: ob,
      ref: ob.ref?.trim(),
      row: paid(expenses, 'flight:outbound', 'Outbound flight'),
      detail: [ob.hub, ob.number].filter(Boolean).join(' ') || 'Leaving London',
      ...ends(ob, 'Outbound'),
      by: by(ob.ticketBy),
    },
  ];
  legs.slice(0, -1).forEach((leg, i) => {
    const [from, to] = [leg.name.trim(), legs[i + 1].name.trim()];
    if (!from || !to || from.toLowerCase() === to.toLowerCase()) return;
    const plan = leg.exit ?? {};
    const service = serviceOf(plan);
    out.push({
      key: `flight:${leg.id}`,
      label: `Ticket ${from} → ${to}`,
      departureKey: leg.id,
      plan,
      ref: plan.ref?.trim(),
      row: ticketPayment(expenses, leg, legs),
      detail: [plan.hub, plan.number].filter(Boolean).join(' ') || `Leaving ${from}`,
      service,
      description: `${service.word} — ${from} to ${to}`,
      by: by(
        plan.ticketBy ??
          // The stopover pattern's own way of saying it.
          (plan.throughTicket === 'outbound'
            ? 'flight:outbound'
            : plan.throughTicket === 'return'
              ? 'flight:inbound'
              : undefined),
      ),
    });
  });
  out.push({
    key: 'flight:inbound',
    label: 'Ticket home',
    departureKey: last?.id ?? '',
    plan: last?.exit ?? {},
    ref: last?.exit?.ref?.trim(),
    row: last
      ? ticketPayment(expenses, last, legs)
      : paid(expenses, 'flight:inbound', 'Inbound flight'),
    detail:
      [last?.exit?.hub, last?.exit?.number].filter(Boolean).join(' ') ||
      (last ? `Leaving ${last.name}` : 'The flight home'),
    ...ends(last?.exit ?? {}, 'Inbound'),
    ...(last ? { docKey: `flight:${last.id}` } : {}),
    by: by(last?.exit?.ticketBy),
  });
  // A ticket can only ride on one that exists, and never on itself round a loop.
  const byKey = new Map(out.map((t) => [t.key, t]));
  for (const t of out) {
    const seen = new Set([t.key]);
    for (let k = t.by; k; k = byKey.get(k)?.by) {
      if (!byKey.has(k) || seen.has(k)) {
        t.by = undefined;
        break;
      }
      seen.add(k);
    }
  }
  return out;
}

function ticketNeeds(trip: Trip, legs: City[], expenses: Expense[]): Need[] {
  const all = tickets(trip, legs, expenses);
  const byKey = new Map(all.map((t) => [t.key, t]));
  const own = (t: Ticket) => !!(t.row || t.ref);
  // The ticket that is actually bought, where this one rides on another.
  const ownerOf = (t: Ticket): Ticket => {
    const by = !own(t) && t.by ? byKey.get(t.by) : undefined;
    return by ? ownerOf(by) : t;
  };
  const route = (t: Ticket) => t.label.replace(/^Ticket /, '');
  return all.map((t) => {
    const owner = ownerOf(t);
    const covered = owner !== t;
    const onDay = !!t.plan.ticketOnDay && t.service !== SERVICE.flight;
    const state: NeedState = t.row
      ? 'paid'
      : t.ref || (covered && own(owner))
        ? 'booked'
        : onDay && !covered
          ? 'planned'
          : 'open';
    const waiting = waitingTicketRow(expenses, t, legs);
    const quote = quoted(waiting);
    const carries = all.filter((o) => o !== t && ownerOf(o) === t).map(route);
    const ownerName = owner.label.charAt(0).toLowerCase() + owner.label.slice(1);
    return {
      key: t.key,
      kind: 'flight',
      label: t.label,
      // What the fare was when the trip was chosen, until it is actually
      // bought: a quote the ledger deliberately does not hold as a payment.
      detail: [
        t.detail,
        covered ? `on the ${ownerName}` : '',
        onDay && state === 'planned' ? 'you buy it there' : '',
        carries.length ? `also covers ${carries.join(', ')}` : '',
        state === 'paid' ? '' : quote,
      ]
        .filter(Boolean)
        .join(' · '),
      state,
      done: settles('flight', state, onDay),
      evidence: t.ref
        ? `Booking ${t.ref}`
        : t.row
          ? paymentWords(t.row)
          : covered && state === 'booked'
            ? `On the ${ownerName}`
            : state === 'planned'
              ? 'Bought when you get there'
              : undefined,
      book: {
        category: 'Transportation',
        subcategory: t.service.subcategory,
        description: t.description,
        shared: true,
        cityId: null,
      },
      departureKey: t.departureKey,
      ...(t.docKey ? { docKey: t.docKey } : {}),
      ...(t.row ? { paymentId: t.row.id } : {}),
      ...(waiting ? { waitingId: waiting.id } : {}),
      ...(covered ? { coveredBy: owner.key } : {}),
    };
  });
}

const gbp = (n: number) => `£${Number.isInteger(n) ? n : n.toFixed(2)}`;
const paymentWords = (row: Expense) =>
  row.fxPending ? 'Paid — GBP amount pending' : gbp(row.amountGBP);

/** 'quoted £74' — what the chosen option said this would cost, before anything was paid. */
const quoted = (row: Expense | undefined): string | undefined =>
  row?.quote && row.quote.amountGBP > 0
    ? `historical quote ${gbp(row.quote.amountGBP)}${row.quote.note ? ` (${row.quote.note})` : ' (party size not recorded)'}`
    : undefined;

/** The row carrying this need, paid or not — a skeleton row holds the quote. */
const rowFor = (expenses: Expense[], key: string): Expense | undefined =>
  expenses.find((e) => e.need === key);

/**
 * One journey on the ground, in whichever state its own record puts it: a
 * reference means it is held, a mode and a time mean you know how you are
 * going, and neither means nothing is sorted. The transfer's reference is
 * never the service's (`transferRef`, not `ref`): a booked coach to Stansted
 * says nothing about whether the flight is booked.
 */
function groundNeed(
  key: string,
  label: string,
  plan: DepartPlan,
  row: Expense | undefined,
  book: BookSpec,
  kind: NeedKind = 'transfer',
  quote?: string,
  coverageHeld = false,
): Need {
  const ref = plan.transferRef?.trim();
  const how = plan.transport?.trim();
  const covered = coverageHeld && !row;
  const specified = groundJourneySpecified(plan);
  // Nobody books a walk, so "not booked yet" would be the wrong thing to ask
  // for: what is missing is how long it takes, which is what leave-by needs.
  const unbookable = plan.payOnDay === true || (!!how && NEVER_BOOKED.test(how));
  const payOnDay = specified && unbookable;
  const pending = unbookable ? 'add how long it takes' : 'not booked yet';
  const timed = plan.transferAt?.trim()
    ? `the ${plan.transferAt.trim()}${plan.transferArr?.trim() ? `, in at ${plan.transferArr.trim()}` : ''}`
    : '';
  const way = [how, timed || (plan.journeyMin != null ? `${plan.journeyMin} min` : '')]
    .filter(Boolean)
    .join(', ');
  const state: NeedState = row ? 'paid' : ref || covered ? 'booked' : way ? 'planned' : 'open';
  const done = settles(kind, state, payOnDay);
  return {
    key,
    kind,
    label,
    detail:
      state === 'open'
        ? (quote ?? 'Not sorted yet')
        : state === 'planned'
          ? `${way} — ${payOnDay ? 'you pay on the day' : pending}`
          : way || STATE_WORD[state],
    state,
    done,
    evidence: row
      ? paymentWords(row)
      : covered
        ? `${way ? `${way} · ` : ''}on the same return ticket`
        : ref
          ? `${way ? `${way} · ` : ''}booking ${ref}`
          : way
            ? `${way} — ${payOnDay ? 'pay on the day' : pending}`
            : undefined,
    book,
    ...(row ? { paymentId: row.id } : {}),
    ...(covered ? { coveredBy: plan.coveredBy } : {}),
  };
}

const UK_TRANSFER: Omit<BookSpec, 'description'> = {
  category: 'Transportation',
  subcategory: 'Airport Transfer (UK)',
  shared: true,
  cityId: null,
  asksTransport: true,
};

/**
 * Everything still to sort out before this trip, and everything already
 * settled, in the order it tends to happen. Pure: the screen passes the data
 * and the clock.
 */
export function tripNeeds(
  trip: Trip,
  cities: City[],
  expenses: Expense[],
  stops: Stop[],
  now = Date.now(),
  /** Payments without a booking key, by the ride they match (see the end); callers omit it. */
  older = new Map<string, Expense>(),
): Need[] {
  const legs = cities
    .map((c) => ({ ...c, exit: legExit(c, expenses) }))
    .sort((a, b) => a.order - b.order);
  const out: Need[] = [];
  const ob = trip.outbound ?? {};
  const ukOut =
    paid(expenses, 'transfer-uk:out', 'Airport transfer (UK) — outbound') ??
    older.get('transfer-uk:out');
  const ukBack =
    paid(expenses, 'transfer-uk:back', 'Airport transfer (UK) — return') ??
    older.get('transfer-uk:back');
  // A ride is on its partner's ticket while that ticket is paid or reserved. Where older
  // records point both ways and each has a reference, nothing says which one holds it.
  const coverageHeld = (
    key: string,
    plan: DepartPlan | undefined,
    partnerKey: string,
    partner: DepartPlan | undefined,
    payment: Expense | undefined,
  ) =>
    plan?.coveredBy === partnerKey &&
    !!(
      payment ||
      (partner?.transferRef?.trim() && !(partner.coveredBy === key && plan.transferRef?.trim()))
    );

  // --- A ticket for every journey between places ---
  out.push(...ticketNeeds(trip, legs, expenses));

  // --- The London end: two journeys, not one ---
  // Getting home from the airport is not the way out in reverse — a different
  // hour, often a different airport, and sometimes nothing like the same fare.
  out.push(
    groundNeed(
      'transfer-uk:out',
      `Getting to ${ob.hub || 'the airport'}`,
      ob,
      ukOut,
      { ...UK_TRANSFER, description: 'Airport transfer (UK) — outbound' },
      'transfer-uk',
      quoted(rowFor(expenses, 'transfer-uk:out')),
      coverageHeld('transfer-uk:out', ob, 'transfer-uk:back', trip.homeward, ukBack),
    ),
    groundNeed(
      'transfer-uk:back',
      `Getting home from ${trip.homeward?.hub?.trim() || 'the airport'}`,
      trip.homeward ?? {},
      ukBack,
      { ...UK_TRANSFER, description: 'Airport transfer (UK) — return' },
      'transfer-uk',
      quoted(rowFor(expenses, 'transfer-uk:back')),
      coverageHeld('transfer-uk:back', trip.homeward, 'transfer-uk:out', ob, ukOut),
    ),
  );

  // --- Each city: the way in, the way out, and a bed where one is needed ---
  legs.forEach((leg, i) => {
    const name = leg.name || 'the next city';
    // How you arrived decides the word: a flight lands at an airport, a train
    // comes into a station.
    const arriveBy = (i === 0 ? ob.mode : legs[i - 1].exit?.mode) ?? 'flight';
    const arrivalPoint =
      leg.entry?.hub?.trim() ||
      (arriveBy === 'flight'
        ? 'the airport'
        : arriveBy === 'train'
          ? 'the station'
          : 'where you land');
    const inKey = `transfer-in:${leg.id}`;
    const outKey = `transfer-out:${leg.id}`;
    const inPayment = paid(expenses, inKey) ?? older.get(inKey);
    // The old single transfer key always paid for the way out.
    const outPayment = paid(expenses, outKey, undefined, `transfer:${leg.id}`) ?? older.get(outKey);
    if (leg.arrival)
      out.push(
        groundNeed(
          inKey,
          `Getting into ${name} from ${arrivalPoint}`,
          leg.entry ?? {},
          inPayment,
          {
            category: 'Transportation',
            subcategory: 'Airport Transfer (Abroad)',
            description: `Airport transfer into ${name}`,
            cityId: leg.id,
            asksTransport: true,
          },
          'transfer',
          undefined,
          coverageHeld(inKey, leg.entry, outKey, leg.exit, outPayment),
        ),
      );

    const exit = leg.exit ?? {};
    const hub = exit.hub?.trim() || (exit.mode === 'train' ? 'the station' : 'the airport');
    out.push(
      groundNeed(
        outKey,
        `Getting from ${name} to ${hub}`,
        // Where an older version put this transfer's reference in the flight's
        // slot, read it as what it is rather than asking for it again.
        exit,
        outPayment,
        {
          category: 'Transportation',
          subcategory: 'Airport Transfer (Abroad)',
          description: `Airport transfer — ${name}`,
          cityId: leg.id,
          asksTransport: true,
        },
        'transfer',
        undefined,
        coverageHeld(outKey, leg.exit, inKey, leg.entry, inPayment),
      ),
    );
    // No arrival, no way in on the list: this ride is still held, but names no
    // ticket to open, so its own form keeps every field.
    if (!leg.arrival) delete out.at(-1)!.coveredBy;

    if (leg.sleep !== 'hotel') return;
    const hotelKey = `hotel:${leg.id}`;
    const hotelRow = paid(expenses, hotelKey);
    const base = leg.base?.name?.trim();
    const hotelRef = leg.base?.bookingRef?.trim();
    // A hotel named in the research is a choice, not a room held for you.
    const state: NeedState = hotelRow ? 'paid' : hotelRef ? 'booked' : base ? 'planned' : 'open';
    out.push({
      key: hotelKey,
      kind: 'hotel',
      ...(hotelRow ? { paymentId: hotelRow.id } : {}),
      label: `Somewhere to stay in ${name}`,
      detail: state === 'planned' ? `${base} — chosen, not booked` : base || 'No hotel yet',
      state,
      done: settles('hotel', state),
      evidence: hotelRow ? paymentWords(hotelRow) : hotelRef ? `Booking ${hotelRef}` : base,
      book: {
        category: 'Accommodation',
        subcategory: 'Hotel',
        description: `Hotel — ${name}`,
        cityId: leg.id,
        asksPlace: true,
      },
    });
  });

  // --- The itinerary, one city at a time for a multi-city trip ---
  const research = researchCities(legs);
  const names = research.map((c) => c.name);
  const plan = trip.planText ?? '';
  if (research.length > 1) {
    for (const c of research) {
      const block = cityBlock(plan, c.name, names);
      out.push({
        key: `plan:${c.id}`,
        kind: 'plan',
        label: `A plan for ${c.name}`,
        detail: block?.trim() ? 'Written' : 'Not researched yet',
        state: block?.trim() ? 'settled' : 'open',
        done: !!block?.trim(),
        href: `#/trip/${trip.id}/prompt`,
      });
    }
  } else {
    out.push({
      key: 'plan',
      kind: 'plan',
      label: 'An itinerary',
      detail: plan.trim() ? 'Written' : 'Not researched yet',
      state: plan.trim() ? 'settled' : 'open',
      done: !!plan.trim(),
      href: `#/trip/${trip.id}/prompt`,
    });
  }

  // --- What the plan itself says to book ahead ---
  for (const s of [...stops].sort((a, b) => a.order - b.order)) {
    const ahead = s.bookAhead?.trim();
    if (!ahead || s.visited || s.offPlan) continue;
    const key = `book:${s.id}`;
    const row = paid(expenses, key);
    // A timed entry can be free, and the ledger only records what was paid —
    // so the reservation lives on the place it was made for.
    const ref = s.bookingRef?.trim();
    const state: NeedState = row ? 'paid' : ref || s.booked ? 'booked' : 'open';
    out.push({
      key,
      kind: 'book',
      ...(row ? { paymentId: row.id } : {}),
      label: `Book ${s.name} ahead`,
      detail: ahead,
      state,
      done: settles('book', state),
      evidence: row
        ? paymentWords(row)
        : ref
          ? `Booking ${ref}`
          : s.booked
            ? 'Reserved'
            : undefined,
      book: {
        category: 'Experiences',
        subcategory: 'Museum',
        description: s.name,
        cityId: s.cityId,
      },
    });
  }

  // --- Checking in, once the flight is close ---
  for (const d of tripDepartures(trip, legs)) {
    if (d.mode !== 'flight' || d.at < now || d.at - now > CHECKIN_WINDOW_MS) continue;
    out.push({
      key: `checkin:${d.key}`,
      kind: 'checkin',
      label: `Check in — ${d.from === 'home' ? 'flight out' : `flight from ${d.from}`}`,
      detail: d.plan.number ? `${d.plan.number}, ${d.wall.slice(11, 16)}` : d.wall.slice(11, 16),
      state: d.plan.checkedIn === true ? 'settled' : 'open',
      done: d.plan.checkedIn === true,
      evidence: d.plan.checkedIn ? 'Checked in' : undefined,
      departureKey: d.key,
    });
  }

  // The description predates booking keys. Only attribute it to one compatible service.
  for (const e of expenses) {
    if (e.need != null || !isPayment(e)) continue;
    const matches = out.filter(
      (n) =>
        n.book &&
        n.kind !== 'flight' &&
        n.book.category === e.category &&
        n.book.subcategory === e.subcategory &&
        (!e.cityId || n.book.cityId === e.cityId) &&
        n.book.description.trim().toLowerCase() === e.description.trim().toLowerCase(),
    );
    if (matches.length !== 1 || matches[0].paymentId) continue;
    const need = matches[0];
    // Who paid decides which ride is on whose ticket, so work the rides out again with it.
    if (need.book?.asksTransport)
      return tripNeeds(trip, cities, expenses, stops, now, older.set(need.key, e));
    need.paymentId = e.id;
    need.state = 'paid';
    need.evidence = paymentWords(e);
    need.done = true;
  }
  return out;
}

/**
 * What a stamped expense settles, in words, for a screen that has the row but
 * not the trip's needs: 'the ticket out', 'the ride to the airport'. So the
 * ledger can say which line of Before-you-go a row answers for, and what
 * deleting it would reopen.
 */
export function needWords(key: string | undefined): string {
  if (!key) return '';
  const [kind] = key.split(':');
  const back = key.endsWith(':back') || key.endsWith(':inbound');
  switch (kind) {
    case 'flight':
      if (key !== 'flight:outbound' && !back) return 'a ticket between two places';
      return back ? 'the ticket home' : 'the ticket out';
    case 'transfer-uk':
      return back ? 'getting home from the airport' : 'getting to the airport';
    case 'transfer-in':
      return 'the way in from the airport';
    case 'transfer-out':
    case 'transfer':
      return 'the way to the airport';
    case 'hotel':
      return 'somewhere to stay';
    case 'book':
      return 'a place booked ahead';
    default:
      return '';
  }
}

/**
 * The ones still outstanding — what the card leads with. A journey on another
 * ticket is not a second thing to buy: that ticket is, and says what it covers.
 */
export function outstanding(needs: Need[]): Need[] {
  return needs.filter((n) => !n.done && !n.coveredBy);
}

/** The document link targets worth opening for one departure: its ticket, then its ride. */
export function departureDocRefs(needs: Need[], departureKey: string): string[] {
  const ticket = needs.find((n) => n.kind === 'flight' && n.departureKey === departureKey);
  const owner = needs.find((n) => n.key === ticket?.coveredBy);
  const ride = needs.find(
    (n) =>
      n.key === (departureKey === 'outbound' ? 'transfer-uk:out' : `transfer-out:${departureKey}`),
  );
  const rideOwner = needs.find((n) => n.key === ride?.coveredBy);
  return [ticket, owner, ride, rideOwner].filter((n): n is Need => !!n).map(needDocRef);
}

/**
 * The trip has happened: every departure it knows about is behind us. A trip
 * can sit in Planning long after it is over, and asking someone to book a
 * flight they have already taken is worse than saying nothing.
 */
export function tripIsOver(trip: Trip, cities: City[], now = Date.now()): boolean {
  const deps = tripDepartures(trip, cities);
  return deps.length > 0 && deps.every((d) => d.at < now);
}

// ---- Booking one ----

/** The same journey the departure editor reads, never a second stored booking. */
export function bookingDetails(
  trip: Trip,
  need: Need,
  cities: City[],
  stops: Stop[],
  expenses: Expense[],
) {
  const legs = cities
    .map((c) => ({ ...c, exit: legExit(c, expenses) }))
    .sort((a, b) => a.order - b.order);
  const leg = legs.find((c) => c.id === need.book?.cityId);
  let plan: DepartPlan = {};
  let other: DepartPlan | undefined;
  let partnerKey: string | undefined;
  if (need.key === 'flight:outbound' || need.key === 'transfer-uk:out') {
    plan = trip.outbound ?? {};
    other = trip.homeward;
    if (need.kind === 'transfer-uk') partnerKey = 'transfer-uk:back';
  } else if (need.key === 'flight:inbound') plan = legs.at(-1)?.exit ?? {};
  else if (need.kind === 'flight') plan = legs.find((c) => c.id === need.departureKey)?.exit ?? {};
  else if (need.key === 'transfer-uk:back') {
    plan = trip.homeward ?? {};
    other = trip.outbound;
    partnerKey = 'transfer-uk:out';
  } else if (need.key.startsWith('transfer-in:')) {
    plan = leg?.entry ?? {};
    other = leg?.exit;
    partnerKey = `transfer-out:${leg?.id}`;
  } else if (need.kind === 'transfer') {
    plan = leg?.exit ?? {};
    if (leg?.arrival) {
      other = leg.entry;
      partnerKey = `transfer-in:${leg.id}`;
    }
  }
  const stop = stops.find((s) => need.key === `book:${s.id}`);
  let ref = plan.ref;
  if (need.book?.asksTransport) ref = plan.transferRef;
  else if (need.kind === 'hotel') ref = leg?.base?.bookingRef;
  else if (need.kind === 'book') ref = stop?.bookingRef;
  return {
    plan,
    ref,
    place: leg?.base?.name,
    bothWays: other?.coveredBy === need.key,
    other,
    partnerKey,
    /**
     * A ticket of its own (''), or the one it is said to be part of — named by
     * the departure it is for, so a city added before saving cannot make the
     * choice mean another flight (see anchorHomeTicket).
     */
    ticketBy:
      need.kind === 'flight'
        ? need.coveredBy === 'flight:inbound' && legs.at(-1)
          ? `flight:${legs.at(-1)!.id}`
          : (need.coveredBy ?? '')
        : '',
    ticketOnDay: plan.ticketOnDay ?? false,
    /** A train, coach or ferry: something that can be bought when you get there. */
    onDayPossible:
      need.kind === 'flight' && need.book?.subcategory !== 'Flight' && plan.mode !== 'flight',
    link: plan.link ?? '',
  };
}

/**
 * The journey fields a booking form shows, as it shows them: what it opened
 * with, compared on saving with what the trip says by then (see BookInput.opened).
 */
export function bookingFields(d: ReturnType<typeof bookingDetails>) {
  return {
    ref: d.ref?.trim() ?? '',
    place: d.place?.trim() ?? '',
    transport: d.plan.transport ?? '',
    journeyMin: d.plan.journeyMin ?? null,
    transferAt: d.plan.transferAt ?? '',
    transferArr: d.plan.transferArr ?? '',
    payOnDay: d.plan.payOnDay ?? false,
    bothWays: d.bothWays,
    ticketBy: d.ticketBy,
    ticketOnDay: d.ticketOnDay,
    link: d.link,
  };
}
export type BookingFields = ReturnType<typeof bookingFields>;

/** Locate the existing payment or waiting row, including pre-stamp records. */
export function expenseForNeed(expenses: Expense[], need: Need): Expense | undefined {
  const spec = need.book;
  if (!spec) return undefined;
  return (
    // A ticket's payment is the one for that flight. Another flight's, stamped
    // with the same place in the trip, must never be opened and overwritten.
    expenses.find((e) => e.id === need.paymentId) ??
    expenses.find((e) => e.id === need.waitingId && isWaitingExpense(e)) ??
    (need.kind !== 'flight'
      ? expenses.find((e) => isWaitingExpense(e) && needForRow([need], e))
      : undefined) ??
    expenses.find(
      (e) =>
        isWaitingExpense(e) &&
        e.need == null &&
        e.category === spec.category &&
        e.subcategory === spec.subcategory &&
        (need.kind === 'hotel' || need.kind === 'transfer'
          ? // A seeded row for the whole trip, or one already given this city;
            // never one another city's booking was waiting on. A transfer's
            // seed says which way it goes.
            (e.cityId == null || e.cityId === spec.cityId) &&
            !(need.key.startsWith('transfer-in:') && / — departure$/i.test(e.description)) &&
            !(need.key.startsWith('transfer-out:') && / — arrival$/i.test(e.description))
          : e.description.trim().toLowerCase() === spec.description.trim().toLowerCase()),
    )
  );
}

export interface BookInput {
  /** Forms supply the row shown on opening (null for none). Noninteractive
   * callers may omit it. Checked inside the write transaction, before any write.
   */
  expectedExpense?: Expense | null;
  /**
   * What a form showed for each journey field it is changing. A form sends
   * only the fields it changed — the rest stay as the trip has them now, so
   * a reference saved elsewhere since it opened is not put back — and one it
   * changed that has also changed since is refused rather than overwritten.
   */
  opened?: Partial<BookingFields>;
  /** A confirmed quote can seed a payment only for the party it was offered to. */
  quotePartySize?: number;
  /** What it came to, in sterling — the figure the ledger and the sheet keep. */
  amountGBP: number;
  /** What was actually charged, where that was not sterling. */
  amountLocal?: number;
  currency?: string;
  fxRate?: number | null;
  /**
   * The day `fxRate` was published for — it travels with the rate. Left out,
   * the payment has no rate date (a £ amount, or one typed by hand).
   */
  fxDate?: string;
  /** The £ was typed by hand, so no later rate may rewrite it. */
  gbpManual?: boolean;
  /** Saved with no £ yet: it prices itself from its own date's rate when online. */
  fxPending?: boolean;
  /** The clock times on a booked ride's ticket ('HH:MM'). */
  transferAt?: string;
  transferArr?: string;
  /** Bought on the day: knowing which ride it is settles it. */
  payOnDay?: boolean;
  /** Booking reference, where the thing booked has one. */
  ref?: string;
  /** How you get there, for a transfer. */
  transport?: string;
  journeyMin?: number | null;
  /** Where you are staying, for a hotel. */
  place?: string;
  /**
   * One ticket for the journey there and the journey back — a return bus into
   * town, a return coach to Stansted. Both journeys stay their own line (they
   * are two journeys), but coverage is shared, so one purchase
   * settles both rather than leaving the other reading as unsorted.
   */
  bothWays?: boolean;
  /** The need key of the ticket this one is part of; '' for a ticket of its own. */
  ticketBy?: string;
  /** Bought when you get there (a train, coach or ferry). */
  ticketOnDay?: boolean;
  /** Where it was found or is kept online: an ordinary web link. */
  link?: string;
  /** The day it was paid for; today unless said otherwise. */
  date?: string;
  paymentMethod?: string;
}

/**
 * Record a booking once: the travel detail where it belongs, and the payment
 * in the ledger, stamped with the need it settles.
 *
 * A skeleton row already seeded for this need (or matching its description) is
 * filled in rather than joined by a second row, so booking the £22 coach
 * leaves exactly one expense — and the amount is never typed again.
 */
export async function bookNeed(
  trip: Trip,
  need: Need,
  input: BookInput,
): Promise<{ expenseId: string | null; need: Need }> {
  return db.transaction('rw', db.trips, db.cities, db.stops, db.expenses, async () => {
    const current = await db.trips.get(trip.id);
    if (!current) throw new Error('This trip no longer exists.');
    trip = current;
    if (input.quotePartySize !== undefined && input.quotePartySize !== trip.partySize)
      throw new Error(
        'The party size changed. Close and reopen this booking to check the total paid.',
      );
    const legs = await db.cities.where('tripId').equals(trip.id).sortBy('order');
    const expenses = await db.expenses.where('tripId').equals(trip.id).toArray();
    const stops = await db.stops.where('tripId').equals(trip.id).toArray();
    const needsNow = tripNeeds(trip, legs, expenses, stops);
    const currentNeed = needsNow.find((n) => n.key === need.key);
    if (!currentNeed?.book) throw new Error('This booking is no longer part of the trip.');
    // The same key can come to mean another departure (a city added after the
    // last makes a different flight the one home): what this form was opened
    // for is not that one.
    if (currentNeed.departureKey !== need.departureKey)
      throw new Error('This journey changed since it was opened. Close and reopen it.');
    need = currentNeed;
    const last = legs[legs.length - 1];
    if (need.key === 'flight:inbound' && !last)
      throw new Error('Add the city you fly home from in Edit trip first.');
    const details = bookingDetails(trip, need, legs, stops, expenses);
    const now = bookingFields(details);
    for (const [k, was] of Object.entries(input.opened ?? {}) as [keyof BookingFields, unknown][])
      if (!same(was, now[k]) && !same((input as unknown as Record<string, unknown>)[k], now[k]))
        throw new Error('This booking changed elsewhere since it was opened. Close and reopen it.');
    // The ticket this journey is said to be on has to be one the trip still has.
    const ticketRefs = new Set(needsNow.filter((n) => n.kind === 'flight').map(needDocRef));
    if (
      input.ticketBy &&
      input.ticketBy !== details.ticketBy &&
      input.ticketBy !== 'flight:inbound' &&
      (!ticketRefs.has(input.ticketBy) || input.ticketBy === needDocRef(need))
    )
      throw new Error('That ticket is no longer part of the trip. Close and reopen this booking.');
    const ref = input.ref === undefined ? details.ref?.trim() : input.ref.trim();
    const place = input.place === undefined ? details.place?.trim() : input.place.trim();
    const partner = needsNow.find((n) => n.key === details.partnerKey);
    const paying = input.amountGBP > 0 || (input.amountLocal ?? 0) > 0;
    if (
      need.book?.asksTransport &&
      need.coveredBy &&
      (paying ||
        input.ref !== undefined ||
        input.bothWays !== undefined ||
        input.payOnDay !== undefined)
    )
      throw new Error(
        'This journey is on a shared ticket. Open that ticket to change the purchase.',
      );
    // One reference on both rides, however it was typed, is one ticket. A different one
    // there, or none here to match it, is a ticket of its own.
    const otherRef = details.other?.transferRef?.trim();
    if (
      input.bothWays === true &&
      (!partner ||
        partner.paymentId ||
        (!details.bothWays && otherRef && otherRef.toLowerCase() !== ref?.toLowerCase()))
    )
      throw new Error('The other journey is unavailable or already has a ticket of its own.');
    // Left as it was, the tick still stands, even where the other ride has since been
    // paid for by itself: that payment already comes first when the trip is read.
    const both = input.bothWays ?? details.bothWays;
    const existing = expenseForNeed(expenses, need);
    // A live-query warning cannot close the race between a tap and a synced
    // write. Compare the form's snapshot before changing either half of the
    // booking, so a rejected payment leaves the journey untouched too.
    if (
      paying &&
      input.expectedExpense !== undefined &&
      !same(input.expectedExpense, existing ?? null)
    )
      throw new Error('The payment changed elsewhere. Close and reopen this booking to review it.');
    // Exactly one booking line, the way withFxNote keeps exactly one FX line:
    // a reference changed anywhere else (a departure editor, a restored older
    // backup) must not leave the one it replaced sitting in the sheet beside
    // it. Only a bare `Booking <ref>` segment goes — an authored note stays.
    const wasBooking = details.ref?.trim() ? `Booking ${details.ref.trim()}` : '';
    const notes = [
      ...(existing?.notes
        .split(' · ')
        .map((s) => s.trim())
        .filter((s) => s && s !== wasBooking && !/^Booking \S+$/.test(s)) ?? []),
      ...(ref ? [`Booking ${ref}`] : []),
    ].join(' · ');
    const result = async (expenseId: string | null) => ({
      expenseId,
      need: tripNeeds(
        (await db.trips.get(trip.id))!,
        await db.cities.where('tripId').equals(trip.id).toArray(),
        await db.expenses.where('tripId').equals(trip.id).toArray(),
        await db.stops.where('tripId').equals(trip.id).toArray(),
      ).find((n) => n.key === need.key)!,
    });
    // How you are getting there, for whichever journey this need is.
    const journey = {
      ...(input.transport !== undefined ? { transport: input.transport.trim() || undefined } : {}),
      ...(input.journeyMin !== undefined ? { journeyMin: input.journeyMin ?? undefined } : {}),
      ...(input.transferAt !== undefined
        ? { transferAt: input.transferAt.trim() || undefined }
        : {}),
      ...(input.transferArr !== undefined
        ? { transferArr: input.transferArr.trim() || undefined }
        : {}),
      ...(input.payOnDay !== undefined ? { payOnDay: input.payOnDay } : {}),
      ...(input.ref !== undefined || (paying && ref) ? { transferRef: ref || undefined } : {}),
    };
    // A timetable-only save says nothing about whose ticket either ride is on.
    const purchase = paying || input.ref !== undefined || input.bothWays !== undefined;
    // Any other save of a ride that has its ticket takes it off the other ride's.
    const holds = purchase && !!(ref || need.paymentId || paying);
    const journeyChanged = Object.keys(journey).length > 0 || holds;
    const nextCoverage = purchase
      ? both && holds
        ? need.key
        : undefined
      : details.other?.coveredBy;
    const coverageChanged =
      nextCoverage !== details.other?.coveredBy && (nextCoverage === need.key || details.bothWays);
    const merge = (plan?: DepartPlan) => {
      const next = { ...plan, ...journey };
      if (holds) delete next.coveredBy;
      return next;
    };
    const legOf = (prefix: string) => legs.find((c) => c.id === need.key.slice(prefix.length));

    // --- The structured half: the reference goes on the thing it books ---
    if (need.kind === 'flight') {
      const before = details.plan;
      const plan: DepartPlan = {
        ...before,
        ...(input.ref !== undefined ? { ref: ref || undefined } : {}),
        ...(input.ticketOnDay !== undefined ? { ticketOnDay: input.ticketOnDay || undefined } : {}),
        ...(input.link !== undefined ? { link: safeLink(input.link) } : {}),
      };
      if (input.ticketBy !== undefined && input.ticketBy !== details.ticketBy) {
        // Its own ticket is a statement too, and clears the older way of saying
        // otherwise along with the newer one. The ticket home is named by the
        // leg it leaves (see anchorHomeTicket).
        plan.ticketBy =
          input.ticketBy === 'flight:inbound' && last
            ? `flight:${last.id}`
            : input.ticketBy || undefined;
        plan.throughTicket = undefined;
      }
      // Bought on its own after all: what it was part of no longer answers for it.
      if (input.amountGBP > 0 || (input.amountLocal ?? 0) > 0) plan.ticketBy = undefined;
      for (const k of Object.keys(plan) as (keyof DepartPlan)[])
        if (plan[k] === undefined) delete plan[k];
      if (!same(plan, before)) {
        if (need.key === 'flight:outbound')
          await db.trips.update(trip.id, { outbound: plan, updatedAt: Date.now() });
        else if (need.departureKey) await db.cities.update(need.departureKey, { exit: plan });
      }
    }
    const coverage = { ...details.other, coveredBy: nextCoverage };
    if (need.kind === 'transfer-uk' && (journeyChanged || coverageChanged)) {
      const isOut = need.key === 'transfer-uk:out';
      await db.trips.update(trip.id, {
        ...(isOut && journeyChanged ? { outbound: merge(trip.outbound) } : {}),
        ...(!isOut && journeyChanged ? { homeward: merge(trip.homeward) } : {}),
        ...(isOut && coverageChanged ? { homeward: coverage } : {}),
        ...(!isOut && coverageChanged ? { outbound: coverage } : {}),
        updatedAt: Date.now(),
      });
    }
    if (need.kind === 'transfer' && (journeyChanged || coverageChanged)) {
      const inbound = need.key.startsWith('transfer-in:');
      const leg = legOf(inbound ? 'transfer-in:' : 'transfer-out:');
      if (leg)
        await db.cities.update(leg.id, {
          ...(inbound && journeyChanged ? { entry: merge(leg.entry) } : {}),
          ...(!inbound && journeyChanged
            ? { exit: merge(paying || input.ref !== undefined ? details.plan : leg.exit) }
            : {}),
          ...(inbound && coverageChanged ? { exit: { ...leg.exit, coveredBy: nextCoverage } } : {}),
          ...(!inbound && coverageChanged ? { entry: coverage } : {}),
        });
    }
    if (need.kind === 'hotel') {
      const leg = legOf('hotel:');
      if (leg && (input.place !== undefined || input.ref !== undefined))
        await db.cities.update(leg.id, {
          base: {
            ...leg.base,
            ...(input.place !== undefined ? { name: place || undefined } : {}),
            ...(input.ref !== undefined ? { bookingRef: ref || undefined } : {}),
          },
        });
    }
    if (need.kind === 'book') {
      const stopId = need.key.slice('book:'.length);
      await db.stops.update(stopId, {
        booked: true,
        ...(input.ref !== undefined ? { bookingRef: ref || undefined } : {}),
      });
    }
    // --- The ledger half ---
    // Nothing paid, nothing to record. A charge in a currency with no rate yet
    // still counts: it has an amount, just not a £ one.
    if (!need.book || !(input.amountGBP > 0 || (input.amountLocal ?? 0) > 0)) {
      if (existing && !existing.skeleton && input.ref !== undefined)
        await db.expenses.update(existing.id, { notes });
      return result(null);
    }
    const spec = need.book;
    const all = expenses;
    // A return ticket says so in its description, the way the spending sheet has
    // always said it — so the insight that reads what one journey costs can halve
    // it, instead of counting a £24 return as £24 each way.
    const description =
      existing &&
      !existing.skeleton &&
      existing.description !== spec.description &&
      existing.description !== 'Airport transfer (UK) (Return)'
        ? existing.description
        : both && need.kind === 'transfer-uk'
          ? 'Airport transfer (UK) (Return)'
          : spec.description;
    const fields = {
      cityId: spec.cityId ?? null,
      date: input.date || existing?.date || todayIso(),
      destination: spec.shared
        ? sharedDestination(legs)
        : (legs.find((c) => c.id === spec.cityId)?.name ?? ''),
      category: spec.category,
      subcategory: spec.subcategory,
      description,
      paymentMethod:
        input.paymentMethod ||
        existing?.paymentMethod ||
        lastPaymentMethod(all, trip.id) ||
        'Online Payment',
      amountGBP: input.amountGBP,
      amountLocal: input.amountLocal ?? 0,
      // The rate actually used goes in Notes, the way a row captured on the
      // ground records it — the exported sheet has no column for it.
      notes: withFxNote(
        notes,
        input.currency ?? 'GBP',
        input.gbpManual ? null : (input.fxRate ?? null),
      ),
      currency: input.currency?.trim().toUpperCase() || 'GBP',
      fxRate: input.fxRate ?? null,
      // Replaced with the rate, never left beside a different one.
      fxDate: input.fxRate != null && !input.gbpManual ? input.fxDate : undefined,
      gbpManual: input.gbpManual ?? true,
      fxPending: input.fxPending ?? false,
      ...(spec.shared ? { shared: true } : {}),
      need: need.key,
      needLeg: need.key === 'flight:inbound' ? last?.id : undefined,
      skeleton: false,
    };

    if (existing) {
      await db.expenses.update(existing.id, fields);
      return result(existing.id);
    }
    const id = newId();
    await db.expenses.add({
      id,
      tripId: trip.id,
      ...fields,
      order: all.length,
      createdAt: Date.now(),
    });
    return result(id);
  });
}

/**
 * Tick (or untick) checking in for one departure: that tick and nothing else,
 * on the departure as it is now — never the one a screen loaded earlier, which
 * would put back a reference or a hub changed since.
 */
export async function setCheckedIn(
  trip: Pick<Trip, 'id'>,
  departureKey: string,
  value: boolean,
): Promise<void> {
  await db.transaction('rw', db.trips, db.cities, async () => {
    if (departureKey === 'outbound') {
      const current = await db.trips.get(trip.id);
      if (current)
        await db.trips.update(trip.id, {
          outbound: { ...current.outbound, checkedIn: value },
          updatedAt: Date.now(),
        });
      return;
    }
    const leg = await db.cities.get(departureKey);
    if (leg) await db.cities.update(leg.id, { exit: { ...leg.exit, checkedIn: value } });
  });
}
