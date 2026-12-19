// Routes. The DEMO banner sits above every screen.
//
//   /                 welcome screen and plan picker (shown first)
//   /kid              the student's Home
//   /kid/graphs       Graphs
//   /kid/history      all history lines
//   /kid/badges       badges
//   /kid/statements   monthly statements
//
// Student screens carry the plan and the class clock's day: /kid/graphs?plan=balanced&day=1908
// (src/demo/plans.ts). Older links, /kid/s01/graphs, go to the matching plan.

import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ScreenBoundary } from './components/ErrorBoundary';
import { GlossaryProvider } from './components/Glossary';
import { OfflineScreen, useOnline } from './components/Offline';
import { DemoBanner } from './demo/DemoBanner';
import Welcome from './demo/Welcome';
import KidShell, { OldLink } from './kid/KidShell';
import History from './kid/History';
import Home from './kid/home/Home';
import Badges from './kid/look/Badges';
import Statements from './kid/learn/Statements';

// Graphs carries Recharts, so it loads only when the Graphs tab opens.
const Graphs = lazy(() => import('./kid/graphs/Graphs'));

export default function App() {
  const online = useOnline();
  return (
    <>
      <DemoBanner />
      {!online ? (
        <OfflineScreen />
      ) : (
        <GlossaryProvider>
          {/* A screen that throws shows a friendly message with a way back, never a blank page. */}
          <ScreenBoundary>
            <Routes>
              <Route path="/" element={<Welcome />} />
              <Route path="/kid" element={<KidShell />}>
                <Route index element={<Home />} />
                <Route path="history" element={<History />} />
                <Route
                  path="graphs"
                  element={
                    <Suspense fallback={<p className="muted">Loading the graphs…</p>}>
                      <Graphs />
                    </Suspense>
                  }
                />
                <Route path="badges" element={<Badges />} />
                <Route path="statements" element={<Statements />} />
              </Route>
              <Route path="/kid/:student/*" element={<OldLink />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ScreenBoundary>
        </GlossaryProvider>
      )}
    </>
  );
}
