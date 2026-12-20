// Home: what the student has, what needs them, and what happened lately.
//
//   hero        total worth
//   banner      a matured GIC to choose for, and the newest unread notice ("Got it")
//   me          the avatar and badges (when switched on)
//   savings     with what's on hold and free to use, and today's rate
//   GICs        each one, with its locked rate and when it's ready
//   funds       the mix and all three funds' last market day, with sparklines
//   activity    the last 5 lines, and "See all"
//
// One column on phones, two from 840 px. In the demo, choices save nothing.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Explain } from '../../components/Glossary';
import { Icon, type IconName } from '../../components/Icon';
import { DEMO_TEXT } from '../../demo/demoText';
import { fundLabel } from '../fundNames';
import {
  dayPhrase,
  dayWords,
  formatDay,
  isAfterClass,
  onDay,
  rewordDates,
} from '../../lib/classTime';
import { daysBetween, formatPct, formatRate, termLabel } from '../../lib/format';
import { formatCents } from '../../lib/money';
import { useKid } from '../KidShell';
import { useKidView } from '../kidView';
import { interestLines, useRateHelp } from '../rateHelp';
import { ClassCards } from '../class/ClassCards';
import { MeCard } from '../look/MeCard';
import {
  FundsInflation,
  GicInflation,
  InflationProvider,
  SavingsInflation,
  TotalInflation,
} from '../learn/Inflation';
import { TEXT as LEARN } from '../learn/learnText';
import { ModeSwitch } from '../learn/ModeSwitch';
import { noticeWords } from '../dataWords';
import { gicGoesToSavings } from '../deadlineText';
import { ActivityList } from './ActivityList';
import { Sparkline } from './Sparkline';
import { isWaiting, useHome, type Cents, type Fund, type Gic, type HomeData } from './useHome';
import './Home.css';

export default function Home() {
  const { view, summary } = useKid();
  const { data, error, reload } = useHome(view);

  if (error && !data)
    return (
      <div className="home">
        <section className="card">
          <p>{DEMO_TEXT.loadFailed}</p>
          <button type="button" className="btn" onClick={reload}>
            {DEMO_TEXT.tryAgain}
          </button>
        </section>
      </div>
    );
  if (!data) return <div className="home" aria-busy="true" aria-label="Loading your money" />;

  // The simpler view (big numbers, fewer cards), when chosen.
  if (summary.viewMode === 'basic') return <BasicHome data={data} />;

  return (
    <InflationProvider>
      {(toggle) => (
        <div className="home" data-tour="home">
          <section className="hero" aria-labelledby="h-total">
            <h1 id="h-total" className="hero__label">
              Total worth <Explain term="Total worth" light />
            </h1>
            <Money
              cents={data.balances.total_worth_cents}
              updating={data.updating}
              className="hero__amount"
            />
            {toggle}
            <TotalInflation />
          </section>
          <div className="home__top">
            <Banner data={data} />
          </div>
          <MeCard />
          <ClassCards />
          <SavingsCard data={data} />
          <GicCard data={data} />
          <FundsCard data={data} />
          <section className="card home__activity" aria-labelledby="h-activity">
            <div className="card__head">
              <h2 id="h-activity" className="card__title">
                Recent activity
              </h2>
            </div>
            <ActivityList rows={data.activity} />
            {data.activity.length > 0 && (
              <Link className="btn btn--soft" to={view.to('/history')}>
                See all
              </Link>
            )}
          </section>
          <LearnFooter />
        </div>
      )}
    </InflationProvider>
  );
}

/** The statements link and the view switch, at the bottom of Home (both modes). */
function LearnFooter() {
  const { view, summary } = useKid();
  if (!summary.features.statements && !summary.features.viewmodes) return null;
  return (
    <div className="home__learn">
      {summary.features.statements && (
        <Link className="btn btn--soft" to={view.to('/statements')}>
          {LEARN.statementsLink}
        </Link>
      )}
      {!view.settings.noTips && (
        <Link className="btn btn--soft" to={view.to('/tips')}>
          {DEMO_TEXT.tipsSoFar}
        </Link>
      )}
      <ModeSwitch />
    </div>
  );
}

/** The simpler view. Big numbers, the three options as three big lines, fewer cards. */
function BasicHome({ data }: { data: HomeData }) {
  const view = useKidView();
  const b = data.balances;
  const lines: [IconName, string, Cents][] = [
    ['savings', 'Savings', b.savings_cents],
    ['gic', 'GICs', b.gic_cents],
    ['funds', 'Stock funds', b.stock_value_cents],
  ];
  return (
    <div className="home home--single home--basic">
      <section className="hero hero--basic" aria-labelledby="h-total">
        <h1 id="h-total" className="hero__label">
          Total worth <Explain term="Total worth" light />
        </h1>
        <Money cents={b.total_worth_cents} updating={data.updating} className="hero__amount" />
      </section>
      <div className="home__top">
        <Banner data={data} />
      </div>
      <MeCard />
      <ClassCards />
      <section className="card" aria-labelledby="h-basic-money">
        <h2 id="h-basic-money" className="card__title">
          Your money
        </h2>
        <ul className="basic__lines">
          {lines.map(([icon, name, cents]) => (
            <li key={name} className="basic__line">
              <span className="basic__name">
                <Icon name={icon} size={1.1} /> {name}
              </span>
              <span className="basic__amount">
                {data.updating ? 'Updating…' : formatCents(cents)}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card" aria-labelledby="h-activity">
        <h2 id="h-activity" className="card__title">
          Recent activity
        </h2>
        <ActivityList rows={data.activity.slice(0, 3)} />
        {data.activity.length > 0 && (
          <Link className="btn btn--soft" to={view.to('/history')}>
            See all
          </Link>
        )}
      </section>
      <LearnFooter />
    </div>
  );
}

/** An amount, or "Updating…" while the figures are being checked. */
function Money({
  cents,
  updating,
  className,
}: {
  cents: Cents;
  updating: boolean;
  className?: string;
}) {
  if (updating)
    return (
      <p className={`${className ?? ''} money--updating`} role="status">
        Updating…
        <span className="money__why">Your figures are being checked and will be back soon.</span>
      </p>
    );
  return <p className={className}>{formatCents(cents)}</p>;
}

function OptionIcon({ colour, icon }: { colour: string; icon: IconName }) {
  return (
    <span
      className={icon === 'savings' ? 'opt-icon opt-icon--light' : 'opt-icon'}
      style={{ background: colour }}
      aria-hidden="true"
    >
      <Icon name={icon} />
    </span>
  );
}

/** A choice the demo can't make yet: the button says so instead of acting. */
function DemoChoice({ label, className }: { label: string; className: string }) {
  const [said, setSaid] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setSaid(true)}>
        {label}
      </button>
      <span role="status" className="muted">
        {said ? DEMO_TEXT.notSaved : ''}
      </span>
    </>
  );
}

// ---------------------------------------------------------------- banner

function Banner({ data }: { data: HomeData }) {
  const waiting = data.gics.filter(isWaiting);
  // A GIC's "ready" notice isn't repeated here: a waiting GIC has its own card.
  // Newest notice first, one at a time. "Got it" hides it for this visit only.
  const [seen, setSeen] = useState<number[]>([]);
  const notices = data.notices.filter((n) => n.type !== 'gic_maturity' && !seen.includes(n.id));
  const shown = notices.slice(0, 1);

  if (waiting.length === 0 && shown.length === 0) return null;

  return (
    <section className="banner" aria-label="Things for you">
      {waiting.map((g) =>
        g.choice_over ? (
          <div key={g.gic_id} className="banner__card banner__card--over">
            <p className="banner__title" id={`gic-over-${g.gic_id}`}>
              <Icon name="waiting" size={1} /> {gicGoesToSavings(g.balance_cents)}
            </p>
          </div>
        ) : (
          <div key={g.gic_id} className="banner__card banner__card--celebrate">
            <p className="banner__title">
              <Icon name="ready" size={1} /> Your GIC has matured
            </p>
            <p>
              Your {termLabel(g.term_months)} GIC earned {formatCents(g.interest_at_maturity_cents)}
              , so you now have <strong>{formatCents(g.balance_cents)}</strong>. Choose what happens
              next by <strong>{dayWords(g.choose_by!)}</strong>.
            </p>
            <DemoChoice label="Choose what's next" className="btn btn--gold" />
          </div>
        ),
      )}
      {shown
        .map((n) => ({ id: n.id, ...noticeWords(n.title, n.body) }))
        .map((n) => (
          <div key={n.id} className="banner__card">
            <p className="banner__title">{rewordDates(n.title, data.today)}</p>
            {n.body && <p>{rewordDates(n.body, data.today)}</p>}
            <button
              type="button"
              className="btn btn--soft"
              onClick={() => setSeen((s) => [...s, n.id])}
            >
              Got it
            </button>
          </div>
        ))}
    </section>
  );
}

// ---------------------------------------------------------------- savings

function SavingsCard({ data }: { data: HomeData }) {
  const b = data.balances;
  const rate = data.rates.find((r) => r.vehicle === 'savings');
  const help = useRateHelp(useKidView(), b.savings_cents);
  const held = Number(b.held_cents) > 0;
  return (
    <section className="card home__savings" aria-labelledby="h-savings">
      <div className="card__head">
        <OptionIcon colour="var(--opt-savings)" icon="savings" />
        <h2 id="h-savings" className="card__title">
          Savings <Explain term="Savings account" />
        </h2>
      </div>
      <Money cents={b.savings_cents} updating={data.updating} className="card__amount" />
      {held && !data.updating && (
        <dl className="pairs">
          <div>
            <dt>
              On hold <Explain term="On hold" />
            </dt>
            <dd>{formatCents(b.held_cents)}</dd>
          </div>
          <div>
            <dt>
              Free to use <Explain term="Available" />
            </dt>
            <dd>{formatCents(b.available_cents)}</dd>
          </div>
        </dl>
      )}
      <SavingsInflation />
      {rate && (
        <p className="card__note">
          Earning <strong>{formatRate(rate.rate)}</strong> a year{' '}
          <Explain term="Interest rate" live={interestLines(help)} />
          {rate.next_rate && rate.next_effective && (
            <>
              <br />
              Changing to {formatRate(rate.next_rate)} {onDay(rate.next_effective)}
            </>
          )}
        </p>
      )}
      <p className="muted card__small">{LEARN.rounding}</p>
    </section>
  );
}

// ---------------------------------------------------------------- GICs

function GicCard({ data }: { data: HomeData }) {
  return (
    <section className="card home__gics" aria-labelledby="h-gics">
      <div className="card__head">
        <OptionIcon colour="var(--opt-gic)" icon="gic" />
        <h2 id="h-gics" className="card__title">
          GICs <Explain term="GIC" />
        </h2>
      </div>
      <Money cents={data.balances.gic_cents} updating={data.updating} className="card__amount" />
      {data.gics.length === 0 ? (
        <p className="muted">
          No GICs right now. A GIC locks in your money for a set time and usually pays more interest
          than savings.
        </p>
      ) : (
        <ul className="gics">
          {data.gics.map((g) => (
            <GicRow key={g.gic_id} g={g} today={data.today} updating={data.updating} />
          ))}
        </ul>
      )}
    </section>
  );
}

function GicRow({ g, today, updating }: { g: Gic; today: string; updating: boolean }) {
  const waiting = isWaiting(g);
  const total = daysBetween(g.start_date, g.maturity_date);
  const done = Math.min(Math.max(daysBetween(g.start_date, today), 0), total);
  const left = total - done;
  const pct = total > 0 ? Math.round((done / total) * 100) : 100;
  return (
    <li className="gic">
      <div className="gic__top">
        <span className="gic__amount">{updating ? 'Updating…' : formatCents(g.balance_cents)}</span>
        <span className="gic__terms">
          {termLabel(g.term_months)} at {formatRate(g.rate)}
        </span>
      </div>
      {waiting && g.choice_over ? (
        <div className="gic__ready gic__ready--over">
          <span>
            <Icon name="waiting" size={1} /> {gicGoesToSavings(g.balance_cents)}
          </span>
        </div>
      ) : waiting ? (
        <div className="gic__ready">
          <span>
            <Icon name="ready" size={1} /> Ready now
          </span>
          <DemoChoice label="Choose" className="btn btn--small" />
        </div>
      ) : (
        <>
          <div
            className="progress"
            role="progressbar"
            aria-label={`${termLabel(g.term_months)} GIC`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${left} days to go`}
          >
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="gic__when">
            Matures {dayPhrase(g.maturity_date)}
            {!isAfterClass(g.maturity_date) && ` · ${left === 1 ? '1 day' : `${left} days`} to go`}
            <br />
            Earns {formatCents(g.interest_at_maturity_cents)} at maturity
          </p>
          <GicInflation gicId={g.gic_id} />
        </>
      )}
    </li>
  );
}

// ---------------------------------------------------------------- funds

function FundsCard({ data }: { data: HomeData }) {
  const owned = data.funds.filter((f) => f.owned && f.mix_pct !== null);
  // The day all the funds have, so the funds switch to a new day together.
  const lastDay =
    data.closeDays.last_market_day ?? data.funds.map((f) => f.latest_close_date).find(Boolean);
  return (
    <section className="card home__funds" aria-labelledby="h-funds">
      <div className="card__head">
        <OptionIcon colour="var(--bb-purple)" icon="funds" />
        <h2 id="h-funds" className="card__title">
          Stock funds <Explain term="Stock fund" />
        </h2>
      </div>
      <Money
        cents={data.balances.stock_value_cents}
        updating={data.updating}
        className="card__amount"
      />
      {owned.length > 0 && !data.updating && (
        <div className="mix">
          <p className="mix__label">
            Your mix <Explain term="Diversification" />
          </p>
          <div className="mix__bar" aria-hidden="true">
            {owned.map((f) => (
              <span key={f.fund_id} style={{ width: `${f.mix_pct}%`, background: f.colour }} />
            ))}
          </div>
          <ul className="mix__legend">
            {owned.map((f) => (
              <li key={f.fund_id}>
                <span className="dot" style={{ background: f.colour }} aria-hidden="true" />
                {fundLabel(f.fund_id, f.name)} {f.mix_pct}%
              </li>
            ))}
          </ul>
        </div>
      )}
      {lastDay && (
        <p className="funds__day">
          Last market day: {formatDay(lastDay)} <Explain term="Daily change" />
        </p>
      )}
      <ul className="funds">
        {data.funds.map((f) => (
          <FundRow
            key={f.fund_id}
            f={f}
            updating={data.updating}
            later={data.closeDays.later[f.fund_id] ?? null}
            soldOn={data.soldOn[f.fund_id]}
          />
        ))}
      </ul>
      <FundsInflation />
    </section>
  );
}

function FundRow({
  f,
  updating,
  later,
  soldOn,
}: {
  f: Fund;
  updating: boolean;
  /** "Today's Canada Fund close comes in later", or null. */
  later: string | null;
  /** The day the last of it was sold, if it was. */
  soldOn?: string;
}) {
  const pct = f.day_change_pct === null ? null : String(f.day_change_pct);
  // Which day the change is for: "Up 0.62% on Year 3, Month 4, day 12".
  const on = f.latest_close_date ? ` ${onDay(f.latest_close_date)}` : '';
  const dir =
    pct === null ? null : pct.startsWith('-') ? 'down' : /^0(\.0+)?$/.test(pct) ? 'flat' : 'up';
  return (
    <li className="fund">
      <span className="dot dot--big" style={{ background: f.colour }} aria-hidden="true" />
      <span className="fund__text">
        <span className="fund__name">
          {fundLabel(f.fund_id, f.name)} <Explain term={fundLabel(f.fund_id, f.name)} />
        </span>
        <span className="fund__mine">
          {!f.owned
            ? soldOn
              ? `You sold all your units ${onDay(soldOn)}`
              : "You don't own any yet"
            : updating
              ? 'Updating…'
              : `Yours: ${formatCents(f.value_cents)}`}
        </span>
        {later && <span className="fund__later">{later}</span>}
      </span>
      {dir && pct !== null && (
        <span className={`move move--${dir}`}>
          {dir === 'up' && (
            <>
              <Icon name="up" size={1} /> Up {formatPct(pct, 2)}
              {on}
            </>
          )}
          {dir === 'down' && (
            <>
              <Icon name="down" size={1} /> Down {formatPct(pct, 2)}
              {on}
            </>
          )}
          {dir === 'flat' && (
            <>
              <Icon name="flat" size={1} /> No change
              {on}
            </>
          )}
        </span>
      )}
      <Sparkline points={f.spark} colour={f.colour} />
    </li>
  );
}
