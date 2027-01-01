import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PORT ?? 3210);
const baseURL = `http://localhost:${port}`;

/* The object is drawn by the graphics card where that is possible without a screen, otherwise by software. */
const graphics =
  process.platform === 'darwin'
    ? ['--use-angle=metal', '--enable-gpu']
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const chromium = { ...devices['Desktop Chrome'], launchOptions: { args: graphics } };

/** The unit tests need no browser and no build. */
const chosen = process.argv.filter((argument) => argument.startsWith('--project'));
const onlyCalculations = chosen.length === 1 && chosen[0] === '--project=unit';

/**
 * unit: calculations and the server part of the form, without a browser.
 * desktop, phone, sizes, conditions: the page itself in Chromium. safari and iphone: the most important parts in WebKit.
 */
export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list']],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'unit', testDir: 'tests/unit' },
    {
      name: 'desktop',
      testMatch: 'e2e/desktop/*.spec.ts',
      use: { ...chromium, viewport: { width: 1440, height: 810 } },
    },
    {
      name: 'phone',
      testMatch: 'e2e/phone/*.spec.ts',
      use: {
        ...chromium,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
    { name: 'conditions', testMatch: 'e2e/conditions/*.spec.ts', use: chromium },
    {
      name: 'safari',
      testMatch: 'e2e/safari/*.spec.ts',
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 810 } },
    },
    { name: 'iphone', testMatch: 'e2e/safari/*.spec.ts', use: devices['iPhone 14'] },
  ],
  webServer: onlyCalculations
    ? undefined
    : {
        command: `node node_modules/next/dist/bin/next start -p ${port}`,
        url: baseURL,
        reuseExistingServer: false,
      },
});
