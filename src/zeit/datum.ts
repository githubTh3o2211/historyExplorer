/**
 * Zeitmodell. Jahre sind historisch gezählt: 44 v. Chr. = -44, 1 v. Chr. = -1, 1 n. Chr. = 1. Ein Jahr 0 gibt es nicht.
 * Gerechnet wird auf einer durchgehenden Achse (`dezimal`), auf der 1 v. Chr. bei 0 liegt.
 */
export type Genauigkeit = 'tag' | 'monat' | 'jahr' | 'jahrzehnt' | 'jahrhundert';
export interface Punkt { j: number; m?: number; t?: number; genau: Genauigkeit; um?: boolean }
export interface Zeit {
  /** fehlt, wenn der Beginn unbekannt ist („bis 476“) */ von?: Punkt;
  /** fehlt bei einem einzelnen Zeitpunkt und bei offenem Ende */ bis?: Punkt;
  /** dauert an („seit 1993“) */ offen?: boolean;
}

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const HEUTE = new Date().getFullYear();

/** historisches Jahr → durchgehende Achse */
export const achse = (j: number) => (j < 0 ? j + 1 : j);
/** Achse → historisches Jahr */
export const jahrVon = (a: number) => { const g = Math.floor(a); return g <= 0 ? g - 1 : g; };
/** Verschiebt ein historisches Jahr und überspringt dabei das fehlende Jahr 0. */
export const plus = (j: number, n: number) => jahrVon(achse(j) + n);

const schalt = (a: number) => (a > 1582 ? (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0 : ((a % 4) + 4) % 4 === 0);
const tageImMonat = (j: number, m: number) => [31, schalt(achse(j)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

const dauer: Record<Genauigkeit, number> = { tag: 1 / 365, monat: 1 / 12, jahr: 1, jahrzehnt: 10, jahrhundert: 100 };
/** Beginn eines Zeitpunkts auf der Achse */
export function dezimal(p: Punkt) {
  const tag = p.t ? (p.t - 1) / tageImMonat(p.j, p.m!) : 0;
  return achse(p.j) + ((p.m ?? 1) - 1 + tag) / 12;
}
/** Anfang und Ende einer Zeitangabe auf der Achse, das Ende schließt das letzte Jahr ein. */
export function grenzen(z: Zeit, heute = HEUTE): [number, number] {
  const bis = z.offen ? heute + 1 : z.bis ? dezimal(z.bis) + dauer[z.bis.genau] : z.von ? dezimal(z.von) + dauer[z.von.genau] : 0;
  return [z.von ? dezimal(z.von) : bis - 1, bis];
}
export const beruehrt = (z: Zeit, von: number, bis: number) => { const [a, b] = grenzen(z); return a < bis && b > von; };

const PUNKT = /^(um |ca\. )?(?:(\d{1,2})\.(?:(\d{1,2})\.)?)?(\d{1,4})(er)?$/;
const JH = /^(um |ca\. )?(\d{1,2})\. Jh\.$/;
function punkt(roh: string, vChr: boolean): Punkt {
  const s = roh.trim(), jh = JH.exec(s);
  if (jh) {
    const n = +jh[2];
    return { j: vChr ? -n * 100 : (n - 1) * 100 + 1, genau: 'jahrhundert', ...(jh[1] && { um: true }) };
  }
  const x = PUNKT.exec(s);
  if (!x) throw new Error(`Unverständliche Zeitangabe „${roh}“`);
  const [, um, a, b, jahr, er] = x;
  if (+jahr === 0) throw new Error('Ein Jahr 0 gibt es nicht');
  const m = b ? +b : a ? +a : undefined, t = b ? +a : undefined, j = vChr ? -jahr : +jahr;
  if (m !== undefined && (m < 1 || m > 12)) throw new Error(`Monat ${m} gibt es nicht („${roh}“)`);
  if (t !== undefined && (t < 1 || t > tageImMonat(j, m!))) throw new Error(`Tag ${t} gibt es nicht („${roh}“)`);
  return { j, ...(m && { m }), ...(t && { t }), genau: er ? 'jahrzehnt' : t ? 'tag' : m ? 'monat' : 'jahr', ...(um && { um: true }) };
}
const trenne = (s: string): [string, boolean, boolean] => {
  const v = / v\. Chr\.$/.test(s), n = / n\. Chr\.$/.test(s);
  return [s.replace(/ [vn]\. Chr\.$/, ''), v, n];
};
/**
 * Liest Zeitangaben, wie man sie schreibt:
 * „476“, „15.3.44 v. Chr.“, „3.1945“, „um 1200“, „264–146 v. Chr.“, „27 v. Chr. – 476“, „5. Jh. v. Chr.“, „1960er“, „seit 1993“, „bis 476“.
 * Steht „v. Chr.“ nur hinter dem Ende, gilt es auch für den Anfang.
 */
export function liesZeit(roh: string): Zeit {
  const s = String(roh).trim().replace(/\s+/g, ' ');
  if (s.startsWith('seit ')) { const [a, v] = trenne(s.slice(5)); return { von: punkt(a, v), offen: true }; }
  if (s.startsWith('bis ')) { const [a, v] = trenne(s.slice(4)); return { bis: punkt(a, v) }; }
  const teile = s.split(/ ?– ?| - |(?<=\d)-(?=\d)/);
  if (teile.length > 2) throw new Error(`Zu viele Bindestriche in „${roh}“`);
  const [b, bv] = trenne(teile.at(-1)!);
  if (teile.length === 1) {
    const p = punkt(b, bv);
    if (p.genau === 'jahrhundert' || p.genau === 'jahrzehnt') return { von: p, bis: { ...p } };
    return { von: p };
  }
  const [a, av, an] = trenne(teile[0]);
  const z: Zeit = { von: punkt(a, av || (bv && !an)), bis: punkt(b, bv) };
  if (dezimal(z.von!) > dezimal(z.bis!)) throw new Error(`Der Anfang liegt nach dem Ende: „${roh}“`);
  return z;
}

export const jahrText = (j: number) => (j < 0 ? `${-j} v. Chr.` : `${j}`);
function punktText(p: Punkt, aera = true) {
  const vor = aera && p.j < 0 ? ' v. Chr.' : '', um = p.um ? 'um ' : '', j = Math.abs(p.j);
  if (p.genau === 'jahrhundert') return `${um}${p.j < 0 ? j / 100 : Math.ceil(p.j / 100)}. Jahrhundert${vor}`;
  if (p.genau === 'jahrzehnt') return `${um}${j}er-Jahre${vor}`;
  return `${um}${p.t ? `${p.t}. ` : ''}${p.m ? `${MONATE[p.m - 1]} ` : ''}${j}${vor}`;
}
export function zeitText(z: Zeit) {
  if (z.offen) return `seit ${punktText(z.von!)}`;
  if (!z.von) return `bis ${punktText(z.bis!)}`;
  if (!z.bis) return punktText(z.von);
  if (z.von.j === z.bis.j && z.von.genau === z.bis.genau && z.von.m === z.bis.m && z.von.t === z.bis.t) return punktText(z.von);
  const beideVor = z.von.j < 0 && z.bis.j < 0, kurz = z.von.genau === 'jahr' && z.bis.genau === 'jahr' && !z.von.um && !z.bis.um;
  if (!beideVor && z.von.j < 0) return `${punktText(z.von)} bis ${z.bis.um ? 'um ' : ''}${punktText({ ...z.bis, um: false })} n. Chr.`;
  if (kurz) return `${punktText(z.von, !beideVor)}–${punktText(z.bis)}`;
  return `${punktText(z.von, !beideVor)} bis ${punktText(z.bis)}`;
}
/** Hinweis zur Verlässlichkeit der Datierung, leer bei sicheren Jahresangaben */
export function sicherheit(z: Zeit) {
  const p = [z.von, z.bis].filter((x) => x) as Punkt[];
  if (p.some((x) => x.genau === 'jahrhundert')) return 'Nur auf das Jahrhundert genau datierbar.';
  if (p.some((x) => x.um)) return 'Ungefähre Datierung, die Quellen erlauben kein genaues Jahr.';
  if (!z.von) return 'Der Beginn ist nicht genau bekannt.';
  return '';
}

/* Kalender: Julianische Tageszählung nach den üblichen Ganzzahlformeln */
const jdnJulianisch = (a: number, m: number, t: number) => { const c = Math.floor((14 - m) / 12), y = a + 4800 - c, n = m + 12 * c - 3; return t + Math.floor((153 * n + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083; };
function gregorianisch(jdn: number): Punkt {
  const a = jdn + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor((146097 * b) / 4), d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor((1461 * d) / 4), n = Math.floor((5 * e + 2) / 153);
  const jahr = 100 * b + d - 4800 + Math.floor(n / 10);
  return { t: e - Math.floor((153 * n + 2) / 5) + 1, m: n + 3 - 12 * Math.floor(n / 10), j: jahr <= 0 ? jahr - 1 : jahr, genau: 'tag' };
}
export const nachGregorianisch = (p: Punkt) => gregorianisch(jdnJulianisch(achse(p.j), p.m!, p.t!));
/** Taggenaue Daten vor der Kalenderreform vom 15. Oktober 1582 stehen im julianischen Kalender. */
export function kalenderHinweis(z: Zeit) {
  const p = z.von;
  if (!p?.t || dezimal(p) >= dezimal({ j: 1582, m: 10, t: 15, genau: 'tag' })) return '';
  return `Julianischer Kalender. Im heutigen (gregorianischen) Kalender wäre es der ${punktText(nachGregorianisch(p))}.`;
}
/** Alter oder Dauer in vollen Jahren, überspringt das Jahr 0 */
export const jahreZwischen = (a: number, b: number) => achse(b) - achse(a);
