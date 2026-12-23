// After hold or sell: Continue, and the clock's Next, on every plan and screen size. And the logo.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import { PLANS, SELL_DAY } from '../src/demo/plans.ts';
import { setText, SIZES } from './layoutCheck';

const time = (page: Page) => page.locator('.clock__time');
const next = (page: Page) => page.getByRole('button', { name: /^Next:/ });
const onward = (page: Page) => page.getByRole('button', { name: DEMO_TEXT.onward });
const words = { hold: DEMO_TEXT.held, sell: DEMO_TEXT.sold('Year 7, Month 3') };

for (const size of SIZES)
  for (const choice of ['hold', 'sell'] as const)
    test(`${choice}, Continue, and on to the end, at ${size.name}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: size.width, height: size.height });
      for (const plan of PLANS) {
        await page.goto(`./kid?plan=${plan.id}&day=${SELL_DAY}`);
        await page.getByRole('button', { name: DEMO_TEXT[choice], exact: true }).click();
        await expect(page.getByText(words[choice])).toBeVisible();
        // Both ways on are in view, with nothing opened first.
        await expect(onward(page)).toBeInViewport({ ratio: 1 });
        await expect(next(page)).toBeInViewport({ ratio: 1 });
        await expect(next(page)).toBeEnabled();
        await onward(page).click();
        await expect(time(page)).toContainText('Year 6 · Month 3');
        await expect(page).toHaveURL(new RegExp(`day=1908&choice=${choice}`));
        await expect(onward(page)).toHaveCount(0);
        await expect(next(page)).toBeInViewport({ ratio: 1 });
        for (const when of ['Year 8 · Month 12', 'End of Year 10']) {
          await next(page).click();
          await expect(time(page)).toContainText(when);
        }
      }
    });

test('on a phone the card and Next are both in view after choosing far down, at 200% text', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const choice of ['hold', 'sell'] as const) {
    await page.goto(`./kid?plan=balanced&day=${SELL_DAY}`);
    const button = page.getByRole('button', { name: DEMO_TEXT[choice], exact: true });
    await expect(button).toBeVisible();
    await setText(page, 2);
    await button.evaluate((b) => b.scrollIntoView({ block: 'start' }));
    await button.click();
    const said = page.getByText(words[choice]);
    await expect(said).toBeFocused();
    await expect(said).toBeInViewport();
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    await expect(onward(page)).toBeFocused();
  }
});

test('two quick taps on Continue move one step', async ({ page }) => {
  await page.goto(`./kid?plan=balanced&day=${SELL_DAY}&choice=sell`);
  await onward(page).evaluate((b: HTMLElement) => {
    b.click();
    b.click();
  });
  await expect(page).toHaveURL(/day=1908&/);
  await expect(page.locator('.kid__main')).toBeFocused();
});

test('the logo is on every screen, drawn without a font', async ({ page }) => {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const at of [
      '',
      'quiz',
      'plans',
      'next',
      'teacher?day=1',
      'teacher/plan',
      'kid?plan=balanced&day=1',
      'kid/graphs?plan=balanced&day=400',
      'kid/history?plan=balanced&day=400',
      'kid/badges?plan=balanced&day=400',
      'kid/statements?plan=balanced&day=400',
      'kid/tips?plan=balanced&day=400',
      'kid/reveal?plan=balanced&day=3654&choice=hold',
    ]) {
      await page.goto(`./${at}`);
      await expect(page.locator('.small-logo__icon'), at).toBeVisible();
      await expect(page.locator('.small-logo__name')).toBeVisible({ visible: width > 600 });
      await expect(page.locator('.small-logo text')).toHaveCount(0);
    }
    await page.goto('./');
    await expect(page.getByRole('img', { name: DEMO_TEXT.name })).toBeVisible();
    // The sponsor's place in the logo is for later.
    await expect(page.getByText(/Made free for schools/)).toHaveCount(0);
  }
});

test('offline, the logo is there too', async ({ page, context }) => {
  await page.goto('./');
  await context.setOffline(true);
  await expect(page.getByRole('heading', { name: "You're offline" })).toBeVisible();
  await expect(page.getByRole('img', { name: DEMO_TEXT.name })).toBeVisible();
});
