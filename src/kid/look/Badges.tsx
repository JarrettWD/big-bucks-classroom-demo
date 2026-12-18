// The student's badges: the good decisions made, each with the day and the animal wearing
// what it unlocked, then the rest, shown softly. No count, no progress bar, nothing timed:
// badges are for decisions, never activity. In the demo, "Wear it" saves nothing.

import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Avatar } from '../../components/Avatar';
import { Explain } from '../../components/Glossary';
import { demoRead } from '../../demo/demoData';
import { DEMO_TEXT } from '../../demo/demoText';
import { useKid } from '../KidShell';
import { earnedOn, TEXT, type Badges as BadgeData } from './lookText';
import '../home/Home.css';
import './Look.css';

export default function Badges() {
  const { view, summary } = useKid();
  const look = summary.look;
  const [data, setData] = useState<BadgeData | null>(null);
  const [year, setYear] = useState<number | undefined>(undefined);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let live = true;
    void Promise.all([
      demoRead<BadgeData>('kid_badges', { p_account_id: view.accountId }),
      demoRead<string>('app_today'),
    ]).then(([b, today]) => {
      if (!live) return;
      setData(b.data);
      if (today.data) setYear(Number(today.data.slice(0, 4)));
    });
    return () => {
      live = false;
    };
  }, [view]);

  if (look && !look.badges_on) return <Navigate to={view.base} replace />;
  if (!data) return <div className="look" aria-busy="true" aria-label="Loading your badges" />;

  const kinds = new Map(data.kinds.map((k) => [k.key, k]));
  const have = new Set(data.earned.map((b) => b.badge));
  const todo = data.kinds.filter((k) => !have.has(k.key));
  const canWear = Boolean(look?.on && look.animal);

  return (
    <div className="look">
      <h1 className="look__title">{TEXT.badgesTitle} 🏅</h1>
      <p className="muted">{TEXT.badgesIntro}</p>

      <section className="card" aria-labelledby="h-earned">
        <h2 id="h-earned" className="card__title">
          {TEXT.earnedHead}
        </h2>
        {data.earned.length === 0 ? (
          <p className="muted">{TEXT.noneYet}</p>
        ) : (
          <ul className="badges">
            {data.earned.map((b) => {
              const k = kinds.get(b.badge);
              if (!k) return null;
              return (
                <li key={b.badge} className="badge">
                  {look?.on ? (
                    <Avatar
                      theme={look.theme}
                      animal={look.animal}
                      accessory={b.accessory}
                      size={72}
                      label=""
                    />
                  ) : (
                    <span className="badge__emoji" aria-hidden="true">
                      {k.emoji}
                    </span>
                  )}
                  <div className="badge__words">
                    <h3 className="badge__name">
                      {look?.on && <span aria-hidden="true">{k.emoji} </span>}
                      {k.name}
                      {b.badge === 'gic_ladder' && <Explain term="GIC ladder" />}
                    </h3>
                    <p className="badge__date">
                      {earnedOn(b.earned_on, year ?? Number(b.earned_on.slice(0, 4)))}
                    </p>
                    <p className="badge__line">{k.earned_line}</p>
                    {canWear &&
                      (look!.accessory === b.accessory ? (
                        <p className="badge__wearing">{TEXT.wearing}</p>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--soft btn--small"
                          onClick={() => setMsg(DEMO_TEXT.notSaved)}
                        >
                          {TEXT.wear}
                        </button>
                      ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="look__msg" role="status">
          {msg}
        </p>
      </section>

      {todo.length > 0 && (
        <section className="card look__todo" aria-labelledby="h-todo">
          <h2 id="h-todo" className="card__title">
            {TEXT.todoHead}
          </h2>
          <ul className="badges">
            {todo.map((k) => (
              <li key={k.key} className="badge badge--todo">
                <span className="badge__emoji" aria-hidden="true">
                  {k.emoji}
                </span>
                <div className="badge__words">
                  <h3 className="badge__name">
                    {k.name}
                    {k.key === 'gic_ladder' && <Explain term="GIC ladder" />}
                  </h3>
                  <p className="badge__line">{k.todo_line}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
