// The three ready-made plans, and the address that says which plan and day are on screen:
//
//   /kid/graphs?plan=balanced&day=1908
//
// Each plan has two made-up students who started the same way: one holds through the Year 6 drop
// and one sells. studentFor() is the ONE place that decides whose data to show.

import type { Look } from '../components/Avatar';

export type PlanId = 'saver' | 'balanced' | 'funds';
/** What was decided in the Year 6 drop. Nothing on screen asks yet: "&choice=sell" in the address. */
export type Choice = 'hold' | 'sell';

export interface Plan {
  id: PlanId;
  name: string;
  /** How the $1,000 was split, in dollars (plans.test.ts checks it against the data). */
  savings: number;
  gics: number;
  funds: number;
  /** Students in class.json. */
  hold: string;
  sell: string;
  /** Worn instead of the HOLD student's own look, where theirs is switched off in the data. */
  look?: Look;
}

export const PLANS: Plan[] = [
  {
    id: 'saver',
    name: 'Saver',
    savings: 300,
    gics: 500,
    funds: 200,
    hold: 's03',
    sell: 's06',
    look: { on: true, badges_on: true, theme: '#1B5E20', animal: 'koala', accessory: null },
  },
  {
    id: 'balanced',
    name: 'Balanced',
    savings: 200,
    gics: 300,
    funds: 500,
    hold: 's01',
    sell: 's04',
  },
  {
    id: 'funds',
    name: 'All in funds',
    savings: 50,
    gics: 0,
    funds: 950,
    hold: 's02',
    sell: 's05',
  },
];

/** Year 6, Month 3, day 21: the day the sell request appears. Until then the pair are the same. */
export const SELL_DAY = 1907;

/** Whose data a plan shows on a day. */
export const studentFor = (plan: Plan, day: number, choice: Choice): string =>
  choice === 'sell' && day >= SELL_DAY ? plan.sell : plan.hold;

// ---------------------------------------------------------------- the address

/** Where the class clock starts when a plan is picked. */
export const START_DAY = 1;

export interface Place {
  plan: Plan;
  day: number;
  choice: Choice;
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
  return {
    plan,
    day: dayFromAddress(search) ?? START_DAY,
    choice: asked.get('choice') === 'sell' ? 'sell' : 'hold',
  };
}

/** The address of a student screen, always with its plan and day: kidPath(place, '/graphs'). */
export function kidPath(place: Place, screen = '', more: Record<string, string> = {}): string {
  const q = new URLSearchParams({ plan: place.plan.id, day: String(place.day) });
  if (place.choice === 'sell') q.set('choice', 'sell');
  for (const [k, v] of Object.entries(more)) q.set(k, v);
  return `/kid${screen}?${q}`;
}

/** Where an older link goes: /kid/s01/graphs?g=mix → the matching plan's graphs. Null if it isn't one. */
export function fromOldLink(student: string, screen: string, search: string): string | null {
  const plan = PLANS.find((p) => p.hold === student || p.sell === student);
  if (!plan) return null;
  const choice = plan.sell === student ? 'sell' : 'hold';
  const more = Object.fromEntries(
    [...new URLSearchParams(search)].filter(([k]) => !['plan', 'day', 'choice'].includes(k)),
  );
  const day = dayFromAddress(search) ?? START_DAY;
  return kidPath({ plan, day, choice }, screen && `/${screen}`, more);
}
