// The walkthrough's steps, and docs/tour-script.md: the same words, to read and review.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { market } from '../test/data';
import { dayFromAddress } from './plans';
import { ENDING, STEP_COUNT, STEPS, TOUR, tourAt, tourFrom } from './tour';

const DOC = 'docs/tour-script.md';
/** Run with WRITE_TOUR=1 to write the file again after changing the words. */
function script(): string {
  const steps = STEPS.map((s) => {
    const parts = STEPS.filter((x) => x.n === s.n);
    const part = parts.length > 1 ? `, part ${parts.indexOf(s) + 1} of ${parts.length}` : '';
    return `## Step ${s.n} of ${STEP_COUNT}${part}: ${s.title}\n\n${s.words}\n\n**Curriculum tag:** ${s.tag}\n`;
  });
  return `# Tour script

The teacher walkthrough, word for word: ${STEP_COUNT} steps, then "${ENDING.title}". Steps 7 and 9 have
two parts. The words live in \`src/demo/tour.ts\`, and a test checks that this file matches.

The curriculum tags have not been checked against the published Alberta curriculum.

${steps.join('\n')}
## The ending: ${ENDING.title}

Each line is a button:

${ENDING.tries.map((t) => `- ${t.words}`).join('\n')}
- ${ENDING.feedback}, which opens the form in a new tab
`;
}

describe('the walkthrough', () => {
  it('has 10 steps in order, each at a real part of a real day', () => {
    expect([...new Set(STEPS.map((s) => s.n))]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const s of STEPS) {
      expect(TOUR).toHaveProperty(s.anchor);
      const day = dayFromAddress(s.at.split('?')[1] ?? '');
      if (day) expect(market().days).toContain(day);
    }
  });
  it('keeps its step in the address', () => {
    for (const { id } of STEPS) expect(tourFrom(tourAt(id).split('?')[1])).toBe(id);
    expect(tourFrom(tourAt('done').split('?')[1])).toBe('done');
    expect(tourFrom('tour=99')).toBeNull();
    expect(tourFrom('')).toBeNull();
  });
  it(`matches ${DOC}`, () => {
    if (process.env.WRITE_TOUR) writeFileSync(DOC, script());
    expect(existsSync(DOC)).toBe(true);
    expect(readFileSync(DOC, 'utf8').replace(/\r/g, '')).toBe(script());
  });
});
