// The class clock as a lesson map: what "Next" goes to, where things sit on the timeline, and the
// stretch of the Year 6 drop that can be watched day by day. All from the one list of moments.

import { classDay, END_DATE, FIRST_DATE, formatMonth } from '../lib/classTime';
import { DEMO_TEXT } from './demoText';
import type { Moment } from './moments';
import { SELL_DAY, START_DAY } from './plans';
import { dateOf } from './rebuild';

const dayOf = (moments: Moment[], id: Moment['id']) => moments.find((m) => m.id === id)?.day;

/** The next moment after a day; null once they've all been. */
export const nextMoment = (moments: Moment[], day: number): Moment | null =>
  moments.find((m) => m.day > day) ?? null;

/**
 * What the main button says: "Next: First dividend". Null at the end. `undecided` is a student who
 * hasn't chosen hold or sell: once the drop has begun, that's where their clock goes next.
 */
export function nextLabel(moments: Moment[], day: number, undecided: boolean): string | null {
  const start = dayOf(moments, 'year6_drop');
  const choiceNext = undecided && start !== undefined && day >= start && day <= SELL_DAY;
  const label = choiceNext ? DEMO_TEXT.dropTitle : nextMoment(moments, day)?.label;
  return label ? DEMO_TEXT.nextUp(label) : null;
}

/** "Year 1, Month 4". */
export const monthOf = (day: number) => formatMonth(dateOf(FIRST_DATE, day));

/** "Year 1, Month 4: First dividend". */
export const whenAndWhat = (m: Moment): string =>
  m.id === 'end' ? m.label : `${monthOf(m.day)}: ${m.label}`;
/** "Year 1, Month 4: First dividend paid", on a moment's day. */
export const justHappened = (m: Moment): string =>
  m.id === 'end' ? m.happened : `${monthOf(m.day)}: ${m.happened}`;

export interface Dot {
  moment: Moment;
  /** Along the line, from 0 to 100. */
  at: number;
  /** "Y4", under the dot on wider screens: the dots are evenly spaced, the years aren't. */
  year: string;
}
/** A dot for each moment, evenly spaced, like stops on a transit map. */
export const dots = (moments: Moment[]): Dot[] =>
  moments.map((moment, i) => {
    const date = dateOf(FIRST_DATE, moment.day);
    return {
      moment,
      at: ((i + 0.5) / moments.length) * 100,
      year: `Y${date >= END_DATE ? 10 : classDay(date).year}`,
    };
  });

/** Where the class is along the same line: on a dot on its day, and on the way between two. */
export function classAt(moments: Moment[], day: number): number {
  const stops = [
    { day: START_DAY, at: 0 },
    ...dots(moments).map((d) => ({ day: d.moment.day, at: d.at })),
  ];
  const i = stops.findIndex((s) => s.day >= day);
  if (i < 0) return stops.at(-1)!.at;
  if (i === 0) return 0;
  const [a, b] = [stops[i - 1], stops[i]];
  return a.at + ((day - a.day) / (b.day - a.day)) * (b.at - a.at);
}

/** From the start of the Year 6 drop until a week after its lowest day. */
export function canWatchDaily(moments: Moment[], day: number): boolean {
  const start = dayOf(moments, 'year6_drop');
  const bottom = dayOf(moments, 'year6_bottom');
  return start !== undefined && bottom !== undefined && day >= start && day < bottom + 7;
}
/** One snapshot on, and no further than the end of that stretch. */
export const nextDay = (moments: Moment[], days: number[], day: number): number =>
  canWatchDaily(moments, day) ? (days.find((n) => n > day) ?? day) : day;
