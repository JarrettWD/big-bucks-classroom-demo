// A passed deadline, shown straight away. The data says when a deadline has passed
// (a GIC's choice_over, a waiting request's expired) and whether tonight's run is still
// to come; these only put words around it.

import { formatCents, type Cents } from '../lib/money';

/** The evening a request is cancelled: tonight, unless tonight's run is already done. */
const when = (tonight: boolean) => (tonight ? 'tonight' : 'tomorrow evening');

/** A matured GIC nobody chose for in time. */
export const gicGoesToSavings = (balance: Cents) =>
  `You didn't choose what to do with this GIC, so its ${formatCents(balance)} moves to your savings tonight.`;

/** A waiting deposit or withdrawal past its days, worded for its kind. */
export function requestRanOut(type: 'deposit' | 'withdraw', tonight: boolean): string {
  return type === 'withdraw'
    ? `This request has expired. It will be cancelled ${when(tonight)}, and its money is no longer on hold after that.`
    : `This request has expired. It will be cancelled ${when(tonight)}.`;
}
