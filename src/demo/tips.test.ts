// The tips: on the right days, one at a time, and never too often.
import { describe, expect, it } from 'vitest';
import { market, history, prices, readData } from '../test/data';
import { PLANS, SELL_DAY } from './plans';
import { classTips, DAY_TIPS, INFLATION_TIP, STAYS, tipNow, tipsSoFar } from './tips';

const [saver, balanced, funds] = PLANS;
const ids = (tips: { id: string }[]) => tips.map((t) => t.id);

describe('the tips', () => {
  it('are in order, each on a day the clock can show, with a source', () => {
    const days = DAY_TIPS.map((t) => t.day);
    expect(days).toEqual([...new Set(days)].sort((a, b) => a - b));
    for (const d of days) expect(market().days).toContain(d);
    for (const t of [...DAY_TIPS, INFLATION_TIP]) {
      expect(t.sources.length).toBeGreaterThan(0);
      for (const s of t.sources) if (s.url) expect(s.url).toMatch(/^https:\/\//);
    }
  });
  it('come after what they explain, in every plan', () => {
    const first = (plan: (typeof PLANS)[number], kind: string) =>
      Math.min(
        ...history(plan.hold)
          .activity.filter((a) => a[2].kind === kind)
          .map((a) => a[0]),
      );
    const day = (id: string) => DAY_TIPS.find((t) => t.id === id)!.day;
    for (const p of PLANS) {
      expect(day('first_fund')).toBe(first(p, 'fund_buy'));
      expect(day('first_interest')).toBe(first(p, 'interest'));
      expect(day('dividend')).toBe(first(p, 'dividend'));
      if (p.gics) expect(day('gic_renewed')).toBe(first(p, 'gic_renew'));
    }
  });
  it('a year’s jump shows only the newest, and the rest are in the list', () => {
    expect(tipNow(balanced, 1, 365, null)?.id).toBe('dividend');
    expect(ids(tipsSoFar(balanced, 365, null))).toEqual([
      'first_deposit',
      'first_fund',
      'first_gic',
      'first_interest',
      'fund_risk',
      'dividend',
    ]);
  });
  it('a tip leaves after a while, and a refresh keeps it until then', () => {
    expect(tipNow(balanced, Infinity, 92, null)?.id).toBe('dividend');
    expect(tipNow(balanced, 92 + STAYS - 7, 92 + STAYS - 1, null)?.id).toBe('dividend');
    expect(tipNow(balanced, 92 + STAYS - 1, 92 + STAYS + 5, null)).toBeNull();
  });
  it('most weeks have no tip', () => {
    const weeks = market().days;
    const on = weeks.filter((d, i) => tipNow(balanced, weeks[i - 1] ?? Infinity, d, 'hold'));
    expect(on.length / weeks.length).toBeLessThan(0.25);
  });
  it('GIC tips are only for plans with GICs', () => {
    expect(ids(tipsSoFar(funds, 3654, 'hold'))).not.toContain('rule_of_72');
    expect(ids(tipsSoFar(saver, 3654, 'hold'))).toContain('rule_of_72');
    expect(tipNow(funds, 365, 372, null)).toBeNull();
  });
  it('the selling tip waits for the choice', () => {
    expect(tipNow(balanced, 1900, SELL_DAY, null)?.id).toBe('big_drop');
    for (const c of ['hold', 'sell'] as const)
      expect(tipNow(balanced, 1900, SELL_DAY, c)?.id).toBe('selling');
  });
  it('cite only sources that open and say it: no NZ Herald or FCNB', () => {
    const urls = DAY_TIPS.flatMap((t) => t.sources.map((s) => s.url ?? ''));
    expect(urls.join(' ')).not.toMatch(/nzherald|fcnb|cra-arc/);
  });
  it('the teacher’s list is the class’s, up to today', () => {
    expect(ids(classTips(40))).toEqual([
      'first_deposit',
      'first_fund',
      'first_gic',
      'first_interest',
    ]);
    expect(classTips(3654)).toHaveLength(DAY_TIPS.length);
  });
  it('real years wait for the reveal', () => {
    const words = (t: { tip: string; more?: string }) => `${t.tip} ${t.more ?? ''}`;
    for (const t of [...DAY_TIPS, INFLATION_TIP]) expect(words(t)).not.toMatch(/\b(19|20)\d\d\b/);
    const { tips } = readData<{ tips: { tip: string }[] }>('reveal.json');
    expect(tips).toHaveLength(2);
    for (const t of tips) expect(words(t)).toMatch(/\b20\d\d\b/);
  });
  it('the figures about this demo match its data', () => {
    const more = (id: string) => DAY_TIPS.find((t) => t.id === id)!.more!;
    // Year 6: each fund's fall from its high to its lowest close.
    const falls = Object.values(prices().funds).map(({ days, closes }) => {
      const upTo = closes.slice(0, days.indexOf(1908) + 1);
      return Math.round((1 - upTo.at(-1)! / Math.max(...upTo)) * 100);
    });
    expect([Math.min(...falls), Math.max(...falls)]).toEqual([36, 37]);
    expect(more('fund_risk')).toContain('funds fall 36% to 37% in a few weeks');
    // Year 8: savings from 0.25% to 3.5%.
    const rates = market().reads.current_rates as [number, { vehicle: string; rate: number }[]][];
    const savings = (day: number) =>
      rates
        .filter(([from]) => from <= day)
        .at(-1)![1]
        .find((r) => r.vehicle === 'savings')!.rate;
    expect([savings(1), savings(2557), savings(2922)]).toEqual([0.5, 0.25, 3.5]);
    expect(more('rates_rise')).toContain(
      'In Year 8 of this demo, the savings rate rises from 0.25% to 3.5%.',
    );
    // Big Companies pays 1.8% a year, in four parts.
    const paid = history('s01').activity.filter(
      ([, , r]) => r.kind === 'dividend' && r.fund_id === 'big',
    );
    for (const [, , r] of paid) {
      expect(r.note).toContain('× 1.8% ÷ 4');
      expect(['01', '04', '07', '10']).toContain(String(r.on_day).slice(5, 7));
    }
    expect(more('dividend')).toContain(
      'at 1.8% a year earns about $9 a year, about $2.25 each time',
    );
    expect(500 * 0.018).toBeCloseTo(9);
    expect((300 * 100 * 0.005) / 365).toBeCloseTo(0.4, 1);
    expect(1.02 ** 10 * 100).toBeCloseTo(122, 0);
  });
  it('“Tell me more” adds to the short line, and never repeats a sentence of it', () => {
    const { tips } = readData<{ tips: { tip: string; more?: string }[] }>('reveal.json');
    for (const t of [...DAY_TIPS, INFLATION_TIP, ...tips]) {
      expect(t.more).toBeTruthy();
      for (const s of t.tip.split(/(?<=\.) /)) expect(t.more).not.toContain(s);
    }
  });
  it('the compound interest and Rule of 72 figures are right', () => {
    expect(Math.round(1000 * 1.05 ** 10)).toBe(1629);
    expect(72 / 6).toBe(12);
    expect(Math.log(2) / Math.log(1.06)).toBeCloseTo(12, 0);
  });
});
