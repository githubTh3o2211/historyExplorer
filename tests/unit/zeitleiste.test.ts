import { describe, expect, it } from 'vitest';
import { achse } from '@/zeit/datum';
import { ANFANG, ENDE, KLEINSTE, begrenze, ordneAn, spanne, striche, zoome, type Element } from '@/zeitleiste/anordnung';

const messe = (t: string) => t.length * 7;
const el = (id: string, von: number, bis = von + 1, mehr: Partial<Element> = {}): Element => ({ id, titel: `Ereignis ${id}`, von, bis, zeile: 'a', gewicht: 2, balken: false, ...mehr });

describe('Ausschnitt', () => {
  it('bleibt zwischen 1000 v. Chr. und heute', () => {
    expect(begrenze({ von: -9000, bis: 9000 })).toEqual({ von: ANFANG, bis: ENDE });
    const f = begrenze({ von: ENDE - 10, bis: ENDE + 90 }); expect(f.bis).toBe(ENDE); expect(f.bis - f.von).toBeCloseTo(100);
  });
  it('hält beim Zoomen den Zeitpunkt unter dem Zeiger fest', () => {
    const f = zoome({ von: 1000, bis: 2000 }, 4, 0.25); expect(f.von + (f.bis - f.von) * 0.25).toBeCloseTo(1250); expect(f.bis - f.von).toBeCloseTo(250);
  });
  it('zoomt höchstens bis auf zwei Wochen', () => expect(zoome({ von: 1989, bis: 1990 }, 1e6).bis - zoome({ von: 1989, bis: 1990 }, 1e6).von).toBeCloseTo(KLEINSTE));
});
describe('Zeitachse', () => {
  it('kennt kein Jahr 0', () => { const t = striche({ von: ANFANG, bis: ENDE }, 1200).map((s) => s.text); expect(t).toContain('1'); expect(t).not.toContain('0'); expect(t.some((x) => x.endsWith('v. Chr.'))).toBe(true); });
  it('zeigt je nach Zoom Jahre, Monate und Tage', () => {
    expect(striche({ von: 1900, bis: 1950 }, 1000).map((s) => s.text)).toContain('1910');
    expect(striche({ von: 1989, bis: 1990 }, 1300).map((s) => s.text)).toContain('November');
    expect(striche({ von: 1989.83, bis: 1989.9 }, 1000).some((s) => /^\d+\. 11\.$/.test(s.text))).toBe(true);
  });
  it('setzt Striche weit genug auseinander', () => {
    for (const w of [390, 1200]) for (const sp of [3000, 700, 90, 12]) { const s = striche({ von: 1000 - sp / 2, bis: 1000 + sp / 2 }, w); for (let i = 1; i < s.length; i++) expect(((s[i].a - s[i - 1].a) / sp) * w).toBeGreaterThan(60); }
  });
});
describe('Anordnung', () => {
  it('lässt Beschriftungen nie überlappen und verliert nichts', () => {
    const l = Array.from({ length: 300 }, (_, i) => el(String(i), 1000 + ((i * 37) % 900))), [z] = ordneAn(l, { von: 1000, bis: 2000 }, ['a'], { breite: 1200, messe });
    for (const a of z.punkte) for (const b of z.punkte) if (a !== b && a.reihe === b.reihe) expect(a.x + messe(a.e.titel) + 18 <= b.x || b.x + messe(b.e.titel) + 18 <= a.x).toBe(true);
    expect(z.punkte.length + z.buendel.reduce((s, b) => s + b.elemente.length, 0)).toBe(300);
  });
  it('gibt wichtigen Ereignissen den Vortritt', () => {
    const l = [...Array.from({ length: 20 }, (_, i) => el(`n${i}`, 1500)), el('gross', 1500, 1501, { gewicht: 1 })];
    expect(ordneAn(l, { von: 1400, bis: 1600 }, ['a'], { breite: 800, messe })[0].punkte.map((p) => p.e.id)).toContain('gross');
  });
  it('lässt weg, was außerhalb liegt, und kürzt Hineinragendes', () => {
    const [z] = ordneAn([el('alt', 100), el('lang', achse(-500), 1600, { balken: true })], { von: 1500, bis: 1700 }, ['a'], { breite: 1000, messe });
    expect(z.punkte).toHaveLength(0); expect(z.balken[0]).toMatchObject({ x: 0, w: 500 });
  });
  it('ein Bündel lässt sich auseinanderziehen', () => { const s = spanne([el('a', 1500), el('b', 1510)]); expect(s.von).toBeLessThan(1500); expect(s.bis).toBeGreaterThan(1510); });
  it('ordnet 20.000 Ereignisse flüssig an', () => {
    const l = Array.from({ length: 20_000 }, (_, i) => el(String(i), ANFANG + ((i * 7919) % 3000), undefined, { zeile: 'abcdefg'[i % 7] })), zeiten: number[] = [];
    for (let i = 0; i < 9; i++) { const t = performance.now(); ordneAn(l, { von: ANFANG + i, bis: ENDE }, [...'abcdefg'], { breite: 1300, messe }); zeiten.push(performance.now() - t); }
    const mitte = zeiten.sort((a, b) => a - b)[4]; console.log(`20.000 Ereignisse: ${mitte.toFixed(1)} ms`); expect(mitte).toBeLessThan(100);
  });
});
