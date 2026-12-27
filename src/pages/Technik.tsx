import { useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { AufKarte, EpocheLink, Koerper, Links, Liste, Quellen, Regionen, SeitenKopf, gleichzeitig, useTitel } from '../components/Bausteine';
import { Prosa } from '../components/Text';
import { nachZeit, technik, verweis } from '../content';
import { useVoll } from '../content/voll';
import { sicherheit, zeitText } from '../zeit/datum';

export const FELDER = { schrift: 'Schrift und Druck', mathematik: 'Mathematik und Naturwissenschaft', medizin: 'Medizin', verkehr: 'Verkehr', energie: 'Energie', kommunikation: 'Kommunikation', bau: 'Bauen', weltraum: 'Himmel und Weltraum', krieg: 'Kriegstechnik' } as const;
export default function Technik() {
  const { id = '' } = useParams();
  return technik.some((t) => t.id === id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const t = useVoll('technik').find((x) => x.id === id)!, feld = technik.filter((x) => x.feld === t.feld && x.id !== id).sort(nachZeit);
  useTitel(t.titel); useGesehen(`technik:${id}`);
  return (
    <article className="seite">
      <SeitenKopf pfad={<>{FELDER[t.feld]} · <EpocheLink zeit={t.zeit} /></>} region={t.regionen[0]} titel={t.titel} kurz={t.kurz} daten={[
        ['Zeit', <><strong>{zeitText(t.zeit)}</strong>{(t.datierung || sicherheit(t.zeit)) && <small className="leise"> {t.datierung ?? sicherheit(t.zeit)}</small>}</>], ['Region', <Regionen ids={t.regionen} />], ['Personen', t.personen.length > 0 && <Links ziele={t.personen.map((p) => `person:${p}`)} />],
      ]}><div className="reihe"><AufKarte zeit={t.zeit} /></div></SeitenKopf>
      <Koerper teile={[
        { id: 'entwicklung', titel: 'Wie es dazu kam', inhalt: <Prosa>{t.entwicklung}</Prosa> }, { id: 'wirkung', titel: 'Was sich veränderte', inhalt: <Prosa>{t.wirkung}</Prosa> }, { id: 'schatten', titel: 'Schattenseiten und offene Fragen', inhalt: <Prosa>{t.schatten}</Prosa> },
        { id: 'gleichzeitig', titel: 'Was geschah gleichzeitig?', ab: 2, inhalt: <Liste eintraege={gleichzeitig(t.zeit, [t.regionen[0]])} /> },
        feld.length > 0 && { id: 'feld', titel: `Mehr zu ${FELDER[t.feld]}`, ab: 2, inhalt: <Liste eintraege={feld.map((x) => verweis(`technik:${x.id}`)!)} kurz={false} /> },
        { id: 'quellen', titel: 'Quellen', ab: 3, inhalt: <Quellen ids={t.quellen} schluessel={`technik:${id}`} /> },
      ]} />
    </article>
  );
}
