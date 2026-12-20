// "Tips so far": every tip up to today, the newest first.

import { Link } from 'react-router-dom';
import { DEMO_TEXT } from '../../demo/demoText';
import { INFLATION_TIP, tipsSoFar, type Tip } from '../../demo/tips';
import { useKid } from '../KidShell';
import { TipMore } from './TipCard';
import '../home/Home.css';
import './Tips.css';

export default function TipsScreen() {
  const { view, sawInflation } = useKid();
  const tips: Tip[] = tipsSoFar(view.plan, view.day, view.choice).reverse();
  if (sawInflation) tips.push(INFLATION_TIP);
  return (
    <div className="home home--single">
      <section className="card" aria-labelledby="h-tips">
        <h1 id="h-tips" className="card__title">
          {DEMO_TEXT.tipsSoFar}
        </h1>
        <TipList tips={tips} />
        <Link className="btn" to={view.to('')}>
          Back to Home
        </Link>
      </section>
    </div>
  );
}

export function TipList({ tips }: { tips: Tip[] }) {
  return (
    <ul className="tips">
      {tips.map((t) => (
        <li key={t.id} className="tips__one">
          <p className="tips__words">{t.tip}</p>
          <TipMore tip={t} />
        </li>
      ))}
    </ul>
  );
}
