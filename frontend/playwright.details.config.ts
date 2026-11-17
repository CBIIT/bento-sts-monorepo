import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  testMatch: 'entity-details.spec.ts',
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  outputDir: './qa-results/detail-design/playwright',
  use: { baseURL: process.env.QA_BASE_URL || 'http://127.0.0.1:25173', viewport: { width: 1700, height: 1177 }, trace: 'retain-on-failure' },
});
