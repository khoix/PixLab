import { defineConfig, devices } from '@playwright/test';

/** The itch.io build, played inside another site's page. */
export default defineConfig({
  testDir: './e2e-itch',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4174' },
  webServer: {
    command: 'npm run build:itch && node scripts/serve-embed.mjs',
    url: 'http://localhost:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
