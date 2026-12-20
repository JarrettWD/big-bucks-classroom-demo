// `npm run check:names` (and the pre-commit hook): blocks a commit whose staged files
// contain any name from your private names list. The list lives OUTSIDE this repo and is
// never copied in: C:\dev\private\names.txt (or names.txt.txt) by default, or the file named by the
// BBC_NAMES_FILE environment variable. One name per line; blank lines and lines starting
// with # are skipped. When the list isn't there (CI, another computer), the check says so
// and passes. Its report gives file and line only, never the name, so no log repeats it.

// `npm run check:names -- --all` looks at every tracked file as it is on disk instead.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const DEFAULT_NAMES_FILE = 'C:/dev/private/names.txt';
/** Where the list may be: Windows hides ".txt", so "names.txt" saved from Notepad can
 * really be "names.txt.txt". The first one that exists is used. */
export const NAMES_FILES = [DEFAULT_NAMES_FILE, 'C:/dev/private/names.txt.txt'];

/** The names in the list's text. */
export function parseNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The 1-based line numbers where any name appears as a whole word (any case). */
export function linesWithNames(text: string, names: string[]): number[] {
  if (names.length === 0) return [];
  const re = new RegExp(
    `(?<![\\p{L}\\p{N}])(${names.map(escape).join('|')})(?![\\p{L}\\p{N}])`,
    'iu',
  );
  return text.split('\n').flatMap((line, i) => (re.test(line) ? [i + 1] : []));
}

function git(args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

interface Entry {
  path: string;
  read: () => Buffer;
}
const list = (args: string[]) =>
  git([...args, '-z'])
    .split('\0')
    .filter(Boolean);
/** What a commit would add, as it's staged. */
const staged = (): Entry[] =>
  list(['diff', '--cached', '--name-only', '--diff-filter=ACMR']).map((path) => ({
    path,
    read: () => execFileSync('git', ['show', `:${path}`], { maxBuffer: 64 * 1024 * 1024 }),
  }));
/** Every tracked file still on disk. */
const tracked = (root = git(['rev-parse', '--show-toplevel']).trim()): Entry[] =>
  list(['ls-files', '--full-name', ':/'])
    .map((path) => ({ path, at: join(root, path) }))
    .filter(({ at }) => existsSync(at))
    .map(({ path, at }) => ({ path, read: () => readFileSync(at) }));

/** Where names are, as "file: lines", and never the names themselves. */
export function report(entries: Entry[], names: string[]): string[] {
  return entries.flatMap(({ path, read }) => {
    // The file name itself counts too, a picture's as well.
    const bad = linesWithNames(path, names).length ? [`${path}: its name`] : [];
    const blob = read();
    const lines = blob.includes(0) ? [] : linesWithNames(blob.toString('utf8'), names);
    if (lines.length) bad.push(`${path}: line ${lines.slice(0, 10).join(', ')}`);
    return bad;
  });
}

function main(): void {
  const all = process.argv.includes('--all');
  const file = process.env.BBC_NAMES_FILE || NAMES_FILES.find((f) => existsSync(f));
  if (!file || !existsSync(file)) {
    console.log('Names check: no private names list on this computer, so nothing to check.');
    return;
  }
  const names = parseNames(readFileSync(file, 'utf8'));
  const entries = all ? tracked() : staged();
  const bad = report(entries, names);
  const where = all ? `the ${entries.length} tracked files` : 'this commit';
  if (bad.length) {
    console.error(
      `Names check: a name from your private list is in ${where}. Remove it and try again:\n  ${bad.join('\n  ')}`,
    );
    process.exitCode = 1;
  } else console.log(`Names check: none of the ${names.length} names is in ${where}.`);
}

if (process.argv[1]?.endsWith('check-names.ts')) main();
