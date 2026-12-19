// The screen-size rule: the welcome screen, Home, Graphs and the rest work from 360 px phones to
// desktop, with normal and large text, in the normal font and a wide one. Nothing may spill
// sideways, be cut off or overlap, every button is at least 44 px, and no calendar month or year
// shows. Full-page screenshots go to test-results/layout/.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import { check, SIZES, TEXT } from './layoutCheck';

const at = (screen: string, day: number, plan = 'balanced') =>
  `./kid${screen}?plan=${plan}&day=${day}`;

/** Each text size, in each font. */
async function everyText(page: Page, name: string) {
  for (const wide of [false, true])
    for (const text of TEXT)
      await check(page, `${name}-${text.name}${wide ? '-wide' : ''}`, text.scale, wide);
}

for (const size of SIZES) {
  test(`the picker and the student screens fit at ${size.name} (${size.width}×${size.height})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: size.width, height: size.height });

    await page.goto('./');
    await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
    await expect(page.getByText(DEMO_TEXT.welcomeBody)).toBeVisible();
    await expect(page.getByRole('heading', { name: DEMO_TEXT.pickHeading })).toBeVisible();
    await expect(page.locator('.plan')).toHaveCount(3);
    await everyText(page, `welcome-${size.name}`);

    // The longest words in the clock bar: two-figure months and days, and a moment's name.
    for (const [day, words] of [
      [1, 'Year 1 · Month 1 day 1'],
      [1908, 'The bottom of the Year 6 drop'],
      [3642, 'Year 10 · Month 12'],
      [3654, 'End of Year 10'],
    ] as const) {
      await page.goto(at('', day));
      await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
      await expect(page.locator('.clock__time')).toContainText(words);
      await expect(page.getByText(DEMO_TEXT.clockLabel)).toBeVisible();
      await expect(page.getByText(DEMO_TEXT.banner)).toBeVisible();
      await everyText(page, `home-day${day}-${size.name}`);
    }
    await page.goto(at('/graphs', 1908));
    await expect(page.locator('.graph__figure svg').first()).toBeVisible();
    await everyText(page, `graphs-${size.name}`);

    await page.goto(at('/graphs', 3654) + '&g=funds');
    await page.getByRole('button', { name: 'Since your first buy' }).click();
    await page.getByRole('button', { name: 'Show all' }).click();
    await everyText(page, `big-days-${size.name}`);

    await page.goto(at('/statements', 3654));
    await expect(page.getByText('Ending balance')).toBeVisible();
    await everyText(page, `statement-${size.name}`);
    await page.goto(at('/history', 2000));
    await expect(page.locator('.activity__row').first()).toBeVisible();
    await everyText(page, `history-${size.name}`);
  });
}

test('the banner opens the welcome screen', async ({ page }) => {
  await page.goto(at('/graphs', 400));
  await page.getByRole('link', { name: new RegExp(DEMO_TEXT.banner) }).click();
  await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
});
