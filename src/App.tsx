// Routes. The DEMO banner sits above every screen.
//
//   /                 welcome screen (shown first)
//   /quiz             What kind of investor are you?
//   /plans            the plan picker
//   /teacher          the teacher view
//   /teacher/plan     the printable unit plan
//   /next             Coming soon
//   /kid              the student's Home
//   /kid/graphs       Graphs
//   /kid/history      all history lines
//   /kid/badges       badges
//   /kid/statements   monthly statements
//   /kid/tips         every tip so far
//   /kid/reveal       the reveal, at End of Year 10
//
// Student screens carry the plan and the class clock's day: /kid/graphs?plan=balanced&day=1908
// (src/demo/plans.ts). Older links, /kid/s01/graphs, go to the matching plan.

import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ScreenBoundary } from './components/ErrorBoundary';
import { GlossaryProvider } from './components/Glossary';
import { OfflineScreen, useOnline } from './components/Offline';
import ComingSoon from './demo/ComingSoon';
import { DemoBanner } from './demo/DemoBanner';
import PlanPicker from './demo/PlanPicker';
import QuizScreen from './demo/QuizScreen';
import { tourFrom, tourLocks } from './demo/tour';
import { TourGuide } from './demo/TourGuide';
import Welcome from './demo/Welcome';
import KidShell, { OldLink } from './kid/KidShell';
import History from './kid/History';
import Home from './kid/home/Home';
import Badges from './kid/look/Badges';
import Statements from './kid/learn/Statements';
import Reveal from './kid/reveal/Reveal';
import TipsScreen from './kid/tips/TipsScreen';
import Teacher from './teacher/Teacher';
import UnitPlan from './teacher/UnitPlan';

// Graphs carries Recharts, so it loads only when the Graphs tab opens.
const Graphs = lazy(() => import('./kid/graphs/Graphs'));

export default function App() {
  const online = useOnline();
  const tour = tourFrom(useLocation().search);
  const touring = tour !== null;
  return (
    <>
      <div className={touring ? 'app--touring' : undefined} inert={tourLocks(tour)}>
        <div inert={touring}>
          <DemoBanner />
        </div>
        {!online ? (
          <OfflineScreen />
        ) : (
          <GlossaryProvider>
            {/* A screen that throws shows a friendly message with a way back, never a blank page. */}
            <ScreenBoundary>
              <Routes>
                <Route path="/" element={<Welcome />} />
                <Route path="/quiz" element={<QuizScreen />} />
                <Route path="/plans" element={<PlanPicker />} />
                <Route path="/next" element={<ComingSoon />} />
                <Route path="/teacher" element={<Teacher />} />
                <Route path="/teacher/plan" element={<UnitPlan />} />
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
                  <Route path="tips" element={<TipsScreen />} />
                  <Route path="reveal" element={<Reveal />} />
                </Route>
                <Route path="/kid/:student/*" element={<OldLink />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ScreenBoundary>
          </GlossaryProvider>
        )}
      </div>
      <TourGuide />
    </>
  );
}
