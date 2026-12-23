// The unit plan: every moment in order on one page, made to be printed.

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { demoRead } from '../demo/demoData';
import { DEMO_TEXT } from '../demo/demoText';
import { whenAndWhat } from '../demo/lessonMap';
import type { Moment } from '../demo/moments';
import { PLANS } from '../demo/plans';
import { QUESTIONS } from './questions';
import { UNIT } from './unitPlanText';
import './UnitPlan.css';

export default function UnitPlan() {
  const { search } = useLocation();
  const [moments, setMoments] = useState<Moment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    // The teacher view's moments: the Balanced plan's, which has them all.
    void demoRead<Moment[]>('teaching_moments', { p_account_id: PLANS[1].hold }).then(
      ({ data }) => {
        if (!live) return;
        setMoments(data ?? null);
        setFailed(!data);
      },
    );
    return () => {
      live = false;
    };
  }, [tries]);

  if (!moments)
    return failed ? (
      <main className="splash splash--msg">
        <p>{DEMO_TEXT.loadFailed}</p>
        <button type="button" onClick={() => setTries((t) => t + 1)}>
          {DEMO_TEXT.tryAgain}
        </button>
      </main>
    ) : (
      <main className="splash" aria-busy="true" aria-label={DEMO_TEXT.loading} />
    );

  return (
    <main className="unit">
      <div className="unit__bar">
        <Link to={`/teacher${search}`} className="btn btn--soft">
          {DEMO_TEXT.unitBack}
        </Link>
        <button type="button" className="btn" onClick={() => window.print()}>
          {DEMO_TEXT.unitPrint}
        </button>
      </div>
      <header className="unit__head">
        <p className="unit__app">{DEMO_TEXT.name}</p>
        <h1>{DEMO_TEXT.unitPlan}</h1>
        <p>{DEMO_TEXT.unitIntro}</p>
        <p className="unit__small">{DEMO_TEXT.unitSample}</p>
        <p className="unit__small">{DEMO_TEXT.unitDraft}</p>
      </header>
      <section className="unit__how" aria-labelledby="h-how">
        <h2 id="h-how">{DEMO_TEXT.unitHowTitle}</h2>
        <p>{DEMO_TEXT.unitHow}</p>
      </section>
      <ol className="unit__list" data-tour="unit-plan">
        {moments.map((m) => (
          <li key={m.id} className="unit__one">
            <h2>{whenAndWhat(m)}</h2>
            <p>
              <strong>{DEMO_TEXT.unitHappens}:</strong> {UNIT[m.id].happens}
            </p>
            <p>
              <strong>{DEMO_TEXT.unitDiscuss}:</strong>
            </p>
            <ul>
              {QUESTIONS[m.id].map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            <p>
              <strong>{DEMO_TEXT.unitTag}:</strong> {UNIT[m.id].tag}
            </p>
          </li>
        ))}
      </ol>
    </main>
  );
}
