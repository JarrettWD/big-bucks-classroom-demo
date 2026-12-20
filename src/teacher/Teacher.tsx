// The teacher view: the whole made-up class on one clock, the lesson moments with questions to
// talk over, and the switches. The day and the switches live in the address, along with the plan
// of whoever came from a student screen, so the way back keeps their place.

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { classRows, spotlight, type ClassRow } from '../demo/classData';
import { openClass, type ClassView } from '../demo/demoData';
import { DEMO_TEXT } from '../demo/demoText';
import { clockStop, dayFromAddress, kidPath, placeFrom, START_DAY } from '../demo/plans';
import { dateOf } from '../demo/rebuild';
import { ClockBar } from '../kid/ClockBar';
import { MixBar } from '../kid/class/MixBar';
import '../kid/home/Home.css';
import { FIRST_DATE, formatDay } from '../lib/classTime';
import { formatCents } from '../lib/money';
import { QUESTIONS } from './questions';
import './Teacher.css';

export default function Teacher() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const asked = dayFromAddress(search) ?? START_DAY;
  const [shown, setShown] = useState<ClassView | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    openClass(asked).then(
      (v) => {
        if (!live) return;
        setShown(v);
        setFailed(false);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [asked, tries]);
  const retry = () => setTries((t) => t + 1);

  const change = (key: string, value: string | null) => {
    const q = new URLSearchParams(search);
    if (value === null) q.delete(key);
    else q.set(key, value);
    void navigate(`/teacher?${q}`, { replace: true });
  };
  const go = (day: number) => change('day', String(day));

  if (!shown)
    return failed ? (
      <main className="splash splash--msg">
        <p>{DEMO_TEXT.loadFailed}</p>
        <button type="button" onClick={retry}>
          {DEMO_TEXT.tryAgain}
        </button>
      </main>
    ) : (
      <main className="splash" aria-busy="true" aria-label={DEMO_TEXT.loading} />
    );

  const { day, moments, list, summary } = shown;
  const rows = classRows(list, summary, day);
  const board = new URLSearchParams(search).get('board') === 'on';
  // The student's own clock still can't pass the drop without a choice.
  const place = placeFrom(search);
  const back = place
    ? kidPath({ ...place, day: place.choice ? day : clockStop(START_DAY, day, null) })
    : board
      ? '/plans?board=on'
      : '/plans';

  return (
    <div className="kid teacher">
      <div className="kid__head">
        <ClockBar shown={shown} failed={failed} retry={retry} go={go} teacher />
        <header className="kid__top">
          <h1 className="kid__hi">{DEMO_TEXT.teacherView}</h1>
          <Link to={back} className="kid__switch">
            {DEMO_TEXT.teacherBack}
          </Link>
        </header>
      </div>
      <main className="teacher__main">
        <p className="teacher__sample">{DEMO_TEXT.teacherSample}</p>
        <section className="card" aria-labelledby="h-glance" data-tour="teacher-class">
          <h2 id="h-glance" className="card__title">
            {DEMO_TEXT.glance}
          </h2>
          <p className="teacher__spot">{spotlight(summary, rows, day)}</p>
          <ul className="roster">
            {rows.map((r) => (
              <RosterRow key={r.id} r={r} />
            ))}
          </ul>
        </section>
        <section className="card" aria-labelledby="h-moments" data-tour="teacher-moments">
          <h2 id="h-moments" className="card__title">
            {DEMO_TEXT.moments}
          </h2>
          <p className="muted">{DEMO_TEXT.momentsNote}</p>
          <ol className="lessons">
            {moments.map((m) => (
              <li
                key={m.id}
                className={m.day === day ? 'lesson lesson--now' : 'lesson'}
                aria-current={m.day === day ? 'step' : undefined}
              >
                <div className="lesson__top">
                  <h3 className="lesson__name">{m.label}</h3>
                  <button
                    type="button"
                    className="btn btn--soft btn--small"
                    aria-label={`Go to ${m.label}`}
                    onClick={() => go(m.day)}
                  >
                    {formatDay(dateOf(FIRST_DATE, m.day))}
                  </button>
                </div>
                <ul className="lesson__asks">
                  {QUESTIONS[m.id].map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
        <section className="card" aria-labelledby="h-switches">
          <h2 id="h-switches" className="card__title">
            {DEMO_TEXT.switches}
          </h2>
          <div className="switch">
            <button
              type="button"
              role="switch"
              aria-checked={board}
              className="switch__btn"
              onClick={() => change('board', board ? null : 'on')}
            >
              <span className="switch__track" aria-hidden="true" />
              <span>{DEMO_TEXT.boardSwitch}</span>
              <span className="switch__state" aria-hidden="true">
                {board ? 'On' : 'Off'}
              </span>
            </button>
            <p className="muted">{DEMO_TEXT.boardNote}</p>
          </div>
          <p className="muted">{DEMO_TEXT.moneyNote}</p>
        </section>
      </main>
    </div>
  );
}

function RosterRow({ r }: { r: ClassRow }) {
  return (
    <li className="roster__row">
      <p className="roster__name">
        {r.name} <span className="roster__nick">{r.nickname}</span>
      </p>
      <p className="roster__total">{formatCents(r.total)}</p>
      <div className="roster__mix">
        <MixBar mix={r.mix} />
      </div>
      <div className="roster__more">
        {r.badges.length > 0 && (
          <span
            role="img"
            className="roster__badges"
            aria-label={`Badges: ${r.badges.map((b) => b.name).join(', ')}`}
            title={r.badges.map((b) => b.name).join(', ')}
          >
            {r.badges.map((b) => b.emoji).join(' ')}
          </span>
        )}
        {r.sold.map((s) => (
          <span key={s} className="roster__sold">
            {s}
          </span>
        ))}
      </div>
    </li>
  );
}
