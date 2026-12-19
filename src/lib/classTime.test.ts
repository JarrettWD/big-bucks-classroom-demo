// Class time: "Year 3, Month 4, day 12", and the data's own sentences put into it.
import { describe, expect, it } from 'vitest';
import { PLANS } from '../demo/plans';
import { dateOf } from '../demo/rebuild';
import { history, market } from '../test/data';
import {
  AXIS,
  classDay,
  dayPhrase,
  dayWords,
  END_DATE,
  FIRST_DATE,
  formatDay,
  formatMonth,
  onDay,
  rewordDates,
} from './classTime';

describe('days and months', () => {
  it('a day', () => {
    expect(formatDay('2115-01-01')).toBe('Year 1, Month 1, day 1');
    expect(formatDay('2117-04-12')).toBe('Year 3, Month 4, day 12');
    expect(formatDay('2124-12-31')).toBe('Year 10, Month 12, day 31');
    expect(formatDay('2117-04-12T06:00:00+00:00')).toBe('Year 3, Month 4, day 12');
    expect(classDay('2120-03-22')).toEqual({ year: 6, month: 3, day: 22 });
    expect(() => classDay('soon')).toThrow();
  });
  it('the final snapshot is the End of Year 10, never Year 11', () => {
    expect(formatDay(END_DATE)).toBe('End of Year 10');
    expect(`by ${dayWords(END_DATE)}`).toBe('by the end of Year 10');
    expect(`Ready ${dayPhrase(END_DATE)}`).toBe('Ready at the end of Year 10');
    expect(`You sold ${onDay(END_DATE)}`).toBe('You sold at the end of Year 10');
    for (const write of Object.values(AXIS)) expect(write(END_DATE)).toBe('End of Year 10');
  });
  it('earlier prices are from Before Year 1', () => {
    expect(formatDay('2114-12-31')).toBe('Before Year 1');
    expect(onDay('2114-06-01')).toBe('before Year 1');
    for (const write of Object.values(AXIS)) expect(write('2114-06-01')).toBe('Before Year 1');
  });
  it('inside a sentence', () => {
    expect(`You sold ${onDay('2120-03-22')}`).toBe('You sold on Year 6, Month 3, day 22');
  });
  it('a month, and the ways to write one under a chart', () => {
    expect(formatMonth('2116-12-01')).toBe('Year 2, Month 12');
    const d = '2117-04-12';
    expect(Object.values(AXIS).map((write) => write(d))).toEqual([
      'Year 3, Month 4, day 12',
      'Y3 M4 day 12',
      'Year 3, Month 4',
      'Y3 M4',
      'Year 3',
    ]);
  });
  it('matches the data’s first and last days', () => {
    const { first_day, days } = market();
    expect(first_day).toBe(FIRST_DATE);
    expect(dateOf(first_day, days.at(-1)!)).toBe(END_DATE);
  });
});

describe('sentences from the data', () => {
  it('known answers', () => {
    expect(rewordDates('January: 31 days of interest', '2116-02-01')).toBe(
      'Month 1: 31 days of interest',
    );
    expect(rewordDates('Pick by Jan 7.', '2115-12-28')).toBe('Pick by Year 2, Month 1, day 7.');
    expect(rewordDates('Bought Tech Fund on Nov 5', '2116-01-03')).toBe(
      'Bought Tech Fund on Year 1, Month 11, day 5',
    );
    expect(rewordDates('It ends on Jan 1', '2124-12-29')).toBe('It ends at the end of Year 10');
    expect(rewordDates('It ends on Feb 29', '2117-03-01')).toMatch(/on Year \d, Month 2, day 29$/);
    // Ordinary words and figures stay.
    const plain = 'You may march on: $2.10 × 3.5% ÷ 366, for 31 days';
    expect(rewordDates(plain, '2117-03-01')).toBe(plain);
  });

  const NAMES = [
    ['January', 'Jan'],
    ['February', 'Feb'],
    ['March', 'Mar'],
    ['April', 'Apr'],
    ['May'],
    ['June', 'Jun'],
    ['July', 'Jul'],
    ['August', 'Aug'],
    ['September', 'Sept', 'Sep'],
    ['October', 'Oct'],
    ['November', 'Nov'],
    ['December', 'Dec'],
  ];
  const any = NAMES.flat().join('|');
  const number = (name: string) => NAMES.findIndex((n) => n.includes(name)) + 1;

  it('every one: its dates are right, and nothing else in it changes', () => {
    let seen = 0;
    for (const id of PLANS.flatMap((p) => [p.hold, p.sell]))
      for (const [, , row] of history(id).activity)
        for (const text of [row.note, row.fixes]) {
          if (typeof text !== 'string') continue;
          const near = String(row.on_day);
          const out = rewordDates(text, near);
          expect(out).not.toMatch(new RegExp(`\\b(${any})\\b|(?<![\\d.,$])2[01]\\d\\d\\b`));

          const was = [...text.matchAll(new RegExp(`\\b(${any})\\b(?: (\\d{1,2})\\b)?`, 'g'))];
          const now = [
            ...out.matchAll(
              /(?:Year (\d+), )?Month (\d+)(?:, day (\d+))?|(?:the )?end of Year 10/g,
            ),
          ];
          expect(now.length, out).toBe(was.length);
          was.forEach((w, i) => {
            seen++;
            if (/end of/.test(now[i][0])) {
              expect([number(w[1]), w[2]]).toEqual([1, '1']);
              return;
            }
            const [, y, m, d] = now[i];
            expect([Number(m), d]).toEqual([number(w[1]), w[2]]);
            if (!y) return;
            const iso = `${2114 + Number(y)}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
            expect(Math.abs(Date.parse(iso) - Date.parse(near)) / 86_400_000).toBeLessThan(184);
          });
          const strip = (s: string, dates: RegExpMatchArray[]) =>
            dates.reduce((t, d) => t.replace(d[0], '@'), s).replace(/\b(on|at) @/g, '@');
          expect(strip(out, now)).toBe(strip(text, was));
          // An interest line names the month it's for.
          const month = String(row.item_key).match(/^interest:\d{4}-(\d\d):/);
          if (month && /^\w+: /.test(text)) expect(out).toContain(`Month ${Number(month[1])}: `);
        }
    expect(seen).toBeGreaterThan(300);
  });
});
