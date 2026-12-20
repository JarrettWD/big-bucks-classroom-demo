// The walkthrough on screen: everything but one part of the page is dimmed, with a speech bubble
// beside it. The page underneath can be scrolled but not pressed (App.tsx makes it inert), so the
// keyboard stays in the bubble; a step marked `live` is the exception. The words and the steps are in tour.ts.

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { rememberInflation } from '../kid/learn/inflationSwitch';
import { FeedbackLink } from './FeedbackLink';
import { DONE, ENDING, STEPS, TOUR_TEXT, tourAt, tourFrom } from './tour';
import './TourGuide.css';

const GAP = 12;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}
interface Layout {
  /** The part being shown, cut to the screen; null while its screen loads. */
  hole: Box | null;
  /** The bubble's top and left. */
  top: number;
  left: number;
}

/** Sticky bars at the top that would cover the part being shown. */
function coveredAbove(anchor: Element): number {
  return Math.max(
    0,
    ...[...document.querySelectorAll('.kid__head, .kid__top')]
      .filter((e) => !e.contains(anchor) && getComputedStyle(e).position === 'sticky')
      .map((e) => e.getBoundingClientRect().height),
  );
}

function measure(anchor: Element | null, bubble: HTMLElement): Layout {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const { width: w, height: h } = bubble.getBoundingClientRect();
  if (!anchor) return { hole: null, top: (vh - h) / 2, left: (vw - w) / 2 };
  const r = anchor.getBoundingClientRect();
  const top = Math.max(r.top - 6, 4);
  const bottom = Math.min(r.bottom + 6, vh - 4);
  const left = Math.max(r.left - 6, 4);
  const right = Math.min(r.right + 6, vw - 4);
  const hole = bottom - top > 8 ? { top, left, width: right - left, height: bottom - top } : null;
  const below = bottom + GAP + h <= vh - 4;
  const above = top - GAP - h >= 4;
  // Beside it, on a wide screen, when it's too tall for that.
  const side =
    !below &&
    !above &&
    (vw - right >= w + 2 * GAP ? right + GAP : left >= w + 2 * GAP ? left - GAP - w : null);
  if (typeof side === 'number')
    return { hole, top: Math.max(4, Math.min(top + 48, vh - h - 8)), left: side };
  // Below it if there's room, or above, or else over the end of it: its top stays in view.
  const y = below
    ? bottom + GAP
    : above
      ? top - GAP - h
      : top > vh - bottom && top > vh / 2
        ? 8
        : vh - h - 8;
  const middle = (left + right) / 2 - w / 2;
  return { hole, top: Math.max(y, 4), left: Math.min(Math.max(middle, 8), vw - w - 8) };
}

export function TourGuide() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const id = tourFrom(search);
  const i = STEPS.findIndex((s) => s.id === id);
  const step = STEPS[i];
  const done = id === DONE;
  const bubble = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const anchorName = step?.anchor;

  // Follows the part being shown as its screen loads, moves or is scrolled.
  useLayoutEffect(() => {
    if (!id) return;
    let frame = 0;
    let last = '';
    let at: number | null = null;
    let wide = window.innerWidth;
    const look = () => {
      const anchor = anchorName ? document.querySelector(`[data-tour="${anchorName}"]`) : null;
      if (bubble.current) {
        if (anchor) {
          // Where it is in the page. When that changes (or at first), bring it into view.
          // So does turning a phone sideways.
          if (window.innerWidth !== wide) {
            wide = window.innerWidth;
            at = null;
          }
          const y = Math.round(anchor.getBoundingClientRect().top + window.scrollY);
          if (y !== at) {
            at = y;
            window.scrollTo({ top: y - coveredAbove(anchor) - GAP, behavior: 'instant' });
            // A bar that sticks to the top is somewhere else once the page has moved.
            at = Math.round(anchor.getBoundingClientRect().top + window.scrollY);
          }
        }
        const next = measure(anchor, bubble.current);
        const key = JSON.stringify(next);
        if (key !== last) {
          last = key;
          setLayout(next);
        }
      }
      frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [id, anchorName]);

  // Once it's placed: until then it's hidden, and can't take the focus.
  const placed = layout !== null;
  useEffect(() => {
    if (id && placed) title.current?.focus({ preventScroll: true });
  }, [id, placed]);

  const go = (to: string) => void navigate(to);
  const close = () => {
    const q = new URLSearchParams(search);
    for (const key of ['tour', 'tips']) q.delete(key);
    go(q.size ? `${pathname}?${q}` : pathname);
  };
  // From anywhere: on the last step the focus can be on the page itself.
  useEffect(() => {
    if (!id) return;
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  });
  if (!id) return null;

  const onKeyDown = (e: KeyboardEvent) => {
    // Where the part shown can be pressed, Tab goes on to it.
    if (e.key !== 'Tab' || step?.live) return;
    // Round and round inside the bubble.
    const all = [...bubble.current!.querySelectorAll<HTMLElement>('button, a')];
    const now = document.activeElement;
    const first = all[0];
    const end = all.at(-1)!;
    if (e.shiftKey ? now === first || now === title.current : now === end) {
      e.preventDefault();
      (e.shiftKey ? end : first).focus();
    }
  };
  const { hole } = layout ?? { hole: null };

  return (
    <div className="tour" onKeyDown={onKeyDown}>
      {hole ? (
        <div className="tour__hole" style={{ ...hole }} />
      ) : (
        <div className="tour__dim" aria-hidden="true" />
      )}
      <div
        ref={bubble}
        className="tour__bubble"
        role="dialog"
        aria-modal={!step?.live}
        aria-labelledby="h-tour"
        aria-describedby={step ? 'p-tour' : undefined}
        style={layout ? { top: layout.top, left: layout.left } : { visibility: 'hidden' }}
      >
        {step && <p className="tour__count">{TOUR_TEXT.count(step.n)}</p>}
        <h2 id="h-tour" className="tour__title" tabIndex={-1} ref={title}>
          {step ? step.title : ENDING.title}
        </h2>
        {step && (
          <>
            <p id="p-tour">{step.words}</p>
            <p className="tour__tag">
              <span className="sr-only">{TOUR_TEXT.tag}: </span>
              {step.tag}
            </p>
          </>
        )}
        {done && (
          <div className="tour__tries">
            {ENDING.tries.map((t) => (
              <button
                key={t.words}
                type="button"
                className="btn btn--soft"
                onClick={() => {
                  if ('inflation' in t) rememberInflation(true);
                  go(t.to);
                }}
              >
                {t.words}
              </button>
            ))}
            <FeedbackLink className="btn">{ENDING.feedback}</FeedbackLink>
          </div>
        )}
        <div className="tour__go">
          <button type="button" className="tour__skip" onClick={close}>
            {done ? TOUR_TEXT.finish : TOUR_TEXT.skip}
          </button>
          {i !== 0 && (
            <button
              type="button"
              className="btn btn--soft btn--small"
              onClick={() => go(tourAt(STEPS.at(done ? -1 : i - 1)!.id))}
            >
              {TOUR_TEXT.back}
            </button>
          )}
          {step && (
            <button
              type="button"
              className="btn btn--small"
              onClick={() => go(tourAt(STEPS[i + 1]?.id ?? DONE))}
            >
              {TOUR_TEXT.next}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
