import { expect, test } from '@playwright/test';
import { mitStand } from './hilfe.ts';

/** Automatische Prüfung nach WCAG 2.1 A und AA mit axe-core, in beiden Darstellungen. Sie findet nur einen Teil möglicher Hürden. */
const seiten = ['/', '/zeitreise?jahr=1500', '/karte?weg=seidenstrasse', '/zeitleiste', '/ereignisse', '/ereignis/mauerfall', '/person/mansa-musa', '/reich/rom-kaiserzeit', '/konflikt/kreuzzuege', '/alltag/wohnen', '/technik/papier', '/quelle/magna-carta-text', '/vergleich/rom-han', '/zusammenhang/kolumbischer-austausch', '/epoche/antike', '/region/ozeanien', '/lernen', '/quiz/alle', '/suche?q=Reformation', '/literatur', '/glossar'];
for (const darstellung of ['dunkel', 'hell'] as const) for (const s of seiten) test(`${darstellung} ${s}`, async ({ page }) => {
  await mitStand(page, { darstellung, ruhig: true }); await page.goto(s);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1); await page.waitForTimeout(400);
  if (darstellung === 'hell') await page.screenshot({ path: `.cache/bilder/hell${s.replace(/[^a-z0-9]+/gi, '_')}.png` });
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const funde = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run(o: unknown): Promise<{ violations: { id: string; nodes: { target: string[]; failureSummary: string }[] }[] }> } }).axe;
    return (await axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} – ${n.failureSummary.split('\n')[1]?.trim()}`).join(' | ')}`);
  });
  expect(funde).toEqual([]);
});
test('Suchdialog ist prüfbar und schließt mit Escape', async ({ page }) => {
  await mitStand(page); await page.goto('/'); await page.getByRole('button', { name: 'Suchen' }).click(); await page.keyboard.type('Rom');
  await expect(page.getByRole('option').first()).toBeVisible(); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toBeHidden();
});
