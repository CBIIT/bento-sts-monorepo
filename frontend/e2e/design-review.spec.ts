import { test, expect } from '@playwright/test';

const reference = 'https://www.figma.com/design/GRMUjXZMnGKCopFpyVbrLv/MDB-design?node-id=221-21108';

// Capture review evidence for the approved landing-page scope. A successful test
// means the capture/layout probes ran; it is NOT a Figma-conformance verdict.
test('design review evidence for Browse Models', async ({ page }, testInfo) => {
  await testInfo.attach('Figma reference — Browse Models', { body: Buffer.from(reference), contentType: 'text/plain' });
  await page.goto('/#/');
  await expect(page.getByRole('heading', { name: 'Browse Models', exact: true })).toBeVisible();
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1700, 768, 375]) {
    await page.setViewportSize({ width, height: 1015 });
    await expect(page.getByRole('checkbox', { name: 'Include all versions' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const screenshot = testInfo.outputPath(`browse-models-${width}.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
    await testInfo.attach(`Browse Models ${width}px`, { path: screenshot, contentType: 'image/png' });
  }
  await page.setViewportSize({ width: 1700, height: 1015 });
  await testInfo.attach('Review scope and pending verdict', { body: Buffer.from(JSON.stringify({
    source: reference,
    compare: ['landing-page sidebar and header', 'card layout', 'colors and typography', 'spacing and control styling', 'responsive usability'],
    approvedDifferences: ['real model data and approved name/date fallbacks', 'unimplemented navigation is disabled with accessible explanations', 'release-date sort is disabled until API provides dates'],
    visualVerdict: 'REVIEW REQUIRED — screenshot capture is not visual approval',
  }, null, 2)), contentType: 'application/json' });
});
