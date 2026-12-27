// Hält Größe und Änderungszeit aller Dateien der Referenzprojekte fest und vergleicht sie später. Liest nur.
// node scripts/check-referenzen.mjs merken | vergleichen
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

const eltern = fileURLToPath(new URL('../..', import.meta.url)), ablage = fileURLToPath(new URL('../.cache/referenzen/', import.meta.url));
const projekte = ['physics', 'chemymaster', 'mathematikExplorer'];
async function liste(wurzel) {
  const aus = {};
  const lauf = async (d) => {
    const e = await readdir(d, { withFileTypes: true });
    await Promise.all(e.map(async (x) => {
      const p = join(d, x.name);
      if (x.isDirectory()) return lauf(p);
      const s = await stat(p).catch(() => null);
      if (s) aus[relative(wurzel, p)] = `${s.size}:${Math.round(s.mtimeMs)}`;
    }));
  };
  await lauf(wurzel);
  return aus;
}
mkdirSync(ablage, { recursive: true });
let anders = 0;
await Promise.all(projekte.map(async (p) => {
  const jetzt = await liste(join(eltern, p)), datei = join(ablage, `${p}.json`);
  if (process.argv[2] === 'merken') { writeFileSync(datei, JSON.stringify(jetzt)); return console.log(`${p}: ${Object.keys(jetzt).length} Dateien festgehalten`); }
  const vorher = JSON.parse(readFileSync(datei, 'utf8'));
  const diff = [...new Set([...Object.keys(vorher), ...Object.keys(jetzt)])].filter((k) => vorher[k] !== jetzt[k]);
  anders += diff.length;
  console.log(`${p}: ${Object.keys(jetzt).length} Dateien, ${diff.length} Abweichungen`);
  diff.slice(0, 15).forEach((k) => console.log(`   ${!vorher[k] ? 'neu' : !jetzt[k] ? 'weg' : 'geändert'}  ${k}`));
}));
process.exitCode = anders ? 1 : 0;
