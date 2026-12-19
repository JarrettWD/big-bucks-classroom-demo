// "See all": the student's whole history, newest first, 30 lines at a time.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { demoRead } from '../demo/demoData';
import { useKid } from './KidShell';
import { ActivityList } from './home/ActivityList';
import type { ActivityRow } from './home/activityText';
import './home/Home.css';

const PAGE = 30;

export default function History() {
  const { view } = useKid();
  const [count, setCount] = useState(PAGE);
  const [rows, setRows] = useState<ActivityRow[] | null>(null);

  useEffect(() => {
    let alive = true;
    void demoRead<ActivityRow[]>('my_activity', { ...view.who, p_limit: count }).then(
      ({ data }) => {
        if (alive) setRows(data ?? []);
      },
    );
    return () => {
      alive = false;
    };
  }, [view, count]);

  return (
    <div className="home home--single">
      <section className="card" aria-labelledby="h-history">
        <h1 id="h-history" className="card__title">
          Your history
        </h1>
        {rows && <ActivityList rows={rows} />}
        {rows && rows.length === count && (
          <button type="button" className="btn btn--soft" onClick={() => setCount((n) => n + PAGE)}>
            Show more
          </button>
        )}
        <Link className="btn" to={view.to('')}>
          Back to Home
        </Link>
      </section>
    </div>
  );
}
