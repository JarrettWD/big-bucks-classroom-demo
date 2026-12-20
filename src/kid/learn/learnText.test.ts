// The learning features' wording and which graphs each view shows.
import { describe, expect, it } from 'vitest';
import { visibleTabs } from '../graphs/graphData';
import {
  fundsInflation,
  gicInflation,
  gicsGrowing,
  interestNote,
  readyOn,
  savingsInflation,
  startLine,
  statementName,
  TEXT,
  totalInflation,
  totalInflationNote,
} from './learnText';

describe('what-if wording teaches, never scolds', () => {
  const all = [
    TEXT.whatIfIntro,
    TEXT.whatIfClose,
    TEXT.whatIfYours,
    TEXT.whatIfSavings,
    TEXT.whatIfGics,
    TEXT.whatIfTech,
    ...TEXT.whatIfHowLines,
  ].join(' ');
  it.each(['lost', 'lose', 'could have', 'should have', 'wrong', 'mistake', 'better choice'])(
    'never says "%s"',
    (w) => {
      expect(all.toLowerCase()).not.toMatch(new RegExp(`\\b${w}\\b`));
      // (and the check itself works: it would catch the word in a sentence)
      expect(`you ${w} here`).toMatch(new RegExp(`\\b${w}\\b`));
    },
  );
  it('starts with what would have happened, and ends with nobody knowing ahead', () => {
    expect(TEXT.whatIfIntro).toBe(
      "Here's what would have happened if all the money you put in had gone into just one place.",
    );
    expect(TEXT.whatIfClose).toContain('Nobody can know ahead of time.');
  });
  it('says GICs still growing, so early GICs never look worse', () => {
    expect(gicsGrowing(1)).toBe('GIC interest is paid when each GIC matures. 1 is still growing.');
    expect(gicsGrowing(3)).toBe('GIC interest is paid when each GIC matures. 3 are still growing.');
    expect(gicsGrowing(0)).toBeNull();
  });
});

describe('the reflection box', () => {
  it('says the teacher can see it, and that it can be skipped', () => {
    expect(TEXT.reflectTitle).toBe('Why did you sell?');
    expect(TEXT.reflectNote).toBe(
      'In the full version, your teacher can see this. In this demo, nothing is saved.',
    );
    expect(TEXT.reflectSkipNote).toBe('You can skip this.');
  });
});

describe('statements', () => {
  it('names the year and the month', () => {
    expect(statementName('2117-10-01')).toBe('Year 3, Month 10 statement');
  });
  it('says when a month will be ready', () => {
    expect(readyOn('2117-10-01', '2117-11-01')).toBe(
      'Your Month 10 statement will be ready on Year 3, Month 11, day 1.',
    );
  });
  it("says where this month's interest shows (it is paid on the 1st of the next month)", () => {
    expect(interestNote('2117-10-01')).toBe(
      'Your Month 10 interest is paid on Year 3, Month 11, day 1, so it shows on your Month 11 statement.',
    );
    expect(interestNote('2117-12-01')).toBe(
      'Your Month 12 interest is paid on Year 4, Month 1, day 1, so it shows on your Month 1 statement.',
    );
    // The last month's is paid on the final snapshot; there's no statement after it.
    expect(interestNote('2124-12-01')).toBe(
      'Your Month 12 interest is paid at the end of Year 10.',
    );
  });
  it('marks a first, partial month', () => {
    expect(startLine('2117-10-10', true)).toBe(
      'Starting balance (Year 3, Month 10, day 10, when your account opened)',
    );
    expect(startLine('2117-11-01', false)).toBe('Starting balance');
  });
});

describe('the inflation view', () => {
  it('words savings gently, from the data’s figures', () => {
    expect(
      savingsInflation(
        { now_cents: 18367, savings_rate: '2.000', in_a_year_cents: 18738, buys_like_cents: 18370 },
        '2.0',
      ),
    ).toBe(
      "In a year, at today's 2.0% savings rate, your $183.67 would grow to about $187.38. Prices usually go up too, about 2.0% a year right now, so it would buy about what $183.70 buys today.",
    );
  });
  it('writes rates the same way as everywhere else: "1.0%", never "1%"', () => {
    const line = savingsInflation(
      { now_cents: 7511, savings_rate: '1.000', in_a_year_cents: 7595, buys_like_cents: 7446 },
      '2.0',
    );
    expect(line).toContain("at today's 1.0% savings rate");
    expect(line).toContain('about 2.0% a year right now');
    expect(line).not.toMatch(/\b1%|\b2%/);
  });
  it('words a GIC to when it matures', () => {
    expect(
      gicInflation({
        at_maturity_cents: 10075,
        buys_like_cents: 10030,
        maturity_date: '2118-01-10',
      }),
    ).toBe(
      'When it matures on Year 4, Month 1, day 10, it pays $100.75. With prices going up meanwhile, that buys about what $100.30 buys today.',
    );
  });
  // One card for the funds, with a closing line that's only ever true.
  const big = { fund: 'big', name: 'Big Companies' };
  const tech = { fund: 'tech', name: 'Tech' };
  const canada = { fund: 'canada', name: 'Canada' };
  it('one card: the intro, a line per fund to one decimal, all three ahead of prices', () => {
    expect(
      fundsInflation(
        [
          { ...big, year_change_pct: '8.69' },
          { ...tech, year_change_pct: '8.94' },
          { ...canada, year_change_pct: '17.40' },
        ],
        '2.0',
      ),
    ).toEqual({
      intro: "Funds don't have a set rate. They go up and down. Over the past year:",
      lines: ['Big Companies Fund: up 8.7%', 'Tech Fund: up 8.9%', 'Canada Fund: up 17.4%'],
      closing: 'All 3 grew more than prices did (about 2.0%).',
    });
  });
  it('never claims they all beat prices when one grew less or went down', () => {
    const t = fundsInflation(
      [
        { ...big, year_change_pct: '1.20' },
        { ...tech, year_change_pct: '-4.06' },
        { ...canada, year_change_pct: '9.00' },
      ],
      '2.0',
    );
    expect(t.lines).toEqual([
      'Big Companies Fund: up 1.2%',
      'Tech Fund: down 4.1%',
      'Canada Fund: up 9.0%',
    ]);
    expect(t.closing).toBe(
      'The Canada Fund grew more than prices did (about 2.0%). The Big Companies Fund grew less than prices did (about 2.0%), so it buys a little less than a year ago. The Tech Fund went down, so it buys less than a year ago.',
    );
    expect(t.closing).not.toMatch(/\ball\b|both/i);
  });
  it('compares at the one decimal shown, says "both" for two, and "it" for one', () => {
    // 2.04% shows as 2.0%, the same as prices: "about as much", not "more".
    expect(fundsInflation([{ ...big, year_change_pct: '2.04' }], '2.0').closing).toBe(
      'The Big Companies Fund grew about as much as prices did (about 2.0%).',
    );
    expect(
      fundsInflation(
        [
          { ...big, year_change_pct: '5' },
          { ...canada, year_change_pct: '6' },
        ],
        '2.0',
      ).closing,
    ).toBe('Both grew more than prices did (about 2.0%).');
    expect(fundsInflation([{ ...canada, year_change_pct: '6' }], '2.0').closing).toBe(
      'It grew more than prices did (about 2.0%).',
    );
    // Two funds below prices: "they buy".
    expect(
      fundsInflation(
        [
          { ...big, year_change_pct: '-1' },
          { ...canada, year_change_pct: '-2' },
        ],
        '2.0',
      ).closing,
    ).toBe(
      'The Big Companies Fund and the Canada Fund went down, so they buy less than a year ago.',
    );
  });
  it('a fund without a year of prices is listed, and left out of the comparison', () => {
    const t = fundsInflation(
      [
        { ...big, year_change_pct: null },
        { ...canada, year_change_pct: '9' },
      ],
      '2.0',
    );
    expect(t.lines[0]).toBe('Big Companies Fund: not a full year of prices yet');
    expect(t.closing).toBe('It grew more than prices did (about 2.0%).');
    expect(fundsInflation([{ ...big, year_change_pct: null }], '2.0').closing).toBeNull();
  });
  it('the Total card has the whole thought, never half of one', () => {
    expect(totalInflationNote('2.0')).toBe(
      "Prices usually go up a little each year (about 2.0% right now), so the same money buys a bit less later. That's normal. It's one reason people use GICs and funds too.",
    );
    expect(totalInflationNote('2.5')).toContain('about 2.5% right now');
  });
  it('the Total card uses the student’s own figures', () => {
    expect(totalInflation({ now_cents: 9518, buys_like_cents: 9331 }, '2.0')).toBe(
      "Prices go up about 2.0% a year, so if it didn't grow at all, next year your $95.18 would buy about what $93.31 buys today. To keep up, your money has to grow as fast as prices do.",
    );
    expect(totalInflation({ now_cents: '123456', buys_like_cents: '121035' }, '2.0')).toContain(
      'your $1,234.56 would buy about what $1,210.35 buys today',
    );
    // Nothing at all yet: the general note, not "$0.00 would buy about what $0.00 buys".
    expect(totalInflation({ now_cents: 0, buys_like_cents: 0 }, '2.0')).toBe(
      totalInflationNote('2.0'),
    );
  });
  it('the switch asks a question, says what a tap does, and explains the extra lines', () => {
    expect(TEXT.whatBuy).toBe('Will my money buy as much next year?');
    expect([TEXT.whatBuyShow, TEXT.whatBuyHide]).toEqual(['Show', 'Hide']);
    expect(TEXT.whatBuyHint).toBe(
      'The highlighted lines on each card show what your money could buy later on. Tap again to hide them.',
    );
  });
  it('is never scary', () => {
    const words = [
      totalInflationNote('2.0'),
      totalInflation({ now_cents: 9518, buys_like_cents: 9331 }, '2.0'),
      TEXT.whatBuyHint,
      fundsInflation([{ ...big, year_change_pct: '-3' }], '2.0').closing,
      savingsInflation(
        { now_cents: 1, savings_rate: 1, in_a_year_cents: 1, buys_like_cents: 1 },
        '2',
      ),
    ]
      .join(' ')
      .toLowerCase();
    for (const w of ['losing', 'lose', 'shrink', 'danger', 'bad']) expect(words).not.toContain(w);
  });
});

describe('graphs in each view', () => {
  it('detailed: one row of four tabs, plus What if? only when its switch is on', () => {
    expect(visibleTabs('detailed', {})).toEqual(['worth', 'mix', 'gics', 'funds']);
    expect(visibleTabs('detailed', { whatif: true, markets: true })).toEqual([
      'worth',
      'mix',
      'gics',
      'funds',
      'whatif',
    ]);
  });
  it('basic: two graphs, and the what-if when it is on', () => {
    expect(visibleTabs('basic', {})).toEqual(['worth', 'mix']);
    expect(visibleTabs('basic', { whatif: true })).toEqual(['worth', 'mix', 'whatif']);
  });
});
