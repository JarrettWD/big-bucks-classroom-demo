// The whole class's figures, as the screens ask for them. Every amount, average, share and point
// was worked out by the private engine's export step: this only looks up the day.

import { badgeWords } from '../kid/dataWords';
import { END_DATE, FIRST_DATE } from '../lib/classTime';
import { PLANS, SELL_DAY, type Plan } from './plans';
import { numberOf } from './rebuild';

/** Percents in savings, GICs and funds. They add up to 100. */
export type Mix = [savings: number, gic: number, funds: number];

export interface HomeFile {
  days: number[];
  count: number;
  average: { total: number[]; mix: Mix[] };
  students: Record<string, { total: number[]; mix: Mix[] }>;
  /** Who sold in the Year 6 drop, and whether it was everything. */
  sold: { id: string; on: number; all: boolean }[];
}

export interface ClassHome {
  total: number;
  average: number;
  mix: Mix;
  averageMix: Mix;
  /** Totals so far, a point for each day the clock can show. */
  line: { you: number[]; average: number[] };
  /** Once the drop's sales are in: how many others sold. */
  drop: { others: number; count: number } | null;
}
export function classHome(f: HomeFile, id: string, day: number): ClassHome {
  const i = f.days.indexOf(day);
  const mine = f.students[id];
  if (i < 0 || !mine) throw new Error(`No class figures for ${id} on day ${day}`);
  return {
    total: mine.total[i],
    average: f.average.total[i],
    mix: mine.mix[i],
    averageMix: f.average.mix[i],
    line: { you: mine.total.slice(0, i + 1), average: f.average.total.slice(0, i + 1) },
    drop:
      day > SELL_DAY
        ? { others: f.sold.filter((s) => s.on <= day && s.id !== id).length, count: f.count }
        : null,
  };
}

/** From Year 7, Month 6 on, both paths from the drop are compared. */
export const PATHS_DAY = numberOf(FIRST_DATE, `${Number(FIRST_DATE.slice(0, 4)) + 6}-06-01`);
export const LAST = numberOf(FIRST_DATE, END_DATE);

export interface Paths {
  hold: number;
  sell: number;
}
export function bothPaths(f: HomeFile, plan: Plan, day: number): Paths | null {
  const i = f.days.indexOf(day);
  if (day < PATHS_DAY || i < 0) return null;
  return { hold: f.students[plan.hold].total[i], sell: f.students[plan.sell].total[i] };
}
export interface BoardFile {
  month_ends: number[];
  months: {
    top: [id: string, nickname: string, points: number, place: number][];
    also_tied: number;
  }[];
  students: Record<string, { points: number[]; short: number[] }>;
}
export interface Board {
  top: { id: string; nickname: string; points: number; place: number }[];
  /** Others tied with the last place on the list. */
  alsoTied: number;
  points: number;
  /** How many more to reach the top 5: 0 is in it. */
  short: number;
  /** Their own place, and how many others share it. */
  place: number;
  tied: number;
  nickname: string;
}
/** The patience board at the newest month's end; null in the first month, before any is counted. */
export function patienceBoard(
  f: BoardFile,
  summary: SummaryFile,
  id: string,
  day: number,
): Board | null {
  const m = f.month_ends.filter((n) => n <= day).length - 1;
  const me = f.students[id];
  if (m < 0 || !me) return null;
  const { top, also_tied } = f.months[m];
  const all = summary.students.map((s) => s.points[m]);
  return {
    top: top.map(([who, nickname, points, place]) => ({ id: who, nickname, points, place })),
    alsoTied: also_tied,
    points: me.points[m],
    short: me.short[m],
    nickname: summary.students.find((s) => s.id === id)!.nickname,
    place: all.filter((p) => p > me.points[m]).length + 1,
    tied: all.filter((p) => p === me.points[m]).length - 1,
  };
}
export const planOf = (id: string) => PLANS.find((p) => p.hold === id || p.sell === id);

// ---------------------------------------------------------------- the teacher's class list

export interface DaysFile {
  days: number[];
  students: { id: string; name: string; nickname: string; total: number[]; mix: Mix[] }[];
}
export type DropEvent =
  | { event: 'held'; during: string }
  | { event: 'sold'; during: string; on: number; funds: string[]; cents: number; all: boolean };
export interface SummaryFile {
  month_ends: number[];
  periods: Record<'year6_drop' | 'year8_slide', [from: number, to: number]>;
  students: {
    id: string;
    nickname: string;
    /** Cents, at each month's end. */
    total: number[];
    badges: { badge: string; on: number }[];
    events: DropEvent[];
    points: number[];
  }[];
}
export interface ClassRow {
  id: string;
  name: string;
  nickname: string;
  total: number;
  mix: Mix;
  badges: { key: string; name: string }[];
  /** "Sold in the Year 6 drop", for each big drop so far. */
  sold: string[];
}
const DROPS = [
  { key: 'year6_drop', name: 'the Year 6 drop' },
  { key: 'year8_slide', name: 'the Year 8 slide' },
] as const;

export function classRows(days: DaysFile, summary: SummaryFile, day: number): ClassRow[] {
  const i = days.days.indexOf(day);
  if (i < 0) throw new Error(`No class figures on day ${day}`);
  return days.students.map((s) => {
    const more = summary.students.find((x) => x.id === s.id)!;
    return {
      id: s.id,
      name: s.name,
      nickname: s.nickname,
      total: s.total[i],
      mix: s.mix[i],
      badges: more.badges
        .filter((b) => b.on <= day)
        .map((b) => ({ key: b.badge, name: badgeWords(b.badge).name })),
      sold: DROPS.flatMap((d) => {
        const e = more.events.find((x) => x.event === 'sold' && x.during === d.key);
        if (e?.event !== 'sold' || e.on > day) return [];
        return [e.all ? `Sold everything in ${d.name}` : `Sold some in ${d.name}`];
      }),
    };
  });
}

const students = (n: number) => (n === 1 ? '1 student' : `${n} students`);
/** One line about the class right now. */
export function spotlight(summary: SummaryFile, rows: ClassRow[], day: number): string {
  const latest = [...DROPS].reverse().find((d) => day >= summary.periods[d.key][0]);
  if (!latest) {
    const all = rows.filter((r) => r.mix.every((p) => p > 0)).length;
    return day === 1
      ? 'Everyone starts with $1,000.'
      : `${students(all)} of ${rows.length} ${all === 1 ? 'has' : 'have'} money in savings, GICs and funds.`.replace(
          ' students of ',
          ' of ',
        );
  }
  const sold = summary.students.filter((s) =>
    s.events.some((e) => e.event === 'sold' && e.during === latest.key && e.on <= day),
  ).length;
  if (sold === 0) return `Funds are falling in ${latest.name}. Nobody has sold so far.`;
  return `${students(sold)} sold during ${latest.name}. ${rows.length - sold} held on.`;
}
