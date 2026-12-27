// Wandelt die Kurzschreibweise „folgen: A | B | C“ in den Inhaltsdateien in normale YAML-Listen um.
// Aufruf nach dem Schreiben neuer Inhalte: node scripts/ordne-listen.mjs
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const FELDER = 'ursachen|folgen|entscheidungen';
const wert = (s) => (/^[\s'"\[\]{}&*!|>%@`#-]|: |:$| #|^\d+$|^(true|false|null)$/i.test(s) ? JSON.stringify(s) : s);
const lauf = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) return lauf(p);
  if (!f.endsWith('.yaml')) return;
  const alt = readFileSync(p, 'utf8');
  const neu = alt.replace(new RegExp(`^( *)(${FELDER}): (\\S.*)$`, 'gm'), (_, ein, feld, rest) => {
    let v = rest.startsWith('[') || /^['"]/.test(rest) ? parse(rest) : rest;
    if (typeof v === 'string') v = v.split(/ \| /);
    // Ein Komma innerhalb eines Satzes hat in [a, b] fälschlich getrennt: klein beginnende Teile gehören zum vorigen.
    v = v.map(String).reduce((a, x) => (a.length && /^[a-zäöü]/.test(x) ? [...a.slice(0, -1), `${a.at(-1)}, ${x}`] : [...a, x]), []);
    return `${ein}${feld}:\n${v.map((x) => `${ein}  - ${wert(x.trim())}`).join('\n')}`;
  });
  if (neu !== alt) writeFileSync(p, neu);
});
lauf(fileURLToPath(new URL('../content', import.meta.url)));
