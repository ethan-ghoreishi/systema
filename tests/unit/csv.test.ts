import { describe, it, expect } from 'vitest';
import { buildTripCsv, buildAllTripsCsv, csvNote } from '../../src/lib/csv';
import { buildOverview } from '../../src/lib/insights';
import type { Expense, Trip } from '../../src/lib/db';

let seq = 0;
function exp(over: Partial<Expense>): Expense {
  seq += 1;
  return {
    id: `e${seq}`,
    tripId: 't1',
    cityId: null,
    date: '2024-10-08',
    destination: 'Vienna',
    category: 'Food',
    subcategory: 'Snacks',
    description: 'Water',
    paymentMethod: 'Card Payment',
    amountGBP: 2,
    amountLocal: 2.3,
    notes: '',
    currency: 'EUR',
    fxRate: null,
    skeleton: false,
    order: seq,
    createdAt: 0,
    ...over,
  };
}

function trip(over: Partial<Trip>): Trip {
  return {
    id: 't1',
    name: 'Vienna (Oct 2024)',
    type: 'custom',
    startDate: '2024-10-08',
    endDate: '2024-10-08',
    partySize: 2,
    returnFlightAt: '',
    accommodation: false,
    status: 'done',
    planText: '',
    order: 0,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  };
}

describe('buildTripCsv', () => {
  it('emits the 11 sheet columns, rows, and a closing subtotal row', () => {
    seq = 0;
    const csv = buildTripCsv([
      exp({ amountGBP: 10, description: 'Museum, entry' }),
      exp({ amountGBP: 5 }),
    ]);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe(
      'Date,Transaction#,Destination,Category,Subcategory,Description,Payment Method,Amount (GBP),Amount (Local),Notes,Subtotal',
    );
    // Comma-containing cells are quoted.
    expect(lines[1]).toContain('"Museum, entry"');
    expect(lines[1]).toContain('08/10/2024');
    // Subtotal row: blanks then the total.
    expect(lines[3]).toBe(',,,,,,,,,,15');
  });

  it('excludes rate-pending rows', () => {
    seq = 0;
    const csv = buildTripCsv([exp({ fxPending: true }), exp({ amountGBP: 3 })]);
    expect(csv.trim().split('\n')).toHaveLength(3); // header + 1 row + subtotal
  });
});

describe('buildAllTripsCsv', () => {
  it('orders trips chronologically with one subtotal each', () => {
    seq = 0;
    const t1 = trip({ id: 't1', startDate: '2025-01-01' });
    const t2 = trip({ id: 't2', name: 'Prague', startDate: '2024-01-01' });
    const csv = buildAllTripsCsv(
      [t1, t2],
      [exp({ tripId: 't1', destination: 'Vienna' }), exp({ tripId: 't2', destination: 'Prague' })],
    );
    const lines = csv.trim().split('\n');
    expect(lines[1]).toContain('Prague'); // older trip first
    expect(lines[3]).toContain('Vienna');
    expect(lines.filter((l) => l.startsWith(',,,,,,,,,,')).length).toBe(2);
  });
});

describe('buildOverview', () => {
  it('aggregates totals, categories and per-trip summaries', () => {
    seq = 0;
    const t1 = trip({ id: 't1', startDate: '2025-01-01' });
    const t2 = trip({ id: 't2', name: 'Prague', startDate: '2024-01-01' });
    const o = buildOverview(
      [t1, t2],
      [
        exp({ tripId: 't1', amountGBP: 10, category: 'Food' }),
        exp({ tripId: 't1', amountGBP: 35, category: 'Transportation' }),
        exp({ tripId: 't2', amountGBP: 20, category: 'Food' }),
      ],
    );
    expect(o.total).toBe(65);
    expect(o.tripCount).toBe(2);
    expect(o.average).toBe(32.5);
    expect(o.trips[0].trip.id).toBe('t1'); // newest first
    expect(o.trips[0].total).toBe(45);
    expect(o.byCategory[0]).toEqual({ category: 'Transportation', total: 35 });
    expect(o.maxTripTotal).toBe(45);
  });
});

it('discloses expenses left out of the CSV while awaiting a rate', () => {
  const rows = [exp({}), exp({ fxPending: true, amountGBP: 0 }), exp({ skeleton: true })];
  expect(buildTripCsv(rows).trim().split('\n')).toHaveLength(3); // header, 1 row, subtotal
  expect(csvNote(rows)).toContain('1 expense(s) awaiting an exchange rate were left out');
  expect(csvNote([exp({})])).toBe('');
});

/** RFC 4180 reader, enough to read our own export back. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  return rows;
}

describe('CSV round trip', () => {
  it('reads back exactly what was written, column for column', () => {
    const rows = [
      exp({
        description: 'Duomo, roof "terraces"',
        notes: 'line one\nline two',
        amountGBP: 12.5,
        amountLocal: 14.75,
      }),
      exp({
        description: 'Flights',
        destination: 'Bologna/Barcelona',
        shared: true,
        category: 'Transportation',
        subcategory: 'Flight',
        currency: 'GBP',
        amountGBP: 80,
        amountLocal: 0,
        fxDate: '2024-10-08',
        gbpManual: true,
      }),
    ];
    const parsed = parseCsv(buildTripCsv(rows));
    expect(parsed[0]).toHaveLength(11);
    expect(parsed[1]).toEqual([
      '08/10/2024',
      '1',
      'Vienna',
      'Food',
      'Snacks',
      'Duomo, roof "terraces"',
      'Card Payment',
      '12.5',
      '14.75 EUR',
      'line one\nline two',
      '',
    ]);
    // New fields never leak into the sheet's columns.
    expect(parsed[2]).toEqual([
      '08/10/2024',
      '2',
      'Bologna/Barcelona',
      'Transportation',
      'Flight',
      'Flights',
      'Card Payment',
      '80',
      '',
      '',
      '',
    ]);
    expect(parsed[3]).toEqual(['', '', '', '', '', '', '', '', '', '', '92.5']);
  });
});

it('exports editable expense text as literal cells while preserving numeric values', () => {
  // Harmless strings with the shapes a spreadsheet would run.
  const risky = [
    '=1+1',
    '+44 20 7946 0000',
    '-2 for the cloakroom',
    '@here',
    '  =1+1',
    '\t=1+1',
    '\r\n=1+1',
    ' =1+1',
    '​=1+1',
    '\u0000=1+1',
    '＝1+1',
    '\ttabbed',
  ];
  const safe = ["'already quoted", 'Café 1+1', 'a=b', 'Ticket no. -5', '10% off', '', 'Müller'];
  for (const text of [...risky, ...safe]) {
    const rows = [
      exp({
        tripId: 't1',
        destination: text || 'Vienna',
        category: text || 'Food',
        subcategory: text || 'Snacks',
        description: text,
        paymentMethod: text || 'Card Payment',
        notes: text,
        date: text || '2024-10-08',
        amountGBP: -12.5,
        amountLocal: -240,
        currency: 'CZK',
      }),
      exp({ tripId: 't1', amountGBP: 20, amountLocal: 0, currency: 'GBP' }),
      exp({ tripId: 't1', amountGBP: 99, skeleton: true }),
      exp({ tripId: 't1', amountGBP: 0, amountLocal: 9, fxPending: true }),
    ];
    const stored = JSON.stringify(rows);
    const want = risky.includes(text) ? `'${text}` : text;
    // Both ways out of the app write the same cells.
    for (const csv of [buildTripCsv(rows), buildAllTripsCsv([trip({})], rows)]) {
      const cells = parseCsv(csv);
      expect(cells[0]).toEqual([
        'Date',
        'Transaction#',
        'Destination',
        'Category',
        'Subcategory',
        'Description',
        'Payment Method',
        'Amount (GBP)',
        'Amount (Local)',
        'Notes',
        'Subtotal',
      ]);
      expect(cells[1]).toEqual([
        text ? want : '08/10/2024',
        '1',
        want || 'Vienna',
        want || 'Food',
        want || 'Snacks',
        want,
        want || 'Card Payment',
        // A refund is a number the sheet can add up, never text.
        '-12.5',
        '-240 CZK',
        want,
        '',
      ]);
      // Header, two payments and one subtotal: placeholders and payments still
      // waiting for a rate stay out, and the total is a number too.
      expect(cells).toHaveLength(4);
      expect(cells[3]).toEqual(['', '', '', '', '', '', '', '', '', '', '7.5']);
    }
    expect(JSON.stringify(rows)).toBe(stored);
  }
  // A trip that is all refund totals below zero, as a number.
  expect(parseCsv(buildTripCsv([exp({ amountGBP: -3 })]))[2][10]).toBe('-3');
  // The local column is the app's own amount; a currency code that is not one
  // is somebody's text.
  const odd = parseCsv(buildTripCsv([exp({ amountLocal: -5, currency: '=A1' })]))[1][8];
  expect(odd).toBe("'-5 =A1");
  // Commas, quotes and line breaks survive beside the guard, a bare CR included.
  const messy = '="x", said\rno\none';
  expect(parseCsv(buildTripCsv([exp({ description: messy })]))[1][5]).toBe(`'${messy}`);
});
