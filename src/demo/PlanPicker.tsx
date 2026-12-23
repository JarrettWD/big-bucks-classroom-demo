// The plan picker, after the quiz (or straight from the welcome screen). Wording lives in
// demoText.ts, and the plans in plans.ts.

import { Link, useLocation } from 'react-router-dom';
import { OPTION } from '../lib/colours';
import { DEMO_TEXT } from './demoText';
import { kidPath, PLANS, settingsFrom, START_DAY, withSettings, type Plan } from './plans';
import { suggest } from './quiz';
import './demo.css';

/** The plan's parts: what goes where, and the colour each has on every screen. */
const parts = (p: Plan) =>
  [
    { name: 'savings', dollars: p.savings, colour: OPTION.savings },
    { name: 'GICs', dollars: p.gics, colour: OPTION.gic },
    { name: 'funds', dollars: p.funds, colour: OPTION.big },
  ].filter((x) => x.dollars > 0);

export default function PlanPicker() {
  const { search, state } = useLocation();
  const again = (state as { again?: boolean } | null)?.again === true;
  const settings = settingsFrom(search);
  const { quiz } = settings;
  const suggested = quiz ? suggest(quiz) : null;
  return (
    <main className="welcome">
      <section className="welcome__card" aria-labelledby="h-pick" data-tour="plan-picker">
        <h1 id="h-pick" className="welcome__sub">
          {DEMO_TEXT.pickHeading}
        </h1>
        {again && <p className="welcome__again">{DEMO_TEXT.pickAgain}</p>}
        <p className="welcome__note">{DEMO_TEXT.pickNote}</p>
        <ul className="welcome__plans">
          {PLANS.map((p) => (
            <li key={p.id}>
              <Link
                className={p.id === suggested ? 'plan plan--suggested' : 'plan'}
                to={kidPath({ plan: p, day: START_DAY, choice: null, ...settings })}
              >
                <span className="plan__name">{p.name}</span>{' '}
                <span className="plan__risk">({p.risk})</span>{' '}
                {p.id === suggested && (
                  <span className="plan__suggested">{DEMO_TEXT.suggested}</span>
                )}{' '}
                <span className="plan__bar" aria-hidden="true">
                  {parts(p).map((x) => (
                    <span key={x.name} style={{ flexGrow: x.dollars, background: x.colour }} />
                  ))}
                </span>
                <span className="plan__split">
                  {parts(p).map((x, i) => (
                    <span key={x.name}>
                      {i > 0 && ' · '}
                      <span className="plan__part">
                        ${x.dollars} {x.name}
                      </span>
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="welcome__note">{DEMO_TEXT.pickLater}</p>
        <div className="welcome__go">
          <Link className="go go--soft" to={withSettings('/quiz', settings)}>
            {quiz ? DEMO_TEXT.changeAnswers : DEMO_TEXT.takeQuiz}
          </Link>
        </div>
      </section>
    </main>
  );
}
