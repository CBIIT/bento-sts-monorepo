import { beforeAll, afterAll, expect, test, vi } from 'vitest';
import { setupServer } from 'msw/node';
import { handlers } from './handlers';
const server = setupServer(...handlers);
beforeAll(() => { vi.stubGlobal('location', new URL('http://localhost')); server.listen({ onUnhandledRequest: 'error' }); });
afterAll(() => { server.close(); vi.unstubAllGlobals(); });
const get = (path: string) => fetch(`http://localhost/api/v2${path}`);

test('fake catalog counts match nodes, properties and relationships', async () => {
  const response = await get('/models/?include_counts=true');
  expect(response.headers.get('X-Mock-Data')).toBe('synthetic');
  const models = await response.json();
  expect(models).toHaveLength(27);
  expect(new Set(models.map((m: { name: string }) => m.name)).size).toBe(14);
  for (const model of models) {
    const base = `/model/${model.name}/version/${model.version}`;
    const nodes = await (await get(`${base}/nodes`)).json();
    expect(nodes).toHaveLength(model.counts.nodes);
    const edges = await (await get(`${base}/relationships`)).json();
    expect(edges).toHaveLength(model.counts.relationships);
    let propertyCount = 0;
    for (const node of nodes) {
      const properties = await (await get(`${base}/node/${node.handle}/properties`)).json();
      propertyCount += properties.length;
      for (const property of properties.filter((p: { value_domain: string }) => p.value_domain === 'value_set')) {
        const propertyBase = `${base}/node/${node.handle}/property/${property.handle}`;
        const values = await (await get(`${propertyBase}/terms`)).json();
        const [cde] = await (await get(`${propertyBase}/cdes`)).json();
        const [detail] = await (await get(`/terms/cde-pvs/${cde.CDECode}/${cde.CDEVersion}/pvs`)).json();
        expect(detail.permissibleValues.map((v: { value: string }) => v.value)).toEqual(values.map((v: { value: string }) => v.value));
      }
    }
    expect(propertyCount).toBe(model.counts.properties);
    for (const edge of edges) {
      expect(nodes.some((n: { handle: string }) => n.handle === edge.source)).toBe(true);
      expect(nodes.some((n: { handle: string }) => n.handle === edge.target)).toBe(true);
    }
  }
});
test('property terms and the linked fake CDE are consistent', async () => {
  const base = '/model/DEMO_ALPHA/version/2.0.0/node/study/property/study_category';
  const terms = await (await get(`${base}/terms`)).json();
  const [cde] = await (await get(`${base}/cdes`)).json();
  const [detail] = await (await get(`/terms/cde-pvs/${cde.CDECode}/${cde.CDEVersion}/pvs`)).json();
  expect(detail.CDECode).toBe('FAKE-CDE-001');
  expect(detail.permissibleValues.map((v: { value: string }) => v.value)).toEqual(terms.map((t: { value: string }) => t.value));
});
test('missing identities and unsupported writes never fall through to a backend', async () => {
  expect((await get('/model/MISSING/version/1/nodes')).status).toBe(404);
  expect((await get('/unknown')).status).toBe(501);
  expect((await fetch('http://localhost/api/v2/models/', { method: 'POST' })).status).toBe(501);
});
