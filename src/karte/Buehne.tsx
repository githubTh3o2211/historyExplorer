import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { JahrWahl } from '../components/JahrWahl';
import { naehe } from '../components/Bausteine';
import { WEGARTEN, ereignisse, kartenstand, orte, ortNach, reiche, wege } from '../content';
import type { WegArt, WegKurz } from '../content/schema';
import { HEUTE, achse, beruehrt, grenzen, jahrText, zeitText } from '../zeit/datum';
import { punkt, umfasse, type Kasten } from './geometrie';
import { WEGFARBE, Weltkarte, type Gebiet, type KartenGriff, type Linie, type Marke, type Stadt, type Stand } from './Weltkarte';

const zahl = new Intl.NumberFormat('de-DE', { maximumSignificantDigits: 2 });
export const wegLinie = (w: WegKurz): Linie => ({ id: w.id, titel: w.titel, art: w.art, punkte: w.linien.map((l) => l.map((p) => (typeof p === 'string' ? [ortNach.get(p)!.lon, ortNach.get(p)!.lat] : p) as [number, number])) });
export const wegKasten = (w: WegKurz): Kasten => { const p = wegLinie(w).punkte.flat().map(([a, b]) => punkt(a, b)); return umfasse(p.map(([x, y]) => [x, y, x, y]))!; };
export const markenFuer = (ids: string[], zeile?: string): Marke[] => ids.map((id) => ortNach.get(id)!).map((o) => ({ id: o.id, titel: o.name, lon: o.lon, lat: o.lat, url: `/karte?ort=${o.id}`, zusatz: zeile ?? o.kurz }));
/** Ausschnitt rund um einige Orte */
export const ausschnittFuer = (ids: string[], luft = 45): Kasten | undefined => { const p = ids.map((id) => ortNach.get(id)!).map((o) => punkt(o.lon, o.lat)); return umfasse(p.map(([x, y]) => [x - luft, y - luft * 0.6, x + luft, y + luft * 0.6])); };

/** Reiche der Datenbank, deren Name im gewählten Jahr auf der Karte steht */
export const reichZu = (name: string, jahr: number) => reiche.find((r) => r.karte.includes(name) && beruehrt(r.zeit, achse(jahr) - 3, achse(jahr) + 4));
export const ereignisseUm = (jahr: number, n = naehe(achse(jahr))) => { const a = achse(jahr); return ereignisse.filter((e) => beruehrt(e.zeit, a - n, a + n + 1)); };

export function standText(jahr: number) {
  const s = kartenstand(jahr);
  return s === jahr ? `Kartenstand ${jahrText(s)}.` : jahr > 2012 ? 'Letzter verfügbarer Kartenstand ist 2012. Spätere Grenzänderungen fehlen.' : `Für ${jahrText(jahr)} gibt es keine eigene Karte. Gezeigt wird der Stand von ${jahrText(s)}.`;
}

interface Props { jahr: number; onJahr: (j: number) => void; wegWahl?: string; onWeg?: (id?: string) => void; wegArt?: string; onWegArt?: (a: string) => void; ausschnitt?: Kasten; marken?: Marke[]; zusatz?: ReactNode }

/** Weltkarte mit Jahresregler, Ebenen und Auskunft zum angeklickten Gebiet. Zeitreise und Weltkarte nutzen dieselbe Bühne. */
export function Kartenbuehne({ jahr, onJahr, wegWahl, onWeg, wegArt = '', onWegArt, ausschnitt, marken: eigene, zusatz }: Props) {
  const [ebenen, setEbenen] = useState({ grenzen: true, namen: true, staedte: true, ereignisse: true, wege: true });
  const [gebiet, setGebiet] = useState<Gebiet>(), [gruppe, setGruppe] = useState<Marke[]>(), [stand, setStand] = useState<Stand>();
  const griff = useRef<KartenGriff>(null);
  useEffect(() => { setGruppe(undefined); }, [jahr]);
  const a = achse(jahr);
  const marken = useMemo((): Marke[] => (!ebenen.ereignisse ? [] : (eigene ?? []).concat(ereignisseUm(jahr).flatMap((e) => (e.orte.length ? [e.orte[0]] : []).map((o) => ({ id: e.id, titel: e.titel, lon: ortNach.get(o)!.lon, lat: ortNach.get(o)!.lat, url: `/ereignis/${e.id}`, zusatz: `${zeitText(e.zeit)}, ${ortNach.get(o)!.name}` }))))), [jahr, ebenen.ereignisse, eigene]);
  const staedte = useMemo((): Stadt[] => (ebenen.staedte ? orte.filter((o) => o.stadt && beruehrt(o.stadt, a, a + 1)) : []), [a, ebenen.staedte]);
  const aktive = useMemo(() => wege.filter((w) => (wegWahl ? w.id === wegWahl : wegArt ? w.art === wegArt && beruehrt(w.zeit, a, a + 1) : beruehrt(w.zeit, a, a + 1))), [a, wegWahl, wegArt]);
  const linien = useMemo(() => (ebenen.wege || wegWahl ? aktive.map(wegLinie) : []), [aktive, ebenen.wege, wegWahl]);
  const waehleGebiet = useCallback((g?: Gebiet) => { setGebiet(g); setGruppe(undefined); }, []);
  const reich = gebiet && reichZu(gebiet.o ?? gebiet.n, jahr), herrscher = reich?.herrscher.filter((h) => beruehrt(h.zeit, a, a + 1));
  const sichtbar = gebiet && stand?.gebiete.some((g) => g.n === gebiet.n);
  const schalter = (k: keyof typeof ebenen, name: string) => <label className="schalter" key={k}><input type="checkbox" checked={ebenen[k]} onChange={(e) => setEbenen({ ...ebenen, [k]: e.target.checked })} />{name}</label>;
  return (
    <div className="buehne karten-buehne">
      <div className="buehne-bild">
        <Weltkarte jahr={jahr} rad griff={griff} beschreibung={`Weltkarte für ${jahrText(jahr)}. ${standText(jahr)} Alle Angaben stehen auch als Liste unter der Karte.`} grenzen={ebenen.grenzen} namen={ebenen.namen} marken={marken} staedte={staedte} linien={linien} ausschnitt={ausschnitt} wahl={sichtbar ? gebiet.n : undefined}
          onGebiet={waehleGebiet} onMarken={(m) => { setGruppe(m); setGebiet(undefined); }} onStand={setStand} />
      </div>
      <div className="pult">
        <JahrWahl jahr={jahr} onJahr={onJahr} />
        <div className="auskunft" aria-live="polite">
          {gruppe ? <><h3>{gruppe.length === 1 ? 'Ereignis' : `${gruppe.length} Ereignisse an dieser Stelle`}</h3><ul>{gruppe.map((m) => <li key={m.id}><Link to={m.url}>{m.titel}</Link><small>{m.zusatz}</small></li>)}</ul></>
            : sichtbar ? <>
              <h3>{gebiet.n}</h3>
              <p>{gebiet.k ? 'Kulturraum. Die Fläche zeigt grob, wo Menschen mit dieser Lebensweise oder Sprache lebten, keinen Staat.' : `Etwa ${zahl.format(gebiet.f)} km²${gebiet.o ? `, gehört zu: ${gebiet.o}` : ''}.`}</p>
              {reich && <p>{herrscher?.length ? `Es regiert ${herrscher.map((h) => h.name).join(' und ')}. ` : ''}<Link to={`/reich/${reich.id}`}>{reich.name} ansehen</Link></p>}
            </> : <p className="leise">Klicke auf ein Gebiet oder einen gelben Punkt.</p>}
        </div>
        <fieldset className="ebenen"><legend>Auf der Karte zeigen</legend>{schalter('grenzen', 'Staaten und Gebiete')}{schalter('namen', 'Namen')}{schalter('staedte', 'Wichtige Städte')}{schalter('ereignisse', 'Ereignisse')}{schalter('wege', 'Wege und Bewegungen')}</fieldset>
        {onWegArt && <div className="regler"><label htmlFor="wegart">Welche Wege?</label><select id="wegart" value={wegArt} onChange={(e) => { onWegArt(e.target.value); onWeg?.(undefined); }}><option value="">alle aus diesem Jahr</option>{Object.entries(WEGARTEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>}
        {linien.length > 0 && <ul className="wegliste">{aktive.map((w) => <li key={w.id}><i style={{ background: WEGFARBE[w.art as WegArt] }} aria-hidden="true" /><Link to={`/karte?weg=${w.id}`}>{w.titel}</Link></li>)}</ul>}
        {zusatz}
      </div>
      <p className="modell"><strong>Was die Karte nicht zeigt</strong><span>{standText(jahr)} {jahr < 1815 ? 'Gestrichelte Grenzen sind ungefähr: Herrschaft endete damals selten an einer Linie.' : 'Durchgezogene Grenzen sind gut bekannt, gestrichelte ungefähr.'} Die Flächen stammen aus einem freien Datensatz und sind vereinfacht. <Link to="/literatur#karten">Mehr zu den Kartendaten</Link></span></p>
      <details className="karten-liste">
        <summary>Karte als Liste lesen</summary>
        <div className="spalten">
          <section><h3>Gebiete</h3><ul>{stand && [...new Map(stand.gebiete.filter((g) => !g.k).sort((x, y) => y.f - x.f).map((g) => [g.n, g])).values()].map((g) => { const r = reichZu(g.n, jahr); return <li key={g.n}>{r ? <Link to={`/reich/${r.id}`}>{g.n}</Link> : g.n}{g.o && <small> gehört zu: {g.o}</small>}</li>; })}</ul></section>
          <section><h3>Ereignisse um {jahrText(jahr)}</h3><ul>{marken.map((m) => <li key={m.id}><Link to={m.url}>{m.titel}</Link> <small>{m.zusatz}</small></li>)}{!marken.length && <li>Keine eingetragen</li>}</ul></section>
          <section><h3>Wichtige Städte</h3><p>{staedte.map((s) => s.name).join(', ') || 'Keine eingetragen'}</p><h3>Wege</h3><ul>{aktive.map((w) => <li key={w.id}><Link to={`/karte?weg=${w.id}`}>{w.titel}</Link> <small>{WEGARTEN[w.art as WegArt]}, {zeitText(w.zeit)}</small></li>)}{!aktive.length && <li>Keine eingetragen</li>}</ul></section>
        </div>
      </details>
    </div>
  );
}
/** Ein Jahr, in dem ein Weg gut zu sehen ist */
export const wegJahr = (w: WegKurz) => { const [x, y] = grenzen(w.zeit), j = Math.min(HEUTE, Math.round((x + y) / 2)); return j <= 0 ? j - 1 : j; };
