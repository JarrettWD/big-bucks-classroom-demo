// The teaching moments' days, checked against the data a second way.
import { describe, expect, it } from 'vitest';
import { dateOf } from './rebuild';
import { history, market, prices, readData } from '../test/data';
import type { Reveal } from './demoData';
import { DEMO_TEXT } from './demoText';
import { monthOf } from './lessonMap';
import { buyBackDay, findMoments, MOMENTS, worstFund } from './moments';
import { STEPS } from './tour';
import { PLANS } from './plans';

const all = { market: market(), prices: prices() };
const find = (id: string) => findMoments({ ...all, history: history(id) });
const DAYS = {
  first_funds: 8,
  first_interest: 36,
  first_dividend: 92,
  first_gic: 372,
  year4_dip: 1429,
  year6_drop: 1878,
  year6_bottom: 1908,
  year8_slide: 2906,
  end: 3654,
};

describe('the teaching moments', () => {
  it.each(PLANS.map((p) => [p.name, p] as const))('%s: the right days, in order', (_n, p) => {
    const want = Object.entries(DAYS).filter(([id]) => p.gics > 0 || id !== 'first_gic');
    for (const id of [p.hold, p.sell]) expect(find(id).map((m) => [m.id, m.day])).toEqual(want);
  });
  it('land on a snapshot that shows them, the first one that does', () => {
    for (const p of PLANS) {
      const rows = history(p.hold).activity;
      const kinds = {
        first_funds: 'fund_buy',
        first_interest: 'interest',
        first_dividend: 'dividend',
        first_gic: 'gic_interest',
      };
      for (const [id, kind] of Object.entries(kinds)) {
        const m = find(p.hold).find((x) => x.id === id);
        const shown = (day: number) => rows.some(([from, , r]) => r.kind === kind && from <= day);
        if (!m) {
          expect(shown(3654)).toBe(false);
          continue;
        }
        const i = all.market.days.indexOf(m.day);
        expect(i).toBeGreaterThan(0);
        expect([shown(all.market.days[i - 1]), shown(m.day)]).toEqual([false, true]);
      }
    }
  });
  it('market moments: the lowest close of the year, in the fund that fell the most', () => {
    const f = all.prices.funds;
    const close = (fund: string, day: number) => f[fund].closes[f[fund].days.indexOf(day)];
    const inYear = (fund: string, y: number) =>
      f[fund].days.filter((d) => dateOf(all.market.first_day, d).startsWith(String(2114 + y)));
    for (const [year, fund, day] of [
      [4, 'canada', DAYS.year4_dip],
      [8, 'tech', DAYS.year8_slide],
    ] as const) {
      const d = inYear(fund, year);
      expect(Math.min(...d.map((x) => close(fund, x)))).toBe(close(fund, day));
      expect(worstFund(all.prices, year).map((c) => c.close)).toEqual(d.map((x) => close(fund, x)));
    }
    // Year 6: the drop starts at 5% under the peak, and not a day sooner.
    const y6 = worstFund(all.prices, 6);
    const under = (n: number) => {
      const i = y6.findIndex((c) => c.day === n);
      return y6[i].close / Math.max(...y6.slice(0, i + 1).map((c) => c.close));
    };
    expect(under(DAYS.year6_drop)).toBeLessThanOrEqual(0.95);
    for (const c of y6.filter((x) => x.day < DAYS.year6_drop))
      expect(under(c.day)).toBeGreaterThan(0.95);
    const bottom = y6.find((c) => c.day === DAYS.year6_bottom)!;
    expect(Math.min(...y6.map((c) => c.close))).toBe(bottom.close);
  });
  it('whoever sold buys back in Year 7, Month 3, on every plan', () => {
    for (const p of PLANS) {
      expect(monthOf(buyBackDay(history(p.sell))!)).toBe('Year 7, Month 3');
      expect(buyBackDay(history(p.hold))).toBeNull();
    }
  });
  it('the reveal’s story has the right year for each moment, and is in no other file', () => {
    const { years, story } = readData<Reveal>('reveal.json');
    const real = (y: number) => String(years.find((x) => x.year === y)!.real_year);
    expect(story).toContain(`from ${real(1)} to ${real(10)}.`);
    for (const [y, name] of [
      [4, 'dip'],
      [6, 'drop'],
      [8, 'slide'],
    ] as const)
      expect(story.split('. ').find((s) => s.includes(`Year ${y} ${name}`))).toContain(real(y));
    for (const words of [JSON.stringify(DEMO_TEXT), JSON.stringify(STEPS)])
      expect(words).not.toMatch(/pandemic|sell-off|2015|2018|2020|2022|2024/);
  });
  it('have neutral names, each used once', () => {
    const labels = MOMENTS.map((m) => m.label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(new Set(MOMENTS.map((m) => m.id)).size).toBe(labels.length);
    for (const l of labels) {
      expect(l).not.toMatch(/covid|pandemic|virus|crash|crisis|lockdown|\b\d{4}\b/i);
    }
  });
});
