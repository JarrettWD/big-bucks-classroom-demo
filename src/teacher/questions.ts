// Discussion questions for each teaching moment (src/demo/moments.ts).

import type { MomentId } from '../demo/moments';

export const QUESTIONS: Record<MomentId, string[]> = {
  first_funds: [
    'You own a small piece of many companies now. What could make the price go up or down?',
    'Why might someone split their money between more than one fund?',
  ],
  first_interest: [
    'Why does the bank pay you to keep money there?',
    'The first payment is small. What could make it grow?',
  ],
  first_dividend: [
    'Where does a dividend come from?',
    'Would you spend it or invest it again? Why?',
  ],
  first_gic: [
    'What did you give up by locking the money away?',
    'Would you lock it up again? What would you check first?',
  ],
  year4_dip: [
    'How did you feel when your total went down?',
    'Did anything change about your plan, or only the price?',
    "Why did some students' totals barely move?",
  ],
  year6_drop: [
    'What would you want to know before deciding to sell?',
    'Is doing nothing also a decision?',
    'How is a drop in price different from losing the money for good?',
  ],
  year6_bottom: [
    'Could anyone know this was the lowest day?',
    'In this sample class, four students sold. What might they have been thinking?',
    'If you sold, how would you decide when to buy back?',
  ],
  year8_slide: [
    'This one was slow, not sudden. Which is harder to sit through?',
    'Savings rates went up this year. Who did that help?',
  ],
  end: [
    'Who took the most risk, and did it pay off?',
    'Was the top student smart, lucky or both?',
    "Would you make the same choices if you didn't know when the next drop was coming?",
  ],
};
