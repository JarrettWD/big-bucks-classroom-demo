// "See all": the student's whole history, newest first, 30 lines at a time.

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { demoRead } from '../demo/demoData';
import { useKid } from './KidShell';
import { ActivityList } from './home/ActivityList';
import type { ActivityRow } from './home/activityText';
import './home/Home.css';

const PAGE = 30;

export default function History() {
  const { view } = useKid();
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [more, setMore] = useState(true);
  const [busy, setBusy] = useState(false);
  const [year, setYear] = useState(0);

  const loadMore = useCallback(
    async (offset: number) => {
      setBusy(true);
      const { data } = await demoRead<ActivityRow[]>('my_activity', {
        p_account_id: view.accountId,
        p_limit: PAGE,
        p_offset: offset,
      });
      const page = data ?? [];
      setRows((r) => [...r, ...page]);
      setMore(page.length === PAGE);
      setBusy(false);
    },
    [view],
  );

  useEffect(() => {
    let alive = true;
    void Promise.all([
      demoRead<string>('app_today'),
      demoRead<ActivityRow[]>('my_activity', { p_account_id: view.accountId, p_limit: PAGE }),
    ]).then(([t, a]) => {
      if (!alive) return;
      const page = a.data ?? [];
      setYear(Number(String(t.data ?? '').slice(0, 4)));
      setRows(page);
      setMore(page.length === PAGE);
    });
    return () => {
      alive = false;
    };
  }, [view]);

  return (
    <div className="home home--single">
      <section className="card" aria-labelledby="h-history">
        <h1 id="h-history" className="card__title">
          Your history
        </h1>
        {year > 0 && <ActivityList rows={rows} thisYear={year} />}
        {more && rows.length > 0 && (
          <button
            type="button"
            className="btn btn--soft"
            onClick={() => loadMore(rows.length)}
            disabled={busy}
          >
            {busy ? 'Loading…' : 'Show more'}
          </button>
        )}
        <Link className="btn" to={view.base}>
          Back to Home
        </Link>
      </section>
    </div>
  );
}
