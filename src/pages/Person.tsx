import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { EpocheLink, Koerper, Links, Liste, Quellen, Regionen, SeitenKopf, naehe, useTitel } from '../components/Bausteine';
import { Prosa, Punkte } from '../components/Text';
import { THEMEN, dokumente, ereignisNach, nachZeit, personNach, personen, technik, verweis } from '../content';
import { useVoll } from '../content/voll';
import { grenzen, jahrVon, jahreZwischen, sicherheit, zeitText } from '../zeit/datum';

export default function Person() {
  const { id = '' } = useParams();
  return personNach.has(id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const p = useVoll('personen').find((x) => x.id === id)!, [a, b] = grenzen(p.leben), { von, bis } = p.leben;
  useTitel(p.name); useGesehen(`person:${id}`);
  const zeitgenossen = personen.filter((x) => x.id !== id && x.leben.von && x.leben.bis).map((x) => { const [u, v] = grenzen(x.leben); return { x, gemeinsam: Math.min(b, v) - Math.max(a, u) }; }).filter((z) => z.gemeinsam > 10).sort((m, n) => Number(n.x.regionen[0] !== p.regionen[0]) - Number(m.x.regionen[0] !== p.regionen[0]) || n.gemeinsam - m.gemeinsam).slice(0, 6);
  const leben = p.ereignisse.map((e) => ereignisNach.get(e)!).sort(nachZeit), mehr = [...dokumente.filter((d) => d.personen.includes(id)).map((d) => `dokument:${d.id}`), ...technik.filter((t) => t.personen.includes(id)).map((t) => `technik:${t.id}`)];
  const mitte = jahrVon(Math.min(b - 1, a + Math.max(1, (b - a) * 0.6)));
  return (
    <article className="seite">
      <SeitenKopf pfad={<><Regionen ids={p.regionen.slice(0, 2)} /> · <EpocheLink zeit={{ von: { j: mitte, genau: 'jahr' } }} /></>} region={p.regionen[0]} titel={p.name} kurz={p.kurz} daten={[
        ['Lebenszeit', <><strong>{zeitText(p.leben)}</strong>{von && bis && !von.um && !bis.um && von.genau !== 'jahrhundert' && ` (etwa ${jahreZwischen(von.j, bis.j)} Jahre)`}{(p.datierung || sicherheit(p.leben)) && <small className="leise"> {p.datierung ?? sicherheit(p.leben)}</small>}</>],
        ['Rolle', p.rolle], ['Herkunft', p.herkunft], ['Auch genannt', p.auch.join(', ')], ['Themen', p.themen.map((t) => THEMEN[t]).join(', ')], ['Staaten', p.reiche.length > 0 && <Links ziele={p.reiche.map((r) => `reich:${r}`)} />],
      ]}><div className="reihe"><Link className="knopf" to={`/zeitreise?jahr=${mitte}`}>Die Welt zu dieser Zeit</Link><Link className="knopf" to={`/zeitleiste?von=${Math.round(a - naehe(a))}&bis=${Math.round(b + naehe(a))}&ebenen=ereignisse,personen`}>Auf der Zeitleiste</Link></div></SeitenKopf>
      <Koerper teile={[
        { id: 'leben', titel: 'Leben', inhalt: <Prosa>{p.biografie}</Prosa> },
        { id: 'entscheidungen', titel: 'Wichtige Entscheidungen', inhalt: <Punkte liste={p.entscheidungen} /> },
        { id: 'bedeutung', titel: 'Historische Bedeutung', inhalt: <Prosa>{p.bedeutung}</Prosa> },
        { id: 'kontrovers', titel: 'Worüber gestritten wird', inhalt: <Prosa>{p.kontrovers}</Prosa> },
        leben.length > 0 && { id: 'ereignisse', titel: 'Ereignisse in diesem Leben', inhalt: <ol className="lebenslauf">{leben.map((e) => { const j = jahrVon(grenzen(e.zeit)[0]), alter = von && !von.um && von.genau === 'jahr' || von?.genau === 'tag' ? jahreZwischen(von!.j, j) : undefined; return <li key={e.id}><small>{zeitText(e.zeit)}{alter !== undefined && alter > 0 && von!.j < j && `, mit etwa ${alter}`}</small><Link to={`/ereignis/${e.id}`}>{e.titel}</Link><p>{e.kurz}</p></li>; })}</ol> },
        zeitgenossen.length > 0 && { id: 'zeitgenossen', titel: 'Zeitgenossen aus aller Welt', ab: 2, inhalt: <Liste eintraege={zeitgenossen.map((z) => verweis(`person:${z.x.id}`)!)} kurz={false} /> },
        mehr.length > 0 && { id: 'mehr', titel: 'Mehr dazu', inhalt: <Liste eintraege={mehr.map(verweis).filter((v) => !!v)} /> },
        { id: 'quellen', titel: 'Quellen', ab: 3, inhalt: <Quellen ids={p.quellen} schluessel={`person:${id}`} /> },
      ]} />
    </article>
  );
}
