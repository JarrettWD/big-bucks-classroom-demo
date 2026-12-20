// The lesson map under the class clock: a dot for each moment, and a marker for where the class is.

import { Whole } from '../components/Whole';
import { DEMO_TEXT } from '../demo/demoText';
import { classAt, dots, whenAndWhat } from '../demo/lessonMap';
import type { Moment } from '../demo/moments';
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
  const here = `${classAt(moments, day)}%`;
  return (
    <div className="strip" role="group" aria-label={DEMO_TEXT.timeline} data-tour={tour}>
      <div className="strip__line" aria-hidden="true">
        <div className="strip__done" style={{ width: here }} />
      </div>
      <ol className="strip__dots">
        {dots(moments).map(({ moment, year }) => {
          const off = waiting && moment.day > day;
          return (
            <li key={moment.id}>
              <button
                type="button"
                className={`strip__dot${moment.day < day ? ' strip__dot--past' : ''}`}
                aria-label={whenAndWhat(moment)}
                aria-current={moment.day === day ? 'step' : undefined}
                aria-disabled={off}
                onClick={() => !off && jump(moment.day)}
              >
                <span className="strip__year" aria-hidden="true">
                  {year}
                </span>
              </button>
              <span className="strip__name" aria-hidden="true">
                <Whole text={whenAndWhat(moment)} />
              </span>
            </li>
          );
        })}
      </ol>
      {/* On day 1 it's at the very start: half its width in, so a phone's edge doesn't cut it. */}
      <div className="strip__here" aria-hidden="true" style={{ left: `max(10px, ${here})` }} />
    </div>
  );
}
