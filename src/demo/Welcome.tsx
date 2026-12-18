// The welcome screen, shown first: what this demo is, then a student picker for the
// made-up class. Wording lives in demoText.ts.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { demoRead, type DemoStudent } from './demoData';
import { DEMO_TEXT } from './demoText';
import './demo.css';

interface DemoClass {
  className: string;
  students: DemoStudent[];
}

export default function Welcome() {
  const [cls, setCls] = useState<DemoClass | null>(null);
  const [failed, setFailed] = useState(false);

  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    void demoRead<DemoClass>('demo_class').then(({ data, error }) => {
      if (!live) return;
      if (error || !data) setFailed(true);
      else setCls(data);
    });
    return () => {
      live = false;
    };
  }, [tries]);
  const load = () => {
    setFailed(false);
    setTries((t) => t + 1);
  };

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
        {failed ? (
          <>
            <p>{DEMO_TEXT.loadFailed}</p>
            <button type="button" className="welcome__retry" onClick={load}>
              {DEMO_TEXT.tryAgain}
            </button>
          </>
        ) : !cls ? (
          <p aria-busy="true">{DEMO_TEXT.loading}</p>
        ) : (
          <>
            <p className="welcome__note">{DEMO_TEXT.pickNote(cls.className)}</p>
            <ul className="welcome__students">
              {cls.students.map((s) => (
                <li key={s.id}>
                  <Link className="welcome__student" to={`/kid/${s.id}`}>
                    {s.look.on && s.look.animal ? (
                      <Avatar
                        theme={s.look.theme}
                        animal={s.look.animal}
                        accessory={s.look.accessory}
                        size={56}
                        label=""
                      />
                    ) : (
                      <span className="welcome__initial" aria-hidden="true">
                        {s.name.charAt(0)}
                      </span>
                    )}
                    <span className="welcome__name">{s.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
