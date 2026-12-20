// The three ready-made plans, and the address that says which plan and day are on screen:
//
//   /kid/graphs?plan=balanced&day=1908
//
// Each plan has two made-up students who started the same way: one holds through the Year 6 drop
// and one sells. studentFor() is the ONE place that decides whose data to show.

import { isDone } from './quiz';

export type PlanId = 'saver' | 'balanced' | 'funds';
/** What was decided in the Year 6 drop: "&choice=sell" in the address. */
export type Choice = 'hold' | 'sell';

export interface Plan {
  id: PlanId;
  name: string;
  risk: 'low risk' | 'medium risk' | 'high risk';
  /** How the $1,000 was split, in dollars (plans.test.ts checks it against the data). */
  savings: number;
  gics: number;
  funds: number;
  /** Students in class.json. */
  hold: string;
  sell: string;
  /** The sample student's nickname: their picture is its initials. */
  nickname: string;
  /** The animal, for whoever would rather have one. */
  animal: string;
}

export const PLANS: Plan[] = [
  {
    id: 'saver',
    name: 'Saver',
    risk: 'low risk',
    savings: 300,
    gics: 500,
    funds: 200,
    hold: 's03',
    sell: 's06',
    nickname: 'Cozy Acorn',
    animal: 'koala',
  },
  {
    id: 'balanced',
    name: 'Balanced',
    risk: 'medium risk',
    savings: 200,
    gics: 300,
    funds: 500,
    hold: 's01',
    sell: 's04',
    nickname: 'Maple Comet',
    animal: 'fox',
  },
  {
    id: 'funds',
    name: 'All in funds',
    risk: 'high risk',
    savings: 50,
    gics: 0,
    funds: 950,
    hold: 's02',
    sell: 's05',
    nickname: 'Rocket Otter',
    animal: 'owl',
  },
];

/** Year 6, Month 3, day 21: the day the sell request appears. Until then the pair are the same. */
export const SELL_DAY = 1907;

/**
 * Where the clock lands when it's moved: it can't pass the sell day until hold or sell is chosen.
 * (An older link to a later day with no choice in it is somebody who held.)
 */
export const clockStop = (from: number, to: number, choice: Choice | null): number =>
  choice === null && from <= SELL_DAY && to > SELL_DAY ? SELL_DAY : to;

/** Whose data a plan shows on a day. Somebody who hasn't chosen yet is still holding. */
export const studentFor = (plan: Plan, day: number, choice: Choice | null): string =>
  choice === 'sell' && day >= SELL_DAY ? plan.sell : plan.hold;

// ---------------------------------------------------------------- the address

/** Where the class clock starts when a plan is picked. */
export const START_DAY = 1;

/** What goes along from screen to screen, whichever plan is picked. Each is left out of the address
 *  unless it's been changed. */
export interface Settings {
  /** The quiz answers (quiz.ts), once it's been taken. */
  quiz?: string;
  /** The patience board is switched on. */
  board?: boolean;
  /** "Did you know?" tips are switched off. */
  noTips?: boolean;
  /** An animal for a picture, instead of initials. */
  animal?: boolean;
}

export interface Place extends Settings {
  plan: Plan;
  day: number;
  /** null until it's made. */
  choice: Choice | null;
}

const SETTINGS = [
  ['board', 'board', 'on'],
  ['noTips', 'tips', 'off'],
  ['animal', 'pic', 'animal'],
] as const;

export function settingsFrom(search: string): Settings {
  const asked = new URLSearchParams(search);
  const quiz = asked.get('quiz');
  const set: Settings = quiz && isDone(quiz) ? { quiz } : {};
  for (const [key, name, value] of SETTINGS) if (asked.get(name) === value) set[key] = true;
  return set;
}

/** An address with the settings on the end. */
export function withSettings(path: string, set: Settings, first: Record<string, string> = {}) {
  const q = new URLSearchParams(first);
  if (set.quiz) q.set('quiz', set.quiz);
  for (const [key, name, value] of SETTINGS) if (set[key]) q.set(name, value);
  return q.size ? `${path}?${q}` : path;
}

/** The day in an address, or null. Anything that isn't a day number is ignored. */
export function dayFromAddress(search: string): number | null {
  const day = new URLSearchParams(search).get('day') ?? '';
  return /^[1-9]\d{0,5}$/.test(day) ? Number(day) : null;
}

/** What an address asks for; null when it names no plan. */
export function placeFrom(search: string): Place | null {
  const asked = new URLSearchParams(search);
  const plan = PLANS.find((p) => p.id === asked.get('plan'));
  if (!plan) return null;
  const choice = asked.get('choice');
  return {
    plan,
    day: dayFromAddress(search) ?? START_DAY,
    choice: choice === 'sell' || choice === 'hold' ? choice : null,
    ...settingsFrom(search),
  };
}

/** The address of a student screen, with its plan, day and choices: kidPath(place, '/graphs'). */
export function kidPath(place: Place, screen = '', more: Record<string, string> = {}): string {
  const address = withSettings(`/kid${screen}`, place, {
    plan: place.plan.id,
    day: String(place.day),
    ...(place.choice && { choice: place.choice }),
  });
  const extra = new URLSearchParams(more);
  return extra.size ? `${address}&${extra}` : address;
}

/** Where an older link goes: /kid/s01/graphs?g=mix → the matching plan's graphs. Null if it isn't one. */
export function fromOldLink(student: string, screen: string, search: string): string | null {
  const plan = PLANS.find((p) => p.hold === student || p.sell === student);
  if (!plan) return null;
  const choice = plan.sell === student ? 'sell' : null;
  const more = Object.fromEntries(
    [...new URLSearchParams(search)].filter(([k]) => !['plan', 'day', 'choice'].includes(k)),
  );
  const day = dayFromAddress(search) ?? START_DAY;
  return kidPath({ plan, day, choice }, screen && `/${screen}`, more);
}
