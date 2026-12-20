// The generated files in public/demo-data: whole cents, sums that add up, made-up dates only,
// ten years for every student you can pick, and a small enough folder. (The engine itself
// never runs here: the export script has already matched every answer against it.)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  dateOf,
  yearPath,
  type HistoryFile,
  type MarketFile,
  type PricesFile,
  type SeriesFile,
  type YearFile,
} from './rebuild';

const ROOT = join(__dirname, '..', '..', 'public', 'demo-data');
const read = <T>(path: string) => JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as T;
function files(dir = ''): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((name) => {
    const path = dir ? `${dir}/${name}` : name;
    return statSync(join(ROOT, path)).isDirectory() ? files(path) : [path];
  });
}
/** Every value in a file, with the name it's under. */
function walk(v: unknown, see: (key: string, value: unknown) => void, key = ''): void {
  if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) walk(x, see, Array.isArray(v) ? key : k);
  else see(key, v);
}

const all = files();
const json = all.filter((f) => f.endsWith('.json'));
const market = read<MarketFile>('market.json');
const students = read<{ students: { id: string; name: string }[] }>('class.json').students;
const FUNDS = ['big', 'tech', 'canada'];
const YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LAST = 3654;

describe('the demo data files', () => {
  it('come to less than 20 MB', () => {
    const bytes = all.reduce((n, f) => n + statSync(join(ROOT, f)).size, 0);
    expect(bytes).toBeGreaterThan(5e6);
    expect(bytes).toBeLessThan(20e6);
  });

  it('are all that’s served: no notes about them, and nothing says which one has the real years', () => {
    expect(all.filter((f) => !f.endsWith('.json'))).toEqual([]);
    const pub = join(ROOT, '..');
    const served = readdirSync(pub, { recursive: true, encoding: 'utf8' }).filter((f) =>
      /\.(md|json|txt|html)$/.test(f),
    );
    expect(served.filter((f) => /reveal\.json/.test(readFileSync(join(pub, f), 'utf8')))).toEqual(
      [],
    );
  });

  it('list exactly the six students you can pick, and have files for just those', () => {
    expect(students.map((s) => s.name)).toEqual(['Jordan', 'Priya', 'Sam', 'Maya', 'Leo', 'Aiden']);
    expect(readdirSync(join(ROOT, 'students')).sort()).toEqual(students.map((s) => s.id).sort());
  });

  it('hold whole cents everywhere', () => {
    const bad: string[] = [];
    let seen = 0;
    for (const f of json)
      walk(read(f), (k, v) => {
        // (Interest on $100 can be under a cent, and is written as a decimal on purpose.)
        if (!/cents$/.test(k) || v === null) return;
        seen++;
        if (!Number.isSafeInteger(v)) bad.push(`${f} ${k}: ${String(v)}`);
      });
    expect(seen).toBeGreaterThan(10_000);
    expect(bad).toEqual([]);
  });

  it('name no real date: only the made-up years, except in the reveal', () => {
    const bad: string[] = [];
    for (const f of json.filter((x) => x !== 'reveal.json'))
      walk(read(f), (k, v) => {
        if (typeof v !== 'string') return;
        // A 2-year GIC bought at the end, and the GIC graph's two years ahead, reach 2127.
        for (const [, y] of v.matchAll(/\b(\d{4})-\d\d(?:-\d\d)?/g))
          if (Number(y) < 2114 || Number(y) > 2127) bad.push(`${f} ${k}: ${v}`);
        if (/(?<![\d.,$])(19|20)\d\d(?![\d.,])/.test(v)) bad.push(`${f} ${k}: ${v}`);
      });
    expect(bad).toEqual([]);
  });

  it('have weekly snapshots for ten years, and daily ones around the Year 6 drop', () => {
    expect(market.first_day).toBe('2115-01-01');
    expect(market.days[0]).toBe(1);
    expect(market.days.at(-1)).toBe(LAST);
    expect(dateOf(market.first_day, LAST)).toBe('2125-01-01');
    const gaps = market.days.slice(1).map((d, i) => d - market.days[i]);
    expect(Math.max(...gaps)).toBe(7);
    expect(Math.min(...gaps)).toBe(1);
    const dates = market.days.map((d) => dateOf(market.first_day, d));
    expect(dates.filter((d) => d >= '2120-02-05' && d <= '2120-04-01')).toHaveLength(57);
    for (const y of YEARS)
      expect(dates.filter((d) => d.startsWith(String(2114 + y))).length).toBeGreaterThanOrEqual(52);
  });

  it('have made-up daily closes for the three funds', () => {
    const { funds, note_texts } = read<PricesFile>('prices.json');
    expect(Object.keys(funds).sort()).toEqual([...FUNDS].sort());
    for (const f of Object.values(funds)) {
      expect(f.days).toHaveLength(f.closes.length);
      expect(f.days.length).toBeGreaterThan(2500);
      expect(f.days.every((d, i) => i === 0 || d > f.days[i - 1])).toBe(true);
      expect(f.closes.every((c) => c > 0 && Math.abs(c * 100 - Math.round(c * 100)) < 1e-6)).toBe(
        true,
      );
      expect(f.notes.every(([, t]) => note_texts[t])).toBe(true);
    }
  });
});

describe.each(students)('$name', ({ id }) => {
  const series = read<SeriesFile>(`students/${id}/series.json`);
  const history = read<HistoryFile>(`students/${id}/history.json`);
  const years = YEARS.map((y) => read<YearFile>(yearPath(id, y)).reads);

  it('has a figure for every day', () => {
    const lists = [series.savings, series.gic, ...FUNDS.map((f) => series.funds[f])];
    for (const list of lists) {
      expect(list).toHaveLength(LAST);
      expect(list.every((c) => c === null || (Number.isSafeInteger(c) && c >= 0))).toBe(true);
    }
    expect(series.money_in).toEqual([[0, 100_000]]);
  });

  it('has every read in Year 1 to Year 10, from the year’s first snapshot', () => {
    years.forEach((reads, i) => {
      const first = market.days.find((d) =>
        dateOf(market.first_day, d).startsWith(String(2115 + i)),
      );
      for (const [name, list] of Object.entries(reads)) expect(list[0][0], name).toBe(first);
      expect(reads.balances.length).toBeGreaterThan(5);
    });
  });

  it('has totals that equal their parts, and match the day-by-day figures', () => {
    type B = Record<string, number>;
    type Funds = { fund_id: string; value_cents: number }[];
    for (const reads of years) {
      for (const [day, value] of reads.balances) {
        const b = value as B;
        expect(b.savings_cents + b.gic_cents + b.stock_value_cents).toBe(b.total_worth_cents);
        expect(b.available_cents).toBe(b.savings_cents - b.held_cents);
        expect(b.savings_cents).toBe(series.savings[day - 1]);
        expect(b.gic_cents).toBe(series.gic[day - 1]);
        const funds = FUNDS.reduce((n, f) => n + (series.funds[f][day - 1] ?? 0), 0);
        expect(b.stock_value_cents).toBe(funds);
      }
      for (const [day, value] of reads.fund_overview)
        for (const f of value as Funds)
          expect(f.value_cents).toBe(series.funds[f.fund_id][day - 1] ?? 0);
      for (const [day, value] of reads.my_mix) {
        const rows = value as { value_cents: number; mix_pct: number }[];
        const total = years
          .flatMap((y) => y.balances)
          .filter(([d]) => d <= day)
          .at(-1)![1] as B;
        expect(rows.reduce((n, r) => n + r.value_cents, 0)).toBe(total.total_worth_cents);
        expect(rows.reduce((n, r) => n + r.mix_pct, 0)).toBe(100);
      }
    }
  });

  it('has 120 statements, each starting where the last one ended', () => {
    type S = Record<string, number> & { ready: boolean; balanced: boolean };
    const months = Object.keys(history.statements).sort();
    expect(months).toHaveLength(120);
    let end = 0;
    for (const m of months) {
      const s = history.statements[m] as S;
      expect(s.ready && s.balanced, m).toBe(true);
      expect(s.start_cents, m).toBe(end);
      end =
        s.start_cents +
        s.money_in_cents -
        s.money_out_cents +
        s.interest_cents +
        s.dividends_cents +
        s.fund_gains_cents +
        s.fixes_cents;
      expect(s.end_cents, m).toBe(end);
    }
  });
});

describe('the whole class, month by month', () => {
  interface Row {
    id: string;
    name: string;
    total: number[];
    savings: number[];
    gic: number[];
    funds: Record<string, number[]>;
    badges: { badge: string; on: string }[];
    events: { event: string; during: string; on?: string; funds?: string[]; cents?: number }[];
  }
  const c = read<{ month_ends: number[]; students: Row[] }>('class-summary.json');
  const during = (id: string, p: string) =>
    c.students.find((s) => s.id === id)!.events.filter((e) => e.during === p);

  it('has 25 students and 120 months, each total the sum of its parts', () => {
    expect(c.students).toHaveLength(25);
    expect(new Set(c.students.map((s) => s.name)).size).toBe(25);
    expect(c.month_ends).toHaveLength(120);
    for (const s of c.students) {
      expect(s.total).toHaveLength(120);
      s.total.forEach((t, i) => {
        const parts = [s.savings[i], s.gic[i], ...FUNDS.map((f) => s.funds[f][i])];
        expect(parts.every(Number.isSafeInteger)).toBe(true);
        expect(parts.reduce((a, b) => a + b, 0)).toBe(t);
      });
    }
  });

  it('agrees with each student’s own figures', () => {
    for (const { id } of students) {
      const series = read<SeriesFile>(`students/${id}/series.json`);
      const row = c.students.find((s) => s.id === id)!;
      c.month_ends.forEach((d, i) => {
        expect(row.savings[i]).toBe(series.savings[d - 1]);
        expect(row.gic[i]).toBe(series.gic[d - 1]);
      });
    }
  });

  it('knows who held and who sold in the Year 6 drop', () => {
    for (const id of ['s01', 's02', 's03'])
      expect(during(id, 'year6_drop')).toEqual([{ event: 'held', during: 'year6_drop' }]);
    for (const id of ['s04', 's05', 's06'])
      expect(during(id, 'year6_drop')).toEqual([
        expect.objectContaining({ event: 'sold', on: 1908 }),
      ]);
  });
});
