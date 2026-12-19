// The ONE place the app reads data. Every screen calls demoRead(name, args) with the
// same read names and arguments Big Bucks' database functions take, and gets back
// { data, error } in the same shape. Screens never know where the data lives.
//
// Today the answers come from JSON files under public/demo-data/ (see the README
// there). The file layout is private to this module: a later milestone may store
// whole daily series per preset plan instead of one file per day, and only this file
// changes.
//
// Who and when:
//   * the student is the read's p_account_id (one of class.json's student ids);
//   * the day is the class clock's day number (setDemoDay). Day numbers, never real
//     dates, name the files; the dates inside are made up.

type Result<T> = { data: T | null; error: { message: string } | null };
type Args = Record<string, unknown>;

// ---------------------------------------------------------------- the class clock

let currentDay = 1;

/** Which pre-made daily snapshot is shown (the teacher's class clock sets this later). */
export function setDemoDay(day: number): void {
  if (!Number.isInteger(day) || day < 1) throw new Error(`Not a day number: ${day}`);
  currentDay = day;
}
export function getDemoDay(): number {
  return currentDay;
}

// ---------------------------------------------------------------- files (private)

const root = () => `${import.meta.env.BASE_URL ?? '/'}demo-data/`;
const dayFolder = (day: number) => `days/${String(day).padStart(4, '0')}`;

const cache = new Map<string, Promise<unknown>>();

/** Reads one JSON file once; a failed read is forgotten so "Try again" can retry it. */
function file<T>(path: string): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fetch(root() + path).then((r) => {
      if (!r.ok) throw new Error(`Couldn't load ${path} (${r.status})`);
      return r.json() as Promise<T>;
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return p;
}

/** For tests: forget every file read so far. */
export function clearDemoCache(): void {
  cache.clear();
}

interface ClassFile {
  className: string;
  students: DemoStudent[];
}
export interface DemoStudent {
  id: string;
  name: string;
  look: {
    on: boolean;
    badges_on: boolean;
    theme: string;
    animal: string | null;
    accessory: string | null;
  };
  view_mode: 'basic' | 'detailed';
  features: Record<string, boolean>;
}

/** A day's shared market reads (same for every student). */
type MarketFile = Record<string, unknown>;
/** A day's reads for one student. */
type StudentFile = Record<string, unknown>;

const classFile = () => file<ClassFile>('class.json');
const marketFile = (day: number) => file<MarketFile>(`${dayFolder(day)}/market.json`);
const studentFile = (day: number, id: string) =>
  file<StudentFile>(`${dayFolder(day)}/students/${encodeURIComponent(id)}.json`);

// ---------------------------------------------------------------- the reads

/** Reads that are the same for every student: the class list, funds and glossary. */
const STATIC: Record<string, () => Promise<unknown>> = {
  demo_class: () => classFile(),
  funds: () => file('funds.json'),
  glossary: () => file('glossary.json'),
};

/** Reads answered from the day's market file. */
const MARKET = new Set(['app_today', 'kid_close_days', 'current_rates']);

/** Reads answered from the day's student file. */
const STUDENT = new Set([
  'balances',
  'home_gics',
  'fund_overview',
  'my_activity',
  'graph_ranges',
  'daily_balances',
  'growth_by_option',
  'money_in_vs_earned',
  'my_mix',
  'gic_ladder',
  'fund_chart',
  'kid_inflation',
  'kid_badges',
  'kid_statement_months',
  'kid_statement',
  'kid_rate_help',
  'unread_notices',
]);

/**
 * Reads the copied screens make that the demo has nothing for yet: a calm empty
 * answer, never an error. Each is a feature for a later milestone.
 */
const EMPTY: Record<string, unknown> = {
  figures_updating: false,
  kid_goal: null,
  kid_reflections: [],
  my_questions: [],
  my_notices: [],
  unread_count: 0,
  kid_what_if: { on: false },
  kid_fund_paid: null,
  kid_market_compare: { on: false, range: '1Y', from: null, funds: [] },
};

/** Every read name demoRead answers (for the test and the console warning). */
export const DEMO_READS = [
  ...Object.keys(STATIC),
  ...MARKET,
  ...STUDENT,
  ...Object.keys(EMPTY),
  'kid_look',
  'kid_view_mode',
  'kid_features',
];

const between = (d: string, from: unknown, to: unknown) =>
  (typeof from !== 'string' || d >= from) && (typeof to !== 'string' || d <= to);

/** The arguments the database functions took, applied to the stored answer. */
function shape(fn: string, stored: unknown, args: Args): unknown {
  switch (fn) {
    case 'my_activity': {
      const rows = (stored as unknown[]) ?? [];
      const limit = typeof args.p_limit === 'number' ? args.p_limit : rows.length;
      const offset = typeof args.p_offset === 'number' ? args.p_offset : 0;
      return rows.slice(offset, offset + limit);
    }
    case 'daily_balances':
      return ((stored as { balance_date: string }[]) ?? []).filter((r) =>
        between(r.balance_date, args.p_from, args.p_to),
      );
    case 'growth_by_option':
      return ((stored as { day: string }[]) ?? []).filter((r) =>
        between(r.day, args.p_from, args.p_to),
      );
    case 'fund_chart': {
      // Stored per fund: { [fundId]: FundChart }. Only closes from p_from on are sent, each
      // with its change since the first of them, as the database function did.
      type Close = { d: string; c: number | string };
      const all = (stored as Record<string, { closes: Close[]; from: string }>) ?? {};
      const chart = all[String(args.p_fund_id)];
      if (!chart) return null;
      const from = typeof args.p_from === 'string' ? args.p_from : chart.from;
      const kept = chart.closes.filter((c) => c.d >= from);
      const first = kept.length ? Number(kept[0].c) : 0;
      const pct = (c: Close) => (first ? ((Number(c.c) / first - 1) * 100).toFixed(2) : '0.00');
      const closes = kept.map((c) => ({ ...c, pct: pct(c) }));
      return {
        ...chart,
        from,
        closes,
        change_pct: closes.length ? closes[closes.length - 1].pct : null,
      };
    }
    case 'kid_statement': {
      // Stored per month: { [YYYY-MM]: Statement }.
      const all = (stored as Record<string, unknown>) ?? {};
      return all[String(args.p_month)] ?? null;
    }
    default:
      return stored;
  }
}

async function answer(fn: string, args: Args): Promise<unknown> {
  if (fn in STATIC) return STATIC[fn]();
  if (MARKET.has(fn)) return (await marketFile(currentDay))[fn] ?? null;

  const id = typeof args.p_account_id === 'string' ? args.p_account_id : null;
  if (fn === 'kid_look' || fn === 'kid_view_mode' || fn === 'kid_features') {
    const s = (await classFile()).students.find((x) => x.id === id);
    if (!s) throw new Error(`No demo student "${id}"`);
    return fn === 'kid_look' ? s.look : fn === 'kid_view_mode' ? s.view_mode : s.features;
  }
  if (STUDENT.has(fn)) {
    if (!id) throw new Error(`${fn} needs p_account_id`);
    const f = await studentFile(currentDay, id);
    return shape(fn, f[fn] ?? EMPTY_STUDENT[fn] ?? null, args);
  }
  if (fn in EMPTY) return EMPTY[fn];
  throw new Error(`The demo has no read called "${fn}"`);
}

/** What a student file may leave out. */
const EMPTY_STUDENT: Record<string, unknown> = {
  home_gics: [],
  my_activity: [],
  daily_balances: [],
  growth_by_option: [],
  money_in_vs_earned: [],
  my_mix: [],
  gic_ladder: [],
  unread_notices: [],
  kid_inflation: { on: false },
  kid_statement_months: { on: false },
};

/** One read, by its Big Bucks function name. Never throws: failures come back as `error`. */
export async function demoRead<T>(fn: string, args: Args = {}): Promise<Result<T>> {
  try {
    return { data: (await answer(fn, args)) as T, error: null };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (!DEMO_READS.includes(fn)) console.warn(`demoRead: unknown read "${fn}"`);
    return { data: null, error: { message } };
  }
}
