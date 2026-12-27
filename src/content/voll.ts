import { use } from 'react';

/** Lange Texte werden je Art erst geladen, wenn eine Seite sie braucht. */
const lader = {
  ereignisse: () => import('virtual:voll/ereignisse'), personen: () => import('virtual:voll/personen'), reiche: () => import('virtual:voll/reiche'), konflikte: () => import('virtual:voll/konflikte'),
  alltag: () => import('virtual:voll/alltag'), technik: () => import('virtual:voll/technik'), dokumente: () => import('virtual:voll/dokumente'), wege: () => import('virtual:voll/wege'),
  vergleiche: () => import('virtual:voll/vergleiche'), zusammenhaenge: () => import('virtual:voll/zusammenhaenge'), fragen: () => import('virtual:voll/fragen'), glossar: () => import('virtual:voll/glossar'),
};
type Lader = typeof lader;
export type VollArt = keyof Lader;
type Liste<A extends VollArt> = Awaited<ReturnType<Lader[A]>>['eintraege'];
const lager = new Map<string, Promise<unknown>>();
const einmal = <T,>(name: string, hole: () => Promise<T>) => {
  let p = lager.get(name) as Promise<T> | undefined;
  if (!p) { p = hole(); lager.set(name, p); p.catch(() => lager.delete(name)); }
  return p;
};
/** Muss innerhalb von <Suspense> stehen. */
export const useVoll = <A extends VollArt>(art: A): Liste<A> => use(einmal(art, () => (lader[art]() as Promise<{ eintraege: Liste<A> }>).then((m) => m.eintraege)));
export const useQuellen = () => use(einmal('quellen', () => import('virtual:quellen').then((m) => ({ nach: new Map(m.quellen.map((q) => [q.id, q])), liste: m.quellen, belege: m.belege }))));
