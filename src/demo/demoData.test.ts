// demoRead over the real files: the day decides every answer, and nothing from later shows.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearDemoCache,
  dayFromAddress,
  demoRead,
  demoReveal,
  DEMO_READS,
  OPENING_DAY,
  setDemoDay,
} from './demoData';

const DATA = join(__dirname, '..', '..', 'public', 'demo-data');
const asked: string[] = [];
const P = { p_account_id: 's04' };

beforeEach(() => {
  asked.length = 0;
  clearDemoCache();
  vi.stubGlobal('fetch', async (url: string) => {
    const path = url.split('/demo-data/')[1];
    asked.push(path);
    return new Response(readFileSync(join(DATA, path), 'utf8'));
  });
});
afterEach(() => {
  setDemoDay(OPENING_DAY);
  vi.unstubAllGlobals();
});
async function get<T>(fn: string, args = {}): Promise<T> {
  const { data, error } = await demoRead<T>(fn, args);
  expect(error, fn).toBeNull();
  return data as T;
}

describe('?day= in the address', () => {
  it('takes a day number', () => {
    expect(dayFromAddress('?day=1900')).toBe(1900);
    expect(dayFromAddress('?g=funds&day=7')).toBe(7);
  });
  it.each(['', '?day=', '?day=0', '?day=-3', '?day=2.5', '?day=abc', '?day=1e3', '?g=mix'])(
    'ignores "%s"',
    (search) => expect(dayFromAddress(search)).toBeNull(),
  );
});

describe('the day', () => {
  it.each([
    [1, '2115-01-01'],
    [7, '2115-01-01'], // between two weekly snapshots: the one before
    [8, '2115-01-08'],
    [1908, '2120-03-22'],
    [3654, '2125-01-01'],
    [99999, '2125-01-01'], // past the end: the last day
  ])('day %i shows %s', async (day, date) => {
    setDemoDay(day);
    expect(await get('app_today')).toBe(date);
  });

  it('crosses into a new year before its first snapshot', async () => {
    // Day 366 is Jan 1 of Year 2; that week's snapshot is from Year 1.
    setDemoDay(366);
    expect(String(await get('app_today')).slice(0, 4)).toBe('2115');
    expect(await get('balances', P)).toHaveProperty('total_worth_cents');
  });

  it('cuts every list at that day, and asks for the dates wanted', async () => {
    setDemoDay(400);
    const today = await get<string>('app_today');
    const daily = await get<{ balance_date: string }[]>('daily_balances', {
      ...P,
      p_from: '2115-12-01',
      p_to: '2125-01-01',
    });
    expect(daily[0].balance_date).toBe('2115-12-01');
    expect(daily.at(-1)!.balance_date).toBe(today);
    const growth = await get<{ day: string; growth_pct: number; earned_cents: number }[]>(
      'growth_by_option',
      { ...P, p_from: '2115-12-01' },
    );
    expect(growth.every((r) => r.day <= today)).toBe(true);
    // Growth starts again from 0% on the range's first day.
    for (const r of growth.filter((x) => x.day === '2115-12-01'))
      expect([r.growth_pct, r.earned_cents]).toEqual([0, 0]);
    const money = await get<{ day: string }[]>('money_in_vs_earned', P);
    expect(money).toHaveLength(daily.length + 334);
    const lines = await get<{ on_day: string }[]>('my_activity', P);
    expect(lines.every((l) => l.on_day <= today)).toBe(true);
    const { months } = await get<{ months: { month: string; ready: boolean }[] }>(
      'kid_statement_months',
      P,
    );
    expect(months.at(-1)).toMatchObject({ month: `${today.slice(0, 7)}-01`, ready: false });
    expect(await get('kid_statement', { ...P, p_month: months.at(-1)!.month })).toMatchObject({
      ready: false,
    });
    expect(await get('kid_statement', { ...P, p_month: months.at(-2)!.month })).toMatchObject({
      ready: true,
      balanced: true,
    });
    const chart = await get<{ closes: { d: string }[]; trades: { d: string }[] }>('fund_chart', {
      ...P,
      p_fund_id: 'tech',
      p_from: '2115-01-02',
    });
    expect(chart.closes.at(-1)!.d <= today).toBe(true);
    expect(chart.trades.map((t) => t.d)).toEqual(['2115-01-02']);
  });

  it('pages the history without gaps or repeats', async () => {
    setDemoDay(3654);
    const every = await get<{ item_key: string }[]>('my_activity', P);
    const pages = [];
    for (let at = 0; at < every.length; at += 30)
      pages.push(
        ...(await get<{ item_key: string }[]>('my_activity', { ...P, p_limit: 30, p_offset: at })),
      );
    expect(every.length).toBeGreaterThan(200);
    expect(pages).toEqual(every);
    expect(new Set(every.map((l) => l.item_key)).size).toBe(every.length);
  });
});

describe('what was paid for a unit', () => {
  type Paid = { paid_cents: number; cost_cents: number; units: number } | null;
  it('is the cost over the units, and nothing once they’re sold', async () => {
    setDemoDay(1900);
    const p = { ...P, p_fund_id: 'big' };
    const paid = (await get<Paid>('kid_fund_paid', p))!;
    expect(paid.cost_cents).toBe(20_000);
    expect(paid.paid_cents).toBe(Math.round(paid.cost_cents / paid.units));
    setDemoDay(1950);
    expect(await get('kid_fund_paid', p)).toBeNull();
  });
});

describe('every read', () => {
  it('answers on the first, opening and last day', async () => {
    for (const day of [1, OPENING_DAY, 3654]) {
      setDemoDay(day);
      for (const fn of DEMO_READS)
        await get(fn, { ...P, p_fund_id: 'tech', p_month: '2115-01-01', p_from: '2115-01-01' });
    }
  });
  it('says so when a read or student doesn’t exist', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect((await demoRead('nothing')).error).not.toBeNull();
    expect((await demoRead('balances')).error).not.toBeNull();
  });
  it('never loads the reveal unless it’s asked for', async () => {
    setDemoDay(3654);
    for (const fn of DEMO_READS) await demoRead(fn, { ...P, p_fund_id: 'big' });
    expect(asked).not.toContain('reveal.json');
    expect((await demoReveal()).years).toHaveLength(10);
    expect(asked).toContain('reveal.json');
  });
});
