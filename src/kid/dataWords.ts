// The made-up class's data comes from Big Bucks' own engine, with sentences written for younger
// children. This puts them in words for grades 7 to 9. The data stays exactly as the engine made
// it; only the words on screen change. dataWords.test.ts checks every sentence in the files.

import { ROUNDING } from './learn/learnText';

/** The ? explanations, by term. A term that isn't here keeps the data's words. */
const GLOSSARY: Record<string, string> = {
  'Total worth':
    "The value of everything you have: your savings, your GICs and today's value of your fund units.",
  'Savings account':
    'A bank account that pays a little interest. You can take your money out at any time.',
  'On hold':
    "Money set aside for something that hasn't gone through yet, so it can't be used twice.",
  Available: 'Money in your savings that you can use right now.',
  'Interest rate': `How much a bank pays you for keeping your money there, written as a percent per year. ${ROUNDING}`,
  Inflation: 'A general rise in prices over time, so the same money buys a little less later.',
  GIC: 'A Guaranteed Investment Certificate. You lock in your money for a set time and earn a set interest rate. If you take it out early, you lose the interest.',
  Matures: 'When a GIC reaches its end date and pays back your money with its interest.',
  Maturity: 'The date a GIC ends and pays back your money with its interest.',
  'GIC ladder':
    'Several GICs that mature on different dates, so some of your money is always close to being available.',
  'Stock fund':
    "An investment that holds shares in many companies. It usually rises when those companies do well, and falls when they don't.",
  Diversification:
    'Spreading your money across different investments, so a loss in one affects only part of it.',
  Risk: 'How much the value of something can rise or fall. More risk can bring more growth, and bigger losses too.',
  'Money earned': 'What your money has earned: your total worth minus your net deposits.',
  'Unit price': 'The price of one unit of a fund. Funds are bought and sold in units.',
  Volatility: 'How much, and how quickly, a price rises and falls.',
};
export const glossaryWords = (term: string, text: string) => GLOSSARY[term] ?? text;

/** The badges, by key. */
const BADGES: Record<string, { name: string; earned: string; todo: string }> = {
  first_gic: { name: 'First GIC', earned: 'You bought your first GIC.', todo: 'Buy a GIC.' },
  gic_to_end: {
    name: 'Kept to maturity',
    earned: 'You kept a GIC until it matured and earned all its interest.',
    todo: 'Keep a GIC until it matures.',
  },
  drop_held: {
    name: 'Steady in a drop',
    earned: 'A fund fell more than 10%, and you kept it.',
    todo: 'Keep a fund for 30 days after a big drop.',
  },
  gic_ladder: {
    name: 'GIC ladder',
    earned: 'You had 3 GICs maturing on different days.',
    todo: 'Have 3 GICs of $10 or more that mature on different days.',
  },
  first_dollar: {
    name: 'First dollar of interest',
    earned: 'You earned your first $1.00 of interest.',
    todo: 'Earn $1.00 of interest.',
  },
  goal_reached: {
    name: 'Goal reached',
    earned: 'You saved enough to reach your goal.',
    todo: 'Save enough to reach your goal.',
  },
};
export const badgeWords = (key: string) =>
  BADGES[key] ?? { name: 'A badge', earned: 'You earned this badge.', todo: 'Not earned yet.' };

/** The notices on Home: what the data says, and what a student reads. */
const NOTICES: [title: RegExp, newTitle: string, body?: string][] = [
  [/Badge: First GIC!$/, 'New badge: First GIC', BADGES.first_gic.earned],
  [/Badge: Kept it to the end!$/, 'New badge: Kept to maturity', BADGES.gic_to_end.earned],
  [/Badge: Cool in a drop!$/, 'New badge: Steady in a drop', BADGES.drop_held.earned],
  [
    /Badge: Your first dollar of interest!$/,
    'New badge: First dollar of interest',
    BADGES.first_dollar.earned,
  ],
  [
    /^Your (\$[\d,.]+) deposit is in!$/,
    'Your $1 deposit is in your savings',
    'Your teacher approved it.',
  ],
  [/^Your agreement is signed!$/, 'Your agreement is signed', 'Your teacher has signed it too.'],
  [/^Your GIC is ready!$/, 'Your GIC has matured'],
];
export function noticeWords(
  title: string,
  body: string | null,
): { title: string; body: string | null } {
  for (const [from, to, words] of NOTICES)
    if (from.test(title))
      return { title: title.replace(from, to).replace(/^\P{L}+/u, ''), body: words ?? body };
  return { title, body: body?.replace(/^Tip: a /, 'A ') ?? null };
}

/** The line on a fund's big market day. */
export const marketNote = (body: string) =>
  body.startsWith('Big jump')
    ? "A big rise. One strong day doesn't tell you what comes next."
    : body.startsWith('Big drop')
      ? 'A big drop. Moves like this happen from time to time, and nobody knows what comes next.'
      : body;
