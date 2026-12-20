// The class's figures, worked out a second way from the students' own files.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { linesWithNames, NAMES_FILES, parseNames } from '../../scripts/ci/check-names';
import { market, readData } from '../test/data';
import { dropWords } from '../kid/class/ClassCards';
import { standing } from '../kid/class/PatienceBoard';
import {
  bothPaths,
  classHome,
  classRows,
  LAST,
  patienceBoard,
  type BoardFile,
  PATHS_DAY,
  spotlight,
  type DaysFile,
  type HomeFile,
  type SummaryFile,
} from './classData';
import { PLANS, SELL_DAY } from './plans';
import type { ClassResult, Results } from './demoData';
import { dateOf, type SeriesFile } from './rebuild';

const home = readData<HomeFile>('class-home.json');
const list = readData<DaysFile>('class-days.json');
const summary = readData<SummaryFile>('class-summary.json');
const days = market().days;
const balance = (id: string, day: number) => {
  const s = readData<SeriesFile>(`students/${id}/series.json`);
  const funds = Object.values(s.funds).reduce((n, f) => n + (f[day - 1] ?? 0), 0);
  return s.savings[day - 1] + s.gic[day - 1] + funds;
};

describe('the class average', () => {
  it('is every student’s total, shared out evenly, on every day', () => {
    expect([home.days, list.days]).toEqual([days, days]);
    expect([home.count, list.students.length]).toEqual([25, 25]);
    days.forEach((_, i) => {
      const sum = list.students.reduce((n, s) => n + s.total[i], 0);
      expect(home.average.total[i]).toBe(Math.round(sum / 25));
    });
    expect(home.average.total[0]).toBe(100_000);
  });
  it('mixes are whole percents that add up to 100', () => {
    const mixes = [
      ...home.average.mix,
      ...Object.values(home.students).flatMap((s) => s.mix),
      ...list.students.flatMap((s) => s.mix),
    ];
    expect(mixes.every((m) => m[0] + m[1] + m[2] === 100 && m.every(Number.isInteger))).toBe(true);
  });
});

describe('you vs the class', () => {
  it('your total is your own balance', () => {
    for (const p of PLANS)
      for (const id of [p.hold, p.sell])
        for (const day of [1, 400, SELL_DAY, 1908, 2997, LAST])
          expect(classHome(home, id, day).total).toBe(balance(id, day));
  });
  it('nobody else’s balance is in what the card is given', () => {
    const keys = Object.keys(classHome(home, 's01', LAST));
    expect(keys.sort()).toEqual(['average', 'averageMix', 'drop', 'line', 'mix', 'total']);
  });
  it('counts the others who sold, once their sales are in', () => {
    expect(classHome(home, 's01', SELL_DAY).drop).toBeNull();
    expect(classHome(home, 's01', 1908).drop).toEqual({ others: 4, count: 25 });
    expect(classHome(home, 's04', 1908).drop).toEqual({ others: 3, count: 25 });
    expect(dropWords(false, { others: 4, count: 25 })).toBe(
      'You held. 4 of your 24 classmates sold in the Year 6 drop.',
    );
    expect(dropWords(true, { others: 3, count: 25 })).toBe(
      'You sold. So did 3 of your 24 classmates.',
    );
  });
});

describe('both paths', () => {
  it('start in Year 7, Month 6, and are the two students’ own totals', () => {
    expect(dateOf(market().first_day, PATHS_DAY)).toBe('2121-06-01');
    const first = days.find((d) => d >= PATHS_DAY)!;
    for (const p of PLANS) {
      expect(bothPaths(home, p, days[days.indexOf(first) - 1])).toBeNull();
      for (const day of [first, 2997, LAST]) {
        const got = bothPaths(home, p, day)!;
        expect(got).toEqual({ hold: balance(p.hold, day), sell: balance(p.sell, day) });
        expect(got.hold).toBeGreaterThan(got.sell);
      }
    }
  });
});

describe('the patience board', () => {
  const board = readData<BoardFile>('class-board.json');
  const end = summary.students.map((s) => ({ ...s, final: s.points.at(-1)! }));
  const soldOnce = (s: (typeof end)[number]) => s.events.some((e) => e.event === 'sold');
  it('puts everyone who held ahead of everyone who sold', () => {
    const held = end.filter((s) => !soldOnce(s)).map((s) => s.final);
    const sold = end.filter(soldOnce).map((s) => s.final);
    expect([held.length, sold.length]).toEqual([18, 7]);
    expect(Math.min(...held)).toBeGreaterThan(Math.max(...sold));
  });
  it('has the All in funds holder in the top 5', () => {
    const b = patienceBoard(board, summary, 's02', LAST)!;
    expect(b.short).toBe(0);
    expect(b.top.map((t) => t.id)).toContain('s02');
  });
  it('every month: the right points, the top places, and how far off', () => {
    board.month_ends.forEach((day, m) => {
      const now = summary.students.map((s) => s.points[m]).sort((a, b) => b - a);
      for (const id of Object.keys(board.students)) {
        const b = patienceBoard(board, summary, id, day)!;
        expect(b.points).toBe(summary.students.find((s) => s.id === id)!.points[m]);
        // Their own place, counted the long way.
        expect(now.indexOf(b.points) + 1).toBe(b.place);
        expect(now.filter((p) => p === b.points)).toHaveLength(b.tied + 1);
        const listed = b.top.find((t) => t.id === id);
        if (listed) expect([listed.place, listed.nickname]).toEqual([b.place, b.nickname]);
        expect(b.short).toBe(Math.max(0, now[4] - b.points));
        expect(b.top.map((t) => t.points)).toEqual(now.slice(0, b.top.length));
        expect(now.filter((p) => p >= now[4])).toHaveLength(b.top.length + b.alsoTied);
      }
    });
  });
  it('says where they stand, ties and all', () => {
    const b = { top: [], alsoTied: 0, nickname: 'Cozy Acorn', points: 20 };
    const at = (place: number, tied: number, short = 0) => standing({ ...b, place, tied, short });
    expect(at(1, 15)).toBe("You: 20 pts. You're tied for 1st with 15 others.");
    expect(at(2, 1)).toBe("You: 20 pts. You're tied for 2nd with 1 other.");
    expect(at(3, 0)).toBe("You: 20 pts. You're in 3rd place.");
    expect(at(11, 0, 83)).toBe("You: 20 pts. You're in 11th place. 83 more to reach the top 5.");
    expect(at(22, 0, 5)).toContain('22nd');
  });
  it('never goes down, has no money in it, and waits for the first month’s end', () => {
    for (const s of summary.students)
      expect(s.points.every((p, i) => i === 0 || p >= s.points[i - 1])).toBe(true);
    expect(JSON.stringify(board)).not.toMatch(/cents|total|\$/);
    expect(patienceBoard(board, summary, 's01', 30)).toBeNull();
    expect(patienceBoard(board, summary, 's01', 31)).not.toBeNull();
  });
  it('nicknames: one each, nobody’s real name, and none on the private list when it’s here', () => {
    const nicknames = list.students.map((s) => s.nickname);
    expect(new Set(nicknames).size).toBe(25);
    const names = list.students.map((s) => s.name);
    expect(linesWithNames(nicknames.join('\n'), names)).toEqual([]);
    const file = NAMES_FILES.find((f) => existsSync(f));
    // Lines only: a failure never prints a name.
    if (file)
      expect(linesWithNames(nicknames.join('\n'), parseNames(readFileSync(file, 'utf8')))).toEqual(
        [],
      );
  });
});

describe('the teacher’s class list', () => {
  const on = (day: number) => classRows(list, summary, day);
  it('has every student, with totals that match their own files', () => {
    for (const p of PLANS)
      expect(on(LAST).find((r) => r.id === p.hold)!.total).toBe(balance(p.hold, LAST));
    expect(on(LAST)).toHaveLength(25);
    expect(on(1).every((r) => r.total === 100_000 && r.sold.length === 0)).toBe(true);
    expect(
      on(LAST)
        .flatMap((r) => r.badges)
        .every((b) => b.name && b.key),
    ).toBe(true);
  });
  it('says who sold, and only once they have', () => {
    const sold = (day: number) => on(day).filter((r) => r.sold.length).length;
    expect([sold(1890), sold(SELL_DAY), sold(1908), sold(LAST)]).toEqual([0, 1, 4, 7]);
    expect(on(1908).find((r) => r.id === 's19')!.sold).toEqual(['Sold some in the Year 6 drop']);
  });
  it('has a line about the class on any day', () => {
    const line = (day: number) => spotlight(summary, on(day), day);
    expect(line(1)).toBe('Everyone starts with $1,000.');
    expect(line(400)).toMatch(/^\d+ of 25 have money in savings, GICs and funds\.$/);
    expect(line(1878)).toBe('Funds are falling in the Year 6 drop. Nobody has sold so far.');
    expect(line(1908)).toBe('4 students sold during the Year 6 drop. 21 held on.');
    expect(line(LAST)).toBe('3 students sold during the Year 8 slide. 22 held on.');
  });
});

describe('the results for the reveal', () => {
  const results = readData<Results>('class-results.json');
  const all = [...results.top, results.slow];
  const end = classRows(list, summary, LAST);
  it('lists the real top 5 by money, in order, with the class’s own totals', () => {
    const byMoney = [...end].sort((a, b) => b.total - a.total).slice(0, 5);
    expect(results.top.map(({ id, nickname, total }) => ({ id, nickname, total }))).toEqual(
      byMoney.map(({ id, nickname, total }) => ({ id, nickname, total })),
    );
    expect(results.slow.total).toBe(end.find((s) => s.id === results.slow.id)!.total);
    for (const r of all) expect(r.funds).toBeLessThanOrEqual(r.total);
  });
  it('the replay: totals only, and what the reveal says about them is true', () => {
    for (const r of all) expect(Object.keys(r.replay).sort()).toEqual(['before', 'total']);
    const lost = (r: ClassResult) => 1 - r.replay.total / r.replay.before;
    // "The leaders lost more than a quarter of their money."
    for (const r of results.top) {
      expect(lost(r)).toBeGreaterThan(0.25);
      expect(lost(r)).toBeLessThan(1 / 3);
    }
    // "Slow & Steady lost almost nothing."
    expect(Math.abs(lost(results.slow))).toBeLessThan(0.01);
    // "Investing still came out ahead, but when the drop came changed the result a lot."
    for (const r of results.top) {
      expect(r.replay.total).toBeGreaterThan(results.slow.replay.total);
      expect(r.replay.total).toBeLessThan(r.total * 0.7);
    }
  });
});
