// The charts' look (src/charts/chartStyle.tsx), on the demo's own data: every label stays on its
// chart and clear of the others, each thing keeps its colour, and a tap shows that day with no
// browser outline around the chart.
import { expect, test, type Page } from '@playwright/test';
import { check, SIZES, TEXT } from './layoutCheck';

const GRAPHS = './kid/s01/graphs';
const FUNDS = ['Big Companies', 'Tech', 'Canada'];

/**
 * Makes the last 25 days a down month, ending $25 below what was put in: no demo student's own
 * figures are sure to have one. Changes only what this page is sent, never a file.
 */
async function downMonth(page: Page) {
  type Row = Record<string, string | number>;
  await page.route('**/students/s01.json', async (route) => {
    const response = await route.fetch();
    const all = (await response.json()) as Record<string, Row[]>;
    const money = all.money_in_vs_earned;
    const worst = Number(money[money.length - 1].earned_cents) + 2500;
    const fall = new Map(
      [...money]
        .reverse()
        .map((r, i) => [
          String(r.day),
          i < 25 ? Math.round((worst * (25 - i)) / 25 + 400 * Math.sin(i)) : 0,
        ]),
    );
    const less = (r: Row, day: string, keys: string[]) => ({
      ...r,
      ...Object.fromEntries(keys.map((k) => [k, Number(r[k]) - (fall.get(String(r[day])) ?? 0)])),
    });
    await route.fulfill({
      response,
      json: {
        ...all,
        money_in_vs_earned: money.map((r) => less(r, 'day', ['total_cents', 'earned_cents'])),
        daily_balances: all.daily_balances.map((r) =>
          less(r, 'balance_date', ['total_cents', 'stock_cents']),
        ),
      },
    });
  });
}

/** What's wrong inside each chart: words off the edge, on top of each other, or under the line. */
async function chartProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const figures = [...document.querySelectorAll('.ch-figure')];
    if (figures.length === 0) out.push('no chart to check');
    // No amount or word in a table is split over two lines.
    for (const cell of document.querySelectorAll('.gtable th, .gtable td')) {
      const text = cell.firstChild;
      // (As cards, the header row is only there for screen readers.)
      if (
        text?.nodeType !== 3 ||
        getComputedStyle(cell.closest('tr')!.parentElement!).position === 'absolute'
      )
        continue;
      for (const m of text.textContent!.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(text, m.index);
        range.setEnd(text, m.index + m[0].length);
        if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1)
          out.push(`"${m[0]}" is split in the table`);
      }
    }
    for (const f of figures) {
      const svg = f.querySelector('svg.recharts-surface');
      if (!svg) {
        out.push('no drawing');
        continue;
      }
      const box = svg.getBoundingClientRect();
      const words = [...svg.querySelectorAll('text')].map((t) => ({
        what: t.textContent ?? '',
        paid: t.classList.contains('ch-label--paid'),
        r: t.getBoundingClientRect(),
      }));
      for (const w of words)
        if (
          w.r.left < box.left - 1 ||
          w.r.right > box.right + 1 ||
          w.r.top < box.top - 1 ||
          w.r.bottom > box.bottom + 1
        )
          out.push(`"${w.what}" is cut off`);
      for (const m of svg.querySelectorAll('.ch-mark, .ch-latest')) {
        const r = m.getBoundingClientRect();
        if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1)
          out.push('a mark is cut off');
      }
      words.forEach((a, i) =>
        words.slice(i + 1).forEach((b) => {
          if (
            a.r.left < b.r.right - 1 &&
            b.r.left < a.r.right - 1 &&
            a.r.top < b.r.bottom - 2 &&
            b.r.top < a.r.bottom - 2
          )
            out.push(`"${a.what}" is on top of "${b.what}"`);
        }),
      );
      // Walk along the price line and look for a point inside the "You paid" label.
      const paid = words.find((w) => w.paid);
      const line = svg.querySelector<SVGPathElement>('path.recharts-line-curve');
      if (paid && line) {
        const m = line.getScreenCTM()!;
        for (let d = 0; d <= line.getTotalLength(); d += 1) {
          const p = line.getPointAtLength(d).matrixTransform(m);
          if (
            p.x > paid.r.left &&
            p.x < paid.r.right &&
            p.y > paid.r.top + 1 &&
            p.y < paid.r.bottom - 1
          ) {
            out.push('the price line crosses "You paid"');
            break;
          }
        }
      }
    }
    return out;
  });
}

for (const size of SIZES)
  test(`charts: words stay put at ${size.name}, normal and large text`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const text of TEXT) {
      const look = async (name: string) => {
        await expect(page.locator('.ch-figure svg.recharts-surface').first()).toBeVisible();
        await check(page, `charts-${name}-${size.name}-${text.name}`, text.scale);
        expect(await chartProblems(page), `${name}, ${text.name}`).toEqual([]);
      };
      await page.goto(`${GRAPHS}?g=mix`);
      await look('mix');
      await page.goto(`${GRAPHS}?g=gics`);
      await expect(page.locator('.ladder__row').first()).toBeVisible();
      await check(page, `charts-gics-${size.name}-${text.name}`, text.scale);
      await page.goto(GRAPHS);
      for (const range of ['1 month', '1 year', 'All of it']) {
        await page.getByRole('button', { name: range }).click();
        await look(`worth-${range}`.replace(/ /g, '-'));
      }
      await page.getByRole('button', { name: 'Show as a table' }).first().click();
      await look('worth-table');
      for (const range of ['1 month', 'All of it']) {
        await page.goto(GRAPHS);
        await page.getByRole('button', { name: range }).click();
        await page.getByRole('button', { name: 'Earned', exact: true }).click();
        await expect(page.locator('.ch-earned__line')).toHaveCount(1);
        await look(`earned-${range}`.replace(/ /g, '-'));
      }
      await downMonth(page);
      await page.goto(GRAPHS);
      await expect(page.locator('.ch-gap-below')).toHaveCount(1);
      await expect(page.getByText('Below what you put in')).toBeVisible();
      await look('worth-down');
      await page.getByRole('button', { name: 'Earned', exact: true }).click();
      await look('earned-down');
      await page.unrouteAll({ behavior: 'wait' });
      await page.goto(`${GRAPHS}?g=funds`);
      for (const fund of FUNDS) {
        await page.locator('.ch-pill', { hasText: fund }).click();
        for (const range of ['1 month', '6 months', 'Since your first buy']) {
          const button = page.getByRole('button', { name: range });
          if (!(await button.isVisible())) continue;
          await button.click();
          await expect(page.locator('.ch-head__value')).toBeVisible();
          await look(`fund-${fund}-${range}`.replace(/ /g, '-'));
        }
      }
    }
  });

test('the tabs: four in one row, and older links still work', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(GRAPHS);
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveText(['Total worth', 'Mix', 'GICs', 'Funds']);
  const tops = await tabs.evaluateAll((all) => all.map((t) => t.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  // Total worth holds how each option grew, and one set of time buttons moves both.
  await expect(page.getByRole('heading', { name: 'How each option grew' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Time range' })).toHaveCount(1);
  for (const old of ['growth', 'money']) {
    await page.goto(`${GRAPHS}?g=${old}`);
    await expect(page).toHaveURL(/graphs$/);
  }
  await page.goto(`${GRAPHS}?g=markets`);
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Funds');
  // Switched off in the demo.
  await expect(page.getByText(/Compare the markets|What if\?/)).toHaveCount(0);
});

test('a fund: "You paid" a unit stays hidden, with nothing said about it', async ({ page }) => {
  await page.goto(`${GRAPHS}?g=funds`);
  await expect(page.locator('.ch-head__value')).toHaveText(/^\$[\d,]+\.\d\d$/);
  await expect(page.locator('.ch-label--paid, .ch-guide')).toHaveCount(0);
  await expect(page.getByText('What you paid for one unit')).toHaveCount(0);
  await expect(page.getByText(/couldn’t load/)).toHaveCount(0);
});

test('the grey stripes are named only when they show', async ({ page }) => {
  await page.goto(GRAPHS);
  await expect(page.locator('.ch-gap')).toHaveCount(1);
  const shown = await page.locator('.ch-gap-below').count();
  await expect(page.getByText('Below what you put in')).toHaveCount(shown);
});

test('each thing keeps its colour in every range and on every chart', async ({ page }) => {
  await page.goto(GRAPHS);
  const colours = () =>
    page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll('section.graph:last-child .key .key__item')].map((li) => [
          li.querySelector('.ch-key__name')!.textContent,
          getComputedStyle(li.querySelector('svg > :last-child')!).stroke,
        ]),
      ),
    );
  const seen: Record<string, string> = {};
  for (const range of ['1 month', '3 months', '1 year', 'All of it']) {
    await page.getByRole('button', { name: range }).click();
    await expect(page.locator('section.graph:last-child .key__item').first()).toBeVisible();
    for (const [name, colour] of Object.entries(await colours())) {
      expect(colour, `${name}, ${range}`).toBe(seen[name] ?? colour);
      seen[name] = colour;
    }
  }
  expect(new Set(Object.values(seen)).size, 'no two the same').toBe(Object.keys(seen).length);
  await page.goto(`${GRAPHS}?g=mix`);
  const rows = page.locator('.ch-legend__row');
  await expect(rows.first()).toBeVisible();
  for (const row of await rows.all()) {
    const name = (await row.locator('.ch-legend__name').textContent())!;
    const dot = await row
      .locator('.ch-legend__dot')
      .evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(dot, name).toBe(seen[name]);
  }
});

test('the donut: tapping a row shows it in the middle and dims the rest', async ({ page }) => {
  await page.goto(`${GRAPHS}?g=mix`);
  const rows = page.locator('.ch-legend__row');
  await expect(page.locator('.ch-donut__mid')).toContainText('Total');
  await rows.nth(1).click();
  const name = (await rows.nth(1).locator('.ch-legend__name').textContent())!;
  const money = (await rows.nth(1).locator('.ch-legend__money').textContent())!;
  await expect(page.locator('.ch-donut__mid')).toHaveText(`${name}${money}`);
  await expect(rows.first()).toHaveCSS('opacity', '0.35');
  await expect(rows.nth(1)).toHaveCSS('opacity', '1');
});

test('tapping a chart shows that day at the top, in a dark box', async ({ page }) => {
  await page.goto(`${GRAPHS}?g=funds`);
  const chart = page.locator('.ch-figure');
  await expect(page.locator('.recharts-line-curve')).toBeVisible();
  await chart.scrollIntoViewIfNeeded();
  const b = (await chart.boundingBox())!;
  await page.touchscreen.tap(b.x + b.width / 3, b.y + b.height / 2);
  await expect(page.locator('.ch-tip')).toBeVisible();
  await expect(page.locator('.ch-tip__big')).toHaveText(/^\$[\d,]+\.\d\d$/);
  const t = (await page.locator('.ch-tip').boundingBox())!;
  expect(t.y - b.y).toBeLessThan(6);
  await expect(page.locator('.ch-tip')).toHaveCSS('background-color', 'rgb(31, 22, 64)');
  // No browser outline where it was tapped, on the shape or beside it.
  const outline = () =>
    page.evaluate(() => {
      const e = document.activeElement!;
      const c = getComputedStyle(e);
      return e.closest('.ch-figure') ? `${c.outlineStyle} ${c.outlineColor}` : 'not in the chart';
    });
  expect(await outline()).toMatch(/^none|^not in/);
  await page.touchscreen.tap(b.x + b.width * 0.5, b.y + 8);
  expect(await outline()).toMatch(/^none|^not in/);
  // From the keyboard there's a clear gold one.
  await page.locator('.ch-pill').last().focus();
  await page.keyboard.press('Tab'); // the fund's ?
  await page.keyboard.press('Tab');
  expect(await outline()).toBe('solid rgb(255, 209, 102)');
});

test('total worth: a tap says what it’s worth, what went in, what it earned, and where it is', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const text of TEXT) {
    await page.goto(`${GRAPHS}?g=worth`);
    await page.addStyleTag({ content: `html { font-size: ${text.scale * 100}% !important; }` });
    await expect(page.locator('.ch-gap')).toHaveCount(1);
    const chart = page.locator('.ch-figure').first();
    await chart.scrollIntoViewIfNeeded();
    const b = (await chart.boundingBox())!;
    await page.touchscreen.tap(b.x + b.width * 0.8, b.y + b.height / 2);
    const tip = page.locator('.ch-tip');
    await expect(tip.locator('.ch-tip__line')).toHaveText([
      /^Total worth \$/,
      /^You put in \$/,
      /^Your money earned [+−]?\$/,
      /^Savings \$/,
      /^GICs \$/,
      /^Funds \$/,
    ]);
    const t = (await tip.boundingBox())!;
    expect(t.x, text.name).toBeGreaterThanOrEqual(0);
    expect(t.x + t.width, text.name).toBeLessThanOrEqual(360);
    expect(t.y + t.height, `${text.name}: inside the chart`).toBeLessThanOrEqual(b.y + b.height);
    await page.screenshot({ path: `test-results/layout/worth-tapped-${text.name}.png` });
  }
});
