// The big moments: the quiz, the drop's choice both ways, the reveal, and the teacher view.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';

const time = (page: Page) => page.locator('.clock__time');
const press = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Move the class clock' }).getByRole('button', { name }).click();
const card = (page: Page, name: string) => page.locator(`[data-tour="${name}"]`);

async function quizToDrop(page: Page) {
  await page.goto('./');
  await page.getByRole('link', { name: DEMO_TEXT.explore }).click();
  for (const answer of ['Wait and see', 'In about five years', "I'm fine with some ups and downs"])
    await page.getByText(answer).click();
  await expect(page.getByText('Your answers sound like')).toContainText('Balanced (medium risk)');
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Wait and see' })).toBeChecked();
  await page.getByRole('link', { name: DEMO_TEXT.seePlans }).click();
  await expect(page.locator('.plan--suggested')).toContainText('Balanced');
  await page.locator('.plan--suggested').click();
  await expect(page).toHaveURL(/\/kid\?plan=balanced&day=1&quiz=111$/);
  for (let y = 2; y <= 6; y++) {
    await press(page, '+1 year');
    await expect(time(page)).toContainText(`Year ${y} · Month 1`);
  }
  // A year on would be Year 7, but the clock stops at the drop.
  await press(page, '+1 year');
  await expect(time(page)).toContainText('Year 6 · Month 3');
  await expect(time(page)).toContainText('day 21');
  await expect(card(page, 'drop-choice')).toContainText(DEMO_TEXT.dropBody);
  await expect(card(page, 'drop-choice')).toContainText("You said you'd wait. What will you do?");
  for (const name of ['Play', DEMO_TEXT.watchDaily, '+1 month', '+1 year', /^Next: Hold or sell/])
    await expect(page.getByRole('button', { name })).toBeDisabled();
}

test('quiz, plan, the drop, then hold', async ({ page }) => {
  await quizToDrop(page);
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await expect(page).toHaveURL(/choice=hold/);
  await expect(page.getByText(DEMO_TEXT.held)).toBeVisible();
  await expect(page.getByText('Why did you sell?')).toHaveCount(0);
  await press(page, 'Next: The bottom of the Year 6 drop');
  await expect(card(page, 'you-vs-class')).toContainText(
    'You held. 4 of your 24 classmates sold in the Year 6 drop.',
  );
  await expect(page.getByText(/^Yours: \$/)).toHaveCount(3);
  await expect(card(page, 'both-paths')).toHaveCount(0);
  await press(page, '+1 year');
  await press(page, '+1 year');
  await expect(card(page, 'both-paths')).toContainText(/You held\$1,\d{3}\.\d\d/);
  await expect(card(page, 'both-paths')).toContainText(/If you had sold\$1,\d{3}\.\d\d/);
});

test('quiz, plan, the drop, then sell', async ({ page }) => {
  await quizToDrop(page);
  await page.getByRole('button', { name: DEMO_TEXT.sell }).click();
  await expect(page).toHaveURL(/choice=sell/);
  await expect(page.getByRole('heading', { name: /Why did you sell/ })).toBeVisible();
  await expect(page.getByText(/In this demo, nothing is saved/)).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(DEMO_TEXT.notSaved)).toBeVisible();
  await press(page, 'Next: The bottom of the Year 6 drop');
  await expect(card(page, 'you-vs-class')).toContainText(
    'You sold. So did 3 of your 24 classmates.',
  );
  await expect(
    page.getByText('You sold all your units on Year 6, Month 3, day 22').first(),
  ).toBeVisible();
  // A refresh keeps the choice.
  await page.reload();
  await expect(card(page, 'you-vs-class')).toContainText('You sold.');
  await press(page, '+1 year');
  await press(page, '+1 year');
  await expect(card(page, 'both-paths')).toContainText('If you had held');
  // Starting over asks again.
  await press(page, 'Back to Year 1');
  await expect(page).not.toHaveURL(/choice=/);
});

test('someone who said they’d buy more is told there’s only hold or sell here', async ({
  page,
}) => {
  await page.goto('./kid?plan=funds&day=1907&quiz=222');
  await expect(card(page, 'drop-choice')).toContainText(
    "You said you'd buy more. In the full version you could. Here, will you hold or sell?",
  );
});

test('Play stops at the drop, and the choice holds on every screen and on Back', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('./kid?plan=balanced&day=1906');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.clock.runFor(1000);
  await expect(card(page, 'drop-choice')).toBeVisible();
  await page.clock.runFor(5000);
  await expect(time(page)).toContainText('day 21');
  // Off to Graphs, choose there, and Back doesn't ask again.
  await page.getByRole('link', { name: 'Graphs', exact: true }).click();
  await page.getByRole('button', { name: DEMO_TEXT.sell }).click();
  await expect(page).toHaveURL(/graphs.*choice=sell/);
  await expect(page.getByText(DEMO_TEXT.sold('Year 7, Month 3'))).toBeVisible();
  // Stopped, not paused: it doesn't set off again by itself.
  await page.clock.runFor(5000);
  await expect(time(page)).toContainText('day 21');
  await expect(page.getByRole('button', { name: 'Play' })).toBeEnabled();
  await page.goBack();
  await expect(page).toHaveURL(/\/kid\?.*choice=sell/);
  await expect(card(page, 'drop-choice')).toHaveCount(0);
});

test('the reveal: only at the end, and only then are its files asked for', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  const secret = () => asked.filter((u) => /reveal\.json|class-results\.json/.test(u));
  await page.goto('./kid/reveal?plan=funds&day=3000&choice=hold');
  await expect(page).toHaveURL(/\/kid\?plan=funds/);
  await expect(page.getByRole('link', { name: DEMO_TEXT.seeReveal })).toHaveCount(0);
  for (let i = 0; i < 2; i++) await press(page, '+1 year');
  await expect(time(page)).toHaveText('End of Year 10');
  await expect(card(page, 'you-vs-class')).toBeVisible();
  expect(secret()).toEqual([]);
  expect(await page.locator('body').innerText()).not.toContain('2015');

  await page.getByRole('link', { name: DEMO_TEXT.seeReveal }).click();
  const reveal = card(page, 'reveal');
  for (const words of [
    DEMO_TEXT.revealShape,
    'The ups and downs you just lived through followed real market history from 2015 to 2024. The Year 4 dip was the late-2018 sell-off. The Year 6 drop was the 2020 pandemic crash. The Year 8 slide was 2022, when inflation and interest rates jumped.',
    DEMO_TEXT.revealPrices,
    DEMO_TEXT.replayTitle,
    DEMO_TEXT.replayStays,
    DEMO_TEXT.replayLesson,
    DEMO_TEXT.luckTitle,
    DEMO_TEXT.luckAsk,
  ])
    await expect(reveal).toContainText(words);
  await expect(reveal).not.toContainText('Year 1 was really');
  await expect(page.locator('.top5 li')).toHaveCount(5);
  await expect(page.locator('.top5 li').nth(0)).toContainText('Pixel Falcon');
  await expect(page.locator('.top5 li').nth(1)).toContainText('Rocket Otter (you)');
  await expect(page.locator('.replay > li')).toHaveCount(6);
  await expect(page.locator('.replay > li').last()).toContainText('Slow & Steady');
  expect(secret()).toHaveLength(2);
});

test('the teacher view: the class clock, the list, the moments and the switch', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('link', { name: DEMO_TEXT.teacherView }).click();
  await expect(page.getByText(DEMO_TEXT.teacherSample)).toBeVisible();
  await expect(page.locator('.roster__row')).toHaveCount(25);
  await expect(page.locator('.teacher__spot')).toHaveText('Everyone starts with $1,000.');
  await press(page, '+1 month');
  await expect(time(page)).toContainText('Year 1 · Month 2');
  await page.getByRole('button', { name: 'go to The bottom of the Year 6 drop' }).click();
  await expect(time(page)).toContainText('Year 6 · Month 3');
  await expect(page.locator('.teacher__spot')).toHaveText(
    '4 students sold during the Year 6 drop. 21 held on.',
  );
  await expect(page.locator('.lesson--now')).toContainText('Could anyone know this was the lowest');
  await expect(page.locator('.lesson')).toHaveCount(9);
  for (const n of await page.locator('.lesson__asks').all()) {
    const asks = await n.locator('li').count();
    expect(asks === 2 || asks === 3).toBe(true);
  }
  await expect(page.getByText(DEMO_TEXT.moneyNote)).toBeVisible();
  const board = page.getByRole('switch', { name: DEMO_TEXT.boardSwitch });
  await expect(board).toHaveAttribute('aria-checked', 'false');
  await board.click();
  await expect(board).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(board).toHaveAttribute('aria-checked', 'true');
  // It's on the student's Home from now on, whichever plan is picked.
  await page.getByRole('link', { name: DEMO_TEXT.teacherBack }).click();
  await page.locator('.plan', { hasText: 'All in funds' }).click();
  await expect(card(page, 'patience-board')).toContainText(DEMO_TEXT.boardEmpty);
});

test('the patience board: off until switched on, with nicknames and points only', async ({
  page,
}) => {
  await page.goto('./kid?plan=saver&day=3654&choice=hold');
  await expect(card(page, 'you-vs-class')).toBeVisible();
  await expect(card(page, 'patience-board')).toHaveCount(0);
  await page.getByRole('link', { name: DEMO_TEXT.teacherView }).click();
  await page.getByRole('switch', { name: DEMO_TEXT.boardSwitch }).click();
  await page.getByRole('link', { name: DEMO_TEXT.teacherBack }).click();
  const board = card(page, 'patience-board');
  // The top ones, and then the student's own.
  await expect(board.locator('.board__row')).toHaveCount(7);
  await expect(board.locator('.board__row').last()).toContainText('Cozy Acorn (you)597');
  await expect(board.locator('.board__row').first()).toContainText('Sunny Compass698');
  await expect(board).toContainText(
    "You: 597 pts. You're in 15th place. 83 more to reach the top 5.",
  );
  await expect(board).toContainText(DEMO_TEXT.boardCool);
  await expect(board).not.toContainText('$');
  await board.getByText(DEMO_TEXT.boardHow).click();
  await expect(board).toContainText(DEMO_TEXT.boardMoney);
  // The All in funds holder is on it.
  await page.goto('./kid?plan=funds&day=3654&choice=hold&board=on');
  await expect(board).toContainText("You: 680 pts. You're tied for 4th with 2 others.");
  await expect(board.locator('.board__row--me')).toContainText('Rocket Otter (you)');
});

test('to the teacher view and back keeps the plan, and can’t skip the drop’s choice', async ({
  page,
}) => {
  await page.goto('./kid?plan=saver&day=400&quiz=000');
  await page.getByRole('link', { name: DEMO_TEXT.teacherView }).click();
  await expect(time(page)).toContainText('Year 2 · Month 2');
  await page.getByRole('button', { name: 'go to The Year 8 slide' }).click();
  await page.getByRole('link', { name: DEMO_TEXT.teacherBack }).click();
  await expect(page).toHaveURL(/\/kid\?plan=saver&day=1907&quiz=000$/);
  await expect(card(page, 'drop-choice')).toBeVisible();
});
