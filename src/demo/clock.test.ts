// The class clock's buttons, from every snapshot there is.
import { describe, expect, it } from 'vitest';
import { classDay } from '../lib/classTime';
import { market } from '../test/data';
import { addMonths, addWeek, addYear } from './clock';
import { dateOf, snapshotDay } from './rebuild';

const { days, first_day } = market();
const LAST = days.at(-1)!;
const on = (day: number) => classDay(dateOf(first_day, day));
/** Months since the class began. */
const months = (day: number) => on(day).year * 12 + on(day).month;

describe('a day picks the newest snapshot on or before it', () => {
  it('for every day, and nothing past the last one', () => {
    for (let day = 1; day <= LAST + 400; day++) {
      const got = snapshotDay(days, day);
      expect(days).toContain(got);
      expect(got).toBeLessThanOrEqual(day);
      expect(days.some((d) => d > got && d <= day)).toBe(false);
    }
    expect(LAST).toBe(3654);
  });
});

describe('+1 week', () => {
  it('moves on by one to seven days, and reaches the end', () => {
    for (const day of days.slice(0, -1)) {
      const next = addWeek(days, day);
      expect(next).toBeGreaterThan(day);
      expect(next - day).toBeLessThanOrEqual(7);
    }
    expect(addWeek(days, LAST)).toBe(LAST);
  });
});

describe.each([
  ['+1 month', 1, (d: number) => addMonths(days, d, 1)],
  ['+1 year', 12, (d: number) => addYear(days, d)],
] as const)('%s', (_name, n, step) => {
  it('always moves the label by exactly that', () => {
    for (const day of days) {
      const next = step(day);
      expect(days).toContain(next);
      // The last snapshot is the first day after Year 10; there's nothing later to land on.
      if (months(day) + n <= months(LAST)) expect(months(next) - months(day), `${day}`).toBe(n);
      else expect(next).toBe(LAST);
    }
  });
  it('gets to the end from the start', () => {
    let day = 1;
    for (let i = 0; i < 120 / n; i++) day = step(day);
    expect(day).toBe(LAST);
  });
  it('uses the new month’s first snapshot when the old day comes before it', () => {
    const landed = days.filter((d) => {
      const { day } = on(d);
      return on(step(d)).day > day && step(d) !== LAST;
    });
    for (const d of landed)
      expect(days.filter((x) => months(x) === months(step(d)))[0]).toBe(step(d));
    expect(landed.length).toBeGreaterThan(0);
  });
});
