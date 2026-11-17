import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const snapshot = JSON.parse(await readFile(new URL('../src/mocks/snapshot.json', import.meta.url), 'utf8'));
const port = Number(process.env.MOCK_API_PORT || 28001);
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const key = `/api${url.pathname}${url.search}`;
  const recorded = request.method === 'GET' ? snapshot.responses[key] : undefined;
  const missingNodes = request.method === 'GET' && /^\/v2\/model\/[^/]+\/version\/[^/]+\/nodes$/.test(url.pathname) && !url.search;
  response.writeHead(recorded?.status ?? (missingNodes ? 404 : 501), {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Mock-API': 'snapshot',
  });
  response.end(JSON.stringify(recorded?.body ?? { detail: missingNodes ? 'Not found.' : 'This request is not included in the API snapshot.' }));
});
server.listen(port, '127.0.0.1', () => console.log(`Mock API: http://127.0.0.1:${port} (snapshot ${snapshot.capturedAt})`));
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
