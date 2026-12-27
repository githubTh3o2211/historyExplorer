import { THEMEN, TYPEN, eintraege, ereignisNach, ortNach, personNach, reichNach, regionenText } from '../content';
import { Suche, type Quelltext } from './suche';

let suche: Suche | undefined;
/** Der Index entsteht erst bei der ersten Suche. */
export const holeSuche = () => (suche ??= new Suche(eintraege.map((e): Quelltext => {
  const felder: [number, string][] = [[6, e.titel], [1.6, e.kurz], [0.8, regionenText(e.regionen)]];
  if (e.art === 'ereignis') { const x = ereignisNach.get(e.id)!; felder.push([2, x.orte.map((o) => ortNach.get(o)!.name).join(' ')], [1.5, x.personen.map((p) => personNach.get(p)!.name).join(' ')], [0.7, `${TYPEN[x.typ]} ${x.themen.map((t) => THEMEN[t]).join(' ')}`]); }
  if (e.art === 'person') { const x = personNach.get(e.id)!; felder.push([5, x.auch.join(' ')], [1.5, x.rolle]); }
  if (e.art === 'reich') { const x = reichNach.get(e.id)!; felder.push([5, x.auch.join(' ')], [1.4, `${x.hauptstadt} ${x.herrscher.map((h) => h.name).join(' ')}`]); }
  return { eintrag: e, felder };
})));
