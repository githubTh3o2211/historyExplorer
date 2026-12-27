import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { kartenstand } from '../content';
import type { WegArt } from '../content/schema';
import { B, H, anfang, begrenze, buendle, farbe, ladeLand, ladeStand, punkt, umfasse, wegPfad, zeige, zoomeUm, type Blick, type Gebiet, type Kasten, type Stand } from './geometrie';

export interface Marke { id: string; titel: string; lon: number; lat: number; url: string; farbe?: string; zusatz?: string }
export interface Linie { id: string; titel: string; art: WegArt; punkte: [number, number][][] }
export interface Stadt { name: string; lon: number; lat: number }
export interface KartenGriff { zoom(f: number): void; ganz(): void; zeige(k: Kasten): void }
export const WEGFARBE: Record<WegArt, string> = { handel: '#f5b94a', migration: '#93d08c', feldzug: '#f2846c', religion: '#c9a6f0', entdeckung: '#8fd3e0', infrastruktur: '#e6e6d8', verschleppung: '#f08fb0' };

interface Props {
  jahr: number; beschreibung: string; hoehe?: string; /** Mausrad zoomt sofort, sonst nur mit Strg */ rad?: boolean; griff?: Ref<KartenGriff>;
  grenzen?: boolean; namen?: boolean; marken?: Marke[]; linien?: Linie[]; staedte?: Stadt[]; hervor?: string[];
  /** Ausschnitt beim Öffnen, sonst wird auf die hervorgehobenen Gebiete gezoomt */ ausschnitt?: Kasten;
  wahl?: string; onGebiet?: (g?: Gebiet) => void; onMarken?: (m: Marke[]) => void; onStand?: (s: Stand) => void; children?: ReactNode;
}
interface Fertig { stand: Stand; pfade: Path2D[]; sicher: Path2D; unsicher: Path2D; rand: Path2D; ordnung: number[] }
const LEER: never[] = [];

export function Weltkarte({ jahr, beschreibung, hoehe, rad = false, griff, grenzen = true, namen = true, marken = LEER, linien = LEER, staedte = LEER, hervor = LEER, ausschnitt, wahl, onGebiet, onMarken, onStand, children }: Props) {
  const rahmen = useRef<HTMLDivElement>(null), leinwand = useRef<HTMLCanvasElement>(null);
  const blick = useRef<Blick>({ x: 0, y: 0, k: 1 }), bewegt = useRef(false), bild = useRef(0);
  const [groesse, setGroesse] = useState({ w: 0, h: 0 });
  const [land, setLand] = useState<Path2D>();
  const [fertig, setFertig] = useState<Fertig>();
  const [fehler, setFehler] = useState(false);
  const [zeiger, setZeiger] = useState<{ x: number; y: number; text: string; zusatz?: string }>();
  const [hinweis, setHinweis] = useState(false);
  const standJahr = kartenstand(jahr), melde = useRef(onStand);
  melde.current = onStand;

  useEffect(() => { let an = true; ladeLand().then((d) => an && setLand(new Path2D(d)), () => an && setFehler(true)); return () => { an = false; }; }, []);
  useEffect(() => {
    let an = true;
    ladeStand(standJahr).then((stand) => {
      if (!an) return;
      setFertig({ stand, pfade: stand.gebiete.map((g) => new Path2D(g.d)), sicher: new Path2D(stand.sicher), unsicher: new Path2D(stand.unsicher), rand: new Path2D(stand.rand), ordnung: stand.gebiete.map((_, i) => i).sort((a, b) => stand.gebiete[a].f - stand.gebiete[b].f) });
      setFehler(false); melde.current?.(stand);
    }, () => an && setFehler(true));
    return () => { an = false; };
  }, [standJahr]);
  useLayoutEffect(() => {
    const r = rahmen.current!, o = new ResizeObserver(() => setGroesse({ w: r.clientWidth, h: r.clientHeight }));
    o.observe(r);
    return () => o.disconnect();
  }, []);

  const wege = useMemo(() => linien.flatMap((l) => l.punkte.map((p) => { const w = wegPfad(p); return { l, pfad: new Path2D(w.d), ende: w.ende, winkel: w.winkel }; })), [linien]);
  const orte = useMemo(() => marken.map((m) => { const [x, y] = punkt(m.lon, m.lat); return { m, x, y }; }), [marken]);
  const stadtpunkte = useMemo(() => staedte.map((s) => { const [x, y] = punkt(s.lon, s.lat); return { ...s, x, y }; }), [staedte]);
  const buendel = useCallback((b: Blick) => buendle(orte.map((o) => ({ m: o.m, x: o.x * b.k + b.x, y: o.y * b.k + b.y })), 17), [orte]);

  const male = useCallback(() => {
    const c = leinwand.current, { w, h } = groesse;
    if (!c || !w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1), ctx = c.getContext('2d')!, b = blick.current;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(b.k * dpr, 0, 0, b.k * dpr, b.x * dpr, b.y * dpr);
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    if (land) { ctx.fillStyle = '#1a343d'; ctx.fill(land); }
    const px = 1 / b.k;
    if (fertig && grenzen) {
      const { stand, pfade } = fertig;
      stand.gebiete.forEach((g, i) => {
        if (g.kasten[2] * b.k + b.x < 0 || g.kasten[0] * b.k + b.x > w || g.kasten[3] * b.k + b.y < 0 || g.kasten[1] * b.k + b.y > h) return;
        const an = hervor.includes(g.n) || (!!g.o && hervor.includes(g.o));
        ctx.globalAlpha = hervor.length && !an ? 0.45 : g.k ? 0.6 : 0.95;
        ctx.fillStyle = an ? '#b98526' : farbe(g, wahl === g.n ? 0.13 : 0); ctx.fill(pfade[i]);
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgb(214 230 228 / 0.28)'; ctx.lineWidth = 0.7 * px; ctx.stroke(fertig.rand);
      ctx.strokeStyle = 'rgb(222 236 233 / 0.62)'; ctx.lineWidth = 0.9 * px; ctx.setLineDash([3.2 * px, 3 * px]); ctx.stroke(fertig.unsicher);
      ctx.setLineDash([]); ctx.strokeStyle = 'rgb(236 241 236 / 0.8)'; ctx.stroke(fertig.sicher);
      if (wahl) stand.gebiete.forEach((g, i) => { if (g.n === wahl) { ctx.strokeStyle = '#f5b94a'; ctx.lineWidth = 2 * px; ctx.stroke(pfade[i]); } });
    } else if (land) { ctx.strokeStyle = 'rgb(214 230 228 / 0.4)'; ctx.lineWidth = 0.7 * px; ctx.stroke(land); }
    for (const { l, pfad, ende, winkel } of wege) {
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgb(7 22 28 / 0.75)'; ctx.lineWidth = 5 * px; ctx.stroke(pfad);
      ctx.strokeStyle = ctx.fillStyle = WEGFARBE[l.art]; ctx.lineWidth = 2.4 * px; ctx.stroke(pfad);
      if (l.art !== 'handel' && l.art !== 'infrastruktur') {
        const s = 9 * px; ctx.beginPath(); ctx.moveTo(ende[0] + Math.cos(winkel) * s * 0.4, ende[1] + Math.sin(winkel) * s * 0.4);
        for (const a of [2.6, -2.6]) ctx.lineTo(ende[0] + Math.cos(winkel + a) * s, ende[1] + Math.sin(winkel + a) * s);
        ctx.fill();
      }
    }
    // Ab hier in Bildpunkten: Schrift und Punkte bleiben bei jedem Zoom gleich groß.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const belegt: Kasten[] = [], frei = (k: Kasten) => !belegt.some((a) => a[0] < k[2] && a[2] > k[0] && a[1] < k[3] && a[3] > k[1]);
    const schreibe = (t: string, x: number, y: number, farbe: string) => { ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgb(7 22 28 / 0.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = farbe; ctx.fillText(t, x, y); };
    ctx.textBaseline = 'middle';
    const gruppen = buendel(b);
    for (const g of gruppen) belegt.push([g.x - 9, g.y - 9, g.x + 9, g.y + 9]);
    const schrift = getComputedStyle(c).fontFamily;
    if (fertig && grenzen && namen) {
      ctx.textAlign = 'center';
      for (const i of [...fertig.ordnung].reverse()) {
        const g = fertig.stand.gebiete[i], x = g.mitte[0] * b.k + b.x, y = g.mitte[1] * b.k + b.y, an = hervor.includes(g.n) || wahl === g.n;
        if (x < 0 || x > w || y < 0 || y > h) continue;
        const s = Math.min(16, Math.max(11, Math.sqrt(g.breite * b.k) * 1.05));
        ctx.font = `${g.k ? 'italic 440' : '600'} ${s}px ${schrift}`;
        const m = ctx.measureText(g.n).width;
        if (!an && m > g.breite * b.k * 1.15) continue;
        const k: Kasten = [x - m / 2 - 3, y - s * 0.65, x + m / 2 + 3, y + s * 0.65];
        if (!frei(k)) continue;
        belegt.push(k); schreibe(g.n, x, y, g.k ? '#a9c0c2' : '#ecf1ec');
      }
    }
    ctx.textAlign = 'left'; ctx.font = `520 12px ${schrift}`;
    for (const s of stadtpunkte) {
      const x = s.x * b.k + b.x, y = s.y * b.k + b.y;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      ctx.fillStyle = '#ecf1ec'; ctx.strokeStyle = '#07161c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(x - 2.6, y - 2.6, 5.2, 5.2); ctx.stroke(); ctx.fill();
      const m = ctx.measureText(s.name).width, k: Kasten = [x + 5, y - 7, x + 9 + m, y + 7];
      if (!frei(k)) continue;
      belegt.push(k); schreibe(s.name, x + 7, y, '#d5e2e0');
    }
    ctx.textAlign = 'center';
    for (const g of gruppen) {
      const r = g.teile.length > 1 ? 10 : 6.5;
      ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, 7); ctx.fillStyle = '#f5b94a'; ctx.strokeStyle = '#07161c'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
      if (g.teile.length > 1) { ctx.font = `680 12px ${schrift}`; ctx.fillStyle = '#241802'; ctx.fillText(String(g.teile.length), g.x, g.y + 0.5); }
    }
  }, [groesse, land, fertig, grenzen, namen, hervor, wahl, wege, stadtpunkte, buendel]);
  const plane = useCallback(() => { cancelAnimationFrame(bild.current); bild.current = requestAnimationFrame(male); }, [male]);

  const ziel = ausschnitt ?? (fertig && hervor.length ? umfasse(fertig.stand.gebiete.filter((g) => hervor.includes(g.n)).map((g) => g.kasten)) : undefined), zielText = ziel?.join();
  useEffect(() => {
    const { w, h } = groesse;
    if (w && h) blick.current = bewegt.current ? begrenze(blick.current, w, h) : ziel ? zeige(ziel, w, h) : anfang(w, h);
    plane();
  }, [groesse, zielText, plane]);
  // Die Schrift der Karte lädt erst, wenn sie zum ersten Mal gebraucht wird. Danach muss die Karte neu gezeichnet werden.
  useEffect(() => { document.fonts.addEventListener('loadingdone', plane); return () => { document.fonts.removeEventListener('loadingdone', plane); cancelAnimationFrame(bild.current); }; }, [plane]);

  const setze = (b: Blick) => { blick.current = b; bewegt.current = true; setZeiger(undefined); plane(); };
  const zoom = (f: number, x = groesse.w / 2, y = groesse.h / 2) => setze(zoomeUm(blick.current, f, x, y, groesse.w, groesse.h));
  const ganz = () => { bewegt.current = false; blick.current = ziel ? zeige(ziel, groesse.w, groesse.h) : anfang(groesse.w, groesse.h); plane(); };
  useImperativeHandle(griff, () => ({ zoom, ganz, zeige: (k) => setze(zeige(k, groesse.w, groesse.h)) }));

  const zoomRef = useRef(zoom); zoomRef.current = zoom;
  useEffect(() => {
    const c = leinwand.current!; let t = 0;
    const dreh = (e: WheelEvent) => {
      if (!rad && !e.ctrlKey && !e.metaKey) { setHinweis(true); clearTimeout(t); t = window.setTimeout(() => setHinweis(false), 1400); return; }
      e.preventDefault();
      const r = c.getBoundingClientRect(); zoomRef.current(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX - r.left, e.clientY - r.top);
    };
    c.addEventListener('wheel', dreh, { passive: false });
    return () => { c.removeEventListener('wheel', dreh); clearTimeout(t); };
  }, [rad]);

  const finger = useRef(new Map<number, { x: number; y: number }>()), start = useRef({ x: 0, y: 0, weit: false });
  const ortVon = (e: { clientX: number; clientY: number }) => { const r = leinwand.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const treffer = (x: number, y: number) => {
    const b = blick.current, m = buendel(b).find((g) => Math.hypot(g.x - x, g.y - y) < 13);
    if (m) return { marken: m.teile.map((t) => t.m) };
    if (!fertig || !grenzen) return {};
    const ctx = leinwand.current!.getContext('2d')!, X = (x - b.x) / b.k, Y = (y - b.y) / b.k;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const i = fertig.ordnung.find((n) => { const k = fertig.stand.gebiete[n].kasten; return X >= k[0] && X <= k[2] && Y >= k[1] && Y <= k[3] && ctx.isPointInPath(fertig.pfade[n], X, Y); });
    return { gebiet: i === undefined ? undefined : fertig.stand.gebiete[i] };
  };
  const bewege = (e: React.PointerEvent) => {
    const p = ortVon(e), alt = finger.current.get(e.pointerId);
    if (!alt) {
      if (e.pointerType !== 'mouse') return;
      const t = treffer(p.x, p.y);
      setZeiger(t.marken ? { ...p, text: t.marken.length === 1 ? t.marken[0].titel : `${t.marken.length} Einträge`, zusatz: t.marken.length === 1 ? t.marken[0].zusatz : t.marken.slice(0, 4).map((m) => m.titel).join(' · ') } : t.gebiet ? { ...p, text: t.gebiet.n, zusatz: t.gebiet.o ? `gehört zu: ${t.gebiet.o}` : t.gebiet.k ? 'Kulturraum ohne feste Grenze' : undefined } : undefined);
      return;
    }
    if (Math.hypot(p.x - start.current.x, p.y - start.current.y) > 5) start.current.weit = true;
    const vorher = [...finger.current.values()];
    finger.current.set(e.pointerId, p);
    const nachher = [...finger.current.values()], mitte = (l: { x: number; y: number }[]) => ({ x: l.reduce((s, q) => s + q.x, 0) / l.length, y: l.reduce((s, q) => s + q.y, 0) / l.length }), a = mitte(vorher), n = mitte(nachher);
    if (!start.current.weit) return;
    let b = begrenze({ ...blick.current, x: blick.current.x + n.x - a.x, y: blick.current.y + n.y - a.y }, groesse.w, groesse.h);
    if (nachher.length === 2) b = zoomeUm(b, Math.hypot(nachher[0].x - nachher[1].x, nachher[0].y - nachher[1].y) / Math.max(1, Math.hypot(vorher[0].x - vorher[1].x, vorher[0].y - vorher[1].y)), n.x, n.y, groesse.w, groesse.h);
    setze(b);
  };
  const ende = (e: React.PointerEvent) => {
    const war = finger.current.delete(e.pointerId);
    if (!war || e.type !== 'pointerup' || start.current.weit || finger.current.size) return;
    const p = ortVon(e), t = treffer(p.x, p.y);
    if (t.marken) onMarken?.(t.marken); else onGebiet?.(t.gebiet);
  };
  const taste = (e: React.KeyboardEvent) => {
    const s = 60, b = blick.current, { w, h } = groesse;
    const tat = { ArrowLeft: () => setze(begrenze({ ...b, x: b.x + s }, w, h)), ArrowRight: () => setze(begrenze({ ...b, x: b.x - s }, w, h)), ArrowUp: () => setze(begrenze({ ...b, y: b.y + s }, w, h)), ArrowDown: () => setze(begrenze({ ...b, y: b.y - s }, w, h)), '+': () => zoom(1.4), '-': () => zoom(1 / 1.4), '0': ganz }[e.key];
    if (tat) { e.preventDefault(); tat(); }
  };
  return (
    <div className="weltkarte" ref={rahmen} style={{ height: hoehe }}>
      <canvas ref={leinwand} role="img" aria-label={beschreibung} tabIndex={0} data-stand={fertig?.stand.jahr} onKeyDown={taste}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = ortVon(e); if (!finger.current.size) start.current = { ...p, weit: false }; else start.current.weit = true; finger.current.set(e.pointerId, p); setZeiger(undefined); }}
        onPointerMove={bewege} onPointerUp={ende} onPointerCancel={ende} onPointerLeave={() => setZeiger(undefined)} />
      <div className="karten-knoepfe" role="group" aria-label="Kartenausschnitt">
        <button type="button" className="knopf klein" aria-label="Vergrößern" onClick={() => zoom(1.5)}>+</button>
        <button type="button" className="knopf klein" aria-label="Verkleinern" onClick={() => zoom(1 / 1.5)}>−</button>
        <button type="button" className="knopf klein" onClick={ganz}>{ziel ? 'Zurück' : 'Ganz'}</button>
      </div>
      {zeiger && <div className="karten-zeiger" style={{ left: Math.min(zeiger.x + 14, groesse.w - 230), top: zeiger.y + 16 }}><strong>{zeiger.text}</strong>{zeiger.zusatz && <small>{zeiger.zusatz}</small>}</div>}
      {hinweis && <div className="meldung karten-hinweis">Strg gedrückt halten und das Mausrad drehen, um zu zoomen</div>}
      {fehler ? <div className="meldung" role="alert">Die Karte ließ sich nicht laden. Läuft der lokale Server noch?</div> : !fertig && <div className="meldung" role="status">Karte wird geladen …</div>}
      {children}
    </div>
  );
}
export { B, H };
export type { Gebiet, Stand };
