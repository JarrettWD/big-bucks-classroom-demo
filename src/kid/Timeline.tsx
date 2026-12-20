// The lesson map under the class clock: a dot for each moment, and a marker for where the class is.

import { useEffect, useRef, useState } from 'react';
import { Whole } from '../components/Whole';
import { DEMO_TEXT } from '../demo/demoText';
import { classAt, dots, whenAndWhat } from '../demo/lessonMap';
import type { Moment, MomentId } from '../demo/moments';
import './Timeline.css';

export function Timeline({
  moments,
  day,
  waiting,
  jump,
  tour,
}: {
  moments: Moment[];
  day: number;
  /** The drop's choice comes first: nothing after it can be reached. */
  waiting: boolean;
  jump: (day: number) => void;
  tour?: string;
}) {
  // On a touch screen there's no hovering: the first tap shows a dot's name, with a Go button.
  const [asked, setAsked] = useState<MomentId | null>(null);
  const touched = useRef(false);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!asked) return;
    const away = (e: Event) => {
      if (!strip.current?.contains(e.target as Node)) setAsked(null);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAsked(null);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [asked]);
  const go = (to: number) => {
    setAsked(null);
    jump(to);
  };
  const here = `${classAt(moments, day)}%`;
  return (
    <div
      className="strip"
      role="group"
      aria-label={DEMO_TEXT.timeline}
      data-tour={tour}
      ref={strip}
    >
      <div className="strip__line" aria-hidden="true">
        <div className="strip__done" style={{ width: here }} />
      </div>
      <ol className="strip__dots">
        {dots(moments).map(({ moment, year }) => {
          const off = waiting && moment.day > day;
          const showing = asked === moment.id;
          return (
            <li key={moment.id} className={showing ? 'strip__asked' : undefined}>
              <button
                type="button"
                className={`strip__dot${moment.day < day ? ' strip__dot--past' : ''}`}
                aria-label={whenAndWhat(moment)}
                aria-current={moment.day === day ? 'step' : undefined}
                aria-disabled={off}
                onPointerDown={(e) => {
                  touched.current = e.pointerType === 'touch';
                }}
                onPointerCancel={() => {
                  touched.current = false;
                }}
                onClick={() => {
                  const first = touched.current && !showing;
                  touched.current = false;
                  if (first) setAsked(moment.id);
                  else if (!off) go(moment.day);
                }}
              >
                {/* (Drawn, so a screen reader has only the full name.) */}
                <span className="strip__year" aria-hidden="true" data-year={year} />
                <span className="strip__label" aria-hidden="true">
                  <Whole text={moment.label} />
                </span>
              </button>
              <div className="strip__name">
                <span aria-hidden="true">
                  <Whole text={whenAndWhat(moment)} />
                </span>
                {showing && !off && (
                  <button
                    type="button"
                    className="strip__go"
                    aria-label={`${DEMO_TEXT.go}: ${whenAndWhat(moment)}`}
                    onClick={(e) => {
                      // This button goes: the keyboard stays on the dot.
                      const dot = e.currentTarget
                        .closest('li')!
                        .querySelector<HTMLElement>('button');
                      dot!.focus({ preventScroll: true });
                      go(moment.day);
                    }}
                  >
                    {DEMO_TEXT.go}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {/* On day 1 it's at the very start: half its width in, so a phone's edge doesn't cut it. */}
      <div className="strip__here" aria-hidden="true" style={{ left: `max(10px, ${here})` }} />
    </div>
  );
}
