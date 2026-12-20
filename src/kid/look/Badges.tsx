// The student's badges: the good decisions made, each with its day, then the rest, shown softly. No
// count, no progress bar, nothing timed: badges are for decisions, never activity. Below them, the
// choice of picture: initials, or an animal, which can wear what a badge unlocks (nothing is saved).

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../../components/Avatar';
import { Explain } from '../../components/Glossary';
import { BadgeIcon } from '../../components/Icon';
import { demoRead } from '../../demo/demoData';
import { kidPath } from '../../demo/plans';
import { badgeWords } from '../dataWords';
import { useKidView } from '../kidView';
import { earnedOn, TEXT, type Badges as BadgeData } from './lookText';
import '../home/Home.css';
import './Look.css';

export default function Badges() {
  const view = useKidView();
  const navigate = useNavigate();
  const { plan, day, choice, settings } = view;
  const [data, setData] = useState<BadgeData | null>(null);
  const [worn, setWorn] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void demoRead<BadgeData>('kid_badges', view.who).then((b) => {
      if (live) setData(b.data);
    });
    return () => {
      live = false;
    };
  }, [view]);

  if (!data) return <div className="look" aria-busy="true" aria-label="Loading your badges" />;

  const have = new Set(data.earned.map((b) => b.badge));
  const todo = data.kinds.filter((k) => !have.has(k.key));
  const animal = settings.animal ? plan.animal : null;

  return (
    <div className="look">
      <h1 className="look__title">{TEXT.badgesTitle}</h1>
      <p className="muted">{TEXT.badgesIntro}</p>

      <section className="card" aria-labelledby="h-earned">
        <h2 id="h-earned" className="card__title">
          {TEXT.earnedHead}
        </h2>
        {data.earned.length === 0 ? (
          <p className="muted">{TEXT.noneYet}</p>
        ) : (
          <ul className="badges">
            {data.earned.map((b) => (
              <li key={b.badge} className="badge">
                <span className="badge__icon">
                  <BadgeIcon badge={b.badge} />
                </span>
                <div className="badge__words">
                  <h3 className="badge__name">
                    {badgeWords(b.badge).name}
                    {b.badge === 'gic_ladder' && <Explain term="GIC ladder" />}
                  </h3>
                  <p className="badge__date">{earnedOn(b.earned_on)}</p>
                  <p className="badge__line">{badgeWords(b.badge).earned}</p>
                  {animal &&
                    (worn === b.accessory ? (
                      <p className="badge__wearing">{TEXT.wearing}</p>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--soft btn--small badge__wear"
                        onClick={() => setWorn(b.accessory)}
                      >
                        {TEXT.wear}
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {todo.length > 0 && (
        <section className="card" aria-labelledby="h-todo">
          <h2 id="h-todo" className="card__title">
            {TEXT.todoHead}
          </h2>
          <ul className="badges">
            {todo.map((k) => (
              <li key={k.key} className="badge badge--todo">
                <span className="badge__icon">
                  <BadgeIcon badge={k.key} />
                </span>
                <div className="badge__words">
                  <h3 className="badge__name">
                    {badgeWords(k.key).name}
                    {k.key === 'gic_ladder' && <Explain term="GIC ladder" />}
                  </h3>
                  <p className="badge__line">{badgeWords(k.key).todo}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-labelledby="h-picture">
        <h2 id="h-picture" className="card__title">
          {TEXT.pictureHead}
        </h2>
        <p className="muted">{TEXT.pictureNote}</p>
        <div className="picture">
          <Avatar name={plan.nickname} animal={animal} accessory={worn} size={72} />
          <div className="picture__pick" role="group" aria-labelledby="h-picture">
            {[false, true].map((on) => (
              <button
                key={String(on)}
                type="button"
                className="btn btn--soft btn--small picture__btn"
                aria-pressed={on === Boolean(settings.animal)}
                onClick={() =>
                  void navigate(
                    kidPath({ plan, day, choice, ...settings, animal: on || undefined }, '/badges'),
                    { replace: true },
                  )
                }
              >
                {on ? TEXT.animal : TEXT.initials}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
