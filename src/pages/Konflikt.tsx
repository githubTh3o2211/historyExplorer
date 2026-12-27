import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { EinordnungListe, Koerper, Links, Liste, Quellen, Regionen, SeitenKopf, aufZeitleiste, useTitel } from '../components/Bausteine';
import { Prosa, Punkte } from '../components/Text';
import { ereignisNach, konfliktNach, verweis } from '../content';
import { useVoll } from '../content/voll';
import { ausschnittFuer, markenFuer, standText } from '../karte/Buehne';
import { Weltkarte } from '../karte/Weltkarte';
import { grenzen, jahrText, jahrVon, zeitText } from '../zeit/datum';

export const KONFLIKTARTEN = { krieg: 'Krieg', buergerkrieg: 'Bürgerkrieg', revolution: 'Revolution', unabhaengigkeit: 'Unabhängigkeitskampf', blockkonflikt: 'Blockkonflikt' } as const;
export default function Konflikt() {
  const { id = '' } = useParams();
  return konfliktNach.has(id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const k = useVoll('konflikte').find((x) => x.id === id)!, [phase, setPhase] = useState(0), p = k.phasen[phase];
  useTitel(k.titel); useGesehen(`konflikt:${id}`);
  const orte = useMemo(() => [...new Set(k.phasen.flatMap((x) => (x.ereignis ? ereignisNach.get(x.ereignis)!.orte : [])))], [k]);
  const aktuell = p.ereignis ? ereignisNach.get(p.ereignis)!.orte : [], marken = useMemo(() => markenFuer(aktuell.length ? aktuell : orte), [phase, orte]), ausschnitt = useMemo(() => ausschnittFuer(orte, 60), [orte]), jahr = jahrVon(grenzen(p.zeit)[0]);
  return (
    <article className="seite">
      <SeitenKopf pfad={<>{KONFLIKTARTEN[k.art]} · <Regionen ids={k.regionen.slice(0, 3)} /></>} region={k.regionen[0]} titel={k.titel} kurz={k.kurz} daten={[
        ['Zeit', <strong>{zeitText(k.zeit)}</strong>], ['Regionen', k.regionen.length > 3 && <Regionen ids={k.regionen} />], ['Beteiligte', k.personen.length > 0 && <Links ziele={k.personen.map((x) => `person:${x}`)} />], ['Staaten', k.reiche.length > 0 && <Links ziele={k.reiche.map((x) => `reich:${x}`)} />],
      ]}><div className="reihe"><Link className="knopf" to={`/zeitreise?jahr=${jahrVon(grenzen(k.zeit)[0])}`}>Die Welt bei Beginn</Link><Link className="knopf" to={`${aufZeitleiste(k.zeit)}&ebenen=ereignisse,konflikte`}>Auf der Zeitleiste</Link></div></SeitenKopf>
      <section className="phasen" aria-labelledby="h-phasen">
        <h2 id="h-phasen">Verlauf in Phasen</h2>
        <div className="phasen-inhalt">
          <ol>{k.phasen.map((x, i) => <li key={i}><button type="button" aria-pressed={i === phase} onClick={() => setPhase(i)}><small>{zeitText(x.zeit)}{x.wende && ', Wendepunkt'}</small>{x.titel}</button></li>)}</ol>
          <div aria-live="polite">
            <Weltkarte jahr={jahr} hoehe="clamp(15rem, 42vh, 25rem)" marken={marken} ausschnitt={ausschnitt} beschreibung={`Karte zu „${p.titel}“, ${zeitText(p.zeit)}`} />
            <p className="leise karten-notiz">{standText(jahr)}{jahr < 1815 && ' Grenzen sind ungefähr.'}</p>
            <h3>{p.titel}</h3><Prosa>{p.text}</Prosa>{p.ereignis && <p style={{ marginTop: '0.8rem' }}><Link to={`/ereignis/${p.ereignis}`}>Mehr dazu: {ereignisNach.get(p.ereignis)!.titel}</Link></p>}
          </div>
        </div>
      </section>
      <Koerper teile={[
        { id: 'ausgangslage', titel: 'Ausgangslage', inhalt: <Prosa>{k.ausgangslage}</Prosa> }, { id: 'ursachen', titel: 'Ursachen', inhalt: <Punkte liste={k.ursachen} /> },
        { id: 'parteien', titel: 'Wer wollte was?', inhalt: <dl className="parteien">{k.parteien.map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{x.interesse}</dd></div>)}</dl> },
        { id: 'zivil', titel: 'Was es für die Menschen bedeutete', inhalt: <Prosa>{k.zivil}</Prosa> }, { id: 'frieden', titel: 'Wie er endete', inhalt: <Prosa>{k.frieden}</Prosa> }, { id: 'folgen', titel: 'Folgen', inhalt: <Punkte liste={k.folgen} /> },
        { id: 'langfristig', titel: 'Langfristige Wirkung', ab: 2, inhalt: <Prosa>{k.langfristig}</Prosa> },
        k.karten.length > 1 && { id: 'karten', titel: 'Vorher und nachher', ab: 2, inhalt: <div className="kartenpaar">{k.karten.map((j) => <figure key={j}><h3>{jahrText(j)}</h3><Weltkarte jahr={j} hoehe="16rem" ausschnitt={ausschnitt} beschreibung={`Grenzen im Jahr ${jahrText(j)}`} /><figcaption className="leise">{standText(j)}</figcaption></figure>)}</div> },
        k.einordnung.length > 0 && { id: 'einordnung', titel: 'Was ist gesichert, was umstritten?', inhalt: <EinordnungListe liste={k.einordnung} /> },
        k.phasen.some((x) => x.ereignis) && { id: 'ereignisse', titel: 'Ereignisse', ab: 2, inhalt: <Liste eintraege={[...new Set(k.phasen.flatMap((x) => x.ereignis ?? []))].map((e) => verweis(`ereignis:${e}`)!)} kurz={false} /> },
        { id: 'quellen', titel: 'Quellen', ab: 3, inhalt: <Quellen ids={k.quellen} schluessel={`konflikt:${id}`} /> },
      ]} />
    </article>
  );
}
