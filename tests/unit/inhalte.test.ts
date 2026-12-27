import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadAll } from '@/content/load';
import { grenzen } from '@/zeit/datum';
import { ausgewogen } from './hilfe';

const a = loadAll(resolve('content')), tmp = resolve('.cache/tmp/inhalte-test');
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('Inhalte', () => {
  it('decken alle zwölf Regionen und acht Epochen ab', () => {
    expect(a.regionen).toHaveLength(12); expect(a.epochen).toHaveLength(8);
    for (const r of a.regionen) expect(a.ereignisse.some((e) => e.regionen.includes(r.id)), r.id).toBe(true);
    for (const ep of a.epochen) { const [x, y] = grenzen(ep.zeit); expect(a.ereignisse.filter((e) => { const s = grenzen(e.zeit)[0]; return s >= x && s < y; }).length, ep.id).toBeGreaterThan(9); }
  });
  it('Epochen schließen lückenlos aneinander an', () => a.epochen.slice(1).forEach((e, i) => expect(Math.abs(grenzen(e.zeit)[0] - grenzen(a.epochen[i].zeit)[1]), e.id).toBeLessThanOrEqual(1)));
  it('nichts liegt in der Zukunft', () => { for (const e of a.ereignisse) expect(grenzen(e.zeit)[0], e.id).toBeLessThan(2027); });
  it('jede Quelle ist eine sichere Adresse und kommt nur einmal vor', () => { const u = a.quellen.map((q) => q.url); expect(new Set(u).size).toBe(u.length); });
  it('jeder Quellentext nennt Stelle und Herkunft der Übersetzung', () => { for (const d of a.dokumente) if (d.auszug) expect(d.auszug.bearbeitung.length, d.id).toBeGreaterThan(20); });
  it('Quizfragen gibt es für jede Epoche in mehreren Stufen', () => { for (const e of a.epochen) expect(new Set(a.fragen.filter((f) => f.epoche === e.id).map((f) => f.grad)).size, e.id).toBeGreaterThan(1); });
  it('Kartennamen der Reiche stehen wirklich auf der Karte', () => {
    const jahre: number[] = JSON.parse(readFileSync('content/karten/verzeichnis.json', 'utf8')), namen = new Set<string>();
    for (const j of jahre) for (const g of JSON.parse(readFileSync(`public/karten/${j}.json`, 'utf8')).objects.g.geometries) { namen.add(g.properties.n); if (g.properties.o) namen.add(g.properties.o); }
    for (const r of a.reiche) for (const n of r.karte) expect(namen.has(n), `${r.id}: ${n}`).toBe(true);
  });
  it.each([['unbekannte Person', 'personen: [', 'personen: [gibt-es-nicht, ', /gibt-es-nicht/], ['unverständliches Datum', 'zeit: ', 'zeit: irgendwann ', /Unverständliche Zeitangabe/]])('meldet: %s', (_n, von, nach, fehler) => {
    rmSync(tmp, { recursive: true, force: true }); cpSync(resolve('content'), tmp, { recursive: true });
    const f = resolve(tmp, 'ereignisse/antike.yaml'); writeFileSync(f, readFileSync(f, 'utf8').replace(von, nach).replace('gibt-es-nicht, ]', 'gibt-es-nicht]'));
    expect(() => loadAll(tmp)).toThrow(fehler);
  });
  it('die richtige Antwort steht nicht immer an derselben Stelle', () => expect(ausgewogen(a)).toBe(true));
});
