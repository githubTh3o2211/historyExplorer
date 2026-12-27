import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { epochen, ton } from '../content';
import { grenzen, jahrText, jahrVon } from '../zeit/datum';
import { ANFANG, ENDE, begrenze, ordneAn, spanne, striche, zoome, type Element, type Fenster } from './anordnung';

const RH = 27, BH = 23;
let messer: CanvasRenderingContext2D | null | undefined;
const breiten = new Map<string, number>();
const messe = (t: string) => {
  let w = breiten.get(t);
  if (w === undefined) { messer ??= document.createElement('canvas').getContext('2d'); messer!.font = "560 14px 'Archivo Variable', sans-serif"; w = messer!.measureText(t).width; breiten.set(t, w); }
  return w;
};
/** „1500 bis 1650“ für den sichtbaren Ausschnitt */
export const fensterText = (f: Fenster) => `${jahrText(jahrVon(f.von))} bis ${jahrText(jahrVon(Math.max(f.von, f.bis - 1e-6)))}`;

interface Props { elemente: Element[]; zeilen: { id: string; titel: string }[]; fenster: Fenster; onFenster: (f: Fenster) => void; wahl?: string; onWahl: (e: Element) => void; name: string }

export function Zeitleiste({ elemente, zeilen, fenster, onFenster, wahl, onWahl, name }: Props) {
  const rahmen = useRef<HTMLDivElement>(null), [breite, setBreite] = useState(0), [liste, setListe] = useState<Element[]>();
  useLayoutEffect(() => {
    const o = new ResizeObserver(() => setBreite(rahmen.current?.clientWidth ?? 0));
    o.observe(rahmen.current!);
    return () => o.disconnect();
  }, []);
  const f = useRef(fenster); f.current = fenster;
  const melde = useRef(onFenster); melde.current = onFenster;
  // Höchstens eine Änderung je Bild, damit schnelles Ziehen flüssig bleibt
  const wartet = useRef(0), setze = useRef((n: Fenster) => { f.current = begrenze(n); setListe(undefined); if (!wartet.current) wartet.current = requestAnimationFrame(() => { wartet.current = 0; melde.current(f.current); }); }).current;
  useEffect(() => () => cancelAnimationFrame(wartet.current), []);
  useEffect(() => {
    const r = rahmen.current!;
    const dreh = (e: WheelEvent) => {
      const { von, bis } = f.current, w = r.clientWidth;
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); setze(zoome(f.current, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.002)), (e.clientX - r.getBoundingClientRect().left) / w)); }
      else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); const d = ((e.deltaX || e.deltaY) / w) * (bis - von); setze({ von: von + d, bis: bis + d }); }
    };
    r.addEventListener('wheel', dreh, { passive: false });
    return () => r.removeEventListener('wheel', dreh);
  }, [setze]);

  const finger = useRef(new Map<number, number>()), gezogen = useRef(0);
  const bewege = (e: React.PointerEvent) => {
    const alt = finger.current.get(e.pointerId);
    if (alt === undefined) return;
    const { von, bis } = f.current, w = breite, vorher = [...finger.current.values()];
    gezogen.current += Math.abs(e.clientX - alt);
    if (gezogen.current > 5 && !rahmen.current!.hasPointerCapture(e.pointerId)) rahmen.current!.setPointerCapture(e.pointerId);
    finger.current.set(e.pointerId, e.clientX);
    const nachher = [...finger.current.values()], mitte = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, d = ((mitte(vorher) - mitte(nachher)) / w) * (bis - von);
    let neu: Fenster = { von: von + d, bis: bis + d };
    if (nachher.length === 2) neu = zoome(neu, Math.max(8, Math.abs(nachher[0] - nachher[1])) / Math.max(8, Math.abs(vorher[0] - vorher[1])), (mitte(nachher) - rahmen.current!.getBoundingClientRect().left) / w);
    setze(neu);
  };
  const los = (e: React.PointerEvent) => { finger.current.delete(e.pointerId); };
  const taste = (e: React.KeyboardEvent) => {
    const { von, bis } = fenster, s = (bis - von) * 0.15;
    const n = { ArrowLeft: { von: von - s, bis: bis - s }, ArrowRight: { von: von + s, bis: bis + s }, '+': zoome(fenster, 1.5), '-': zoome(fenster, 1 / 1.5), Home: { von: ANFANG, bis: ENDE } }[e.key];
    if (n) { e.preventDefault(); setze(n); }
  };
  const ids = useMemo(() => zeilen.map((z) => z.id), [zeilen]);
  const plan = useMemo(() => (breite ? ordneAn(elemente, fenster, ids, { breite, messe, punktReihen: breite < 600 ? 5 : 4 }) : []), [elemente, fenster, ids, breite]);
  const achsenStriche = useMemo(() => (breite ? striche(fenster, breite) : []), [fenster, breite]);
  const X = (a: number) => ((a - fenster.von) / (fenster.bis - fenster.von)) * breite;
  /** Nach dem Ziehen löst das Loslassen keinen Klick aus. Die Tastatur meldet `detail` 0 und zählt immer. */
  const klick = (tat: () => void) => (e: React.MouseEvent) => { if (e.detail === 0 || gezogen.current <= 5) tat(); };
  const wahlKnopf = (e: Element) => ({ type: 'button' as const, 'aria-pressed': wahl === e.id, title: [e.zusatz, e.titel].filter(Boolean).join(': '), onClick: klick(() => onWahl(e)), style: ton(e.region) });

  return (
    <div className="zeitleiste" role="group" aria-label={`${name}, ${fensterText(fenster)}`}>
      <div className="zl-flaeche" ref={rahmen} tabIndex={0} aria-label={`${name}: Pfeiltasten verschieben, Plus und Minus zoomen`} role="group" onKeyDown={taste}
        onPointerDown={(e) => { if (e.button) return; if (!finger.current.size) gezogen.current = 0; finger.current.set(e.pointerId, e.clientX); }} onPointerMove={bewege} onPointerUp={los} onPointerCancel={los} onPointerLeave={(e) => { if (!rahmen.current!.hasPointerCapture(e.pointerId)) los(e); }}>
        <div className="zl-epochen" aria-hidden="true">
          {epochen.map((e) => { const [a, b] = grenzen(e.zeit), l = Math.max(0, X(a)), r = Math.min(breite, X(b)); return r > l && <span key={e.id} style={{ left: l, width: r - l }}>{r - l > messe(e.titel) * 0.9 ? e.titel : ''}</span>; })}
        </div>
        <div className="zl-achse" aria-hidden="true">{achsenStriche.map((s) => <span key={s.a} className={s.haupt ? 'haupt' : ''} style={{ left: X(s.a) }}>{s.text}</span>)}</div>
        {plan.map((z, i) => {
          const oben = z.balkenReihen * BH + (z.balkenReihen ? 6 : 0), unten = oben + z.punktReihen * RH, h = Math.max(46, 28 + unten + (z.buendel.length ? RH + 4 : 0) + 8);
          return (
            <section key={z.id} className="zl-zeile" style={{ height: h, backgroundImage: undefined }} aria-label={zeilen[i].titel}>
              <h3>{zeilen[i].titel}</h3>
              {achsenStriche.map((s) => <i key={s.a} style={{ left: X(s.a) }} aria-hidden="true" />)}
              {z.balken.map((p) => <button key={p.e.id} className="zl-balken" {...wahlKnopf(p.e)} style={{ ...ton(p.e.region), left: p.x, width: Math.max(4, p.w), top: 28 + p.reihe * BH }}><span>{p.w > 26 ? p.e.titel : ''}</span>{p.w <= 26 && <span className="nur-vorlesen">{p.e.titel}</span>}</button>)}
              {z.punkte.map((p) => (
                <button key={p.e.id} className={`zl-punkt g${p.e.gewicht}`} {...wahlKnopf(p.e)} style={{ ...ton(p.e.region), left: p.x, top: 28 + oben + p.reihe * RH }}>
                  {p.w > 10 && <i style={{ width: p.w }} aria-hidden="true" />}<b aria-hidden="true" />{p.e.titel}
                </button>
              ))}
              {z.buendel.map((b) => {
                const s = spanne(b.elemente), eng = s.bis - s.von > (fenster.bis - fenster.von) * 0.8;
                return <button key={b.x} type="button" className="zl-buendel" style={{ left: b.x, top: 28 + unten + 2 }} aria-label={`${b.elemente.length} weitere: ${fensterText(s)}, ${eng ? 'als Liste zeigen' : 'vergrößern'}`} onClick={klick(() => (eng ? setListe(b.elemente) : setze(s)))}>+{b.elemente.length}</button>;
              })}
            </section>
          );
        })}
      </div>
      {liste && (
        <div className="zl-liste">
          <div className="reihe"><h3>{liste.length} Einträge an dieser Stelle</h3><button type="button" className="knopf klein" onClick={() => setListe(undefined)}>Schließen</button></div>
          <ul>{liste.map((e) => <li key={e.id}><button type="button" onClick={() => onWahl(e)}>{e.titel} <small>{e.zusatz}</small></button></li>)}</ul>
        </div>
      )}
      <div className="zl-knoepfe reihe" role="group" aria-label={`${name}: Ausschnitt`}>
        <button type="button" className="knopf klein" onClick={() => setze({ von: fenster.von - (fenster.bis - fenster.von) * 0.5, bis: fenster.bis - (fenster.bis - fenster.von) * 0.5 })}>Früher</button>
        <button type="button" className="knopf klein" onClick={() => setze(zoome(fenster, 2))}>Vergrößern</button>
        <button type="button" className="knopf klein" onClick={() => setze(zoome(fenster, 0.5))}>Verkleinern</button>
        <button type="button" className="knopf klein" onClick={() => setze({ von: fenster.von + (fenster.bis - fenster.von) * 0.5, bis: fenster.bis + (fenster.bis - fenster.von) * 0.5 })}>Später</button>
        <button type="button" className="knopf klein" onClick={() => setze({ von: ANFANG, bis: ENDE })}>Alles</button>
        <output className="leise">{fensterText(fenster)}</output>
      </div>
    </div>
  );
}

/** Schmaler Streifen über alle 3000 Jahre. Er zeigt die Dichte der Ereignisse und den gewählten Ausschnitt. */
export function Uebersicht({ elemente, fenster, onFenster }: { elemente: Element[]; fenster: Fenster; onFenster: (f: Fenster) => void }) {
  const saeulen = useMemo(() => { const n = new Array(122).fill(0); for (const e of elemente) if (!e.balken) n[Math.min(121, Math.floor((e.von - ANFANG) / 25))]++; const m = Math.max(1, ...n); return n.map((v) => v / m); }, [elemente]);
  const ref = useRef<HTMLDivElement>(null), zieht = useRef(false), P = (a: number) => ((a - ANFANG) / (ENDE - ANFANG)) * 100;
  const setze = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(), a = ANFANG + ((e.clientX - r.left) / r.width) * (ENDE - ANFANG), s = (fenster.bis - fenster.von) / 2; onFenster(begrenze({ von: a - s, bis: a + s })); };
  return (
    <div className="uebersicht">
      <div className="uebersicht-bild" ref={ref} aria-hidden="true" onPointerDown={(e) => { zieht.current = true; e.currentTarget.setPointerCapture(e.pointerId); setze(e); }} onPointerMove={(e) => zieht.current && setze(e)} onPointerUp={() => { zieht.current = false; }} onPointerCancel={() => { zieht.current = false; }}>
        <svg viewBox="0 0 122 10" preserveAspectRatio="none">{saeulen.map((v, i) => v > 0 && <rect key={i} x={i + 0.1} y={10 - 1 - v * 9} width={0.8} height={v * 9 + 1} />)}</svg>
        <span className="fenster" style={{ left: `${P(fenster.von)}%`, width: `max(6px, ${P(fenster.bis) - P(fenster.von)}%)` }} />
      </div>
      <ul>{epochen.map((e) => { const [a, b] = grenzen(e.zeit); return <li key={e.id} style={{ flexGrow: Math.max(60, b - a) }}><button type="button" onClick={() => onFenster(begrenze({ von: a, bis: b }))}>{e.titel}</button></li>; })}</ul>
    </div>
  );
}
