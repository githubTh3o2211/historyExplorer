import type { CSSProperties } from 'react';
import * as start from 'virtual:inhalte';
import { grenzen, zeitText, type Zeit } from '../zeit/datum.ts';
import type { Art } from './schema.ts';

export { alltag, dokumente, epochen, ereignisse, kartenJahre, konflikte, lernpfade, orte, personen, regionen, reiche, technik, vergleiche, wege, zusammenhaenge } from 'virtual:inhalte';
export { BELEG, FRAGEARTEN, THEMEN, TYPEN, WEGARTEN } from './schema.ts';

/** Datum, bis zu dem Angaben zu laufenden Ereignissen geprüft wurden */
export const DATENSTAND = '27. Dezember 2026';

const nach = <T extends { id: string }>(liste: T[]) => new Map(liste.map((e) => [e.id, e]));
export const ereignisNach = nach(start.ereignisse), personNach = nach(start.personen), reichNach = nach(start.reiche), ortNach = nach(start.orte), regionNach = nach(start.regionen), epocheNach = nach(start.epochen), wegNach = nach(start.wege), konfliktNach = nach(start.konflikte), dokumentNach = nach(start.dokumente), lernpfadNach = nach(start.lernpfade);

/** Jede Weltregion hat überall denselben Farbton: auf der Zeitleiste, in Listen und in der Zeitreise. */
const TOENE: Record<string, number> = { europa: 255, nordafrika: 72, subsahara: 48, vorderasien: 105, zentralasien: 122, suedasien: 22, ostasien: 0, suedostasien: 335, nordamerika: 150, mittelamerika: 170, suedamerika: 136, ozeanien: 212 };
export const ton = (region?: string) => (region && region in TOENE ? { '--ton': `oklch(var(--tonhell) 0.125 ${TOENE[region]})` } : {}) as CSSProperties;

export const GRUPPEN: { id: string; titel: string; regionen: string[] }[] = [
  { id: 'europa', titel: 'Europa', regionen: ['europa'] }, { id: 'vorderasien', titel: 'Vorder- und Zentralasien', regionen: ['vorderasien', 'zentralasien'] },
  { id: 'afrika', titel: 'Afrika', regionen: ['nordafrika', 'subsahara'] }, { id: 'suedasien', titel: 'Südasien', regionen: ['suedasien'] },
  { id: 'ostasien', titel: 'Ost- und Südostasien', regionen: ['ostasien', 'suedostasien'] }, { id: 'amerika', titel: 'Amerika', regionen: ['nordamerika', 'mittelamerika', 'suedamerika'] },
  { id: 'ozeanien', titel: 'Ozeanien', regionen: ['ozeanien'] },
];
export const gruppeVon = (region: string) => GRUPPEN.find((g) => g.regionen.includes(region)) ?? GRUPPEN[0];

export const ARTEN: Partial<Record<Art, { name: string; mehrzahl: string; pfad: string }>> = {
  ereignis: { name: 'Ereignis', mehrzahl: 'Ereignisse', pfad: '/ereignis/' }, person: { name: 'Person', mehrzahl: 'Persönlichkeiten', pfad: '/person/' }, reich: { name: 'Staat oder Reich', mehrzahl: 'Staaten und Reiche', pfad: '/reich/' },
  konflikt: { name: 'Konflikt', mehrzahl: 'Kriege und Konflikte', pfad: '/konflikt/' }, alltag: { name: 'Alltag', mehrzahl: 'Gesellschaft und Alltag', pfad: '/alltag/' }, technik: { name: 'Technik', mehrzahl: 'Wissenschaft und Technik', pfad: '/technik/' },
  dokument: { name: 'Quelle', mehrzahl: 'Quellen', pfad: '/quelle/' }, weg: { name: 'Weg auf der Karte', mehrzahl: 'Wege', pfad: '/karte?weg=' }, vergleich: { name: 'Vergleich', mehrzahl: 'Vergleiche', pfad: '/vergleich/' },
  zusammenhang: { name: 'Zusammenhang', mehrzahl: 'Zusammenhänge', pfad: '/zusammenhang/' }, epoche: { name: 'Epoche', mehrzahl: 'Epochen', pfad: '/epoche/' }, region: { name: 'Region', mehrzahl: 'Regionen', pfad: '/region/' }, ort: { name: 'Ort', mehrzahl: 'Orte', pfad: '/karte?ort=' },
};

export interface Eintrag { art: Art; id: string; titel: string; kurz: string; url: string; zeit?: Zeit; regionen: string[] }
const liste: Eintrag[] = [];
const auf = (art: Art, eintraege: { id: string; titel?: string; name?: string; kurz?: string; rolle?: string; urheber?: string; zeit?: Zeit; leben?: Zeit; regionen?: string[] }[]) => {
  for (const e of eintraege) liste.push({ art, id: e.id, titel: e.titel ?? e.name!, kurz: e.kurz ?? e.rolle ?? e.urheber ?? '', url: ARTEN[art]!.pfad + e.id, zeit: e.zeit ?? e.leben, regionen: e.regionen ?? [] });
};
auf('ereignis', start.ereignisse); auf('person', start.personen); auf('reich', start.reiche); auf('konflikt', start.konflikte); auf('alltag', start.alltag); auf('technik', start.technik); auf('dokument', start.dokumente);
auf('weg', start.wege); auf('vergleich', start.vergleiche); auf('zusammenhang', start.zusammenhaenge); auf('epoche', start.epochen);
auf('region', start.regionen); auf('ort', start.orte.map((o) => ({ ...o, zeit: undefined, regionen: [o.region] })));
/** Alle verlinkbaren Einträge in einer Liste */
export const eintraege: readonly Eintrag[] = liste;
const index = new Map(liste.map((e) => [`${e.art}:${e.id}`, e]));

/** Löst „art:id“ auf. Quiz und Quelle haben eigene Seiten. */
export function verweis(link: string): Eintrag | undefined {
  const [art, id] = link.split(':');
  if (art === 'quiz') return { art: 'quiz', id, titel: id === 'alle' ? 'Quiz über alle Epochen' : `Quiz: ${epocheNach.get(id)?.titel ?? id}`, kurz: 'Prüfe, was du behalten hast.', url: `/quiz/${id}`, regionen: [] };
  if (art === 'quelle') return { art: 'quelle', id, titel: 'Eintrag im Quellenverzeichnis', kurz: '', url: `/literatur#${id}`, regionen: [] };
  return index.get(link);
}

export const zeitVon = (e: { zeit?: Zeit }) => (e.zeit ? grenzen(e.zeit) : undefined);
export const nachZeit = <T extends { zeit?: Zeit; leben?: Zeit }>(a: T, b: T) => { const x = a.zeit ?? a.leben, y = b.zeit ?? b.leben; return (x ? grenzen(x)[0] : Infinity) - (y ? grenzen(y)[0] : Infinity); };
/** Epoche, in der ein Zeitpunkt auf der Achse liegt */
export const epocheBei = (a: number) => start.epochen.find((e) => { const [x, y] = grenzen(e.zeit); return a >= x && a < y; }) ?? (a < 0 ? start.epochen[0] : start.epochen.at(-1)!);
export const regionenText = (ids: string[]) => ids.map((r) => regionNach.get(r)!.titel).join(', ');
export const zeitUndOrt = (e: Pick<Eintrag, 'zeit' | 'regionen'>) => [e.zeit && zeitText(e.zeit), e.regionen.length > 4 ? 'weltweit' : regionenText(e.regionen)].filter(Boolean).join(', ');

/** Kartenstand für ein Jahr: der letzte, der nicht später liegt. Vor dem ersten gibt es keinen früheren. */
export const kartenstand = (jahr: number) => start.kartenJahre.findLast((j) => j <= jahr) ?? start.kartenJahre[0];
