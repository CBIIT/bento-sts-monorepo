import { test as base, expect } from '@playwright/test';
import type { Inventory } from '../src/api/client';

export const model = (name: string, version: string, current = false, full_name = name): Inventory[number] => ({
  type: 'Model', name, version, nanoid: `${name}-${version}`, full_name,
  is_latest_version: current, counts: { nodes: 2, properties: 3, relationships: 1 },
});
export const catalog = [model('A', '3.0.0', true), model('A', '2.0.0'), model('A', '1.0.0'), model('B', '2.0.0', true), model('B', '1.0.0')];

// Deterministic FE scenarios; real backend integration is outside this suite.
export const test = base.extend<{ scenario: { inventory: Inventory } }>({
  scenario: [{ inventory: catalog }, { option: true }],
  page: async ({ page, scenario }, use) => {
    await page.route('**/api/**', route => {
      const url = new URL(route.request().url());
      if (!url.pathname.startsWith('/api/')) return route.fallback();
      if (url.pathname === '/api/v2/models/' && url.searchParams.get('include_counts') === 'true') {
        return route.fulfill({ json: scenario.inventory });
      }
      return route.fulfill({ status: 501, json: { detail: 'Unexpected API request in landing-page test.' } });
    });
    await use(page);
  },
});
export { expect };
