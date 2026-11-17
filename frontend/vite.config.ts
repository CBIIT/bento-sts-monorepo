import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'BE_API_BASE_URL');
  return {
    plugins: [react()],
    build: { outDir: 'build' },
    server: {
      watch: { ignored: ['**/qa-results/**', '**/test-results/**', '**/build/**'] },
      proxy: {
        '/api': {
          target: env.BE_API_BASE_URL || 'http://127.0.0.1:28000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', include: ['src/**/*.test.{ts,tsx}'], css: true },
  };
});
