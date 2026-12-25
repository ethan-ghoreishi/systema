import { defineConfig, devices } from '@playwright/test';

// End-to-end smoke tests run against the dev server (base '/').
// Run `npx playwright install` once to download browsers.
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  outputDir: 'test-results/browser',
  reporter: [
    ['list'],
    [
      'json',
      { outputFile: process.env.SYSTEMA_BROWSER_REPORT ?? 'playwright-report/browser.json' },
    ],
  ],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 14'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    // A live-edited server can expose duplicate data modules to test imports.
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
