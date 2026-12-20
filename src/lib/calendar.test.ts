// No student sees a calendar: no month's name and no year like 2116, anywhere. This scans the app's
// own words and the data's. (The browser tests scan every screen as it's really shown.)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rewordDates } from './classTime';

const ROOT = join(__dirname, '..', '..');
const MONTH =
  /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b/;
/** 2116, but not the 2116 in "$2116.40" or "s2116". */
const YEAR = /(?<![\w.$#,])21\d\d(?![\w%]|\.\d)/;
const leaks = (text: string) => MONTH.test(text) || YEAR.test(text);

/** The one file that knows the calendar. */
const CALENDAR = 'src/lib/classTime.ts';

function files(dir: string, kind: RegExp): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(join(ROOT, path)).isDirectory()) return files(path, kind);
    return kind.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('no calendar in the app’s words', () => {
  it('the check itself works', () => {
    for (const bad of ['Ready on Jan 7', 'In May', 'March 2116', 'the year 2124.', '2115-01-01'])
      expect(leaks(bad), bad).toBe(true);
    for (const ok of ['You may sell', 'Mark it', '$2,116.00', '$2116.40', 'Year 2, Month 1'])
      expect(leaks(ok), ok).toBe(false);
  });
  const code = files('src', /\.tsx?$/).filter((f) => f !== CALENDAR && !f.startsWith('src/test/'));
  it.each(code)('%s', (path) => {
    const text = readFileSync(join(ROOT, path), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '');
    expect(text.split('\n').filter(leaks)).toEqual([]);
  });
  it('index.html', () => {
    expect(leaks(readFileSync(join(ROOT, 'index.html'), 'utf8'))).toBe(false);
  });
});

describe('no calendar in the data’s words', () => {
  // The reveal names real years on purpose, and only the reveal screen shows one.
  const json = files('public/demo-data', /\.json$/).filter((f) => !f.endsWith('reveal.json'));
  /** Sentences the screens put through rewordDates(). Everything else is shown as it is. */
  const REWORDED = new Set(['note', 'fixes', 'title', 'body']);
  /** A plain date (written by formatDay and the others) or a record's key, never shown. */
  const DATE = /^\d{4}-\d\d-\d\d(T[\d:+.Z-]+)?$/;

  it('every sentence, as it’s shown', () => {
    const bad: string[] = [];
    let seen = 0;
    const walk = (v: unknown, key: string, near: string, path: string): void => {
      if (Array.isArray(v)) return v.forEach((x) => walk(x, key, near, path));
      if (v && typeof v === 'object') {
        const day = (v as { on_day?: string }).on_day ?? near;
        return Object.entries(v).forEach(([k, x]) => walk(x, k, day, path));
      }
      if (typeof v !== 'string' || DATE.test(v) || key === 'item_key') return;
      seen++;
      const shown = REWORDED.has(key) ? rewordDates(v, near) : v;
      if (leaks(shown)) bad.push(`${path} ${key}: ${v}`);
    };
    for (const path of json)
      walk(
        JSON.parse(readFileSync(join(ROOT, path), 'utf8')),
        '',
        '2117-06-15',
        relative('public/demo-data', path),
      );
    expect(seen).toBeGreaterThan(5000);
    expect(bad).toEqual([]);
  });
});
