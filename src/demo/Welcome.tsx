// The welcome screen, shown first: what this demo is, then the tour or a look around.
// Wording lives in demoText.ts.

import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { DEMO_TEXT } from './demoText';
import { tourAt } from './tour';
import './demo.css';

export default function Welcome() {
  return (
    <main className="welcome">
      <section className="welcome__card" aria-labelledby="h-welcome" data-tour="welcome">
        <h1 id="h-welcome" className="welcome__title">
          {DEMO_TEXT.welcomeTo} <Logo className="welcome__logo" />
        </h1>
        <p className="welcome__body">{DEMO_TEXT.welcomeBody}</p>
        <div className="welcome__go">
          <Link className="go" to={tourAt('1')}>
            {DEMO_TEXT.takeTour}
          </Link>
          <Link className="go go--soft" to="/quiz">
            {DEMO_TEXT.explore}
          </Link>
        </div>
        <Link className="welcome__link" to="/teacher">
          {DEMO_TEXT.teacherView}
        </Link>
      </section>
    </main>
  );
}
