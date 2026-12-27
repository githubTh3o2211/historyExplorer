import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import { handleProgress } from './backend/progress-api.mjs';
import { loadAll, type Alles } from './src/content/load.ts';

const waehle = <T extends object, K extends keyof T>(liste: T[], ...felder: K[]) => liste.map((e) => Object.fromEntries(felder.filter((f) => e[f] !== undefined).map((f) => [f, e[f]])) as Pick<T, K>);

/** Was beim Start geladen wird: genug für Karte, Zeitleiste, Listen und Suche, aber keine langen Texte. */
function start(a: Alles, dir: string) {
  return {
    regionen: a.regionen, epochen: a.epochen, orte: a.orte, lernpfade: a.lernpfade,
    ereignisse: waehle(a.ereignisse, 'id', 'titel', 'zeit', 'typ', 'themen', 'regionen', 'orte', 'gewicht', 'kurz', 'personen', 'reiche'),
    personen: waehle(a.personen, 'id', 'name', 'auch', 'leben', 'rolle', 'regionen', 'themen', 'kurz', 'ereignisse', 'reiche'),
    reiche: waehle(a.reiche, 'id', 'name', 'auch', 'zeit', 'regionen', 'hauptstadt', 'karte', 'karteJahr', 'kurz', 'herrscher'),
    konflikte: waehle(a.konflikte, 'id', 'titel', 'zeit', 'art', 'regionen', 'kurz', 'personen', 'reiche').map((k, i) => ({ ...k, ereignisse: a.konflikte[i].phasen.flatMap((p) => p.ereignis ?? []) })),
    alltag: waehle(a.alltag, 'id', 'titel', 'kurz'),
    technik: waehle(a.technik, 'id', 'titel', 'zeit', 'feld', 'regionen', 'kurz', 'personen'),
    dokumente: waehle(a.dokumente, 'id', 'titel', 'art', 'zeit', 'regionen', 'urheber', 'gattung', 'ereignisse', 'personen'),
    vergleiche: waehle(a.vergleiche, 'id', 'titel', 'kurz'),
    zusammenhaenge: a.zusammenhaenge.map(({ id, titel, kurz, knoten }) => ({ id, titel, kurz, links: knoten.flatMap((k) => k.link ?? []) })),
    wege: waehle(a.wege, 'id', 'titel', 'art', 'zeit', 'regionen', 'kurz', 'linien'),
    kartenJahre: JSON.parse(readFileSync(join(dir, 'karten/verzeichnis.json'), 'utf8')) as number[],
  };
}
export type StartInhalt = ReturnType<typeof start>;

/** Lange Texte, je Art ein Modul, das erst beim Öffnen einer Seite geladen wird. */
const voll = ['ereignisse', 'personen', 'reiche', 'konflikte', 'alltag', 'technik', 'dokumente', 'wege', 'vergleiche', 'zusammenhaenge', 'fragen', 'glossar'] as const;

/**
 * Macht aus content/ geprüfte JavaScript-Module. Ein ungültiger Eintrag bricht den Build mit einer lesbaren Meldung ab.
 *  - virtual:inhalte        Kurzfassungen (sofort geladen)
 *  - virtual:voll/<art>     vollständige Einträge einer Art
 *  - virtual:quellen        Quellenverzeichnis und Ergebnis des Abgleichs der Jahreszahlen
 */
export function contentPlugin(dir: string): Plugin {
  const root = normalizePath(dir);
  let alles: Alles | undefined;
  return {
    name: 'geschichte-inhalte',
    enforce: 'pre',
    buildStart() { alles = undefined; },
    resolveId: (id) => (id === 'virtual:inhalte' || id === 'virtual:quellen' || voll.some((v) => id === `virtual:voll/${v}`) ? '\0' + id : undefined),
    load(id) {
      if (!id.startsWith('\0virtual:')) return;
      const js = (o: object) => Object.entries(o).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n');
      const a = (alles ??= loadAll(dir)), name = id.slice('\0virtual:'.length);
      if (name === 'inhalte') return js(start(a, dir));
      if (name === 'quellen') {
        const datei = join(dir, 'belege.json');
        return js({ quellen: a.quellen, belege: existsSync(datei) ? JSON.parse(readFileSync(datei, 'utf8')) : { geprueft: '', stand: {} } });
      }
      return js({ eintraege: a[name.slice(5) as (typeof voll)[number]] });
    },
    configureServer(server) {
      server.watcher.add(dir);
      server.watcher.on('all', (_e, file) => {
        if (!normalizePath(file).startsWith(root)) return;
        alles = undefined;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

/** Im Entwicklungsmodus übernimmt Vite die Speicher-Schnittstelle des Produktionsservers. */
export function progressPlugin(file: string): Plugin {
  return {
    name: 'geschichte-fortschritt',
    configureServer(server) {
      server.middlewares.use('/api/fortschritt', (req, res) => void handleProgress(req, res, file));
    },
  };
}
