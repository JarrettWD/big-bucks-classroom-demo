// Turns the compact files in public/demo-data/ back into each read's full answer. The export
// script runs this same code to prove every answer matches the one it was made from.
//
//   market.json               the snapshot days, and the reads every student shares
//   prices.json               every daily close, and the big-move notes
//   students/<id>/series.json one figure per day: savings, GICs, each fund, money moved
//   students/<id>/history.json activity lines, trades, monthly statements
//   students/<id>/yNN.json    Year NN's snapshots, each read kept only when it changed
//
// Days are numbers: day 1 is the class's first day. Figures are whole cents.

export type Args = Record<string, unknown>;
export type Load = <T>(path: string) => Promise<T>;

/** A read's answers: from that day number on, until the next entry. */
export type Changes = Record<string, [day: number, value: unknown][]>;
/** Only the days something happened: [place in the series, cents]. */
type Sparse = [number, number][];

export interface MarketFile {
  first_day: string;
  /** The days there's a snapshot for: weekly, and daily around the Year 6 drop. */
  days: number[];
  reads: Changes;
}
export interface PricesFile {
  funds: Record<string, { days: number[]; closes: number[]; notes: [day: number, text: number][] }>;
  note_texts: string[];
}
export interface SeriesFile {
  savings: number[];
  gic: number[];
  /** null until the first buy. */
  funds: Record<string, (number | null)[]>;
  money_in: Sparse;
  flows: Record<string, Sparse>;
  dividends: Record<string, Sparse>;
}
export interface HistoryFile {
  /** Newest first. A line shows from a day until another (null: it stays). Empty fields are left out. */
  activity: [from: number, until: number | null, row: Args][];
  trades: Record<string, { d: string; side: string }[]>;
  statements: Record<string, unknown>;
}
export interface YearFile {
  reads: Changes;
}

export const ACTIVITY_FIELDS = [
  'item_key',
  'at',
  'on_day',
  'kind',
  'request_type',
  'amount_cents',
  'fund_id',
  'gic_id',
  'gic_term',
  'rate',
  'units',
  'unit_price',
  'note',
  'transaction_ids',
  'request_id',
  'fixes',
];
const SPARK_DAYS = 30;

// ---------------------------------------------------------------- days

const DAY = 86_400_000;
const utc = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const dateOf = (first: string, n: number) =>
  new Date(utc(first) + (n - 1) * DAY).toISOString().slice(0, 10);
export const numberOf = (first: string, d: string) => Math.round((utc(d) - utc(first)) / DAY) + 1;

/** The newest snapshot on or before a day (or the first one). */
export function snapshotDay(days: number[], day: number): number {
  return days.filter((n) => n <= day).at(-1) ?? days[0];
}
export const yearPath = (id: string, year: number) =>
  `students/${encodeURIComponent(id)}/y${String(year).padStart(2, '0')}.json`;
export const yearOf = (first: string, date: string) =>
  Number(date.slice(0, 4)) - Number(first.slice(0, 4)) + 1;

function at(changes: Changes, read: string, day: number): unknown {
  return changes[read]?.filter(([n]) => n <= day).at(-1)?.[1];
}

// ---------------------------------------------------------------- figures

// Growth is worked out to 20 decimals in exact whole numbers, as the database does it: ordinary
// computer fractions can land on the other side of a half, and show 9.63% for 9.62%.
const ONE = 10n ** 20n;
/** a ÷ b to the nearest whole number, halves away from zero (b is positive). */
const divide = (a: bigint, b: bigint) =>
  a < 0n ? -((-2n * a + b) / (2n * b)) : (2n * a + b) / (2n * b);
/** A number's size and leading digits in groups of four digits, which set how far it divides. */
function groups(n: number): [size: number, lead: number] {
  let size = 0;
  while (n >= 10_000) {
    n = Math.floor(n / 10_000);
    size++;
  }
  return [size, n];
}
/** A growth factor after gaining this much on this base. */
function grow(factor: bigint, gain: number, base: number): bigint {
  if (gain === 0) return factor;
  const [a, b] = [groups(Math.abs(gain)), groups(base)];
  const places = 16 - 4 * (a[0] - b[0] - (a[1] <= b[1] ? 1 : 0));
  const unit = 10n ** BigInt(Math.max(places, 0));
  return divide(factor * (unit + divide(BigInt(gain) * unit, BigInt(base))), unit);
}
/** The factor as a % with two decimals. */
const percent = (factor: bigint) => Number(divide(factor - ONE, 10n ** 16n)) / 100;

/** The change from one price to another, in %. */
function change(to: number, from: number): number {
  const a = Math.round(to * 100);
  const b = Math.round(from * 100);
  const n = (a - b) * 10_000;
  const r = Math.floor((2 * Math.abs(n) + b) / (2 * b)) / 100;
  return n < 0 && r !== 0 ? -r : r;
}

function daily(s: SeriesFile, first: string, from: number, to: number) {
  const moved = new Map(s.money_in);
  const rows = [];
  for (let i = Math.max(from - 1, 0); i < Math.min(to, s.savings.length); i++) {
    const held = Object.entries(s.funds).filter(([, v]) => v[i] !== null);
    const stock = held.reduce((sum, [, v]) => sum + (v[i] as number), 0);
    rows.push({
      balance_date: dateOf(first, i + 1),
      savings_cents: s.savings[i],
      gic_cents: s.gic[i],
      stock_cents: stock,
      total_cents: s.savings[i] + s.gic[i] + stock,
      net_flow_cents: moved.get(i) ?? 0,
      fund_values: held.length ? Object.fromEntries(held.map(([f, v]) => [f, v[i]])) : null,
    });
  }
  return rows;
}

/** How each option grew since the range's first day. Money moved in or out isn't growth. */
function growth(s: SeriesFile, first: string, from: number, to: number, only?: string) {
  const options: [string, (number | null)[]][] = [
    ['savings', s.savings],
    ['gic', s.gic],
    ...Object.entries(s.funds),
  ];
  const rows = [];
  for (const [option, values] of options) {
    if (only && option !== only) continue;
    const flows = new Map(s.flows[option]);
    const dividends = new Map(s.dividends[option]);
    const start = Math.max(from - 1, 0);
    let factor = ONE;
    let earned = 0;
    let started = false;
    for (let i = start; i < Math.min(to, values.length); i++) {
      const v = values[i] ?? 0;
      const before = i === start ? 0 : (values[i - 1] ?? 0);
      const flow = flows.get(i) ?? 0;
      if (i > start) {
        const gain = v - before - flow + (dividends.get(i) ?? 0);
        const base = before > 0 ? before : Math.max(flow, 0);
        if (base > 0) factor = grow(factor, gain, base);
        earned += gain;
      }
      started ||= v !== 0 || flow !== 0 || before !== 0;
      if (started)
        rows.push({
          day: dateOf(first, i + 1),
          option,
          growth_pct: percent(factor),
          earned_cents: earned,
          flow_cents: i === start ? 0 : flow,
        });
    }
  }
  return rows;
}

function moneyIn(s: SeriesFile, first: string, to: number) {
  let put = 0;
  // The graph goes back ten years at most.
  return daily(s, first, 1, to)
    .map((r) => {
      put += r.net_flow_cents;
      return {
        day: r.balance_date,
        net_deposits_cents: put,
        total_cents: r.total_cents,
        earned_cents: r.total_cents - put,
      };
    })
    .slice(Math.max(to - 3651, 0));
}

interface FundRow {
  fund_id: string;
  owned: boolean;
  units: number;
  value_cents: number;
  cost_cents: number;
  gain_cents: number;
  return_pct: number | null;
}

/** The fund's closes in a range of days. */
function closes(p: PricesFile, first: string, fund: string, from: number, to: number) {
  const f = p.funds[fund];
  return f.days.flatMap((n, i) =>
    n >= from && n <= to ? [{ d: dateOf(first, n), c: f.closes[i] }] : [],
  );
}

/** The big-move notes in a range of days, each with the fund's change that day, in %. */
export function bigMarketDays(
  p: PricesFile,
  first: string,
  fund: string,
  from: number,
  to: number,
) {
  const f = p.funds[fund];
  if (!f) return [];
  return f.notes
    .filter(([n]) => n >= from && n <= to)
    .map(([n, text]) => {
      const i = f.days.indexOf(n);
      const pct = i > 0 ? change(f.closes[i], f.closes[i - 1]) : null;
      return { d: dateOf(first, n), body: p.note_texts[text], change_pct: pct };
    });
}

// ---------------------------------------------------------------- one read

/** Reads kept as they are in the year files. */
export const SNAPSHOT_READS = [
  'balances',
  'home_gics',
  'fund_overview',
  'my_mix',
  'gic_ladder',
  'unread_notices',
  'graph_ranges',
  'kid_inflation',
  'kid_badges',
  'kid_rate_help',
];
export const MARKET_READS = ['app_today', 'kid_close_days', 'current_rates'];
export const BUILT_READS = [
  'my_activity',
  'daily_balances',
  'growth_by_option',
  'money_in_vs_earned',
  'fund_chart',
  'kid_fund_paid',
  'kid_statement_months',
  'kid_statement',
];

/** One read's answer on a day, for a student where it needs one. */
export async function rebuild(
  load: Load,
  currentDay: number,
  fn: string,
  args: Args,
): Promise<unknown> {
  const market = await load<MarketFile>('market.json');
  const first = market.first_day;
  const day = snapshotDay(market.days, currentDay);
  const today = dateOf(first, day);
  if (fn === 'app_today') return today;
  if (MARKET_READS.includes(fn)) return at(market.reads, fn, day) ?? null;

  const id = args.p_account_id;
  if (typeof id !== 'string') throw new Error(`${fn} needs p_account_id`);
  const folder = `students/${encodeURIComponent(id)}`;
  const series = () => load<SeriesFile>(`${folder}/series.json`);
  const history = () => load<HistoryFile>(`${folder}/history.json`);
  const prices = () => load<PricesFile>('prices.json');
  const snapshot = async (read: string) =>
    at((await load<YearFile>(yearPath(id, yearOf(first, today)))).reads, read, day) ?? null;
  const dayArg = (a: unknown, or: number) => (typeof a === 'string' ? numberOf(first, a) : or);
  const fundRow = async () =>
    ((await snapshot('fund_overview')) as FundRow[]).find((f) => f.fund_id === args.p_fund_id);

  switch (fn) {
    case 'fund_overview': {
      const p = await prices();
      return ((await snapshot(fn)) as FundRow[]).map((f) => ({
        ...f,
        spark: closes(p, first, f.fund_id, -Infinity, day).slice(-SPARK_DAYS),
      }));
    }
    case 'my_activity': {
      const offset = typeof args.p_offset === 'number' ? args.p_offset : 0;
      const limit = typeof args.p_limit === 'number' ? args.p_limit : Infinity;
      return (await history()).activity
        .filter(([from, until]) => from <= day && (until === null || until > day))
        .slice(offset, offset + limit)
        .map(([, , row]) => Object.fromEntries(ACTIVITY_FIELDS.map((k) => [k, row[k] ?? null])));
    }
    case 'daily_balances':
      return daily(
        await series(),
        first,
        dayArg(args.p_from, 1),
        Math.min(dayArg(args.p_to, day), day),
      );
    case 'growth_by_option':
      return growth(
        await series(),
        first,
        dayArg(args.p_from, 1),
        Math.min(dayArg(args.p_to, day), day),
      );
    case 'money_in_vs_earned':
      return moneyIn(await series(), first, day);
    case 'fund_chart': {
      const fund = String(args.p_fund_id);
      const p = await prices();
      if (!p.funds[fund]) return null;
      const from = dayArg(args.p_from, 1);
      const kept = closes(p, first, fund, from, day);
      const points = kept.map((c) => ({ ...c, pct: change(c.c, kept[0].c) }));
      const last = growth(await series(), first, from, day, fund).at(-1);
      const row = await fundRow();
      const fromDate = dateOf(first, from);
      return {
        fund_id: fund,
        from: fromDate,
        today,
        closes: points,
        change_pct: points.at(-1)?.pct ?? null,
        trades: ((await history()).trades[fund] ?? []).filter(
          (t) => t.d >= fromDate && t.d <= today,
        ),
        notes: p.funds[fund].notes
          .filter(([n]) => n >= from && n <= day)
          .map(([n, t]) => ({ d: dateOf(first, n), body: p.note_texts[t] })),
        range_growth_pct: last?.growth_pct ?? null,
        range_earned_cents: last?.earned_cents ?? null,
        holding: row?.owned
          ? {
              units: row.units,
              value_cents: row.value_cents,
              cost_cents: row.cost_cents,
              gain_cents: row.gain_cents,
              return_pct: row.return_pct,
            }
          : null,
      };
    }
    case 'kid_fund_paid': {
      // Under $1.00 of cost left, whole cents would bend the average: no answer.
      const row = await fundRow();
      if (!row?.owned || row.cost_cents < 100) return null;
      return {
        paid_cents: Math.round(row.cost_cents / row.units),
        cost_cents: row.cost_cents,
        units: row.units,
      };
    }
    case 'kid_statement_months': {
      const months = [];
      for (let m = `${first.slice(0, 7)}-01`; m <= today; m = nextMonth(m))
        months.push({ month: m, ready: nextMonth(m) <= today, ready_on: nextMonth(m) });
      return { on: true, months };
    }
    case 'kid_statement': {
      const month = `${String(args.p_month).slice(0, 7)}-01`;
      if (nextMonth(month) > today)
        return { on: true, month, ready: false, ready_on: nextMonth(month) };
      return (await history()).statements[month] ?? null;
    }
    default:
      return snapshot(fn);
  }
}

function nextMonth(m: string): string {
  const [y, mo] = m.split('-').map(Number);
  return mo === 12 ? `${y + 1}-01-01` : `${y}-${String(mo + 1).padStart(2, '0')}-01`;
}
