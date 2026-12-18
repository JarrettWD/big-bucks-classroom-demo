// What the student screens call each fund. The names live in src/demo/fundIds.ts;
// each label is also a glossary term, so <Explain term={fundLabel(id)} /> works.

import { FUNDS, isFundId } from '../demo/fundIds';

/** The fund's name on a student screen, for example "Canada Fund". */
export function fundLabel(id: string | null | undefined, name?: string | null): string {
  if (isFundId(id)) return FUNDS[id].label;
  return name ? `${name} Fund` : 'a fund';
}

/** The fund's short name, for example "Canada" (in history lines). */
export function fundShortName(id: string | null | undefined): string {
  return isFundId(id) ? FUNDS[id].name : 'a fund';
}

/** A fund's label, or the name as it is for anything else (Savings, GICs). */
export function optionName(key: string, name: string): string {
  return isFundId(key) ? FUNDS[key].label : name;
}
