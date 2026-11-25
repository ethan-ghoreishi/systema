import type { Expense, Trip } from './db';
import { SHEET_COLUMNS, expenseToRow, subtotalRow, type SheetRow } from './sheet';
import { assignTransactionNumbers, realExpenses, tripTotalGBP } from './expenses';

/**
 * CSV export in the exact Travel Spending column order — the way the master
 * sheet gets updated now that the app is the ledger: download, open, paste.
 */

// What a spreadsheet takes as the start of a formula, behind any spaces or
// control characters it would skip over — the full-width signs included. A
// cell that *starts* with a tab or a line break is one on its own account.
const FORMULA = /^(?:[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]|[\t\r\n])/u;
// The Amount (Local) column is written by the app, and a refund is negative:
// '-240 CZK' is an amount, not a formula, and stays exactly as the sheet has it.
const LOCAL_AMOUNT = /^-?\d+(?:\.\d+)? [A-Z]{3}$/;

/**
 * A number is written as a number, sign and all. Text is the traveller's (or a
 * restored backup's) own, so anything a spreadsheet would run is marked as
 * text with an apostrophe. Only the exported cell: what is stored is untouched.
 */
function csvCell(v: string | number): string {
  const s = typeof v === 'string' && FORMULA.test(v) && !LOCAL_AMOUNT.test(v) ? `'${v}` : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function csvLine(row: SheetRow): string {
  return row.map(csvCell).join(',');
}

/** Real expenses still awaiting an FX rate: no GBP amount yet, so left out of the CSV. */
export function unpricedCount(expenses: Expense[]): number {
  return realExpenses(expenses).filter((e) => e.fxPending).length;
}

/** Status-message tail for a CSV download, disclosing any rows left out. */
export function csvNote(expenses: Expense[]): string {
  const n = unpricedCount(expenses);
  return n
    ? ` ${n} expense(s) awaiting an exchange rate were left out; export again once they're priced.`
    : '';
}

/** One trip's rows in sheet order, closed by its subtotal row. */
export function tripCsvRows(expenses: Expense[]): SheetRow[] {
  const real = realExpenses(expenses).filter((e) => !e.fxPending);
  const numbers = assignTransactionNumbers(real);
  const rows = real.map((e) => expenseToRow(e, numbers.get(e.id) ?? 0));
  if (rows.length) rows.push(subtotalRow(tripTotalGBP(real)));
  return rows;
}

/** CSV for a single trip. */
export function buildTripCsv(expenses: Expense[]): string {
  return [csvLine([...SHEET_COLUMNS]), ...tripCsvRows(expenses).map(csvLine)].join('\n') + '\n';
}

/** CSV for the whole ledger: every trip chronologically, each with a subtotal. */
export function buildAllTripsCsv(trips: Trip[], expenses: Expense[]): string {
  const byTrip = new Map<string, Expense[]>();
  for (const e of expenses) {
    const list = byTrip.get(e.tripId) ?? [];
    list.push(e);
    byTrip.set(e.tripId, list);
  }

  const ordered = [...trips].sort((a, b) =>
    (a.startDate || '9999').localeCompare(b.startDate || '9999'),
  );

  const lines = [csvLine([...SHEET_COLUMNS])];
  for (const trip of ordered) {
    for (const row of tripCsvRows(byTrip.get(trip.id) ?? [])) lines.push(csvLine(row));
  }
  return lines.join('\n') + '\n';
}
