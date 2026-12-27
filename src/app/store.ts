import { useEffect, useSyncExternalStore } from 'react';
import type { Grad } from '../content/schema';
import { dateiSpeicher } from '../services/speicher';

export type Darstellung = 'dunkel' | 'hell';
export const GRADE: Record<Grad, string> = { 1: 'Einstieg', 2: 'Aufbau', 3: 'Vertiefung' };
/** Alles, was über einen Lernenden gespeichert wird. `version`, `profil` und `geaendert` sind für spätere Konten und Abgleich vorgesehen. */
export interface Fortschritt {
  version: 1; profil: string; geaendert: number; grad: Grad; darstellung: Darstellung; ruhig: boolean;
  /** „art:id“ → Zeitpunkt des letzten Besuchs */ gesehen: Record<string, number>;
  /** Epoche → bestes Ergebnis */ quiz: Record<string, { richtig: number; gesamt: number }>;
  /** Frage → Trefferzahl */ fragen: Record<string, { richtig: number; falsch: number }>;
}
const leer: Fortschritt = { version: 1, profil: 'lokal', geaendert: 0, grad: 1, darstellung: 'dunkel', ruhig: false, gesehen: {}, quiz: {}, fragen: {} };
let state: Fortschritt = leer;
/** Falsch, wenn der lokale Server fehlt oder die Datei unlesbar ist. Dann wird nichts überschrieben. */
let speicherbar = false;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
const speicher = dateiSpeicher<Fortschritt>();
const objekt = <T,>(v: unknown) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? v : {}) as T;
const zeige = () => { if (typeof document !== 'undefined') document.documentElement.dataset.darstellung = state.darstellung; };

/** Macht aus beliebigem JSON einen gültigen Stand. Unbekanntes und Kaputtes fällt weg. */
export function bereinige(d: Partial<Fortschritt>): Fortschritt {
  return {
    ...leer, profil: typeof d.profil === 'string' ? d.profil : leer.profil, geaendert: Number(d.geaendert) || 0, grad: d.grad === 2 || d.grad === 3 ? d.grad : 1,
    darstellung: d.darstellung === 'hell' ? 'hell' : 'dunkel', ruhig: d.ruhig === true, gesehen: objekt(d.gesehen), quiz: objekt(d.quiz), fragen: objekt(d.fragen),
  };
}
export async function ladeFortschritt() {
  try {
    const d = await speicher.lade();
    if (!d) return;
    state = bereinige(d);
    speicherbar = true;
  } catch {
    // Ohne Server läuft die Anwendung weiter, der Fortschritt gilt dann nur für diese Sitzung.
  } finally { zeige(); }
}
function speichern() {
  clearTimeout(timer); timer = undefined;
  if (speicherbar) void speicher.sichere(state).catch(() => {});
}
export function aendere(patch: Partial<Fortschritt> | ((s: Fortschritt) => Partial<Fortschritt>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch), geaendert: Date.now() };
  zeige();
  listeners.forEach((l) => l());
  clearTimeout(timer);
  timer = setTimeout(speichern, 500);
}
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => timer && speichern());

const subscribe = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };
export const useFortschritt = () => useSyncExternalStore(subscribe, () => state);
export const istSpeicherbar = () => speicherbar;
/** Merkt sich, dass ein Eintrag geöffnet wurde. */
export const useGesehen = (schluessel?: string) => useEffect(() => { if (schluessel) aendere((s) => ({ gesehen: { ...s.gesehen, [schluessel]: Date.now() } })); }, [schluessel]);
