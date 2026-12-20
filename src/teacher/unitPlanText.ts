// The unit plan's own words for each moment. The moments, their days and their questions come from
// the lists the teacher view uses; the curriculum tags are the walkthrough's (src/demo/tour.ts).
// unitPlanText.test.ts checks the figures here against the data.

import type { MomentId } from '../demo/moments';

export const UNIT: Record<MomentId, { happens: string; tag: string }> = {
  first_funds: {
    happens:
      "The first fund orders go through at the day's closing price. From now on, the money in funds goes up and down with the market.",
    tag: 'Grade 8: saving, investing and risk',
  },
  first_interest: {
    happens:
      'Savings accounts pay interest for the first time. The amounts are tiny: a few cents for one month.',
    tag: 'Grade 8: calculating interest',
  },
  first_dividend: {
    happens: 'Funds pay out a share of company profits for the first time.',
    tag: 'Grade 8: saving, investing and risk',
  },
  first_gic: {
    happens:
      'The 1-year GIC reaches its end date and pays the interest it promised, then renews for another year.',
    tag: 'Grade 8: calculating interest',
  },
  year4_dip: {
    happens:
      'Funds are 15% to 22% below their highest prices. Savings and GICs keep earning interest.',
    tag: 'Grade 8: risk',
  },
  year6_drop: {
    happens:
      'Fund prices start to fall fast. In Month 3, time stops until each student decides: hold or sell? Press "Watch day by day" to take it slowly.',
    tag: 'Grade 8: saving, investing and risk',
  },
  year6_bottom: {
    happens:
      'Funds reach their lowest price of the drop, more than a third below their high. Nobody in the class knows yet that this is the bottom.',
    tag: 'Grade 8: saving, investing and risk',
  },
  year8_slide: {
    happens:
      'Funds have been sliding for most of the year. The Tech Fund is about 40% below its high, and the other two are down much less.',
    tag: 'Grade 8: comparing saving and investing over time',
  },
  end: {
    happens:
      'The ten years are over. Students see their final results, then open the reveal to learn which real years shaped their prices.',
    tag: 'Grade 8: risk',
  },
};
