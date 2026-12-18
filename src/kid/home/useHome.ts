// Everything Home shows, read in one go through demoRead. Every figure comes from the
// data; the screen only arranges it.

import { useCallback, useEffect, useState } from 'react';
import { demoRead } from '../../demo/demoData';
import type { KidView } from '../kidView';
import type { ActivityRow } from './activityText';

export type Cents = number | string;

export interface Balances {
  savings_cents: Cents;
  held_cents: Cents;
  available_cents: Cents;
  gic_cents: Cents;
  stock_value_cents: Cents;
  total_worth_cents: Cents;
}

export interface Gic {
  gic_id: number;
  principal_cents: Cents;
  balance_cents: Cents;
  rate: string;
  term_months: number;
  start_date: string;
  maturity_date: string;
  status: 'active' | 'matured' | 'broken';
  maturity_choice: string | null;
  interest_at_maturity_cents: Cents;
  choose_by: string | null;
  /** The days to choose are over; the evening run moves it. */
  choice_over?: boolean;
}

export interface Fund {
  fund_id: string;
  name: string;
  colour: string;
  owned: boolean;
  value_cents: Cents;
  latest_close_date: string | null;
  day_change_pct: string | number | null;
  mix_pct: number | null;
  spark: { d: string; c: number }[];
}

export interface Rate {
  vehicle: 'savings' | 'gic';
  gic_term: number | null;
  rate: string;
  is_special: boolean;
  special_ends: string | null;
  next_rate: string | null;
  next_effective: string | null;
}

export interface Notice {
  id: number;
  type: string;
  title: string;
  body: string;
  related_gic_id: number | null;
}

/** The funds' newest market day: the day all the funds have, and late closes. */
export interface CloseDays {
  last_market_day: string | null;
  /** fund_id → "Today's Canada Fund close comes in later". */
  later: Record<string, string>;
}

export interface HomeData {
  today: string;
  closeDays: CloseDays;
  balances: Balances;
  gics: Gic[];
  funds: Fund[];
  activity: ActivityRow[];
  rates: Rate[];
  notices: Notice[];
  updating: boolean;
}

export const isWaiting = (g: Gic) => g.status === 'matured' && g.maturity_choice === null;

export async function loadHome(view: KidView): Promise<HomeData> {
  const p = { p_account_id: view.accountId };
  const [today, bal, gics, funds, activity, rates, notices, updating, closeDays] =
    await Promise.all([
      demoRead<string>('app_today'),
      demoRead<Balances>('balances', p),
      demoRead<Gic[]>('home_gics', p),
      demoRead<Fund[]>('fund_overview', p),
      demoRead<ActivityRow[]>('my_activity', { ...p, p_limit: 5 }),
      demoRead<Rate[]>('current_rates'),
      demoRead<Notice[]>('unread_notices', p),
      demoRead<boolean>('figures_updating', p),
      demoRead<CloseDays>('kid_close_days'),
    ]);
  const failed = [today, bal, gics, funds, activity, rates, notices, updating, closeDays].find(
    (r) => r.error,
  );
  if (failed?.error) throw new Error(failed.error.message);
  return {
    today: today.data as string,
    closeDays: closeDays.data ?? { last_market_day: null, later: {} },
    balances: bal.data as Balances,
    gics: gics.data ?? [],
    funds: funds.data ?? [],
    activity: activity.data ?? [],
    rates: rates.data ?? [],
    notices: notices.data ?? [],
    updating: updating.data === true,
  };
}

export function useHome(view: KidView | null) {
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!view) return;
    let alive = true;
    loadHome(view)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError(false);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [view, tick]);

  return { data, error, reload };
}
