import { grenzen, liesZeit } from '../zeit/datum.ts';
import type { Eintrag } from '../content/index.ts';

export interface Treffer extends Eintrag { punkte: number }
export interface Filter { art?: string; region?: string; von?: number; bis?: number }
export interface Quelltext { eintrag: Eintrag; felder: [gewicht: number, text: string][] }
interface Zeile { eintrag: Eintrag; felder: { w: number; worte: string[] }[]; titel: string }

const stopp = new Set(
  `aber alle allen alles als also am an anders auch auf aus bei beim bis da damit dann das dass dem den der des die dies diese diesen dieser dieses doch du durch ein eine einem einen einer eines er es etwas fuer gab gibt habe haben hat hatte hier ich ihr im immer in ins ist ja kann kannst kein keine koennen macht man mehr mein mich mir mit muss nach nicht noch nur ob oder ohne sehr sich sie sind so soll ueber um und uns unter viel vom von vor wann war waren warum was weil welche welcher welches wenn wer werden weshalb wie wieso wir wird wo woher wohin wurde wurden zu zum zur passierte geschah eigentlich genau jahr`.split(/\s+/),
);
/** Alltagswörter, die in den Texten anders heißen */
const synonyme: Record<string, string[]> = {
  rom: ['roemisch'], roemer: ['roemisch', 'rom'], griechen: ['athen', 'griechisch'], perser: ['achaemeniden', 'persien'], persien: ['achaemeniden', 'sasaniden'], pest: ['schwarzer', 'seuche'], corona: ['covid'], pandemie: ['covid', 'seuche'], shoah: ['holocaust'], schoah: ['holocaust'], auschwitz: ['holocaust'],
  hitler: ['nationalsozialismus', 'weltkrieg'], nazi: ['nationalsozialismus'], nazis: ['nationalsozialismus'], ddr: ['mauer', 'teilung'], mauer: ['berlin'], wende: ['mauerfall', 'einheit'], wiedervereinigung: ['einheit'], indianer: ['indigene', 'amerika'], ureinwohner: ['indigene'],
  wikinger: ['lindisfarne', 'normannen'], ritter: ['mittelalter', 'kreuzzug'], kreuzritter: ['kreuzzug'], tuerken: ['osmanisch'], araber: ['kalifat', 'islam'], muslime: ['islam'], juden: ['juedisch', 'holocaust'], sklaven: ['sklaverei', 'sklavenhandel'], versklavte: ['sklaverei'], buchdruck: ['druck', 'gutenberg'],
  mond: ['apollo', 'mondlandung'], rakete: ['raumfahrt', 'sputnik'], computer: ['internet'], frauen: ['frauenwahlrecht', 'geschlechter'], essen: ['ernaehrung'], schule: ['bildung'], arzt: ['medizin'], impfung: ['pocken', 'medizin'], atombombe: ['hiroshima'], ukraine: ['kiew'], klima: ['klimawandel', 'paris'], samurai: ['shogun', 'tokugawa'], aegypten: ['ptolemaeer', 'kairo'],
};
export const normal = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const stamm = (w: string) => {
  for (const e of ['ungen', 'enden', 'ischen', 'ischer', 'isches', 'ische', 'isch', 'ens', 'ern', 'ung', 'en', 'er', 'es', 'em', 'e', 'n', 's']) if (w.length - e.length >= 4 && w.endsWith(e)) return w.slice(0, -e.length);
  return w;
};
export const worte = (s: string) => normal(s).split(' ').filter((w) => w && !stopp.has(w)).map(stamm);

/** Höchstens ein Tippfehler: einfügen, löschen, ersetzen oder zwei Nachbarn vertauschen */
function fastGleich(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const passung = (q: string, w: string) => {
  if (q === w) return 1;
  if (/^\d+$/.test(q)) return 0;
  if (q.length >= 3 && w.startsWith(q)) return 0.75;
  if (q.length >= 4 && w.includes(q)) return 0.55;
  // Je weniger vom Suchwort übrig bleibt, desto schwächer: „Reform“ ist kein guter Treffer für „Reformation“.
  if (w.length >= 5 && q.includes(w)) return 0.45 * (w.length / q.length) ** 2;
  if (q.length >= 5 && w.length >= 5 && fastGleich(q, w)) return 0.45;
  return 0;
};
/** Erkennt reine Zeiteingaben wie „1789“, „44 v. Chr.“ oder „1914–1918“. */
export function zeitEingabe(text: string) {
  const t = text.trim().replace(/\bv\.? ?chr\.?$/i, 'v. Chr.').replace(/(\d)v\. Chr\./, '$1 v. Chr.');
  if (!/^\d{1,4}( ?[–-] ?\d{1,4})?( v\. Chr\.)?$/.test(t)) return undefined;
  try { const z = liesZeit(t); return z.von!.j > new Date().getFullYear() ? undefined : z; } catch { return undefined; }
}

export class Suche {
  private zeilen: Zeile[];
  private haeufigkeit = new Map<string, number>();
  constructor(texte: Quelltext[]) {
    this.zeilen = texte.map(({ eintrag, felder }) => ({ eintrag, titel: normal(eintrag.titel), felder: felder.map(([w, t]) => ({ w, worte: [...new Set(worte(t))] })) }));
    for (const z of this.zeilen) for (const w of new Set(z.felder.flatMap((f) => f.worte))) this.haeufigkeit.set(w, (this.haeufigkeit.get(w) ?? 0) + 1);
  }
  private passt({ eintrag: e }: Zeile, f: Filter) {
    if (f.art && e.art !== f.art) return false;
    if (f.region && !e.regionen.includes(f.region)) return false;
    if (f.von === undefined && f.bis === undefined) return true;
    if (!e.zeit) return false;
    const [a, b] = grenzen(e.zeit);
    return a < (f.bis ?? Infinity) && b > (f.von ?? -Infinity);
  }
  suche(text: string, max = 9, filter: Filter = {}): Treffer[] {
    const auswahl = this.zeilen.filter((z) => this.passt(z, filter)), zeit = zeitEingabe(text);
    if (zeit) {
      const [von, bis] = grenzen(zeit);
      return auswahl.filter((z) => z.eintrag.zeit && ['ereignis', 'dokument', 'konflikt', 'technik', 'reich', 'person'].includes(z.eintrag.art)).flatMap(({ eintrag }) => {
        const [a, b] = grenzen(eintrag.zeit!);
        if (a >= bis || b <= von) return [];
        // Was genau in diesem Jahr begann, steht vor dem, was nur andauerte.
        return [{ ...eintrag, punkte: (a >= von && a < bis ? 10 : 2) + (eintrag.art === 'ereignis' ? 3 : 0) + 1 / (1 + b - a) }];
      }).sort((a, b) => b.punkte - a.punkte).slice(0, max);
    }
    const ganz = normal(text);
    let q = [...new Set(worte(text))];
    if (!q.length) q = ganz.split(' ').filter((w) => w.length > 2).map(stamm);
    if (!q.length) return [];
    const begriffe = [...q.map((w) => ({ w, faktor: 1 })), ...ganz.split(' ').flatMap((k) => (Object.hasOwn(synonyme, k) ? synonyme[k] : []).map((w) => ({ w: stamm(w), faktor: 0.5 })))];
    const N = this.zeilen.length;
    return auswahl.map(({ eintrag, felder, titel }) => {
      let punkte = 0, gefunden = 0;
      for (const { w, faktor } of begriffe) {
        let best = 0;
        for (const f of felder) for (const x of f.worte) { const p = passung(w, x); if (p) best = Math.max(best, p * f.w * Math.log(1 + N / (this.haeufigkeit.get(x) ?? 1))); }
        if (best && faktor === 1) gefunden++;
        punkte += best * faktor;
      }
      punkte *= 0.45 + 0.55 * (gefunden / q.length);
      if (titel === ganz) punkte *= 2; else if (titel.startsWith(ganz)) punkte *= 1.3;
      if (eintrag.art === 'ort') punkte *= 0.6;
      return { ...eintrag, punkte };
    }).filter((t) => t.punkte > 2.2).sort((a, b) => b.punkte - a.punkte).slice(0, max);
  }
}
