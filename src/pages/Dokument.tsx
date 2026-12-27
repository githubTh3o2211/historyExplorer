import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { AufKarte, Koerper, Links, Quellen, Regionen, SeitenKopf, useTitel } from '../components/Bausteine';
import { Prosa } from '../components/Text';
import { dokumentNach } from '../content';
import { useVoll } from '../content/voll';
import { sicherheit, zeitText } from '../zeit/datum';

export default function Dokument() {
  const { id = '' } = useParams();
  return dokumentNach.has(id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const d = useVoll('dokumente').find((x) => x.id === id)!;
  useTitel(d.titel); useGesehen(`dokument:${id}`);
  return (
    <article className="seite">
      <SeitenKopf pfad={<><Link to="/quellen">Quellen</Link> · {d.art}</>} region={d.regionen[0]} titel={d.titel} kurz={`${d.gattung === 'primaer' ? 'Primärquelle' : 'Sekundärquelle'}: ${d.art}, ${zeitText(d.zeit)}.`} daten={[
        ['Entstanden', <><strong>{zeitText(d.zeit)}</strong>{(d.datierung || sicherheit(d.zeit)) && <small className="leise"> {d.datierung ?? sicherheit(d.zeit)}</small>}</>], ['Urheber', d.urheber], ['Gerichtet an', d.adressat], ['Sprache', d.sprache], ['Aufbewahrt', d.ort], ['Region', <Regionen ids={d.regionen} />],
        ['Ereignisse', d.ereignisse.length > 0 && <Links ziele={d.ereignisse.map((e) => `ereignis:${e}`)} />], ['Personen', d.personen.length > 0 && <Links ziele={d.personen.map((p) => `person:${p}`)} />],
      ]}><div className="reihe"><AufKarte zeit={d.zeit} /></div></SeitenKopf>
      {d.auszug && <figure className="auszug"><blockquote>{d.auszug.text.split('\n').filter(Boolean).map((z, i) => <p key={i}>{z}</p>)}</blockquote><figcaption><strong>{d.auszug.stelle}</strong><span>{d.auszug.bearbeitung}</span></figcaption></figure>}
      <Koerper teile={[
        { id: 'fragen', titel: 'Selbst untersuchen', inhalt: <ol className="untersuchen">{d.fragen.map((f, i) => <li key={i}><p>{f.frage}</p><details><summary>Hinweis zeigen</summary><p>{f.hinweis}</p></details></li>)}</ol> },
        { id: 'kontext', titel: 'Entstehung', inhalt: <Prosa>{d.kontext}</Prosa> }, { id: 'intention', titel: 'Absicht', inhalt: <Prosa>{d.intention}</Prosa> }, { id: 'perspektive', titel: 'Perspektive', inhalt: <Prosa>{d.perspektive}</Prosa> },
        { id: 'ueberlieferung', titel: 'Überlieferung', ab: 2, inhalt: <Prosa>{d.ueberlieferung}</Prosa> }, { id: 'aussagekraft', titel: 'Was die Quelle zeigt', inhalt: <Prosa>{d.aussagekraft}</Prosa> }, { id: 'grenzen', titel: 'Was sie nicht zeigt', inhalt: <Prosa>{d.grenzen}</Prosa> },
        { id: 'quellen', titel: 'Edition und Nachweise', inhalt: <Quellen ids={d.quellen} /> },
      ]} />
    </article>
  );
}
