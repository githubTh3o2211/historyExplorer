import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Liste, Quellen, Regionen, useTitel } from '../components/Bausteine';
import { JahrWahl, useJahr } from '../components/JahrWahl';
import { Prosa } from '../components/Text';
import { WEGARTEN, ereignisse, nachZeit, ortNach, ton, verweis, wege, wegNach } from '../content';
import type { WegArt } from '../content/schema';
import { useVoll } from '../content/voll';
import { Kartenbuehne, ausschnittFuer, markenFuer, standText, wegJahr, wegKasten } from '../karte/Buehne';
import { WEGFARBE, Weltkarte } from '../karte/Weltkarte';
import { achse, beruehrt, grenzen, jahrText, jahrVon, zeitText } from '../zeit/datum';

function WegText({ id }: { id: string }) {
  const w = useVoll('wege').find((x) => x.id === id)!;
  return (
    <section className="block weg-text" style={ton(w.regionen[0])} aria-labelledby="h-weg">
      <div className="pfad"><span>{WEGARTEN[w.art]}, {zeitText(w.zeit)}</span></div>
      <h2 id="h-weg">{w.titel}</h2><p className="vorspann">{w.kurz}</p><Prosa>{w.text}</Prosa>
      <p className="leise">Genauigkeit: {w.genauigkeit}</p><p>Regionen: <Regionen ids={w.regionen} /></p>
      <h3>Quellen</h3><Quellen ids={w.quellen} />
    </section>
  );
}

export default function Karte() {
  const [p, setP] = useSearchParams(), weg = wegNach.get(p.get('weg') ?? ''), ort = ortNach.get(p.get('ort') ?? ''), art = p.get('wege') ?? '';
  const hier = useMemo(() => (ort ? ereignisse.filter((e) => e.orte.includes(ort.id)).sort(nachZeit) : []), [ort]);
  const [jahr, setJahr] = useJahr(weg ? wegJahr(weg) : hier.length ? jahrVon(grenzen(hier[0].zeit)[0]) : 1500);
  const [zwei, setZwei] = useState(p.has('jahr2')), [jahr2, setJahr2] = useJahr(1914, 'jahr2');
  // Ein Weg bringt seine Zeit mit, solange das Jahr nicht ausdrücklich gewählt ist.
  useEffect(() => { if (weg && !beruehrt(weg.zeit, achse(jahr), achse(jahr) + 1)) setJahr(wegJahr(weg)); }, [weg]);
  useEffect(() => { if (hier.length && !p.has('jahr')) setJahr(jahrVon(grenzen(hier[0].zeit)[0])); }, [ort]);
  const setze = useCallback((k: string, v?: string) => setP((alt) => { const n = new URLSearchParams(alt); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true, preventScrollReset: true }), [setP]);
  const ausschnitt = useMemo(() => (weg ? wegKasten(weg) : ort ? ausschnittFuer([ort.id], 90) : undefined), [weg, ort]);
  const marken = useMemo(() => (ort ? markenFuer([ort.id]) : undefined), [ort]);
  useTitel(weg ? weg.titel : ort ? `${ort.name} auf der Karte` : 'Weltkarte');
  return (
    <div className="seite breit">
      <header className="seiten-kopf"><h1>Weltkarte</h1><p className="vorspann">Grenzen, Städte, Handelswege und Wanderungen von 1000 v. Chr. bis heute. Ziehen verschiebt, das Mausrad zoomt.</p></header>
      <div className="reihe eng">
        <button type="button" className="knopf klein" aria-pressed={zwei} onClick={() => { setZwei(!zwei); if (zwei) setze('jahr2'); }}>Zwei Jahre vergleichen</button>
        {(weg || ort) && <button type="button" className="knopf klein" onClick={() => { setP((alt) => { const n = new URLSearchParams(alt); n.delete('weg'); n.delete('ort'); return n; }, { replace: true }); }}>{weg ? `„${weg.titel}“ ausblenden` : `${ort!.name} loslassen`}</button>}
      </div>
      {zwei ? (
        <div className="kartenpaar">
          {([[jahr, setJahr, 'Erstes Jahr'], [jahr2, setJahr2, 'Zweites Jahr']] as const).map(([j, s, name]) => (
            <section key={name} aria-label={name}><h2>{jahrText(j)}</h2><Weltkarte jahr={j} hoehe="clamp(15rem, 46vh, 28rem)" beschreibung={`Weltkarte für ${jahrText(j)}. ${standText(j)}`} rad /><p className="leise">{standText(j)}</p><JahrWahl jahr={j} onJahr={s} name={name} laufen={false} /></section>
          ))}
        </div>
      ) : <Kartenbuehne jahr={jahr} onJahr={setJahr} wegWahl={weg?.id} onWeg={(id) => setze('weg', id)} wegArt={art} onWegArt={(a) => setze('wege', a)} ausschnitt={ausschnitt} marken={marken} />}
      {weg && <Suspense fallback={<p role="status">Wird geladen …</p>}><WegText id={weg.id} /></Suspense>}
      {ort && <section className="block" style={ton(ort.region)}><h2>{ort.name}</h2><p>{ort.kurz ?? ''} Region: <Regionen ids={[ort.region]} /></p>{hier.length ? <Liste eintraege={hier.map((e) => verweis(`ereignis:${e.id}`)!)} /> : <p className="leise">Zu diesem Ort ist noch kein eigenes Ereignis eingetragen.</p>}</section>}
      <section className="block" aria-labelledby="h-wege">
        <h2 id="h-wege">Wege und Bewegungen</h2>
        <p className="vorspann">Menschen, Waren und Ideen waren immer unterwegs. Wähle einen Weg, um ihn auf der Karte zu sehen.</p>
        <div className="wegarten">
          {(Object.keys(WEGARTEN) as WegArt[]).map((a) => { const l = wege.filter((w) => w.art === a).sort(nachZeit); return l.length > 0 && <section key={a}><h3><i style={{ background: WEGFARBE[a] }} aria-hidden="true" />{WEGARTEN[a]}</h3><ul>{l.map((w) => <li key={w.id}><Link to={`/karte?weg=${w.id}`} aria-current={weg?.id === w.id || undefined}>{w.titel}</Link><small>{zeitText(w.zeit)}</small></li>)}</ul></section>; })}
        </div>
      </section>
    </div>
  );
}
