// Home's class cards: You vs the class, and (later on) the two paths from the drop. Nobody else's
// balance is ever here, only the class's average.

import { DEMO_TEXT } from '../../demo/demoText';
import { LAST, type ClassHome, type Mix, type Paths } from '../../demo/classData';
import { formatCents } from '../../lib/money';
import { useKidView } from '../kidView';
import { useRead } from './useRead';
import { MixBar } from './MixBar';
import { PatienceBoard } from './PatienceBoard';
import './ClassCards.css';

export function ClassCards() {
  const view = useKidView();
  const vs = useRead<ClassHome>('class_home', view);
  const paths = useRead<Paths>('both_paths', view);
  if (!vs) return null;
  return (
    <div className="home__class" data-tour="class-cards">
      <VsCard vs={vs} sold={view.choice === 'sell'} />
      {view.settings.board && <PatienceBoard />}
      {paths && <PathsCard paths={paths} sold={view.choice === 'sell'} end={view.day === LAST} />}
    </div>
  );
}

function VsCard({ vs, sold }: { vs: ClassHome; sold: boolean }) {
  const rows: [string, number, Mix][] = [
    [DEMO_TEXT.you, vs.total, vs.mix],
    [DEMO_TEXT.classAverage, vs.average, vs.averageMix],
  ];
  return (
    <section className="card vs" aria-labelledby="h-vs" data-tour="you-vs-class">
      <h2 id="h-vs" className="card__title">
        {DEMO_TEXT.vsTitle}
      </h2>
      <div className="vs__rows">
        {rows.map(([who, total, mix], i) => (
          <div key={who} className="vs__row">
            <p className="vs__who">
              <VsLine average={i === 1} />
              <span>{who}</span>
            </p>
            <p className="vs__total">{formatCents(total)}</p>
            <MixBar mix={mix} label={i === 1 ? DEMO_TEXT.typicalMix : undefined} />
          </div>
        ))}
      </div>
      {vs.line.you.length > 2 && <VsChart line={vs.line} />}
      {vs.drop && <p className="vs__drop">{dropWords(sold, vs.drop)}</p>}
    </section>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const dropWords = (sold: boolean, { others, count }: { others: number; count: number }) =>
  sold
    ? `You sold. So did ${others} of your ${count - 1} classmates.`
    : `You held. ${others} of your ${count - 1} classmates sold in the Year 6 drop.`;

/** The line each one has on the small chart: solid for you, dashed for the class. */
function VsLine({ average }: { average: boolean }) {
  return (
    <svg className="vs__key" viewBox="0 0 28 8" aria-hidden="true" focusable="false">
      <path d="M1,4 H27" className={average ? 'vs__path vs__path--average' : 'vs__path'} />
    </svg>
  );
}

function VsChart({ line }: { line: ClassHome['line'] }) {
  const all = [...line.you, ...line.average];
  const min = Math.min(...all);
  const span = Math.max(...all) - min || 1;
  const path = (values: number[]) =>
    values
      .map(
        (v, i) =>
          `${i === 0 ? 'M' : 'L'}${((i / (values.length - 1)) * 100).toFixed(2)},${(38 - ((v - min) / span) * 36).toFixed(2)}`,
      )
      .join(' ');
  return (
    <figure className="vs__chart">
      <svg
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        role="img"
        aria-label="Your total and the class average since Year 1"
      >
        <path d={path(line.average)} className="vs__path vs__path--average" />
        <path d={path(line.you)} className="vs__path" />
      </svg>
      <figcaption>
        <span>Year 1</span>
        <span>Now</span>
      </figcaption>
    </figure>
  );
}

function PathsCard({ paths, sold, end }: { paths: Paths; sold: boolean; end: boolean }) {
  const [hold, sell] = sold ? ['If you had held', 'You sold'] : ['You held', 'If you had sold'];
  return (
    <section className="card paths" aria-labelledby="h-paths" data-tour="both-paths">
      <h2 id="h-paths" className="card__title">
        {DEMO_TEXT.pathsTitle}
        {end && ': the end'}
      </h2>
      <dl className="pairs">
        <div>
          <dt>{hold}</dt>
          <dd>{formatCents(paths.hold)}</dd>
        </div>
        <div>
          <dt>{sell}</dt>
          <dd>{formatCents(paths.sell)}</dd>
        </div>
      </dl>
      <p className="muted">{DEMO_TEXT.pathsNote}</p>
    </section>
  );
}
