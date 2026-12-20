// Whose screens these are, and on which day: the plan picked on the welcome screen and the class
// clock's day. Every read goes through demoRead (src/demo/demoData.ts) with `who`.

import { createContext, useContext } from 'react';
import type { Choice, Plan, Settings } from '../demo/plans';

export interface KidView {
  plan: Plan;
  /** The snapshot on screen. */
  day: number;
  /** Hold or sell, once it's chosen. */
  choice: Choice | null;
  /** The teacher's switches, the quiz answers and the picture. */
  settings: Settings;
  /** The student and the day, as every read takes them. A new object whenever either changes. */
  who: { p_account_id: string; p_day: number };
  /** The address of one of the student's screens ('' is Home), keeping the plan and the day. */
  to: (screen: string, more?: Record<string, string>) => string;
}

export const KidViewContext = createContext<KidView | null>(null);

export function useKidView(): KidView {
  const v = useContext(KidViewContext);
  if (!v) throw new Error('useKidView outside a kid shell');
  return v;
}
