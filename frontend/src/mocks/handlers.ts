import { http, HttpResponse } from 'msw';
import type { JsonBodyType } from 'msw';
import snapshot from './snapshot.json';

type RecordedResponse = { status: number; body: JsonBodyType };
const responses: Record<string, RecordedResponse> = snapshot.responses;

// Match only this application's API; assets and other origins are untouched.
export const handlers = [
  http.get('/api/v2/models/', ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get('include_counts') !== 'true' ||
        [...url.searchParams.keys()].some(key => key !== 'include_counts')) {
      return HttpResponse.json({ detail: 'No snapshot for these model-list parameters.' }, { status: 501 });
    }
    const recorded = responses['/api/v2/models/?include_counts=true'];
    return HttpResponse.json(recorded.body, { status: recorded.status });
  }),
  http.get('/api/v2/model/:model/version/:version/nodes', ({ params, request }) => {
    if (new URL(request.url).search) {
      return HttpResponse.json({ detail: 'No snapshot for these node-list parameters.' }, { status: 501 });
    }
    const path = `/api/v2/model/${encodeURIComponent(String(params.model))}/version/${encodeURIComponent(String(params.version))}/nodes`;
    const recorded = responses[path];
    return recorded
      ? HttpResponse.json(recorded.body, { status: recorded.status })
      : HttpResponse.json({ detail: 'Not found.' }, { status: 404 });
  }),
  http.get('/api/*', ({ request }) => {
    const url = new URL(request.url);
    const recorded = responses[`${url.pathname}${url.search}`];
    return recorded ? HttpResponse.json(recorded.body, { status: recorded.status }) : HttpResponse.json({ detail: 'This request has not been captured.' }, { status: 501 });
  }),
  // Never fall through to the real backend for an unimplemented API in mock mode.
  http.all('/api/*', () => HttpResponse.json({ detail: 'This API is not included in the MSW snapshot.' }, { status: 501 })),
];
