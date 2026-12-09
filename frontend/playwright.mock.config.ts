import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', testMatch: 'mock-routing.spec.ts', workers: 1,
  timeout: 120_000, expect: { timeout: 30_000 },
  outputDir: './qa-results/mock-routing', use: { trace: 'retain-on-failure' },
});
