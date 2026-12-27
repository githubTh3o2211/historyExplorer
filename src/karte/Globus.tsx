import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import type { FeatureCollection, MultiPolygon } from 'geojson';
import { useEffect, useRef } from 'react';
import { feature, mesh } from 'topojson-client';
import { useFortschritt } from '../app/store';
import { kartenstand } from '../content';
import { farbe, ladeKarte } from './geometrie';

const gitter = geoGraticule10();
/** Drehbarer Globus der Startseite mit den Grenzen des gewählten Jahres. Reine Zugabe: Alles Wichtige steht auch auf der Karte. */
export default function Globus({ jahr }: { jahr: number }) {
  const ref = useRef<HTMLCanvasElement>(null), { ruhig } = useFortschritt(), stand = kartenstand(jahr);
  const daten = useRef<{ flaechen: { farbe: string; f: MultiPolygon }[]; linien: ReturnType<typeof mesh> }>(undefined), drehung = useRef<[number, number]>([-38, -22]), neu = useRef(() => {});
  useEffect(() => {
    let an = true;
    ladeKarte(stand).then((k) => {
      if (!an) return;
      const { features } = feature(k, k.objects.g) as FeatureCollection<MultiPolygon, { n: string; o?: string; k?: 1 }>;
      daten.current = { flaechen: features.map((f) => ({ farbe: farbe(f.properties, 0.05), f: f.geometry })), linien: mesh(k, k.objects.g, (a, b) => a !== b) };
      neu.current();
    }, () => {});
    return () => { an = false; };
  }, [stand]);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!, still = ruhig || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let bild = 0, sichtbar = true, zieht: { x: number; y: number } | undefined, letzte = 0;
    const male = () => {
      const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(1.75, devicePixelRatio || 1);
      if (!w || !h) return;
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const breit = w > 900, r = breit ? Math.min(h * 0.46, w * 0.27) : Math.min(w * 0.44, h * 0.3), x = breit ? w * 0.735 : w * 0.5, y = breit ? h * 0.5 : r + 24;
      const proj = geoOrthographic().scale(r).translate([x, y]).rotate(drehung.current).clipAngle(90).precision(0.6), pfad = geoPath(proj, ctx);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const meer = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
      meer.addColorStop(0, '#174150'); meer.addColorStop(1, '#0a2029');
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = meer; ctx.fill();
      ctx.beginPath(); pfad(gitter); ctx.strokeStyle = 'rgb(143 211 224 / 0.12)'; ctx.lineWidth = 0.7; ctx.stroke();
      for (const { farbe, f } of daten.current?.flaechen ?? []) { ctx.beginPath(); pfad(f); ctx.fillStyle = farbe; ctx.fill(); }
      if (daten.current) { ctx.beginPath(); pfad(daten.current.linien); ctx.strokeStyle = 'rgb(236 241 236 / 0.42)'; ctx.lineWidth = 0.7; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.strokeStyle = 'rgb(143 211 224 / 0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    };
    const lauf = (t: number) => { bild = 0; if (!sichtbar || document.hidden) return; if (t - letzte >= 32) { if (!zieht && letzte) drehung.current = [drehung.current[0] + Math.min(80, t - letzte) * 0.0035, drehung.current[1]]; letzte = t; male(); } bild = requestAnimationFrame(lauf); };
    const start = () => { letzte = 0; if (still) male(); else if (!bild) bild = requestAnimationFrame(lauf); };
    neu.current = male;
    const ab = (e: PointerEvent) => { zieht = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); };
    const zieh = (e: PointerEvent) => { if (!zieht) return; const [l, p] = drehung.current; drehung.current = [l + (e.clientX - zieht.x) * 0.28, Math.max(-65, Math.min(65, p - (e.clientY - zieht.y) * 0.28))]; zieht = { x: e.clientX, y: e.clientY }; if (still) male(); };
    const los = () => { zieht = undefined; };
    c.addEventListener('pointerdown', ab); c.addEventListener('pointermove', zieh); c.addEventListener('pointerup', los); c.addEventListener('pointercancel', los); document.addEventListener('visibilitychange', start);
    const sicht = new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar) start(); }), groesse = new ResizeObserver(male);
    sicht.observe(c); groesse.observe(c); start();
    return () => { cancelAnimationFrame(bild); sicht.disconnect(); groesse.disconnect(); document.removeEventListener('visibilitychange', start); c.removeEventListener('pointerdown', ab); c.removeEventListener('pointermove', zieh); c.removeEventListener('pointerup', los); c.removeEventListener('pointercancel', los); };
  }, [ruhig]);
  return <canvas ref={ref} className="globus" aria-hidden="true" />;
}
