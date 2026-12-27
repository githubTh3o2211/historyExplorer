import { describe, expect, it } from 'vitest';
import { achse, dezimal, grenzen, jahreZwischen, jahrVon, kalenderHinweis, liesZeit, nachGregorianisch, plus, sicherheit, zeitText } from '../../src/zeit/datum';

const t = (s: string) => zeitText(liesZeit(s));
describe('Zeitangaben', () => {
  it.each([
    ['476', '476'], ['15.3.44 v. Chr.', '15. März 44 v. Chr.'], ['3.1945', 'März 1945'], ['um 1200', 'um 1200'], ['264–146 v. Chr.', '264–146 v. Chr.'],
    ['27 v. Chr. – 476', '27 v. Chr. bis 476 n. Chr.'], ['5. Jh. v. Chr.', '5. Jahrhundert v. Chr.'], ['12. Jh.', '12. Jahrhundert'], ['1960er', '1960er-Jahre'], ['seit 1993', 'seit 1993'],
    ['bis 476', 'bis 476'], ['um 1235 – um 1600', 'um 1235 bis um 1600'], ['28.7.1914 – 11.11.1918', '28. Juli 1914 bis 11. November 1918'], ['um 322 – 185 v. Chr.', 'um 322 bis 185 v. Chr.'],
  ])('%s → %s', (a, b) => expect(t(a)).toBe(b));
  it.each(['0', 'gestern', '30.2.1900', '1.13.1900', '1918–1914', '44–100 v. Chr.', ''])('lehnt „%s“ ab', (s) => expect(() => liesZeit(s)).toThrow());
  it('kennt kein Jahr 0', () => {
    expect(achse(1) - achse(-1)).toBe(1);
    expect(jahrVon(0)).toBe(-1); expect(jahrVon(1)).toBe(1); expect(jahrVon(-0.5)).toBe(-2);
    expect(plus(-1, 1)).toBe(1); expect(plus(5, -5)).toBe(-1);
    expect(jahreZwischen(-63, 14)).toBe(76); // Augustus: 63 v. Chr. bis 14 n. Chr.
  });
  it('Hin- und Rückweg über die Achse', () => { for (const j of [-1000, -2, -1, 1, 2, 2026]) expect(jahrVon(achse(j))).toBe(j); });
  it('Jahrhunderte haben 100 Jahre, auch vor Christus', () => {
    expect(grenzen(liesZeit('5. Jh. v. Chr.'))).toEqual([achse(-500), achse(-400)]);
    expect(grenzen(liesZeit('12. Jh.'))).toEqual([1101, 1201]);
  });
  it('ordnet Tage innerhalb eines Jahres', () => expect(dezimal(liesZeit('11.11.1918').von!)).toBeGreaterThan(dezimal(liesZeit('9.11.1918').von!)));
  it('rechnet in den gregorianischen Kalender um', () => {
    // Bekannte Paare: Kalenderreform und Oktoberrevolution
    expect(nachGregorianisch({ j: 1582, m: 10, t: 5, genau: 'tag' })).toMatchObject({ j: 1582, m: 10, t: 15 });
    expect(nachGregorianisch({ j: 1917, m: 10, t: 25, genau: 'tag' })).toMatchObject({ j: 1917, m: 11, t: 7 });
    expect(nachGregorianisch({ j: -44, m: 3, t: 15, genau: 'tag' })).toMatchObject({ j: -44, m: 3, t: 13 });
    expect(kalenderHinweis(liesZeit('29.5.1453'))).toContain('7. Juni 1453'); expect(kalenderHinweis(liesZeit('14.7.1789'))).toBe('');
  });
  it('benennt Unsicherheit', () => { expect(sicherheit(liesZeit('um 1200'))).toMatch(/Ungefähr/); expect(sicherheit(liesZeit('1200'))).toBe(''); });
});
