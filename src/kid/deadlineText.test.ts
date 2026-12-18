// A passed deadline, worded kindly.
import { describe, expect, it } from 'vitest';
import { GIC_TIME_UP, gicGoesToSavings, requestRanOut } from './deadlineText';

describe('a GIC whose days to choose are over', () => {
  it("says time's up and where the money goes tonight", () => {
    expect(`${GIC_TIME_UP} ${gicGoesToSavings(3007)}`).toBe(
      "Time's up for this GIC. Your $30.07 goes into your savings tonight.",
    );
  });
});

describe('a request past its days', () => {
  it('a withdrawal says its money stays on hold until it is cancelled', () => {
    expect(requestRanOut('withdraw', true)).toBe(
      'This request ran out of time. It will be cancelled tonight, and its money is no longer on hold after that.',
    );
  });
  it('a deposit holds nothing', () => {
    expect(requestRanOut('deposit', true)).toBe(
      'This request ran out of time. It will be cancelled tonight.',
    );
  });
  it("says tomorrow evening when tonight's run is already done", () => {
    expect(requestRanOut('deposit', false)).toBe(
      'This request ran out of time. It will be cancelled tomorrow evening.',
    );
    expect(requestRanOut('withdraw', false)).toContain('cancelled tomorrow evening, and its money');
  });
  it('never shames or nags', () => {
    const words = [
      GIC_TIME_UP,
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
