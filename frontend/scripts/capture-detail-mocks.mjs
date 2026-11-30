import { readFile, writeFile, rename } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

const directory = new URL('../', import.meta.url);
const env = loadEnv('development', fileURLToPath(directory), 'BE_API_BASE_URL');
if (!env.BE_API_BASE_URL?.trim()) throw new Error('Set BE_API_BASE_URL to a real backend URL before capturing snapshots.');
const origin = new URL(env.BE_API_BASE_URL.trim());
if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password) throw new Error('Use an HTTP(S) API origin without credentials.');
const file = new URL('src/mocks/snapshot.json', directory);
const snapshot = JSON.parse(await readFile(file, 'utf8'));
const inventory = snapshot.responses['/api/v2/models/?include_counts=true'].body;
const args = process.argv.slice(2);
const selected = args.includes('--all') ? inventory : args.length ? inventory.filter(row => args.includes(`${row.name}@${row.version}`)) : inventory.filter(row => row.is_latest_version || !inventory.some(other => other.name === row.name && other.is_latest_version));
if (!selected.length) throw new Error('No matching model versions. Use MODEL@VERSION or --all.');
let captured = 0;
const errors = [];
const capturedPaths = new Set();
const cdeRequests = new Map();
async function capture(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(30_000) });
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { detail: text }; }
  if (!response.ok && response.status !== 404) errors.push({ path, status: response.status });
  snapshot.responses[`/api${path}`] = { status: response.status, body };
  capturedPaths.add(path);
  captured++;
  return Array.isArray(body) ? body : [];
}
const jobs = selected.flatMap(model => {
  const path = `/v2/model/${encodeURIComponent(model.name)}/version/${encodeURIComponent(model.version)}`;
  const nodes = snapshot.responses[`/api${path}/nodes`]?.body;
  if (!Array.isArray(nodes)) return [];
  return [async () => { await capture(`${path}/relationships`); }, ...nodes.map(node => async () => {
    const nodePath = `${path}/node/${encodeURIComponent(node.handle)}`;
    const properties = await capture(`${nodePath}/properties`);
    for (const property of properties) {
      const propertyPath = `${nodePath}/property/${encodeURIComponent(property.handle)}`;
      await capture(`${propertyPath}/terms`);
      const cdes = await capture(`${propertyPath}/cdes`);
      for (const cde of cdes) {
        if (!cde.CDECode || !cde.CDEVersion) continue;
        const cdePath = `/v2/terms/cde-pvs/${encodeURIComponent(cde.CDECode)}/${encodeURIComponent(cde.CDEVersion)}/pvs`;
        if (!cdeRequests.has(cdePath)) cdeRequests.set(cdePath, capture(cdePath));
        await cdeRequests.get(cdePath);
      }
    }
  })];
});
// Bound concurrency instead of flooding the API with a whole model at once.
let cursor = 0;
await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, async () => {
  while (cursor < jobs.length) { const job = jobs[cursor++]; await job(); }
}));
snapshot.detailCaptureErrors = [...(snapshot.detailCaptureErrors || []).filter(item => !capturedPaths.has(item.path)), ...errors];
snapshot.detailsCapturedAt = new Date().toISOString();
snapshot.detailModelVersions = [...new Set([...(snapshot.detailModelVersions || []), ...selected.map(row => `${row.name}@${row.version}`)])];
await writeFile(`${file.pathname}.tmp`, JSON.stringify(snapshot, null, 2) + '\n');
await rename(`${file.pathname}.tmp`, file);
console.log(`Captured ${captured} detail responses for ${selected.length} model versions; ${errors.length} upstream error responses preserved.`);
