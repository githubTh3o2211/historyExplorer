import { geoArea, geoInterpolate, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection, MultiPolygon } from 'geojson';

/** Grundgröße, in der alle Umrisse einmal berechnet werden. Zoom und Verschiebung sind danach nur noch eine Umrechnung. */
export const B = 1000, H = 520;
export const projektion = geoNaturalEarth1().fitExtent([[6, 6], [B - 6, H - 6]], { type: 'Sphere' });
export const pfad = geoPath(projektion);
export const punkt = (lon: number, lat: number) => projektion([lon, lat])!;
export type Kasten = [x0: number, y0: number, x1: number, y1: number];

interface Eigenschaften { /** deutscher Name */ n: string; /** Genauigkeit 1–3 */ p: number; /** Fläche in km² */ f: number; /** Name im Datensatz */ q?: string; /** Oberherrschaft */ o?: string; /** Kulturraum statt Staat */ k?: 1 }
export type Karte = Topology<{ g: GeometryCollection<Eigenschaften> }>;
export interface Gebiet extends Eigenschaften { d: string; kasten: Kasten; /** Mitte und Breite des größten Teilstücks, für die Beschriftung */ mitte: [number, number]; breite: number }
export interface Stand { jahr: number; gebiete: Gebiet[]; sicher: string; unsicher: string; rand: string }

/** Vor dem Wiener Kongress gab es kaum vermessene Linien. Deshalb gelten alle älteren Grenzen als ungefähr, auch wenn der Datensatz mehr verspricht. */
export const ungefaehr = (jahr: number, p: number) => jahr < 1815 || p < 3;

export function bereite(karte: Karte, jahr: number): Stand {
  const { features } = feature(karte, karte.objects.g) as FeatureCollection<MultiPolygon, Eigenschaften>;
  const gebiete = features.map((f): Gebiet => {
    const teile = f.geometry.coordinates.map((coordinates) => ({ type: 'Polygon' as const, coordinates }));
    const gross = teile.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a)), [[x0, y0], [x1, y1]] = pfad.bounds(f), [[u], [v]] = pfad.bounds(gross);
    return { ...f.properties, d: pfad(f) ?? '', kasten: [x0, y0, x1, y1], mitte: pfad.centroid(gross), breite: v - u };
  }).filter((g) => g.d);
  type G = { properties?: Eigenschaften };
  const linie = (filter: (a: G, b: G) => boolean) => pfad(mesh(karte, karte.objects.g, filter as never)) ?? '';
  const weich = (a: G, b: G) => ungefaehr(jahr, Math.min(a.properties!.p, b.properties!.p));
  return { jahr, gebiete, sicher: linie((a, b) => a !== b && !weich(a, b)), unsicher: linie((a, b) => a !== b && weich(a, b)), rand: linie((a, b) => a === b) };
}

const roh = new Map<number, Promise<Karte>>(), lager = new Map<number, Promise<Stand>>();
const einmal = <T,>(wo: Map<number, Promise<T>>, jahr: number, hole: () => Promise<T>) => {
  let p = wo.get(jahr);
  if (!p) { p = hole(); wo.set(jahr, p); p.catch(() => wo.delete(jahr)); }
  return p;
};
/** Lädt einen Kartenstand vom lokalen Server, jeden nur einmal. */
export const ladeKarte = (jahr: number) => einmal(roh, jahr, () => fetch(`/karten/${jahr}.json`).then((r) => { if (!r.ok) throw new Error(`Karte ${jahr}: ${r.status}`); return r.json() as Promise<Karte>; }));
export const ladeStand = (jahr: number) => einmal(lager, jahr, () => ladeKarte(jahr).then((k) => bereite(k, jahr)));
let land: Promise<string> | undefined;
export const ladeLand = () => (land ??= fetch('/karten/land.json').then((r) => r.json()).then((t: Topology) => pfad(feature(t, t.objects.land)) ?? ''));

/** Feste Farbe je Name: Dasselbe Reich behält beim Wechsel des Jahres seine Farbe. Abhängige Gebiete tragen die Farbe der Oberherrschaft. */
export function farbe(g: Pick<Gebiet, 'n' | 'o' | 'k'>, hell = 0) {
  let h = 7;
  for (const c of g.o ?? g.n) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return g.k ? `oklch(${0.32 + hell} 0.022 ${(h % 12) * 30})` : `oklch(${0.41 + (Math.floor(h / 12) % 3) * 0.045 + hell} 0.062 ${(h % 12) * 30})`;
}

/** Linie auf der Kugel durch die angegebenen Punkte, dazu die Richtung am Ende für den Pfeil */
export function wegPfad(punkte: [number, number][]) {
  const vor = projektion(geoInterpolate(punkte.at(-2)!, punkte.at(-1)!)(0.97))!, ende = projektion(punkte.at(-1)!)!;
  return { d: pfad({ type: 'LineString', coordinates: punkte }) ?? '', ende, winkel: Math.atan2(ende[1] - vor[1], ende[0] - vor[0]) };
}

export interface Blick { x: number; y: number; k: number }
export const MAX_K = 14;
export const minK = (w: number, h: number) => Math.min(w / B, h / H);
/** Hält die Karte im Bild. x und y sind die Verschiebung in Bildpunkten. */
export function begrenze(b: Blick, w: number, h: number): Blick {
  const k = Math.min(MAX_K, Math.max(minK(w, h), b.k)), achse = (v: number, groesse: number, fenster: number) => (groesse <= fenster ? (fenster - groesse) / 2 : Math.min(0, Math.max(fenster - groesse, v)));
  return { k, x: achse(b.x, B * k, w), y: achse(b.y, H * k, h) };
}
export const zoomeUm = (b: Blick, faktor: number, px: number, py: number, w: number, h: number) => {
  const k = Math.min(MAX_K, Math.max(minK(w, h), b.k * faktor)), f = k / b.k;
  return begrenze({ k, x: px - (px - b.x) * f, y: py - (py - b.y) * f }, w, h);
};
/** Zeigt einen Ausschnitt so groß wie möglich */
export function zeige([x0, y0, x1, y1]: Kasten, w: number, h: number, luft = 1.25, max = 7): Blick {
  const k = Math.min(max, w / ((x1 - x0) * luft + 8), h / ((y1 - y0) * luft + 8));
  const kk = Math.max(k, minK(w, h));
  return begrenze({ k: kk, x: w / 2 - ((x0 + x1) / 2) * kk, y: h / 2 - ((y0 + y1) / 2) * kk }, w, h);
}
/** Anfangsblick: füllt die Höhe, auf schmalen Bildschirmen liegt der Nahe Osten in der Mitte */
export function anfang(w: number, h: number): Blick {
  const k = Math.max(w / B, (h / H) * 0.96), [x] = punkt(28, 30);
  return begrenze({ k, x: w / 2 - x * k, y: (h - H * k) / 2 }, w, h);
}
export const umfasse = (kaesten: Kasten[]): Kasten | undefined => (kaesten.length ? [Math.min(...kaesten.map((b) => b[0])), Math.min(...kaesten.map((b) => b[1])), Math.max(...kaesten.map((b) => b[2])), Math.max(...kaesten.map((b) => b[3]))] : undefined);

/** Fasst Punkte zusammen, die auf dem Bildschirm übereinanderlägen. */
export function buendle<T extends { x: number; y: number }>(punkte: T[], abstand: number) {
  const raster = new Map<string, { x: number; y: number; teile: T[] }[]>(), alle: { x: number; y: number; teile: T[] }[] = [];
  for (const p of punkte) {
    const cx = Math.floor(p.x / abstand), cy = Math.floor(p.y / abstand);
    let ziel: (typeof alle)[number] | undefined;
    for (let i = -1; i <= 1 && !ziel; i++) for (let j = -1; j <= 1 && !ziel; j++) ziel = raster.get(`${cx + i}|${cy + j}`)?.find((b) => Math.hypot(b.x - p.x, b.y - p.y) < abstand);
    if (ziel) { ziel.teile.push(p); continue; }
    const neu = { x: p.x, y: p.y, teile: [p] };
    alle.push(neu);
    const key = `${cx}|${cy}`;
    raster.set(key, [...(raster.get(key) ?? []), neu]);
  }
  return alle;
}
