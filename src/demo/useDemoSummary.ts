// The fixed demo summary for the picked student: their look, view mode and feature
// switches, read once through demoRead. This replaces Big Bucks' signed-in summary.
// The view mode can be switched while the page is open; nothing is saved.

import { useEffect, useState } from 'react';
import { demoRead, type DemoStudent } from './demoData';

export type ViewMode = 'basic' | 'detailed';

export interface KidSummary {
  loading: boolean;
  error: boolean;
  look: DemoStudent['look'] | null;
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  features: Record<string, boolean>;
  /** Big Bucks' "figures are being checked": never true in the demo. */
  updating: boolean;
}

interface Loaded {
  id: string;
  look: DemoStudent['look'] | null;
  viewMode: ViewMode;
  features: Record<string, boolean>;
  error: boolean;
}

export function useDemoSummary(accountId: string): KidSummary {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [mode, setMode] = useState<{ id: string; mode: ViewMode } | null>(null);

  useEffect(() => {
    let live = true;
    const p = { p_account_id: accountId };
    void Promise.all([
      demoRead<DemoStudent['look']>('kid_look', p),
      demoRead<ViewMode>('kid_view_mode', p),
      demoRead<Record<string, boolean>>('kid_features', p),
    ]).then(([look, viewMode, features]) => {
      if (!live) return;
      setLoaded({
        id: accountId,
        look: look.data,
        viewMode: viewMode.data ?? 'detailed',
        features: features.data ?? {},
        error: Boolean(look.error || viewMode.error || features.error),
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
    look: current?.look ?? null,
    viewMode: mode?.id === accountId ? mode.mode : (current?.viewMode ?? 'detailed'),
    setViewMode: (m) => setMode({ id: accountId, mode: m }),
    features: current?.features ?? {},
    updating: false,
  };
}
