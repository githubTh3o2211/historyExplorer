import { defineConfig } from '@playwright/test';
import { rmSync } from 'node:fs';

const port = Number(process.env.E2E_PORT ?? 4499);

const daten = `.cache/tmp/e2e-fortschritt-${port}.json`;
// Nur der Hauptprozess räumt auf, jeder Lauf beginnt ohne gespeicherten Fortschritt.
if (process.env.TEST_WORKER_INDEX === undefined) rmSync(daten, { force: true });

/** Nutzt das vorhandene Chrome, es wird kein Browser heruntergeladen. Profile liegen über TEMP in .cache/tmp. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: `.cache/playwright/${port}`,
  timeout: 60_000,
  workers: 4,
  fullyParallel: true,
  reporter: [['list']],
  expect: { timeout: 12_000 },
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    channel: 'chrome',
    viewport: { width: 1360, height: 860 },
    // Mit Grafikkarte legt deren Treiber einen Shader-Cache auf C: an. Deshalb rechnet der Prozessor.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-shader-disk-cache'] },
  },
  webServer: {
    command: 'node backend/server.mjs',
    url: `http://127.0.0.1:${port}/api/fortschritt`,
    env: { PORT: String(port), HISTORY_DATA_FILE: daten },
    reuseExistingServer: false,
  },
});
