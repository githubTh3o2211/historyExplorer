import { HEUTE, MONATE, achse, dezimal, jahrText, jahrVon } from '../zeit/datum.ts';

export interface Element { id: string; /** Balken stehen über den Ereignissen */ balken: boolean; titel: string; von: number; bis: number; zeile: string; /** 1 zuerst */ gewicht: number; region?: string; zusatz?: string; ziel?: string }
/** Sichtbarer Zeitraum auf der durchgehenden Achse */
export interface Fenster { von: number; bis: number }
export const ANFANG = achse(-1000), ENDE = HEUTE + 1, KLEINSTE = 14 / 365;

export function begrenze({ von, bis }: Fenster): Fenster {
  const spanne = Math.min(ENDE - ANFANG, Math.max(KLEINSTE, bis - von)), v = Math.min(ENDE - spanne, Math.max(ANFANG, (von + bis) / 2 - spanne / 2));
  return { von: v, bis: v + spanne };
}
/** Zoom um eine Stelle: Der Zeitpunkt unter dem Zeiger bleibt stehen. */
export function zoome(f: Fenster, faktor: number, anteil = 0.5): Fenster {
  const alt = f.bis - f.von, neu = Math.min(ENDE - ANFANG, Math.max(KLEINSTE, alt / faktor)), mitte = f.von + alt * anteil;
  return begrenze({ von: mitte - neu * anteil, bis: mitte + neu * (1 - anteil) });
}

export interface Strich { a: number; text: string; haupt: boolean }
const JAHRE = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000];
/** Striche der Zeitachse, von Jahrtausenden bis zu Tagen */
export function striche(f: Fenster, breite: number, platz = 86): Strich[] {
  const jeJahr = breite / (f.bis - f.von), liste: Strich[] = [];
  const schritt = JAHRE.find((s) => s * jeJahr >= platz) ?? 1000;
  if (jeJahr < platz * 2) {
    for (let j = Math.ceil(f.von / schritt) * schritt; j <= f.bis; j += schritt) {
      // Runde Jahre v. Chr. liegen auf der Achse um eins versetzt, weil es kein Jahr 0 gibt.
      const hist = j < 0 ? j : j === 0 ? 1 : j, a = achse(hist);
      if (a >= f.von && a <= f.bis) liste.push({ a, text: jahrText(hist), haupt: j % (schritt * 5) === 0 || schritt === 1000 });
    }
    return liste;
  }
  const jeMonat = jeJahr / 12, jeTag = jeJahr / 365;
  for (let j = Math.floor(f.von); j <= f.bis; j++) for (let m = 1; m <= 12; m++) {
    const hist = jahrVon(j), a = j + (m - 1) / 12;
    if (a > f.bis || a + 1 / 12 < f.von) continue;
    const weit = jeMonat >= platz ? 1 : jeMonat * 3 >= platz ? 3 : 6;
    if ((m - 1) % weit === 0 && a >= f.von) liste.push({ a, text: m === 1 ? jahrText(hist) : `${MONATE[m - 1]}${jeMonat >= platz * 3 ? ` ${jahrText(hist)}` : ''}`, haupt: m === 1 });
    const tag = [1, 2, 5, 10].find((t) => t * jeTag >= 52);
    if (tag) for (let t = 1 + tag; t <= 31 - tag / 2; t += tag) {
      let x: number; try { x = dezimal({ j: hist, m, t, genau: 'tag' }); } catch { continue; }
      if (x >= a + 1 / 12 || x < f.von || x > f.bis) continue;
      liste.push({ a: x, text: `${t}. ${m}.`, haupt: false });
    }
  }
  return liste;
}

export interface Platziert { e: Element; x: number; /** sichtbare Breite des Zeitraums */ w: number; reihe: number }
export interface Buendel { x: number; elemente: Element[] }
export interface Zeile { id: string; balken: Platziert[]; punkte: Platziert[]; buendel: Buendel[]; balkenReihen: number; punktReihen: number }
export interface Vorgaben { breite: number; messe: (text: string) => number; balkenReihen?: number; punktReihen?: number; zelle?: number }

/**
 * Verteilt Elemente ohne Überlappung auf Reihen. Wichtige kommen zuerst. Was keinen Platz findet, wird zu Bündeln („+12“) zusammengefasst.
 * Die belegten Bildpunkte je Reihe stehen in einem Feld, deshalb bleibt der Aufwand auch bei Zehntausenden Elementen klein.
 */
export function ordneAn(elemente: Element[], f: Fenster, zeilen: string[], { breite, messe, balkenReihen = 5, punktReihen = 4, zelle = 64 }: Vorgaben): Zeile[] {
  const proJahr = breite / (f.bis - f.von), B = Math.ceil(breite), gruppen = new Map(zeilen.map((z) => [z, [] as Element[]]));
  for (const e of elemente) if (e.bis > f.von && e.von < f.bis) gruppen.get(e.zeile)?.push(e);
  return zeilen.map((id) => {
    const sicht = gruppen.get(id)!.sort((a, b) => a.gewicht - b.gewicht || a.von - b.von);
    const setze = (liste: Element[], reihen: number, luecke: number, breiteVon: (e: Element, w: number) => number) => {
      const felder = Array.from({ length: reihen }, () => new Uint8Array(B + 1)), platziert: Platziert[] = [], rest: Element[] = [];
      let hoechste = 0;
      for (const e of liste) {
        const x = Math.max(0, (e.von - f.von) * proJahr), w = Math.max(0, Math.min(breite, (e.bis - f.von) * proJahr) - x), l = Math.max(0, Math.floor(x)), r = Math.min(B, Math.ceil(x + breiteVon(e, w) + luecke));
        const reihe = felder.findIndex((feld) => { for (let i = l; i <= r; i++) if (feld[i]) return false; return true; });
        if (reihe < 0) { rest.push(e); continue; }
        felder[reihe].fill(1, l, r + 1); hoechste = Math.max(hoechste, reihe + 1);
        platziert.push({ e, x, w, reihe });
      }
      return { platziert, rest, hoechste };
    };
    const balken = setze(sicht.filter((e) => e.balken), balkenReihen, 3, (e, w) => Math.max(w, Math.min(60, messe(e.titel) + 10)));
    const punkte = setze(sicht.filter((e) => !e.balken), punktReihen, 12, (e, w) => Math.max(w, messe(e.titel) + 18));
    const zellen = new Map<number, Element[]>();
    for (const e of [...punkte.rest, ...balken.rest]) { const z = Math.floor(Math.max(0, (e.von - f.von) * proJahr) / zelle); const l = zellen.get(z); if (l) l.push(e); else zellen.set(z, [e]); }
    return { id, balken: balken.platziert, punkte: punkte.platziert, buendel: [...zellen].sort((a, b) => a[0] - b[0]).map(([z, l]) => ({ x: z * zelle, elemente: l })), balkenReihen: balken.hoechste, punktReihen: punkte.hoechste };
  });
}
/** Zeitraum, der ein Bündel auseinanderzieht */
export function spanne(elemente: Element[]): Fenster {
  const von = Math.min(...elemente.map((e) => e.von)), bis = Math.max(...elemente.map((e) => Math.max(e.von, Math.min(e.bis, e.von + 1)))), luft = Math.max((bis - von) * 0.2, 0.05);
  return begrenze({ von: von - luft, bis: bis + luft });
}
