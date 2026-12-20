// The class clock bar, under the DEMO banner on every student screen: the day on show, and the
// buttons that move it. It stands in for the teacher's control of time in the full version.

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Whole } from '../components/Whole';
import { addMonths, addWeek, addYear } from '../demo/clock';
import { DEMO_TEXT } from '../demo/demoText';
import { canWatchDaily, justHappened, nextDay, nextLabel, nextMoment } from '../demo/lessonMap';
import type { Moment, MomentId } from '../demo/moments';
import { SELL_DAY, START_DAY } from '../demo/plans';
import { STEPS, tourFrom } from '../demo/tour';
import { dateOf } from '../demo/rebuild';
import { classDay, END_DATE, FIRST_DATE, formatDay } from '../lib/classTime';
import { Timeline } from './Timeline';
import type { ClassClock } from './useClassClock';
import './ClockBar.css';

export type Step = (from: number) => number;

const PLAY_MS = 1000;

const STILL = '(prefers-reduced-motion: reduce)';
/** A phone, where the clock is one row until it's opened. The same width as in ClockBar.css. */
const PHONE = '(max-width: 599px)';
function useMedia(query: string): boolean {
  return useSyncExternalStore(
    useCallback(
      (changed) => {
        const m = window.matchMedia(query);
        m.addEventListener('change', changed);
        return () => m.removeEventListener('change', changed);
      },
      [query],
    ),
    () => window.matchMedia(query).matches,
  );
}

/** "Year 3 · Month 4" with a smaller "day 12", or "End of Year 10". */
function ClockDay({ day, short = false }: { day: number; short?: boolean }) {
  const date = dateOf(FIRST_DATE, day);
  if (date >= END_DATE) return <span className="clock__month">{formatDay(END_DATE)}</span>;
  const d = classDay(date);
  return (
    <>
      <span className="clock__month">
        Year {d.year} · Month {d.month}
      </span>{' '}
      {/* Closed up on a phone, the day is only said. */}
      <span className={short ? 'sr-only' : 'clock__day'}>day {d.day}</span>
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
  const still = useMedia(STILL);
  const phone = useMedia(PHONE);
  // Open on a phone until it's closed again, and while the walkthrough is showing the clock.
  const [opened, setOpened] = useState(false);
  const tour = tourFrom(useLocation().search);
  const open = !phone || opened || STEPS.find((s) => s.id === tour)?.anchor === 'clock-bar';
  const panel = useId();
  const [playing, setPlaying] = useState(false);
  const waiting = undecided && day === SELL_DAY;
  const atStart = day === START_DAY;
  const atEnd = day === days[days.length - 1];
  const plays = playing && !atEnd && !still && !waiting;
  // Stopped, not paused: choosing hold or sell doesn't start it again.
  if (playing && (waiting || atEnd)) setPlaying(false);
  useEffect(() => {
    if (!plays) return;
    const t = setTimeout(() => go((from) => addWeek(days, from)), PLAY_MS);
    return () => clearTimeout(t);
  }, [plays, days, day, go]);

  // A button that has done its work leaves (Next at the end, day by day after the drop): the keyboard
  // goes to the one there is to press instead.
  const bar = useRef<HTMLElement>(null);
  const pressed = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!pressed.current || pressed.current.isConnected) return;
    pressed.current = null;
    if (document.activeElement !== document.body) return;
    const to = (kind: string) => bar.current!.querySelector<HTMLElement>(`.clock__${kind}`);
    (to(atEnd ? 'btn--back' : 'btn--next') ?? to('toggle'))?.focus();
  }, [day, atEnd]);

  const next = nextLabel(moments, day, undecided);
  const now = moments.find((m) => m.day === day);
  /** Moving the clock by hand pauses Play. */
  const move = (to: Step) => {
    setPlaying(false);
    go(to);
  };
  /** A button that moves the clock. One with nowhere to go stays in place, so the keyboard doesn't
   *  lose it. One waiting for hold or sell still passes its press on: the clock itself stops at the
   *  choice, and knows of one made a moment ago before this bar does. */
  const step = (label: ReactNode, to: Step | null, kind = '', anchor?: string) => (
    <button
      data-tour={anchor}
      type="button"
      className={`clock__btn${kind && ` clock__btn--${kind}`}`}
      aria-disabled={to === null || (waiting && kind !== 'back')}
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
  const ahead = (to: Step) => (atEnd ? null : to);

  const nextButton =
    next &&
    step(
      phone ? (
        <>
          <span className="sr-only">{next}</span>
          <span aria-hidden="true">{DEMO_TEXT.next} ›</span>
        </>
      ) : (
        onward(next)
      ),
      (from) => nextMoment(moments, from)?.day ?? from,
      'next',
      teacher ? undefined : 'next-moment',
    );
  const whose = teacher ? DEMO_TEXT.teacherClock : DEMO_TEXT.clockLabel;

  return (
    <section
      className={phone ? 'clock clock--phone' : 'clock'}
      aria-label="Class clock"
      data-tour={teacher ? 'teacher-clock' : 'clock-bar'}
      ref={bar}
      onClick={(e) => {
        pressed.current = (e.target as Element).closest('.clock__btns button');
      }}
    >
      {phone && (
        <div className="clock__row">
          <button
            type="button"
            className="clock__toggle"
            aria-expanded={open}
            aria-controls={panel}
            onClick={() => setOpened(!open)}
          >
            <span className="clock__time">
              <ClockDay day={day} short={!open} />
            </span>
            <span className="sr-only">: {DEMO_TEXT.moreClock}</span>
            <Icon name={open ? 'less' : 'more'} size={1.1} />
          </button>
          {nextButton && (
            <div className="clock__btns" role="group" aria-label="Move the class clock">
              {nextButton}
            </div>
          )}
        </div>
      )}
      {/* For a screen reader, when the line that says it is put away. */}
      {!open && (
        <p className="sr-only" aria-live={plays ? 'off' : 'polite'}>
          {now ? justHappened(now) : formatDay(dateOf(FIRST_DATE, day))}
        </p>
      )}
      <div className="clock__now" aria-live={plays ? 'off' : 'polite'}>
        {!phone && (
          <p className="clock__time">
            <ClockDay day={day} />
          </p>
        )}
        {/* What just happened, on a moment's day; on the others, whose clock it is. An opened phone
            has room for both. */}
        {open && now && (
          <p className="clock__label">
            <JustHappened moment={now} questions={questions} />
          </p>
        )}
        {open && (phone || !now) && <p className="clock__label">{whose}</p>}
        {open && waiting && <p className="clock__wait">{DEMO_TEXT.dropWaiting}</p>}
        {failed && (
          <p className="clock__failed" role="alert">
            {DEMO_TEXT.dayFailed}{' '}
            <button type="button" className="clock__btn" onClick={retry}>
              {DEMO_TEXT.tryAgain}
            </button>
          </p>
        )}
      </div>
      <div className="clock__more" id={panel} hidden={!open}>
        {open && (
          <>
            <div
              className="clock__btns"
              role="group"
              aria-label={phone ? DEMO_TEXT.moreClock : 'Move the class clock'}
            >
              {!phone && nextButton}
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
            {phone && next && <p className="clock__coming">{next}</p>}
            <Timeline
              moments={moments}
              day={day}
              waiting={waiting}
              jump={(to) => move(() => to)}
              tour={teacher ? undefined : 'timeline'}
            />
          </>
        )}
      </div>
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
