import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTitel } from '../components/Bausteine';
import { ARTEN, GRUPPEN, THEMEN, TYPEN, ereignisse, gruppeVon, konflikte, personen, regionen, reichNach, reiche, technik, ton, verweis } from '../content';
import { ANFANG, ENDE, begrenze, type Element, type Fenster } from '../zeitleiste/anordnung';
import { Uebersicht, Zeitleiste, fensterText } from '../zeitleiste/Zeitleiste';
import { grenzen, jahrVon, zeitText, type Zeit } from '../zeit/datum';

const EBENEN = { ereignisse: 'Ereignisse', reiche: 'Staaten und Reiche', herrscher: 'Regierungszeiten', konflikte: 'Kriege und Konflikte', personen: 'Lebenszeiten', technik: 'Technik' } as const;
type Ebene = keyof typeof EBENEN;
const GRUPPIERT = { region: 'Weltteilen', thema: 'Themen', typ: 'Art des Ereignisses' } as const;
type Gruppiert = keyof typeof GRUPPIERT;
const ANDERE = { id: 'andere', titel: 'Weitere' };

export default function ZeitleisteSeite() {
  const [p, setP] = useSearchParams(), region = p.get('region') ?? '', thema = p.get('thema') ?? '', typ = p.get('typ') ?? '', reich = p.get('reich') ?? '', nach = (p.get('nach') ?? 'region') as Gruppiert;
  const ebenen = (p.get('ebenen')?.split(',') ?? (reich ? ['ereignisse', 'herrscher'] : ['ereignisse', 'reiche'])).filter((e): e is Ebene => e in EBENEN);
  const lies = (a: string, b: string, von: number, bis: number): Fenster => (p.has(a) && p.has(b) && Number.isFinite(+p.get(a)!) && +p.get(a)! < +p.get(b)! ? begrenze({ von: +p.get(a)!, bis: +p.get(b)! }) : { von, bis });
  const [fenster, setFenster] = useState(() => { const r = reichNach.get(reich); if (r && !p.has('von')) { const [a, b] = grenzen(r.zeit); return begrenze({ von: a - 20, bis: b + 20 }); } return lies('von', 'bis', ANFANG, ENDE); });
  const [zweites, setZweites] = useState<Fenster | undefined>(() => (p.has('von2') ? lies('von2', 'bis2', 1000, 1500) : undefined));
  const [wahl, setWahl] = useState<Element>(), timer = useRef<ReturnType<typeof setTimeout>>(undefined), offen = useRef<Record<string, string | undefined>>({});
  useTitel('Zeitleiste');
  const setze = useCallback((werte: Record<string, string | undefined>, warten = 0) => {
    clearTimeout(timer.current); Object.assign(offen.current, werte);
    timer.current = setTimeout(() => { const alle = offen.current; offen.current = {}; setP((alt) => { const n = new URLSearchParams(alt); for (const [k, v] of Object.entries(alle)) if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true, preventScrollReset: true }); }, warten);
  }, [setP]);
  const fest = (n: number) => String(+n.toFixed(3));
  const neu = (f: Fenster) => { setFenster(f); setze({ von: fest(f.von), bis: fest(f.bis) }, 350); };
  const neu2 = (f: Fenster) => { setZweites(f); setze({ von2: fest(f.von), bis2: fest(f.bis) }, 350); };
  const schluessel = ebenen.join();
  const elemente = useMemo(() => {
    const l: Element[] = [], hier = (r: string[]) => !region || r.includes(region);
    const baue = (art: string, id: string, titel: string, zeit: Zeit, regs: string[], balken: boolean, gewicht: number, themen: string[] = [], t = '', ziel = `${art}:${id}`) => {
      if (!hier(regs)) return;
      const [von, bis] = grenzen(zeit), r = region && regs.includes(region) ? region : regs[0], zeile = nach === 'region' ? gruppeVon(r).id : nach === 'thema' ? (themen[0] ?? 'andere') : t || 'andere';
      l.push({ id: `${art}:${id}`, titel, von, bis, zeile, gewicht, region: r, balken, zusatz: zeitText(zeit), ziel });
    };
    if (ebenen.includes('ereignisse')) for (const e of ereignisse) if ((!thema || e.themen.includes(thema as never)) && (!typ || e.typ === typ) && (!reich || e.reiche.includes(reich))) baue('ereignis', e.id, e.titel, e.zeit, e.regionen, false, e.gewicht, thema ? [thema] : e.themen, e.typ);
    const eigene = reiche.filter((r) => !reich || r.id === reich);
    if (ebenen.includes('reiche')) for (const r of eigene) baue('reich', r.id, r.name, r.zeit, r.regionen, true, 1, ['politik'], 'gruendung');
    if (ebenen.includes('herrscher')) for (const r of eigene) r.herrscher.forEach((h, i) => baue('herrscher', `${r.id}-${i}`, h.name, h.zeit, r.regionen, true, 2, ['politik'], 'wandel', h.person ? `person:${h.person}` : `reich:${r.id}`));
    if (ebenen.includes('konflikte')) for (const k of konflikte) if (!reich || k.reiche.includes(reich)) baue('konflikt', k.id, k.titel, k.zeit, k.regionen, true, 2, ['krieg'], 'krieg');
    if (ebenen.includes('personen')) for (const x of personen) if (!reich || x.reiche.includes(reich)) baue('person', x.id, x.name, x.leben, x.regionen, true, 3, x.themen, 'andere');
    if (ebenen.includes('technik') && !reich) for (const t of technik) baue('technik', t.id, t.titel, t.zeit, t.regionen, false, 2, ['wissenschaft'], 'erfindung');
    return l;
  }, [region, thema, typ, reich, nach, schluessel]);
  const zeilen = useMemo(() => {
    const alle: { id: string; titel: string }[] = nach === 'region' ? GRUPPEN : [...Object.entries(nach === 'thema' ? THEMEN : TYPEN).map(([id, titel]) => ({ id, titel })), ANDERE], da = new Set(elemente.map((e) => e.zeile));
    return alle.filter((z) => da.has(z.id));
  }, [nach, elemente]);
  const ziel = wahl?.ziel ? verweis(wahl.ziel) : undefined;
  const filter = (k: string, name: string, wert: string, optionen: [string, string][], alle?: string) => <label>{name}<select value={wert} onChange={(e) => setze({ [k]: e.target.value })}>{alle && <option value="">{alle}</option>}{optionen.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const gefiltert = region || thema || typ || reich;
  return (
    <div className="seite breit">
      <header className="seiten-kopf"><h1>Zeitleiste</h1><p className="vorspann">3000 Jahre auf einen Blick, bis hinunter zum einzelnen Tag. Ziehen verschiebt, Strg und Mausrad zoomt, ein Klick zeigt mehr.</p></header>
      <div className="filter">
        {filter('region', 'Region', region, regionen.map((r) => [r.id, r.titel]), 'alle Regionen')}
        {filter('thema', 'Thema', thema, Object.entries(THEMEN), 'alle Themen')}
        {filter('typ', 'Art', typ, Object.entries(TYPEN), 'alle Arten')}
        {filter('reich', 'Staat oder Reich', reich, [...reiche].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((r) => [r.id, r.name]), 'alle')}
        {filter('nach', 'Zeilen nach', nach, Object.entries(GRUPPIERT))}
      </div>
      <fieldset className="ebenen quer"><legend>Zeigen</legend>
        {(Object.keys(EBENEN) as Ebene[]).map((e) => <label key={e} className="schalter"><input type="checkbox" checked={ebenen.includes(e)} onChange={(x) => setze({ ebenen: (x.target.checked ? [...ebenen, e] : ebenen.filter((y) => y !== e)).join(',') || 'keine' })} />{EBENEN[e]}</label>)}
      </fieldset>
      <Uebersicht elemente={elemente} fenster={fenster} onFenster={neu} />
      {elemente.length ? <Zeitleiste name={zweites ? 'Erster Zeitraum' : 'Zeitleiste'} elemente={elemente} zeilen={zeilen} fenster={fenster} onFenster={neu} wahl={wahl?.id} onWahl={setWahl} /> : <p className="leere-liste">Zu dieser Auswahl gibt es keine Einträge. Nimm einen Filter zurück oder schalte eine Ebene ein.</p>}
      {zweites && <Zeitleiste name="Zweiter Zeitraum" elemente={elemente} zeilen={zeilen} fenster={zweites} onFenster={neu2} wahl={wahl?.id} onWahl={setWahl} />}
      <div className="reihe" style={{ marginTop: '0.9rem' }}>
        <button type="button" className="knopf klein" aria-pressed={!!zweites} onClick={() => { if (zweites) { setZweites(undefined); setze({ von2: undefined, bis2: undefined }); } else { const s = Math.min(500, fenster.bis - fenster.von); neu2(begrenze({ von: fenster.von + s, bis: fenster.von + 2 * s })); } }}>Zwei Zeiträume vergleichen</button>
        {gefiltert && <button type="button" className="knopf klein" onClick={() => setze({ region: undefined, thema: undefined, typ: undefined, reich: undefined })}>Filter zurücksetzen</button>}
        <Link className="knopf klein" to={`/zeitreise?jahr=${jahrVon((fenster.von + fenster.bis) / 2)}`}>Mitte des Ausschnitts auf der Karte</Link>
      </div>
      {wahl && ziel && (
        <aside className="zl-karte" style={ton(wahl.region)} aria-live="polite" aria-label="Ausgewählter Eintrag">
          <div><small>{ARTEN[ziel.art]?.name}, {wahl.zusatz}</small><h2>{wahl.titel}</h2><p>{ziel.kurz}</p></div>
          <div className="reihe"><Link className="knopf haupt klein" to={ziel.url}>Öffnen</Link><Link className="knopf klein" to={`/zeitreise?jahr=${jahrVon(wahl.von)}`}>Was geschah gleichzeitig?</Link><button type="button" className="knopf klein" onClick={() => setWahl(undefined)}>Schließen</button></div>
        </aside>
      )}
      <details className="karten-liste">
        <summary>Zeitleiste als Liste lesen</summary>
        <h3>{fensterText(fenster)}</h3>
        <ol className="datenliste">{elemente.filter((e) => e.bis > fenster.von && e.von < fenster.bis).sort((a, b) => a.von - b.von).map((e) => { const z = verweis(e.ziel!); return z && <li key={e.id}><small>{e.zusatz}</small> <Link to={z.url}>{e.titel}</Link></li>; })}</ol>
      </details>
    </div>
  );
}
