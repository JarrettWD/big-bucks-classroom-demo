// The ONE place the app reads data. Every screen calls demoRead(name, args) with the
// same read names and arguments Big Bucks' database functions take, and gets back
// { data, error } in the same shape. Screens never know where the data lives.
//
// The answers come from compact JSON files under public/demo-data/ (see the README there),
// made from the money engine's own figures. rebuild.ts turns them back into full answers;
// only these two files know the layout.
//
// Who and when, both sent with the read (the address has the plan and the day: plans.ts):
//   * p_account_id: one of class.json's student ids;
//   * p_day: the class clock's day number. Every read answers as of the newest snapshot on or
//     before it. The dates inside are made up.

import { findMoments } from './moments';
import { studentFor, type Place } from './plans';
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
  return { day, accountId, days };
}
// ---------------------------------------------------------------- the reveal

export interface Reveal {
  draft: boolean;
  title: string;
  body: string;
  years: { year: number; real_year: number }[];
}
/**
 * The end-of-unit reveal, the only file that names real years. Loaded on its own, and only when
 * it's shown: no screen does yet.
 */
export const demoReveal = () => file<Reveal>('reveal.json');
