import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'BE_API_BASE_URL');
  const backend = (env.BE_API_BASE_URL || '').trim();
  const useMock = backend.length === 0;
  const snapshotFile = new URL('./src/mocks/snapshot.json', import.meta.url);
  return {
    plugins: [react(), {
      name: 'internal-mock-snapshot',
      configureServer(server) {
        if (!useMock) return;
        server.middlewares.use('/mock-data/snapshot.json', async (_request, response, next) => {
          try {
            response.setHeader('Content-Type', 'application/json');
            response.setHeader('Cache-Control', 'no-store');
            response.end(await readFile(snapshotFile));
          } catch (error) { next(error); }
        });
      },
      async generateBundle() {
        if (useMock) this.emitFile({ type: 'asset', fileName: 'mock-data/snapshot.json', source: await readFile(snapshotFile, 'utf8') });
      },
    }],
    define: { __USE_INTERNAL_MOCK__: JSON.stringify(useMock) },
    build: { outDir: 'build' },
    server: {
      watch: { ignored: ['**/qa-results/**', '**/test-results/**', '**/build/**'] },
      proxy: backend ? { '/api': { target: backend, changeOrigin: true, rewrite: (path) => path.replace(/^\/api/, '') } } : undefined,
    },
    test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', include: ['src/**/*.test.{ts,tsx}'], css: true },
  };
});
