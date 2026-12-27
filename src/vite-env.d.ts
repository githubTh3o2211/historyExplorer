/// <reference types="vite/client" />
declare module 'virtual:inhalte' {
  export const regionen: import('./content/schema').Region[];
  export const epochen: import('./content/schema').Epoche[];
  export const orte: import('./content/schema').Ort[];
  export const lernpfade: import('./content/schema').Lernpfad[];
  export const ereignisse: import('./content/schema').EreignisKurz[];
  export const personen: import('./content/schema').PersonKurz[];
  export const reiche: import('./content/schema').ReichKurz[];
  export const konflikte: import('./content/schema').KonfliktKurz[];
  export const alltag: import('./content/schema').AlltagKurz[];
  export const technik: import('./content/schema').TechnikKurz[];
  export const dokumente: import('./content/schema').DokumentKurz[];
  export const vergleiche: import('./content/schema').VergleichKurz[];
  export const zusammenhaenge: import('./content/schema').ZusammenhangKurz[];
  export const wege: import('./content/schema').WegKurz[];
  export const kartenJahre: number[];
}
declare module 'virtual:voll/ereignisse' { export const eintraege: import('./content/schema').Ereignis[]; }
declare module 'virtual:voll/personen' { export const eintraege: import('./content/schema').Person[]; }
declare module 'virtual:voll/reiche' { export const eintraege: import('./content/schema').Reich[]; }
declare module 'virtual:voll/konflikte' { export const eintraege: import('./content/schema').Konflikt[]; }
declare module 'virtual:voll/alltag' { export const eintraege: import('./content/schema').Alltag[]; }
declare module 'virtual:voll/technik' { export const eintraege: import('./content/schema').Technik[]; }
declare module 'virtual:voll/dokumente' { export const eintraege: import('./content/schema').Dokument[]; }
declare module 'virtual:voll/wege' { export const eintraege: import('./content/schema').Weg[]; }
declare module 'virtual:voll/vergleiche' { export const eintraege: import('./content/schema').Vergleich[]; }
declare module 'virtual:voll/zusammenhaenge' { export const eintraege: import('./content/schema').Zusammenhang[]; }
declare module 'virtual:voll/fragen' { export const eintraege: import('./content/schema').Frage[]; }
declare module 'virtual:voll/glossar' { export const eintraege: import('./content/schema').Glossar[]; }
declare module 'virtual:quellen' {
  export const quellen: import('./content/schema').Quelle[];
  export const belege: { geprueft: string; stand: Record<string, 'ja' | 'teilweise' | 'nein' | 'offen'> };
}
declare module '@fontsource-variable/archivo/wdth.css';
declare module '@fontsource-variable/stix-two-text';
declare module '@fontsource-variable/stix-two-text/wght-italic.css';
