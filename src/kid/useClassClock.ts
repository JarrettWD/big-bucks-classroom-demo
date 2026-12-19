// The class clock: which day the student screens show. The day lives in the address, so a refresh
// keeps the place. Moving the clock replaces the address instead of adding to the browser's
// history, so Back goes to the previous screen; and going Back never turns the clock back.
// The old figures stay up until the new day's files are all here.

import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { demoRead, openDay, type Shown } from '../demo/demoData';
import type { Moment } from '../demo/moments';
import type { Place } from '../demo/plans';
import { snapshotDay } from '../demo/rebuild';

export interface ClassClock {
  /** null until the first day has loaded. */
  shown: (Shown & { moments: Moment[] }) | null;
  /** The day asked for couldn't be loaded. */
  failed: boolean;
  retry: () => void;
  go: (day: number) => void;
}

export function useClassClock({ plan, day, choice }: Place): ClassClock {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const how = useNavigationType();
  const [shown, setShown] = useState<ClassClock['shown']>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  const go = useCallback(
    (to: number) => {
      const q = new URLSearchParams(search);
      q.set('day', String(to));
      void navigate({ pathname, search: `?${q}`, hash }, { replace: true });
    },
    [navigate, pathname, search, hash],
  );

  // Back (or Forward) to a screen left on another day: the clock stays where it is now.
  const back = how === 'POP' && shown !== null && snapshotDay(shown.days, day) !== shown.day;
  const wanted = back ? shown.day : day;
  useEffect(() => {
    if (back) go(wanted);
  }, [back, go, wanted]);

  useEffect(() => {
    let live = true;
    const place = { plan, choice };
    void (async () => {
      try {
        const next = await openDay({ ...place, day: wanted });
        const moments = await demoRead<Moment[]>('teaching_moments', { p_account_id: plan.hold });
        if (!moments.data) throw new Error(moments.error?.message);
        if (!live) return;
        setShown({ ...next, moments: moments.data });
        setFailed(false);
        // The next year, ready early. If it fails, it's asked for again when the clock gets there.
        await openDay({ ...place, day: next.day + 366 }).catch(() => undefined);
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [plan, choice, wanted, tries]);

  return { shown, failed, retry: useCallback(() => setTries((t) => t + 1), []), go };
}
