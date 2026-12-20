// The class clock bar, under the DEMO banner on every student screen: the day on show, and the
// buttons that move it. It stands in for the teacher's control of time in the full version.

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from '../components/Icon';
import { addMonths, addWeek, addYear } from '../demo/clock';
import { DEMO_TEXT } from '../demo/demoText';
import { START_DAY } from '../demo/plans';
import { dateOf } from '../demo/rebuild';
import { classDay, END_DATE, FIRST_DATE, formatDay } from '../lib/classTime';
import type { ClassClock } from './useClassClock';
import './ClockBar.css';

export type Step = (from: number) => number;

const PLAY_MS = 1000;

const STILL = '(prefers-reduced-motion: reduce)';
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const m = window.matchMedia(STILL);
      m.addEventListener('change', changed);
      return () => m.removeEventListener('change', changed);
    },
    () => window.matchMedia(STILL).matches,
  );
}

/** "Year 3 · Month 4" with a smaller "day 12", or "End of Year 10". */
function ClockDay({ day }: { day: number }) {
  const date = dateOf(FIRST_DATE, day);
  if (date >= END_DATE) return <span className="clock__month">{formatDay(END_DATE)}</span>;
  const d = classDay(date);
  return (
    <>
      <span className="clock__month">
        Year {d.year} · Month {d.month}
      </span>{' '}
      <span className="clock__day">day {d.day}</span>
    </>
  );
}

export function ClockBar({
  shown,
  failed,
  retry,
  go,
  waiting = false,
  teacher = false,
}: {
  shown: Pick<NonNullable<ClassClock['shown']>, 'day' | 'days' | 'moments'>;
  failed: boolean;
  retry: () => void;
  /** Moves the clock a step on from its latest day, which quick presses can put ahead of `shown`. */
  go: (step: Step) => void;
  /** The drop's choice comes first: the clock can't go on. */
  waiting?: boolean;
  /** On the teacher view, where the clock moves the whole class. */
  teacher?: boolean;
}) {
  const { day, days, moments } = shown;
  const still = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const atStart = day === START_DAY;
  const atEnd = day === days[days.length - 1];
  const plays = playing && !atEnd && !still && !waiting;
  useEffect(() => {
    if (!plays) return;
    const t = setTimeout(() => go((from) => addWeek(days, from)), PLAY_MS);
    return () => clearTimeout(t);
  }, [plays, days, day, go]);

  const next = moments.find((m) => m.day > day);
  const now = moments.find((m) => m.day === day);
  /** A button that moves the clock. Moving it by hand pauses Play. One with nowhere to go stays
   *  in place, so the keyboard doesn't lose it. */
  const step = (label: string, to: Step | null, name?: string, tour?: string) => (
    <button
      data-tour={tour}
      type="button"
      className="clock__btn"
      aria-label={name}
      aria-disabled={to === null}
      onClick={() => {
        setPlaying(false);
        if (to !== null) go(to);
      }}
    >
      {label}
    </button>
  );
  const ahead = (to: Step) => (atEnd || waiting ? null : to);

  return (
    <section
      className="clock"
      aria-label="Class clock"
      data-tour={teacher ? 'teacher-clock' : 'clock-bar'}
    >
      <div className="clock__now">
        <p className="clock__label">{teacher ? DEMO_TEXT.teacherClock : DEMO_TEXT.clockLabel}</p>
        <p className="clock__time" aria-live={plays ? 'off' : 'polite'}>
          <ClockDay day={day} />
          {now && now.id !== 'end' && <span className="clock__moment">{now.label}</span>}
        </p>
        {waiting && <p className="clock__wait">{DEMO_TEXT.dropWaiting}</p>}
        {failed && (
          <p className="clock__failed" role="alert">
            {DEMO_TEXT.dayFailed}{' '}
            <button type="button" className="clock__btn" onClick={retry}>
              {DEMO_TEXT.tryAgain}
            </button>
          </p>
        )}
      </div>
      <div className="clock__btns" role="group" aria-label="Move the class clock">
        {!still && (
          <button
            type="button"
            className="clock__btn clock__btn--play"
            aria-disabled={atEnd || waiting}
            onClick={() => setPlaying(!plays && !atEnd && !waiting)}
          >
            <Icon name={plays ? 'pause' : 'play'} size={1} /> {plays ? 'Pause' : 'Play'}
          </button>
        )}
        {step(
          '+1 week',
          ahead((from) => addWeek(days, from)),
        )}
        {step(
          '+1 month',
          ahead((from) => addMonths(days, from, 1)),
        )}
        {step(
          '+1 year',
          ahead((from) => addYear(days, from)),
        )}
        {step(
          'Next moment ›',
          waiting || !next ? null : (from) => moments.find((m) => m.day > from)?.day ?? from,
          next && `Next moment: ${next.label}`,
          teacher ? undefined : 'next-moment',
        )}
        {step('Back to Year 1', atStart ? null : () => START_DAY)}
      </div>
    </section>
  );
}
