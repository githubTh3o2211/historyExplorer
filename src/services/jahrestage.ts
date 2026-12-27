import type { EreignisKurz, PersonKurz } from '../content/schema.ts';
import { achse, type Punkt } from '../zeit/datum.ts';

export interface Jahrestag { link: string; titel: string; /** „Ereignis“, „geboren“ oder „gestorben“ */ was: 'ereignis' | 'geboren' | 'gestorben'; punkt: Punkt; jahre: number }
/** Tage aus der Geschichte: heute, im selben Monat und runde Jahrestage des laufenden Jahres. Gezählt wird ohne ein Jahr 0. */
export function jahrestage(ereignisse: EreignisKurz[], personen: PersonKurz[], heute: Date) {
  const j = heute.getFullYear(), m = heute.getMonth() + 1, t = heute.getDate(), alle: Jahrestag[] = [];
  const dazu = (link: string, titel: string, was: Jahrestag['was'], p?: Punkt) => { if (p && !p.um && ['tag', 'monat', 'jahr'].includes(p.genau)) alle.push({ link, titel, was, punkt: p, jahre: j - achse(p.j) }); };
  for (const e of ereignisse) dazu(`ereignis:${e.id}`, e.titel, 'ereignis', e.zeit.von);
  for (const p of personen) { dazu(`person:${p.id}`, p.name, 'geboren', p.leben.von); dazu(`person:${p.id}`, p.name, 'gestorben', p.leben.bis); }
  const gross = alle.filter((x) => x.jahre > 0), tagesgenau = gross.filter((x) => x.punkt.t && x.punkt.m === m);
  const rund = (n: number) => (n % 500 === 0 ? 4 : n % 100 === 0 ? 3 : n % 50 === 0 ? 2 : n % 25 === 0 ? 1 : 0);
  return {
    heute: tagesgenau.filter((x) => x.punkt.t === t),
    monat: tagesgenau.filter((x) => x.punkt.t !== t).sort((a, b) => a.punkt.t! - b.punkt.t!),
    rund: gross.filter((x) => rund(x.jahre)).sort((a, b) => rund(b.jahre) - rund(a.jahre) || b.jahre - a.jahre),
  };
}
