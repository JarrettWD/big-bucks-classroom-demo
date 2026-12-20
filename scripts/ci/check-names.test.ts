import { describe, expect, it } from 'vitest';
import { linesWithNames, parseNames, report } from './check-names.ts';

describe('names check', () => {
  it('reads one name per line, skipping blanks and # notes', () => {
    expect(parseNames('# my list\nZorblat\n\n  Quintessa Vey  \r\n')).toEqual([
      'Zorblat',
      'Quintessa Vey',
    ]);
  });

  it('finds whole names in any case, and says which lines', () => {
    const text = 'hello\nzorblat was here\nnothing\nQUINTESSA VEY too';
    expect(linesWithNames(text, ['Zorblat', 'Quintessa Vey'])).toEqual([2, 4]);
  });

  it('ignores a name inside a longer word', () => {
    expect(linesWithNames('Zorblatter and preZorblat', ['Zorblat'])).toEqual([]);
  });

  it('treats special characters in a name as plain text', () => {
    expect(linesWithNames('a.b', ['a+b'])).toEqual([]);
    expect(linesWithNames('see a+b here', ['a+b'])).toEqual([1]);
  });

  it('reports files, lines and file names, but never the name', () => {
    const entry = (path: string, text: string) => ({ path, read: () => Buffer.from(text) });
    const found = report(
      [entry('a.ts', 'fine\nzorblat'), entry('b.ts', 'fine'), entry('zorblat.png', '\0zorblat')],
      ['Zorblat'],
    );
    expect(found).toEqual(['a.ts: line 2', 'zorblat.png: its name']);
  });

  it('finds nothing with an empty list', () => {
    expect(linesWithNames('anything', [])).toEqual([]);
  });
});
