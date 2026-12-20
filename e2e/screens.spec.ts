// The screens teachers really use: a phone's one-row clock, dots on a touch screen, a projector,
// and printed statements.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import { check, layoutProblems } from './layoutCheck';

const PHONE = { width: 375, height: 812 };
const time = (page: Page) => page.locator('.clock__time');
const toggle = (page: Page) => page.locator('.clock__toggle');
const next = (page: Page) => page.getByRole('button', { name: /^Next:/ });

test.describe('on a phone', () => {
  test.use({ viewport: PHONE });

  for (const at of [
    'kid?plan=balanced&day=1',
    'kid?plan=balanced&day=400',
    'kid?plan=funds&day=1907',
    'kid/graphs?plan=funds&day=3642&choice=hold',
    'teacher?day=1',
    'teacher?day=1908',
  ])
    test(`the content starts in the top third: ${at}`, async ({ page }) => {
      await page.goto(`./${at}`);
      const first = page.locator('main > *:visible').first();
      await expect(first).toBeVisible();
      await expect(time(page)).toBeVisible();
      await expect
        .poll(async () => (await first.boundingBox())?.y ?? Infinity)
        .toBeLessThanOrEqual(PHONE.height / 3);
      // The banner is one line, and so is the clock.
      expect((await page.locator('.demo-bar').boundingBox())!.height).toBeLessThanOrEqual(50);
      expect((await page.locator('.clock').boundingBox())!.height).toBeLessThanOrEqual(60);
    });

  test('the clock is one row, and opens for the rest', async ({ page }) => {
    await page.goto('./kid?plan=balanced&day=1');
    await expect(toggle(page)).toHaveText(/^Year 1 · Month 1/);
    await expect(next(page)).toHaveText(/Next ›$/);
    await expect(next(page)).toHaveAccessibleName(/^Next: Your funds are bought/);
    await expect(page.locator('.strip')).toHaveCount(0);
    await next(page).click();
    await expect(time(page)).toContainText('day 8');
    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.clock__label').first()).toContainText(
      'Your first funds were bought',
    );
    await expect(page.getByText(DEMO_TEXT.clockLabel)).toBeVisible();
    await page.getByRole('button', { name: '+1 year' }).click();
    await expect(time(page)).toContainText('Year 2 · Month 1');
    // It stays open from screen to screen until it's closed.
    await page.getByRole('link', { name: 'Graphs', exact: true }).click();
    await expect(page.locator('.strip')).toBeVisible();
    await toggle(page).click();
    await expect(page.locator('.strip')).toHaveCount(0);
  });

  test('Next goes through the drop and on to the end', async ({ page }) => {
    await page.goto('./kid?plan=balanced&day=1878');
    await next(page).click();
    await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeVisible();
    await expect(next(page)).toBeDisabled();
    await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
    for (const words of ['Year 6 · Month 3', 'Year 8 · Month 12', 'End of Year 10']) {
      await next(page).focus();
      await page.keyboard.press('Enter');
      await expect(time(page)).toContainText(words);
    }
    await expect(next(page)).toHaveCount(0);
    await expect(toggle(page)).toBeFocused();
  });

  test('at 200% text the closed clock still fits, at the longest date', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('./kid?plan=balanced&day=3642&choice=hold');
    await check(page, 'compact-clock-double', 2, true);
  });
});

test('dots on a touch screen: a tap names it, Go or a second tap jumps', async ({ page }) => {
  const dot = (n: number) => page.locator(`.strip__dots li:nth-child(${n}) > .strip__dot`);
  const go = page.getByRole('button', { name: /^Go:/ });
  for (const viewport of [PHONE, { width: 800, height: 1280 }]) {
    await page.setViewportSize(viewport);
    await page.goto('./kid?plan=balanced&day=1');
    await expect(time(page)).toContainText('Year 1 · Month 1');
    if (viewport === PHONE) await toggle(page).tap();
    await dot(3).tap();
    await expect(go).toHaveAccessibleName('Go: Year 1, Month 4: First dividend');
    await expect(page.locator('.strip__asked .strip__name')).toContainText('First dividend');
    await expect(time(page)).toContainText('Year 1 · Month 1');
    expect(await layoutProblems(page)).toEqual([]);
    // Another dot's name takes its place, and a tap elsewhere puts it away.
    await dot(5).tap();
    await expect(go).toHaveAccessibleName(/The Year 4 dip$/);
    await page.touchscreen.tap(6, 700); // the page's empty edge
    await expect(go).toHaveCount(0);
    await dot(5).tap();
    await go.tap();
    await expect(time(page)).toContainText('Year 4 · Month 11');
    await expect(go).toHaveCount(0);
    await dot(2).tap();
    await dot(2).tap();
    await expect(time(page)).toContainText('Year 1 · Month 2');
  }
  // One past the choice says its name, and there's no going there yet.
  await page.goto('./kid?plan=balanced&day=1907');
  await dot(9).tap({ force: true }); // (marked as unavailable, which Playwright would wait for)
  await expect(page.locator('.strip__asked .strip__name')).toContainText('End of Year 10');
  await expect(go).toHaveCount(0);
});

test('tablets show every dot’s name', async ({ page }) => {
  for (const width of [673, 768, 800, 1280]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./teacher?day=1');
    await expect(page.locator('.strip__label:visible')).toHaveCount(9);
    await expect(page.locator('.strip__label').nth(4)).toHaveText('The Year 4 dip');
  }
});

for (const { width, height } of [
  { width: 1920, height: 1080 },
  { width: 3840, height: 2160 },
])
  test(`Present fills a classroom screen: ${width}×${height}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    await page.goto('./teacher?day=1878');
    const button = page.getByRole('button', { name: DEMO_TEXT.present, exact: true });
    await button.click();
    await expect(page).toHaveURL(/present=on/);
    const size = (l: Locator) =>
      l.first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize) / window.innerHeight);
    // Big enough for the back row: a label is at least 1/40 of the screen's height, the clock 1/20.
    for (const s of [
      '.strip__label',
      '.strip__year',
      '.clock__btn',
      '.clock__label',
      '.lesson__asks',
    ])
      expect(await size(page.locator(s)), s).toBeGreaterThanOrEqual(1 / 40);
    expect(await size(page.locator('.clock__month'))).toBeGreaterThanOrEqual(1 / 20);
    for (const day of [1, 1878, 1908, 3654]) {
      await page.goto(`./teacher?day=${day}&present=on`);
      await expect(page.locator('.roster__row')).toHaveCount(25);
      for (const wide of [false, true]) {
        // (No text size of its own: Present sets that.)
        await page.evaluate((w) => {
          document.documentElement.style.setProperty(
            '--bb-font-body',
            w ? "Verdana, 'DejaVu Sans', sans-serif" : null,
          );
        }, wide);
        expect(await layoutProblems(page), `day ${day}`).toEqual([]);
        await page.screenshot({
          path: `test-results/layout/present-${width}-day${day}${wide ? '-wide' : ''}.png`,
        });
      }
      // The clock leaves at least half the screen for the class.
      expect((await page.locator('.kid__head').boundingBox())!.height).toBeLessThan(height / 2);
    }
    // It ends with the button, and with the teacher view.
    await page.getByRole('link', { name: DEMO_TEXT.unitPlan }).click();
    await expect(page.locator('html.presenting')).toHaveCount(0);
    await page.goBack();
    await page.getByRole('button', { name: DEMO_TEXT.stopPresenting }).click();
    await expect(page.locator('html.presenting')).toHaveCount(0);
    await expect(page).not.toHaveURL(/present=/);
  });

test('a printed statement has no menu bar, clock, tip or tabs', async ({ page }) => {
  await page.goto('./kid/statements?plan=balanced&day=1907');
  await expect(page.getByText('Ending balance')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  for (const s of ['.demo-bar', '.demo-menu__btn', '.clock', '.kid__tabs', '.drop', '.stmt__print'])
    await expect(page.locator(s)).toBeHidden();
  await expect(page.getByText('Ending balance')).toBeVisible();
});

test('Play, pressed quickly and often, still stops for hold or sell', async ({ page }) => {
  await page.clock.install();
  await page.goto('./kid?plan=balanced&day=1890');
  const play = page.getByRole('button', { name: /^(Play|Pause)$/ });
  await play.evaluate((b: HTMLElement) => {
    for (let i = 0; i < 7; i++) b.click();
  });
  const onward = page.getByRole('button', { name: '+1 month' });
  for (let i = 0; i < 6; i++) {
    await onward.evaluate((b: HTMLElement) => b.click());
    await play.evaluate((b: HTMLElement) => b.click());
    await page.clock.runFor(1000);
  }
  await expect(time(page)).toContainText('Year 6 · Month 3 day 21');
  await expect(play).toHaveText(/Play/);
  await expect(play).toBeDisabled();
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await page.clock.runFor(5000);
  await expect(time(page)).toContainText('day 21');
  await expect(play).toHaveText(/Play/);
});
