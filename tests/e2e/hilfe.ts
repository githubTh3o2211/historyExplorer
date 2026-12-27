import { expect, type Page } from '@playwright/test';

/** Gibt der Seite einen festen Lernstand und schreibt nichts auf den gemeinsamen Testserver. */
export async function mitStand(page: Page, stand: Record<string, unknown> = {}) {
  await page.route('**/api/fortschritt', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { version: 1, ...stand } }) : r.fulfill({ status: 204 })));
}
export const karteFertig = (page: Page, jahr?: number) => expect(page.locator('.weltkarte canvas').first()).toHaveAttribute('data-stand', jahr === undefined ? /.+/ : String(jahr));
/** Chrome wechselt nach mehrmaligem Auslesen einer Leinwand die Zeichenart und glättet Kanten dann anders. Hier gilt von Anfang an dieselbe. */
export const gleichmaessigZeichnen = (page: Page) => page.addInitScript(`{ const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (art, o) { return g.call(this, art, art === '2d' ? { ...o, willReadFrequently: true } : o); }; }`);
const daten = `const c = document.querySelector('.weltkarte canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;`;
/** Merkt sich das Kartenbild. */
export async function merkeBild(page: Page) {
  // Die Kartenschrift lädt erst beim ersten Zeichnen. Das Bild gilt, sobald es sich zwischen zwei Blicken nicht mehr ändert.
  const merke = () => page.evaluate(`{ ${daten} window.karte = d; }`);
  await expect.poll(async () => { await merke(); await page.waitForTimeout(400); return abweichung(page); }).toBe(0);
}
/** Zahl der Farbwerte, die sichtbar vom gemerkten Bild abweichen. Rundungsrauschen beim erneuten Zeichnen zählt nicht. */
export const abweichung = (page: Page) => page.evaluate(`(() => { ${daten} let n = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i] - window.karte[i]) > 8) n++; return n; })()`) as Promise<number>;
