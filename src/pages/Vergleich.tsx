import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { Quellen, SeitenKopf, useTitel } from '../components/Bausteine';
import { Inline, Prosa } from '../components/Text';
import { vergleiche, verweis } from '../content';
import { useVoll } from '../content/voll';

export default function Vergleich() {
  const { id = '' } = useParams();
  return vergleiche.some((v) => v.id === id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const v = useVoll('vergleiche').find((x) => x.id === id)!;
  useTitel(v.titel); useGesehen(`vergleich:${id}`);
  const kopf = (name: string, link?: string) => { const z = link && verweis(link); return z ? <Link to={z.url}>{name}</Link> : name; };
  return (
    <article className="seite">
      <SeitenKopf pfad={<Link to="/vergleiche">Vergleiche</Link>} titel={v.titel} kurz={v.kurz} />
      <table className="vergleich"><thead><tr><td /><th scope="col">{kopf(v.a, v.linkA)}</th><th scope="col">{kopf(v.b, v.linkB)}</th></tr></thead>
        <tbody>{v.kriterien.map((k) => <tr key={k.name}><th scope="row">{k.name}</th><td data-name={v.a}><Inline>{k.a}</Inline></td><td data-name={v.b}><Inline>{k.b}</Inline></td></tr>)}</tbody></table>
      <div className="zweispaltig"><section><h2>Was sie verbindet</h2><Prosa>{v.gemeinsam}</Prosa></section><section><h2>Grenzen des Vergleichs</h2><Prosa>{v.grenzen}</Prosa></section></div>
      <section className="block schmal"><h2>Quellen</h2><Quellen ids={v.quellen} /></section>
    </article>
  );
}
