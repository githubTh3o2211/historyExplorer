// Liest alle Inhalte ein, prüft Format und Verweise und nennt die Anzahl der Einträge.
import { fileURLToPath } from 'node:url';
import { loadAll } from '../src/content/load.ts';
try {
  const a = loadAll(fileURLToPath(new URL('../content', import.meta.url)));
  console.log(Object.entries(a).map(([k, v]) => `${k} ${v.length}`).join(', '));
} catch (e) { console.error(e.message); process.exitCode = 1; }
