import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { Quellen, SeitenKopf, useTitel, zurZeitreise } from '../components/Bausteine';
import { Prosa } from '../components/Text';
import { alltag, regionNach, ton } from '../content';
import { useVoll } from '../content/voll';
import { grenzen, zeitText } from '../zeit/datum';

export default function Alltag() {
  const { id = '' } = useParams();
  return alltag.some((a) => a.id === id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const a = useVoll('alltag').find((x) => x.id === id)!, bilder = [...a.bilder].sort((x, y) => grenzen(x.zeit)[0] - grenzen(y.zeit)[0]), [wahl, setWahl] = useState([0, bilder.length - 1]);
  useTitel(a.titel); useGesehen(`alltag:${id}`);
  const zeile = (b: (typeof bilder)[number]) => `${b.ort}, ${zeitText(b.zeit)}`;
  return (
    <article className="seite">
      <SeitenKopf pfad={<Link to="/alltag">Gesellschaft und Alltag</Link>} titel={a.titel} kurz={a.kurz} />
      <Prosa>{a.einleitung}</Prosa>
      <section className="block" aria-labelledby="h-vergleich">
        <h2 id="h-vergleich">Zwei Zeiten nebeneinander</h2>
        <div className="gegenueber">{[0, 1].map((i) => { const b = bilder[wahl[i]]; return (
          <section key={i} style={ton(b.region)}>
            <label>{i ? 'Rechts' : 'Links'}<select value={wahl[i]} onChange={(e) => setWahl(i ? [wahl[0], +e.target.value] : [+e.target.value, wahl[1]])}>{bilder.map((x, n) => <option key={n} value={n}>{zeile(x)}</option>)}</select></label>
            <h3>{b.titel}</h3><p className="leise">{zeile(b)}{b.region ? ` (${regionNach.get(b.region)!.titel})` : ''}</p><Prosa>{b.text}</Prosa><p><Link to={zurZeitreise(b.zeit)}>Die Welt zu dieser Zeit</Link></p>
          </section>); })}</div>
      </section>
      <section className="block" aria-labelledby="h-alle">
        <h2 id="h-alle">Durch die Jahrhunderte</h2>
        <ol className="lebenslauf">{bilder.map((b, i) => <li key={i} style={ton(b.region)}><small>{zeile(b)}</small><h3>{b.titel}</h3><Prosa>{b.text}</Prosa></li>)}</ol>
      </section>
      <section className="block schmal"><h2>Was wir nicht wissen</h2><Prosa>{a.grenzen}</Prosa></section>
      <section className="block schmal"><h2>Quellen</h2><Quellen ids={bilder.flatMap((b) => b.quellen)} /></section>
    </article>
  );
}
