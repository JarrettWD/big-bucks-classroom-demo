// The ONE place the app reads data. Every screen calls demoRead(name, args) with the
// same read names and arguments Big Bucks' database functions take, and gets back
// { data, error } in the same shape. Screens never know where the data lives.
//
// The answers come from compact JSON files under public/demo-data/ (see docs/demo-data.md),
// made from the money engine's own figures. rebuild.ts turns them back into full answers;
// only these two files know the layout.
//
// Who and when, both sent with the read (the address has the plan and the day: plans.ts):
//   * p_account_id: one of class.json's student ids;
//   * p_day: the class clock's day number. Every read answers as of the newest snapshot on or
//     before it. The dates inside are made up.

import type { Tip } from './tips';
import {
  bothPaths,
  classHome,
  patienceBoard,
  planOf,
  type BoardFile,
  type DaysFile,
  type HomeFile,
  type SummaryFile,
} from './classData';
import { buyBackDay, findMoments, type Moment } from './moments';
import { PLANS, studentFor, type Choice, type Place } from './plans';
import {
  bigMarketDays,
  BUILT_READS,
  dateOf,
  MARKET_READS,
  numberOf,
  rebuild,
  snapshotDay,
  SNAPSHOT_READS,
  yearPath,
  yearOf,
  type Args,
  type HistoryFile,
  type MarketFile,
  type PricesFile,
} from './rebuild';

type Result<T> = { data: T | null; error: { message: string } | null };

// ---------------------------------------------------------------- files (private)

const root = () => `${import.meta.env.BASE_URL ?? '/'}demo-data/`;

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

const classFile = () => file<ClassFile>('class.json');

// ---------------------------------------------------------------- the reads

/** Reads that are the same for every student: the class list, funds and glossary. */
const STATIC: Record<string, () => Promise<unknown>> = {
  demo_class: () => classFile(),
  funds: () => file('funds.json'),
  glossary: () => file('glossary.json'),
};

/** Reads the demo adds: nothing in Big Bucks asks these. */
const ADDED: Record<string, (args: Args) => Promise<unknown>> = {
  /** The teaching moments, in order, for a student (moments.ts). */
  teaching_moments: async (args) => {
    const [market, prices, history] = await Promise.all([
      file<MarketFile>('market.json'),
      file<PricesFile>('prices.json'),
      file<HistoryFile>(`students/${encodeURIComponent(String(args.p_account_id))}/history.json`),
    ]);
    return findMoments({ market, prices, history });
  },
  /** The day the plan that sold in the drop buys its funds back. */
  buy_back: async (args) => {
    const history = await file<HistoryFile>(
      `students/${encodeURIComponent(String(args.p_account_id))}/history.json`,
    );
    return buyBackDay(history);
  },
  /** A fund's big market days in a range, each with how far it moved that day. */
  big_market_days: async (args) => {
    const [market, prices] = await Promise.all([
      file<MarketFile>('market.json'),
      file<PricesFile>('prices.json'),
    ]);
    const from = numberOf(market.first_day, String(args.p_from));
    const to = snapshotDay(market.days, dayOf(args));
    return bigMarketDays(prices, market.first_day, String(args.p_fund_id), from, to);
  },
  /** A student next to the class: totals, mixes, and who sold in the drop. Nobody else's balance. */
  class_home: async (args) => {
    const f = await file<HomeFile>('class-home.json');
    return classHome(f, String(args.p_account_id), snapshotDay(f.days, dayOf(args)));
  },
  /** The patience board at the newest month's end, by nickname and points. */
  patience_board: async (args) => {
    const [board, summary] = await Promise.all([
      file<BoardFile>('class-board.json'),
      file<SummaryFile>('class-summary.json'),
    ]);
    return patienceBoard(board, summary, String(args.p_account_id), dayOf(args));
  },
  /** What the plan came to if held, and if sold, once the two have had time to part. */
  both_paths: async (args) => {
    const f = await file<HomeFile>('class-home.json');
    const plan = planOf(String(args.p_account_id));
    return plan ? bothPaths(f, plan, snapshotDay(f.days, dayOf(args))) : null;
  },
};

function dayOf(args: Args): number {
  const day = args.p_day;
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 1)
    throw new Error(`Not a day number: ${String(day)}`);
  return day;
}

/** Reads rebuilt from the class's files for the day. */
const REBUILT = new Set([...MARKET_READS, ...SNAPSHOT_READS, ...BUILT_READS]);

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
  kid_market_compare: { on: false, range: '1Y', from: null, funds: [] },
};

/** Every read name demoRead answers (for the test and the console warning). */
export const DEMO_READS = [
  ...Object.keys(STATIC),
  ...REBUILT,
  ...Object.keys(ADDED),
  ...Object.keys(EMPTY),
  'kid_look',
  'kid_view_mode',
  'kid_features',
];

async function answer(fn: string, args: Args): Promise<unknown> {
  if (fn in STATIC) return STATIC[fn]();
  if (REBUILT.has(fn)) return rebuild(file, dayOf(args), fn, args);
  if (fn in ADDED) return ADDED[fn](args);

  const id = typeof args.p_account_id === 'string' ? args.p_account_id : null;
  if (fn === 'kid_look' || fn === 'kid_view_mode' || fn === 'kid_features') {
    const s = (await classFile()).students.find((x) => x.id === id);
    if (!s) throw new Error(`No demo student "${id}"`);
    return fn === 'kid_look' ? s.look : fn === 'kid_view_mode' ? s.view_mode : s.features;
  }
  if (fn in EMPTY) return EMPTY[fn];
  throw new Error(`The demo has no read called "${fn}"`);
}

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

// ---------------------------------------------------------------- moving the clock

export interface Shown {
  /** The snapshot on or before the day asked for, and whose data it shows. */
  day: number;
  accountId: string;
  choice: Choice | null;
  /** Every snapshot's day. */
  days: number[];
}
/**
 * Gets everything a day's screens read, so they can all change at once. The screens on show stay
 * as they are until it's done.
 */
export async function openDay({ plan, day: asked, choice }: Place): Promise<Shown> {
  const { days, first_day } = await file<MarketFile>('market.json');
  const day = snapshotDay(days, asked);
  const accountId = studentFor(plan, day, choice);
  await Promise.all([
    classFile(),
    file('prices.json'),
    file('funds.json'),
    file(`students/${accountId}/series.json`),
    file(`students/${accountId}/history.json`),
    file(yearPath(accountId, yearOf(first_day, dateOf(first_day, day)))),
  ]);
  return { day, accountId, choice, days };
}

export interface ClassView {
  day: number;
  days: number[];
  moments: Moment[];
  list: DaysFile;
  summary: SummaryFile;
}
/** Everything the teacher view shows on a day. The moments' days are the Balanced plan's. */
export async function openClass(asked: number): Promise<ClassView> {
  const [market, list, summary, moments] = await Promise.all([
    file<MarketFile>('market.json'),
    file<DaysFile>('class-days.json'),
    file<SummaryFile>('class-summary.json'),
    ADDED.teaching_moments({ p_account_id: PLANS[1].hold }) as Promise<Moment[]>,
  ]);
  return { day: snapshotDay(market.days, asked), days: market.days, moments, list, summary };
}
// ---------------------------------------------------------------- the reveal

export interface Reveal {
  years: { year: number; real_year: number }[];
  /** What really happened in those years. */
  story: string;
  /** Tips that name real years, so they wait for the reveal. */
  tips: Tip[];
}
/**
 * The end-of-unit reveal, the only file that names real years. Loaded on its own, and only by the
 * reveal screen. So are the results: the top 5 by money, and the replay's final totals.
 */
export const demoReveal = () => file<Reveal>('reveal.json');
export const demoResults = () => file<Results>('class-results.json');

export interface ClassResult {
  id: string;
  nickname: string;
  /** At the end: their total, and how much of it was in funds. */
  total: number;
  funds: number;
  /** "What if the drop had come in Year 10?": just before that drop, and at the end. */
  replay: { before: number; total: number };
}
export interface Results {
  top: ClassResult[];
  slow: ClassResult;
}
