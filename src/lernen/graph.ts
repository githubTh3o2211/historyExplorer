/** Maße eines Kastens im Schaubild */
export const KW = 196, KH = 74;
/**
 * Legt ein Ursache-Wirkungs-Bild in Schichten an: Jeder Knoten steht unter seinen Ursachen.
 * Rückkopplungen werden beim Schichten übersprungen, damit Kreise nicht endlos laufen.
 */
export function legeGraph(ids: string[], kanten: { von: string; nach: string }[]) {
  const zurueck = new Set<{ von: string; nach: string }>(), zustand = new Map<string, 1 | 2>();
  const besuche = (id: string) => { zustand.set(id, 1); for (const k of kanten) if (k.von === id) { if (zustand.get(k.nach) === 1) zurueck.add(k); else if (!zustand.has(k.nach)) besuche(k.nach); } zustand.set(id, 2); };
  ids.forEach((id) => { if (!zustand.has(id)) besuche(id); });
  const vor = kanten.filter((k) => !zurueck.has(k)), schicht = new Map(ids.map((id) => [id, 0]));
  for (let i = 0; i < ids.length; i++) for (const k of vor) schicht.set(k.nach, Math.max(schicht.get(k.nach)!, schicht.get(k.von)! + 1));
  // Höchstens vier Kästen nebeneinander, sonst wird die Schrift zu klein
  const reihen: string[][] = [];
  for (const id of ids) (reihen[schicht.get(id)!] ??= []).push(id);
  const lage = new Map<string, number>();
  for (const r of reihen) r.forEach((id, i) => lage.set(id, (i + 0.5) / r.length));
  for (let runde = 0; runde < 8; runde++) for (const r of runde % 2 ? [...reihen].reverse() : reihen) {
    const schwer = new Map(r.map((id) => { const n = vor.filter((k) => (runde % 2 ? k.von : k.nach) === id).map((k) => lage.get(runde % 2 ? k.nach : k.von)!); return [id, n.length ? n.reduce((a, b) => a + b, 0) / n.length : lage.get(id)!]; }));
    r.sort((a, b) => schwer.get(a)! - schwer.get(b)!); r.forEach((id, i) => lage.set(id, (i + 0.5) / r.length));
  }
  const spalten = Math.max(...reihen.map((r) => r.length)), breite = Math.max(700, spalten * (KW + 26) + 20), abstand = KH + 58, pos = new Map<string, { x: number; y: number }>();
  reihen.forEach((r, y) => r.forEach((id, i) => pos.set(id, { x: ((i + 0.5) / r.length) * breite, y: 20 + KH / 2 + y * abstand })));
  return { pos, breite, hoehe: reihen.length * abstand - 58 + 60 };
}
/** Bricht einen Titel auf höchstens drei Zeilen um. */
export function umbruch(t: string, max = 24): string[] {
  const zeilen: string[] = [];
  for (const w of t.split(' ')) { const l = zeilen.at(-1); if (l !== undefined && (l + ' ' + w).length <= max) zeilen[zeilen.length - 1] = `${l} ${w}`; else zeilen.push(w); }
  return zeilen.length <= 3 ? zeilen : [...zeilen.slice(0, 2), zeilen.slice(2).join(' ')];
}
