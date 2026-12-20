// The class clock as a lesson map: Next, the timeline, day by day, and the printed unit plan.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';

const time = (page: Page) => page.locator('.clock__time');
const just = (page: Page) => page.locator('.clock__just');
const group = (page: Page) => page.getByRole('group', { name: 'Move the class clock' });
const press = (page: Page, name: string | RegExp) =>
  group(page).getByRole('button', { name }).click();
const next = (page: Page) => group(page).getByRole('button', { name: /^Next:/ });
const daily = (page: Page) => group(page).getByRole('button', { name: DEMO_TEXT.watchDaily });
const dot = (page: Page, name: string) =>
  page.getByRole('group', { name: DEMO_TEXT.timeline }).getByRole('button', { name });

test('the timeline: every dot jumps to its moment, forward and back', async ({ page }) => {
  await page.goto('./kid/graphs?plan=balanced&day=1&g=funds');
  await expect(page.locator('.strip__dot')).toHaveCount(9);
  await dot(page, 'Year 4, Month 11: The Year 4 dip').click();
  await expect(time(page)).toContainText('Year 4 · Month 11');
  await expect(just(page)).toHaveText('Year 4, Month 11: Funds near their Year 4 lows');
  await expect(page).toHaveURL(/\/graphs\?plan=balanced&day=1429&g=funds$/);
  await expect(page.locator('.strip__dot[aria-current="step"]')).toHaveAccessibleName(
    'Year 4, Month 11: The Year 4 dip',
  );
  await dot(page, 'First dividend').click();
  await expect(time(page)).toContainText('Year 1 · Month 4');
  // Between moments there's no such line, and no dot is the one.
  await press(page, '+1 month');
  await expect(time(page)).toContainText('Year 1 · Month 5');
  await expect(just(page)).toHaveCount(0);
  await expect(page.locator('.strip__dot[aria-current]')).toHaveCount(0);
  // The marker sits between the third dot and the fourth.
  const x = async (s: string) => (await page.locator(s).boundingBox())!;
  const middle = (b: { x: number; width: number }) => b.x + b.width / 2;
  const here = middle(await x('.strip__here'));
  expect(here).toBeGreaterThan(middle(await x('li:nth-child(3) > .strip__dot')));
  expect(here).toBeLessThan(middle(await x('li:nth-child(4) > .strip__dot')));
});

test('a dot past the drop lands on the choice, and going back asks again', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=1');
  await dot(page, 'The Year 8 slide').click();
  await expect(time(page)).toContainText('Year 6 · Month 3 day 21');
  await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeVisible();
  await expect(next(page)).toHaveAccessibleName(/^Next: Hold or sell\?/);
  await expect(next(page)).toBeDisabled();
  await expect(dot(page, 'The bottom of the Year 6 drop')).toBeDisabled();
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await expect(next(page)).toBeEnabled();
  await dot(page, 'The Year 8 slide').click();
  await expect(time(page)).toContainText('Year 8 · Month 12');
  await dot(page, 'First interest').click();
  await expect(time(page)).toContainText('Year 1 · Month 2');
  await expect(page).not.toHaveURL(/choice=/);
  await dot(page, 'End of Year 10').click();
  await expect(time(page)).toContainText('Year 6 · Month 3 day 21');
  await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeVisible();
});

test('the timeline by keyboard: the dots in order, each with its name showing', async ({
  page,
}) => {
  await page.goto('./kid?plan=balanced&day=1');
  await dot(page, 'Your funds are bought').focus();
  for (const name of ['First interest', 'First dividend']) {
    await page.keyboard.press('Tab');
    await expect(dot(page, name)).toBeFocused();
    await expect(page.locator('.strip__name:visible')).toHaveText(new RegExp(`${name}$`));
  }
  await page.keyboard.press('Enter');
  await expect(time(page)).toContainText('Year 1 · Month 4');
  await expect(dot(page, 'First dividend')).toBeFocused();
});

test('the years are under the dots on wider screens, and not on phones', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.goto('./teacher?day=1');
  await expect(page.locator('.strip__year:visible')).toHaveCount(9);
  expect(
    await page
      .locator('.strip__year')
      .evaluateAll((all) => all.map((e) => e.getAttribute('data-year'))),
  ).toEqual(['Y1', 'Y1', 'Y1', 'Y2', 'Y4', 'Y6', 'Y6', 'Y8', 'Y10']);
  await page.setViewportSize({ width: 412, height: 915 });
  await page.locator('.clock__toggle').click();
  await expect(page.locator('.strip__dot')).toHaveCount(9);
  await expect(page.locator('.strip__year:visible')).toHaveCount(0);
  // There the line runs from edge to edge, with the marker whole on day 1.
  expect((await page.locator('.strip__here').boundingBox())!.x).toBeGreaterThanOrEqual(0);
});

test('day by day: only around the drop, one day at a time, up to the choice', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=1429');
  await expect(next(page)).toBeVisible();
  await expect(daily(page)).toHaveCount(0);
  await expect(group(page).getByRole('button', { name: '+1 week' })).toHaveCount(0);
  await press(page, 'Next: The Year 6 drop');
  await expect(just(page)).toHaveText('Year 6, Month 2: The Year 6 drop begins');
  for (const day of [22, 23, 24]) {
    await daily(page).click();
    await expect(time(page)).toContainText(`Year 6 · Month 2 day ${day}`);
  }
  // Quick presses can't pass the choice either.
  await daily(page).evaluate((b: HTMLElement) => {
    for (let i = 0; i < 40; i++) b.click();
  });
  await expect(time(page)).toContainText('Year 6 · Month 3 day 21');
  await expect(daily(page)).toBeDisabled();
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await daily(page).click();
  await expect(just(page)).toHaveText('Year 6, Month 3: The lowest day of the Year 6 drop');
  // A week after the bottom it's done, and the keyboard goes on to Next.
  for (let day = 23; day <= 29; day++) {
    await daily(page).focus();
    await page.keyboard.press('Enter');
    await expect(time(page)).toContainText(`Year 6 · Month 3 day ${day}`);
  }
  await expect(daily(page)).toHaveCount(0);
  await expect(next(page)).toBeFocused();
});

test('at the end Next goes, and the keyboard goes to Back to Year 1', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=3600&choice=hold');
  await group(page).getByRole('button', { name: 'Next: End of Year 10' }).focus();
  await page.keyboard.press('Enter');
  await expect(time(page)).toHaveText('End of Year 10');
  await expect(just(page)).toHaveText('The end of Year 10');
  await expect(next(page)).toHaveCount(0);
  await expect(group(page).getByRole('button', { name: 'Back to Year 1' })).toBeFocused();
});

test('the teacher: Next has no stop at the drop, and the line leads to the questions', async ({
  page,
}) => {
  await page.goto('./teacher?day=1429');
  await press(page, 'Next: The Year 6 drop');
  await press(page, 'Next: The bottom of the Year 6 drop');
  await expect(time(page)).toContainText('Year 6 · Month 3 day 22');
  for (const size of [
    { width: 1280, height: 800 },
    { width: 412, height: 915 },
  ]) {
    await page.setViewportSize(size);
    await page.evaluate(() => window.scrollTo(0, 0));
    if (size.width < 600) await page.locator('.clock__toggle').click();
    await just(page).click();
    const asks = page.locator('#questions-year6_bottom');
    await expect(asks).toBeFocused();
    await expect(asks).toContainText('Could anyone know this was the lowest day?');
    // In view, and not behind the clock.
    const heading = (await asks.locator('h3').boundingBox())!;
    expect(
      await page.evaluate(
        ({ x, y }) => !!document.elementFromPoint(x, y)?.closest('#questions-year6_bottom'),
        { x: heading.x + 5, y: heading.y + heading.height / 2 },
      ),
    ).toBe(true);
  }
});

test('the unit plan: every moment in order, and the way there and back', async ({ page }) => {
  await page.goto('./teacher?plan=balanced&day=400&quiz=111');
  await page.getByRole('link', { name: DEMO_TEXT.unitPlan }).click();
  await expect(page.getByRole('heading', { name: DEMO_TEXT.unitPlan })).toBeVisible();
  await expect(page.getByText(DEMO_TEXT.unitIntro)).toBeVisible();
  await expect(page.locator('.unit__one h2')).toHaveText([
    'Year 1, Month 1: Your funds are bought',
    'Year 1, Month 2: First interest',
    'Year 1, Month 4: First dividend',
    'Year 2, Month 1: First 1-year GIC matures',
    'Year 4, Month 11: The Year 4 dip',
    'Year 6, Month 2: The Year 6 drop',
    'Year 6, Month 3: The bottom of the Year 6 drop',
    'Year 8, Month 12: The Year 8 slide',
    'End of Year 10',
  ]);
  await page.evaluate(() => {
    const w = window as unknown as { printed: number };
    w.printed = 0;
    window.print = () => void w.printed++;
  });
  await page.getByRole('button', { name: DEMO_TEXT.unitPrint }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  await page.getByRole('link', { name: DEMO_TEXT.unitBack }).click();
  await expect(page).toHaveURL(/\/teacher\?plan=balanced&day=400&quiz=111$/);
});

test('the unit plan prints on two letter pages, in black on white', async ({ page }) => {
  await page.goto('./teacher/plan');
  await expect(page.locator('.unit__one')).toHaveCount(9);
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
  expect(pdf).toMatch(/\/MediaBox\s*\[0 0 612 792\]/);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: DEMO_TEXT.unitPrint })).toBeHidden();
  await expect(page.locator('.demo-bar')).toBeHidden();
  await expect(page.getByText(DEMO_TEXT.unitDraft)).toBeVisible();
  for (const one of await page.locator('.unit__one').all())
    await expect(one).toHaveCSS('break-inside', 'avoid');
  const colours = await page.evaluate(() => [
    ...new Set(
      [...document.querySelectorAll('.unit, .unit *')].map((e) => getComputedStyle(e).color),
    ),
  ]);
  expect(colours).toEqual(['rgb(0, 0, 0)']);
});
