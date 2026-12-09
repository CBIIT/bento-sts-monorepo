import { test, expect } from '@playwright/test';
import { createServer as createHttpServer } from 'node:http';
import { createServer } from 'vite';
import type { ViteDevServer } from 'vite';
import { fileURLToPath } from 'node:url';

test('empty URL uses internal MSW; a real URL retires the worker and proxies to BE', async ({ page }) => {
  test.setTimeout(120_000);
  const original = process.env.BE_API_BASE_URL;
  const received: string[] = [];
  const backend = createHttpServer((request, response) => {
    received.push(request.url!);
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end('[]');
  });
  await new Promise<void>(resolve => backend.listen(0, '127.0.0.1', resolve));
  const backendPort = (backend.address() as { port: number }).port;
  let server: ViteDevServer | undefined;
  const root = fileURLToPath(new URL('../', import.meta.url));
  try {
    process.env.BE_API_BASE_URL = '';
    server = await createServer({ root, configFile: `${root}/vite.config.ts`, server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
    await server.listen();
    const port = (server.httpServer!.address() as { port: number }).port;
    const origin = `http://127.0.0.1:${port}`;
    const mocked = page.waitForResponse(response => response.url().includes('/api/v2/models/'));
    await page.goto(origin);
    expect((await mocked).fromServiceWorker()).toBe(true);
    expect(received).toEqual([]);
    await expect(page.getByRole('heading', { name: 'Browse Models' })).toBeVisible();
    const status = await page.evaluate(async () => (await fetch('/api/v2/uncaptured')).status);
    expect(status).toBe(501);
    await page.goto('about:blank');
    await server.close();
    process.env.BE_API_BASE_URL = `http://127.0.0.1:${backendPort}`;
    server = await createServer({ root, configFile: `${root}/vite.config.ts`, server: { host: '127.0.0.1', port, strictPort: true }, logLevel: 'error' });
    await server.listen();
    const live = page.waitForResponse(response => response.url().includes('/api/v2/models/'));
    await page.goto(origin);
    expect((await live).fromServiceWorker()).toBe(false);
    await expect(page.getByRole('heading', { name: 'No models to display' })).toBeVisible();
    expect(received).toContain('/v2/models/?include_counts=true');
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  } finally {
    if (!page.isClosed()) await page.goto('about:blank');
    await server?.close();
    await new Promise<void>(resolve => backend.close(() => resolve()));
    if (original === undefined) delete process.env.BE_API_BASE_URL;
    else process.env.BE_API_BASE_URL = original;
  }
});
