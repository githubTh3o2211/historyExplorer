import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { abweichung, gleichmaessigZeichnen, karteFertig, merkeBild, mitStand } from './hilfe.ts';

test.describe('Zeitleiste', () => {
  test.beforeEach(async ({ page }) => { await mitStand(page); await page.goto('/zeitleiste'); });
  const stand = (page: import('@playwright/test').Page) => page.locator('.zl-knoepfe output').first();

  test('Tastatur und Knöpfe zoomen und verschieben, die Adresse folgt', async ({ page }) => {
    await expect(stand(page)).toBeVisible(); const alles = await stand(page).textContent();
    await page.getByRole('button', { name: 'Vergrößern', exact: true }).click();
    await expect(stand(page)).not.toHaveText(alles!); const halb = await stand(page).textContent();
    await page.locator('.zl-flaeche').focus(); await page.keyboard.press('ArrowRight');
    await expect(stand(page)).not.toHaveText(halb!);
    await page.waitForTimeout(600); await expect(page).toHaveURL(/von=.*bis=/);
    const vorNeuladen = await stand(page).textContent(); await page.reload();
    await expect(stand(page)).toHaveText(vorNeuladen!);
    await page.locator('.zl-flaeche').focus(); await page.keyboard.press('Home');
    await expect(stand(page)).toHaveText(alles!);
  });
  test('Strg und Mausrad zoomen, das Rad allein nicht', async ({ page }) => {
    const alles = (await stand(page).textContent())!;
    await page.locator('.zl-flaeche').hover();
    await page.mouse.wheel(0, -40); await page.waitForTimeout(200); await expect(stand(page)).toHaveText(alles);
    await page.keyboard.down('Control'); await page.mouse.wheel(0, -400); await page.keyboard.up('Control');
    await expect(stand(page)).not.toHaveText(alles);
  });
  test('Zoom reicht bis auf einzelne Tage', async ({ page }) => {
    await page.goto('/zeitleiste?von=1989.85&bis=1989.87');
    await expect(page.locator('.zl-achse')).toContainText(/9\. 11\./);
    await expect(page.locator('.zl-punkt', { hasText: 'Berliner Mauer' })).toBeVisible();
  });
  test('Ziehen verschiebt und wählt nichts aus, danach geht die Tastatur weiter', async ({ page }) => {
    await page.goto('/zeitleiste?von=1700&bis=1900');
    const vorher = (await stand(page).textContent())!, f = (await page.locator('.zl-flaeche').boundingBox())!;
    await page.mouse.move(f.x + 700, f.y + 90); await page.mouse.down(); await page.mouse.move(f.x + 500, f.y + 90, { steps: 6 }); await page.mouse.up();
    await expect(stand(page)).not.toHaveText(vorher); await expect(page.locator('.zl-karte')).toHaveCount(0);
    await page.locator('.zl-punkt').first().focus(); await page.keyboard.press('Enter');
    await expect(page.locator('.zl-karte')).toBeVisible();
  });
  test('Filter engen ein und lassen sich zurücksetzen', async ({ page }) => {
    const eintraege = page.locator('.karten-liste li'); await page.getByText('Zeitleiste als Liste lesen').click();
    const alle = await eintraege.count(); expect(alle).toBeGreaterThan(200);
    await page.getByRole('combobox', { name: /^Region/ }).selectOption('ozeanien');
    await expect.poll(() => eintraege.count()).toBeLessThan(alle);
    await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
    await expect.poll(() => eintraege.count()).toBe(alle);
  });
  test('Zwei Zeiträume stehen untereinander', async ({ page }) => {
    await page.getByRole('button', { name: 'Zwei Zeiträume vergleichen' }).click();
    await expect(page.locator('.zeitleiste')).toHaveCount(2); await expect(page).toHaveURL(/von2=/);
  });
});

test.describe('Karte und Zeitreise', () => {
  test('ein neues Jahr lädt den passenden Kartenstand', async ({ page }) => {
    await mitStand(page); await page.goto('/zeitreise?jahr=1500'); await karteFertig(page, 1500);
    const feld = page.getByRole('textbox', { name: /Jahr/ }).first();
    await feld.fill('44 v. Chr.'); await feld.press('Enter');
    await expect(page).toHaveURL(/jahr=-44/); await expect(page.locator('.weltkarte canvas')).not.toHaveAttribute('data-stand', '1500');
    await expect(page.locator('main')).toContainText('Caesar');
    await feld.fill('unsinn'); await feld.press('Enter'); await expect(page.getByRole('alert')).toContainText('1789 oder 44 v. Chr.');
  });
  test('Vergrößern, Tastatur und Ganz ändern das Bild', async ({ page }) => {
    await mitStand(page); await gleichmaessigZeichnen(page); await page.goto('/karte?jahr=1914'); await karteFertig(page); await page.waitForTimeout(400);
    await merkeBild(page); await page.getByRole('button', { name: 'Vergrößern' }).click(); await expect.poll(() => abweichung(page)).toBeGreaterThan(1000);
    await page.getByRole('button', { name: 'Ganz' }).click(); await expect.poll(() => abweichung(page)).toBe(0);
    await page.locator('.weltkarte canvas').focus(); await page.keyboard.press('+'); await expect.poll(() => abweichung(page)).toBeGreaterThan(1000);
    await page.keyboard.press('0'); await expect.poll(() => abweichung(page)).toBe(0);
  });
  test('ein Klick auf ein Gebiet nennt es', async ({ page }) => {
    await mitStand(page); await page.goto('/karte?jahr=1960'); await karteFertig(page); await page.waitForTimeout(400);
    const f = (await page.locator('.weltkarte canvas').boundingBox())!; let name = '';
    // Sucht mit der Maus ein Gebiet, weil die Lage von der Fenstergröße abhängt.
    for (let x = 0.5; x < 0.85 && !name; x += 0.05) { await page.mouse.move(f.x + f.width * x, f.y + f.height * 0.35); await page.waitForTimeout(60); const z = page.locator('.karten-zeiger strong'); if (await z.count()) { name = (await z.textContent())!; if (/Einträge/.test(name)) name = ''; else await page.mouse.click(f.x + f.width * x, f.y + f.height * 0.35); } }
    expect(name).not.toBe(''); await expect(page.locator('.auskunft')).toContainText(name);
  });
  test('zwei Jahre lassen sich nebeneinander stellen', async ({ page }) => {
    await mitStand(page); await page.goto('/karte?jahr=1914'); await page.getByRole('button', { name: 'Zwei Jahre vergleichen' }).click();
    await expect(page.locator('.weltkarte')).toHaveCount(2); await page.getByRole('button', { name: 'Zwei Jahre vergleichen' }).click(); await expect(page.locator('.weltkarte')).toHaveCount(1);
  });
});

test.describe('Suche', () => {
  test('per Tastatur zum Eintrag', async ({ page }) => {
    await mitStand(page); await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await page.keyboard.press('Control+k');
    const d = page.getByRole('dialog', { name: 'Suche' }); await expect(d.getByRole('combobox')).toBeFocused();
    await page.keyboard.type('mansa musa'); await expect(d.getByRole('option').first()).toContainText('Mansa Musa');
    await page.keyboard.press('Enter'); await expect(page).toHaveURL(/mansa-musa/); await expect(d).toBeHidden();
  });
  test('Strg+K wirkt, sobald die Seite zu sehen ist', async ({ page }) => {
    // Drückt die Taste im selben Augenblick, in dem die Überschrift erscheint.
    await page.addInitScript(() => new MutationObserver((_, o) => { const h = document.querySelector('h1'); if (h) { o.disconnect(); h.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); } }).observe(document, { childList: true, subtree: true }));
    await mitStand(page); await page.goto('/'); await expect(page.getByRole('dialog', { name: 'Suche' }).getByRole('combobox')).toBeFocused();
  });
  test('eine Jahreszahl führt in die Zeitreise', async ({ page }) => {
    await mitStand(page); await page.goto('/ereignisse'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await page.keyboard.press('Control+k');
    const d = page.getByRole('dialog', { name: 'Suche' }); await expect(d.getByRole('combobox')).toBeFocused(); await page.keyboard.type('1789');
    await expect(d.getByRole('option').first()).toContainText('Zeitreise'); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/zeitreise\?jahr=1789/);
  });
});

test('eine Quizrunde läuft bis zum Ergebnis und speichert es', async ({ page }) => {
  let gesichert: { quiz?: Record<string, { gesamt: number }> } = {};
  await page.route('**/api/fortschritt', (r) => { if (r.request().method() === 'GET') return r.fulfill({ json: { version: 1 } }); gesichert = r.request().postDataJSON(); return r.fulfill({ status: 204 }); });
  await page.goto('/quiz/fruehmittelalter');
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`Aufgabe ${i + 1} von 10`)).toBeVisible();
    const ohne = page.getByRole('button', { name: 'Ohne Karte lösen' }), folge = page.getByRole('button', { name: 'Reihenfolge prüfen' });
    if (await ohne.count()) await ohne.click();
    if (await folge.count()) { await page.getByRole('button', { name: /später einordnen/ }).first().click(); await folge.click(); } else await page.locator('button.antwort').first().click();
    await expect(page.locator('.frage')).toContainText(/Richtig|Nicht ganz/);
    await page.getByRole('button', { name: /Nächste Aufgabe|Ergebnis ansehen/ }).click();
  }
  await expect(page.getByRole('heading', { name: /von 10 richtig/ })).toBeVisible();
  await expect.poll(() => gesichert.quiz?.fruehmittelalter?.gesamt).toBe(10);
});

test('auf dem Handy öffnet das Menü und führt weiter', async ({ page }) => {
  await mitStand(page); await page.setViewportSize({ width: 390, height: 780 }); await page.goto('/');
  await page.getByRole('button', { name: 'Menü' }).click(); await page.getByRole('link', { name: 'Zeitleiste', exact: true }).click();
  await expect(page).toHaveURL(/zeitleiste/); await expect(page.locator('#hauptmenue')).not.toHaveClass(/offen/);
});

test('Darstellung und Fortschritt überstehen einen Neustart des Servers, der Browser speichert nichts', async ({ page, context }) => {
  const port = 4497, datei = '.cache/tmp/e2e-neustart.json'; rmSync(datei, { force: true });
  const starte = async () => { const k = spawn(process.execPath, ['backend/server.mjs'], { env: { ...process.env, PORT: String(port), HISTORY_DATA_FILE: datei }, stdio: 'ignore' }); await expect.poll(() => fetch(`http://127.0.0.1:${port}/api/fortschritt`).then((r) => r.ok, () => false)).toBe(true); return k; };
  const halt = (k: ReturnType<typeof spawn>) => new Promise<void>((f) => { k.once('exit', () => f()); k.kill(); });
  let server = await starte();
  try {
    await page.goto(`http://127.0.0.1:${port}/ereignis/mauerfall`);
    const gespeichert = page.waitForResponse((r) => r.request().method() === 'PUT' && r.ok());
    await page.getByRole('button', { name: 'Hell darstellen' }).click(); await gespeichert;
    await expect(page.locator('html')).toHaveAttribute('data-darstellung', 'hell');
    await halt(server); server = await starte(); await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-darstellung', 'hell');
    const lokal = await page.evaluate(async () => ({ l: localStorage.length, s: sessionStorage.length, d: (await indexedDB.databases()).length, c: (await caches.keys()).length }));
    expect(lokal).toEqual({ l: 0, s: 0, d: 0, c: 0 }); expect(await context.cookies()).toEqual([]);
  } finally { await halt(server); rmSync(datei, { force: true }); }
});
