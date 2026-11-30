import { mkdir, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

// Read-only HTTP snapshot: never connects directly to Neo4j or stores credentials.
const env = loadEnv('development', fileURLToPath(new URL('../', import.meta.url)), 'BE_API_BASE_URL');
if (!env.BE_API_BASE_URL?.trim()) throw new Error('Set BE_API_BASE_URL to a real backend URL before capturing snapshots.');
const origin = new URL(env.BE_API_BASE_URL.trim());
if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password) {
  throw new Error('Use an HTTP(S) API URL without embedded credentials.');
}
const responses = {};
async function capture(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(60_000) });
  const body = await response.json();
  if (!response.ok && !(response.status === 404 && body.detail === 'Not found.')) {
    throw new Error(`Capture failed: ${path} (HTTP ${response.status})`);
  }
  responses[`/api${path}`] = { status: response.status, body };
  return body;
}
const inventory = await capture('/v2/models/?include_counts=true');
if (!Array.isArray(inventory) || inventory.length === 0) throw new Error('Expected a nonempty model inventory.');
for (const model of inventory) {
  if (!model.name || !model.version || !model.nanoid || !model.counts) throw new Error('Invalid inventory record.');
  const path = `/v2/model/${encodeURIComponent(model.name)}/version/${encodeURIComponent(model.version)}/nodes`;
  await capture(path);
}
const destination = new URL('../src/mocks/snapshot.json', import.meta.url);
await mkdir(new URL('../src/mocks/', import.meta.url), { recursive: true });
await writeFile(`${destination.pathname}.tmp`, JSON.stringify({ capturedAt: new Date().toISOString(), responses }, null, 2) + '\n');
await rename(`${destination.pathname}.tmp`, destination);
console.log(`Captured ${inventory.length} model versions and ${Object.keys(responses).length} API responses.`);
