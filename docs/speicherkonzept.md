# Speicherkonzept

Alles, was zum Projekt gehört, liegt im Projektordner auf F:.

| Was | Wo |
| --- | --- |
| Lernfortschritt und Einstellungen | `data/fortschritt.json` |
| Fertige Anwendung | `dist/` |
| Pakete | `node_modules/` |
| npm-Cache, temporäre Dateien, Testbilder, Kartenrohdaten | `.cache/` |

- `scripts/lauf.mjs` startet Vite, TypeScript, Vitest und Playwright so, dass sie `.cache` benutzen. Für `npm ci` und `npm install` vorher `. .\scripts\env.ps1` ausführen.
- Die Anwendung nutzt weder Cookies noch localStorage, sessionStorage, IndexedDB oder Cache Storage. Ein Test prüft das. Der Server schickt `no-store`, damit der Browser Seiten nicht in seinem Profil auf C: ablegt.
- Playwright benutzt das installierte Chrome mit einem Profil in `.cache/tmp` und ohne Grafikkarte, weil deren Treiber sonst auf C: schreibt.
- `npm run check:speicherort` sucht nach Verknüpfungen aus dem Projekt heraus und nach Pfaden auf C:.

Den Fortschritt sichern heißt: `data/fortschritt.json` kopieren. Löschen setzt ihn zurück. Eine beschädigte Datei überschreibt die Anwendung nicht.

## Docker

Der Ordner `data` ist in den Container eingebunden, der Fortschritt bleibt also auf F:. Abbilder liegen dort, wo Docker Desktop seine Daten ablegt, auf diesem Rechner in `F:\docker`. Damit auch das Befehlszeilenprogramm nichts auf C: schreibt, in PowerShell vorher:

    $env:DOCKER_CONFIG = "$PWD\.cache\docker"
    $env:BUILDX_CONFIG = "$PWD\.cache\buildx"
    $env:DOCKER_HOST = "npipe:////./pipe/dockerDesktopLinuxEngine"

Protokolle, die Docker Desktop selbst führt, lassen sich so nicht umleiten.
