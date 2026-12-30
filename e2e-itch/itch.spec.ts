/**
 * The itch.io build, in a frame on another site: only what differs there. The iPhone case is
 * Chromium claiming to be an iPhone, which proves the branch and not Safari.
 */
import { devices, expect, test } from '@playwright/test';
import type { FrameLocator, Page } from '@playwright/test';

async function open(page: Page): Promise<FrameLocator> {
  await page.goto('/');
  const game = page.frameLocator('#game');
  await expect(game.getByTestId('start-run-button')).toBeVisible({ timeout: 20_000 });
  return game;
}

test('loads everything it asks for, and nothing from anywhere else', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) problems.push(`${r.status()} ${r.url()}`);
  });
  page.on('request', (r) => {
    const { protocol, hostname } = new URL(r.url());
    if (protocol.startsWith('http') && !['127.0.0.1', 'localhost'].includes(hostname)) problems.push(`outside: ${r.url()}`);
  });
  const game = await open(page);
  await game.getByTestId('start-run-button').click();
  await game.getByRole('tab', { name: 'COMPENDIUM' }).click();
  await game.getByRole('tab', { name: 'MISSION' }).click();
  await game.getByTestId('enter-sector-button').click();
  await expect(game.locator('canvas.game-canvas')).toBeVisible();
  await page.waitForTimeout(1000);
  expect(problems).toEqual([]);
});

test('the arrow keys play the game and never scroll the page around it', async ({ page }) => {
  const game = await open(page);
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div style="height:3000px"></div>'));
  await game.getByTestId('start-run-button').click();
  await game.getByTestId('enter-sector-button').click();
  await game.locator('canvas.game-canvas').click();
  for (const key of ['ArrowDown', 'ArrowDown', 'Space', 'PageDown']) await page.keyboard.press(key);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('the save code can be copied, and loads', async ({ page }) => {
  const game = await open(page);
  await game.getByTestId('start-run-button').click();
  await game.getByTitle('Click to copy full code').click();
  await expect(game.getByText('CODE COPIED', { exact: true })).toBeVisible();
  await page.reload();
  const again = page.frameLocator('#game');
  const input = again.getByPlaceholder('ENTER CODE');
  await expect(input).toBeVisible({ timeout: 20_000 });
  await input.focus();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(input).not.toHaveValue('');
  await again.getByRole('button', { name: 'LOAD' }).click();
  await expect(again.getByTestId('enter-sector-button')).toBeVisible();
});

test('shows the code when copying is refused', async ({ page }) => {
  await page.addInitScript(() => {
    document.execCommand = () => false;
  });
  const game = await open(page);
  await game.getByTestId('start-run-button').click();
  await game.getByTitle('Click to copy full code').click();
  await expect(game.getByTestId('save-code-text')).not.toHaveValue('');
});

test('a refresh offers the run again', async ({ page }) => {
  await page.addInitScript(() => {
    if (location.port === '4175' && !localStorage.getItem('pixel_labyrinth_save')) {
      localStorage.setItem('pixel_labyrinth_save', JSON.stringify({ currentLevel: 4, stats: { hp: 60, maxHp: 100, coins: 12 }, compendium: ['drone'] }));
    }
  });
  const game = await open(page);
  await game.getByTestId('continue-button').click();
  await expect(game.getByText('SECTOR 4')).toBeVisible();
  await page.reload();
  await page.frameLocator('#game').getByTestId('continue-button').click();
  await expect(page.frameLocator('#game').getByText('60/100').filter({ visible: true })).toBeVisible();
});

test('plays when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage', 'caches']) {
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException('Access is denied', 'SecurityError');
        },
      });
    }
  });
  const game = await open(page);
  await game.getByTestId('start-run-button').click();
  await game.getByTestId('enter-sector-button').click();
  await expect(game.locator('canvas.game-canvas')).toBeVisible();
});

test('the About page lists the licenses', async ({ page }) => {
  const game = await open(page);
  await game.getByTestId('about-button').click();
  await expect(game.getByText('© 2026 khoix. All rights reserved.')).toBeVisible();
  await expect(game.getByText(/@fontsource\/vt323/)).toBeVisible();
});

test('an iPhone is offered a tab of its own', async ({ browser }) => {
  const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13'];
  const context = await browser.newContext({ ...iPhone, baseURL: 'http://localhost:4174' });
  const page = await context.newPage();
  const game = await open(page);
  const [tab] = await Promise.all([context.waitForEvent('page'), game.getByRole('link', { name: 'Play in its own tab' }).click()]);
  await expect(tab.getByTestId('start-run-button')).toBeVisible({ timeout: 20_000 });
  await expect(tab.getByTestId('own-tab')).toHaveCount(0);
  await context.close();
});
