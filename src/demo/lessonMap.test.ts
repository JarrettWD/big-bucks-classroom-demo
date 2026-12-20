// The Next button's words at every point, the timeline's dots, and the day-by-day stretch.
import { describe, expect, it } from 'vitest';
import { history, market, prices } from '../test/data';
import {
  canWatchDaily,
  classAt,
  dots,
  justHappened,
  nextDay,
  nextLabel,
  nextMoment,
  whenAndWhat,
} from './lessonMap';
import { findMoments } from './moments';
import { PLANS } from './plans';

const { days } = market();
const of = (id: string) =>
  findMoments({ market: market(), prices: prices(), history: history(id) });
const all = of('s01');

/** [first day it shows, words], for someone whose choice is made (or the teacher). */
const NEXT: [number, string | null][] = [
  [1, 'Next: Your funds are bought'],
  [8, 'Next: First interest'],
  [36, 'Next: First dividend'],
  [92, 'Next: First 1-year GIC matures'],
  [372, 'Next: The Year 4 dip'],
  [1429, 'Next: The Year 6 drop'],
  [1878, 'Next: The bottom of the Year 6 drop'],
  [1908, 'Next: The Year 8 slide'],
  [2906, 'Next: End of Year 10'],
  [3654, null],
];
const wordsOn = (day: number) => NEXT.filter(([from]) => from <= day).at(-1)![1];

describe('the Next button', () => {
  it('names the next moment on every day there is', () => {
    for (const day of days) expect([day, nextLabel(all, day, false)]).toEqual([day, wordsOn(day)]);
  });
  it('names the choice, from the start of the drop until it’s made', () => {
    for (const day of days)
      expect([day, nextLabel(all, day, true)]).toEqual([
        day,
        day >= 1878 && day <= 1907 ? 'Next: Hold or sell?' : wordsOn(day),
      ]);
  });
  it('skips the GIC moment in a plan with no GICs', () => {
    const none = of(PLANS.find((p) => p.gics === 0)!.hold);
    expect(none).toHaveLength(8);
    expect(nextLabel(none, 92, false)).toBe('Next: The Year 4 dip');
  });
  it('goes through them all and stops', () => {
    const seen = [];
    for (let m = nextMoment(all, 1); m; m = nextMoment(all, m.day)) seen.push(m.day);
    expect(seen).toEqual([8, 36, 92, 372, 1429, 1878, 1908, 2906, 3654]);
  });
});

describe('the line after a jump', () => {
  it('says when, and what just happened', () => {
    expect(all.map(justHappened)).toEqual([
      'Year 1, Month 1: Your first funds were bought',
      'Year 1, Month 2: First interest paid',
      'Year 1, Month 4: First dividend paid',
      'Year 2, Month 1: Your first 1-year GIC matured',
      'Year 4, Month 11: The low point of the Year 4 dip',
      'Year 6, Month 2: The Year 6 drop begins',
      'Year 6, Month 3: The lowest day of the Year 6 drop',
      'Year 8, Month 12: The low point of the Year 8 slide',
      'The end of Year 10',
    ]);
  });
});

describe('the timeline', () => {
  it('has a dot for each moment: its day, its year and its name', () => {
    expect(dots(all).map((d) => [d.moment.day, d.year, whenAndWhat(d.moment)])).toEqual([
      [8, 'Y1', 'Year 1, Month 1: Your funds are bought'],
      [36, 'Y1', 'Year 1, Month 2: First interest'],
      [92, 'Y1', 'Year 1, Month 4: First dividend'],
      [372, 'Y2', 'Year 2, Month 1: First 1-year GIC matures'],
      [1429, 'Y4', 'Year 4, Month 11: The Year 4 dip'],
      [1878, 'Y6', 'Year 6, Month 2: The Year 6 drop'],
      [1908, 'Y6', 'Year 6, Month 3: The bottom of the Year 6 drop'],
      [2906, 'Y8', 'Year 8, Month 12: The Year 8 slide'],
      [3654, 'Y10', 'End of Year 10'],
    ]);
  });
  it('spaces the dots evenly', () => {
    for (const moments of [all, of('s02')]) {
      const at = dots(moments).map((d) => d.at);
      for (const [i, x] of at.entries()) expect(x).toBeCloseTo(((i + 0.5) * 100) / at.length);
    }
  });
  it('puts the class on a dot on its day, and always moves it on', () => {
    for (const d of dots(all)) expect(classAt(all, d.moment.day)).toBeCloseTo(d.at);
    const at = days.map((day) => classAt(all, day));
    expect(at[0]).toBe(0);
    for (const [i, x] of at.entries()) if (i) expect(x).toBeGreaterThan(at[i - 1]);
  });
});

describe('day by day', () => {
  it('is there from the start of the drop until a week after the bottom', () => {
    const on = days.filter((day) => canWatchDaily(all, day));
    expect([on[0], on.at(-1)]).toEqual([1878, 1914]);
  });
  it('moves one day at a time, and stops at the end of that week', () => {
    for (let day = 1878; day < 1915; day++) expect(nextDay(all, days, day)).toBe(day + 1);
    expect(nextDay(all, days, 1915)).toBe(1915);
    expect(nextDay(all, days, 92)).toBe(92);
  });
});
