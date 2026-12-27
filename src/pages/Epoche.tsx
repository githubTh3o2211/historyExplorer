import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { Liste, Quellen, SeitenKopf, useTitel } from '../components/Bausteine';
import { Prosa } from '../components/Text';
import { GRUPPEN, epocheNach, epochen, ereignisse, nachZeit, personen, reiche, ton, verweis } from '../content';
import { beruehrt, grenzen, jahrText, jahrVon, zeitText } from '../zeit/datum';

export default function Epoche() {
  const { id = '' } = useParams(), e = epocheNach.get(id);
  useTitel(e?.titel ?? 'Nicht gefunden');
  if (!e) return <NichtGefunden />;
  const [a, b] = grenzen(e.zeit), i = epochen.indexOf(e), drin = ereignisse.filter((x) => { const s = grenzen(x.zeit)[0]; return s >= a && s < b; }).sort(nachZeit), leute = personen.filter((p) => { const [u, v] = grenzen(p.leben), m = Math.min(v, u + 45); return m >= a && m < b; }), staaten = reiche.filter((r) => beruehrt(r.zeit, a + 1, b - 1)), jahr = jahrVon((a + b) / 2);
  return (
    <article className="seite">
      <SeitenKopf pfad={`Epoche ${i + 1} von ${epochen.length}`} titel={e.titel} kurz={e.kurz} daten={[['Zeitraum', <strong>{zeitText(e.zeit)}</strong>], ['Einträge', `${drin.length} Ereignisse, ${leute.length} Personen, ${staaten.length} Staaten und Reiche`]]}>
        <div className="reihe"><Link className="knopf haupt" to={`/zeitleiste?von=${a}&bis=${b}`}>Auf der Zeitleiste</Link><Link className="knopf" to={`/zeitreise?jahr=${jahr}`}>Die Welt im Jahr {jahrText(jahr)}</Link><Link className="knopf" to={`/quiz/${id}`}>Quiz zur Epoche</Link></div>
      </SeitenKopf>
      <div className="zweispaltig"><section><h2>Überblick</h2><Prosa>{e.text}</Prosa></section><section><h2>Wo die Einteilung nicht passt</h2><Prosa>{e.grenze}</Prosa></section></div>
      <section className="block"><h2>Prägende Ereignisse</h2><Liste eintraege={drin.filter((x) => x.gewicht === 1).map((x) => verweis(`ereignis:${x.id}`)!)} /></section>
      <section className="block"><h2>Alle Ereignisse nach Weltteilen</h2><div className="weltteile">{GRUPPEN.map((g) => { const l = drin.filter((x) => x.regionen.some((r) => g.regionen.includes(r))); return <section key={g.id} style={ton(g.regionen[0])}><h3>{g.titel}</h3>{l.length ? <ul className="ereignisliste">{l.map((x) => <li key={x.id}><small>{zeitText(x.zeit)}</small><Link to={`/ereignis/${x.id}`}>{x.titel}</Link></li>)}</ul> : <p className="leise">Hier hat die Sammlung noch eine Lücke.</p>}</section>; })}</div></section>
      {leute.length > 0 && <section className="block"><h2>Persönlichkeiten</h2><Liste eintraege={leute.map((p) => verweis(`person:${p.id}`)!)} kurz={false} /></section>}
      <section className="block"><h2>Staaten und Reiche</h2><Liste eintraege={staaten.map((r) => verweis(`reich:${r.id}`)!)} kurz={false} /></section>
      <section className="block schmal"><h2>Quellen</h2><Quellen ids={e.quellen} /></section>
      <nav className="weiter" aria-label="Epochen">{epochen[i - 1] && <Link to={`/epoche/${epochen[i - 1].id}`}><small>Davor</small>{epochen[i - 1].titel}</Link>}{epochen[i + 1] && <Link className="rechts" to={`/epoche/${epochen[i + 1].id}`}><small>Danach</small>{epochen[i + 1].titel}</Link>}</nav>
    </article>
  );
}
