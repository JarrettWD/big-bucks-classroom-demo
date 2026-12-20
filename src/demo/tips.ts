// "Did you know?" tips: the words, days and sources are in tips.json. The days are the class's, the
// same for everyone, so a student and the teacher see the same tip. Two more wait for the reveal,
// since they name real years: those are in public/demo-data/reveal.json with the years themselves.

import type { Choice, Plan } from './plans';
import data from './tips.json';

export interface Tip {
  id: string;
  moment: string;
  tip: string;
  more?: string;
  sources: { name: string; url?: string }[];
}
export interface DayTip extends Tip {
  day: number;
  /** Only for someone with GICs, or only once hold or sell is chosen. */
  needs?: 'gic' | 'choice';
}

export const DAY_TIPS = data.tips as DayTip[];
export const INFLATION_TIP: Tip = data.inflation;

/** How many days a tip stays up as the clock moves on, unless it's closed or the next one comes. */
export const STAYS = 30;

/** The tips a student has reached, oldest first. */
export const tipsSoFar = (plan: Plan, day: number, choice: Choice | null): DayTip[] =>
  DAY_TIPS.filter(
    (t) =>
      t.day <= day &&
      (t.needs !== 'gic' || plan.gics > 0) &&
      // An older link past the drop has no choice in it: somebody who held.
      (t.needs !== 'choice' || choice !== null || day > t.day),
  );

/**
 * The one tip to show, or null. Only ever the newest, so a year's jump shows one: it's still fresh,
 * or the clock has just gone past it from `from`.
 */
export function tipNow(
  plan: Plan,
  from: number,
  day: number,
  choice: Choice | null,
): DayTip | null {
  const newest = tipsSoFar(plan, day, choice).at(-1);
  return newest && (newest.day > day - STAYS || newest.day > from) ? newest : null;
}

/** The tips the class has reached by a day, for the teacher view. */
export const classTips = (day: number) => DAY_TIPS.filter((t) => t.day <= day);
