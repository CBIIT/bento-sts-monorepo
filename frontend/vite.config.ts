import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'BE_API_BASE_URL');
  const backend = (env.BE_API_BASE_URL || '').trim();
  const useMock = backend.length === 0;
  return {
    plugins: [react()],
    define: { __USE_INTERNAL_MOCK__: JSON.stringify(useMock) },
    build: { outDir: 'build' },
    server: {
      watch: { ignored: ['**/qa-results/**', '**/test-results/**', '**/build/**'] },
      proxy: backend ? { '/api': { target: backend, changeOrigin: true, rewrite: (path) => path.replace(/^\/api/, '') } } : undefined,
    },
    test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', include: ['src/**/*.test.{ts,tsx}'], css: true },
  };
});
