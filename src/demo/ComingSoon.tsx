// "What should Big Bucks Classroom teach next?": three topics, each with a way to ask for it.

import { Link, useLocation } from 'react-router-dom';
import { DEMO_TEXT } from './demoText';
import { FeedbackLink } from './FeedbackLink';
import { SOON } from './soonTopics';
import './demo.css';

export default function ComingSoon() {
  const { state } = useLocation() as { state: { from?: string } | null };
  const from = state?.from && !state.from.startsWith('/next') ? state.from : '/';
  return (
    <main className="welcome">
      <section
        className="welcome__card welcome__card--wide"
        aria-labelledby="h-soon"
        data-tour="coming-soon"
      >
        <h1 id="h-soon" className="welcome__title">
          {DEMO_TEXT.soonTitle}
        </h1>
        <p className="welcome__body">{DEMO_TEXT.soonIntro}</p>
        <ul className="soon">
          {SOON.map((t) => (
            <li key={t.name} className="soon__card">
              <h2 className="soon__name">{t.name}</h2>
              <p className="soon__tags">
                {t.grade && <span className="plan__risk">{t.grade}</span>}
                {t.started && <span className="plan__suggested">{DEMO_TEXT.soonStarted}</span>}
              </p>
              <p>{t.about}</p>
              {t.sample && (
                <p className="soon__sample">
                  <strong>{DEMO_TEXT.soonSample}</strong> {t.sample}
                </p>
              )}
              <FeedbackLink className="go go--soft soon__go" about={t.name}>
                {DEMO_TEXT.soonFirst}
              </FeedbackLink>
            </li>
          ))}
        </ul>
        <div className="welcome__go">
          <FeedbackLink className="go" />
          <Link className="go go--soft" to={from}>
            {DEMO_TEXT.soonBack}
          </Link>
        </div>
      </section>
    </main>
  );
}
