import { expect, test } from '@playwright/test';

/** Jede Seite muss ohne Konsolenfehler, ohne fremde Adressen und ohne seitliches Überlaufen erscheinen. */
const seiten = ['/', '/zeitreise?jahr=1500', '/karte?weg=seidenstrasse', '/zeitleiste', '/zeitleiste?von=1939&bis=1946', '/ereignisse', '/ereignis/mauerfall', '/person/mansa-musa', '/reich/rom-kaiserzeit', '/konflikt/kreuzzuege', '/alltag/wohnen', '/technik/papier', '/quellen', '/quelle/magna-carta-text', '/vergleich/rom-han', '/zusammenhang/kolumbischer-austausch', '/epoche/antike', '/region/ozeanien', '/lernen', '/quiz/alle', '/suche?q=Reformation', '/literatur', '/glossar', '/gibt/es/nicht'];
for (const [name, breite] of [['Desktop', 1360], ['Tablet', 820], ['Handy', 390]] as const) for (const s of seiten) test(`${name} ${s}`, async ({ page }) => {
  const fehler: string[] = [];
  page.on('console', (m) => m.type() === 'error' && fehler.push(m.text())); page.on('pageerror', (e) => fehler.push(e.message));
  page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:\d+|data:|blob:)/.test(r.url())) fehler.push(`Fremde Adresse: ${r.url()}`); });
  await page.setViewportSize({ width: breite, height: 860 });
  await page.goto(s); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await page.waitForTimeout(500);
  await expect(page.getByText('ließ sich nicht laden')).toHaveCount(0);
  await page.screenshot({ path: `.cache/bilder/${name}${s.replace(/[^a-z0-9]+/gi, '_')}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(fehler).toEqual([]);
});
