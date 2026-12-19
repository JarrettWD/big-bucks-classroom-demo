// The ONE place the app reads data. Every screen calls demoRead(name, args) with the
// same read names and arguments Big Bucks' database functions take, and gets back
// { data, error } in the same shape. Screens never know where the data lives.
//
// The answers come from compact JSON files under public/demo-data/ (see the README there),
// made from the money engine's own figures. rebuild.ts turns them back into full answers;
// only these two files know the layout.
//
// Who and when:
//   * the student is the read's p_account_id (one of class.json's student ids);
//   * the day is the class clock's day number (setDemoDay). Every read answers as of the
//     newest snapshot on or before it. The dates inside are made up.

import { BUILT_READS, MARKET_READS, rebuild, SNAPSHOT_READS, type Args } from './rebuild';

type Result<T> = { data: T | null; error: { message: string } | null };

// ---------------------------------------------------------------- the class clock

/** Where the demo opens: half a year in, so there's some history to look at. */
export const OPENING_DAY = 183;
let currentDay = OPENING_DAY;

/** Which day is shown (the teacher's class clock sets this later). */
export function setDemoDay(day: number): void {
  if (!Number.isInteger(day) || day < 1) throw new Error(`Not a day number: ${day}`);
  currentDay = day;
}
export function getDemoDay(): number {
  return currentDay;
}
/**
 * Temporary, until the class clock: "?day=1900" at the end of the address shows that day.
 * Anything that isn't a day number is ignored.
 */
export function dayFromAddress(search: string): number | null {
  const day = new URLSearchParams(search).get('day') ?? '';
  return /^[1-9]\d{0,5}$/.test(day) ? Number(day) : null;
}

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
  ...Object.keys(EMPTY),
  'kid_look',
  'kid_view_mode',
  'kid_features',
];

async function answer(fn: string, args: Args): Promise<unknown> {
  if (fn in STATIC) return STATIC[fn]();
  if (REBUILT.has(fn)) return rebuild(file, currentDay, fn, args);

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
