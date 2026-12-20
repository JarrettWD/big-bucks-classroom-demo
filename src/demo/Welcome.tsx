// The welcome screen, shown first: what this demo is, then the quiz, the plans or the teacher view.
// Wording lives in demoText.ts.

import { Link } from 'react-router-dom';
import { DEMO_TEXT } from './demoText';
import './demo.css';

export default function Welcome() {
  return (
    <main className="welcome">
      <section className="welcome__card" aria-labelledby="h-welcome">
        <h1 id="h-welcome" className="welcome__title">
          {DEMO_TEXT.welcomeTitle}
        </h1>
        <p className="welcome__body">{DEMO_TEXT.welcomeBody}</p>
        <div className="welcome__go">
          <Link className="go" to="/quiz">
            {DEMO_TEXT.start}
          </Link>
          <Link className="go go--soft" to="/plans">
            {DEMO_TEXT.skipQuiz}
          </Link>
          <Link className="go go--soft" to="/teacher">
            {DEMO_TEXT.teacherView}
          </Link>
        </div>
      </section>
    </main>
  );
}
