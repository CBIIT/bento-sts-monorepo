import { beforeAll, afterAll, expect, test, vi } from 'vitest';
import { setupServer } from 'msw/node';
import { handlers } from './handlers';
const server = setupServer(...handlers);
beforeAll(() => { vi.stubGlobal('location', new URL('http://localhost')); server.listen({ onUnhandledRequest: 'error' }); });
afterAll(() => { server.close(); vi.unstubAllGlobals(); });
const get = (path: string) => fetch(`http://localhost/api/v2${path}`);

test('serves fictional landing inventory with card statistics', async () => {
  const response = await get('/models/?include_counts=true');
  expect(response.headers.get('X-Mock-Data')).toBe('synthetic');
  const models = await response.json();
  expect(models).toHaveLength(27);
  expect(models.every((model: { mock_release_date: string }) => /^\d{2}-\d{2}-\d{4}$/.test(model.mock_release_date))).toBe(true);
  expect(new Set(models.map((m: { name: string }) => m.name)).size).toBe(14);
  expect(models.find((m: { name: string }) => m.name === 'DEMO_EMPTY').counts).toEqual({ nodes: 0, properties: 0, relationships: 0 });
  expect(models.find((m: { name: string }) => m.name === 'DEMO_GENOMICS').counts).toEqual({ nodes: 10, properties: 62, relationships: 10 });
  expect((await (await get('/models/?include_counts=true&skip=12&limit=12')).json())).toEqual(models.slice(12, 24));
  expect((await get('/models/?limit=-1')).status).toBe(422);
});
test('retired routes and unsupported operations never fall through to a backend', async () => {
  expect((await get('/model/DEMO_ALPHA/version/2.0.0/nodes')).status).toBe(501);
  expect((await get('/unknown')).status).toBe(501);
  expect((await fetch('http://localhost/api/v2/models/', { method: 'POST' })).status).toBe(501);
});
