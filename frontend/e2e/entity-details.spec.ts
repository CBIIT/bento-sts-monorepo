import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const model = process.env.QA_DETAIL_MODEL || 'PSDC';
const version = process.env.QA_DETAIL_VERSION || '1.0.0';
const path = `/#/model/${encodeURIComponent(model)}/${encodeURIComponent(version)}`;

test('real snapshot API supports model, node, property, term, reload and back navigation', async ({ page }) => {
  await page.goto(`${path}?all=true`);
  const study = page.getByRole('region', { name: 'study', exact: true });
  await expect(study.getByRole('link', { name: 'study_design', exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: /Display one node/ }).check();
  await study.getByRole('button').click();
  await expect(study.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await study.getByRole('link', { name: 'Node Detail' }).click();
  await expect(page.getByRole('heading', { name: 'study', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'study_design', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'study_design', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Term Definition' }).first().click();
  await expect(page.locator('.entity-kind')).toContainText('TERM');
  await expect(page.locator('.entity-fields')).toContainText('VM Long Name');
  await page.reload();
  await expect(page.locator('.entity-fields')).toContainText('VM Long Name');
  await page.goBack();
  await expect(page.locator('.entity-kind')).toContainText('PROPERTY');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Browse Models' }).click();
  await expect(page.getByRole('checkbox', { name: 'Include all versions' })).toBeChecked();
});

test('matches entity geometry and supports narrow screens without missing icons', async ({ page }, testInfo) => {
  for (const width of [1700, 768, 390]) {
    await page.setViewportSize({ width, height: 1177 });
    await page.goto(path);
    await expect(page.getByRole('region', { name: 'study', exact: true }).getByText('study_design', { exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    if (width === 1700) {
      const header = page.locator('.entity-header');
      expect((await header.boundingBox())?.height).toBe(199);
      await expect(header).toHaveCSS('background-color', 'rgb(54, 59, 66)');
    }
    await testInfo.attach(`entity-${width}`, { body: await page.screenshot(), contentType: 'image/png' });
  }
  const violations = (await new AxeBuilder({ page }).include('.entity-detail').analyze()).violations;
  expect(violations.map(item => ({ id: item.id, impact: item.impact }))).toEqual([]);
});

test('relationships connect real endpoints and support node navigation and print', async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole('heading', { name: /Nodes & Properties/ })).toBeVisible();
  await page.getByRole('link', { name: 'Relationships', exact: true }).click();
  await expect(page.locator('.relationship-edge')).toHaveCount(9);
  await expect(page.locator('.relationship-edge[data-source=study][data-target=program]')).toHaveCount(1);
  await expect(page.locator('.relationship-edge path').first()).toHaveAttribute('marker-end', /url/);
  await page.screenshot({ path: 'qa-results/detail-design/relationships-desktop.png', fullPage: true });
  await expect(page.locator('.flow-entity-card').first()).toBeVisible();
  await page.evaluate(() => { window.print = () => { document.body.dataset.printRequested = 'true'; }; });
  await page.getByRole('button', { name: 'PDF Export' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-print-requested', 'true');
  const studyNode = page.locator('.react-flow__node[data-id=study]');
  const before = await studyNode.boundingBox();
  const edge = page.locator('.relationship-edge[data-source=study][data-target=program] path.react-flow__edge-path');
  const oldPath = await edge.getAttribute('d');
  await page.mouse.move(before!.x + 50, before!.y + 15);
  await page.mouse.down();
  await page.mouse.move(before!.x + 150, before!.y + 75, { steps: 15 });
  await page.mouse.up();
  expect((await studyNode.boundingBox())!.x).toBeGreaterThan(before!.x + 70);
  await expect(edge).not.toHaveAttribute('d', oldPath!);
  const viewport = page.locator('.react-flow__viewport');
  const oldViewport = await viewport.getAttribute('style');
  const canvas = await page.locator('.react-flow__pane').boundingBox();
  await page.mouse.move(canvas!.x + 15, canvas!.y + 15);
  await page.mouse.down();
  await page.mouse.move(canvas!.x + 65, canvas!.y + 45, { steps: 10 });
  await page.mouse.up();
  await expect(viewport).not.toHaveAttribute('style', oldViewport!);
  const oldZoom = await page.locator('.relationship-toolbar output').textContent();
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(page.locator('.relationship-toolbar output')).not.toHaveText(oldZoom!);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  if (await page.getByRole('button', { name: 'Fit view', exact: true }).count()) await page.getByRole('button', { name: 'Fit view', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'study View Detail', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'study', level: 1 })).toBeVisible();
});

test('property opens its actual versioned CDE, reloads, and returns to property', async ({ page }) => {
  await page.goto(`${path}/node/study/property/study_design?all=true`);
  await expect(page.getByText('Research Activity Study Design Type')).toBeVisible();
  await page.getByRole('link', { name: 'CDE Detail', exact: true }).click();
  await expect(page).toHaveURL(/cde\/16979765\/1\?all=true/);
  await expect(page.getByRole('heading', { name: 'CDE 16979765', exact: true })).toBeVisible();
  await expect(page.getByText('Research Activity Study Design Type', { exact: true })).toBeVisible();
  await expect(page.getByText('Clinical Trial', { exact: true })).toBeVisible();
  await expect(page.getByText('C71104', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Clinical Trial', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'qa-results/detail-design/cde-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include('.entity-detail').analyze()).violations).toEqual([]);
  await page.getByRole('navigation', { name: 'Entity navigation' }).getByRole('link', { name: 'study_design', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'study_design', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'CDE 16979765', exact: true })).toBeVisible();
});
