// The topics on Coming soon.

export const SOON: {
  name: string;
  grade?: string;
  about: string;
  sample?: string;
  /** Some of it is in the demo already. */
  started?: boolean;
}[] = [
  {
    name: 'Budgeting: needs vs wants',
    grade: 'Grade 7',
    about:
      'Students plan a month of spending, sort needs from wants, and see what is left to save or invest.',
  },
  {
    name: 'Credit and consumer debt',
    grade: 'Grade 9',
    about:
      'What borrowing really costs: credit cards, minimum payments, and how interest works against you.',
    sample:
      'A $500 phone on a credit card at 20.99%, paying only the minimum (3% or $10, whichever is more), takes about 7 years to pay off and costs about $395 in interest.',
  },
  {
    name: 'Inflation, deeper',
    started: true,
    about:
      'The demo already shows what your money could buy next year. Next: why prices rise, and how interest rates respond.',
  },
];
