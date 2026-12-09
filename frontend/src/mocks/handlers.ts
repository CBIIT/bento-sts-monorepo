import { http, HttpResponse } from 'msw';
import { modelCounts, models } from './fixtures';

const reply = (body: unknown, status = 200) => new HttpResponse(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'X-Mock-Data': 'synthetic' },
});

export const handlers = [
  http.get('/api/v2/models/', ({ request }) => {
    const query = new URL(request.url).searchParams;
    const skip = Number(query.get('skip') || 0);
    const limit = Number(query.get('limit') || 0);
    if (![skip, limit].every(value => Number.isSafeInteger(value) && value >= 0)) return reply({ detail: 'Invalid pagination.' }, 422);
    const rows = models.map(model => query.get('include_counts') === 'true' ? { ...model, counts: modelCounts(model) } : model);
    return reply(rows.slice(skip, limit ? skip + limit : undefined));
  }),
  // Unknown API operations must not reach an actual backend in mock mode.
  http.all('/api/*', () => reply({ detail: 'This API is not implemented in the fake dataset.' }, 501)),
];
