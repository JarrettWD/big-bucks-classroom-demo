// The three plans: their splits, whose data they show, their addresses, and that the student who
// holds and the one who sells are the same until the day the sell request appears.
import { describe, expect, it } from 'vitest';
import { loadData, market, readData } from '../test/data';
import {
  dayFromAddress,
  fromOldLink,
  kidPath,
  placeFrom,
  PLANS,
  SELL_DAY,
  studentFor,
  type Plan,
} from './plans';
import { BUILT_READS, dateOf, rebuild, SNAPSHOT_READS, type Args, type YearFile } from './rebuild';

const [saver, balanced, funds] = PLANS;
const FUNDS = ['big', 'tech', 'canada'];

describe('the plans', () => {
  it.each(PLANS.map((p) => [p.name, p] as const))(
    '%s: the split on the card is the split in the data, for both students',
    (_name, p) => {
      expect(p.savings + p.gics + p.funds).toBe(1000);
      for (const id of [p.hold, p.sell]) {
        const first = readData<YearFile>(`students/${id}/y01.json`).reads.balances;
        const [, week2] = first.find(([day]) => day === 8)!;
        const b = week2 as Record<string, number>;
        expect([b.savings_cents, b.gic_cents, b.stock_cost_cents]).toEqual([
          p.savings * 100,
          p.gics * 100,
          p.funds * 100,
        ]);
      }
    },
  );
  it('on day 1 there is $1,000, with the fund money on hold; a week on, the funds are bought', async () => {
    for (const p of PLANS) {
      const on = (p_day: number) =>
        rebuild(loadData, p_day, 'balances', { p_account_id: p.hold }) as Promise<
          Record<string, number>
        >;
      expect(await on(1)).toMatchObject({
        total_worth_cents: 100_000,
        held_cents: p.funds * 100,
        stock_cost_cents: 0,
      });
      expect(await on(8)).toMatchObject({ held_cents: 0, stock_cost_cents: p.funds * 100 });
    }
  });
  it('shows the student who holds, or the one who sells from the sell day on', () => {
    for (const p of PLANS) {
      for (const day of [1, SELL_DAY - 1, SELL_DAY, 3654])
        expect(studentFor(p, day, 'hold')).toBe(p.hold);
      expect(studentFor(p, SELL_DAY - 1, 'sell')).toBe(p.hold);
      expect(studentFor(p, SELL_DAY, 'sell')).toBe(p.sell);
    }
    expect(dateOf(market().first_day, SELL_DAY)).toBe('2120-03-21');
  });
});

/** An answer without the ids that are only there to tell records apart. */
const ID = /^(id|item_key|request_id|gic_id|related_gic_id|renewed_from_id|transaction_ids)$/;
const plain = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(plain)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.entries(v)
            .filter(([k]) => !ID.test(k))
            .map(([k, x]) => [k, plain(x)]),
        )
      : v;

async function same(p: Plan, day: number, fn: string, args: Args = {}): Promise<boolean> {
  const [a, b] = await Promise.all(
    [p.hold, p.sell].map((id) => rebuild(loadData, day, fn, { p_account_id: id, ...args })),
  );
  return JSON.stringify(plain(a)) === JSON.stringify(plain(b));
}

describe.each(PLANS.map((p) => [p.name, p] as const))('the two %s students', (_name, p) => {
  const before = market().days.filter((d) => d < SELL_DAY);

  it('are the same on every snapshot up to the day before', () => {
    expect(before.at(-1)).toBe(SELL_DAY - 1);
    const different: string[] = [];
    for (let year = 1; year <= 6; year++) {
      // Every answer in the year's file, on each day it changed.
      const [a, b] = [p.hold, p.sell].map((id) => {
        const { reads } = readData<YearFile>(`students/${id}/y0${year}.json`);
        return (fn: string) =>
          JSON.stringify(plain((reads[fn] ?? []).filter(([from]) => from < SELL_DAY)));
      });
      for (const fn of SNAPSHOT_READS) {
        if (a(fn) !== b(fn)) different.push(`Year ${year}: ${fn}`);
        expect(a(fn).length, `Year ${year}: ${fn}`).toBeGreaterThan(5);
      }
    }
    expect(different).toEqual([]);
  });
  it('have the same activity, graphs and statements', async () => {
    const different: string[] = [];
    // Each of these answers holds every day before it, so some of the days are enough.
    for (const day of before.filter((_, i) => i % 25 === 0 || i === before.length - 1)) {
      const today = dateOf(market().first_day, day);
      for (const fn of SNAPSHOT_READS)
        if (!(await same(p, day, fn))) different.push(`day ${day}: ${fn}`);
      for (const fn of BUILT_READS)
        for (const p_fund_id of /fund/.test(fn) ? FUNDS : ['big'])
          if (!(await same(p, day, fn, { p_fund_id, p_month: `${today.slice(0, 7)}-01` })))
            different.push(`day ${day}: ${fn} ${p_fund_id}`);
    }
    const day = before.at(-1)!;
    for (let y = 2115; y <= 2120; y++)
      for (let m = 1; m <= (y === 2120 ? 3 : 12); m++) {
        const p_month = `${y}-${String(m).padStart(2, '0')}-01`;
        if (!(await same(p, day, 'kid_statement', { p_month })))
          different.push(`statement ${p_month}`);
      }
    expect(different).toEqual([]);
  });
  it('part ways on the sell day (so the test above can tell)', async () => {
    expect(await same(p, SELL_DAY, 'my_activity')).toBe(false);
    expect(await same(p, SELL_DAY + 1, 'balances')).toBe(false);
  });
});

describe('addresses', () => {
  it('say the plan and the day, and come back the same', () => {
    const place = { plan: balanced, day: 1908, choice: 'hold' as const };
    expect(kidPath(place, '/graphs')).toBe('/kid/graphs?plan=balanced&day=1908');
    expect(placeFrom('?plan=balanced&day=1908')).toEqual(place);
    const sold = { plan: saver, day: 1908, choice: 'sell' as const };
    const path = kidPath(sold, '', { g: 'funds' });
    expect(path).toBe('/kid?plan=saver&day=1908&choice=sell&g=funds');
    expect(placeFrom(path.slice(path.indexOf('?')))).toEqual(sold);
  });
  it('start on day 1 without a day, and are nowhere without a plan', () => {
    expect(placeFrom('?plan=funds')).toEqual({ plan: funds, day: 1, choice: 'hold' });
    for (const search of ['', '?day=5', '?plan=', '?plan=other&day=5'])
      expect(placeFrom(search)).toBeNull();
  });
  it('take a day number only', () => {
    expect(dayFromAddress('?day=1900')).toBe(1900);
    expect(dayFromAddress('?g=funds&day=7')).toBe(7);
    for (const s of ['', '?day=', '?day=0', '?day=-3', '?day=2.5', '?day=abc', '?day=1e3'])
      expect(dayFromAddress(s), s).toBeNull();
  });
  it('take older links to the matching plan', () => {
    expect(fromOldLink('s01', '', '')).toBe('/kid?plan=balanced&day=1');
    expect(fromOldLink('s03', 'graphs', '?g=mix&day=400')).toBe(
      '/kid/graphs?plan=saver&day=400&g=mix',
    );
    expect(fromOldLink('s05', 'statements', '?day=1950')).toBe(
      '/kid/statements?plan=funds&day=1950&choice=sell',
    );
    expect(fromOldLink('s09', '', '')).toBeNull();
  });
});
