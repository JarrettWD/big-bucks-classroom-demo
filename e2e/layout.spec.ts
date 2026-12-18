// The screen-size rule: the welcome screen, Home and Graphs work from 360 px phones to
// desktop, with normal and large text. Nothing may spill sideways, be cut off or overlap,
// and every button is at least 44 px. Full-page screenshots go to test-results/layout/.
import { expect, test } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import { check, SIZES, TEXT } from './layoutCheck';

const STUDENT = 's01';

for (const size of SIZES) {
  test(`welcome, Home and Graphs fit at ${size.name} (${size.width}×${size.height})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const text of TEXT) {
      const at = `${size.name}-${text.name}`;

      await page.goto('./');
      await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
      await expect(page.getByText(DEMO_TEXT.welcomeBody)).toBeVisible();
      await expect(page.getByRole('link', { name: /Jordan/ })).toBeVisible();
      await check(page, `welcome-${at}`, text.scale);

      await page.goto(`./kid/${STUDENT}`);
      await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
      await expect(page.getByText('Big Companies Fund').first()).toBeVisible();
      await expect(page.getByText(DEMO_TEXT.banner)).toBeVisible();
      await check(page, `home-${at}`, text.scale);

      await page.goto(`./kid/${STUDENT}/graphs`);
      await expect(page.locator('.graph__figure svg').first()).toBeVisible();
      await check(page, `graphs-${at}`, text.scale);
    }
  });
}

test('the banner opens the welcome screen', async ({ page }) => {
  await page.goto(`./kid/${STUDENT}/graphs`);
  await page.getByRole('link', { name: new RegExp(DEMO_TEXT.banner) }).click();
  await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
});
