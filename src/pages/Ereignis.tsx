import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { AufKarte, EinordnungListe, EpocheLink, Koerper, Links, Liste, Quellen, Regionen, SeitenKopf, aufZeitleiste, gleichzeitig, useTitel } from '../components/Bausteine';
import { Prosa, Punkte } from '../components/Text';
import { THEMEN, TYPEN, dokumente, ereignisse, ereignisNach, konflikte, nachZeit, ortNach, verweis, zusammenhaenge } from '../content';
import { useVoll } from '../content/voll';
import { ausschnittFuer, markenFuer, standText } from '../karte/Buehne';
import { Weltkarte } from '../karte/Weltkarte';
import { grenzen, jahrText, jahrVon, kalenderHinweis, sicherheit, zeitText } from '../zeit/datum';

const sortiert = [...ereignisse].sort(nachZeit);
export default function Ereignis() {
  const { id = '' } = useParams();
  return ereignisNach.has(id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const e = useVoll('ereignisse').find((x) => x.id === id)!, i = sortiert.findIndex((x) => x.id === id), jahr = jahrVon(grenzen(e.zeit)[0]);
  useTitel(e.titel); useGesehen(`ereignis:${id}`);
  const marken = useMemo(() => markenFuer(e.orte), [e]), ausschnitt = useMemo(() => ausschnittFuer(e.orte, 80), [e]), zugleich = useMemo(() => gleichzeitig(e.zeit, e.regionen, id), [e, id]);
  const mehr = [...konflikte.filter((k) => k.ereignisse.includes(id)).map((k) => `konflikt:${k.id}`), ...zusammenhaenge.filter((z) => z.links.includes(`ereignis:${id}`)).map((z) => `zusammenhang:${z.id}`), ...dokumente.filter((d) => d.ereignisse.includes(id)).map((d) => `dokument:${d.id}`)];
  const hinweis = [e.datierung, sicherheit(e.zeit), kalenderHinweis(e.zeit)].filter(Boolean).join(' ');
  return (
    <article className="seite">
      <SeitenKopf pfad={<><Regionen ids={e.regionen.slice(0, 2)} /> · <EpocheLink zeit={e.zeit} /></>} region={e.regionen[0]} titel={e.titel} kurz={e.kurz} daten={[
        ['Zeit', <><strong>{zeitText(e.zeit)}</strong>{hinweis && <small className="leise"> {hinweis}</small>}</>], ['Ort', e.orte.length > 0 && e.orte.map((o, n) => <span key={o}>{n > 0 && ', '}<Link to={`/karte?ort=${o}`}>{ortNach.get(o)!.name}</Link></span>)],
        ['Region', e.regionen.length > 2 && <Regionen ids={e.regionen} />], ['Art', TYPEN[e.typ]], ['Themen', e.themen.map((t) => THEMEN[t]).join(', ')],
        ['Beteiligte', e.personen.length > 0 && <Links ziele={e.personen.map((p) => `person:${p}`)} />], ['Staaten', e.reiche.length > 0 && <Links ziele={e.reiche.map((r) => `reich:${r}`)} />],
      ]}><div className="reihe"><AufKarte zeit={e.zeit} /><Link className="knopf" to={aufZeitleiste(e.zeit)}>Auf der Zeitleiste</Link></div></SeitenKopf>
      {marken.length > 0 && <figure className="kartenbild"><Weltkarte jahr={jahr} hoehe="clamp(16rem, 42vh, 24rem)" marken={marken} ausschnitt={ausschnitt} beschreibung={`Karte: ${e.orte.map((o) => ortNach.get(o)!.name).join(', ')} im Jahr ${jahrText(jahr)}`} /><figcaption>{standText(jahr)}{jahr < 1815 && ' Grenzen sind ungefähr.'}</figcaption></figure>}
      <Koerper teile={[
        e.vorgeschichte && { id: 'vorgeschichte', titel: 'Vorgeschichte', inhalt: <Prosa>{e.vorgeschichte}</Prosa> },
        e.ursachen.length > 0 && { id: 'ursachen', titel: 'Ursachen', inhalt: <Punkte liste={e.ursachen} /> },
        e.verlauf && { id: 'verlauf', titel: 'Verlauf', inhalt: <Prosa>{e.verlauf}</Prosa> },
        { id: 'folgen', titel: 'Unmittelbare Folgen', inhalt: <Punkte liste={e.folgen} /> },
        e.langfristig && { id: 'langfristig', titel: 'Langfristige Wirkung', ab: 2, inhalt: <Prosa>{e.langfristig}</Prosa> },
        e.global && { id: 'global', titel: 'Weltweiter Zusammenhang', ab: 2, inhalt: <Prosa>{e.global}</Prosa> },
        e.einordnung.length > 0 && { id: 'einordnung', titel: 'Was ist gesichert, was umstritten?', inhalt: <EinordnungListe liste={e.einordnung} /> },
        zugleich.length > 0 && { id: 'gleichzeitig', titel: 'Was geschah gleichzeitig?', ab: 2, inhalt: <Liste eintraege={zugleich} /> },
        mehr.length > 0 && { id: 'mehr', titel: 'Mehr dazu', inhalt: <Liste eintraege={mehr.map(verweis).filter((v) => !!v)} /> },
        { id: 'quellen', titel: 'Quellen', ab: 3, inhalt: <Quellen ids={e.quellen} schluessel={`ereignis:${id}`} /> },
      ]} />
      <nav className="weiter" aria-label="Ereignisse in zeitlicher Folge">
        {sortiert[i - 1] && <Link to={`/ereignis/${sortiert[i - 1].id}`}><small>Davor, {zeitText(sortiert[i - 1].zeit)}</small>{sortiert[i - 1].titel}</Link>}
        {sortiert[i + 1] && <Link className="rechts" to={`/ereignis/${sortiert[i + 1].id}`}><small>Danach, {zeitText(sortiert[i + 1].zeit)}</small>{sortiert[i + 1].titel}</Link>}
      </nav>
    </article>
  );
}
