// The teaching moments: ONE list, for the class clock's Next button and timeline, the teacher
// view and the unit plan. Each says which day it is by looking at the data, never by hand. The names stay
// neutral: what happened and when in the class, nothing about the world outside.

import { FIRST_DATE } from '../lib/classTime';
import { SELL_DAY } from './plans';
import { numberOf, type HistoryFile, type MarketFile, type PricesFile } from './rebuild';

export interface MomentData {
  market: MarketFile;
  prices: PricesFile;
  /** The plan's own lines. */
  history: HistoryFile;
}
export interface Moment {
  id: MomentId;
  /** Still to come: "First dividend". */
  label: string;
  /** Just been: "First dividend paid". */
  happened: string;
  /** The snapshot that shows it. */
  day: number;
}
export type MomentId =
  | 'first_funds'
  | 'first_interest'
  | 'first_dividend'
  | 'first_gic'
  | 'year4_dip'
  | 'year6_drop'
  | 'year6_bottom'
  | 'year8_slide'
  | 'end';

type Close = { day: number; close: number };

/**
 * A year's closes of the fund that fell the most that year, from the last close before it to its
 * last. The funds are the same for everyone, so these moments are too.
 */
export function worstFund(prices: PricesFile, year: number): Close[] {
  const start = numberOf(FIRST_DATE, `${Number(FIRST_DATE.slice(0, 4)) + year - 1}-01-01`);
  const next = numberOf(FIRST_DATE, `${Number(FIRST_DATE.slice(0, 4)) + year}-01-01`);
  return Object.values(prices.funds)
    .map((f) => {
      const all = f.days.map((day, i): Close => ({ day, close: f.closes[i] }));
      const before = all.filter((c) => c.day < start).at(-1)!;
      const closes = all.filter((c) => c.day >= start && c.day < next);
      return { closes, change: closes.at(-1)!.close / before.close };
    })
    .reduce((a, b) => (b.change < a.change ? b : a)).closes;
}
const lowest = (closes: Close[]) => closes.reduce((a, b) => (b.close < a.close ? b : a)).day;
/** The first day at least 5% below the year's highest close so far. */
function dropStarts(closes: Close[]): number | undefined {
  let peak = 0;
  return closes.find((c) => c.close <= (peak = Math.max(peak, c.close)) * 0.95)?.day;
}
/** The first snapshot that shows a kind of history line. */
const firstLine = ({ history }: MomentData, kind: string): number | undefined => {
  const days = history.activity.filter(([, , row]) => row.kind === kind).map(([from]) => from);
  return days.length ? Math.min(...days) : undefined;
};

/** When somebody who sold in the drop buys funds again; null if they never do. */
export function buyBackDay(history: HistoryFile): number | null {
  const days = history.activity
    .filter(([from, , row]) => row.kind === 'fund_buy' && from > SELL_DAY)
    .map(([, , row]) => numberOf(FIRST_DATE, String(row.on_day)));
  return days.length ? Math.min(...days) : null;
}

/** Every moment, and how to find its day. No day (a plan with no GICs): that plan skips it. */
export const MOMENTS: (Omit<Moment, 'day'> & { find: (d: MomentData) => number | undefined })[] = [
  {
    id: 'first_funds',
    label: 'Your funds are bought',
    happened: 'Your first funds were bought',
    find: (d) => firstLine(d, 'fund_buy'),
  },
  {
    id: 'first_interest',
    label: 'First interest',
    happened: 'First interest paid',
    find: (d) => firstLine(d, 'interest'),
  },
  {
    id: 'first_dividend',
    label: 'First dividend',
    happened: 'First dividend paid',
    find: (d) => firstLine(d, 'dividend'),
  },
  {
    id: 'first_gic',
    label: 'First 1-year GIC matures',
    happened: 'Your first 1-year GIC matured',
    find: (d) => firstLine(d, 'gic_interest'),
  },
  {
    id: 'year4_dip',
    label: 'The Year 4 dip',
    happened: 'Funds near their Year 4 lows',
    find: (d) => lowest(worstFund(d.prices, 4)),
  },
  {
    id: 'year6_drop',
    label: 'The Year 6 drop',
    happened: 'The Year 6 drop begins',
    find: (d) => dropStarts(worstFund(d.prices, 6)),
  },
  {
    id: 'year6_bottom',
    label: 'The bottom of the Year 6 drop',
    happened: 'The lowest day of the Year 6 drop',
    find: (d) => lowest(worstFund(d.prices, 6)),
  },
  {
    id: 'year8_slide',
    label: 'The Year 8 slide',
    happened: 'The Year 8 slide',
    find: (d) => lowest(worstFund(d.prices, 8)),
  },
  {
    id: 'end',
    label: 'End of Year 10',
    happened: 'The end of Year 10',
    find: (d) => d.market.days.at(-1),
  },
];

/** A plan's moments in order, each on the first snapshot that shows it. */
export function findMoments(data: MomentData): Moment[] {
  return MOMENTS.flatMap(({ id, label, happened, find }) => {
    const on = find(data);
    const day = on === undefined ? undefined : data.market.days.find((n) => n >= on);
    return day === undefined ? [] : [{ id, label, happened, day }];
  }).sort((a, b) => a.day - b.day);
}
