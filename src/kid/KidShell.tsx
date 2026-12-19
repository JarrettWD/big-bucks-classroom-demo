// The student screens' frame: the class clock and "Your money, Balanced plan" on top, the Home and
// Graphs tabs at the bottom, and the screen in between. The plan and the day come from the address
// (src/demo/plans.ts).

import { useMemo, type CSSProperties } from 'react';
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { DEMO_TEXT } from '../demo/demoText';
import { fromOldLink, kidPath, placeFrom, type Place } from '../demo/plans';
import { useDemoSummary, type KidSummary } from '../demo/useDemoSummary';
import { themeOf } from '../lib/look';
import { ClockBar } from './ClockBar';
import { KidViewContext, type KidView } from './kidView';
import { useClassClock } from './useClassClock';
import './KidShell.css';

export interface KidContext {
  view: KidView;
  summary: KidSummary;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useKid = () => useOutletContext<KidContext>();

const TABS = [
  { to: '', label: 'Home', icon: '🏠', end: true },
  { to: '/graphs', label: 'Graphs', icon: '📈' },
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
  const { plan, choice } = place;
  const clock = useClassClock(place);
  const summary = useDemoSummary(plan);
  const day = clock.shown?.day;
  const accountId = clock.shown?.accountId;
  const view = useMemo<KidView | null>(
    () =>
      day && accountId
        ? {
            plan,
            day,
            who: { p_account_id: accountId, p_day: day },
            to: (screen, more) => kidPath({ plan, day, choice }, screen, more),
          }
        : null,
    [plan, choice, day, accountId],
  );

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

  return (
    <KidViewContext.Provider value={view}>
      <div
        className="kid"
        // The plan's own colour on the frame and buttons. The option colours, gains and
        // losses and every graph keep their fixed colours.
        data-themed={summary.look?.on ? '' : undefined}
        style={
          summary.look?.on
            ? ({ '--kid-theme': themeOf(summary.look.theme).hex } as CSSProperties)
            : undefined
        }
      >
        <div className="kid__head">
          <ClockBar shown={clock.shown} failed={clock.failed} retry={clock.retry} go={clock.go} />
          <header className="kid__top">
            <span className="kid__hi">{DEMO_TEXT.yourMoney(plan.name)}</span>
            <Link to="/" className="kid__switch">
              {DEMO_TEXT.changePlan}
            </Link>
          </header>
        </div>

        <main className="kid__main">
          {summary.loading ? (
            <div aria-busy="true" aria-label={DEMO_TEXT.loading} />
          ) : (
            <Outlet context={{ view, summary } satisfies KidContext} />
          )}
        </main>

        <nav className="kid__tabs" aria-label="Main">
          {TABS.map((t) => (
            <NavLink key={t.to} to={view.to(t.to)} end={t.end} className="kid__tab">
              <span aria-hidden="true" className="kid__tab-icon">
                {t.icon}
              </span>
              <span>{t.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </KidViewContext.Provider>
  );
}
