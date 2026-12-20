// The class clock bar, under the DEMO banner on every student screen: the day on show, and the
// buttons that move it. It stands in for the teacher's control of time in the full version.

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Icon } from '../components/Icon';
import { Whole } from '../components/Whole';
import { addMonths, addWeek, addYear } from '../demo/clock';
import { DEMO_TEXT } from '../demo/demoText';
import { canWatchDaily, justHappened, nextDay, nextLabel, nextMoment } from '../demo/lessonMap';
import type { Moment, MomentId } from '../demo/moments';
import { SELL_DAY, START_DAY } from '../demo/plans';
import { dateOf } from '../demo/rebuild';
import { classDay, END_DATE, FIRST_DATE, formatDay } from '../lib/classTime';
import { Timeline } from './Timeline';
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
  undecided = false,
  teacher = false,
  questions,
}: {
  shown: Pick<NonNullable<ClassClock['shown']>, 'day' | 'days' | 'moments'>;
  failed: boolean;
  retry: () => void;
  /** Moves the clock a step on from its latest day, which quick presses can put ahead of `shown`. */
  go: (step: Step) => void;
  /** A student who hasn't chosen hold or sell: their clock can't go past the drop's choice. */
  undecided?: boolean;
  /** On the teacher view, where the clock moves the whole class. */
  teacher?: boolean;
  /** Where a moment's discussion questions are on the page, and how to go to them. */
  questions?: QuestionsAt;
}) {
  const { day, days, moments } = shown;
  const still = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const waiting = undecided && day === SELL_DAY;
  const atStart = day === START_DAY;
  const atEnd = day === days[days.length - 1];
  const plays = playing && !atEnd && !still && !waiting;
  useEffect(() => {
    if (!plays) return;
    const t = setTimeout(() => go((from) => addWeek(days, from)), PLAY_MS);
    return () => clearTimeout(t);
  }, [plays, days, day, go]);

  // A button that has done its work leaves (Next at the end, day by day after the drop): the keyboard
  // goes to the one there is to press instead.
  const group = useRef<HTMLDivElement>(null);
  const pressed = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!pressed.current || pressed.current.isConnected) return;
    pressed.current = null;
    if (document.activeElement !== document.body) return;
    group.current!.querySelector<HTMLElement>(`.clock__btn--${atEnd ? 'back' : 'next'}`)?.focus();
  }, [day, atEnd]);

  const next = nextLabel(moments, day, undecided);
  const now = moments.find((m) => m.day === day);
  /** Moving the clock by hand pauses Play. */
  const move = (to: Step) => {
    setPlaying(false);
    go(to);
  };
  /** A button that moves the clock. One with nowhere to go stays in place, so the keyboard doesn't
   *  lose it. */
  const step = (label: ReactNode, to: Step | null, kind = '', tour?: string) => (
    <button
      data-tour={tour}
      type="button"
      className={`clock__btn${kind && ` clock__btn--${kind}`}`}
      aria-disabled={to === null}
      onClick={() => to !== null && move(to)}
    >
      {label}
    </button>
  );
  const onward = (label: string) => (
    <>
      <Whole text={label} /> <span aria-hidden="true">›</span>
    </>
  );
  const ahead = (to: Step) => (atEnd || waiting ? null : to);

  return (
    <section
      className="clock"
      aria-label="Class clock"
      data-tour={teacher ? 'teacher-clock' : 'clock-bar'}
    >
      <div className="clock__now" aria-live={plays ? 'off' : 'polite'}>
        <p className="clock__time">
          <ClockDay day={day} />
        </p>
        {/* What just happened, on a moment's day; on the others, whose clock it is. */}
        <p className="clock__label">
          {now ? (
            <JustHappened moment={now} questions={questions} />
          ) : teacher ? (
            DEMO_TEXT.teacherClock
          ) : (
            DEMO_TEXT.clockLabel
          )}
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
      <div
        className="clock__btns"
        role="group"
        aria-label="Move the class clock"
        ref={group}
        onClick={(e) => {
          pressed.current = (e.target as Element).closest('button');
        }}
      >
        {next &&
          step(
            onward(next),
            waiting ? null : (from) => nextMoment(moments, from)?.day ?? from,
            'next',
            teacher ? undefined : 'next-moment',
          )}
        {canWatchDaily(moments, day) &&
          step(
            onward(DEMO_TEXT.watchDaily),
            ahead((from) => nextDay(moments, days, from)),
            'daily',
          )}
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
          '+1 month',
          ahead((from) => addMonths(days, from, 1)),
        )}
        {step(
          '+1 year',
          ahead((from) => addYear(days, from)),
        )}
        {step('Back to Year 1', atStart ? null : () => START_DAY, 'back')}
      </div>
      <Timeline
        moments={moments}
        day={day}
        waiting={waiting}
        jump={(to) => move(() => to)}
        tour={teacher ? undefined : 'timeline'}
      />
    </section>
  );
}

interface QuestionsAt {
  id: (m: MomentId) => string;
  open: (e: MouseEvent<HTMLAnchorElement>) => void;
}
function JustHappened({ moment, questions }: { moment: Moment; questions?: QuestionsAt }) {
  if (!questions)
    return (
      <span className="clock__just">
        <Whole text={justHappened(moment)} />
      </span>
    );
  return (
    <a className="clock__just" href={`#${questions.id(moment.id)}`} onClick={questions.open}>
      <Whole text={justHappened(moment)} />
      <span className="sr-only">: {DEMO_TEXT.seeQuestions}</span>
    </a>
  );
}
