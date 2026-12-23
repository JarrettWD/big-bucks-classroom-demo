// The student journey: pick a plan, move the class clock, jump to the teaching moments, and find
// the same place again after a refresh or the Back button.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import { calendarWords } from './layoutCheck';

const time = (page: Page) => page.locator('.clock__time');
const press = (page: Page, name: string | RegExp) =>
  page.getByRole('group', { name: 'Move the class clock' }).getByRole('button', { name }).click();

for (const [name, id, split] of [
  ['Saver', 'saver', '$300 savings · $500 GICs · $200 funds'],
  ['Balanced', 'balanced', '$200 savings · $300 GICs · $500 funds'],
  ['All in funds', 'funds', '$50 savings · $950 funds'],
])
  test(`${name}: pick it, and a week buys the funds`, async ({ page }) => {
    await page.goto('./plans');
    const card = page.locator('.plan', { hasText: name });
    await expect(card).toContainText(split);
    await card.click();
    await expect(page).toHaveURL(new RegExp(`/kid\\?plan=${id}&day=1$`));
    await expect(page.getByText(`Your money, ${name} plan`)).toBeVisible();
    await expect(time(page)).toHaveText('Year 1 · Month 1 day 1');
    // Day 1: all $1,000 is there, with the fund money on hold.
    await expect(page.locator('main')).toContainText('$1,000.00');
    await expect(page.locator('main')).toContainText('On hold');
    await expect(page.getByText("You don't own any yet").first()).toBeVisible();
    // All three have an avatar and badges.
    await expect(page.getByRole('link', { name: 'Your badges' })).toBeVisible();
    await press(page, 'Next: Your funds are bought');
    await expect(time(page)).toHaveText('Year 1 · Month 1 day 8');
    await expect(page.locator('main')).not.toContainText('On hold');
    await expect(page.getByText(/^Yours: \$/).first()).toBeVisible();
    // Nobody's name is on any screen.
    expect(await page.locator('body').innerText()).not.toMatch(/Jordan|Priya|Sam\b|Maya|Leo|Aiden/);
    // And back to the picker.
    await page.getByRole('link', { name: DEMO_TEXT.changePlan }).click();
    await expect(page.getByText(DEMO_TEXT.pickAgain)).toBeVisible();
    await expect(page.getByRole('heading', { name: DEMO_TEXT.pickHeading })).toBeVisible();
  });

test('every clock button, from the keyboard', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=1');
  const key = async (name: string) => {
    await page.getByRole('button', { name, exact: true }).focus();
    await page.keyboard.press('Enter');
  };
  await key('+1 month');
  await expect(time(page)).toContainText('Year 1 · Month 2');
  await expect(page.getByRole('button', { name: '+1 month' })).toBeFocused();
  await key('+1 year');
  await expect(time(page)).toContainText('Year 2 · Month 2');
  await key('Back to Year 1');
  await expect(time(page)).toHaveText('Year 1 · Month 1 day 1');
  for (let y = 2; y <= 6; y++) {
    await key('+1 year');
    await expect(time(page)).toContainText(`Year ${y} · Month 1`);
  }
  // The drop stops the clock until there's a choice, made from the keyboard too.
  await key('+1 year');
  await expect(time(page)).toContainText('Year 6 · Month 3 day 21', { useInnerText: false });
  await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/choice=hold/);
  for (let y = 7; y <= 10; y++) {
    await key('+1 year');
    await expect(time(page)).toContainText(`Year ${y} · Month 3`);
  }
  await key('+1 year');
  await expect(time(page)).toHaveText('End of Year 10');
  // Nothing past the end: these stay, and do nothing.
  for (const name of ['+1 month', '+1 year']) {
    await expect(page.getByRole('button', { name })).toBeDisabled();
    await key(name);
  }
  await expect(time(page)).toHaveText('End of Year 10');
  await expect(page).toHaveURL(/day=3654&choice=hold$/);
});

test('Next goes through them all, on the screen you’re on', async ({ page }) => {
  await page.goto('./kid/graphs?plan=balanced&day=1&g=funds');
  for (const [label, day, when] of [
    ['Your funds are bought', 8, 'Year 1 · Month 1'],
    ['First interest', 36, 'Year 1 · Month 2'],
    ['First dividend', 92, 'Year 1 · Month 4'],
    ['First 1-year GIC matures', 372, 'Year 2 · Month 1'],
    ['The Year 4 dip', 1429, 'Year 4 · Month 11'],
    ['The Year 6 drop', 1878, 'Year 6 · Month 2'],
    ['The bottom of the Year 6 drop', 1908, 'Year 6 · Month 3'],
    ['The Year 8 slide', 2906, 'Year 8 · Month 12'],
    ['End of Year 10', 3654, 'End of Year 10'],
  ] as const) {
    if (day === 1908) {
      // The drop's choice comes first.
      await press(page, 'Next: Hold or sell?');
      await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
    }
    await press(page, `Next: ${label}`);
    await expect(time(page)).toContainText(when);
    await expect(page.locator('.clock__just')).toBeVisible();
    await expect(page).toHaveURL(
      new RegExp(`/graphs\\?plan=balanced&day=${day}&g=funds(&choice=hold)?$`),
    );
  }
  await expect(page.getByRole('button', { name: /^Next:/ })).toHaveCount(0);
});

test('a plan with no GICs skips the GIC moment', async ({ page }) => {
  await page.goto('./kid?plan=funds&day=92');
  await expect(page.getByRole('button', { name: 'Next: The Year 4 dip' })).toBeVisible();
});

test('a refresh keeps the place, and links keep the plan and day', async ({ page }) => {
  await page.goto('./kid?plan=saver&day=1');
  await press(page, '+1 year');
  await expect(time(page)).toContainText('Year 2 · Month 1');
  await press(page, '+1 month');
  await expect(time(page)).toContainText('Year 2 · Month 2');
  const label = await time(page).innerText();
  await page.reload();
  await expect(time(page)).toHaveText(label, { useInnerText: true });
  const here = new URL(page.url()).search;
  expect(here).toMatch(/^\?plan=saver&day=\d+$/);
  await expect(worthOrTotal(page)).toBeVisible();
  for (const href of await page
    .locator('#root a[href*="/kid"]')
    .evaluateAll((all) => all.map((a) => a.getAttribute('href')!)))
    expect(href).toContain(here.slice(1));
  await page.getByRole('link', { name: 'Graphs', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/kid/graphs\\${here}$`));
  await expect(time(page)).toHaveText(label, { useInnerText: true });
});
const worthOrTotal = (page: Page) => page.getByRole('heading', { name: /Total worth/ });

test('Back goes to the screen before, not back through the clock', async ({ page }) => {
  await page.goto('./plans');
  await page.locator('.plan', { hasText: 'Balanced' }).click();
  await press(page, '+1 month');
  await expect(time(page)).toContainText('Year 1 · Month 2');
  await page.getByRole('link', { name: 'Graphs', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Graphs', exact: true })).toBeVisible();
  for (let y = 2; y <= 4; y++) {
    await press(page, '+1 year');
    await expect(time(page)).toContainText(`Year ${y} · Month 2`);
  }
  const now = await time(page).innerText();
  // Home, with the clock where it is: time never goes back.
  await page.goBack();
  await expect(page).toHaveURL(/\/kid\?plan=balanced&day=\d+$/);
  await expect(worthOrTotal(page)).toBeVisible();
  await expect(time(page)).toHaveText(now, { useInnerText: true });
  await page.goBack();
  await expect(page.getByRole('heading', { name: DEMO_TEXT.pickHeading })).toBeVisible();
});

test('Play moves a week each second, pauses, and stops at the end', async ({ page }) => {
  await page.clock.install();
  await page.goto('./kid?plan=balanced&day=1');
  await expect(time(page)).toHaveText('Year 1 · Month 1 day 1');
  // Never by itself.
  await page.clock.runFor(5000);
  await expect(time(page)).toHaveText('Year 1 · Month 1 day 1');
  await page.getByRole('button', { name: 'Play' }).click();
  for (const day of [8, 15, 22]) {
    await page.clock.runFor(1000);
    await expect(time(page)).toContainText(`day ${day}`);
  }
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.clock.runFor(5000);
  await expect(time(page)).toContainText('day 22');

  await page.goto('./kid?plan=balanced&day=3648');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.clock.runFor(1000);
  await expect(time(page)).toHaveText('End of Year 10');
  await expect(page.getByRole('button', { name: 'Play' })).toBeDisabled();
});

test('no flicker: the old figures stay until the new ones are here', async ({ page }) => {
  await page.goto('./kid/graphs?plan=balanced&day=360');
  await expect(page.locator('.ch-figure svg.recharts-surface').first()).toBeVisible();
  // Counts every moment the page is missing its chart or its clock.
  await page.evaluate(() => {
    const w = window as unknown as { gone: number };
    w.gone = 0;
    new MutationObserver(() => {
      if (
        !document.querySelector('.ch-figure svg.recharts-surface') ||
        !document.querySelector('.clock')
      )
        w.gone++;
    }).observe(document.body, { childList: true, subtree: true });
  });
  // Into the next year, whose file comes slowly.
  await page.route('**/y0[3-9].json', async (route) => {
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  for (const label of ['+1 month', '+1 month', '+1 year', '+1 year']) {
    const was = await time(page).innerText();
    await press(page, label);
    await expect(time(page)).not.toHaveText(was, { useInnerText: true });
  }
  expect(await page.evaluate(() => (window as unknown as { gone: number }).gone)).toBe(0);
});

test.describe('with reduced motion', () => {
  test('there is no Play, and the steps still work', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./kid?plan=balanced&day=1');
    await press(page, 'Next: Your funds are bought');
    await expect(time(page)).toContainText('day 8');
    await expect(page.getByRole('button', { name: /Play|Pause/ })).toHaveCount(0);
  });
});

test('older links go to the matching plan', async ({ page }) => {
  await page.goto('./kid/s01');
  await expect(page).toHaveURL(/\/kid\?plan=balanced&day=1$/);
  await page.goto('./kid/s03/graphs?g=mix&day=400');
  await expect(page).toHaveURL(/\/kid\/graphs\?plan=saver&day=400&g=mix$/);
  await expect(time(page)).toContainText('Year 2 · Month 2');
  await page.goto('./kid/s05?day=1950');
  await expect(page.getByText('Your money, All in funds plan')).toBeVisible();
  await page.goto('./kid');
  await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
});

test('a fund that’s all sold says when', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=1950&choice=sell');
  await expect(
    page.getByText('You sold all your units on Year 6, Month 3, day 22').first(),
  ).toBeVisible();
  await expect(page.getByText("You don't own any yet")).toHaveCount(0);
  // The one who held still has theirs, and up to the sell day they're the same.
  await page.goto('./kid?plan=balanced&day=1950');
  await expect(page.getByText(/^Yours: \$/)).toHaveCount(3);
  await page.goto('./kid?plan=balanced&day=1906&choice=sell');
  await expect(page.getByText(/^Yours: \$/)).toHaveCount(3);
});

/** Presses a clock button several times in one go, faster than any day can load. */
const rapid = (page: Page, name: string, times: number) =>
  page
    .getByRole('group', { name: 'Move the class clock' })
    .getByRole('button', { name })
    .evaluate((b: HTMLElement, n) => {
      for (let i = 0; i < n; i++) b.click();
    }, times);

for (const screen of ['kid?plan=balanced&day=1', 'teacher?day=1'])
  test(`quick presses on the clock all count: ${screen}`, async ({ page }) => {
    // Every file takes a while, so a press always comes before the last one's day is in.
    await page.route('**/demo-data/**', async (r) => {
      await new Promise((done) => setTimeout(done, 400));
      await r.continue();
    });
    await page.goto(`./${screen}`);
    await expect(time(page)).toContainText('Year 1 · Month 1');
    await rapid(page, 'Next:', 2);
    await expect(page).toHaveURL(/day=36\b/);
    await expect(time(page)).toContainText('Year 1 · Month 2 day 5');
    // Different buttons, pressed as fast as a person could.
    await press(page, '+1 year');
    await press(page, '+1 year');
    await press(page, '+1 month');
    await press(page, '+1 month');
    await expect(time(page)).toContainText('Year 3 · Month 4');
    // Eight more years: a student stops at the drop, and the teacher's clock stops at the end.
    await rapid(page, '+1 year', 12);
    await expect(time(page)).toContainText(
      screen.startsWith('kid') ? 'Year 6 · Month 3' : 'End of Year 10',
    );
  });

test('a press right after choosing in the drop counts too', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=1907');
  await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeVisible();
  await page.route('**/demo-data/**', async (r) => {
    await new Promise((done) => setTimeout(done, 400));
    await r.continue();
  });
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await press(page, '+1 year');
  await expect(time(page)).toContainText('Year 7 · Month 3');
});

test('a press in the same instant as the choice counts, and one before it does nothing', async ({
  page,
}) => {
  await page.goto('./kid?plan=balanced&day=1907');
  await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeVisible();
  await rapid(page, '+1 year', 2);
  await rapid(page, 'Next:', 2);
  await expect(page).toHaveURL(/day=1907$/);
  await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeVisible();
  // Both presses before the page has drawn anything new.
  await page.evaluate((hold) => {
    const button = (words: string) =>
      [...document.querySelectorAll('button')].find((b) => b.textContent === words)!;
    const year = button('+1 year');
    button(hold).click();
    year.click();
  }, DEMO_TEXT.hold);
  await expect(time(page)).toContainText('Year 7 · Month 3');
  await expect(page).toHaveURL(/choice=hold/);
});

test('big market days: the 5 biggest, then all of them', async ({ page }) => {
  await page.goto('./kid/graphs?plan=balanced&day=3654&g=funds');
  await page.getByRole('button', { name: 'Since you bought' }).click();
  const rows = page.locator('.notes-list li');
  await expect(rows).toHaveCount(5);
  await page.getByRole('button', { name: 'Show all' }).click();
  expect(await rows.count()).toBeGreaterThan(20);
  await page.getByRole('button', { name: 'Show the 5 biggest' }).click();
  await expect(rows).toHaveCount(5);
});

test('the end: the last interest and the whole Month 12 statement', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=99999');
  await expect(time(page)).toHaveText('End of Year 10');
  await expect(page.locator('.activity__row').first()).toContainText('Savings interest');
  await expect(page.locator('.activity__row').first()).toContainText('End of Year 10');
  // (A GIC can still be growing past the end: "Ready Year 11, Month 1, day 10" is its true day.)
  await expect(page.getByText('Year 11, Month 1, day 1', { exact: true })).toHaveCount(0);
  await expect(page.locator('.activity')).not.toContainText('Year 11');
  await page.goto('./kid/statements?plan=balanced&day=3654');
  await expect(page.getByRole('heading', { name: 'Year 10, Month 12 statement' })).toBeVisible();
  await expect(page.getByText('Ending balance')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Year 11' })).toHaveCount(0);
  expect(await calendarWords(page)).toEqual([]);
});

test('no calendar in the help, the tables or a tapped chart', async ({ page }) => {
  test.setTimeout(90_000);
  for (const address of [
    'kid?',
    'kid/graphs?g=worth&',
    'kid/graphs?g=funds&',
    'kid/badges?',
    'kid/statements?',
  ]) {
    await page.goto(`./${address}plan=balanced&day=1908`);
    await expect(time(page)).toContainText('Year 6 · Month 3');
    await page.waitForLoadState('networkidle');
    const table = page.getByRole('button', { name: 'Show as a table' }).first();
    if (await table.isVisible()) await table.click();
    const chart = page.locator('.ch-figure').first();
    if (await chart.isVisible()) {
      await chart.scrollIntoViewIfNeeded();
      const b = (await chart.boundingBox())!;
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await expect(page.locator('.ch-tip')).toContainText(/Year 6, Month \d+, day \d+/);
      expect(await calendarWords(page), address).toEqual([]);
    }
    const helps = page.locator('#root').getByRole('button', { name: /^What|\?$/ });
    for (let i = 0; i < Math.min(await helps.count(), 12); i++) {
      const help = helps.nth(i);
      if (!(await help.isVisible())) continue;
      await help.click();
      expect(await calendarWords(page), `${address} help ${i}`).toEqual([]);
      await page.keyboard.press('Escape');
    }
  }
});
