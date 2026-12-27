import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { Koerper, Liste, Quellen, Regionen, SeitenKopf, EpocheLink, useTitel } from '../components/Bausteine';
import { Prosa } from '../components/Text';
import { ereignisse, konflikte, kartenJahre, nachZeit, personen, reichNach, verweis } from '../content';
import { useVoll } from '../content/voll';
import { standText } from '../karte/Buehne';
import { Weltkarte } from '../karte/Weltkarte';
import { achse, grenzen, jahrText, jahrVon, sicherheit, zeitText } from '../zeit/datum';

export default function Reich() {
  const { id = '' } = useParams();
  return reichNach.has(id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const r = useVoll('reiche').find((x) => x.id === id)!, [a, b] = grenzen(r.zeit), jahre = kartenJahre.filter((j) => achse(j) >= a - 5 && achse(j) < b);
  const [jahr, setJahr] = useState(r.karteJahr ?? jahre[Math.floor(jahre.length / 2)] ?? jahrVon(a));
  useTitel(r.name); useGesehen(`reich:${id}`);
  const eigene = ereignisse.filter((e) => e.reiche.includes(id)).sort(nachZeit), kriege = konflikte.filter((k) => k.reiche.includes(id)), leute = personen.filter((p) => p.reiche.includes(id));
  const herrscher = [...r.herrscher].sort((x, y) => grenzen(x.zeit)[0] - grenzen(y.zeit)[0]);
  return (
    <article className="seite">
      <SeitenKopf pfad={<><Regionen ids={r.regionen.slice(0, 2)} /> · <EpocheLink zeit={r.zeit} /></>} region={r.regionen[0]} titel={r.name} kurz={r.kurz} daten={[
        ['Zeit', <><strong>{zeitText(r.zeit)}</strong>{(r.datierung || sicherheit(r.zeit)) && <small className="leise"> {r.datierung ?? sicherheit(r.zeit)}</small>}</>], ['Hauptstadt', r.hauptstadt], ['Auch genannt', r.auch.join(', ')], ['Regionen', r.regionen.length > 2 && <Regionen ids={r.regionen} />],
      ]}><div className="reihe"><Link className="knopf" to={`/zeitreise?jahr=${jahr}`}>Zeitreise ins Jahr {jahrText(jahr)}</Link><Link className="knopf" to={`/zeitleiste?reich=${id}`}>Herrscher auf der Zeitleiste</Link></div></SeitenKopf>
      {r.karte.length > 0 && <figure className="kartenbild">
        <Weltkarte jahr={jahr} hoehe="clamp(17rem, 46vh, 27rem)" hervor={r.karte} beschreibung={`Ausdehnung um ${jahrText(jahr)}: ${r.ausdehnung}`} />
        <figcaption>{jahre.length > 1 && <span className="reihe eng" role="group" aria-label="Kartenjahr">{jahre.map((j) => <button key={j} type="button" className="knopf klein" aria-pressed={j === jahr} onClick={() => setJahr(j)}>{jahrText(j)}</button>)}</span>}{standText(jahr)}{jahr < 1815 && ' Grenzen sind ungefähr.'}</figcaption>
      </figure>}
      <Koerper teile={[
        { id: 'entwicklung', titel: 'Entstehung und Entwicklung', inhalt: <Prosa>{r.entwicklung}</Prosa> }, { id: 'herrschaft', titel: 'Herrschaft', inhalt: <Prosa>{r.herrschaft}</Prosa> },
        herrscher.length > 0 && { id: 'herrscher', titel: 'Herrscherinnen und Herrscher', ab: 2, inhalt: <table className="tabelle"><thead><tr><th scope="col">Name</th><th scope="col">Regierungszeit</th></tr></thead><tbody>{herrscher.map((h) => <tr key={h.name + h.zeit.von?.j}><td>{h.person ? <Link to={`/person/${h.person}`}>{h.name}</Link> : h.name}</td><td>{zeitText(h.zeit)}</td></tr>)}</tbody></table> },
        { id: 'ausdehnung', titel: 'Ausdehnung', inhalt: <Prosa>{r.ausdehnung}</Prosa> }, { id: 'wirtschaft', titel: 'Wirtschaft', ab: 2, inhalt: <Prosa>{r.wirtschaft}</Prosa> }, { id: 'gesellschaft', titel: 'Gesellschaft', inhalt: <Prosa>{r.gesellschaft}</Prosa> },
        { id: 'religion', titel: 'Religion', ab: 2, inhalt: <Prosa>{r.religion}</Prosa> }, { id: 'militaer', titel: 'Militär', ab: 2, inhalt: <Prosa>{r.militaer}</Prosa> }, { id: 'kultur', titel: 'Kultur', inhalt: <Prosa>{r.kultur}</Prosa> },
        { id: 'niedergang', titel: 'Niedergang oder Wandel', inhalt: <Prosa>{r.niedergang}</Prosa> }, { id: 'nachwirkung', titel: 'Was blieb', inhalt: <Prosa>{r.nachwirkung}</Prosa> },
        eigene.length > 0 && { id: 'ereignisse', titel: 'Wichtige Ereignisse', inhalt: <Liste eintraege={eigene.map((e) => verweis(`ereignis:${e.id}`)!)} kurz={false} /> },
        leute.length + kriege.length > 0 && { id: 'mehr', titel: 'Menschen und Konflikte', ab: 2, inhalt: <Liste eintraege={[...leute.map((p) => verweis(`person:${p.id}`)!), ...kriege.map((k) => verweis(`konflikt:${k.id}`)!)]} kurz={false} /> },
        { id: 'quellen', titel: 'Quellen', ab: 3, inhalt: <Quellen ids={r.quellen} schluessel={`reich:${id}`} /> },
      ]} />
    </article>
  );
}
