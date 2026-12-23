// The screen-size rule's checker, used by layout.spec.ts: every screen works from 360 px
// phones to desktop, with large text, and nothing spills, overlaps or is too small to tap.
import { expect, type Page } from '@playwright/test';

export const SIZES = [
  { name: 'small-phone', width: 360, height: 780 },
  { name: 'galaxy-a17', width: 412, height: 915 },
  { name: 'foldable-open', width: 673, height: 841 },
  { name: 'tablet-portrait', width: 800, height: 1280 },
  { name: 'tablet-landscape', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
];
/** Android's large text: Chrome scales text sizes; here, 130%. */
export const TEXT = [
  { name: 'normal', scale: 1 },
  { name: 'large-text', scale: 1.3 },
];
/** Phones go up to 200%. */
export const textFor = (width: number) =>
  width < 600 ? [...TEXT, { name: 'double-text', scale: 2 }] : TEXT;

interface Problem {
  what: string;
  where: string;
}

/** Everything the rule forbids, measured in the page. */
export async function layoutProblems(page: Page): Promise<Problem[]> {
  return page.evaluate(() => {
    const problems: { what: string; where: string }[] = [];
    const vw = document.documentElement.clientWidth;
    const label = (el: Element) =>
      `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };

    if (document.documentElement.scrollWidth > vw + 1)
      problems.push({
        what: 'the page scrolls sideways',
        where: `${document.documentElement.scrollWidth} > ${vw}`,
      });

    // Nothing sticks out past the right edge, and no text is clipped inside its box.
    for (const el of document.querySelectorAll('#root *')) {
      if (!visible(el) || el.closest('svg')) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1)
        problems.push({ what: 'sticks out past the screen edge', where: label(el) });
      const s = getComputedStyle(el);
      if (
        ['hidden', 'clip'].includes(s.overflowX) &&
        el.scrollWidth > el.clientWidth + 1 &&
        el.childElementCount === 0 &&
        !el.matches('.sr-only')
      )
        problems.push({ what: 'text cut off', where: label(el) });
    }

    // Things side by side must not overlap.
    const pairs: [string, string, string][] = [
      ['.fund', '.fund__text', '.move'],
      ['.activity__row', '.activity__text', '.activity__amount'],
      ['.gic__top', '.gic__amount', '.gic__terms'],
      ['.gic__ready', 'span', '.btn'],
      ['.kid__top', '.kid__hi', '.kid__switch'],
      ['.clock', '.clock__now', '.clock__more > .clock__btns'],
      ['.clock__row', '.clock__toggle', '.clock__btns'],
      ['.clock__time', '.clock__month', '.clock__day'],
      ['.clock', '.clock__now', '.clock__more > .strip'],
      ['.clock__more', '.clock__btns', '.strip'],
      ['.plan', '.plan__name', '.plan__split'],
      ['.roster__row', '.roster__name', '.roster__total'],
      ['.roster__row', '.roster__mix', '.roster__more'],
      ['.roster__row', '.roster__total', '.roster__more'],
      ['.lesson__top', '.lesson__name', '.btn'],
      ['.vs', '.vs__rows', '.vs__chart'],
      ['.demo-bar', '.demo-banner', '.demo-menu'],
      ['.demo-banner', '.small-logo', '.demo-banner__long'],
      ['.demo-banner', '.small-logo', '.demo-banner__short'],
      ['.drop__said', 'p', '.btn'],
      ['.tip__top', '.tip__title', '.tip__close'],
    ];
    const overlap = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    for (const [box, a, b] of pairs)
      for (const parent of document.querySelectorAll(box)) {
        const x = parent.querySelector(`:scope > ${a}`);
        const y = parent.querySelector(`:scope > ${b}`);
        if (
          x &&
          y &&
          visible(x) &&
          visible(y) &&
          overlap(x.getBoundingClientRect(), y.getBoundingClientRect())
        )
          problems.push({ what: 'overlaps', where: `${label(x)} and ${label(y)}` });
      }
    const tabs = [...document.querySelectorAll('.kid__tab')].map((t) => t.getBoundingClientRect());
    tabs.forEach((t, i) =>
      tabs
        .slice(i + 1)
        .forEach((u) => overlap(t, u) && problems.push({ what: 'tabs overlap', where: '' })),
    );

    // No word is split over two lines, anywhere. ("1-year" may break at its hyphen, except in the
    // header, the clock and the plan cards.)
    for (const el of document.querySelectorAll('#root *'))
      for (const node of el.childNodes) {
        if (node.nodeType !== 3 || !visible(el) || el.closest('.sr-only, svg, textarea')) continue;
        const word = el.closest('.kid__top, .clock, .plan') ? /\S+/g : /[\p{L}\p{N}$¢.,%'’]+/gu;
        for (const m of node.textContent!.matchAll(word)) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1)
            problems.push({ what: `"${m[0]}" is split`, where: label(el) });
        }
      }

    // Home's cards never sit on top of each other.
    const cards = [...document.querySelectorAll('.home > *, .home__class > *, .reveal > *')].filter(
      (c) => visible(c) && !c.classList.contains('home__class'),
    );
    cards.forEach((a, i) =>
      cards.slice(i + 1).forEach((b) => {
        if (overlap(a.getBoundingClientRect(), b.getBoundingClientRect()))
          problems.push({ what: 'cards overlap', where: `${label(a)} and ${label(b)}` });
      }),
    );

    // Buttons in a row keep clear of each other, and so do the plan cards.
    for (const row of ['.clock__btn', '.strip__dot', '.plan']) {
      const all = [...document.querySelectorAll(row)].filter(visible);
      all.forEach((a, i) =>
        all.slice(i + 1).forEach((b) => {
          if (overlap(a.getBoundingClientRect(), b.getBoundingClientRect()))
            problems.push({ what: 'overlaps', where: `${label(a)} and ${label(b)}` });
        }),
      );
    }

    // Big enough to tap. A hidden radio's target is its card (its label).
    const targets =
      '#root a, #root button, #root select, #root textarea, ' +
      '#root input:not([type=radio]):not([type=checkbox]), #root label:has(input[type=radio]), ' +
      '#root label:has(input[type=checkbox])';
    for (const el of document.querySelectorAll(targets)) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      // Nine dots share the smallest phone's width: 40 px each there, and as tall as anything else.
      const wide = vw < 400 && el.matches('.strip__dot') ? 39.5 : 43.5;
      if (r.height < 43.5 || r.width < wide)
        problems.push({
          what: `too small to tap (${Math.round(r.width)}×${Math.round(r.height)})`,
          where: label(el),
        });
    }

    // Every control has a name a screen reader can say.
    const text = (ids: string | null) =>
      (ids ?? '')
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ');
    for (const el of document.querySelectorAll(
      '#root button, #root a[href], #root input, #root select, #root textarea',
    )) {
      const field = el.matches('input, select, textarea');
      const name =
        el.getAttribute('aria-label') ||
        text(el.getAttribute('aria-labelledby')) ||
        (field
          ? [...((el as HTMLInputElement).labels ?? [])].map((l) => l.textContent).join(' ')
          : el.textContent) ||
        el.getAttribute('title') ||
        '';
      if (!name.trim()) problems.push({ what: 'has no name for screen readers', where: label(el) });
    }

    // Text is readable: 4.5 : 1 against what's behind it (3 : 1 for large text).
    // Checked on the real page, for every element with text of its own. Disabled
    // controls are exempt; text over a gradient (the total-worth panel) is checked
    // by the colour tests instead.
    const rgb = (c: string) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const [r, g, b, a = 1] = m[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(Number);
      return { r, g, b, a };
    };
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const ch = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
    };
    for (const el of document.querySelectorAll('#root *')) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (!own || !visible(el) || el.closest('[aria-hidden="true"], svg, :disabled')) continue;
      let bg: { r: number; g: number; b: number; a: number } | null = null;
      let image = false;
      for (let e: Element | null = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== 'none') {
          image = true;
          break;
        }
        const c = rgb(s.backgroundColor);
        if (c && c.a >= 0.99) {
          bg = c;
          break;
        }
      }
      if (image) continue;
      const s = getComputedStyle(el);
      const fg = rgb(s.color);
      if (!fg) continue;
      const back = bg ?? { r: 255, g: 255, b: 255, a: 1 };
      const [hi, lo] = [lum(fg), lum(back)].sort((x, y) => y - x);
      const ratio = (hi + 0.05) / (lo + 0.05);
      const px = parseFloat(s.fontSize);
      const large = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700);
      if (ratio < (large ? 3 : 4.5))
        problems.push({ what: `text contrast ${ratio.toFixed(2)} : 1`, where: label(el) });
    }
    return problems;
  });
}

/**
 * Months' names, and years like 2116, anywhere in the page: students see "Year 3, Month 4" only.
 * Looks at all the text, shown or not, and at the words only a screen reader says. The reveal's own
 * tips (.reveal__real) name real years and months on purpose.
 */
export async function calendarWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const all = [...document.querySelectorAll('#root *')].filter(
      (el) => !el.closest('.reveal__real'),
    );
    const said = all.flatMap((el) => [
      ...['aria-label', 'title', 'alt', 'placeholder', 'aria-description', 'aria-valuetext'].map(
        (a) => el.getAttribute(a) ?? '',
      ),
      ...[...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? ''),
    ]);
    const month =
      /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b/;
    const year = /(?<![\w.$,#])21\d\d(?![\w%]|[.,]\d)/;
    return [document.title, ...said].filter((t) => month.test(t) || year.test(t));
  });
}

/** Sets the text's size, and (for the widest letters a device might have) a wide font. */
export async function setText(page: Page, scale: number, wide = false) {
  await page.evaluate(
    ({ scale, wide }) => {
      const style =
        document.getElementById('test-text') ??
        document.head.appendChild(
          Object.assign(document.createElement('style'), { id: 'test-text' }),
        );
      style.textContent =
        `html { font-size: ${scale * 100}% !important; }` +
        (wide
          ? " :root { --bb-font-body: Verdana, 'DejaVu Sans', sans-serif; --bb-font-heading: Verdana, 'DejaVu Sans', sans-serif; } body { letter-spacing: 0.03em; }"
          : '');
    },
    { scale, wide },
  );
}

/** Measures a screen and takes its picture: all of it, or one screenful. */
export async function check(
  page: Page,
  file: string,
  scale: number,
  wide = false,
  fullPage = true,
) {
  await setText(page, scale, wide);
  await page.waitForTimeout(150);
  expect(await layoutProblems(page), `layout problems on ${file}`).toEqual([]);
  expect(await calendarWords(page), `calendar words on ${file}`).toEqual([]);
  await page.screenshot({ path: `test-results/layout/${file}.png`, fullPage });
}
