// Baut aus „historical-basemaps“ (A. Ourednik, GPL-3.0) kompakte Karten für public/karten/.
// Rohdaten liegen in .cache/karten/roh. Fehlen sie, werden sie vom festgelegten Stand geholt.
// Schritte: deutsche Namen, Art des Gebiets, Umlaufsinn für d3-geo, vereinfachen, als TopoJSON schreiben.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { geoArea } from 'd3-geo';
import { topology } from 'topojson-server';
import { presimplify, quantile, simplify } from 'topojson-simplify';
import { quantize } from 'topojson-client';
import { parse } from 'yaml';

const STAND = '2bc211ee968eef5706857a171e68c199ae47c80f';
const abs = (p) => fileURLToPath(new URL(p, import.meta.url));
const roh = abs('../.cache/karten/roh/'), ziel = abs('../public/karten/');
// 1492 fehlt absichtlich: Dieser Stand mischt eine andere Quelle mit fast 2000 Einzelgebieten. 1872, 1873 und 1879 gleichen ihren Nachbarn.
const JAHRE = [-1000, -700, -500, -400, -323, -300, -200, -100, -1, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1279, 1300, 1400, 1500, 1530, 1600, 1650, 1700, 1715, 1783, 1800, 1815, 1871, 1880, 1900, 1914, 1920, 1930, 1938, 1945, 1960, 1994, 2000, 2010, 2012];
const namen = parse(readFileSync(abs('../content/karten/namen.yaml'), 'utf8'));
const bereiche = new Map();
for (const [k, v] of Object.entries(namen)) {
  const m = /^(.*)@(-?\d*)\.\.(-?\d*)$/.exec(k);
  if (m) bereiche.set(m[1], [...(bereiche.get(m[1]) ?? []), { von: m[2] === '' ? -Infinity : +m[2], bis: m[3] === '' ? Infinity : +m[3], name: v }]);
}
const benutzt = new Set();
const deutsch = (n, jahr) => {
  if (n in namen || bereiche.has(n)) benutzt.add(n);
  return bereiche.get(n)?.find((b) => jahr >= b.von && jahr <= b.bis)?.name ?? namen[n] ?? n;
};
/** Kein Staat, sondern ein Kulturraum oder eine Lebensweise ohne feste Grenze. */
const kulturraum = /hunter|gatherer|farmers|cultures?$|culture |peoples?$|pastoral|nomad|tribes|complex$|foraging|^Desert|Aboriginal|aboriginal|Austronesians|Dravidians|Bantu|Khoisan|Papuan|Berbers|Bedouins|Paleo|Proto-|societies|^Sinic$|Siberians|Tungus$|Saami|S[aá]mis?$|Peninsula$|^Dorset|^Thule/;

/** d3-geo erwartet Außenringe im Uhrzeigersinn (auf der Kugel). Falsch gedrehte Ringe würden die ganze Erde füllen. */
function ringe(polygon) {
  return polygon.map((ring, i) => {
    const gross = geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI;
    return (i === 0) === gross ? [...ring].reverse() : ring;
  });
}
const flaeche = (g) => geoArea(g) * 6371 ** 2;

mkdirSync(roh, { recursive: true }); mkdirSync(ziel, { recursive: true });
const verzeichnis = [], offen = new Map();
for (const jahr of JAHRE) {
  const datei = `world_${jahr < 0 ? 'bc' + -jahr : jahr}.geojson`;
  if (!existsSync(roh + datei)) {
    const r = await fetch(`https://raw.githubusercontent.com/aourednik/historical-basemaps/${STAND}/geojson/${datei}`);
    if (!r.ok) throw new Error(`${datei}: ${r.status}`);
    writeFileSync(roh + datei, Buffer.from(await r.arrayBuffer()));
  }
  const quelle = JSON.parse(readFileSync(roh + datei, 'utf8'));
  const gruppen = new Map();
  for (const f of quelle.features) {
    if (!f.geometry || !/Polygon$/.test(f.geometry.type) || !f.properties.NAME?.trim()) continue;
    const n = f.properties.NAME.trim(), o = (f.properties.SUBJECTO ?? '').trim(), p = f.properties.BORDERPRECISION || 1;
    const key = [n, o, p].join('|');
    const e = gruppen.get(key) ?? { n, o, p, c: [] };
    e.c.push(...(f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).filter((x) => x[0]?.length > 3).map(ringe));
    gruppen.set(key, e);
  }
  const features = [...gruppen.values()].map(({ n, o, p, c }) => {
    const geometry = { type: 'MultiPolygon', coordinates: c };
    const name = deutsch(n, jahr), herr = o && o !== n ? deutsch(o, jahr) : '';
    const properties = { n: name, p, f: Math.round(flaeche(geometry)) };
    if (name !== n) properties.q = n;
    if (herr && herr !== name) properties.o = herr;
    if (kulturraum.test(n)) properties.k = 1;
    if (name === n && !(n in namen) && properties.f > 4e5) offen.set(n, (offen.get(n) ?? 0) + 1);
    return { type: 'Feature', properties, geometry };
  }).filter((f) => f.properties.f > 200);
  let t = presimplify(topology({ g: { type: 'FeatureCollection', features } }));
  t = simplify(t, quantile(t, 0.78));
  t = quantize(t, 2e4);
  const text = JSON.stringify(t);
  writeFileSync(`${ziel}${jahr}.json`, text);
  verzeichnis.push({ jahr, gebiete: features.length, kb: Math.round(text.length / 1024) });
}
writeFileSync(abs('../content/karten/verzeichnis.json'), JSON.stringify(verzeichnis.map(({ jahr }) => jahr)) + '\n');
writeFileSync(ziel + 'land.json', readFileSync(abs('../node_modules/world-atlas/land-110m.json')));
writeFileSync(ziel + 'LIZENZ.txt', `Grenzen: https://github.com/aourednik/historical-basemaps, Stand ${STAND}\nLizenz: GNU General Public License Version 3 (GPL-3.0), Text in LIZENZ-GPL-3.0.txt.\nGeändert für den History Explorer am 27.12.2026: deutsche Namen ergänzt, Umlaufsinn angepasst, Linien vereinfacht, als TopoJSON gespeichert.\nDer Umbau steht in scripts/baue-karten.mjs.\n\nland.json: Natural Earth (gemeinfrei) über world-atlas.\n`);
if (existsSync(roh + 'LICENSE')) writeFileSync(ziel + 'LIZENZ-GPL-3.0.txt', readFileSync(roh + 'LICENSE'));
console.log(verzeichnis.map((v) => `${v.jahr}: ${v.gebiete} Gebiete, ${v.kb} KB`).join('\n'));
console.log(`Summe ${verzeichnis.reduce((s, v) => s + v.kb, 0)} KB`);
console.log('Große Gebiete ohne deutschen Eintrag:', [...offen.keys()].join('; '));
console.log('Namen ohne Treffer:', Object.keys(namen).map((k) => k.replace(/@.*/, '')).filter((k) => !benutzt.has(k)).join('; '));
