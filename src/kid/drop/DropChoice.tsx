// The Year 6 drop: hold, or sell everything. The clock waits here until one is chosen. Selling
// brings up Big Bucks' "Why did you sell?" (not saved).

import { useEffect, useRef } from 'react';
import { DEMO_TEXT } from '../../demo/demoText';
import { SELL_DAY, type Choice } from '../../demo/plans';
import { recall } from '../../demo/quiz';
import { Reflection } from '../learn/Reflection';
import './Drop.css';

/** How many days the choice's own note stays up. */
const NOTE_DAYS = 21;

export function DropChoice({
  day,
  choice,
  quiz,
  choose,
}: {
  day: number;
  choice: Choice | null;
  quiz?: string;
  choose: (choice: Choice) => void;
}) {
  const asking = choice === null && day === SELL_DAY;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (asking) heading.current?.focus();
  }, [asking]);

  if (asking)
    return (
      <section className="drop" aria-labelledby="h-drop" data-tour="drop-choice">
        <h2 id="h-drop" className="drop__title" tabIndex={-1} ref={heading}>
          {DEMO_TEXT.dropTitle}
        </h2>
        <p className="drop__body">{DEMO_TEXT.dropBody}</p>
        <p>{recall(quiz)}</p>
        <div className="drop__buttons">
          <button type="button" className="btn" onClick={() => choose('hold')}>
            {DEMO_TEXT.hold}
          </button>
          <button type="button" className="btn btn--soft" onClick={() => choose('sell')}>
            {DEMO_TEXT.sell}
          </button>
        </div>
      </section>
    );
  if (choice === null || day < SELL_DAY || day > SELL_DAY + NOTE_DAYS) return null;
  return (
    <div className="drop__after">
      {day === SELL_DAY && (
        <p className="drop__said" role="status">
          {choice === 'sell' ? DEMO_TEXT.sold : DEMO_TEXT.held}
        </p>
      )}
      {choice === 'sell' && <Reflection />}
    </div>
  );
}
