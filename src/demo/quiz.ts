// "What kind of investor are you?": the three questions, and the plan their answers suggest.
// The answers live in the address as three digits, one per question: quiz=120. A "-" is a question
// not answered yet.

import type { PlanId } from './plans';

export interface Question {
  ask: string;
  /** From the most careful (0) to the most daring (2). */
  answers: [string, string, string];
}
export const QUESTIONS: Question[] = [
  {
    ask: 'If your money dropped 30% in a month, what would you do?',
    answers: ["Sell, so I don't lose more", 'Wait and see', 'Buy more while prices are low'],
  },
  {
    ask: 'When will you want to spend this money?',
    answers: ['In the next year or two', 'In about five years', 'Not for ten years or more'],
  },
  {
    ask: 'Which sounds most like you?',
    answers: [
      "I'd rather grow slowly and avoid big drops",
      "I'm fine with some ups and downs",
      'I want the most growth, even if it means big drops',
    ],
  },
];

export const NO_ANSWERS = '---';
export const isDone = (quiz: string) => /^[012]{3}$/.test(quiz);
/** The answers in an address; anything else is a quiz not started. */
export const quizFrom = (search: string): string => {
  const quiz = new URLSearchParams(search).get('quiz') ?? '';
  return /^[012-]{3}$/.test(quiz) ? quiz : NO_ANSWERS;
};
export const withAnswer = (quiz: string, question: number, answer: number) =>
  quiz.slice(0, question) + String(answer) + quiz.slice(question + 1);

/**
 * The suggested plan. Someone who would sell in a drop, or needs the money soon, is never pointed
 * at the riskiest one.
 */
export function suggest(quiz: string): PlanId | null {
  if (!isDone(quiz)) return null;
  const [drop, when, like] = [...quiz].map(Number);
  const daring = drop + when + like;
  if (daring <= 2) return 'saver';
  return daring >= 5 && drop > 0 && when > 0 ? 'funds' : 'balanced';
}

/** What to say at the drop to someone who took the quiz. */
export function recall(quiz: string | undefined): string {
  switch (quiz?.[0]) {
    case '0':
      return "You said you'd sell. What will you do?";
    case '1':
      return "You said you'd wait. What will you do?";
    case '2':
      return "You said you'd buy more. In the full version you could. Here, will you hold or sell?";
    default:
      return 'What will you do?';
  }
}
