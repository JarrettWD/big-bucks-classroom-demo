// A passed deadline, worded kindly.
import { describe, expect, it } from 'vitest';
import { gicGoesToSavings, requestRanOut } from './deadlineText';

describe('a GIC whose days to choose are over', () => {
  it('says why, and where the money goes tonight', () => {
    expect(gicGoesToSavings(3007)).toBe(
      "You didn't choose what to do with this GIC, so its $30.07 moves to your savings tonight.",
    );
  });
});

describe('a request past its days', () => {
  it('a withdrawal says its money stays on hold until it is cancelled', () => {
    expect(requestRanOut('withdraw', true)).toBe(
      'This request has expired. It will be cancelled tonight, and its money is no longer on hold after that.',
    );
  });
  it('a deposit holds nothing', () => {
    expect(requestRanOut('deposit', true)).toBe(
      'This request has expired. It will be cancelled tonight.',
    );
  });
  it("says tomorrow evening when tonight's run is already done", () => {
    expect(requestRanOut('deposit', false)).toBe(
      'This request has expired. It will be cancelled tomorrow evening.',
    );
    expect(requestRanOut('withdraw', false)).toContain('cancelled tomorrow evening, and its money');
  });
  it('never shames or nags', () => {
    const words = [
      gicGoesToSavings(100),
      requestRanOut('withdraw', true),
      requestRanOut('deposit', false),
    ]
      .join(' ')
      .toLowerCase();
    for (const bad of ['should have', 'missed', 'forgot', 'too late', 'late'])
      expect(words).not.toContain(bad);
  });
});
