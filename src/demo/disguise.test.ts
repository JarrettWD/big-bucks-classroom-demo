// Keeps the disguise: nothing a student can see names a real fund or a family member.
// Scans every app file (not tests) and the demo data. The only exception is the engine
// fund-id map in fundIds.ts, which a later milestone needs.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');
const FOLDERS = ['src', 'public/demo-data'];
const WORDS = /\b(dad|mom|mum|parents?|dow|dow jones|nasdaq(-100)?|tsx|dia|qqq|xic)\b/i;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx?|css|json|md|html)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('the disguise', () => {
  const all = FOLDERS.flatMap((f) => files(join(ROOT, f)));

  it('finds the files it scans', () => {
    expect(all.length).toBeGreaterThan(30);
  });

  it.each(all.map((f) => [relative(ROOT, f).replaceAll('\\', '/'), f]))(
    '%s names no real fund or family member',
    (name, path) => {
      let text = readFileSync(path, 'utf8');
      // "Something.tsx" in a comment is a file name, not the Toronto exchange.
      text = text.replace(/\.tsx\b/g, '');
      if (name === 'src/demo/fundIds.ts') text = text.replace(/ENGINE_FUND_IDS[\s\S]*?\};/, '');
      const hits = text.split('\n').filter((line) => WORDS.test(line));
      expect(hits).toEqual([]);
    },
  );
});
