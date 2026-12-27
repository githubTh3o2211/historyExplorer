import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { Liste, SeitenKopf, useTitel } from '../components/Bausteine';
import { dokumente, epochen, ereignisse, konflikte, nachZeit, personen, regionNach, reiche, technik, verweis, wege } from '../content';
import { grenzen, zeitText, type Zeit } from '../zeit/datum';

export default function Region() {
  const { id = '' } = useParams(), r = regionNach.get(id);
  useTitel(r?.titel ?? 'Nicht gefunden');
  if (!r) return <NichtGefunden />;
  const hier = <T extends { id: string; regionen: string[]; zeit?: Zeit; leben?: Zeit }>(l: T[], art: string) => l.filter((x) => x.regionen.includes(id)).sort(nachZeit).map((x) => verweis(`${art}:${x.id}`)!), e = ereignisse.filter((x) => x.regionen.includes(id)).sort(nachZeit);
  const teile: [string, ReturnType<typeof hier>][] = [['Staaten und Reiche', hier(reiche, 'reich')], ['Persönlichkeiten', hier(personen, 'person')], ['Kriege und Konflikte', hier(konflikte, 'konflikt')], ['Wissenschaft und Technik', hier(technik, 'technik')], ['Quellen', hier(dokumente, 'dokument')], ['Wege auf der Karte', hier(wege, 'weg')]];
  return (
    <article className="seite">
      <SeitenKopf pfad="Region" region={id} titel={r.titel} kurz={r.kurz} daten={[['Ereignisse', String(e.length)], ...teile.map(([n, l]): [string, string | false] => [n, l.length > 0 && String(l.length)])]}><div className="reihe"><Link className="knopf haupt" to={`/zeitleiste?region=${id}`}>Auf der Zeitleiste</Link></div></SeitenKopf>
      <section className="block"><h2>Geschichte in acht Epochen</h2><ol className="epochenliste">{epochen.map((ep) => { const [a, b] = grenzen(ep.zeit), l = e.filter((x) => { const s = grenzen(x.zeit)[0]; return s >= a && s < b; }); return <li key={ep.id}><span className="jahre">{zeitText(ep.zeit)}</span><div><h3><Link to={`/epoche/${ep.id}`}>{ep.titel}</Link></h3>{l.length ? <ul className="ereignisliste">{l.map((x) => <li key={x.id}><small>{zeitText(x.zeit)}</small><Link to={`/ereignis/${x.id}`}>{x.titel}</Link></li>)}</ul> : <p className="leise">Für diese Zeit gibt es hier noch keinen Eintrag.</p>}</div></li>; })}</ol></section>
      {teile.map(([n, l]) => l.length > 0 && <section className="block" key={n}><h2>{n}</h2><Liste eintraege={l} /></section>)}
    </article>
  );
}
