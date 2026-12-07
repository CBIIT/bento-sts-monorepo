import { http, HttpResponse } from 'msw';
import { fakeValueSets, modelData, models, valueSetFor } from './fixtures';

const reply = (body: unknown, status = 200) => new HttpResponse(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'X-Mock-Data': 'synthetic' },
});
const missing = () => reply({ detail: 'Not found.' }, 404);

export const handlers = [
  http.get('/api/v2/models/', ({ request }) => {
    const query = new URL(request.url).searchParams;
    const skip = Number(query.get('skip') || 0);
    const limit = Number(query.get('limit') || 0);
    if (![skip, limit].every(value => Number.isSafeInteger(value) && value >= 0)) return reply({ detail: 'Invalid pagination.' }, 422);
    const rows = models.map(model => query.get('include_counts') === 'true' ? { ...model, counts: modelData(model).counts } : model);
    return reply(rows.slice(skip, limit ? skip + limit : undefined));
  }),
  http.get('/api/v2/models/count', () => reply(models.length)),
  http.get('/api/v2/model/:model/versions', ({ params }) => {
    const versions = models.filter(model => model.name === params.model).map(model => model.version);
    return versions.length ? reply(versions) : missing();
  }),
  http.get('/api/v2/model/:model/latest-version', ({ params }) => {
    const model = models.find(model => model.name === params.model && model.is_latest_version);
    return model ? reply(model) : missing();
  }),
  http.get('/api/v2/model/:model/version/:version/*', ({ params, request }) => {
    const model = models.find(model => model.name === params.model && model.version === params.version);
    if (!model) return missing();
    const data = modelData(model);
    const parts = new URL(request.url).pathname.split('/').slice(7).map(decodeURIComponent);
    if (parts[0] === 'relationships' && parts.length === 1) return reply(data.relationships);
    if (parts[0] === 'nodes') {
      if (parts.length === 1) return reply(data.nodes);
      if (parts.length === 2 && parts[1] === 'count') return reply(data.nodes.length);
    }
    if (parts[0] === 'node') {
      const node = data.nodes.find(node => node.handle === parts[1]);
      if (!node) return missing();
      if (parts.length === 2) return reply(node);
      const properties = (data.properties as Record<string, unknown[]>)[node.handle] || [];
      if (parts[2] === 'properties' && parts.length === 3) return reply(properties);
      if (parts[2] === 'properties' && parts[3] === 'count' && parts.length === 4) return reply(properties.length);
      if (parts[2] === 'property') {
        const property = properties.find(item => (item as { handle: string }).handle === parts[3]);
        if (!property) return missing();
        if (parts.length === 4) return reply(property);
        const valueSet = valueSetFor(parts[3]);
        if (parts[4] === 'cdes' && parts.length === 5) return reply(valueSet ? [{ type: 'CDE', ...valueSet.cde }] : []);
        if (parts[4] === 'terms' && parts.length === 5) return valueSet ? reply(valueSet.terms) : reply({ detail: 'Property exists, but does not use an acceptable value set.' }, 404);
      }
    }
    return reply({ detail: 'This API is not implemented in the fake dataset.' }, 501);
  }),
  http.get('/api/v2/terms/cde-pvs/:id/:version/pvs', ({ params }) => {
    const valueSet = fakeValueSets.find(item => item.cde.CDECode === params.id && item.cde.CDEVersion === params.version);
    return reply(valueSet ? [{ ...valueSet.cde, permissibleValues: valueSet.terms.map(term => ({ value: term.value, ncit_concept_code: null, synonyms: [] })) }] : []);
  }),
  // Unknown API operations must not reach an actual backend in mock mode.
  http.all('/api/*', () => reply({ detail: 'This API is not implemented in the fake dataset.' }, 501)),
];
