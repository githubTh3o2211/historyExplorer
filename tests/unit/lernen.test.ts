import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bereinige } from '@/app/store';
import { loadAll } from '@/content/load';
import { baueRunde, reihenfolge, stellen, trifft, zufall } from '@/lernen/aufgaben';
import { legeGraph } from '@/lernen/graph';
import { jahrestage } from '@/services/jahrestage';
import { grenzen } from '@/zeit/datum';

const a = loadAll(resolve('content')), v = { fragen: a.fragen, ereignisse: a.ereignisse, reiche: a.reiche, regionen: a.regionen.map((r) => r.id) };
describe('Quiz', () => {
  it('baut für jede Epoche und Stufe eine volle Runde ohne Doppelte', () => {
    for (const e of a.epochen) for (const g of [1, 2, 3] as const) for (const saat of [1, 2, 3]) { const r = baueRunde(v, grenzen(e.zeit), e.id, g, saat); expect(new Set(r.map((x) => x.id)).size, e.id).toBe(r.length); expect(r.length, `${e.id} ${g}`).toBeGreaterThanOrEqual(8); }
  });
  it('mischt drei Arten von Aufgaben', () => expect(new Set(baueRunde(v, undefined, undefined, 1, 7).map((x) => x.art))).toEqual(new Set(['wahl', 'folge', 'karte'])));
  it('gleicher Startwert, gleiche Runde', () => expect(baueRunde(v, undefined, undefined, 2, 5)).toEqual(baueRunde(v, undefined, undefined, 2, 5)));
  it('Reihenfolgen sind eindeutig lösbar', () => { for (let s = 0; s < 40; s++) { const r = reihenfolge(a.ereignisse, 3, zufall(s))!, t = r.map((e) => grenzen(e.zeit)[0]); for (let i = 1; i < 4; i++) expect(t[i] - t[i - 1]).toBeGreaterThanOrEqual(1); } });
  it('gemischte Reihenfolge ist nie schon richtig', () => { for (let s = 0; s < 40; s++) for (const x of baueRunde(v, undefined, undefined, 2, s)) if (x.art === 'folge') expect(stellen(x.richtig, x.gemischt)).toBeLessThan(4); });
  it('Kartenaufgabe zählt abhängige Gebiete mit', () => { expect(trifft({ karte: ['Rom'] }, { n: 'Judäa', o: 'Rom' })).toBe(true); expect(trifft({ karte: ['Rom'] }, { n: 'Parther' })).toBe(false); });
});
describe('Schaubilder', () => {
  it('legen Ursachen über Folgen und nichts übereinander', () => { for (const z of a.zusammenhaenge) { const { pos } = legeGraph(z.knoten.map((k) => k.id), z.kanten), p = [...pos.values()]; expect(p).toHaveLength(z.knoten.length); expect(new Set(p.map((q) => `${Math.round(q.x)}|${q.y}`)).size, z.id).toBe(p.length); expect(z.kanten.filter((k) => pos.get(k.nach)!.y > pos.get(k.von)!.y).length / z.kanten.length, z.id).toBeGreaterThan(0.7); } });
  it('kommen mit Kreisen zurecht', () => expect(legeGraph(['a', 'b'], [{ von: 'a', nach: 'b' }, { von: 'b', nach: 'a' }]).pos.size).toBe(2));
});
describe('Jahrestage', () => {
  it('findet den Mauerfall am 9. November', () => expect(jahrestage(a.ereignisse, a.personen, new Date(2026, 10, 9)).heute).toContainEqual(expect.objectContaining({ link: 'ereignis:mauerfall', jahre: 37 })));
  it('zählt über die Zeitenwende ohne Jahr 0', () => expect(jahrestage([{ ...a.ereignisse[0], id: 'x', zeit: { von: { j: -44, genau: 'jahr' } } }], [], new Date(2057, 0, 1)).rund[0].jahre).toBe(2100));
});
it('Fortschritt: kaputte Daten werden bereinigt', () => expect(bereinige({ grad: 9, gesehen: [], darstellung: 'lila', quiz: null } as never)).toMatchObject({ grad: 1, gesehen: {}, darstellung: 'dunkel', quiz: {} }));
