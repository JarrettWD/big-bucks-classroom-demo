// Colours, animals and accessories: every colour keeps text readable, the lists are
// the expected ones, and every picture the app shows is really in public/avatars.

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast } from './colours';
import {
  ACCESSORIES,
  accessoryCorners,
  accessoryScale,
  ANIMALS,
  DEFAULT_THEME,
  INNER,
  placeAccessory,
  THEMES,
  themeContrasts,
  themeOf,
} from './look';

// The lists Big Bucks keeps in its database, written out here (the demo has none).
const THEME_LIST = [
  '#5B3FD1',
  '#8E24AA',
  '#B0127A',
  '#3949AB',
  '#0D47A1',
  '#00695C',
  '#1B5E20',
  '#795548',
];
const ANIMAL_LIST = [
  'fox',
  'panda',
  'koala',
  'bunny',
  'cat',
  'puppy',
  'owl',
  'penguin',
  'unicorn',
  'tiger',
  'frog',
  'hedgehog',
  'bear',
  'hamster',
  'lion',
  'moose',
];

describe('theme colours', () => {
  it('has eight, the brand purple first', () => {
    expect(THEMES).toHaveLength(8);
    expect(DEFAULT_THEME).toBe('#5B3FD1');
  });
  it.each(THEMES)(
    '$name: white text on it is at least 4.5 : 1 (AA, normal and large text)',
    (t) => {
      expect(themeContrasts(t.hex).onWhiteText).toBeGreaterThanOrEqual(4.5);
    },
  );
  it.each(THEMES)('$name: as text or a shape on the page, at least 4.5 : 1', (t) => {
    expect(themeContrasts(t.hex).onPage).toBeGreaterThanOrEqual(4.5);
  });
  it.each(THEMES)('$name: as text on white, at least 4.5 : 1 (links, the active tab)', (t) => {
    expect(contrast(t.hex, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
  it.each(THEMES)('$name: the gold tagline on it is at least 4.5 : 1', (t) => {
    expect(contrast('#FFD166', t.hex)).toBeGreaterThanOrEqual(4.5);
  });
  it('matches the expected list exactly', () => {
    expect(THEMES.map((t) => t.hex)).toEqual(THEME_LIST);
  });
  it('an unknown or missing colour falls back to the default', () => {
    expect(themeOf('#FF0000').hex).toBe(DEFAULT_THEME);
    expect(themeOf(null).hex).toBe(DEFAULT_THEME);
    expect(themeOf('#00695c').hex).toBe('#00695C');
  });
});

describe('animals and accessories', () => {
  it('has sixteen animals, the moose among them', () => {
    expect(ANIMALS).toHaveLength(16);
    expect(ANIMALS.map((a) => a.key)).toEqual(ANIMAL_LIST);
  });
  it('has the six accessories the badges unlock', () => {
    expect(ACCESSORIES.map((a) => a.key)).toEqual([
      'party_hat',
      'grad_cap',
      'sunglasses',
      'top_hat',
      'bow',
      'crown',
    ]);
  });
  it.each(ANIMALS)('$name has its picture', (a) => {
    expect(existsSync(resolve(__dirname, `../../public/avatars/animals/${a.key}.svg`))).toBe(true);
  });
  it.each(ACCESSORIES)('$name has its picture', (a) => {
    expect(existsSync(resolve(__dirname, `../../public/avatars/accessories/${a.key}.svg`))).toBe(
      true,
    );
  });
  it('ships the Fluent Emoji licence and the attribution', () => {
    expect(
      readFileSync(resolve(__dirname, '../../public/avatars/LICENSE-fluentui-emoji'), 'utf8'),
    ).toContain('MIT License');
    expect(
      readFileSync(resolve(__dirname, '../../public/avatars/ATTRIBUTION.md'), 'utf8'),
    ).toContain('Fluent Emoji');
  });
  it('every accessory sits over every animal, never far off its circle', () => {
    for (const an of ANIMALS)
      for (const acc of ACCESSORIES) {
        const p = placeAccessory(an, acc);
        expect(p.width).toBeGreaterThan(15);
        expect(p.left).toBeGreaterThanOrEqual(-15);
        expect(p.left + p.width).toBeLessThanOrEqual(115);
        expect(p.top).toBeGreaterThanOrEqual(-30);
        expect(p.top).toBeLessThan(100);
      }
  });
  it('the animal box in the code matches Avatar.css', () => {
    const css = readFileSync(resolve(__dirname, '../components/Avatar.css'), 'utf8');
    const inner = css.slice(css.indexOf('.avatar__inner {'));
    expect(inner.slice(0, inner.indexOf('}'))).toContain(`width: ${INNER * 100}%;`);
  });
  // Nothing may touch the circle's edge. Every corner of what you see of each
  // accessory, on each animal, stays inside the circle with a 3% margin.
  it('every accessory on every animal stays inside the circle, with a margin', () => {
    const outside: string[] = [];
    for (const an of ANIMALS)
      for (const acc of ACCESSORIES) {
        const worst = Math.max(
          ...accessoryCorners(an, acc).map(([x, y]) => Math.hypot(x - 0.5, y - 0.5)),
        );
        if (worst > 0.47) outside.push(`${an.key} + ${acc.key}: ${worst.toFixed(3)}`);
      }
    expect(outside).toEqual([]);
  });
  it('keeping inside the circle never makes an accessory tiny (70% of its size at least)', () => {
    for (const an of ANIMALS)
      for (const acc of ACCESSORIES) expect(accessoryScale(an, acc)).toBeGreaterThanOrEqual(0.7);
  });
  it('the moose, our mascot, wears everything at full size', () => {
    const moose = ANIMALS.find((a) => a.key === 'moose')!;
    for (const acc of ACCESSORIES) expect(accessoryScale(moose, acc)).toBe(1);
  });
});
