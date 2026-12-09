import { test, expect, model } from './fixtures';

const names = { ALPHA: 'Example Alpha Model', BETA: 'Example Beta Model', GAMMA: 'Example Gamma Model' };
test.use({ scenario: { inventory: Object.entries(names).flatMap(([id, name]) => [model(id, '2.0.0', true, name), model(id, '1.0.0', false, name)]) } });

test('Figma model selector supports two selections, reload, keyboard dismissal and reset', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByRole('article').first()).toBeVisible();
  const trigger = page.getByRole('button', { name: 'Models', exact: true });
  await expect(trigger).toHaveText('Select your model(s), up to two maximum');
  await trigger.click();
  const options = page.getByRole('group', { name: 'Select up to two models' }).getByRole('button');
  await expect(options.first()).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Find models' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await options.nth(0).click();
  await options.nth(1).click();
  const selectedIds = new URLSearchParams(new URL(page.url()).hash.split('?')[1]).getAll('model');
  await expect(options.nth(2)).toBeDisabled();
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText(selectedIds.sort().join(', '));
  await page.reload();
  await expect(trigger).toHaveText(selectedIds.sort().join(', '));
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.getByRole('button', { name: 'Clear model selection' }).click();
  await expect(trigger).toHaveText('Select your model(s), up to two maximum');
  await expect.poll(() => page.getByRole('article').count()).toBeGreaterThan(2);
  await trigger.click();
  await page.getByRole('heading', { name: 'Browse Models', exact: true }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('expanded Figma selector shows full names while selection keeps model IDs', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.getByRole('button', { name: 'Models', exact: true }).click();
  const group = page.getByRole('group', { name: 'Select up to two models' });
  for (const name of Object.values(names)) {
    await expect(group.getByRole('button', { name, exact: true })).toBeAttached();
  }
  await group.getByRole('button', { name: 'Example Gamma Model', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Models', exact: true })).toHaveText('GAMMA');
  await expect(page).toHaveURL(/model=GAMMA/);
  await expect(page.getByRole('article')).toHaveAttribute('aria-label', /^GAMMA version /);
});

test('mapped model cards show full names and distinguish current and historical designs', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1700, height: 1015 });
  await page.goto('/#/?model=GAMMA');
  const current = page.getByRole('article').first();
  await expect(current.locator('h2')).toHaveText('GAMMA');
  await expect(current.locator('.model-key')).toContainText('Example Gamma Model');
  await expect(current.locator('.current-badge')).toBeVisible();
  await expect(current).toHaveCSS('background-color', 'rgb(33, 59, 92)');
  await expect(current.locator('.version-line')).toHaveCSS('flex-direction', 'row');
  await expect(current.locator('.version-line')).toHaveCSS('flex-wrap', 'nowrap');
  await expect(current).toHaveCSS('font-family', 'Inter, Arial, sans-serif');
  await expect(current.locator('.current-badge')).toHaveCSS('background-color', 'rgb(172, 207, 243)');
  await page.screenshot({ path: testInfo.outputPath('current-card.png') });
  await page.getByRole('checkbox', { name: 'Include all versions' }).check();
  const historical = page.locator('.model-card.is-historical').first();
  await expect(historical).toBeVisible();
  await expect(historical.locator('.current-badge')).toHaveCount(0);
  await expect(historical).toHaveCSS('background-color', 'rgb(43, 48, 55)');
  await expect(page.locator('.result-summary')).toContainText('1 Models');
  await expect(page.locator('.version-count')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('historical-card.png') });
  for (const width of [768, 375, 320]) {
    await page.setViewportSize({ width, height: 1015 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
