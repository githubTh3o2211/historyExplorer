import { z } from 'zod';
import { liesZeit } from '../zeit/datum.ts';

/** Einheitliches Datenformat aller Inhalte. Beschreibung: docs/datenmodell.md */
export const slug = z.string().regex(/^[a-z0-9-]+$/, 'nur Kleinbuchstaben, Ziffern und Bindestriche');
const text = z.string().trim().min(1);
const ids = z.array(slug).default([]);
/** Zeitangaben stehen in den Dateien, wie man sie schreibt, und werden beim Bauen in Zahlen umgewandelt. */
export const ZeitFeld = z.union([z.string(), z.number()]).transform((v, ctx) => {
  try { return liesZeit(String(v)); } catch (e) { ctx.addIssue({ code: 'custom', message: (e as Error).message }); return z.NEVER; }
});

export const THEMEN = { politik: 'Politik und Herrschaft', krieg: 'Krieg und Gewalt', gesellschaft: 'Gesellschaft', wirtschaft: 'Wirtschaft und Handel', religion: 'Religion', kultur: 'Kultur und Bildung', wissenschaft: 'Wissenschaft und Technik', umwelt: 'Umwelt und Seuchen' } as const;
export const TYPEN = { gruendung: 'Gründung', krieg: 'Krieg oder Schlacht', revolution: 'Revolution oder Aufstand', vertrag: 'Vertrag oder Gesetz', entdeckung: 'Entdeckung oder Reise', erfindung: 'Erfindung oder Erkenntnis', kultur: 'Kultur oder Religion', verbrechen: 'Massenverbrechen', katastrophe: 'Katastrophe oder Seuche', wandel: 'Politischer Wandel' } as const;
export const BELEG = { gesichert: 'Gesichert', deutung: 'Deutung', umstritten: 'Umstritten' } as const;
export const WEGARTEN = { handel: 'Handelsweg', migration: 'Migration', feldzug: 'Feldzug', religion: 'Ausbreitung einer Religion', entdeckung: 'Entdeckungsfahrt', infrastruktur: 'Infrastruktur', verschleppung: 'Verschleppung' } as const;
const Themen = z.array(z.enum(Object.keys(THEMEN) as [keyof typeof THEMEN])).min(1);

export const Quelle = z.strictObject({
  id: slug, art: z.enum(['lehrwerk', 'fachbuch', 'aufsatz', 'museum', 'archiv', 'nachschlagewerk', 'behoerde', 'edition', 'daten']),
  titel: text, autor: text.optional(), jahr: z.number().int().optional(), verlag: text.optional(), url: z.url({ protocol: /^https$/ }), hinweis: text.optional(),
});
/** Eine Aussage mit Einstufung: gesicherte Tatsache, Deutung der Forschung oder umstritten */
export const Einordnung = z.strictObject({ art: z.enum(['gesichert', 'deutung', 'umstritten']), text });

export const Region = z.strictObject({ id: slug, titel: text, gruppe: slug, mitte: z.tuple([z.number(), z.number()]), kurz: text });
export const Epoche = z.strictObject({ id: slug, titel: text, zeit: ZeitFeld, kurz: text, text, grenze: text.describe('Warum passt diese Einteilung nicht überall?'), quellen: ids });
export const Ort = z.strictObject({ id: slug, name: text, lon: z.number().min(-180).max(180), lat: z.number().min(-90).max(90), region: slug, stadt: ZeitFeld.optional().describe('Zeitraum, in dem der Ort als wichtige Stadt auf der Karte steht'), kurz: text.optional() });

export const Ereignis = z.strictObject({
  id: slug, titel: text, zeit: ZeitFeld, datierung: text.optional().describe('Anmerkung zu Kalender oder unsicherer Datierung'),
  typ: z.enum(Object.keys(TYPEN) as [keyof typeof TYPEN]), themen: Themen, regionen: z.array(slug).min(1), orte: ids, gewicht: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2).describe('1 = prägt die Weltgeschichte, 3 = Ergänzung'),
  kurz: text, vorgeschichte: text.optional(), ursachen: z.array(text).default([]), verlauf: text.optional(), folgen: z.array(text).min(1), langfristig: text.optional(), global: text.optional(),
  einordnung: z.array(Einordnung).default([]), personen: ids, reiche: ids, quellen: z.array(slug).min(1),
});
export const Person = z.strictObject({
  id: slug, name: text, auch: z.array(text).default([]), leben: ZeitFeld, datierung: text.optional(), herkunft: text, rolle: text, regionen: z.array(slug).min(1), themen: Themen,
  kurz: text, biografie: text, entscheidungen: z.array(text).min(1), bedeutung: text, kontrovers: text, ereignisse: ids, reiche: ids, quellen: z.array(slug).min(1),
});
export const Herrscher = z.strictObject({ name: text, zeit: ZeitFeld, person: slug.optional() });
export const Reich = z.strictObject({
  id: slug, name: text, auch: z.array(text).default([]), zeit: ZeitFeld, datierung: text.optional(), regionen: z.array(slug).min(1), hauptstadt: text,
  karte: z.array(text).default([]).describe('Namen auf der Karte (deutsch)'), karteJahr: z.number().int().optional().describe('Jahr der größten Ausdehnung oder bestes Kartenjahr'),
  kurz: text, entwicklung: text, herrschaft: text, ausdehnung: text, wirtschaft: text, gesellschaft: text, religion: text, militaer: text, kultur: text, niedergang: text, nachwirkung: text,
  herrscher: z.array(Herrscher).default([]), quellen: z.array(slug).min(1),
});
export const Konflikt = z.strictObject({
  id: slug, titel: text, zeit: ZeitFeld, art: z.enum(['krieg', 'buergerkrieg', 'revolution', 'unabhaengigkeit', 'blockkonflikt']), regionen: z.array(slug).min(1), kurz: text,
  ausgangslage: text, ursachen: z.array(text).min(2), parteien: z.array(z.strictObject({ name: text, interesse: text })).min(2),
  phasen: z.array(z.strictObject({ zeit: ZeitFeld, titel: text, text, ereignis: slug.optional(), wende: z.boolean().default(false) })).min(2),
  frieden: text, folgen: z.array(text).min(1), langfristig: text, zivil: text, karten: z.array(z.number().int()).max(4).default([]).describe('Kartenstände zum Vergleichen'), einordnung: z.array(Einordnung).default([]),
  personen: ids, reiche: ids, quellen: z.array(slug).min(1),
});
export const Alltag = z.strictObject({
  id: slug, titel: text, kurz: text, einleitung: text,
  bilder: z.array(z.strictObject({ zeit: ZeitFeld, region: slug.optional().describe('fehlt, wenn es um die ganze Welt geht'), ort: text, titel: text, text, quellen: z.array(slug).min(1) })).min(3), grenzen: text,
});
export const Technik = z.strictObject({
  id: slug, titel: text, zeit: ZeitFeld, datierung: text.optional(), feld: z.enum(['schrift', 'mathematik', 'medizin', 'verkehr', 'energie', 'kommunikation', 'bau', 'weltraum', 'krieg']), regionen: z.array(slug).min(1),
  kurz: text, entwicklung: text, wirkung: text, schatten: text, personen: ids, quellen: z.array(slug).min(1),
});
export const Dokument = z.strictObject({
  id: slug, titel: text, art: text, zeit: ZeitFeld, datierung: text.optional(), gattung: z.enum(['primaer', 'sekundaer']).default('primaer'), regionen: z.array(slug).min(1), urheber: text, adressat: text, sprache: text, ort: text.describe('Aufbewahrungsort oder Fundort'),
  auszug: z.strictObject({ text, stelle: text, bearbeitung: text.describe('Herkunft und Status von Umschrift und Übersetzung') }).optional(),
  kontext: text, intention: text, perspektive: text, ueberlieferung: text, aussagekraft: text, grenzen: text, fragen: z.array(z.strictObject({ frage: text, hinweis: text })).min(1), ereignisse: ids, personen: ids, quellen: z.array(slug).min(1),
});
export const Weg = z.strictObject({
  id: slug, titel: text, art: z.enum(Object.keys(WEGARTEN) as [keyof typeof WEGARTEN]), zeit: ZeitFeld, regionen: z.array(slug).min(1), kurz: text, text,
  linien: z.array(z.array(z.union([slug, z.tuple([z.number(), z.number()])])).min(2)).min(1).describe('Orts-IDs oder [Länge, Breite]'), genauigkeit: text, quellen: z.array(slug).min(1),
});
export const Vergleich = z.strictObject({
  id: slug, titel: text, a: text, b: text, linkA: text.optional(), linkB: text.optional(), kurz: text, kriterien: z.array(z.strictObject({ name: text, a: text, b: text })).min(4), gemeinsam: text, grenzen: text, quellen: z.array(slug).min(1),
});
export const Zusammenhang = z.strictObject({
  id: slug, titel: text, kurz: text, knoten: z.array(z.strictObject({ id: slug, titel: text, zeit: text.optional(), text, link: text.optional() })).min(4),
  kanten: z.array(z.strictObject({ von: slug, nach: slug, text })).min(3), grenzen: text, quellen: z.array(slug).min(1),
});
/** 1 Einstieg, 2 Aufbau, 3 Vertiefung */
export const Grad = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const Antwort = z.strictObject({ t: text, richtig: z.boolean().default(false), weil: text });
export const FRAGEARTEN = { wahl: 'Auswahl', folge: 'Zeitliche Reihenfolge', karte: 'Kartenaufgabe', ursache: 'Ursache und Wirkung', vergleich: 'Vergleich', quelle: 'Quellenanalyse', person: 'Persönlichkeiten' } as const;
export const Frage = z.strictObject({
  id: slug, art: z.enum(['wahl', 'ursache', 'vergleich', 'quelle', 'person']), grad: Grad, epoche: slug.optional(), frage: text, zitat: text.optional(), link: text.optional(), antworten: z.array(Antwort).min(3),
}).refine((f) => f.antworten.filter((a) => a.richtig).length === 1, 'genau eine Antwort muss richtig sein');
export const Lernpfad = z.strictObject({ id: slug, titel: text, grad: Grad, beschreibung: text, schritte: z.array(z.string().regex(/^[a-z]+:[a-z0-9-]+$/)).min(3) });
export const Glossar = z.strictObject({ begriff: text, erklaerung: text });

export type Quelle = z.infer<typeof Quelle>; export type Einordnung = z.infer<typeof Einordnung>; export type Region = z.infer<typeof Region>; export type Epoche = z.infer<typeof Epoche>; export type Ort = z.infer<typeof Ort>;
export type Ereignis = z.infer<typeof Ereignis>; export type Person = z.infer<typeof Person>; export type Reich = z.infer<typeof Reich>; export type Konflikt = z.infer<typeof Konflikt>; export type Alltag = z.infer<typeof Alltag>;
export type Technik = z.infer<typeof Technik>; export type Dokument = z.infer<typeof Dokument>; export type Weg = z.infer<typeof Weg>; export type Vergleich = z.infer<typeof Vergleich>; export type Zusammenhang = z.infer<typeof Zusammenhang>;
export type Frage = z.infer<typeof Frage>; export type Grad = z.infer<typeof Grad>; export type Lernpfad = z.infer<typeof Lernpfad>; export type Glossar = z.infer<typeof Glossar>;
export type Thema = keyof typeof THEMEN; export type Typ = keyof typeof TYPEN; export type WegArt = keyof typeof WEGARTEN;

/** Kurzfassungen, die beim Start geladen werden. Der volle Text kommt erst beim Öffnen. */
export type EreignisKurz = Pick<Ereignis, 'id' | 'titel' | 'zeit' | 'typ' | 'themen' | 'regionen' | 'orte' | 'gewicht' | 'kurz' | 'personen' | 'reiche'>;
export type PersonKurz = Pick<Person, 'id' | 'name' | 'auch' | 'leben' | 'rolle' | 'regionen' | 'themen' | 'kurz' | 'ereignisse' | 'reiche'>;
export type ReichKurz = Pick<Reich, 'id' | 'name' | 'auch' | 'zeit' | 'regionen' | 'hauptstadt' | 'karte' | 'karteJahr' | 'kurz' | 'herrscher'>;
export type KonfliktKurz = Pick<Konflikt, 'id' | 'titel' | 'zeit' | 'art' | 'regionen' | 'kurz' | 'personen' | 'reiche'> & { ereignisse: string[] };
export type TechnikKurz = Pick<Technik, 'id' | 'titel' | 'zeit' | 'feld' | 'regionen' | 'kurz' | 'personen'>;
export type DokumentKurz = Pick<Dokument, 'id' | 'titel' | 'art' | 'zeit' | 'regionen' | 'urheber' | 'gattung' | 'ereignisse' | 'personen'>;
export type AlltagKurz = Pick<Alltag, 'id' | 'titel' | 'kurz'>;

export type VergleichKurz = Pick<Vergleich, 'id' | 'titel' | 'kurz'>;
export type ZusammenhangKurz = Pick<Zusammenhang, 'id' | 'titel' | 'kurz'> & { links: string[] };
export type WegKurz = Pick<Weg, 'id' | 'titel' | 'art' | 'zeit' | 'regionen' | 'kurz' | 'linien'>;
/** Arten, auf die Inhalte mit „art:id“ verweisen können */
export type Art = 'ereignis' | 'person' | 'reich' | 'konflikt' | 'alltag' | 'technik' | 'dokument' | 'weg' | 'vergleich' | 'zusammenhang' | 'epoche' | 'region' | 'ort' | 'quelle' | 'quiz';
