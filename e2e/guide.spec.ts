// The walkthrough, the tips, the menu and Coming soon, as somebody would use them.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import { FEEDBACK_URL } from '../src/demo/links.ts';
import { DONE, ENDING, STEPS, TOUR_TEXT, tourAt } from '../src/demo/tour.ts';
import { check, SIZES, textFor } from './layoutCheck';

const bubble = (page: Page) => page.getByRole('dialog');
const press = (page: Page, name: string) =>
  bubble(page).getByRole('button', { name, exact: true }).click();
const clock = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Move the class clock' }).getByRole('button', { name }).click();

/** The part being shown is on screen, and the bubble leaves its top clear. */
async function shown(page: Page, anchor: string, where: string) {
  await expect(page.locator('.tour__hole'), where).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate((name) => {
          const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          const a = r(`[data-tour="${name}"]`);
          const b = r('.tour__bubble');
          const top = {
            left: a.left,
            right: a.right,
            top: a.top,
            bottom: Math.min(a.bottom, a.top + 60),
          };
          const covered =
            top.left < b.right && b.left < top.right && top.top < b.bottom && b.top < top.bottom;
          const inside =
            b.top >= 0 && b.left >= 0 && b.bottom <= innerHeight + 1 && b.right <= innerWidth + 1;
          return { covered, inside, onScreen: a.top >= -1 && a.top < innerHeight - 60 };
        }, anchor),
      { message: where },
    )
    .toEqual({ covered: false, inside: true, onScreen: true });
}

test('the whole tour, from the welcome screen to the end', async ({ page, context }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.getByRole('link', { name: DEMO_TEXT.takeTour }).click();
  for (const s of STEPS) {
    await expect(bubble(page)).toContainText(s.words);
    await expect(bubble(page)).toContainText(TOUR_TEXT.count(s.n));
    await expect(bubble(page)).toContainText(s.tag);
    await shown(page, s.anchor, `step ${s.id}`);
    if (s.live) {
      // Here the page can be pressed: a tap anywhere on a card opens the form.
      await context.route(/forms\.gle|google\.com/, (r) =>
        r.fulfill({ contentType: 'text/html', body: 'the form' }),
      );
      const opened = context.waitForEvent('page');
      const name = (await page.locator('.soon__name').first().boundingBox())!;
      await page.mouse.click(name.x + 20, name.y + name.height / 2);
      const form = await opened;
      expect(form.url()).toBe(FEEDBACK_URL);
      await form.close();
    }
    await press(page, TOUR_TEXT.next);
  }
  await expect(bubble(page)).toContainText(ENDING.title);
  await expect(bubble(page).getByRole('link', { name: ENDING.feedback })).toHaveAttribute(
    'href',
    FEEDBACK_URL,
  );
  await press(page, ENDING.tries[1].words);
  await expect(bubble(page)).toHaveCount(0);
  await expect(page.locator('[data-tour="drop-choice"]')).toBeVisible();
  // None of the tour's own answers come along.
  await expect(page).toHaveURL(/\/kid\?plan=balanced&day=1907$/);
  await expect(page.locator('[data-tour="drop-choice"]')).not.toContainText('You said');
  await page.getByRole('button', { name: DEMO_TEXT.sell }).click();
  await expect(page).toHaveURL(/choice=sell/);
  expect(errors).toEqual([]);
});

test('the other two ways on from the end', async ({ page }) => {
  await page.goto(`.${tourAt(DONE)}`);
  await press(page, ENDING.tries[0].words);
  await expect(page.locator('.plan')).toHaveCount(3);
  await page.goto(`.${tourAt(DONE)}`);
  await press(page, ENDING.tries[2].words);
  await expect(page.locator('[data-tour="inflation-switch"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.infl__line').first()).toBeVisible();
});

test('closing the tour clears its quiz, choice and board', async ({ page }) => {
  for (const id of ['3', '7b', '9', '9b']) {
    await page.goto(`.${tourAt(id)}`);
    await press(page, TOUR_TEXT.skip);
    await expect(bubble(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/quiz=|choice=|board=|tips=|tour=/);
  }
  await expect(page.locator('[data-tour="you-vs-class"]')).toBeVisible();
  await expect(page.locator('[data-tour="patience-board"]')).toHaveCount(0);
});

test('a refresh stays on the step; Back, the browser’s Back, and skipping', async ({ page }) => {
  await page.goto(`.${tourAt('6')}`);
  await press(page, TOUR_TEXT.next);
  await expect(bubble(page)).toContainText(STEPS[6].words);
  await page.reload();
  await expect(bubble(page)).toContainText(STEPS[6].words);
  await page.goBack();
  await expect(bubble(page)).toContainText(STEPS[5].words);
  await shown(page, 'tip', 'step 6 again');
  await press(page, TOUR_TEXT.back);
  await expect(bubble(page)).toContainText(STEPS[4].words);
  await press(page, TOUR_TEXT.skip);
  await expect(bubble(page)).toHaveCount(0);
  await expect(page).not.toHaveURL(/tour=/);
  await clock(page, 'Next: Your funds are bought');
  await expect(page.locator('.clock__time')).toContainText('day 8');
  // And from the menu, once more.
  await page.getByRole('button', { name: DEMO_TEXT.menu }).click();
  await page.getByRole('link', { name: DEMO_TEXT.replayTour }).click();
  await expect(bubble(page)).toContainText(STEPS[0].words);
});

test('turning a phone sideways and back keeps the part in view', async ({ page }) => {
  for (const id of ['5', '7b', '10', '11']) {
    const { anchor } = STEPS.find((s) => s.id === id)!;
    await page.setViewportSize({ width: 412, height: 915 });
    await page.goto(`.${tourAt(id)}`);
    await shown(page, anchor, `step ${id}`);
    await page.setViewportSize({ width: 915, height: 600 });
    await shown(page, anchor, `step ${id}, sideways`);
    await page.setViewportSize({ width: 412, height: 915 });
    await shown(page, anchor, `step ${id}, upright again`);
  }
});

test('on the last step, Tab goes on to the cards, and Esc still closes it', async ({ page }) => {
  await page.goto(`.${tourAt('11')}`);
  await expect(page.locator('#h-tour')).toBeFocused();
  let on = '';
  for (let i = 0; i < 12 && !on.includes('soon__go'); i++) {
    await page.keyboard.press('Tab');
    on = await page.evaluate(() => document.activeElement?.className ?? '');
  }
  expect(on).toContain('soon__go');
  await page.keyboard.press('Escape');
  await expect(bubble(page)).toHaveCount(0);
});

test('by keyboard: the focus stays in the bubble, and Esc closes it', async ({ page }) => {
  await page.goto(`.${tourAt('7')}`);
  await expect(page.locator('#h-tour')).toBeFocused();
  await expect(page.locator('.drop')).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.tour__bubble'))).toBe(
      true,
    );
  }
  for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('.tour__bubble'))).toBe(true);
  // The page underneath can't be pressed.
  expect(await page.evaluate(() => !!document.querySelector('.drop')!.closest('[inert]'))).toBe(
    true,
  );
  await page.keyboard.press('Escape');
  await expect(bubble(page)).toHaveCount(0);
  await expect(page.locator('[data-tour="drop-choice"]')).toBeVisible();
});

for (const size of [...SIZES, { name: 'projector', width: 1920, height: 1080 }])
  test(`the tour fits at ${size.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const id of [...STEPS.map((s) => s.id), DONE]) {
      const step = STEPS.find((s) => s.id === id);
      await page.goto(`.${tourAt(id)}`);
      await expect(bubble(page)).toContainText(step?.words ?? ENDING.title);
      for (const wide of [false, true])
        for (const text of textFor(size.width)) {
          const name = `tour-${id}-${size.name}-${text.name}${wide ? '-wide' : ''}`;
          await check(page, name, text.scale, wide, false);
          if (step) await shown(page, step.anchor, name);
        }
    }
  });

const tip = (page: Page) => page.locator('[data-tour="tip"]');
test('tips: one at a time, at the right moments, and not too often', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=1');
  await expect(tip(page)).toContainText('protected up to $100,000');
  await page.getByRole('button', { name: DEMO_TEXT.tipMore }).click();
  await expect(tip(page)).toContainText('CDIC) protects savings');
  await page.getByRole('button', { name: DEMO_TEXT.tipClose }).click();
  await expect(tip(page)).toHaveCount(0);
  await expect(page.locator('.kid__main')).toBeFocused();
  // A year's jump passes several: only the newest shows, and the rest are in the list.
  await clock(page, '+1 year');
  await expect(tip(page)).toHaveCount(1);
  await expect(tip(page)).toContainText('compound interest');
  await tip(page).getByRole('link', { name: DEMO_TEXT.tipsSoFar }).click();
  await expect(page.locator('.tips__one')).toHaveCount(7);
  await expect(tip(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to Home' }).click();
  await clock(page, '+1 month');
  await expect(page.locator('.clock__time')).toContainText('Month 2');
  await clock(page, '+1 month');
  await expect(page.locator('.clock__time')).toContainText('Month 3');
  await expect(tip(page)).toHaveCount(0);
});

test('tips: the drop’s, the choice’s and the inflation switch’s', async ({ page }) => {
  await page.goto('./kid?plan=funds&day=1906');
  await expect(tip(page)).toContainText('never with a guarantee');
  // Never while hold or sell is on screen, and not the inflation switch's either.
  await clock(page, DEMO_TEXT.watchDaily);
  await expect(page.locator('[data-tour="drop-choice"]')).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
  await page.locator('[data-tour="inflation-switch"]').click();
  await expect(page.locator('.infl__line').first()).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
  await page.locator('[data-tour="inflation-switch"]').click();
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await expect(tip(page)).toContainText('biggest up days');
  await page.goto('./kid?plan=funds&day=500');
  await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
  await page.locator('[data-tour="inflation-switch"]').click();
  await expect(tip(page)).toContainText('around 2% a year');
  await page.goto('./kid/reveal?plan=funds&day=3654&choice=hold');
  await expect(page.locator('.reveal__real')).toContainText('From late 2007 to early 2009');
  await expect(tip(page)).toHaveCount(0);
});

test('the teacher turns tips off, and sees which ones the class has had', async ({ page }) => {
  await page.goto('./teacher?plan=balanced&day=8');
  const list = page.getByRole('region', { name: DEMO_TEXT.tipsSeen }).locator('li');
  await expect(list).toHaveCount(3);
  await expect(list.first()).toContainText('diversification');
  await expect(list.last()).toContainText('When a student turns on');
  await page.getByRole('switch', { name: DEMO_TEXT.tipsSwitch }).click();
  await expect(page.getByText(DEMO_TEXT.tipsOff)).toBeVisible();
  await page.getByRole('link', { name: DEMO_TEXT.teacherBack }).click();
  await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
  await expect(page.getByRole('link', { name: DEMO_TEXT.tipsSoFar })).toHaveCount(0);
  await clock(page, '+1 month');
  await expect(page).toHaveURL(/tips=off/);
});

test('Coming soon and the menu: every feedback button opens the one form', async ({
  page,
  context,
}) => {
  // The form itself is never opened here.
  await context.route(/forms\.gle|google\.com/, (r) =>
    r.fulfill({ contentType: 'text/html', body: 'the form' }),
  );
  // "Give feedback" is for teachers: never on a student's screen.
  for (const [at, there] of [
    ['', true],
    ['teacher?day=400', true],
    ['next', true],
    ['quiz', false],
    ['plans', false],
    ['kid/reveal?plan=saver&day=3654&choice=hold', false],
    ['kid/graphs?plan=saver&day=400', false],
    ['kid?plan=saver&day=400', false],
  ] as const) {
    await page.goto(`./${at}`);
    await page.getByRole('button', { name: DEMO_TEXT.menu }).click();
    await expect(page.getByRole('link', { name: DEMO_TEXT.startAgain })).toBeVisible();
    await expect(
      page.locator('.demo-menu').getByRole('link', { name: DEMO_TEXT.feedback }),
    ).toHaveCount(there ? 1 : 0);
  }
  await page.getByRole('link', { name: DEMO_TEXT.soon }).click();
  await expect(page.getByRole('heading', { name: DEMO_TEXT.soonTitle })).toBeVisible();
  await expect(page.locator('.soon__card')).toHaveCount(3);
  await expect(page.locator('.soon__card', { hasText: 'Inflation, deeper' })).toContainText(
    'Started',
  );
  const asks = page.locator(`a[href="${FEEDBACK_URL}"]`);
  await expect(asks).toHaveCount(4);
  for (const a of await asks.all()) {
    const opened = context.waitForEvent('page');
    await a.click();
    const form = await opened;
    expect(form.url()).toBe(FEEDBACK_URL);
    await form.close();
  }
  await page.getByRole('link', { name: DEMO_TEXT.soonBack }).click();
  await expect(page).toHaveURL(/\/kid\?plan=saver&day=400$/);
  // The menu closes with Esc, and Start again goes to the welcome screen.
  const menu = page.getByRole('button', { name: DEMO_TEXT.menu });
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole('link', { name: DEMO_TEXT.startAgain }).click();
  await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
});

test('the picture: initials, or an animal if you like', async ({ page }) => {
  await page.goto('./kid/badges?plan=balanced&day=1002');
  await expect(page.locator('.avatar')).toHaveText('MC');
  await page.getByRole('button', { name: 'Animal' }).click();
  await expect(page.locator('.avatar img').first()).toBeVisible();
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.locator('.avatar img').first()).toBeVisible();
});
