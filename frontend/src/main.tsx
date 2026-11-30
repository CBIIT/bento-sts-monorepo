import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@uswds/uswds/css/uswds.min.css';
import './styles.css';
import App from './App';
const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false } } });
async function bootstrap() {
  if (__USE_INTERNAL_MOCK__) {
    const { startBrowserMocks } = await import('./mocks/browser');
    await startBrowserMocks();
  } else if ('serviceWorker' in navigator) {
    // Remove only our old mock worker when switching back to a real API.
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter(registration => {
      const worker = registration.active || registration.waiting || registration.installing;
      return worker && new URL(worker.scriptURL).pathname.endsWith('/mockServiceWorker.js');
    }).map(registration => registration.unregister()));
  }
  ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><QueryClientProvider client={client}><App /></QueryClientProvider></React.StrictMode>);
}

void bootstrap().catch((error: unknown) => {
  console.error('Application startup failed:', error);
  document.getElementById('root')!.textContent = 'Application could not start. Check the browser console and reload.';
});
