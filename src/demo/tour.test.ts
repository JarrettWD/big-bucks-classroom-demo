// The walkthrough's steps, and docs/tour-script.md: the same words, to read and review.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { market } from '../test/data';
import { dayFromAddress } from './plans';
import { afterTour, ENDING, STEP_COUNT, STEPS, TOUR, tourAt, tourFrom } from './tour';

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

Linked to Alberta's draft grades 7–9 curriculum (piloting 2026/27).

${steps.join('\n')}
## The ending: ${ENDING.title}

Each line is a button:

${ENDING.tries.map((t) => `- ${t.words}`).join('\n')}
- ${ENDING.feedback}, which opens the form in a new tab
`;
}

describe('the walkthrough', () => {
  it('has 11 steps in order, each at a real part of a real day', () => {
    expect([...new Set(STEPS.map((s) => s.n))]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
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
  it('closing it clears its samples, and the ways on never had them', () => {
    for (const s of STEPS) {
      const [path, search = ''] = tourAt(s.id).split('?');
      expect(afterTour(path, search)).not.toMatch(/quiz=|choice=|board=|tips=|tour=/);
    }
    expect(afterTour('/kid', '?plan=balanced&day=2003&choice=hold&board=on&tour=9b')).toBe(
      '/kid?plan=balanced&day=2003',
    );
    for (const t of ENDING.tries) expect(t.to).not.toMatch(/quiz=|choice=|board=|tips=/);
  });
  it(`matches ${DOC}`, () => {
    if (process.env.WRITE_TOUR) writeFileSync(DOC, script());
    expect(existsSync(DOC)).toBe(true);
    expect(readFileSync(DOC, 'utf8').replace(/\r/g, '')).toBe(script());
  });
});
