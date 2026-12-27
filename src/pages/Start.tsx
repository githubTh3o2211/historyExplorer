import { Suspense, lazy, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useFortschritt } from '../app/store';
import { Liste, useTitel } from '../components/Bausteine';
import { JahrWahl } from '../components/JahrWahl';
import { SearchBox } from '../components/SearchBox';
import { epochen, ereignisse, lernpfade, personen, regionen, ton, verweis } from '../content';
import { jahrestage, type Jahrestag } from '../services/jahrestage';
import { MONATE, grenzen, jahrText, zeitText } from '../zeit/datum';

const Globus = lazy(() => import('../karte/Globus'));
const fragen: [string, string, string][] = [
  ['Was hatten Rom und China gemeinsam?', '/vergleich/rom-han', 'europa'], ['Wessen Pilgerreise ließ den Goldpreis sinken?', '/person/mansa-musa', 'subsahara'],
  ['Warum veränderte eine Seuche die Löhne?', '/ereignis/schwarzer-tod', 'zentralasien'], ['Wie wurde aus einem Attentat ein Weltkrieg?', '/zusammenhang/weg-erster-weltkrieg', 'europa'],
  ['Was wuchs vor 1492 nur in Amerika?', '/zusammenhang/kolumbischer-austausch', 'mittelamerika'], ['Wie kam Papier nach Europa?', '/technik/papier', 'ostasien'],
  ['Wer führte den Aufstand in Haiti an?', '/person/toussaint', 'mittelamerika'], ['Wie lebten Kinder vor 200 Jahren?', '/alltag/kindheit', 'suedasien'],
];
const WAS = { ereignis: '', geboren: ', geboren', gestorben: ', gestorben' };
const Tag = ({ t }: { t: Jahrestag }) => { const v = verweis(t.link)!; return <li><Link to={v.url} style={ton(v.regionen[0])}><span><strong>{t.titel}{WAS[t.was]}</strong><small>Vor {t.jahre} Jahren: {t.punkt.t ? `${t.punkt.t}. ${MONATE[t.punkt.m! - 1]} ` : ''}{jahrText(t.punkt.j)}</small></span></Link></li>; };

export default function Start() {
  useTitel('History Explorer');
  const [jahr, setJahr] = useState(1500), { gesehen, quiz } = useFortschritt(), navigate = useNavigate();
  const heute = useMemo(() => new Date(), []), tage = useMemo(() => jahrestage(ereignisse, personen, heute), [heute]);
  const tagNr = Math.floor(heute.getTime() / 864e5), personenHeute = [0, 1, 2].map((i) => personen[(tagNr * 3 + i * 17) % personen.length]);
  const zufall = () => { const offen = ereignisse.filter((e) => !gesehen[`ereignis:${e.id}`]), l = offen.length ? offen : ereignisse; navigate(`/ereignis/${l[Math.floor(Math.random() * l.length)].id}`); };
  const pfad = lernpfade.find((p) => p.schritte.some((s) => gesehen[s]) && p.schritte.some((s) => !gesehen[s])) ?? lernpfade[0], naechster = verweis(pfad.schritte.find((s) => !gesehen[s]) ?? pfad.schritte[0])!;
  const zuletzt = Object.entries(gesehen).sort((a, b) => b[1] - a[1]).map(([k]) => verweis(k)).filter((v) => !!v).slice(0, 3);
  const naheTage = [...tage.monat].sort((a, b) => Math.abs(a.punkt.t! - heute.getDate()) - Math.abs(b.punkt.t! - heute.getDate())).slice(0, 4);
  return (
    <>
      <section className="halle">
        <div className="halle-bild"><Suspense fallback={null}><Globus jahr={jahr} /></Suspense></div>
        <div className="halle-text">
          <h1>3000 Jahre, eine Welt.</h1>
          <p className="vorspann">Stell ein Jahr ein und sieh zu, wie sich die Erde verändert. Dann reise hin und finde heraus, was überall gleichzeitig geschah.</p>
          <div className="reise">
            <JahrWahl jahr={jahr} onJahr={setJahr} name="Reisejahr" />
            <div className="reihe"><Link className="knopf haupt" to={`/zeitreise?jahr=${jahr}`}>Ins Jahr {jahrText(jahr)} reisen</Link><button type="button" className="knopf" onClick={zufall}>Zufälliges Ereignis</button></div>
          </div>
          <SearchBox schwebend />
        </div>
      </section>

      <section className="abschnitt" aria-labelledby="h-epochen">
        <h2 id="h-epochen">Acht Epochen</h2>
        <ol className="epochenliste">
          {epochen.map((e) => { const [a, b] = grenzen(e.zeit), h = ereignisse.filter((x) => x.gewicht === 1 && grenzen(x.zeit)[0] >= a && grenzen(x.zeit)[0] < b), x = h[tagNr % h.length]; return (
            <li key={e.id}><span className="jahre">{zeitText(e.zeit)}</span><div><h3><Link to={`/epoche/${e.id}`}>{e.titel}</Link></h3><p>{e.kurz}</p>{x && <p className="leise">Zum Beispiel: <Link to={`/ereignis/${x.id}`}>{x.titel}</Link></p>}</div></li>
          ); })}
        </ol>
      </section>

      <section className="abschnitt" aria-labelledby="h-tage">
        <h2 id="h-tage">{tage.heute.length ? 'Heute vor vielen Jahren' : `Es geschah im ${MONATE[heute.getMonth()]}`}</h2>
        {tage.heute.length > 0 && <ul className="themenliste">{tage.heute.map((t) => <Tag key={t.link + t.was} t={t} />)}</ul>}
        {!tage.heute.length && naheTage.length > 0 && <ul className="themenliste">{naheTage.map((t) => <Tag key={t.link + t.was} t={t} />)}</ul>}
        {tage.rund.length > 0 && <><h3>Runde Jahrestage {heute.getFullYear()}</h3><ul className="themenliste">{tage.rund.slice(0, 6).map((t) => <Tag key={t.link + t.was} t={t} />)}</ul></>}
      </section>

      <section className="abschnitt" aria-labelledby="h-regionen"><h2 id="h-regionen">Zwölf Regionen, ein Spektrum</h2><p className="vorspann">Jede Region hat ihre Farbe. Du findest sie auf der Zeitleiste und in allen Listen wieder.</p></section>
      <ul className="spektrum" style={{ marginTop: '1.8rem' }}>{regionen.map((r) => <li key={r.id}><Link to={`/region/${r.id}`} style={ton(r.id)}><span>{r.titel}</span></Link></li>)}</ul>

      <section className="abschnitt" aria-labelledby="h-fragen"><h2 id="h-fragen">Finde es selbst heraus</h2><ul className="fragenliste">{fragen.map(([f, to, r]) => <li key={to}><Link to={to} style={ton(r)}>{f}</Link></li>)}</ul></section>

      <section className="abschnitt" aria-labelledby="h-personen"><h2 id="h-personen">Menschen des Tages</h2><Liste eintraege={personenHeute.map((p) => verweis(`person:${p.id}`)!)} /><p><Link to="/personen">Alle {personen.length} Persönlichkeiten</Link></p></section>

      <section className="abschnitt" aria-labelledby="h-stand">
        <h2 id="h-stand">{zuletzt.length ? 'Hier geht es weiter' : 'Dein erster Lernpfad'}</h2>
        <div className="stand">
          <div><label htmlFor="stand">{ereignisse.filter((e) => gesehen[`ereignis:${e.id}`]).length} von {ereignisse.length} Ereignissen angesehen, {Object.keys(quiz).length} von {epochen.length + 1} Quizrunden abgeschlossen</label><progress id="stand" value={ereignisse.filter((e) => gesehen[`ereignis:${e.id}`]).length} max={ereignisse.length} /></div>
          <p>Lernpfad „{pfad.titel}“, als Nächstes: <Link to={naechster.url}>{naechster.titel}</Link></p>
          <div className="reihe"><Link className="knopf haupt" to={naechster.url}>{zuletzt.length ? 'Weiterlernen' : 'Loslegen'}</Link><Link className="knopf" to="/lernen">Alle Lernpfade und Quizrunden</Link></div>
        </div>
        {zuletzt.length > 0 && <><h3>Zuletzt angesehen</h3><Liste eintraege={zuletzt} kurz={false} /></>}
      </section>
    </>
  );
}
