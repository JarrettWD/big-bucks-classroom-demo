// Every sentence in the data files that a student can read, as it reads on screen.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readData } from '../test/data';
import { badgeWords, glossaryWords, marketNote, noticeWords } from './dataWords';

const STUDENTS = ['s01', 's02', 's03', 's04', 's05', 's06'];
const notices = new Map<string, { title: string; body: string | null }>();
const badges = new Set<string>();
const walk = (o: unknown): void => {
  if (!o || typeof o !== 'object') return;
  const r = o as Record<string, unknown>;
  if (typeof r.title === 'string' && typeof r.type === 'string')
    notices.set(`${r.title}|${String(r.body)}`, { title: r.title, body: r.body as string | null });
  if (typeof r.todo_line === 'string') badges.add(String(r.key));
  Object.values(r).forEach(walk);
};
for (const s of STUDENTS)
  for (const f of readdirSync(`public/demo-data/students/${s}`).filter((f) => /^y\d/.test(f)))
    walk(readData(`students/${s}/${f}`));

/** Emoji, cheering, and words for little ones. */
const YOUNG = /[\p{Extended_Pictographic}!]|\banimal\b|\byay\b|\bfun\b|pays!|grown?-up/iu;

describe('the data’s sentences, as students read them', () => {
  it('notices: no emoji, exclamation marks or animals', () => {
    expect(notices.size).toBeGreaterThan(100);
    const young = [...notices.values()]
      .map((n) => noticeWords(n.title, n.body))
      .filter((n) => YOUNG.test(n.title) || YOUNG.test(n.body ?? ''));
    expect(young).toEqual([]);
  });
  it('keeps the amounts in a notice', () => {
    expect(noticeWords('Your $1,000.00 deposit is in!', 'x')).toEqual({
      title: 'Your $1,000.00 deposit is in your savings',
      body: 'Your teacher approved it.',
    });
    expect(noticeWords('🎉 Badge: First GIC!', 'x').title).toBe('New badge: First GIC');
  });
  it('has words for every badge', () => {
    expect(badges.size).toBe(6);
    for (const b of badges) expect(badgeWords(b).name).not.toBe('A badge');
  });
  it('glossary and market notes read right too', () => {
    const glossary = readData<{ term: string; kid_text: string }[]>('glossary.json');
    for (const g of glossary) expect(glossaryWords(g.term, g.kid_text)).not.toMatch(YOUNG);
    const { note_texts } = readData<{ note_texts: string[] }>('prices.json');
    for (const t of note_texts) {
      expect(marketNote(t)).not.toBe(t);
      expect(marketNote(t)).not.toMatch(/recovered/);
    }
  });
});
