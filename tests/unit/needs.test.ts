import { describe, it, expect } from 'vitest';
import {
  bookingDetails,
  departureDocRefs,
  expenseForNeed,
  needForRow,
  needDocRef,
  needWords,
  outstanding,
  tripIsOver,
  tripNeeds,
  type Need,
} from '../../src/lib/needs';
import type { City, DepartPlan, Expense, Stop, Trip } from '../../src/lib/db';

const NOW = Date.parse('2026-12-01T09:00:00Z');

function trip(over: Partial<Trip> = {}): Trip {
  return {
    id: 't1',
    name: '',
    type: 'weekend',
    startDate: '2026-12-11',
    endDate: '2026-12-12',
    partySize: 2,
    returnFlightAt: '2026-12-12T19:30',
    accommodation: true,
    status: 'planning',
    planText: '',
    order: 0,
    createdAt: 1,
    updatedAt: 1,
    outbound: { at: '2026-12-11T06:00', tz: 'Europe/London', hub: 'STN', number: 'FR5767' },
    ...over,
  };
}

function leg(over: Partial<City> = {}): City {
  return {
    id: 'c1',
    tripId: 't1',
    name: 'Faro',
    currency: 'EUR',
    order: 0,
    arrival: '2026-12-11T09:25',
    departure: '2026-12-12T19:30',
    sleep: 'hotel',
    tz: 'Europe/Lisbon',
    exit: { hub: 'FAO', number: 'U22412' },
    ...over,
  };
}

function expense(over: Partial<Expense> = {}): Expense {
  return {
    id: 'e1',
    tripId: 't1',
    cityId: null,
    date: '2026-11-20',
    destination: 'Faro',
    category: 'Transportation',
    subcategory: 'Flight',
    description: 'Outbound flight',
    paymentMethod: 'Online Payment',
    amountGBP: 38,
    amountLocal: 0,
    notes: '',
    currency: 'GBP',
    fxRate: null,
    skeleton: false,
    order: 0,
    createdAt: 1,
    ...over,
  };
}

function stop(over: Partial<Stop> = {}): Stop {
  return {
    id: 's1',
    tripId: 't1',
    cityId: 'c1',
    name: 'Igreja do Carmo',
    notes: '',
    checklist: [],
    visited: false,
    order: 0,
    createdAt: 1,
    ...over,
  };
}

const keys = (ns: { key: string }[]) => ns.map((n) => n.key);

describe('what is left before a trip', () => {
  // The way in from the airport and the way out to it are two journeys: a
  // different direction, a different hour, often a different mode and fare.
  it('asks for both tickets, both London transfers, both city transfers, a bed and a plan', () => {
    const todo = outstanding(tripNeeds(trip(), [leg()], [], [], NOW));
    expect(keys(todo)).toEqual([
      'flight:outbound',
      'flight:inbound',
      'transfer-uk:out',
      'transfer-uk:back',
      'transfer-in:c1',
      'transfer-out:c1',
      'hotel:c1',
      'plan',
    ]);
  });

  it('asks nothing about the way in when the leg has no arrival to get in from', () => {
    const todo = keys(outstanding(tripNeeds(trip(), [leg({ arrival: undefined })], [], [], NOW)));
    expect(todo).not.toContain('transfer-in:c1');
    expect(todo).toContain('transfer-out:c1');
  });

  it('asks for no bed when no night is paid for', () => {
    const todo = outstanding(tripNeeds(trip(), [leg({ sleep: 'none' })], [], [], NOW));
    expect(keys(todo)).not.toContain('hotel:c1');
  });

  // Derived, not ticked: a booking reference *is* the booked flight.
  it('reads a booking reference as the ticket being booked', () => {
    const t = trip({ outbound: { ...trip().outbound, ref: 'XY12AB' } });
    const needs = tripNeeds(t, [leg({ exit: { hub: 'FAO', ref: 'ZZ99' } })], [], [], NOW);
    const done = needs.filter((n) => n.done);
    expect(keys(done)).toContain('flight:outbound');
    expect(keys(done)).toContain('flight:inbound');
    expect(needs.find((n) => n.key === 'flight:outbound')?.evidence).toBe('Booking XY12AB');
  });

  // A ride you buy at the machine is sorted once you know which ride it is —
  // but it is not booked, and the card says so rather than implying a ticket.
  // Picking "Coach" from a list is choosing how to travel, not holding a
  // ticket. Before this, it quietly moved the ride into "already sorted" — and
  // a coach you never booked is a flight you miss.
  it('does not take knowing how as having sorted it', () => {
    const t = trip({
      outbound: { ...trip().outbound, transport: 'National Express', journeyMin: 75 },
    });
    const uk = tripNeeds(t, [leg()], [], [], NOW).find((n) => n.key === 'transfer-uk:out')!;
    expect(uk.state).toBe('planned');
    expect(uk.done).toBe(false);
    expect(uk.detail).toBe('National Express, 75 min — not booked yet');
  });

  it('settles a ride you buy on the day, once you say that is what it is', () => {
    const t = trip({
      outbound: {
        ...trip().outbound,
        transport: 'National Express',
        journeyMin: 75,
        payOnDay: true,
      },
    });
    const uk = tripNeeds(t, [leg()], [], [], NOW).find((n) => n.key === 'transfer-uk:out')!;
    expect(uk.done).toBe(true);
    expect(uk.state).toBe('planned');
    expect(uk.detail).toBe('National Express, 75 min — you pay on the day');
    expect(uk.evidence).toBe('National Express, 75 min — pay on the day');
  });

  // Nobody books a walk or the metro, so saying so twice is friction.
  it('takes a walk or the metro as needing no booking at all', () => {
    const city = tripNeeds(
      trip(),
      [leg({ exit: { hub: 'FAO', transport: 'Metro', journeyMin: 20 } })],
      [],
      [],
      NOW,
    ).find((n) => n.key === 'transfer-out:c1')!;
    expect(city.done).toBe(true);
  });

  it.each(['Taxi', 'Uber', 'Cab'])(
    '%s needs an explicit booking or pay-on-day decision',
    (transport) => {
      const needs = (extra = {}) =>
        tripNeeds(
          trip(),
          [leg({ exit: { transport, journeyMin: 30, ...extra } })],
          [],
          [],
          NOW,
        ).find((n) => n.key === 'transfer-out:c1')!;
      expect(needs()).toMatchObject({ state: 'planned', done: false });
      expect(needs({ payOnDay: false }).done).toBe(false);
      expect(needs({ payOnDay: true }).done).toBe(true);
      expect(needs({ transferRef: 'PREBOOKED' })).toMatchObject({ state: 'booked', done: true });
    },
  );

  it('labels the original quote basis even after the party changes', () => {
    const row = expense({
      skeleton: true,
      amountGBP: 0,
      need: 'flight:outbound',
      quote: { amountGBP: 80, note: '£40 each × 2, as quoted' },
    });
    const need = tripNeeds(trip({ partySize: 3 }), [leg()], [row], [], NOW).find(
      (n) => n.key === 'flight:outbound',
    )!;
    expect(need.detail).toContain('historical quote £80 (£40 each × 2, as quoted)');
    expect(need.state).toBe('open');
  });

  // A booked coach has a timetable on the ticket, and the leave-by time should
  // count back from it rather than from a journey length nobody measured.
  it('reads the booked ride’s own clock times', () => {
    const uk = tripNeeds(
      trip({
        outbound: {
          ...trip().outbound,
          transport: 'National Express',
          transferAt: '04:35',
          transferArr: '05:50',
          transferRef: 'NX7788',
        },
      }),
      [leg()],
      [],
      [],
      NOW,
    ).find((n) => n.key === 'transfer-uk:out')!;
    expect(uk.state).toBe('booked');
    expect(uk.detail).toContain('the 04:35, in at 05:50');
    expect(uk.evidence).toContain('booking NX7788');
  });

  // The bug this replaces: a coach reference written where the flight's lives
  // meant booking the £22 transfer marked the flight home as booked too.
  it('never reads a transfer’s reference as the flight’s, or the other way round', () => {
    const coach = tripNeeds(
      trip(),
      [leg({ exit: { hub: 'FAO', transferRef: 'NX7788' } })],
      [],
      [],
      NOW,
    );
    expect(coach.find((n) => n.key === 'transfer-out:c1')?.state).toBe('booked');
    expect(coach.find((n) => n.key === 'flight:inbound')?.done).toBe(false);
    const flight = tripNeeds(trip(), [leg({ exit: { hub: 'FAO', ref: 'ZZ99' } })], [], [], NOW);
    expect(flight.find((n) => n.key === 'flight:inbound')?.state).toBe('booked');
    expect(flight.find((n) => n.key === 'transfer-out:c1')?.done).toBe(false);
  });

  // An older version wrote a transfer's reference into the flight's slot. The
  // payment it was recorded against says which it really is, so a booked coach
  // stops reading as a booked flight home — on data already on the phone.
  it('reads a reference an older version put in the flight’s slot as the coach’s', () => {
    const needs = tripNeeds(
      trip(),
      [leg({ exit: { hub: 'FAO', ref: 'NX7788' } })],
      [
        expense({
          need: 'transfer:c1',
          amountGBP: 9,
          subcategory: 'Airport Transfer (Abroad)',
          notes: 'Booking NX7788',
        }),
      ],
      [],
      NOW,
    );
    expect(needs.find((n) => n.key === 'flight:inbound')?.done).toBe(false);
    expect(needs.find((n) => n.key === 'transfer-out:c1')?.state).toBe('paid');
  });

  it('names the airport you get home from, where the option said which', () => {
    const t = trip({ homeward: { hub: 'LGW' } });
    expect(
      tripNeeds(t, [leg()], [], [], NOW).find((n) => n.key === 'transfer-uk:back')?.label,
    ).toBe('Getting home from LGW');
  });

  // A hotel named in the research is a choice; a room is held or it is not.
  it('does not call a chosen hotel a booked one', () => {
    const chosen = tripNeeds(trip(), [leg({ base: { name: 'Hotel Faro' } })], [], [], NOW).find(
      (n) => n.key === 'hotel:c1',
    )!;
    expect(chosen.done).toBe(false);
    expect(chosen.detail).toBe('Hotel Faro — chosen, not booked');
    const held = tripNeeds(
      trip(),
      [leg({ base: { name: 'Hotel Faro', bookingRef: 'HB-991' } })],
      [],
      [],
      NOW,
    ).find((n) => n.key === 'hotel:c1')!;
    expect(held.done).toBe(true);
    expect(held.evidence).toBe('Booking HB-991');
  });

  // Booked before the two directions were told apart: the payment it recorded
  // was the way out, and it still settles that one.
  it('keeps a transfer paid for under the old single key', () => {
    const needs = tripNeeds(
      trip(),
      [leg()],
      [expense({ need: 'transfer:c1', amountGBP: 9, subcategory: 'Airport Transfer (Abroad)' })],
      [],
      NOW,
    );
    expect(needs.find((n) => n.key === 'transfer-out:c1')?.state).toBe('paid');
    expect(needs.find((n) => n.key === 'transfer-in:c1')?.done).toBe(false);
  });

  // A £9 return bus ticket is a ticket for the way back too. The two journeys
  // keep their own lines, but only one of them holds the money — and before
  // this the other read as merely planned once a plain mode stopped settling.
  it('counts the other direction as held when one return ticket covers it', () => {
    const back = tripNeeds(
      trip(),
      [
        leg({
          entry: { transport: 'Próximo bus', journeyMin: 20 },
          exit: {
            hub: 'FAO',
            transport: 'Próximo bus',
            journeyMin: 20,
            coveredBy: 'transfer-in:c1',
          },
        }),
      ],
      [expense({ need: 'transfer-in:c1', amountGBP: 9 })],
      [],
      NOW,
    ).find((n) => n.key === 'transfer-out:c1')!;
    expect(back.state).toBe('booked');
    expect(back.done).toBe(true);
    expect(back.evidence).toContain('on the same return ticket');

    const uk = trip({
      outbound: { transferAt: '04:00' },
      homeward: { coveredBy: 'transfer-uk:out', transferAt: '22:30' },
    });
    const returnRide = (t: Trip, rows: Expense[] = []) =>
      tripNeeds(t, [], rows, [], NOW).find((n) => n.key === 'transfer-uk:back')!;
    expect(returnRide(uk)).toMatchObject({ state: 'planned', done: false });
    expect(returnRide(uk).coveredBy).toBeUndefined();
    const owner = { ...uk, outbound: { ...uk.outbound, transferRef: 'RETURN' } };
    expect(returnRide(owner)).toMatchObject({ state: 'booked', coveredBy: 'transfer-uk:out' });
    const separate = expense({ id: 'return', need: 'transfer-uk:back', amountGBP: 17 });
    expect(returnRide(owner, [separate])).toMatchObject({ state: 'paid', paymentId: 'return' });
    expect(returnRide(owner, [separate]).coveredBy).toBeUndefined();
    const reserved = { ...owner, homeward: { transferRef: 'OWN', transferAt: '22:30' } };
    expect(returnRide(reserved).evidence).toContain('booking OWN');
    expect(returnRide(reserved).coveredBy).toBeUndefined();
    const old = expense({ need: 'transfer:c1', amountGBP: 9 });
    const reverse = tripNeeds(
      trip(),
      [leg({ entry: { coveredBy: 'transfer-out:c1' } })],
      [old],
      [],
      NOW,
    );
    expect(reverse.find((n) => n.key === 'transfer-in:c1')).toMatchObject({
      coveredBy: 'transfer-out:c1',
      done: true,
    });

    // Whichever ride holds the ticket, and however older records say so.
    const words: Record<string, string> = {
      'transfer-uk:out': 'Airport transfer (UK) — outbound',
      'transfer-uk:back': 'Airport transfer (UK) — return',
      'transfer-in:c1': 'Airport transfer into Faro',
      'transfer-out:c1': 'Airport transfer — Faro',
    };
    for (const [own, other, first] of [
      ['transfer-uk:out', 'transfer-uk:back', true],
      ['transfer-uk:back', 'transfer-uk:out', false],
      ['transfer-in:c1', 'transfer-out:c1', true],
      ['transfer-out:c1', 'transfer-in:c1', false],
    ] as const) {
      const rides = (mine: DepartPlan, theirs: DepartPlan, rows: Expense[] = []) => {
        const [there, back] = first ? [mine, theirs] : [theirs, mine];
        const needs = tripNeeds(
          trip({ outbound: there, homeward: back }),
          [leg({ entry: there, exit: back })],
          rows,
          [],
          NOW,
        );
        return [own, other].map((key) => {
          const { state, coveredBy } = needs.find((n) => n.key === key)!;
          return coveredBy ? `${state} on ${coveredBy}` : state;
        });
      };
      // Pointers both ways: the one reference, or the one payment, says whose ticket it is.
      const crossed = { mine: { coveredBy: other }, theirs: { coveredBy: own } };
      expect(rides({ ...crossed.mine, transferRef: 'R' }, crossed.theirs)).toEqual([
        'booked',
        `booked on ${own}`,
      ]);
      expect(
        rides(crossed.mine, { ...crossed.theirs, transferRef: 'OLD' }, [expense({ need: own })]),
      ).toEqual(['paid', `booked on ${own}`]);
      // With a reference on each, the same one or not, neither can be named the holder.
      for (const transferRef of ['A', 'B'])
        expect(
          rides({ ...crossed.mine, transferRef: 'A' }, { ...crossed.theirs, transferRef }),
        ).toEqual(['booked', 'booked']);
      // With one pointer it can, even where the covered ride has a copy of the reference.
      expect(rides({ transferRef: 'A' }, { ...crossed.theirs, transferRef: 'A' })).toEqual([
        'booked',
        `booked on ${own}`,
      ]);

      // A payment with no booking key is still its own ride's, and still covers the other.
      const older = expense({
        subcategory: own.startsWith('transfer-uk')
          ? 'Airport Transfer (UK)'
          : 'Airport Transfer (Abroad)',
        description: words[own],
      });
      expect(rides({ coveredBy: other }, { transferRef: 'THEIRS' }, [older])).toEqual([
        'paid',
        'booked',
      ]);
      expect(rides({}, { coveredBy: own }, [older])).toEqual(['paid', `booked on ${own}`]);
    }

    // Clearing the leg's arrival drops the way in from the list, not the ticket bought
    // for it: the way out is still held, and names no shared ticket that can't be opened.
    for (const [entry, rows] of [
      [{ transferRef: 'IN' }, []],
      [{}, [expense({ need: 'transfer-in:c1' })]],
    ] as [DepartPlan, Expense[]][]) {
      const out = tripNeeds(
        trip(),
        [leg({ arrival: undefined, entry, exit: { coveredBy: 'transfer-in:c1' } })],
        rows,
        [],
        NOW,
      ).find((n) => n.key === 'transfer-out:c1')!;
      expect(out).toMatchObject({ state: 'booked', done: true });
      expect(out.coveredBy).toBeUndefined();
    }
  });

  // The £22 coach: one payment settles the requirement and is the expense.
  it('reads a payment stamped with the need as that need being met', () => {
    const paid = [
      expense({ id: 'e1', need: 'transfer-uk:back', amountGBP: 22 }),
      expense({ id: 'e2', need: 'hotel:c1', amountGBP: 60, category: 'Accommodation' }),
    ];
    const needs = tripNeeds(trip(), [leg()], paid, [], NOW);
    expect(needs.find((n) => n.key === 'transfer-uk:back')?.done).toBe(true);
    expect(needs.find((n) => n.key === 'transfer-uk:back')?.evidence).toBe('£22');
    expect(needs.find((n) => n.key === 'hotel:c1')?.done).toBe(true);
  });

  // A skeleton row is a placeholder, not a payment, and never resolves anything.
  it('ignores an unfilled skeleton row', () => {
    const skeletons = [expense({ need: 'flight:outbound', amountGBP: 0, skeleton: true })];
    const needs = tripNeeds(trip(), [leg()], skeletons, [], NOW);
    expect(needs.find((n) => n.key === 'flight:outbound')?.done).toBe(false);
  });

  it('wants a plan per city on a multi-city trip, and knows which one is written', () => {
    const legs = [leg(), leg({ id: 'c2', name: 'Seville', order: 1 })];
    const t = trip({ planText: '# Faro\n\n## Route\n\n### Igreja do Carmo\n' });
    const needs = tripNeeds(t, legs, [], [], NOW);
    expect(needs.find((n) => n.key === 'plan:c1')?.done).toBe(true);
    expect(needs.find((n) => n.key === 'plan:c2')?.done).toBe(false);
    expect(needs.find((n) => n.key === 'plan')).toBeUndefined();
  });

  it('carries a place the plan says to book ahead, until it is paid for or visited', () => {
    const stops = [stop({ bookAhead: 'Timed entry, book a week ahead' })];
    const needs = tripNeeds(trip(), [leg()], [], stops, NOW);
    const book = needs.find((n) => n.key === 'book:s1')!;
    expect(book.done).toBe(false);
    expect(book.detail).toBe('Timed entry, book a week ahead');
    expect(
      tripNeeds(
        trip(),
        [leg()],
        [expense({ need: 'book:s1', amountGBP: 14, category: 'Experiences' })],
        stops,
        NOW,
      ).find((n) => n.key === 'book:s1')?.done,
    ).toBe(true);
    expect(
      keys(tripNeeds(trip(), [leg()], [], [stop({ bookAhead: 'x', visited: true })], NOW)),
    ).not.toContain('book:s1');
    expect(keys(tripNeeds(trip(), [leg()], [], [stop()], NOW))).not.toContain('book:s1');
    expect(
      keys(
        tripNeeds(trip(), [leg()], [], [stop({ bookAhead: 'Old obligation', offPlan: true })], NOW),
      ),
    ).not.toContain('book:s1');
  });

  // Some reservations cost nothing — a free timed entry, a slot at a library.
  // The ledger only records what was paid, so it can never answer for those;
  // before this they stayed outstanding until the trip was over.
  it('takes a reservation that cost nothing as booked', () => {
    const free = tripNeeds(
      trip(),
      [leg()],
      [],
      [stop({ bookAhead: 'Free timed entry, book ahead', booked: true })],
      NOW,
    ).find((n) => n.key === 'book:s1')!;
    expect(free.done).toBe(true);
    expect(free.evidence).toBe('Reserved');
    const withRef = tripNeeds(
      trip(),
      [leg()],
      [],
      [stop({ bookAhead: 'x', bookingRef: 'MU-4412' })],
      NOW,
    ).find((n) => n.key === 'book:s1')!;
    expect(withRef.evidence).toBe('Booking MU-4412');
  });

  // The one thing nothing in the data can answer — and only worth asking late.
  it('asks about checking in only once the flight is close, and takes the tick', () => {
    expect(keys(tripNeeds(trip(), [leg()], [], [], NOW))).not.toContain('checkin:outbound');
    const close = Date.parse('2026-12-10T08:00:00Z');
    const needs = tripNeeds(trip(), [leg()], [], [], close);
    expect(keys(needs)).toContain('checkin:outbound');
    expect(needs.find((n) => n.key === 'checkin:outbound')?.done).toBe(false);
    const ticked = trip({ outbound: { ...trip().outbound, checkedIn: true } });
    expect(
      tripNeeds(ticked, [leg()], [], [], close).find((n) => n.key === 'checkin:outbound')?.done,
    ).toBe(true);
  });

  it('empties itself completely once the trip is together', () => {
    const t = trip({
      planText: '## Route\n\n### Igreja do Carmo\n',
      outbound: {
        ...trip().outbound,
        ref: 'XY12AB',
        transport: 'National Express',
        journeyMin: 75,
        payOnDay: true,
      },
    });
    const legs = [
      leg({
        entry: { transport: 'Próximo bus', journeyMin: 20, payOnDay: true },
        exit: {
          hub: 'FAO',
          ref: 'ZZ99',
          transport: 'Próximo bus',
          journeyMin: 20,
          payOnDay: true,
        },
        base: { name: 'Hotel Faro', bookingRef: 'HB-991' },
      }),
    ];
    const paid = [expense({ need: 'transfer-uk:back', amountGBP: 22 })];
    expect(outstanding(tripNeeds(t, legs, paid, [], NOW))).toEqual([]);
  });

  // Rows captured before the stamp existed, or typed by hand into Expenses:
  // a flight already paid for must not be asked for again.
  it('reads an unstamped payment with the seeded description as that need met', () => {
    const old = [
      expense({ id: 'o1', description: 'Outbound flight', amountGBP: 57.6 }),
      expense({ id: 'o2', description: 'Inbound flight', amountGBP: 85 }),
    ];
    const needs = tripNeeds(trip(), [leg()], old, [], NOW);
    expect(needs.find((n) => n.key === 'flight:outbound')?.done).toBe(true);
    expect(needs.find((n) => n.key === 'flight:inbound')?.done).toBe(true);
  });

  it('does not let one unstamped row settle a different need', () => {
    const old = [expense({ description: 'Groceries', category: 'Food', amountGBP: 12 })];
    const needs = tripNeeds(trip(), [leg()], old, [], NOW);
    expect(needs.find((n) => n.key === 'flight:outbound')?.done).toBe(false);
  });

  it('says nothing at all for a trip with no legs yet', () => {
    const needs = tripNeeds(trip({ outbound: undefined }), [], [], [], NOW);
    expect(keys(needs)).not.toContain('transfer:c1');
    expect(keys(needs)).toContain('plan');
  });

  // A trip can sit in Planning long after it happened. Asking someone to book
  // a flight they have already taken is worse than saying nothing.
  it('knows a trip is over once every departure is behind us', () => {
    const after = Date.parse('2027-01-01T09:00:00Z');
    expect(tripIsOver(trip(), [leg()], after)).toBe(true);
    expect(tripIsOver(trip(), [leg()], NOW)).toBe(false);
    // No times at all: nothing says it is over, so nothing is assumed.
    expect(tripIsOver(trip({ outbound: undefined }), [leg({ departure: undefined })], after)).toBe(
      false,
    );
  });
});

describe('payment and journey evidence', () => {
  it.each([
    { payOnDay: true },
    { payOnDay: true, journeyMin: 30 },
    { payOnDay: true, transport: 'Coach' },
    { payOnDay: true, transport: 'Coach', journeyMin: 0 },
    { payOnDay: true, transport: 'Coach', transferAt: '05:10' },
  ])('keeps an incomplete pay-on-day ride outstanding: %j', (plan) => {
    const need = tripNeeds(
      trip({ outbound: { ...trip().outbound, ...plan } }),
      [leg()],
      [],
      [],
      NOW,
    ).find((n) => n.key === 'transfer-uk:out')!;
    expect(need.done).toBe(false);
  });

  // Nobody books a walk, so asking for a booking is asking for the impossible:
  // what is missing is the duration leave-by counts back from.
  it('asks an unbookable ride for its duration, not for a booking', () => {
    const need = tripNeeds(
      trip({ outbound: { ...trip().outbound, transport: 'Walk' } }),
      [leg()],
      [],
      [],
      NOW,
    ).find((n) => n.key === 'transfer-uk:out')!;
    expect(need.done).toBe(false);
    expect(need.detail).toBe('Walk — add how long it takes');
    expect(need.evidence).toBe('Walk — add how long it takes');
  });

  it('counts a pending foreign-currency payment as paid without inventing GBP', () => {
    const need = tripNeeds(
      trip(),
      [leg()],
      [
        expense({
          need: 'transfer-in:c1',
          amountGBP: 0,
          amountLocal: 12,
          currency: 'EUR',
          fxPending: true,
        }),
      ],
      [],
      NOW,
    ).find((n) => n.key === 'transfer-in:c1')!;
    expect(need.state).toBe('paid');
    expect(need.evidence).toBe('Paid — GBP amount pending');
  });

  it('reopens return coverage when its only payment disappears but preserves a reservation', () => {
    const city = leg({ entry: { transport: 'Bus' }, exit: { coveredBy: 'transfer-in:c1' } });
    const payment = expense({ need: 'transfer-in:c1' });
    const done = (c: City, es: Expense[]) =>
      tripNeeds(trip(), [c], es, [], NOW).find((n) => n.key === 'transfer-out:c1')!.done;
    expect(done(city, [payment])).toBe(true);
    expect(done(city, [])).toBe(false);
    expect(done({ ...city, entry: { ...city.entry, transferRef: 'RETURN' } }, [])).toBe(true);
  });
});

it('does not infer a booking from an explicitly detached payment’s old description', () => {
  const row = expense({ need: '' });
  expect(
    tripNeeds(trip(), [leg()], [row], [], NOW).find((n) => n.key === 'flight:outbound')!.state,
  ).toBe('open');
  const legacy = { ...row };
  delete legacy.need;
  expect(
    tripNeeds(trip(), [leg()], [legacy], [], NOW).find((n) => n.key === 'flight:outbound')!.state,
  ).toBe('paid');
});

// London → Verona → Tirana → London, from fixed records. The point of every
// case is which journeys need a ticket, whose ticket each one is, and that a
// payment stays with the flight it bought.
it('derives separate middle ticket needs and recognises through coverage', () => {
  const verona = (over: Partial<City> = {}) =>
    leg({ id: 'ver', name: 'Verona', order: 0, sleep: 'none', exit: { hub: 'VRN' }, ...over });
  const tirana = (over: Partial<City> = {}) =>
    leg({
      id: 'tia',
      name: 'Tirana',
      currency: 'ALL',
      order: 1,
      sleep: 'none',
      exit: { hub: 'TIA' },
      ...over,
    });
  const athens = (over: Partial<City> = {}) =>
    leg({ id: 'ath', name: 'Athens', order: 2, sleep: 'none', exit: { hub: 'ATH' }, ...over });
  const all = (cities: City[], rows: Expense[] = [], t = trip()) =>
    tripNeeds(t, cities, rows, [], NOW);
  const ticketStates = (needs: Need[]) =>
    Object.fromEntries(needs.filter((n) => n.kind === 'flight').map((n) => [n.key, n.state]));
  const of = (needs: Need[], key: string) => needs.find((n) => n.key === key)!;
  const todo = (needs: Need[]) =>
    outstanding(needs)
      .filter((n) => n.kind === 'flight')
      .map((n) => n.key);

  // Direct: there and back, nothing in between.
  expect(ticketStates(all([verona()]))).toEqual({
    'flight:outbound': 'open',
    'flight:inbound': 'open',
  });
  // Two stays in the same place are not a journey between two places.
  expect(Object.keys(ticketStates(all([verona(), tirana({ name: ' verona ' })])))).toEqual([
    'flight:outbound',
    'flight:inbound',
  ]);

  // Open jaw: in to one place and home from another, with the bit between a
  // train of its own — in the ledger as a train, not as a flight.
  const jaw = all([verona({ exit: { mode: 'train', hub: 'Verona Porta Nuova' } }), tirana()]);
  expect(todo(jaw)).toEqual(['flight:outbound', 'flight:ver', 'flight:inbound']);
  expect(of(jaw, 'flight:ver')).toMatchObject({
    label: 'Ticket Verona → Tirana',
    book: {
      category: 'Transportation',
      subcategory: 'Regional Train (Abroad)',
      description: 'Train — Verona to Tirana',
      shared: true,
    },
  });

  // Three tickets bought apart: one paid, one reserved, one not sorted — and a
  // coach to the airport is no part of any of them.
  const middle = expense({
    id: 'mid',
    need: 'flight:ver',
    description: 'Flight — Verona to Tirana',
    amountGBP: 41.5,
  });
  const apart = all(
    [
      verona({ exit: { hub: 'VRN', transferRef: 'BUS-1', transport: 'Bus', journeyMin: 20 } }),
      tirana({ exit: { hub: 'TIA', ref: 'HOME9' } }),
    ],
    [middle],
  );
  expect(ticketStates(apart)).toEqual({
    'flight:outbound': 'open',
    'flight:ver': 'paid',
    'flight:inbound': 'booked',
  });
  expect(of(apart, 'flight:ver').evidence).toBe('£41.50');
  expect(todo(apart)).toEqual(['flight:outbound']);
  expect(ticketStates(all([verona({ exit: { ref: 'MID7' } }), tirana()]))['flight:ver']).toBe(
    'booked',
  );
  // Waiting for its rate is still paid for; a seeded or detached row is not.
  const states = (row: Partial<Expense>) =>
    ticketStates(all([verona(), tirana()], [{ ...middle, ...row }]))['flight:ver'];
  expect(states({ amountGBP: 0, amountLocal: 48, currency: 'EUR', fxPending: true })).toBe('paid');
  expect(states({ skeleton: true, amountGBP: 0 })).toBe('open');
  expect(states({ need: '' })).toBe('open');

  // The middle ticket never fills the rows seeded for the other two.
  const seeded = [
    expense({ id: 'out', need: 'flight:outbound', skeleton: true, amountGBP: 0 }),
    expense({
      id: 'in',
      need: 'flight:inbound',
      description: 'Inbound flight',
      skeleton: true,
      amountGBP: 0,
    }),
  ];
  const withSeeds = all([verona(), tirana()], seeded);
  expect(expenseForNeed(seeded, of(withSeeds, 'flight:ver'))).toBeUndefined();
  expect(expenseForNeed(seeded, of(withSeeds, 'flight:outbound'))?.id).toBe('out');
  expect(expenseForNeed(seeded, of(withSeeds, 'flight:inbound'))?.id).toBe('in');

  // A connection on another ticket is that ticket's business: nothing to buy,
  // held only once the ticket is, and said on the ticket that covers it.
  for (const exit of [
    { hub: 'VRN', throughTicket: 'outbound' as const },
    { hub: 'VRN', ticketBy: 'flight:outbound' },
  ]) {
    const through = [verona({ exit }), tirana()];
    const before = all(through);
    expect(todo(before)).toEqual(['flight:outbound', 'flight:inbound']);
    expect(of(before, 'flight:ver')).toMatchObject({
      state: 'open',
      done: false,
      coveredBy: 'flight:outbound',
    });
    expect(of(before, 'flight:outbound').detail).toContain('also covers Verona → Tirana');
    const bought = all(through, [expense({ need: 'flight:outbound' })]);
    expect(of(bought, 'flight:ver')).toMatchObject({
      state: 'booked',
      done: true,
      evidence: 'On the ticket out',
    });
    expect(todo(bought)).toEqual(['flight:inbound']);
    const reserved = all(through, [], trip({ outbound: { ...trip().outbound, ref: 'THRU1' } }));
    expect(of(reserved, 'flight:ver').state).toBe('booked');
    // Bought on its own after all: its own purchase answers, not the other's.
    const own = all(through, [middle]);
    expect(of(own, 'flight:ver')).toMatchObject({ state: 'paid', done: true });
    expect(of(own, 'flight:ver').coveredBy).toBeUndefined();
  }
  // On the way home, over two hops on one middle ticket, and both ways on one
  // return: each follows the purchase that holds it.
  const back = all(
    [verona({ exit: { throughTicket: 'return' } }), tirana()],
    [expense({ need: 'flight:inbound', description: 'Inbound flight' })],
  );
  expect(of(back, 'flight:ver')).toMatchObject({
    state: 'booked',
    coveredBy: 'flight:inbound',
    evidence: 'On the ticket home',
  });
  const hops = all([verona(), tirana({ exit: { ticketBy: 'flight:ver' } }), athens()], [middle]);
  expect(of(hops, 'flight:tia')).toMatchObject({ state: 'booked', coveredBy: 'flight:ver' });
  expect(todo(hops)).toEqual(['flight:outbound', 'flight:inbound']);
  const returned = all(
    [verona({ exit: { ticketBy: 'flight:outbound' } })],
    [expense({ need: 'flight:outbound' })],
  );
  expect(todo(returned)).toEqual([]);
  expect(of(returned, 'flight:inbound')).toMatchObject({
    state: 'booked',
    evidence: 'On the ticket out',
  });
  // Coverage that points nowhere, at itself or round in a circle covers nothing.
  for (const [a, b] of [
    ['flight:gone', undefined],
    ['flight:ver', undefined],
    ['flight:inbound', 'flight:ver'],
  ]) {
    const odd = all([verona({ exit: { ticketBy: a } }), tirana({ exit: { ticketBy: b } })]);
    expect(of(odd, 'flight:ver').coveredBy).toBeUndefined();
    expect(todo(odd)).toContain('flight:ver');
  }

  // A train you buy at the machine is sorted once you say so. A flight is not,
  // and a reservation beats both.
  const onDay = (exit: City['exit']) => of(all([verona({ exit }), tirana()]), 'flight:ver');
  expect(onDay({ mode: 'train', ticketOnDay: true })).toMatchObject({
    state: 'planned',
    done: true,
    evidence: 'Bought when you get there',
  });
  expect(onDay({ mode: 'flight', ticketOnDay: true })).toMatchObject({
    state: 'open',
    done: false,
  });
  expect(onDay({ mode: 'train' }).done).toBe(false);
  expect(onDay({ mode: 'train', ticketOnDay: true, ref: 'SEAT4' }).state).toBe('booked');
  // Paying on the day for the ride to the station says nothing about the train.
  expect(onDay({ mode: 'train', payOnDay: true, transport: 'Bus', journeyMin: 10 }).state).toBe(
    'open',
  );

  // ---- A payment stays with its flight ----
  // Bought while Tirana was the last place: it is the flight from Tirana.
  const home = expense({
    id: 'home',
    need: 'flight:inbound',
    needLeg: 'tia',
    description: 'Inbound flight',
    amountGBP: 60,
  });
  const two = [verona(), tirana()];
  expect(ticketStates(all(two, [home]))['flight:inbound']).toBe('paid');
  // Athens after it: that flight home is a new one, and Tirana's keeps its own.
  const three = all([...two, athens()], [home]);
  expect(ticketStates(three)).toEqual({
    'flight:outbound': 'open',
    'flight:ver': 'open',
    'flight:tia': 'paid',
    'flight:inbound': 'open',
  });
  expect(expenseForNeed([home], of(three, 'flight:tia'))?.id).toBe('home');
  expect(expenseForNeed([home], of(three, 'flight:inbound'))).toBeUndefined();
  // Put back where it was, it is the flight home again.
  expect(
    ticketStates(all([tirana({ order: 5 }), athens({ order: 1 }), verona()], [home]))[
      'flight:inbound'
    ],
  ).toBe('paid');
  // And a middle leg moved to the end takes its own ticket with it.
  const swapped = all([tirana({ order: 0 }), verona({ order: 1 })], [home, middle]);
  expect(ticketStates(swapped)).toMatchObject({ 'flight:tia': 'paid', 'flight:inbound': 'paid' });
  expect(expenseForNeed([home, middle], of(swapped, 'flight:inbound'))?.id).toBe('mid');
  expect(expenseForNeed([home, middle], of(swapped, 'flight:tia'))?.id).toBe('home');
  // Documents are filed by the departure too, so they move with it.
  expect(needDocRef(of(all(two), 'flight:inbound'))).toBe('flight:tia');
  expect(needDocRef(of(three, 'flight:tia'))).toBe('flight:tia');
  expect(departureDocRefs(three, 'tia')).toEqual(['flight:tia', 'transfer-out:tia']);

  // An older row says which flight only through the reference in its note.
  const noted = { ...home, needLeg: undefined, notes: 'Booking HOME9' };
  const refs = [verona(), tirana({ exit: { hub: 'TIA', ref: 'HOME9' } }), athens()];
  expect(ticketStates(all(refs, [noted]))).toMatchObject({
    'flight:tia': 'paid',
    'flight:inbound': 'open',
  });
  // One reference typed on both flights is one booking for both of them.
  const onePnr = [verona({ exit: { ref: 'HOME9' } }), tirana({ exit: { ref: 'HOME9' } })];
  expect(ticketStates(all(onePnr, [noted]))).toMatchObject({
    'flight:ver': 'booked',
    'flight:inbound': 'paid',
  });
  // With nothing to go on it is the flight home, as it always was — stamped,
  // or from before stamps, by the words the preset wrote.
  for (const row of [
    { ...home, needLeg: undefined },
    { ...home, needLeg: undefined, need: undefined },
  ])
    expect(ticketStates(all(two, [row]))).toMatchObject({
      'flight:ver': 'open',
      'flight:inbound': 'paid',
    });
  // Stamped for a leg that has gone, it bought that departure: no other one.
  expect(ticketStates(all(two, [{ ...home, needLeg: 'deleted-leg' }]))).toMatchObject({
    'flight:ver': 'open',
    'flight:inbound': 'open',
  });
  expect(
    ticketStates(all(two, [expense({ need: undefined, description: 'Outbound flight' })])),
  ).toMatchObject({ 'flight:outbound': 'paid', 'flight:ver': 'open', 'flight:inbound': 'open' });

  // The two-city stopover keeps meaning what it meant.
  const stopover = all(
    [verona({ exit: { hub: 'VRN', throughTicket: 'outbound' } }), tirana()],
    [expense({ need: 'flight:outbound' })],
    trip({ preset: 'two-city' }),
  );
  expect(todo(stopover)).toEqual(['flight:inbound']);
  expect(needWords('flight:ver')).toBe('a ticket between two places');
});

it('keeps a ticket’s payment, quote, coverage and mode with the departure they were about', () => {
  const verona = (over: Partial<City> = {}) =>
    leg({ id: 'ver', name: 'Verona', order: 0, sleep: 'none', exit: { hub: 'VRN' }, ...over });
  const tirana = (over: Partial<City> = {}) =>
    leg({ id: 'tia', name: 'Tirana', order: 1, sleep: 'none', exit: { hub: 'TIA' }, ...over });
  const athens = leg({ id: 'ath', name: 'Athens', order: 2, sleep: 'none', exit: { hub: 'ATH' } });
  const all = (cities: City[], rows: Expense[] = [], t = trip()) =>
    tripNeeds(t, cities, rows, [], NOW);
  const of = (needs: Need[], key: string) => needs.find((n) => n.key === key)!;
  // The quote for the flight home, and the hop said to be on it, as they are
  // once anchored to the leg the flight home left from (anchorHomeTicket).
  const quote = expense({
    id: 'q',
    need: 'flight:inbound',
    needLeg: 'tia',
    skeleton: true,
    amountGBP: 0,
    description: 'Inbound flight',
    quote: { amountGBP: 74, note: '£37 each × 2' },
  });
  const onHome = verona({ exit: { hub: 'VRN', ticketBy: 'flight:tia' } });
  const before = all([onHome, tirana()], [quote]);
  expect(of(before, 'flight:ver').coveredBy).toBe('flight:inbound');
  expect(of(before, 'flight:inbound').detail).toContain('historical quote £74');
  // Athens added after Tirana: the quote and the coverage stay with Tirana's flight.
  const after = all([onHome, tirana(), athens], [quote]);
  expect(of(after, 'flight:ver').coveredBy).toBe('flight:tia');
  expect(of(after, 'flight:tia').detail).toContain('historical quote £74');
  expect(of(after, 'flight:inbound').detail).not.toContain('quote');
  expect(expenseForNeed([quote], of(after, 'flight:tia'))?.id).toBe('q');
  expect(expenseForNeed([quote], of(after, 'flight:inbound'))).toBeUndefined();

  // Tirana deleted: its stamped £60 pays for nothing that is left.
  const sixty = expense({ id: 'p60', need: 'flight:inbound', needLeg: 'tia', amountGBP: 60 });
  expect(of(all([verona(), athens], [sixty]), 'flight:inbound').state).toBe('open');
  // Its middle-ticket stamp likewise.
  const hop = expense({ id: 'hop', need: 'flight:tia', amountGBP: 60 });
  expect(of(all([verona(), athens], [hop]), 'flight:inbound').state).toBe('open');
  // The leg after it deleted instead: Tirana's ticket is the one home now, paid.
  expect(of(all([verona(), tirana()], [hop]), 'flight:inbound').state).toBe('paid');

  // A train home bought on the day is a train, planned — not an open flight.
  const train = all([verona(), tirana({ exit: { mode: 'train', ticketOnDay: true } })]);
  expect(of(train, 'flight:inbound')).toMatchObject({
    state: 'planned',
    done: true,
    book: { subcategory: 'Regional Train (Abroad)', description: 'Train home' },
  });
  const trainOut = all([verona()], [], trip({ outbound: { mode: 'train', ticketOnDay: true } }));
  expect(of(trainOut, 'flight:outbound')).toMatchObject({
    state: 'planned',
    book: { subcategory: 'Regional Train (Abroad)', description: 'Train out' },
  });
  // A flight keeps the words its older payments were recorded under.
  expect(of(all([verona()]), 'flight:inbound').book!.description).toBe('Inbound flight');
});

it('resolves the actual departure and ledger row from every booking entry point', () => {
  const verona = leg({ id: 'ver', name: 'Verona', order: 0, sleep: 'hotel', exit: { hub: 'VRN' } });
  const tirana = leg({ id: 'tia', name: 'Tirana', order: 1, sleep: 'hotel', exit: { hub: 'TIA' } });
  const athens = leg({ id: 'ath', name: 'Athens', order: 2, sleep: 'none', exit: { hub: 'ATH' } });
  const of = (needs: Need[], key: string) => needs.find((n) => n.key === key)!;

  // A home payment stamped for a leg that has gone opens no ticket: not the one
  // home now, which is another flight.
  const gone = expense({ id: 'g', need: 'flight:inbound', needLeg: 'old', amountGBP: 60 });
  const now = tripNeeds(trip(), [verona, athens], [gone], [], NOW);
  expect(needForRow(now, gone)).toBeUndefined();
  // Its own payment is found by the row; other keys by the key they are.
  const home = expense({ id: 'h', need: 'flight:inbound', needLeg: 'ath', amountGBP: 60 });
  const withHome = tripNeeds(trip(), [verona, athens], [home], [], NOW);
  expect(needForRow(withHome, home)?.key).toBe('flight:inbound');
  const quote = { ...home, id: 'quote', skeleton: true, amountGBP: 0 };
  const withQuote = tripNeeds(trip(), [verona, athens], [quote, home], [], NOW);
  expect(expenseForNeed([quote, home], of(withQuote, 'flight:inbound'))?.id).toBe(home.id);
  expect(needForRow(withHome, expense({ id: 'x', need: 'hotel:ver' }))?.key).toBe('hotel:ver');
  // Matching text on two explicitly booked services still belongs to both.
  const joint = { ...athens, exit: { ref: 'JOINT', transferRef: 'JOINT' } };
  const paidRide = expense({
    need: 'transfer-out:' + joint.id,
    notes: 'Booking JOINT',
    amountGBP: 8,
  });
  const withJoint = tripNeeds(trip(), [verona, joint], [paidRide], [], NOW);
  expect(of(withJoint, 'flight:inbound').state).toBe('booked');
  // A payment from before the two transfer directions were told apart is the way out's.
  expect(needForRow(withHome, expense({ id: 'y', need: 'transfer:ver' }))?.key).toBe(
    'transfer-out:ver',
  );

  // A covering ticket is chosen by the departure it is for, so a city added
  // before saving cannot make the choice mean the new flight home.
  const onHome = leg({ ...verona, exit: { hub: 'VRN', ticketBy: 'flight:tia' } });
  const two = tripNeeds(trip(), [onHome, tirana], [], [], NOW);
  expect(bookingDetails(trip(), of(two, 'flight:ver'), [onHome, tirana], [], []).ticketBy).toBe(
    'flight:tia',
  );

  // Hotel B never takes the row hotel A was waiting on; a trip-wide seed is either's.
  const seededA = expense({
    id: 'wa',
    skeleton: true,
    amountGBP: 0,
    cityId: 'ver',
    category: 'Accommodation',
    subcategory: 'Hotel',
    description: 'Hotel',
  });
  const both = tripNeeds(trip(), [verona, tirana], [seededA], [], NOW);
  expect(expenseForNeed([seededA], of(both, 'hotel:tia'))).toBeUndefined();
  expect(expenseForNeed([seededA], of(both, 'hotel:ver'))?.id).toBe('wa');
  const seeded = { ...seededA, id: 'w', cityId: null };
  expect(expenseForNeed([seeded], of(both, 'hotel:tia'))?.id).toBe('w');
  // A transfer's seed says which way it goes.
  const arrival = expense({
    id: 'arr',
    skeleton: true,
    amountGBP: 0,
    subcategory: 'Airport Transfer (Abroad)',
    description: 'Airport transfer (abroad) — arrival',
  });
  expect(expenseForNeed([arrival], of(both, 'transfer-out:ver'))).toBeUndefined();
  expect(expenseForNeed([arrival], of(both, 'transfer-in:ver'))?.id).toBe('arr');
});

it('only empty skeleton rows wait for new payments across booking types', () => {
  const legs = [leg(), leg({ id: 'c2', order: 1 })];
  const needs = tripNeeds(trip(), legs, [], [stop({ bookAhead: 'Reserve ahead' })], NOW);
  const bookable = needs.filter((need) => need.book);
  expect(bookable.map((need) => need.kind)).toEqual(
    expect.arrayContaining(['flight', 'transfer-uk', 'transfer', 'hotel', 'book']),
  );
  for (const need of bookable) {
    const refund = expense({ need: need.key, amountGBP: -25 });
    const zero = expense({ id: 'zero', need: need.key, amountGBP: 0 });
    const waiting = expense({ id: 'waiting', need: need.key, amountGBP: 0, skeleton: true });
    const target = tripNeeds(
      trip(),
      legs,
      [refund, zero, waiting],
      [stop({ bookAhead: 'Reserve ahead' })],
      NOW,
    ).find((item) => item.key === need.key)!;
    expect(expenseForNeed([refund, zero], target)).toBeUndefined();
    expect(expenseForNeed([refund, zero, waiting], target)?.id).toBe('waiting');
  }
});
