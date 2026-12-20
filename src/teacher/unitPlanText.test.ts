// What the unit plan says happened, checked against the data.
import { describe, expect, it } from 'vitest';
import type { SummaryFile } from '../demo/classData';
import { MOMENTS } from '../demo/moments';
import { PLANS } from '../demo/plans';
import { STEPS } from '../demo/tour';
import { history, market, prices, readData } from '../test/data';
import { QUESTIONS } from './questions';
import { UNIT } from './unitPlanText';

const funds = prices().funds;
/** How far under its highest close so far a fund is, in percent. */
const under = (fund: string, day: number) => {
  const { days, closes } = funds[fund];
  const i = days.filter((d) => d <= day).length - 1;
  return (1 - closes[i] / Math.max(...closes.slice(0, i + 1))) * 100;
};
const all = (day: number) => ['big', 'canada', 'tech'].map((f) => under(f, day));

describe('the unit plan', () => {
  it('covers every moment, with two or three questions and one of the tour’s tags', () => {
    const tags = STEPS.map((s) => s.tag);
    for (const { id } of MOMENTS) {
      expect(UNIT[id].happens).toMatch(/[.?]$/);
      expect(tags).toContain(UNIT[id].tag);
      expect([2, 3]).toContain(QUESTIONS[id].length);
    }
  });
  it('the Year 4 dip: 15% to 22% down', () => {
    expect(UNIT.year4_dip.happens).toContain('15% to 22%');
    const down = all(1429);
    expect(Math.round(Math.min(...down))).toBe(15);
    expect(Math.round(Math.max(...down))).toBe(22);
  });
  it('the bottom of the drop: more than a third down, in every fund', () => {
    for (const d of all(1908)) expect(d).toBeGreaterThan(100 / 3);
  });
  it('the bottom of the drop: the question counts who sold', () => {
    const bottom = MOMENTS.find((m) => m.id === 'year6_bottom')!.find({
      market: market(),
      prices: prices(),
      history: history(PLANS[1].hold),
    })!;
    const sold = readData<SummaryFile>('class-summary.json').students.filter((s) =>
      s.events.some((e) => e.event === 'sold' && e.during === 'year6_drop' && e.on <= bottom),
    );
    expect(sold).toHaveLength(4);
    expect(QUESTIONS.year6_bottom[1]).toContain('In this sample class, four students sold.');
  });
  it('the Year 8 slide: Tech about 40% down, the others much less', () => {
    const [big, canada, tech] = all(2906);
    expect(Math.round(tech)).toBe(40);
    expect(Math.max(big, canada)).toBeLessThan(20);
  });
  it('the first interest is a few cents, and the 1-year GIC renews', () => {
    for (const p of PLANS) {
      const rows = history(p.hold).activity;
      const first = rows.filter(([from, , r]) => r.kind === 'interest' && from === 36);
      for (const [, , r] of first) expect(Number(r.amount_cents)).toBeLessThan(25);
      if (p.gics)
        expect(rows.some(([from, , r]) => from === 372 && r.kind === 'gic_renew')).toBe(true);
    }
  });
});
