// "Why did you sell?": shown after a fund sale (a later milestone adds selling). The demo
// saves nothing: Save shows the demo note instead. At most 300 letters.

import { useId, useState } from 'react';
import { DEMO_TEXT } from '../../demo/demoText';
import { TEXT } from './learnText';
import './Learn.css';

export function Reflection() {
  const id = useId();
  const [text, setText] = useState('');
  const [state, setState] = useState<'open' | 'saved' | 'skipped'>('open');
  if (state === 'skipped') return null;
  if (state === 'saved')
    return (
      <p className="reflect" role="status">
        {DEMO_TEXT.notSaved}
      </p>
    );
  return (
    <section className="reflect" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{TEXT.reflectTitle}</h2>
      <p className="muted">
        {TEXT.reflectNote} {TEXT.reflectSkipNote}
      </p>
      <textarea
        id={`${id}-t`}
        aria-labelledby={`${id}-h`}
        maxLength={300}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <p className="muted" aria-live="polite">
        {300 - text.length} characters left
      </p>
      <div className="reflect__buttons">
        <button type="button" className="btn" onClick={() => setState('saved')}>
          {TEXT.reflectSave}
        </button>
        <button type="button" className="btn btn--soft" onClick={() => setState('skipped')}>
          {TEXT.reflectSkip}
        </button>
      </div>
    </section>
  );
}
