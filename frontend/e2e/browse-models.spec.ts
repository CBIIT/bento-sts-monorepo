import type { Page } from '@playwright/test';
import { test, expect, model } from './fixtures';
import AxeBuilder from '@axe-core/playwright';

// Expected values are independent of the rendered UI.
const currentNames = ['A version 3.0.0', 'B version 2.0.0'];
const allNames = [
  'A version 3.0.0', 'A version 2.0.0', 'A version 1.0.0',
  'B version 2.0.0', 'B version 1.0.0',
];
const cards = (page: Page) => page.getByRole('article');
const allVersions = (page: Page) => page.getByRole('checkbox', { name: /^Include all versions/ });
async function expectCards(page: Page, names: string[]) {
  await expect(cards(page)).toHaveCount(names.length);
  await expect.poll(() => cards(page).evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')))).toEqual(names);
}
async function openModels(page: Page) {
  const control = page.getByRole('button', { name: 'Models', exact: true });
  if (await control.getAttribute('aria-expanded') !== 'true') await control.click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Browse Models', exact: true })).toBeVisible();
});

test('current models, fixture statistics, all versions, and revert', async ({ page }) => {
  await expectCards(page, currentNames);
  await expect(page.locator('.result-summary')).toHaveText('2 Current Models');
  const card = page.getByRole('article', { name: currentNames[0], exact: true });
  await expect(card.locator('dl dd')).toHaveText(['2', '3', '1']);
  await allVersions(page).check();
  await expectCards(page, allNames);
  await expect(page.locator('.result-summary')).toHaveText('2 Models5 Model versions');
  await allVersions(page).uncheck();
  await expectCards(page, currentNames);
  await expect(page.locator('.result-summary')).toHaveText('2 Current Models');
});

test('model inclusion and restore', async ({ page }) => {
  await expectCards(page, currentNames);
  await allVersions(page).check();
  await openModels(page);
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await expectCards(page, allNames.slice(0, 3));
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Clear model selection' }).click();
  await expectCards(page, allNames);
});

test('reversible name and version sorting', async ({ page }) => {
  await allVersions(page).check();
  await expectCards(page, allNames);
  await page.getByRole('button', { name: 'Short Name, ascending. Reverse sort', exact: true }).click();
  await expectCards(page, ['B version 2.0.0', 'B version 1.0.0', ...allNames.slice(0, 3)]);
  await page.getByRole('button', { name: 'Release Version', exact: true }).click();
  await expectCards(page, ['A version 1.0.0', 'B version 1.0.0', 'A version 2.0.0', 'B version 2.0.0', 'A version 3.0.0']);
  await page.getByRole('button', { name: 'Release Version, ascending. Reverse sort', exact: true }).click();
  await expectCards(page, ['A version 3.0.0', 'A version 2.0.0', 'B version 2.0.0', 'A version 1.0.0', 'B version 1.0.0']);
});

test('rapid changes resolve to the final selection with API responses', async ({ page }) => {
  await expectCards(page, currentNames);
  await allVersions(page).check();
  await allVersions(page).uncheck();
  await allVersions(page).check();
  await openModels(page);
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await expectCards(page, allNames.slice(0, 3));
  await expect(page.locator('.result-summary')).toHaveText('1 Model3 Model versions');
});

test('fault injection: HTTP 503 is an error, then retry restores the inventory', async ({ page }) => {
  await page.route('**/api/v2/models/?*', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"detail":"QA injected failure"}' }));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Unable to load data');
  await expect(page.getByRole('heading', { name: 'No models to display' })).toHaveCount(0);
  await expect(page.locator('.result-summary')).toHaveCount(0);
  await page.unroute('**/api/v2/models/?*');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expectCards(page, currentNames);
});

test('keyboard controls and automated accessibility', async ({ page }) => {
  await expectCards(page, currentNames);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await allVersions(page).focus();
  await page.keyboard.press('Space');
  await expectCards(page, allNames);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
});

test('desktop and mobile visual artifacts with no horizontal overflow', async ({ page }, testInfo) => {
  await expectCards(page, currentNames);
  for (const width of [1440, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(page.getByRole('heading', { name: 'Browse Models', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 1440 || width === 375) {
      const screenshot = testInfo.outputPath(`browse-models-${width}.png`);
      await page.screenshot({ path: screenshot, fullPage: true });
      await testInfo.attach(`Browse Models ${width}px`, { path: screenshot, contentType: 'image/png' });
    }
  }
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
});


test('browse URL restores filters, version mode, sorting, and declared unavailable navigation', async ({ page }) => {
  await expectCards(page, currentNames);
  await allVersions(page).check();
  await openModels(page);
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Release Version', exact: true }).click();
  await expectCards(page, ['A version 1.0.0', 'A version 2.0.0', 'A version 3.0.0']);
  await page.reload();
  await expect(allVersions(page)).toBeChecked();
  await expect(page.getByRole('button', { name: 'Release Version, ascending. Reverse sort' })).toHaveAttribute('aria-pressed', 'true');
  await expectCards(page, ['A version 1.0.0', 'A version 2.0.0', 'A version 3.0.0']);
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  for (const name of ['Search Terms', 'Compare Models', 'Global Search']) {
    await expect(navigation.locator('.nav-item').filter({ hasText: name })).toBeVisible();
    await expect(navigation.getByRole('link', { name, exact: true })).toHaveCount(0);
  }
  await expect(navigation).toContainText(/coming soon|not available/i);
});

test('malformed encoded detail URL does not crash the application', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#/model/%E0%A4%A/1.0.0');
  await expect(page.getByRole('heading', { name: 'Browse Models', exact: true })).toBeVisible();
  await expectCards(page, currentNames);
  expect(errors).toEqual([]);
});


test.describe('empty model', () => {
  test.use({ scenario: { inventory: [{ ...model('EMPTY', '1.0.0', true), counts: { nodes: 0, properties: 0, relationships: 0 } }] } });
  test('zero-count model remains visible on the landing page', async ({ page }) => {
    await expectCards(page, ['EMPTY version 1.0.0']);
    await expect(cards(page).locator('dl dd')).toHaveText(['0', '0', '0']);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.reload();
    await expectCards(page, ['EMPTY version 1.0.0']);
  });
});

test.describe('pagination', () => {
  test.use({ scenario: { inventory: [...Array.from({ length: 51 }, (_, i) => model('A', `${51 - i}.0.0`, i === 0)), model('B', '2.0.0', true), model('B', '1.0.0')] } });
  test('pagination preserves totals and resets offset when returning to current versions', async ({ page }) => {
    await expectCards(page, ['A version 51.0.0', 'B version 2.0.0']);
    await allVersions(page).check();
    const firstPage = Array.from({ length: 12 }, (_, index) => `A version ${51 - index}.0.0`);
    await expectCards(page, firstPage);
    await expect(page.locator('.result-summary')).toHaveText('2 Models53 Model versions');
    const pagination = page.getByRole('navigation', { name: 'Model pages', exact: true });
    const pageNumber = pagination.getByRole('textbox', { name: 'Page number' });
    await expect(pagination.getByRole('combobox', { name: 'Cards per page' })).toHaveValue('12');
    await expect(pageNumber).toHaveValue('1');
    await expect(pagination.getByRole('button', { name: 'Previous page', exact: true })).toBeDisabled();
    await pagination.getByRole('button', { name: 'Next page', exact: true }).click();
    await expectCards(page, Array.from({ length: 12 }, (_, i) => `A version ${39 - i}.0.0`));
    await pagination.getByRole('button', { name: 'Last page', exact: true }).click();
    const lastPage = ['A version 3.0.0', 'A version 2.0.0', 'A version 1.0.0', 'B version 2.0.0', 'B version 1.0.0'];
    await expectCards(page, lastPage);
    await expect(pageNumber).toHaveValue('5');
    await expect(pagination.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();
    await page.reload();
    await expectCards(page, lastPage);
    await pagination.getByRole('button', { name: 'First page', exact: true }).click();
    await expectCards(page, firstPage);
    await pageNumber.fill('3');
    await pageNumber.press('Enter');
    await expectCards(page, Array.from({ length: 12 }, (_, i) => `A version ${27 - i}.0.0`));
    await pagination.getByRole('combobox', { name: 'Cards per page' }).selectOption('24');
    await expect(cards(page)).toHaveCount(24);
    await expect(pageNumber).toHaveValue('1');
    await pagination.getByRole('combobox', { name: 'Cards per page' }).selectOption('0');
    await expect(cards(page)).toHaveCount(53);
    await pagination.getByRole('combobox', { name: 'Cards per page' }).selectOption('12');
    await pagination.getByRole('button', { name: 'Last page', exact: true }).click();
    await allVersions(page).uncheck();
    await expectCards(page, ['A version 51.0.0', 'B version 2.0.0']);
    await expect(page.locator('.result-summary')).toHaveText('2 Current Models');
    await expect(pageNumber).toHaveValue('1');
    await expect(pagination.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();
  });
});
