// The wording for the learning features. Every amount comes from the data; these only
// put words around them.

import { classDay, dayWords, END_DATE, formatMonth, onDay } from '../../lib/classTime';
import { formatRate } from '../../lib/format';
import { formatCents } from '../../lib/money';
import { fundLabel } from '../fundNames';

/** Wherever interest shows, and in the glossary. */
export const ROUNDING =
  'This demo rounds interest up to the next cent, in your favour. Banks usually round to the nearest cent.';

export const TEXT = {
  // Modes
  simpler: 'Simpler view',
  moreDetail: 'More detail',
  simplerNote: 'Larger numbers and less detail. You can switch back at any time.',
  // Inflation: a question, a Show / Hide tag, and a hint while it's on.
  whatBuy: 'Will my money buy as much next year?',
  whatBuyShow: 'Show',
  whatBuyHide: 'Hide',
  whatBuyHint:
    'The highlighted lines on each card show what your money could buy later on. Tap again to hide them.',
  // What-if
  whatIfTitle: 'What if?',
  whatIfIntro:
    "Here's what would have happened if all the money you put in had gone into just one place.",
  whatIfYours: 'What you have',
  whatIfSavings: 'All in savings',
  whatIfGics: 'All in 1-year GICs',
  whatIfTech: 'All in the Tech Fund',
  whatIfClose: 'Different choices do better at different times. Nobody can know ahead of time.',
  whatIfNone: "Once you've put money in, you'll see what would have happened with it here.",
  whatIfHow: 'How was this calculated?',
  whatIfHowLines: [
    'Each case uses your deposits and withdrawals, on the days they happened.',
    'Savings: the savings rate on each day, with interest paid on the 1st, like your savings.',
    "1-year GICs: each deposit buys a 1-year GIC that day, at that day's rate. When one matures, all of it goes into a new one. (The $10 smallest GIC is left out.)",
    'The Tech Fund: each deposit buys at the next market close. Dividends are paid like yours.',
    'A withdrawal comes out the way it would: from savings, by selling units, or by breaking a GIC early (which pays no interest).',
    'Interest counts when it would be paid, just like your money.',
  ],
  // Markets
  marketsTitle: 'Compare the markets',
  marketsIntro: 'Same time, different markets. Each fund follows a different group of companies.',
  marketsRanges: {
    '1M': '1M',
    '3M': '3M',
    '1Y': '1Y',
    '2Y': '2Y',
    start: 'Since you started',
  } as Record<string, string>,
  // Reflection
  reflectTitle: 'Why did you sell?',
  reflectNote: 'In the full version, your teacher can see this. In this demo, nothing is saved.',
  reflectSkipNote: 'You can skip this.',
  reflectSave: 'Save',
  reflectSkip: 'Skip',
  reflectSaved: 'Saved. You can find it in your history.',
  whyISold: 'Why I sold:',
  // Interest
  rounding: ROUNDING,
  // Statements
  statementsLink: 'Your statements',
  statementsTitle: 'Your statements',
  statementsIntro:
    'Each month: where your money started, what came in and went out, what it earned, and where it ended.',
  start: 'Starting balance',
  moneyIn: 'Money in',
  moneyOut: 'Money out',
  interest: 'Interest',
  dividends: 'Dividends',
  fundGains: 'Fund gains or losses',
  fixes: 'Corrections',
  earned: 'Earned',
  end: 'Ending balance',
  print: 'Print or save as PDF',
  checking: 'This statement is being checked and will be available soon.',
  none: 'Your first statement comes at the end of your first month.',
} as const;

/** "Year 2, Month 12 statement": a statement's heading. */
export const statementName = (month: string) => `${formatMonth(month)} statement`;

const monthOnly = (month: string) => `Month ${classDay(month).month}`;

export const readyOn = (month: string, readyDay: string) =>
  `Your ${monthOnly(month)} statement will be ready ${onDay(readyDay)}.`;

/** Under a statement: this month's savings interest is paid on day 1 of the next, so it's on that
 * month's. (The class ends before the one after Year 10, Month 12.) */
export function interestNote(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const next = `${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}-01`;
  const paid = `Your ${monthOnly(month)} interest is paid ${onDay(next)}`;
  return next === END_DATE
    ? `${paid}.`
    : `${paid}, so it shows on your ${monthOnly(next)} statement.`;
}

export const startLine = (from: string, opened: boolean) =>
  opened ? `${TEXT.start} (${dayWords(from)}, when your account opened)` : TEXT.start;

export const gicsGrowing = (n: number) =>
  n > 0
    ? `GIC interest is paid when each GIC matures. ${n === 1 ? '1 is' : `${n} are`} still growing.`
    : null;

/** "In a year, at today's 2.0% savings rate, your $183.67 would grow to about $187.38. ..."
 * Rates as everywhere else: "1.0%", never "1%". */
export function savingsInflation(
  s: {
    now_cents: number | string;
    savings_rate: string | number;
    in_a_year_cents: number | string;
    buys_like_cents: number | string;
  },
  inflation: string,
): string {
  return `In a year, at today's ${formatRate(s.savings_rate)} savings rate, your ${formatCents(s.now_cents)} would grow to about ${formatCents(s.in_a_year_cents)}. Prices usually go up too, about ${formatRate(inflation)} a year right now, so it would buy about what ${formatCents(s.buys_like_cents)} buys today.`;
}

export function gicInflation(g: {
  at_maturity_cents: number | string;
  buys_like_cents: number | string;
  maturity_date: string;
}): string {
  return `When it matures ${onDay(g.maturity_date)}, it pays ${formatCents(g.at_maturity_cents)}. With prices going up meanwhile, that buys about what ${formatCents(g.buys_like_cents)} buys today.`;
}

/** A percent to one decimal: "2.0%". */
const pct1 = (n: number) => `${Math.abs(n).toFixed(1)}%`;

/** "the Canada Fund", "the Big Companies Fund and the Canada Fund". */
const theFunds = (names: string[]) =>
  names
    .map((n) => `the ${n}`)
    .reduce(
      (a, n, i, all) => (i === 0 ? n : i === all.length - 1 ? `${a} and ${n}` : `${a}, ${n}`),
      '',
    );

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Under the total: the whole thought in one place. */
export function totalInflationNote(inflation: string): string {
  return `Prices usually go up a little each year (about ${formatRate(inflation)} right now), so the same money buys a bit less later. That's normal. It's one reason people use GICs and funds too.`;
}

/**
 * Under the total, with the student's own figures (kid_inflation). With nothing at all
 * yet, the general note.
 */
export function totalInflation(
  t: { now_cents: number | string; buys_like_cents: number | string },
  inflation: string,
): string {
  if (BigInt(t.now_cents) <= 0n) return totalInflationNote(inflation);
  return `Prices go up about ${formatRate(inflation)} a year, so if it didn't grow at all, next year your ${formatCents(t.now_cents)} would buy about what ${formatCents(t.buys_like_cents)} buys today. To keep up, your money has to grow as fast as prices do.`;
}

export interface FundYear {
  fund?: string;
  name: string;
  year_change_pct: string | number | null;
}

/**
 * One card for all the student's funds: an intro, a line per fund with its change over
 * the past year to one decimal, and a closing line that says only what's true. Each fund is
 * compared with prices at the same one-decimal figures the student sees.
 */
export function fundsInflation(
  funds: FundYear[],
  inflation: string,
): { intro: string; lines: string[]; closing: string | null } {
  const infl = Number(Number(inflation).toFixed(1));
  const shown = funds.map((f) => ({
    name: fundLabel(f.fund, f.name),
    pct: f.year_change_pct === null ? null : Number(Number(f.year_change_pct).toFixed(1)),
  }));
  const lines = shown.map((f) =>
    f.pct === null
      ? `${f.name}: not a full year of prices yet`
      : `${f.name}: ${f.pct > 0 ? `up ${pct1(f.pct)}` : f.pct < 0 ? `down ${pct1(f.pct)}` : 'no change'}`,
  );
  const known = shown.filter((f) => f.pct !== null) as { name: string; pct: number }[];
  const prices = `prices did (about ${pct1(infl)})`;
  let closing: string | null = null;
  if (known.length > 0) {
    const more = known.filter((f) => f.pct > infl).map((f) => f.name);
    const same = known.filter((f) => f.pct >= 0 && f.pct === infl).map((f) => f.name);
    const less = known.filter((f) => f.pct >= 0 && f.pct < infl).map((f) => f.name);
    const down = known.filter((f) => f.pct < 0).map((f) => f.name);
    if (more.length === known.length)
      closing =
        known.length === 1
          ? `It grew more than ${prices}.`
          : `${known.length === 2 ? 'Both' : `All ${known.length}`} grew more than ${prices}.`;
    else {
      const parts: string[] = [];
      if (more.length) parts.push(`${cap(theFunds(more))} grew more than ${prices}.`);
      if (same.length) parts.push(`${cap(theFunds(same))} grew about as much as ${prices}.`);
      if (less.length)
        parts.push(
          `${cap(theFunds(less))} grew less than ${prices}, so ${less.length === 1 ? 'it buys' : 'they buy'} a little less than a year ago.`,
        );
      if (down.length)
        parts.push(
          `${cap(theFunds(down))} went down, so ${down.length === 1 ? 'it buys' : 'they buy'} less than a year ago.`,
        );
      closing = parts.join(' ');
    }
  }
  return {
    intro: "Funds don't have a set rate. They go up and down. Over the past year:",
    lines,
    closing,
  };
}
