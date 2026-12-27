import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { B, H, MAX_K, begrenze, bereite, buendle, farbe, minK, punkt, ungefaehr, wegPfad, zeige, zoomeUm } from '@/karte/geometrie';

const jahre: number[] = JSON.parse(readFileSync('content/karten/verzeichnis.json', 'utf8')), lies = (j: number) => bereite(JSON.parse(readFileSync(`public/karten/${j}.json`, 'utf8')), j);
describe('Kartendaten', () => {
  it.each(jahre)('Stand %i ist vollständig und kein Gebiet füllt die ganze Erde', (j) => { const s = lies(j); expect(s.gebiete.length).toBeGreaterThan(40); for (const g of s.gebiete) { expect(g.f, g.n).toBeLessThan(6e7); expect(g.mitte.every(Number.isFinite), g.n).toBe(true); } });
  it('Grenzen vor 1815 gelten als ungefähr', () => { expect(ungefaehr(1500, 3)).toBe(true); expect(ungefaehr(1914, 3)).toBe(false); expect(ungefaehr(1914, 1)).toBe(true); expect(lies(1500).sicher).toBe(''); expect(lies(1914).sicher).not.toBe(''); });
  it('abhängige Gebiete tragen die Farbe der Oberherrschaft', () => expect(farbe({ n: 'X', o: 'Rom' })).toBe(farbe({ n: 'Rom' })));
});
describe('Ausschnitt', () => {
  it('bleibt im Bild und in den Zoomgrenzen', () => { const b = begrenze({ x: 9e3, y: -9e3, k: 99 }, 800, 500); expect(b.k).toBe(MAX_K); expect(b.x).toBeLessThanOrEqual(0); expect(b.y).toBeGreaterThanOrEqual(500 - H * b.k); expect(begrenze({ x: 0, y: 0, k: 0.01 }, 800, 500).k).toBe(minK(800, 500)); });
  it('zoomt um den Zeiger', () => { const v = { x: -500, y: -200, k: 2 }, n = zoomeUm(v, 1.5, 400, 250, 800, 500); expect((400 - n.x) / n.k).toBeCloseTo((400 - v.x) / v.k); });
  it('zeigt einen Kasten vollständig', () => { const k = [400, 100, 500, 180] as const, b = zeige([...k], 800, 500); expect(k[0] * b.k + b.x).toBeGreaterThanOrEqual(0); expect(k[2] * b.k + b.x).toBeLessThanOrEqual(800); });
});
it('nahe Marken werden gebündelt, keine geht verloren', () => { const p = Array.from({ length: 200 }, (_, i) => ({ x: (i * 13) % 300, y: (i * 7) % 90 })), g = buendle(p, 17); expect(g.reduce((s, x) => s + x.teile.length, 0)).toBe(200); expect(g.length).toBeLessThan(200); });
it('Orte und Wege liegen auf der Karte', () => { const [x, y] = punkt(12.5, 41.9); expect(x > 0 && x < B && y > 0 && y < H).toBe(true); expect(wegPfad([[10, 50], [30, 40]]).d).toMatch(/^M/); });
