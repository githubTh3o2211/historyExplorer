import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { loadAll } from '@/content/load';

vi.mock('virtual:inhalte', () => { const a = loadAll(resolve('content')); return { ...a, konflikte: a.konflikte.map((k) => ({ ...k, ereignisse: [] })), zusammenhaenge: a.zusammenhaenge.map((z) => ({ ...z, links: [] })), kartenJahre: [-1000, 1500, 2012] }; });
const { holeSuche } = await import('@/services/suchindex'), { zeitEingabe } = await import('@/services/suche'), { verweis, kartenstand } = await import('@/content');
const s = holeSuche(), erste = (q: string, n = 4) => s.suche(q, n).map((t) => `${t.art}:${t.id}`);

describe('Suche', () => {
  it.each([['Mansa Musa', 'person:mansa-musa'], ['mauerfall', 'ereignis:mauerfall'], ['Wer war Nelson Mandela?', 'person:mandela'], ['Seidenstrasse', 'weg:seidenstrasse'], ['Mauerfal', 'ereignis:mauerfall'], ['Pest', 'ereignis:schwarzer-tod'], ['Wann war die Französische Revolution?', 'ereignis:franzoesische-revolution'], ['Wohnen', 'alltag:wohnen']])('„%s“ findet %s', (q, z) => expect(erste(q)).toContain(z));
  it('Jahre werden als Zeit verstanden', () => { expect(erste('1989', 6)).toContain('ereignis:mauerfall'); expect(erste('44 v. Chr.')).toContain('ereignis:ermordung-caesars'); expect(zeitEingabe('9999')).toBeUndefined(); expect(zeitEingabe('44 v.Chr.')?.von?.j).toBe(-44); });
  it('Filter grenzen ein', () => { const t = s.suche('Reich', 50, { art: 'reich', region: 'ostasien' }); expect(t.length).toBeGreaterThan(0); expect(t.every((x) => x.art === 'reich' && x.regionen.includes('ostasien'))).toBe(true); });
  it('„Reformation“ nennt zuerst die Reformation, nicht irgendeine Reform', () => expect(erste('Reformation', 1)[0]).toMatch(/thesen|luther|reformation/));
  it('Unsinn findet nichts', () => expect(erste('xqzzvw')).toEqual([]));
  it('antwortet schnell', () => { s.suche('Rom'); const t = performance.now(); for (let i = 0; i < 20; i++) s.suche(`Revolution in Frankreich ${i}`); expect((performance.now() - t) / 20).toBeLessThan(50); });
});
it('Verweise und Kartenstand', () => { expect(verweis('quiz:alle')?.url).toBe('/quiz/alle'); expect(verweis('person:niemand')).toBeUndefined(); expect(kartenstand(1700)).toBe(1500); expect(kartenstand(2026)).toBe(2012); });
