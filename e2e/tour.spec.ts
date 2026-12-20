// Every label the walkthrough points at is on its screen, once.
import { expect, test } from '@playwright/test';
import { TOUR } from '../src/demo/tour.ts';

for (const [name, screen] of Object.entries(TOUR))
  test(`tour anchor: ${name}`, async ({ page }) => {
    await page.goto(`.${screen}`);
    const anchor = page.locator(`[data-tour="${name}"]`);
    await expect(anchor).toHaveCount(1);
    await expect(anchor).toBeVisible();
  });
