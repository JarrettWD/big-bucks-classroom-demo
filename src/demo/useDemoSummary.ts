// The fixed demo summary for the plan on screen: its view mode and feature switches, read
// once through demoRead. This replaces Big Bucks' signed-in summary. It's the plan's HOLD student's
// whatever is decided in the drop, so the screens keep their look.
// The view mode can be switched while the page is open; nothing is saved.

import { useEffect, useState } from 'react';
import { demoRead } from './demoData';
import type { Plan } from './plans';

export type ViewMode = 'basic' | 'detailed';

export interface KidSummary {
  loading: boolean;
  error: boolean;
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  features: Record<string, boolean>;
  /** Big Bucks' "figures are being checked": never true in the demo. */
  updating: boolean;
}

interface Loaded {
  id: string;
  viewMode: ViewMode;
  features: Record<string, boolean>;
  error: boolean;
}

export function useDemoSummary(plan: Plan): KidSummary {
  const accountId = plan.hold;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [mode, setMode] = useState<{ id: string; mode: ViewMode } | null>(null);

  useEffect(() => {
    let live = true;
    const p = { p_account_id: accountId };
    void Promise.all([
      demoRead<ViewMode>('kid_view_mode', p),
      demoRead<Record<string, boolean>>('kid_features', p),
    ]).then(([viewMode, features]) => {
      if (!live) return;
      setLoaded({
        id: accountId,
        viewMode: viewMode.data ?? 'detailed',
        features: features.data ?? {},
        error: Boolean(viewMode.error || features.error),
      });
    });
    return () => {
      live = false;
    };
  }, [accountId]);

  const current = loaded?.id === accountId ? loaded : null;
  return {
    loading: !current,
    error: current?.error ?? false,
    viewMode: mode?.id === accountId ? mode.mode : (current?.viewMode ?? 'detailed'),
    setViewMode: (m) => setMode({ id: accountId, mode: m }),
    features: current?.features ?? {},
    updating: false,
  };
}
