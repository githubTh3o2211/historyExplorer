import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { aendere, GRADE, useFortschritt } from '../app/store';
import { BELEG, epocheBei, eintraege, gruppeVon, nachZeit, regionNach, ton, verweis, zeitUndOrt, type Eintrag } from '../content';
import type { Einordnung, Grad } from '../content/schema';
import { useQuellen } from '../content/voll';
import { grenzen, jahrVon, jahrText, type Zeit } from '../zeit/datum';
import { Inline } from './Text';

export const useTitel = (t: string) => useEffect(() => { document.title = t === 'History Explorer' ? t : `${t} | History Explorer`; }, [t]);

/** Aufklappbarer Abschnitt. Die Lernstufe versteckt nichts, sie bestimmt nur, was schon offen ist. */
export function Teil({ id, titel, ab = 1, children }: { id: string; titel: string; ab?: Grad; children: ReactNode }) {
  const { grad } = useFortschritt(), [offen, setOffen] = useState(grad >= ab);
  useEffect(() => setOffen(grad >= ab), [grad, ab]);
  return <details className="teil" id={id} open={offen} onToggle={(e) => setOffen(e.currentTarget.open)}><summary><h2>{titel}</h2></summary>{children}</details>;
}
export interface Abschnitt { id: string; titel: string; ab?: Grad; inhalt: ReactNode }
export function Koerper({ teile, neben }: { teile: (Abschnitt | false | undefined | '')[]; neben?: ReactNode }) {
  const da = teile.filter((t) => !!t) as Abschnitt[], { grad } = useFortschritt();
  return (
    <div className="thema-koerper">
      <nav className="inhalt" aria-label="Auf dieser Seite">
        {da.map((t) => <a key={t.id} href={`#${t.id}`} onClick={() => { const d = document.getElementById(t.id); if (d instanceof HTMLDetailsElement) d.open = true; }}>{t.titel}</a>)}
        <StufenWahl grad={grad} />
      </nav>
      <div>{da.map((t) => <Teil key={t.id} {...t}>{t.inhalt}</Teil>)}{neben}</div>
    </div>
  );
}
export const StufenWahl = ({ grad }: { grad: Grad }) => (
  <label className="stufenwahl">Lernstufe
    <select value={grad} onChange={(e) => aendere({ grad: Number(e.target.value) as Grad })}>{([1, 2, 3] as const).map((g) => <option key={g} value={g}>{GRADE[g]}</option>)}</select>
  </label>
);
export function SeitenKopf({ pfad, region, titel, kurz, daten, children }: { pfad: ReactNode; region?: string; titel: string; kurz: string; daten?: [string, ReactNode][]; children?: ReactNode }) {
  return (
    <header className="thema-kopf" style={ton(region)}>
      <div><div className="pfad"><span>{pfad}</span></div><h1>{titel}</h1><p className="vorspann"><Inline>{kurz}</Inline></p>{children}</div>
      {daten && <dl className="fakten">{daten.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
    </header>
  );
}
export const Regionen = ({ ids }: { ids: string[] }) => ids.map((r, i) => <span key={r}>{i > 0 && ', '}<Link to={`/region/${r}`}>{regionNach.get(r)!.titel}</Link></span>);
export const EpocheLink = ({ zeit }: { zeit: Zeit }) => { const e = epocheBei(grenzen(zeit)[0]); return <Link to={`/epoche/${e.id}`}>{e.titel}</Link>; };
export const Links = ({ ziele }: { ziele: string[] }) => ziele.map(verweis).filter((v) => !!v).map((v, i) => <span key={v.url}>{i > 0 && ', '}<Link to={v.url}>{v.titel}</Link></span>);

export const ListenEintrag = ({ e, kurz = true, meta }: { e: Eintrag; kurz?: boolean; meta?: ReactNode }) => (
  <li><Link to={e.url} style={ton(e.regionen[0])}><span><strong>{e.titel}</strong><small>{meta ?? zeitUndOrt(e)}</small>{kurz && <span>{e.kurz}</span>}</span></Link></li>
);
export const Liste = ({ eintraege, kurz }: { eintraege: Eintrag[]; kurz?: boolean }) => <ul className="themenliste">{eintraege.map((e) => <ListenEintrag key={e.art + e.id} e={e} kurz={kurz} />)}</ul>;
export const Verweise = ({ ziele, kurz }: { ziele: string[]; kurz?: boolean }) => <Liste eintraege={ziele.map(verweis).filter((v) => !!v)} kurz={kurz} />;

const ZEICHEN: Record<Einordnung['art'], ReactNode> = {
  gesichert: <circle cx="8" cy="8" r="6" fill="var(--gruen)" />,
  deutung: <><circle cx="8" cy="8" r="6" fill="none" stroke="var(--akzent)" strokeWidth="2" /><path d="M8 2a6 6 0 0 1 0 12z" fill="var(--akzent)" /></>,
  umstritten: <><circle cx="8" cy="8" r="6" fill="none" stroke="var(--rot)" strokeWidth="2" strokeDasharray="3 2.2" /></>,
};
const ERKLAERT: Record<Einordnung['art'], string> = { gesichert: 'durch Quellen gut belegt', deutung: 'gut begründet, aber auslegungsbedürftig', umstritten: 'in der Forschung verschieden beurteilt' };
export const EinordnungListe = ({ liste }: { liste: Einordnung[] }) => (
  <ul className="status">{[...liste].sort((a, b) => Object.keys(BELEG).indexOf(a.art) - Object.keys(BELEG).indexOf(b.art)).map((e, i) => (
    <li key={i}><span className="marke-status" title={ERKLAERT[e.art]}><svg viewBox="0 0 16 16" aria-hidden="true">{ZEICHEN[e.art]}</svg>{BELEG[e.art]}</span><span className="lese"><Inline>{e.text}</Inline></span></li>
  ))}</ul>
);

const ABGLEICH = { ja: 'Die Jahreszahlen dieses Eintrags wurden auf mindestens einer dieser Seiten wiedergefunden', teilweise: 'Ein Teil der Jahreszahlen dieses Eintrags wurde auf diesen Seiten wiedergefunden', nein: 'Die Jahreszahlen dieses Eintrags wurden auf den geprüften Seiten nicht wörtlich wiedergefunden', offen: 'Für diesen Eintrag war kein automatischer Abgleich der Jahreszahlen möglich' };
const datum = (d: string) => d.split('-').reverse().map(Number).join('.');
function QuellenInnen({ ids, schluessel }: { ids: string[]; schluessel?: string }) {
  const { nach, belege } = useQuellen(), s = schluessel ? belege.stand[schluessel] : undefined;
  return (
    <>
      <ul className="quellen">{[...new Set(ids)].map((id) => { const q = nach.get(id)!; return <li key={id}><a href={q.url} target="_blank" rel="noreferrer">{q.titel}</a> <small>{[q.autor, q.verlag, q.jahr].filter(Boolean).join(', ')}{q.hinweis && `. ${q.hinweis}`}</small></li>; })}</ul>
      {s && <p className="leise abgleich">{ABGLEICH[s]} (automatischer Abgleich vom {datum(belege.geprueft)}).</p>}
      <p className="leise abgleich">Die Links führen ins Internet und werden erst beim Anklicken geöffnet.</p>
    </>
  );
}
export const Quellen = (p: { ids: string[]; schluessel?: string }) => <Suspense fallback={<p role="status">Quellen werden geladen …</p>}><QuellenInnen {...p} /></Suspense>;

/** Wie weit „gleichzeitig“ reicht: Je älter die Zeit, desto dünner die Überlieferung und desto größer das Fenster. */
export const naehe = (a: number) => (a < 500 ? 40 : a < 1400 ? 25 : a < 1800 ? 12 : a < 1900 ? 6 : 2);
/** Ereignisse aus anderen Weltteilen, die zeitlich am nächsten liegen */
export function gleichzeitig(zeit: Zeit, regionen: string[], ohne?: string, max = 6) {
  const [von, bis] = grenzen(zeit), n = naehe(von) * 1.5, gruppen = new Set(regionen.map((r) => gruppeVon(r).id)), je = new Map<string, number>();
  const abstand = (e: Eintrag) => { const [a, b] = grenzen(e.zeit!); return a <= bis && b >= von ? Math.abs(a - von) / 20 : Math.min(Math.abs(a - bis), Math.abs(b - von)); };
  return eintraege.filter((e) => e.art === 'ereignis' && e.id !== ohne && !e.regionen.some((r) => gruppen.has(gruppeVon(r).id)) && abstand(e) <= n).sort((a, b) => abstand(a) - abstand(b))
    .filter((e) => { const g = gruppeVon(e.regionen[0]).id, k = je.get(g) ?? 0; je.set(g, k + 1); return k < 2; }).slice(0, max).sort(nachZeit);
}
export const zurZeitreise = (z: Zeit) => `/zeitreise?jahr=${jahrVon(grenzen(z)[0])}`;
export const AufKarte = ({ zeit, name }: { zeit: Zeit; name?: string }) => <Link className="knopf" to={zurZeitreise(zeit)}>{name ?? `Die Welt im Jahr ${jahrText(jahrVon(grenzen(zeit)[0]))}`}</Link>;
/** Zeitleiste rund um einen Zeitraum */
export function aufZeitleiste(z: Zeit) { const [a, b] = grenzen(z), l = Math.max((b - a) * 0.6, naehe(a) * 2); return `/zeitleiste?von=${Math.round(a - l)}&bis=${Math.round(b + l)}`; }
