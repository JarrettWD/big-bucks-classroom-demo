// How each line of the student's history reads. The data groups the ledger into lines
// (my_activity) and decides every amount; this only chooses the words and icon.

import type { IconName } from '../../components/Icon';
import { rewordDates } from '../../lib/classTime';
import { formatCents } from '../../lib/money';
import { formatRate, termLabel } from '../../lib/format';
import { fundLabel } from '../fundNames';

export interface ActivityRow {
  item_key: string;
  at: string;
  on_day: string;
  kind: string;
  request_type: string | null;
  amount_cents: number | string | null;
  fund_id: string | null;
  gic_id: number | null;
  gic_term: number | null;
  rate: string | number | null;
  units: string | number | null;
  unit_price: string | number | null;
  note: string | null;
  transaction_ids: number[] | null;
  request_id: number | null;
  /** A correction: the line it fixes ("Savings interest on Oct 1"), or "your question from Oct 3". */
  fixes?: string | null;
}

/** in: adds to the total · out: takes from it · move: between options · waiting / declined: not in yet. */
export type Tone = 'in' | 'out' | 'move' | 'waiting' | 'declined';

export interface ActivityLine {
  key: string;
  icon: IconName;
  title: string;
  detail: string | null;
  amount: string;
  tone: Tone;
  day: string;
}

const fund = (id: string | null) => fundLabel(id);
const gic = (r: ActivityRow) => (r.gic_term ? `${termLabel(r.gic_term)} GIC` : 'GIC');
const at = (r: ActivityRow) => (r.rate !== null ? ` at ${formatRate(r.rate)}` : '');

/** The line's note as the student reads it: its dates in class time. */
export const noteOf = (r: ActivityRow) =>
  r.note ? rewordDates(withoutCloseTime(r.note), r.on_day) : null;

/** "Waiting for tomorrow's 3:00 pm close (Jan 2)": the hour differs from year to year, so it goes. */
const withoutCloseTime = (note: string) =>
  note.replace(
    /^Waiting for .*?\d{1,2}:\d\d [ap]m close \(([^)]+)\)/,
    "Goes through at the day's close on $1",
  );

/** A correction's title names what it fixes. */
export function correctionTitle(r: ActivityRow): string {
  if (!r.fixes) return 'A correction';
  const fixes = rewordDates(r.fixes, r.on_day);
  return fixes.startsWith('your question')
    ? `A correction · about ${fixes}`
    : `A correction · fixes ${fixes}`;
}

/** A correction to a fund's close: its key is fix:close:<fund>:<day>:<what>. */
export const isCloseFix = (r: ActivityRow) => r.item_key.startsWith('fix:close:');

export function describeActivity(r: ActivityRow): ActivityLine {
  const money = (c = r.amount_cents) => (c === null ? '' : formatCents(c));
  const base = { key: r.item_key, day: r.on_day, detail: null as string | null };
  switch (r.kind) {
    case 'deposit':
      return { ...base, icon: 'moneyIn', title: 'Money in', amount: `+${money()}`, tone: 'in' };
    case 'withdraw':
      return { ...base, icon: 'moneyOut', title: 'Money out', amount: `−${money()}`, tone: 'out' };
    case 'interest':
      return {
        ...base,
        icon: 'interest',
        title: 'Savings interest',
        amount: `+${money()}`,
        tone: 'in',
      };
    case 'gic_interest':
      return {
        ...base,
        icon: 'gic',
        title: `Interest from your ${gic(r)}`,
        amount: `+${money()}`,
        tone: 'in',
      };
    case 'dividend':
      return {
        ...base,
        icon: 'dividend',
        title: `Dividend from ${fund(r.fund_id)}`,
        amount: `+${money()}`,
        tone: 'in',
      };
    case 'gic_buy':
      return {
        ...base,
        icon: 'gic',
        title: `Bought a ${gic(r)}${at(r)}`,
        amount: money(),
        tone: 'move',
      };
    case 'gic_break':
      return {
        ...base,
        icon: 'unlocked',
        title: 'Broke a GIC early',
        amount: money(),
        tone: 'move',
      };
    case 'gic_to_savings':
      return {
        ...base,
        icon: 'savings',
        title: r.note?.includes('automatically')
          ? 'GIC moved to savings automatically'
          : 'GIC moved to savings',
        amount: money(),
        tone: 'move',
      };
    case 'gic_renew':
      return {
        ...base,
        icon: 'renew',
        title: `Renewed: a new ${gic(r)}${at(r)}`,
        amount: money(),
        tone: 'move',
      };
    case 'fund_buy':
      return {
        ...base,
        icon: 'funds',
        title: `Bought ${fund(r.fund_id)}`,
        amount: money(),
        tone: 'move',
      };
    case 'fund_sell':
      return {
        ...base,
        icon: 'sold',
        title: `Sold ${fund(r.fund_id)}`,
        amount: money(),
        tone: 'move',
      };
    case 'split':
      return {
        ...base,
        icon: 'split',
        title: `${fund(r.fund_id)} split its units`,
        detail: 'Same value, more units.',
        amount: '',
        tone: 'move',
      };
    case 'correction': {
      const c = Number(r.amount_cents ?? 0);
      // A corrected close: its working opens under "How was this calculated?", and
      // missing units come at no cost, so the line shows the units.
      const closeFix = isCloseFix(r);
      return {
        ...base,
        icon: 'fix',
        title: correctionTitle(r),
        detail: closeFix ? null : noteOf(r),
        amount:
          closeFix && c === 0 && r.units !== null
            ? `+${Number(r.units).toFixed(8)} units` // 8 places, never 3.7e-7
            : formatCents(r.amount_cents ?? 0, { sign: true }),
        tone: c >= 0 ? 'in' : 'out',
      };
    }
    case 'penalty':
      return {
        ...base,
        icon: 'warning',
        title: 'A penalty',
        detail: null, // its working opens under "How was this calculated?"
        amount: `−${money()}`,
        tone: 'out',
      };
    case 'request_pending':
      return { ...base, ...pending(r, money()) };
    case 'request_declined':
      return {
        ...base,
        icon: 'message',
        title:
          r.request_type === 'withdraw'
            ? 'Your teacher declined this request (money out)'
            : 'Your teacher declined this request (money in)',
        detail: r.note ? `Your teacher says: “${noteOf(r)}”` : null,
        amount: money(),
        tone: 'declined',
      };
    case 'request_expired':
      return {
        ...base,
        icon: 'waiting',
        title: 'A request expired',
        detail: "It wasn't answered in time, so it was cancelled. You can ask again.",
        amount: money(),
        tone: 'declined',
      };
    default:
      return {
        ...base,
        icon: 'other',
        title: 'A change to your account',
        amount: money(),
        tone: 'move',
      };
  }
}

function pending(r: ActivityRow, amount: string): Omit<ActivityLine, 'key' | 'day'> {
  switch (r.request_type) {
    case 'deposit':
      return {
        icon: 'waiting',
        title: 'Deposit requested',
        detail: 'Waiting for your teacher',
        amount,
        tone: 'waiting',
      };
    case 'withdraw':
      return {
        icon: 'waiting',
        title: 'Withdrawal requested',
        detail: 'Waiting for your teacher',
        amount,
        tone: 'waiting',
      };
    case 'buy':
      return {
        icon: 'waiting',
        title: `Buying ${fund(r.fund_id)}`,
        detail: noteOf(r) ?? 'Waiting for the market close',
        amount,
        tone: 'waiting',
      };
    case 'sell':
      return {
        icon: 'waiting',
        title: `Selling ${fund(r.fund_id)}`,
        detail: noteOf(r) ?? 'Waiting for the market close',
        amount: amount || 'All of it',
        tone: 'waiting',
      };
    default:
      return { icon: 'waiting', title: 'Waiting', detail: null, amount, tone: 'waiting' };
  }
}
