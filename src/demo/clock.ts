// The class clock's steps. The data has a snapshot for some days only (weekly, and daily around
// the Year 6 drop), so a step lands on the newest snapshot on or before the day it asks for.
// Nothing goes past the last snapshot, the end of Year 10.

import { FIRST_DATE } from '../lib/classTime';
import { dateOf, numberOf, snapshotDay } from './rebuild';

/** The next snapshot a week on. */
export const addWeek = (days: number[], day: number) => snapshotDay(days, day + 7);

/**
 * The same day of the month, some months on (or that month's last day). The month always moves by
 * exactly that many: when its first snapshot comes later than the day asked for, it's that one.
 */
export function addMonths(days: number[], day: number, months: number): number {
  const [y, m, d] = dateOf(FIRST_DATE, day).split('-').map(Number);
  const date = (year: number, month: number, dd: number) =>
    numberOf(FIRST_DATE, new Date(Date.UTC(year, month - 1, dd)).toISOString().slice(0, 10));
  const start = date(y, m + months, 1);
  const last = date(y, m + months + 1, 0);
  const found = snapshotDay(days, Math.min(start + d - 1, last));
  return found >= start ? found : (days.find((n) => n >= start) ?? days[days.length - 1]);
}
export const addYear = (days: number[], day: number) => addMonths(days, day, 12);
