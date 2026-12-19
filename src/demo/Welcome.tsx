// The welcome screen, shown first: what this demo is, then the plan picker. Wording lives in
// demoText.ts, and the plans in plans.ts.

import { Link } from 'react-router-dom';
import { OPTION } from '../lib/colours';
import { DEMO_TEXT } from './demoText';
import { kidPath, PLANS, START_DAY, type Plan } from './plans';
import './demo.css';

/** The plan's parts: what goes where, and the colour each has on every screen. */
const parts = (p: Plan) =>
  [
    { name: 'savings', dollars: p.savings, colour: OPTION.savings },
    { name: 'GICs', dollars: p.gics, colour: OPTION.gic },
    { name: 'funds', dollars: p.funds, colour: OPTION.big },
  ].filter((x) => x.dollars > 0);

export default function Welcome() {
  return (
    <main className="welcome">
      <section className="welcome__card" aria-labelledby="h-welcome">
        <h1 id="h-welcome" className="welcome__title">
          {DEMO_TEXT.welcomeTitle}
        </h1>
        <p className="welcome__body">{DEMO_TEXT.welcomeBody}</p>
      </section>

      <section className="welcome__card" aria-labelledby="h-pick">
        <h2 id="h-pick" className="welcome__sub">
          {DEMO_TEXT.pickHeading}
        </h2>
        <p className="welcome__note">{DEMO_TEXT.pickNote}</p>
        <ul className="welcome__plans">
          {PLANS.map((p) => (
            <li key={p.id}>
              <Link className="plan" to={kidPath({ plan: p, day: START_DAY, choice: 'hold' })}>
                <span className="plan__name">{p.name}</span>{' '}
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
      </section>
    </main>
  );
}
