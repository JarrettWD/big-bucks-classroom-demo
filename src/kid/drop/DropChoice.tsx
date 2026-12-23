// The Year 6 drop: hold, or sell everything. The clock waits here until one is chosen. Selling
// brings up Big Bucks' "Why did you sell?" (not saved).

import { useEffect, useRef, type RefObject } from 'react';
import { DEMO_TEXT } from '../../demo/demoText';
import { monthOf } from '../../demo/lessonMap';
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
  justChoseRef,
  buyBack,
  onward,
}: {
  day: number;
  choice: Choice | null;
  quiz?: string;
  choose: (choice: Choice) => void;
  /** The choice was made just now, on this screen. */
  justChoseRef: RefObject<boolean>;
  /** The day somebody who sold buys funds again. */
  buyBack: number | null;
  /** Moves the clock to the next moment. */
  onward: () => void;
}) {
  const said = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (choice === null || !justChoseRef.current) return;
    justChoseRef.current = false;
    // Back to the top: there a phone shows both this and the clock's Next.
    window.scrollTo({ top: 0 });
    said.current?.focus({ preventScroll: true });
  }, [choice, justChoseRef]);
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
        <div className="drop__said" data-tour="drop-said">
          <p ref={said} tabIndex={-1}>
            {choice === 'sell' ? DEMO_TEXT.sold(buyBack && monthOf(buyBack)) : DEMO_TEXT.held}
          </p>
          <button type="button" className="btn" onClick={onward}>
            {DEMO_TEXT.onward} <span aria-hidden="true">›</span>
          </button>
        </div>
      )}
      {choice === 'sell' && <Reflection />}
    </div>
  );
}
