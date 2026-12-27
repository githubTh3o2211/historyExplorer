import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleProgress } from '../../backend/progress-api.mjs';

const ordner = resolve('.cache/tmp/api-test'), datei = resolve(ordner, 'fortschritt.json');
let server: Server, url: string;
beforeAll(async () => {
  server = createServer((q, s) => void handleProgress(q, s, datei));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { server.close(); rmSync(ordner, { recursive: true, force: true }); });
beforeEach(() => { rmSync(ordner, { recursive: true, force: true }); mkdirSync(ordner, { recursive: true }); });
const put = (body: string, kopf: Record<string, string> = { 'X-History-Explorer': '1' }) => fetch(url, { method: 'PUT', body, headers: kopf });

describe('Lernfortschritt speichern', () => {
  it('liefert ohne Datei ein leeres Objekt', async () => expect(await (await fetch(url)).json()).toEqual({}));
  it('schreibt und liest zurück', async () => {
    expect((await put('{"grad":3}')).status).toBe(200);
    expect(await (await fetch(url)).json()).toEqual({ grad: 3 });
  });
  it('übersteht viele gleichzeitige Zugriffe', async () => {
    const alle = await Promise.all(Array.from({ length: 60 }, (_, i) => (i % 2 ? fetch(url) : put(JSON.stringify({ i })))));
    expect(alle.map((r) => r.status)).toEqual(Array(60).fill(200));
    expect(JSON.parse(readFileSync(datei, 'utf8'))).toEqual({ i: 58 });
  });
  it('lehnt Zugriffe ohne eigenen Header, defektes JSON und Übergröße ab', async () => {
    expect((await put('{}', {})).status).toBe(403);
    expect((await put('{kaputt')).status).toBe(400);
    expect((await put('[]')).status).toBe(400);
    expect((await put(JSON.stringify({ x: 'a'.repeat(210_000) })).then((r) => r.status, () => 413))).toBe(413);
  });
  it('lehnt fremde Hostnamen ab', async () => {
    const status = await new Promise((r) => request(url, { headers: { Host: 'boese.example' } }, (a) => { a.resume(); r(a.statusCode); }).end());
    expect(status).toBe(403);
  });
  it('überschreibt eine beschädigte Datei beim Lesen nicht', async () => {
    const still = vi.spyOn(console, 'error').mockImplementation(() => {});
    writeFileSync(datei, '{halb');
    expect((await fetch(url)).status).toBe(500);
    expect(readFileSync(datei, 'utf8')).toBe('{halb');
    still.mockRestore();
  });
});
