import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', testMatch: 'backend-routing.spec.ts', workers: 1,
  timeout: 120_000, expect: { timeout: 30_000 },
  outputDir: process.env.QA_OUTPUT_DIR ?? './qa-results/backend-routing', use: { trace: 'retain-on-failure' },
});
