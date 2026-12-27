import type { EreignisKurz, Frage, Grad, ReichKurz } from '../content/schema.ts';
import { grenzen } from '../zeit/datum.ts';

export type Aufgabe =
  | { art: 'wahl'; id: string; frage: Frage }
  | { art: 'folge'; id: string; grad: Grad; /** in der richtigen Reihenfolge */ richtig: EreignisKurz[]; gemischt: EreignisKurz[] }
  | { art: 'karte'; id: string; grad: Grad; reich: ReichKurz; jahr: number; /** Regionen zur Auswahl ohne Karte */ auswahl: string[] };

/** Kleiner Zufallsgenerator mit Startwert, damit Tests und Wiederholungen dasselbe Ergebnis liefern */
export function zufall(saat: number) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function mische<T>(liste: readonly T[], r: () => number): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
const beginn = (e: EreignisKurz) => grenzen(e.zeit)[0];
/** Mindestabstand in Jahren zwischen zwei Ereignissen einer Reihenfolge-Aufgabe */
const ABSTAND: Record<Grad, number> = { 1: 40, 2: 12, 3: 3 };

/** Vier Ereignisse mit klar verschiedenen Anfängen. Ungenau datierte Ereignisse kommen nicht vor, sonst wäre die Lösung strittig. */
export function reihenfolge(ereignisse: EreignisKurz[], grad: Grad, r: () => number, anzahl = 4): EreignisKurz[] | undefined {
  const da = mische(ereignisse.filter((e) => e.zeit.von && !e.zeit.von.um && e.zeit.von.genau !== 'jahrhundert' && e.zeit.von.genau !== 'jahrzehnt' && e.gewicht <= (grad === 1 ? 1 : 2)), r);
  if (da.length < anzahl) return undefined;
  const alle = da.map(beginn), spanne = Math.max(...alle) - Math.min(...alle), abstand = Math.min(ABSTAND[grad], spanne / (anzahl * 2)), wahl: EreignisKurz[] = [];
  for (const e of da) { if (wahl.every((w) => Math.abs(beginn(w) - beginn(e)) >= Math.max(1, abstand))) wahl.push(e); if (wahl.length === anzahl) return wahl.sort((a, b) => beginn(a) - beginn(b)); }
  return undefined;
}

export interface Vorrat { fragen: Frage[]; ereignisse: EreignisKurz[]; reiche: ReichKurz[]; regionen: string[] }
/** Stellt eine Runde zusammen: Auswahlfragen bis zur gewählten Stufe, zwei Reihenfolgen und zwei Kartenaufgaben. */
export function baueRunde(v: Vorrat, zeitraum: [number, number] | undefined, epoche: string | undefined, grad: Grad, saat: number, anzahl = 10): Aufgabe[] {
  const r = zufall(saat), drin = (a: number) => !zeitraum || (a >= zeitraum[0] && a < zeitraum[1]);
  const ereignisse = v.ereignisse.filter((e) => drin(beginn(e))), folgen: Aufgabe[] = [], karten: Aufgabe[] = [];
  const benutzt = new Set<string>();
  for (let i = 0; i < 2; i++) {
    const richtig = reihenfolge(ereignisse.filter((e) => !benutzt.has(e.id)), grad, r);
    if (!richtig) break;
    richtig.forEach((e) => benutzt.add(e.id));
    let gemischt = mische(richtig, r);
    if (gemischt.every((e, k) => e === richtig[k])) gemischt = [...gemischt.slice(1), gemischt[0]];
    folgen.push({ art: 'folge', id: `folge-${richtig.map((e) => e.id).join('-')}`, grad, richtig, gemischt });
  }
  for (const reich of mische(v.reiche.filter((x) => x.karte.length && x.karteJahr !== undefined && drin(x.karteJahr)), r).slice(0, 2)) {
    const richtig = reich.regionen[0], andere = mische(v.regionen.filter((x) => !reich.regionen.includes(x)), r).slice(0, 3);
    karten.push({ art: 'karte', id: `karte-${reich.id}`, grad, reich, jahr: reich.karteJahr!, auswahl: mische([richtig, ...andere], r) });
  }
  const passend = v.fragen.filter((f) => (!epoche || f.epoche === epoche || !f.epoche) && f.grad <= grad);
  // Reicht die Stufe nicht aus, füllen schwerere Fragen auf. Fragen der eigenen Stufe kommen zuerst.
  const rest = v.fragen.filter((f) => (!epoche || f.epoche === epoche) && f.grad > grad), noetig = anzahl - folgen.length - karten.length;
  const fragen = [...mische(passend, r).sort((a, b) => b.grad - a.grad), ...mische(rest, r).sort((a, b) => a.grad - b.grad)].slice(0, noetig).map((frage): Aufgabe => ({ art: 'wahl', id: frage.id, frage: { ...frage, antworten: mische(frage.antworten, r) } }));
  return mische([...fragen, ...folgen, ...karten], r);
}
/** Zählt, wie viele Einträge an der richtigen Stelle stehen. */
export const stellen = (richtig: { id: string }[], gelegt: { id: string }[]) => gelegt.filter((e, i) => richtig[i].id === e.id).length;
/** Trifft ein angeklicktes Gebiet das gesuchte Reich? Abhängige Gebiete zählen mit. */
export const trifft = (reich: Pick<ReichKurz, 'karte'>, g: { n: string; o?: string }) => reich.karte.includes(g.n) || (!!g.o && reich.karte.includes(g.o));
