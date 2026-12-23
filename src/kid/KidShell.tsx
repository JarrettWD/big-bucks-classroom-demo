// The student screens' frame: the class clock and "Your money, Balanced plan" on top, the Home and
// Graphs tabs at the bottom, and the screen in between. The plan and the day come from the address
// (src/demo/plans.ts).

import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { LAST } from '../demo/classData';
import { DEMO_TEXT } from '../demo/demoText';
import { nextMoment } from '../demo/lessonMap';
import {
  fromOldLink,
  kidPath,
  placeFrom,
  SELL_DAY,
  settingsFrom,
  START_DAY,
  withSettings,
  type Place,
} from '../demo/plans';
import { INFLATION_TIP, tipNow } from '../demo/tips';
import { useDemoSummary, type KidSummary } from '../demo/useDemoSummary';
import { ClockBar } from './ClockBar';
import { DropChoice } from './drop/DropChoice';
import { KidViewContext, type KidView } from './kidView';
import { TipCard } from './tips/TipCard';
import { useClassClock } from './useClassClock';
import './KidShell.css';

export interface KidContext {
  view: KidView;
  summary: KidSummary;
  /** The inflation view has been turned on, so its tip joins the list. */
  sawInflation: boolean;
  /** Turning it on brings up its tip. */
  showInflationTip: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useKid = () => useOutletContext<KidContext>();

const TABS = [
  { to: '', label: 'Home', icon: 'home' as IconName, end: true },
  { to: '/graphs', label: 'Graphs', icon: 'graphs' as IconName },
];

/** /kid/s01/graphs, from before there were plans: the matching plan's screen. */
export function OldLink() {
  const { student = '', '*': screen = '' } = useParams();
  const { search } = useLocation();
  return <Navigate to={fromOldLink(student, screen, search) ?? '/'} replace />;
}

export default function KidShell() {
  const place = placeFrom(useLocation().search);
  if (!place) return <Navigate to="/" replace />;
  // Keyed by plan, so picking another one starts every screen fresh.
  return <Frame key={place.plan.id} place={place} />;
}

function Frame({ place }: { place: Place }) {
  const { plan, quiz } = place;
  const { pathname, search } = useLocation();
  const clock = useClassClock(place);
  const summary = useDemoSummary(plan);
  const day = clock.shown?.day;
  const accountId = clock.shown?.accountId;
  const choice = clock.shown?.choice ?? null;
  const kept = withSettings('', settingsFrom(search));
  const settings = useMemo(() => settingsFrom(kept), [kept]);
  const view = useMemo<KidView | null>(
    () =>
      day && accountId
        ? {
            plan,
            day,
            choice,
            settings,
            who: { p_account_id: accountId, p_day: day },
            to: (screen, more) => kidPath({ plan, day, choice, ...settings }, screen, more),
          }
        : null,
    [plan, choice, settings, day, accountId],
  );

  // Tips: the day the clock came from, the ones closed since Year 1, and the inflation view's own.
  const [step, setStep] = useState({ from: Infinity, day });
  const [closed, setClosed] = useState<string[]>([]);
  const [asked, setAsked] = useState(false);
  const [sawInflation, setSawInflation] = useState(false);
  if (day && day !== step.day) {
    setStep({ from: step.day ?? Infinity, day });
    if (day === START_DAY) setClosed([]);
    setAsked(false);
  }
  const showInflationTip = useCallback(() => {
    setAsked(true);
    setSawInflation(true);
  }, []);
  // No tip beside the drop's choice, or saved up for after it: the choice comes first.
  const choosing = choice === null && day === SELL_DAY;
  if (asked && choosing) setAsked(false);
  const main = useRef<HTMLElement>(null);
  /** Hold or sell was pressed here, rather than loaded from the address. */
  const justChoseRef = useRef(false);

  if (!clock.shown || !view)
    return clock.failed ? (
      <main className="splash splash--msg">
        <p>{DEMO_TEXT.loadFailed}</p>
        <button type="button" onClick={clock.retry}>
          {DEMO_TEXT.tryAgain}
        </button>
      </main>
    ) : (
      <main className="splash" aria-busy="true" aria-label={DEMO_TEXT.loading} />
    );

  const newest = tipNow(plan, step.from, view.day, choice);
  const tip = asked && !closed.includes(INFLATION_TIP.id) ? INFLATION_TIP : newest;
  const tipFits = !choosing && !settings.noTips && !/\/(reveal|tips)$/.test(pathname);

  return (
    <KidViewContext.Provider value={view}>
      <div className="kid">
        <div className="kid__head">
          <ClockBar
            shown={clock.shown}
            failed={clock.failed}
            retry={clock.retry}
            go={clock.go}
            // The address knows the choice first, so a quick press right after it counts.
            undecided={choice === null && place.choice === null}
          />
          <header className="kid__top">
            <span className="kid__hi">{DEMO_TEXT.yourMoney(plan.name)}</span>
            <Link
              to={withSettings('/plans', settings)}
              state={{ again: true }}
              className="kid__switch"
            >
              {DEMO_TEXT.changePlan}
            </Link>
            <Link to={view.to('').replace('/kid', '/teacher')} className="kid__switch">
              {DEMO_TEXT.teacherView}
            </Link>
          </header>
        </div>

        <main className="kid__main" ref={main} tabIndex={-1}>
          <DropChoice
            key={choice}
            day={clock.shown.day}
            choice={choice}
            quiz={quiz}
            choose={(c) => {
              justChoseRef.current = true;
              clock.choose(c);
            }}
            justChoseRef={justChoseRef}
            buyBack={clock.shown.buyBack}
            onward={() => {
              // Always the moment after the choice, so a double tap doesn't skip one.
              const next = nextMoment(clock.shown!.moments, SELL_DAY)!.day;
              clock.go((from) => Math.max(from, next));
              window.scrollTo({ top: 0 });
              main.current?.focus({ preventScroll: true });
            }}
          />
          {tip && tipFits && !closed.includes(tip.id) && (
            <TipCard
              key={tip.id}
              tip={tip}
              all={view.to('/tips')}
              close={() => {
                setClosed([...closed, tip.id]);
                main.current?.focus({ preventScroll: true });
              }}
            />
          )}
          {day === LAST && !pathname.endsWith('/reveal') && (
            <Link className="btn btn--gold kid__reveal" to={view.to('/reveal')}>
              {DEMO_TEXT.seeReveal}
            </Link>
          )}
          {summary.loading ? (
            <div aria-busy="true" aria-label={DEMO_TEXT.loading} />
          ) : (
            <Outlet
              context={{ view, summary, sawInflation, showInflationTip } satisfies KidContext}
            />
          )}
        </main>

        <nav className="kid__tabs" aria-label="Main">
          {TABS.map((t) => (
            <NavLink key={t.to} to={view.to(t.to)} end={t.end} className="kid__tab">
              <span aria-hidden="true" className="kid__tab-icon">
                <Icon name={t.icon} />
              </span>
              <span>{t.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </KidViewContext.Provider>
  );
}
