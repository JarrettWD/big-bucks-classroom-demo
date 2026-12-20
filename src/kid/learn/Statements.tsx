// Monthly statements: where the money started, what came in and went out, what it earned,
// and where it ended. Every figure comes from the data (kid_statement); a month shows once
// it's final. Basic mode shows the simple form. "Print or save as PDF" uses the browser's
// own print.

import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { demoRead } from '../../demo/demoData';
import { classDay, END_DATE } from '../../lib/classTime';
import { formatCents } from '../../lib/money';
import { useKid } from '../KidShell';
import { interestNote, readyOn, startLine, statementName, TEXT } from './learnText';
import '../home/Home.css';
import './Learn.css';

interface Month {
  month: string;
  ready: boolean;
  ready_on: string;
}
type Cents = number | string;
interface Statement {
  on: boolean;
  month: string;
  ready: boolean;
  ready_on?: string;
  balanced?: boolean;
  from?: string;
  to?: string;
  opened_this_month?: boolean;
  start_cents?: Cents;
  money_in_cents?: Cents;
  money_out_cents?: Cents;
  interest_cents?: Cents;
  dividends_cents?: Cents;
  fund_gains_cents?: Cents;
  fixes_cents?: Cents;
  end_cents?: Cents;
  funds?: {
    fund: string;
    name: string;
    start_cents: Cents;
    end_cents: Cents;
    paid_cents: Cents;
    got_cents: Cents;
  }[];
}

/** What's on screen, all of it for the same day of the class clock. */
interface Open {
  months: Month[];
  st: Statement | null;
}

export default function Statements() {
  const { view, summary } = useKid();
  // The month chosen here. Until one is, the newest ready statement, which moves with the clock.
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState<Open | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const list = await demoRead<{ months?: Month[] }>('kid_statement_months', view.who);
      // The final snapshot is the first day after Year 10, not the start of another month.
      const months = (list.data?.months ?? []).filter((m) => m.month < END_DATE);
      const month = (
        months.find((m) => m.month === chosen) ??
        months.filter((m) => m.ready).at(-1) ??
        months.at(-1)
      )?.month;
      const st = month
        ? (await demoRead<Statement>('kid_statement', { ...view.who, p_month: month })).data
        : null;
      if (live) setOpen({ months, st });
    })();
    return () => {
      live = false;
    };
  }, [view, chosen]);

  if (!summary.features.statements) return <Navigate to={view.to('')} replace />;
  if (!open) return <div className="stmt" aria-busy="true" aria-label="Loading your statements" />;
  const { months, st } = open;
  const basic = summary.viewMode === 'basic';
  const year = st ? classDay(st.month).year : 0;
  const inYear = (y: number) => months.filter((m) => classDay(m.month).year === y);
  const years = [...new Set(months.map((m) => classDay(m.month).year))];
  const pill = (key: string, label: string, on: boolean, month: string) => (
    <button
      key={key}
      type="button"
      className="btn btn--soft btn--small stmt__month"
      aria-pressed={on}
      onClick={() => setChosen(month)}
    >
      {label}
    </button>
  );

  return (
    <div className="stmt">
      <h1 className="stmt__title">{TEXT.statementsTitle}</h1>
      <p className="muted">{TEXT.statementsIntro}</p>
      {!st ? (
        <p className="muted">{TEXT.none}</p>
      ) : (
        <>
          <div className="stmt__pick">
            {years.length > 1 && (
              <div className="stmt__months" role="group" aria-label="Year">
                {years.map((y) => {
                  // A year opens on its newest ready statement.
                  const all = inYear(y);
                  const to = all.filter((m) => m.ready).at(-1) ?? all[0];
                  return pill(`y${y}`, `Year ${y}`, y === year, to.month);
                })}
              </div>
            )}
            <div className="stmt__months" role="group" aria-label="Month">
              {inYear(year).map((m) =>
                pill(m.month, `Month ${classDay(m.month).month}`, m.month === st.month, m.month),
              )}
            </div>
          </div>
          <section className="card" aria-labelledby="h-stmt">
            <h2 id="h-stmt" className="card__title">
              {statementName(st.month)}
            </h2>
            {!st.ready ? (
              <p className="muted">{readyOn(st.month, st.ready_on!)}</p>
            ) : st.balanced === false ? (
              <p className="muted">{TEXT.checking}</p>
            ) : (
              <>
                <StatementLines st={st} basic={basic} />
                <p className="muted">{interestNote(st.month)}</p>
                <p className="muted">{TEXT.rounding}</p>
              </>
            )}
          </section>
        </>
      )}
      {st?.ready && st.balanced !== false && (
        <button type="button" className="btn btn--soft stmt__print" onClick={() => window.print()}>
          {TEXT.print}
        </button>
      )}
    </div>
  );
}

function StatementLines({ st, basic }: { st: Statement; basic: boolean }) {
  const n = (c: Cents | undefined) => Number(c ?? 0);
  const earned =
    n(st.interest_cents) + n(st.dividends_cents) + n(st.fund_gains_cents) + n(st.fixes_cents);
  const signed = (c: number) => (c < 0 ? `−${formatCents(-c)}` : formatCents(c));
  const rows: [string, string, boolean?][] = [
    [startLine(st.from!, Boolean(st.opened_this_month)), formatCents(st.start_cents!)],
  ];
  rows.push([TEXT.moneyIn, `+${formatCents(st.money_in_cents!)}`]);
  rows.push([TEXT.moneyOut, `−${formatCents(st.money_out_cents!)}`]);
  if (basic) rows.push([TEXT.earned, earned >= 0 ? `+${formatCents(earned)}` : signed(earned)]);
  else {
    rows.push([TEXT.interest, `+${formatCents(st.interest_cents!)}`]);
    rows.push([TEXT.dividends, `+${formatCents(st.dividends_cents!)}`]);
    rows.push([
      TEXT.fundGains,
      n(st.fund_gains_cents) >= 0
        ? `+${formatCents(st.fund_gains_cents!)}`
        : signed(n(st.fund_gains_cents)),
    ]);
    if (n(st.fixes_cents) !== 0)
      rows.push([
        TEXT.fixes,
        n(st.fixes_cents) > 0 ? `+${formatCents(st.fixes_cents!)}` : signed(n(st.fixes_cents)),
      ]);
  }
  rows.push([TEXT.end, formatCents(st.end_cents!), true]);
  return (
    <dl className="stmt__lines">
      {rows.map(([label, value, total]) => (
        <div key={label} className={total ? 'stmt__line stmt__line--total' : 'stmt__line'}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
