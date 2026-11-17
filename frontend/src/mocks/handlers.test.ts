import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { handlers } from './handlers';
import { getInventory, getModelDetail } from '../api/client';
import snapshot from './snapshot.json';

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('captured API mocks', () => {
  it('loads the recorded inventory through the existing API client', async () => {
    const rows = await getInventory();
    expect(rows).toEqual(snapshot.responses['/api/v2/models/?include_counts=true'].body);
    expect(rows.length).toBeGreaterThan(0);
  });
  it('provides a node response for every recorded model version', async () => {
    const rows = await getInventory();
    for (const row of rows) {
      const detail = await getModelDetail(row.name!, row.version!);
      expect(detail.model?.version_id).toBe(row.nanoid);
      expect(detail.nodes).toHaveLength(row.counts.nodes);
    }
  });
  it('returns 404 for an unknown model version', async () => {
    const response = await fetch('/api/v2/model/unknown/version/missing/nodes');
    expect(response.status).toBe(404);
  });
  it('blocks uncaptured API calls instead of contacting the backend', async () => {
    expect((await fetch('/api/v2/uncaptured')).status).toBe(501);
    expect((await fetch('/api/v2/models/?include_counts=true&limit=1')).status).toBe(501);
  });
  it('supports empty and error overrides using the real client', async () => {
    server.use(http.get('/api/v2/models/', () => HttpResponse.json([])));
    expect(await getInventory()).toEqual([]);
    server.use(http.get('/api/v2/models/', () => HttpResponse.json({ detail: 'Unavailable' }, { status: 503 })));
    await expect(getInventory()).rejects.toThrow('(503)');
  });
});
