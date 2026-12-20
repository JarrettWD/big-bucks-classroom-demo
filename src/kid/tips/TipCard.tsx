// "Did you know?": one tip at a time, in the page above the screen, so it never covers anything.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { DEMO_TEXT } from '../../demo/demoText';
import type { Tip } from '../../demo/tips';
import './Tips.css';

/** "Tell me more", and where the facts come from. */
export function TipMore({ tip }: { tip: Tip }) {
  return (
    <>
      {tip.more && <p>{tip.more}</p>}
      <p className="tip__source">
        {DEMO_TEXT.source}:{' '}
        {tip.sources.map((s, i) => (
          <span key={s.name}>
            {i > 0 && '; '}
            {s.url ? (
              <a className="tip__link" href={s.url} target="_blank" rel="noopener noreferrer">
                {s.name}
                <span className="sr-only"> ({DEMO_TEXT.newTab})</span>
              </a>
            ) : (
              s.name
            )}
          </span>
        ))}
      </p>
    </>
  );
}

export function TipCard({ tip, all, close }: { tip: Tip; all: string; close: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="tip" aria-labelledby="h-tip" data-tour="tip">
      <div className="tip__top">
        <h2 id="h-tip" className="tip__title">
          <Icon name="tip" size={1.1} /> {DEMO_TEXT.tipTitle}
        </h2>
        <button
          type="button"
          className="tip__close"
          aria-label={DEMO_TEXT.tipClose}
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </div>
      <p role="status">{tip.tip}</p>
      {open && <TipMore tip={tip} />}
      <div className="tip__go">
        <button
          type="button"
          className="tip__btn"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? DEMO_TEXT.tipLess : DEMO_TEXT.tipMore}
        </button>
        <Link className="tip__btn" to={all}>
          {DEMO_TEXT.tipsSoFar}
        </Link>
      </div>
    </section>
  );
}
