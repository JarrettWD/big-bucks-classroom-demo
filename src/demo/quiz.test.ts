import { describe, expect, it } from 'vitest';
import { isDone, NO_ANSWERS, QUESTIONS, quizFrom, recall, suggest, withAnswer } from './quiz';

const every = [0, 1, 2].flatMap((a) =>
  [0, 1, 2].flatMap((b) => [0, 1, 2].map((c) => `${a}${b}${c}`)),
);

describe('the investor quiz', () => {
  it('suggests by how daring the answers are', () => {
    expect(['000', '110', '011'].map(suggest)).toEqual(['saver', 'saver', 'saver']);
    expect(['111', '121', '112'].map(suggest)).toEqual(['balanced', 'balanced', 'balanced']);
    expect(['222', '122', '212', '221'].map(suggest)).toEqual(['funds', 'funds', 'funds', 'funds']);
  });
  it('never points someone who would sell, or needs the money soon, at the riskiest plan', () => {
    for (const q of every)
      if (q[0] === '0' || q[1] === '0') expect(suggest(q), q).not.toBe('funds');
  });
  it('suggests nothing until every question is answered', () => {
    for (const q of [NO_ANSWERS, '1--', '12-'])
      expect([isDone(q), suggest(q)]).toEqual([false, null]);
    for (const q of every) expect(suggest(q), q).not.toBeNull();
  });
  it('keeps its answers in the address, and ignores anything else there', () => {
    expect(withAnswer(withAnswer(NO_ANSWERS, 1, 2), 0, 0)).toBe('02-');
    expect(quizFrom('?quiz=02-')).toBe('02-');
    for (const s of ['', '?quiz=', '?quiz=9', '?quiz=1234', '?quiz=abc'])
      expect(quizFrom(s)).toBe(NO_ANSWERS);
  });
  it('recalls the first answer at the drop, and says there’s no buying more here', () => {
    expect(QUESTIONS[0].answers[2]).toMatch(/^Buy more/);
    expect(recall('012')).toBe("You said you'd sell. What will you do?");
    expect(recall('112')).toBe("You said you'd wait. What will you do?");
    expect(recall('212')).toBe(
      "You said you'd buy more. In the full version you could. Here, will you hold or sell?",
    );
    expect(recall(undefined)).toBe('What will you do?');
  });
});
