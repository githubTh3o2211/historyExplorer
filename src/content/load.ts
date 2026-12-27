import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import * as S from './schema.ts';

/** Liest und prüft Inhalte. Läuft nur in Node (Build, Dev-Server, Tests, Skripte), nie im Browser. */
export function lies<T extends z.ZodType>(datei: string, schema: T): z.output<T> {
  let roh: unknown;
  try { roh = parse(readFileSync(datei, 'utf8')); } catch (e) { throw new Error(`Inhaltsfehler in ${datei}\n${(e as Error).message}`); }
  const r = schema.safeParse(roh);
  if (!r.success) throw new Error(`Inhaltsfehler in ${datei}\n${z.prettifyError(r.error)}`);
  return r.data;
}

/** Alle Einträge einer Art. Sie stehen in einer Datei oder verteilt auf mehrere Dateien eines Ordners. */
function sammle<T extends z.ZodType>(dir: string, name: string, schema: T): z.output<T>[] {
  const liste = z.array(schema), datei = join(dir, name + '.yaml'), ordner = join(dir, name);
  if (existsSync(datei)) return lies(datei, liste);
  if (!existsSync(ordner)) return [];
  return readdirSync(ordner).filter((f) => f.endsWith('.yaml')).sort().flatMap((f) => lies(join(ordner, f), liste));
}

export function loadAll(dir: string) {
  const roh = {
    quellen: [...sammle(dir, 'quellen', S.Quelle), ...sammle(dir, 'quellen-lehrwerk', S.Quelle)],
    regionen: sammle(dir, 'regionen', S.Region), epochen: sammle(dir, 'epochen', S.Epoche), orte: sammle(dir, 'orte', S.Ort),
    ereignisse: sammle(dir, 'ereignisse', S.Ereignis), personen: sammle(dir, 'personen', S.Person), reiche: sammle(dir, 'reiche', S.Reich),
    konflikte: sammle(dir, 'konflikte', S.Konflikt), alltag: sammle(dir, 'alltag', S.Alltag), technik: sammle(dir, 'technik', S.Technik),
    dokumente: sammle(dir, 'dokumente', S.Dokument), wege: sammle(dir, 'wege', S.Weg), vergleiche: sammle(dir, 'vergleiche', S.Vergleich),
    zusammenhaenge: sammle(dir, 'zusammenhaenge', S.Zusammenhang), fragen: sammle(dir, 'fragen', S.Frage), lernpfade: sammle(dir, 'lernpfade', S.Lernpfad),
    glossar: sammle(dir, 'glossar', S.Glossar),
  };
  const fehler: string[] = [];
  const satz = (name: string, liste: { id: string }[]) => {
    const s = new Set<string>();
    for (const { id } of liste) { if (s.has(id)) fehler.push(`${name}: Kennung „${id}“ ist doppelt`); s.add(id); }
    return s;
  };
  const da = {
    quelle: satz('Quellen', roh.quellen), region: satz('Regionen', roh.regionen), epoche: satz('Epochen', roh.epochen), ort: satz('Orte', roh.orte),
    ereignis: satz('Ereignisse', roh.ereignisse), person: satz('Personen', roh.personen), reich: satz('Reiche', roh.reiche), konflikt: satz('Konflikte', roh.konflikte),
    alltag: satz('Alltag', roh.alltag), technik: satz('Technik', roh.technik), dokument: satz('Dokumente', roh.dokumente), weg: satz('Wege', roh.wege),
    vergleich: satz('Vergleiche', roh.vergleiche), zusammenhang: satz('Zusammenhänge', roh.zusammenhaenge),
  };
  satz('Fragen', roh.fragen); satz('Lernpfade', roh.lernpfade);
  type Art = keyof typeof da;
  const pruef = (wo: string, art: Art, ids: string | undefined | (string | undefined)[]) => {
    for (const id of [ids].flat()) if (id && !da[art].has(id)) fehler.push(`${wo}: ${art} „${id}“ gibt es nicht`);
  };
  const link = (wo: string, l?: string) => {
    if (!l) return;
    const [art, id] = l.split(':');
    if (art === 'quiz') { if (id !== 'alle') pruef(wo, 'epoche', id); return; }
    if (!(art in da)) fehler.push(`${wo}: unbekannte Verweisart „${art}“`); else pruef(wo, art as Art, id);
  };
  const reihe = (wo: string, z: S.Ereignis['zeit']) => { if (z.von && z.bis && z.von.j > z.bis.j) fehler.push(`${wo}: Ende liegt vor dem Anfang`); };

  for (const o of roh.orte) pruef(`Ort ${o.id}`, 'region', o.region);
  for (const e of roh.epochen) pruef(`Epoche ${e.id}`, 'quelle', e.quellen);
  for (const e of roh.ereignisse) {
    const w = `Ereignis ${e.id}`; reihe(w, e.zeit);
    pruef(w, 'region', e.regionen); pruef(w, 'ort', e.orte); pruef(w, 'person', e.personen); pruef(w, 'reich', e.reiche); pruef(w, 'quelle', e.quellen);
    if (e.gewicht === 1 && (!e.vorgeschichte || !e.verlauf || !e.langfristig || !e.ursachen.length)) fehler.push(`${w}: Schlüsselereignisse brauchen Vorgeschichte, Ursachen, Verlauf und langfristige Wirkung`);
  }
  for (const p of roh.personen) { const w = `Person ${p.id}`; reihe(w, p.leben); pruef(w, 'region', p.regionen); pruef(w, 'ereignis', p.ereignisse); pruef(w, 'reich', p.reiche); pruef(w, 'quelle', p.quellen); }
  // Niemand handelt vor seiner Geburt oder nach seinem Tod.
  const lebt = new Map(roh.personen.map((p) => [p.id, p.leben]));
  for (const e of roh.ereignisse) for (const id of e.personen.concat(roh.personen.filter((p) => p.ereignisse.includes(e.id)).map((p) => p.id))) {
    const l = lebt.get(id), von = (e.zeit.von ?? e.zeit.bis)!.j, bis = e.zeit.offen ? 9999 : (e.zeit.bis ?? e.zeit.von)!.j;
    if (l && ((l.von && bis < l.von.j) || (l.bis && von > l.bis.j))) fehler.push(`Ereignis ${e.id}: ${id} lebte zu dieser Zeit nicht`);
  }
  for (const r of roh.reiche) { const w = `Reich ${r.id}`; reihe(w, r.zeit); pruef(w, 'region', r.regionen); pruef(w, 'quelle', r.quellen); for (const h of r.herrscher) { reihe(`${w}, ${h.name}`, h.zeit); pruef(w, 'person', h.person); } }
  for (const k of roh.konflikte) { const w = `Konflikt ${k.id}`; pruef(w, 'region', k.regionen); pruef(w, 'person', k.personen); pruef(w, 'reich', k.reiche); pruef(w, 'quelle', k.quellen); for (const p of k.phasen) { reihe(w, p.zeit); pruef(w, 'ereignis', p.ereignis); } }
  for (const a of roh.alltag) for (const b of a.bilder) { pruef(`Alltag ${a.id}`, 'region', b.region); pruef(`Alltag ${a.id}`, 'quelle', b.quellen); }
  for (const t of roh.technik) { const w = `Technik ${t.id}`; pruef(w, 'region', t.regionen); pruef(w, 'person', t.personen); pruef(w, 'quelle', t.quellen); }
  for (const d of roh.dokumente) { const w = `Dokument ${d.id}`; pruef(w, 'region', d.regionen); pruef(w, 'ereignis', d.ereignisse); pruef(w, 'person', d.personen); pruef(w, 'quelle', d.quellen); }
  for (const g of roh.wege) { const w = `Weg ${g.id}`; pruef(w, 'region', g.regionen); pruef(w, 'quelle', g.quellen); for (const l of g.linien) for (const p of l) if (typeof p === 'string') pruef(w, 'ort', p); }
  for (const v of roh.vergleiche) { const w = `Vergleich ${v.id}`; link(w, v.linkA); link(w, v.linkB); pruef(w, 'quelle', v.quellen); }
  for (const z of roh.zusammenhaenge) {
    const w = `Zusammenhang ${z.id}`, k = satz(w, z.knoten); pruef(w, 'quelle', z.quellen);
    for (const n of z.knoten) { link(w, n.link); if (!z.kanten.some((e) => e.von === n.id || e.nach === n.id)) fehler.push(`${w}: Knoten „${n.id}“ ist nicht verbunden`); }
    for (const e of z.kanten) for (const id of [e.von, e.nach]) if (!k.has(id)) fehler.push(`${w}: Knoten „${id}“ gibt es nicht`);
  }
  for (const f of roh.fragen) { pruef(`Frage ${f.id}`, 'epoche', f.epoche); link(`Frage ${f.id}`, f.link); }
  for (const l of roh.lernpfade) for (const s of l.schritte) link(`Lernpfad ${l.id}`, s);
  if (fehler.length) throw new Error('Inhaltsfehler:\n' + fehler.join('\n'));

  // Verweise gelten in beide Richtungen: Ein Ereignis nennt eine Person, also nennt die Person auch das Ereignis.
  const beide = (eigene: string[], id: string, feld: 'personen' | 'reiche') => [...new Set([...eigene, ...roh.ereignisse.filter((e) => e[feld].includes(id)).map((e) => e.id)])];
  const personen = roh.personen.map((p) => ({ ...p, ereignisse: beide(p.ereignisse, p.id, 'personen'), reiche: [...new Set([...p.reiche, ...roh.reiche.filter((r) => r.herrscher.some((h) => h.person === p.id)).map((r) => r.id)])] }));
  const ereignisse = roh.ereignisse.map((e) => ({ ...e, personen: [...new Set([...e.personen, ...roh.personen.filter((p) => p.ereignisse.includes(e.id)).map((p) => p.id)])] }));
  return { ...roh, personen, ereignisse };
}
export type Alles = ReturnType<typeof loadAll>;
