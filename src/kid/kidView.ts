// Whose screens these are: the demo student picked on the welcome screen. Every read
// goes through demoRead (src/demo/demoData.ts) with this student's id as p_account_id.

import { createContext, useContext } from 'react';

export interface KidView {
  /** The demo student's id (class.json), passed to demoRead as p_account_id. */
  accountId: string;
  /** Their name, as on "Hi, …!". */
  name: string;
  /** Where their screens live: "/kid". */
  base: string;
}

export const KidViewContext = createContext<KidView | null>(null);

export function useKidView(): KidView {
  const v = useContext(KidViewContext);
  if (!v) throw new Error('useKidView outside a kid shell');
  return v;
}
