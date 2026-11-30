import { setupWorker } from 'msw/browser';
import { createSnapshotHandlers } from './snapshotHandlers';
import type { RecordedResponse } from './snapshotHandlers';

export async function startBrowserMocks() {
  const response = await fetch('/mock-data/snapshot.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Mock snapshot could not be loaded (${response.status}).`);
  const snapshot: { responses: Record<string, RecordedResponse> } = await response.json();
  if (!snapshot.responses || !snapshot.responses['/api/v2/models/?include_counts=true']) throw new Error('Invalid mock snapshot.');
  const worker = setupWorker(...createSnapshotHandlers(snapshot.responses));
  await worker.start({ serviceWorker: { url: '/mockServiceWorker.js' }, onUnhandledRequest: 'bypass', quiet: true });
}
