import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Liste, ListenEintrag, useTitel } from '../components/Bausteine';
import { ARTEN, THEMEN, TYPEN, dokumentNach, eintraege, epochen, ereignisNach, nachZeit, personNach, regionen, zeitUndOrt, type Eintrag } from '../content';
import { beruehrt, grenzen, zeitText } from '../zeit/datum';
import { normal } from '../services/suche';

export type ListenArt = 'ereignis' | 'person' | 'reich' | 'konflikt' | 'alltag' | 'technik' | 'dokument' | 'vergleich' | 'zusammenhang';
const TEXT: Record<ListenArt, [titel: string, text: string]> = {
  ereignis: ['Ereignisse', 'Wendepunkte aus allen Weltregionen, jeweils mit Vorgeschichte, Ursachen, Folgen und dem Stand der Forschung.'], person: ['Persönlichkeiten', 'Menschen, die Geschichte prägten, mit ihren Entscheidungen und dem, was bis heute umstritten ist.'],
  reich: ['Staaten und Reiche', 'Wie Herrschaft funktionierte, wovon die Menschen lebten und warum große Reiche zerfielen.'], konflikt: ['Kriege und Konflikte', 'Ursachen, Interessen und Folgen, und was Krieg für die Menschen bedeutete.'],
  alltag: ['Gesellschaft und Alltag', 'Wohnen, essen, arbeiten, lernen: dieselbe Frage an verschiedene Jahrhunderte und Regionen.'], technik: ['Wissenschaft und Technik', 'Erfindungen und Erkenntnisse, ihre Wege um die Welt und ihre Schattenseiten.'],
  dokument: ['Quellen', 'Briefe, Gesetze, Inschriften und Berichte aus der Zeit selbst. Mit Fragen, um sie selbst zu untersuchen.'], vergleich: ['Vergleiche', 'Zwei Fälle, dieselben Fragen. So wird sichtbar, was besonders war und was nicht.'], zusammenhang: ['Ursache und Wirkung', 'Schaubilder, die zeigen, wie eines zum anderen führte. Klicke dich durch die Kette.'],
};
export default function Verzeichnis({ art }: { art: ListenArt }) {
  const [titel, text] = TEXT[art], [p, setP] = useSearchParams(), q = p.get('q') ?? '', epoche = p.get('epoche') ?? '', region = p.get('region') ?? '', thema = p.get('thema') ?? '', typ = p.get('typ') ?? '';
  useTitel(titel);
  const alle = useMemo(() => eintraege.filter((e) => e.art === art).sort((a, b) => (art === 'reich' ? a.titel.localeCompare(b.titel, 'de') : nachZeit(a, b))), [art]), mitZeit = alle.some((e) => e.zeit), themen = (e: Eintrag): readonly string[] => ereignisNach.get(e.id)?.themen ?? personNach.get(e.id)?.themen ?? [];
  const liste = useMemo(() => { const w = normal(q), ep = epochen.find((x) => x.id === epoche); return alle.filter((e) => (!w || normal(`${e.titel} ${e.kurz}`).includes(w)) && (!region || e.regionen.includes(region)) && (!ep || (e.zeit && beruehrt(e.zeit, ...grenzen(ep.zeit)))) && (!thema || themen(e).includes(thema)) && (!typ || ereignisNach.get(e.id)?.typ === typ)); }, [alle, q, epoche, region, thema, typ]);
  const setze = (k: string, v: string) => setP((alt) => { const n = new URLSearchParams(alt); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true, preventScrollReset: true });
  const feld = (k: string, name: string, wert: string, o: [string, string][], leer: string) => <label>{name}<select value={wert} onChange={(e) => setze(k, e.target.value)}><option value="">{leer}</option>{o.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const meta = (e: Eintrag): ReactNode => art === 'person' ? `${personNach.get(e.id)!.rolle}, ${zeitText(e.zeit!)}` : art === 'dokument' ? `${dokumentNach.get(e.id)!.art}, ${zeitUndOrt(e)}` : zeitUndOrt(e);
  const gruppiert = art === 'ereignis' || art === 'person' || art === 'konflikt' || art === 'technik' || art === 'dokument';
  return (
    <div className="seite">
      <header className="seiten-kopf"><h1>{titel}</h1><p className="vorspann">{text}</p></header>
      {mitZeit && <div className="filter">
        <label>Suchen<input type="search" value={q} onChange={(e) => setze('q', e.target.value)} placeholder="Name oder Stichwort" /></label>
        {feld('epoche', 'Epoche', epoche, epochen.map((e) => [e.id, e.titel]), 'alle Epochen')}{feld('region', 'Region', region, regionen.map((r) => [r.id, r.titel]), 'alle Regionen')}
        {(art === 'ereignis' || art === 'person') && feld('thema', 'Thema', thema, Object.entries(THEMEN), 'alle Themen')}{art === 'ereignis' && feld('typ', 'Art', typ, Object.entries(TYPEN), 'alle Arten')}
      </div>}
      {mitZeit && <p role="status" className="leise">{liste.length} von {alle.length} {ARTEN[art]!.mehrzahl}</p>}
      {!liste.length ? <p className="leere-liste">Dazu gibt es keinen Eintrag. Nimm einen Filter zurück oder <Link to={`/suche?q=${encodeURIComponent(q)}`}>durchsuche alles</Link>.</p>
        : gruppiert && !q ? <div className="verzeichnis">{epochen.map((ep) => { const [a, b] = grenzen(ep.zeit), l = liste.filter((e) => { const [s, t] = grenzen(e.zeit!), x = art === 'person' ? Math.min(t, s + 45) : Math.max(a === grenzen(epochen[0].zeit)[0] ? a : s, s); return x >= a && x < b; }); return l.length > 0 && <section key={ep.id}><div><h2><Link to={`/epoche/${ep.id}`}>{ep.titel}</Link></h2><p className="leise">{zeitText(ep.zeit)}</p></div><ul className="themenliste">{l.map((e) => <ListenEintrag key={e.id} e={e} meta={meta(e)} />)}</ul></section>; })}</div>
        : <div className="block"><Liste eintraege={liste} /></div>}
    </div>
  );
}
