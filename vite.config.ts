import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { contentPlugin, progressPlugin } from './content-plugin.ts';

const abs = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: abs('.'),
  cacheDir: abs('./.cache/vite'),
  plugins: [react(), contentPlugin(abs('./content')), progressPlugin(abs('./data/fortschritt.json'))],
  resolve: { alias: { '@': abs('./src') } },
  // Eigene Ports, damit die anderen Explorer (4173, 4273, 4373) gleichzeitig laufen können.
  server: { host: '127.0.0.1', port: 5473, watch: { ignored: ['**/.cache/**', '**/data/**', '**/dist/**'] } },
  build: { outDir: abs('./dist'), emptyOutDir: true },
  test: { root: abs('.'), environment: 'node', testTimeout: 30_000, include: ['tests/unit/**/*.test.ts'] },
});
