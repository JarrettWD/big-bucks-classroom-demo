// The class clock: which day the student screens show. The day lives in the address, so a refresh
// keeps the place. Moving the clock replaces the address instead of adding to the browser's
// history, so Back goes to the previous screen; and going Back never turns the clock back.
// The old figures stay up until the new day's files are all here.

import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { demoRead, openDay, type Shown } from '../demo/demoData';
import type { Moment } from '../demo/moments';
import { clockStop, placeFrom, SELL_DAY, type Choice, type Place } from '../demo/plans';
import { snapshotDay } from '../demo/rebuild';
import type { Step } from './ClockBar';
import { tourFrom } from '../demo/tour';

export interface ClassClock {
  /** null until the first day has loaded. */
  shown: (Shown & { moments: Moment[]; buyBack: number | null }) | null;
  /** The day asked for couldn't be loaded. */
  failed: boolean;
  retry: () => void;
  /** Moves the clock, but not past the drop until hold or sell is chosen. */
  go: (step: Step) => void;
  choose: (choice: Choice) => void;
}

export function useClassClock({ plan, day, choice }: Place): ClassClock {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const how = useNavigationType();
  const [shown, setShown] = useState<ClassClock['shown']>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  const move = useCallback(
    (to: number, chosen: Choice | null) => {
      const q = new URLSearchParams(window.location.search);
      q.set('day', String(to));
      if (chosen) q.set('choice', chosen);
      else q.delete('choice');
      void navigate({ pathname, search: `?${q}`, hash }, { replace: true });
    },
    [navigate, pathname, hash],
  );

  // (Not in the walkthrough, where every step has its own day.)
  // Back (or Forward) to a screen left on another day, or before the choice: both stay as they are.
  const back =
    how === 'POP' &&
    tourFrom(search) === null &&
    shown !== null &&
    (snapshotDay(shown.days, day) !== shown.day || choice !== shown.choice);
  const wanted = back ? shown.day : day;
  const chosen = back ? shown.choice : choice;
  useEffect(() => {
    if (back) move(wanted, chosen);
  }, [back, move, wanted, chosen]);

  const go = useCallback(
    // From the browser's own address, which is up to date even when a second press comes before the
    // first one's day has loaded. After a day that couldn't load, it's from the day still on show.
    (step: Step) => {
      if (!shown) return;
      const now = placeFrom(window.location.search);
      const chosen = now?.choice ?? null;
      const from = failed ? shown.day : snapshotDay(shown.days, now?.day ?? shown.day);
      if (failed) {
        setFailed(false);
        setTries((t) => t + 1);
      }
      const to = step(from);
      // Back before the drop's choice: it's still to come again.
      if (to < SELL_DAY) move(to, null);
      else move(clockStop(from, to, chosen), chosen);
    },
    [move, shown, failed],
  );
  const choose = useCallback((c: Choice) => move(SELL_DAY, c), [move]);

  useEffect(() => {
    let live = true;
    const place = { plan, choice: chosen };
    const sold = { p_account_id: plan.sell };
    void (async () => {
      try {
        const next = await openDay({ ...place, day: wanted });
        const moments = await demoRead<Moment[]>('teaching_moments', { p_account_id: plan.hold });
        if (!moments.data) throw new Error(moments.error?.message);
        // Only somebody who sold is told when they buy back.
        const back = chosen === 'sell' ? await demoRead<number>('buy_back', sold) : null;
        if (back?.error) throw new Error(back.error.message);
        if (!live) return;
        setShown({ ...next, moments: moments.data, buyBack: back?.data ?? null });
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
  }, [plan, chosen, wanted, tries]);

  return { shown, failed, retry: useCallback(() => setTries((t) => t + 1), []), go, choose };
}
