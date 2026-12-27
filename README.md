# History Explorer

Weltgeschichte von 1000 v. Chr. bis heute auf Karte und Zeitleiste. Läuft vollständig lokal, ohne Konto und ohne Telemetrie. Gehört zur selben Familie wie Physics, Chemistry und Mathematics Explorer.

## Installieren

Benötigt Node.js 22 oder neuer. Im Projektordner:

    . .\scripts\env.ps1
    npm ci
    npm run build

Die erste Zeile gilt für PowerShell und legt Caches und temporäre Dateien in `.cache` statt auf C: ab.

## Starten

`History Explorer starten.cmd` doppelklicken oder `npm start` ausführen und http://127.0.0.1:4473 öffnen. Für die Entwicklung: `npm run dev` (Port 5473).

Mit Docker: `docker compose -f docker/compose.yaml up --build`. Wer auch die Einstellungen von Docker auf F: halten will, liest vorher [docs/speicherkonzept.md](docs/speicherkonzept.md).

## Prüfen

| Befehl | Prüft |
| --- | --- |
| `npm test` | Zeitrechnung, Inhalte, Suche, Zeitleiste, Quiz, Karten, Speicher |
| `npm run build`, dann `npm run test:e2e` | alle Seiten, Bedienung und Barrierefreiheit im installierten Chrome |
| `npm run check:inhalte` | Aufbau und Verweise aller Einträge |
| `npm run check:quellen` | Erreichbarkeit der Quellen und Jahreszahlen (braucht Internet) |
| `npm run check:speicherort` | ob alles im Projektordner bleibt |

## Dokumentation

- [Stand und bekannte Grenzen](docs/status.md)
- [Umsetzungsplan](docs/umsetzungsplan.md)
- [Bestandsaufnahme der Referenzprojekte und Design-System](docs/bestandsaufnahme.md)
- [Architektur](docs/architektur.md)
- [Datenmodell](docs/datenmodell.md)
- [Quellen und Kartendaten](docs/datenquellen.md)
- [Neue Inhalte ergänzen](docs/neue-inhalte.md)
- [Speicherkonzept](docs/speicherkonzept.md)
- [Tests](docs/tests.md)

## Lizenzen

History Explorer ist frei und kostenlos. Jeder darf ihn nutzen, verändern und weitergeben.

- **Programmcode:** Copyright 2026 History Explorer contributors, GPL-3.0 ([LICENSE](LICENSE)). Wer eine veränderte Fassung weitergibt, muss ihren Quellcode unter derselben Lizenz mitgeben.
- **Historische Grenzen** in `public/karten`: aus „historical-basemaps“ von André Ourednik, ebenfalls GPL-3.0.
- **Eigene Texte:** CC BY 4.0 ([LICENSE-CONTENT](LICENSE-CONTENT)), Nennung „History Explorer contributors“ genügt.
- **Nicht abgedeckt:** die fremden Vorlagen der Quellentexte in `content/dokumente.yaml`. Einige sind neueren Datums, ihre Rechte sind noch nicht geprüft.
