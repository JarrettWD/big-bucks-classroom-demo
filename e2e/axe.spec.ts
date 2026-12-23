// axe, the accessibility checker, on every screen: no problems allowed.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DONE, STEPS, tourAt } from '../src/demo/tour.ts';

const SCREENS: Record<string, string> = {
  welcome: '/',
  quiz: '/quiz?quiz=111',
  plans: '/plans?quiz=111',
  'coming soon': '/next',
  'home on day 1': '/kid?plan=balanced&day=1',
  'home at a tip': '/kid?plan=balanced&day=372&board=on',
  'home at the drop': '/kid?plan=funds&day=1907',
  'home after selling': '/kid?plan=balanced&day=1907&choice=sell',
  'home after holding': '/kid?plan=balanced&day=1907&choice=hold',
  'home at the end': '/kid?plan=saver&day=3654&choice=hold&board=on&pic=animal',
  graphs: '/kid/graphs?plan=balanced&day=1908',
  'graphs: mix': '/kid/graphs?plan=balanced&day=1908&g=mix',
  'graphs: GICs': '/kid/graphs?plan=balanced&day=1908&g=gics',
  'graphs: funds': '/kid/graphs?plan=balanced&day=1908&g=funds',
  history: '/kid/history?plan=balanced&day=1002',
  badges: '/kid/badges?plan=balanced&day=1002',
  statements: '/kid/statements?plan=balanced&day=1002',
  tips: '/kid/tips?plan=balanced&day=1002',
  reveal: '/kid/reveal?plan=balanced&day=3654&choice=hold',
  teacher: '/teacher?day=1908',
  presenting: '/teacher?day=1908&present=on',
  'unit plan': '/teacher/plan',
  ...Object.fromEntries([...STEPS.map((s) => s.id), DONE].map((id) => [`tour ${id}`, tourAt(id)])),
};

test('no accessibility problems: the clock on a phone, closed and open', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./kid?plan=balanced&day=1878');
  const toggle = page.locator('.clock__toggle');
  for (const open of ['false', 'true']) {
    await expect(toggle).toHaveAttribute('aria-expanded', open);
    const { violations } = await new AxeBuilder({ page }).include('#root').analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await toggle.click();
  }
});

for (const [name, at] of Object.entries(SCREENS))
  test(`no accessibility problems: ${name}`, async ({ page }) => {
    await page.goto(`.${at}`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#root [aria-busy="true"]')).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page }).include('#root').analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
