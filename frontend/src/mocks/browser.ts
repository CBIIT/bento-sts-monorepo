import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export async function startBrowserMocks() {
  const worker = setupWorker(...handlers);
  await worker.start({ serviceWorker: { url: '/mockServiceWorker.js' }, onUnhandledRequest: 'bypass', quiet: true });
}
