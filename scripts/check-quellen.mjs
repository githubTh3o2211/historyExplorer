// Prüft die Adressen aller Quellen und gleicht Jahreszahlen ab.
//  1. Ist die Seite erreichbar, und wie heißt sie?
//  2. Kommen die Jahreszahlen eines Eintrags auf mindestens einer seiner Quellenseiten vor?
// Gespeichert werden nur Titel und Zahlen, keine Texte: .cache/belege/zahlen.json. Mit --neu wird alles neu geholt.
// Es werden keine persönlichen Daten gesendet. Gesperrte Seiten werden nicht umgangen, nur gemeldet.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadAll } from '../src/content/load.ts';

const abs = (p) => fileURLToPath(new URL(p, import.meta.url));
const AGENT = 'Mozilla/5.0 (compatible; history-explorer-linkcheck/1.0)';
mkdirSync(abs('../.cache/belege'), { recursive: true });
const ablage = abs('../.cache/belege/zahlen.json');
const cache = existsSync(ablage) && !process.argv.includes('--neu') ? JSON.parse(readFileSync(ablage, 'utf8')) : {};
const alles = loadAll(abs('../content'));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

async function hole(q, versuch = 0) {
  try {
    const r = await fetch(q.url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(12000) });
    if ((r.status === 429 || r.status >= 500) && versuch < 2) { await warte(1500 * 2 ** versuch); return hole(q, versuch + 1); }
    const html = await r.text();
    const titel = (/<title[^>]*>([^<]*)/i.exec(html)?.[1] ?? '').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    // Eine Browserprüfung statt der Seite zählt als „keine Antwort“ und wird nicht gespeichert, der nächste Lauf fragt wieder.
    if (/^(checking your browser|just a moment|browser check)/i.test(titel)) return { status: 0, titel, zahlen: [] };
    // Nur der Hauptinhalt zählt. Menüs und Zeitstrahlen nennen oft alle Jahre und würden alles „bestätigen“.
    const rumpf = html.replace(/<(script|style|nav|header|footer|aside|select|noscript)\b[\s\S]*?<\/\1>/gi, ' '), haupt = /<main\b[\s\S]*<\/main>/i.exec(rumpf)?.[0];
    const text = (haupt && haupt.length > 1500 ? haupt : rumpf).replace(/<[^>]+>/g, ' ')
      // Reine Jahreslisten und die Zeitleiste im Kopf der LeMO-Seiten sind Menüs, stehen aber im Hauptinhalt.
      .replace(/(?:\b\d{4}\b\s*){6,}/g, ' ').replace(/Vormärz \+ Revolution\s+1815[\s\S]{0,1500}?Globalisierung\s+2001/g, ' ');
    return { status: r.status, titel, zahlen: [...new Set(text.match(/\b\d{1,4}\b/g) ?? [])].map(Number) };
  } catch (e) {
    
    return { status: 0, titel: String(e.cause?.code ?? e.name), zahlen: [] };
  }
}
const offen = alles.quellen.filter((q) => !cache[q.id]?.status || cache[q.id].url !== q.url);
// Antwortet ein Rechner viermal hintereinander nicht, wird er in diesem Lauf nicht weiter gefragt. Solche Fehlschläge werden nicht gespeichert.
const stumm = new Map(), ohneAntwort = [];
// Je Rechnername höchstens vier gleichzeitige Anfragen. Nach 50 Sekunden ist Schluss, der nächste Aufruf setzt fort.
const server = Map.groupBy(offen, (q) => new URL(q.url).host), ende = Date.now() + 50_000;
const sichern = () => writeFileSync(ablage, JSON.stringify(cache));
await Promise.all([...server.values()].flatMap((liste) => Array.from({ length: 4 }, async () => {
  while (liste.length && Date.now() < ende) {
    const q = liste.shift(), h = new URL(q.url).host;
    if (stumm.get(h) >= 4) { ohneAntwort.push(q.id); continue; }
    const r = await hole(q);
    if (r.status) { cache[q.id] = { url: q.url, ...r }; stumm.set(h, 0); } else { stumm.set(h, (stumm.get(h) ?? 0) + 1); ohneAntwort.push(q.id); }
  }
})));
sichern();
for (const id of ohneAntwort) cache[id] = { url: alles.quellen.find((q) => q.id === id).url, status: 0, titel: 'keine Antwort', zahlen: [] };
const rest = alles.quellen.filter((q) => !cache[q.id] || cache[q.id].url !== q.url);
if (rest.length) {
  console.log(`${alles.quellen.length - rest.length} von ${alles.quellen.length} Quellen geholt, ${rest.length} fehlen noch: ${[...new Set(rest.map((q) => new URL(q.url).host))].join(', ')}\nBitte noch einmal aufrufen.`);
  process.exit(2);
}

let fehler = 0;
const gut = alles.quellen.filter((q) => cache[q.id].status === 200), gesperrt = alles.quellen.filter((q) => [401, 403, 405, 429].includes(cache[q.id].status));
if (process.argv.includes('--titel')) for (const q of alles.quellen) console.log(`${cache[q.id].status} ${q.id}\n     angegeben: ${q.titel}\n     gefunden:  ${cache[q.id].titel}`);
for (const q of alles.quellen) if (!gut.includes(q)) { const s = gesperrt.includes(q), stille = !cache[q.id].status; if (!s && !stille) fehler++; console.log(`${s ? 'GESPERRT' : stille ? 'STUMM   ' : 'FEHLER  '} ${q.id} ${cache[q.id].status} ${cache[q.id].titel} ${q.url}`); }
console.log(`\n${alles.quellen.length} Quellen: ${gut.length} erreichbar, ${gesperrt.length} gesperrt, ${alles.quellen.filter((q) => !cache[q.id].status).length} ohne Antwort des Servers, ${fehler} Fehler`);

/* Abgleich der Jahreszahlen */
const jahre = (z) => [z.von, z.bis].filter((p) => p && (p.genau === 'tag' || p.genau === 'monat' || p.genau === 'jahr')).map((p) => Math.abs(p.j));
const pruefbar = new Set(alles.quellen.filter((q) => q.art !== 'fachbuch' && q.art !== 'daten' && cache[q.id].status === 200).map((q) => q.id));
const arten = [['ereignis', alles.ereignisse, 'zeit'], ['person', alles.personen, 'leben'], ['reich', alles.reiche, 'zeit'], ['konflikt', alles.konflikte, 'zeit'], ['technik', alles.technik, 'zeit']];
const belege = {}, luecken = [];
for (const [art, liste, feld] of arten) for (const e of liste) {
  const web = e.quellen.filter((q) => pruefbar.has(q)), alle = jahre(e[feld]);
  const gefunden = alle.filter((j) => web.some((q) => cache[q].zahlen.includes(j)));
  const stand = !web.length || !alle.length ? 'offen' : gefunden.length === alle.length ? 'ja' : gefunden.length ? 'teilweise' : 'nein';
  belege[`${art}:${e.id}`] = stand;
  if (stand !== 'ja') luecken.push(`${stand.padEnd(9)} ${art}:${e.id}  gesucht ${alle.join(', ') || '–'}  gefunden ${gefunden.join(', ') || '–'}  in ${web.join(', ') || 'keiner prüfbaren Seite'}`);
}
const n = (s) => Object.values(belege).filter((x) => x === s).length;
console.log(`\nJahreszahlen auf den Quellenseiten wiedergefunden: ${n('ja')} ganz, ${n('teilweise')} teilweise, ${n('nein')} nicht, ${n('offen')} nicht prüfbar`);
console.log(luecken.join('\n'));
writeFileSync(abs('../content/belege.json'), JSON.stringify({ geprueft: new Date().toISOString().slice(0, 10), stand: belege }, null, 1) + '\n');
process.exitCode = fehler ? 1 : 0;
