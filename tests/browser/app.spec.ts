import { test, expect } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({page}) => {
  errors.length = 0;
  page.on('pageerror', error => errors.push(error.message));
});
test.afterEach(() => { expect(errors).toEqual([]); });

test('home renders the keyboard and all modes, with theme persistence', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', {level: 1})).toContainText('Feeling slow on it is normal');
  await expect(page.locator('.hero-keyboard .key').first()).toBeVisible();
  await expect(page.locator('.drill-card')).toHaveCount(5);
  const theme = page.getByLabel('Color theme');
  await theme.selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.reload();
  await expect(theme).toHaveValue('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await theme.selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.reload();
  await expect(theme).toHaveValue('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
});

test('keyboard shortcuts, help dialog, and disabling shortcuts', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name:'Keyboard shortcuts',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.keyboard.press('l');
  await expect(page).toHaveURL(/\/layout$/);
  await page.goto('/');
  await page.getByRole('button', {name:'Keyboard shortcuts',exact:true}).click();
  await page.getByLabel('Enable single-key navigation shortcuts').uncheck();
  await page.keyboard.press('Escape');
  await page.keyboard.press('1');
  await expect(page).toHaveURL(/\/$/);
});

test('public policy pages and source notices resolve', async ({page,request}) => {
  for (const path of ['/privacy','/terms','/legal','/credits']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', {level:1})).toBeVisible();
  }
  for (const path of ['/licenses/GPL-3.0.txt','/licenses/next.txt','/licenses/react.txt','/licenses/lucide.txt','/licenses/space-grotesk.txt','/licenses/dm-sans.txt','/reference-data/languages.json']) {
    expect((await request.get(path)).status(),path).toBe(200);
  }
});

test('API advertises only Raise 2 and all five modes', async ({request}) => {
  const response = await request.get('/api/capabilities');
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.keyboards).toEqual(['raise-2']);
  expect(data.layoutStorage).toBe('browser');
  expect(data.drills.map((drill: {id:string}) => drill.id)).toEqual(['keys','prose','code','nav','chords']);
  expect((await request.post('/api/capabilities')).status()).toBe(405);
});

test('mobile home has no horizontal overflow', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('.hero-keyboard .key').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole('link', {name:'My layout',exact:true})).toBeVisible();
});
