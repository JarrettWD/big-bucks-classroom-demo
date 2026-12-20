import { defineConfig, devices } from '@playwright/test';

// Layout tests run against the production build served by `vite preview`, with the
// demo data from public/demo-data (no database, no network).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173/big-bucks-classroom-demo/',
    trace: 'on-first-retry',
  },
  projects: [
    {
      // A tablet, where the whole clock shows. The phone's own clock is in e2e/screens.spec.ts, and
      // the layout tests set every size themselves.
      name: 'layout',
      use: { ...devices['Pixel 7'], viewport: { width: 800, height: 1280 } },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://127.0.0.1:4173/big-bucks-classroom-demo/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
