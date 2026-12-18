// The student screens' frame: "Hi, <name>!" and "Switch student" on top, the Home and
// Graphs tabs at the bottom, and the screen in between. The student comes from the
// address (/kid/<id>), picked on the welcome screen.

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, Navigate, NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { demoRead, type DemoStudent } from '../demo/demoData';
import { DEMO_TEXT } from '../demo/demoText';
import { useDemoSummary, type KidSummary } from '../demo/useDemoSummary';
import { themeOf } from '../lib/look';
import { KidViewContext, type KidView } from './kidView';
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

export default function KidShell() {
  const { student = '' } = useParams();
  const [students, setStudents] = useState<DemoStudent[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    void demoRead<{ students: DemoStudent[] }>('demo_class').then(({ data, error }) => {
      if (!live) return;
      if (error || !data) setFailed(true);
      else setStudents(data.students);
    });
    return () => {
      live = false;
    };
  }, []);

  const me = students?.find((s) => s.id === student) ?? null;
  const view = useMemo<KidView | null>(
    () => (me ? { accountId: me.id, name: me.name, base: `/kid/${me.id}` } : null),
    [me],
  );

  if (failed)
    return (
      <main className="splash splash--msg">
        <p>{DEMO_TEXT.loadFailed}</p>
        <button type="button" onClick={() => window.location.reload()}>
          {DEMO_TEXT.tryAgain}
        </button>
      </main>
    );
  if (!students) return <main className="splash" aria-busy="true" aria-label={DEMO_TEXT.loading} />;
  if (!view) return <Navigate to="/" replace />;
  // Keyed by student, so switching students starts every screen fresh.
  return <Frame key={view.accountId} view={view} />;
}

function Frame({ view }: { view: KidView }) {
  const summary = useDemoSummary(view.accountId);
  return (
    <KidViewContext.Provider value={view}>
      <div
        className="kid"
        // The student's own colour on the frame and buttons. The option colours, gains and
        // losses and every graph keep their fixed colours.
        data-themed={summary.look?.on ? '' : undefined}
        style={
          summary.look?.on
            ? ({ '--kid-theme': themeOf(summary.look.theme).hex } as CSSProperties)
            : undefined
        }
      >
        <div className="kid__head">
          <header className="kid__top">
            <span className="kid__hi">Hi, {view.name}!</span>
            <Link to="/" className="kid__switch">
              {DEMO_TEXT.switchStudent}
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
            <NavLink key={t.to} to={`${view.base}${t.to}`} end={t.end} className="kid__tab">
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
