# Tests

Letzter vollständiger Lauf: 27.12.2026, Windows 11, Node.js 26, installiertes Chrome.

| Lauf | Umfang | Ergebnis |
| --- | --- | --- |
| `npm test` | 132 Tests | alle bestanden |
| `npm run test:e2e` | 131 Tests, gut 2 Minuten | alle bestanden |
| `npm run check:inhalte` | alle Einträge und Verweise | ohne Fehler |
| `npm run check:quellen` | 437 Quellen | 392 erreichbar, 45 ohne Serverantwort |
| `npm run check:speicherort` | Projektordner | ohne Befund |

## Unit- und Integrationstests (`tests/unit`)

- **datum:** Zeitangaben lesen, fehlendes Jahr 0, julianischer und gregorianischer Kalender
- **inhalte:** Aufbau, Verweise, Regeln für Texte
- **zeitleiste:** Anordnung ohne Überlappung, Leistung mit 20.000 Einträgen
- **lernen:** volle Quizrunde für jede Epoche und Stufe, eindeutige Lösungen
- **suche, karte, api:** Treffer und Filter, Kartenstände, Schutz und Verhalten des Servers

## Tests im Browser (`tests/e2e`)

Sie prüfen die gebaute Anwendung, deshalb vorher `npm run build` ausführen. Jeder Lauf nutzt eine eigene Fortschrittsdatei in `.cache/tmp`.

- **rauch:** 24 Adressen in den Breiten 1360, 820 und 390 Pixel. Keine Konsolenfehler, keine Anfragen an fremde Adressen, kein seitliches Überlaufen.
- **bedienung:** Zeitleiste und Karte mit Maus und Tastatur, Filter, Suche, eine ganze Quizrunde, Menü auf dem Handy. Darstellung und Fortschritt überstehen einen Neustart des Servers, im Browser wird nichts gespeichert.
- **barrierefrei:** 21 Seiten in heller und dunkler Darstellung nach WCAG 2.1 A und AA mit axe-core.

## Docker

Von Hand geprüft: Abbild gebaut, Seite und Schnittstelle abgerufen, Fortschritt geschrieben, Container neu gestartet, Fortschritt war noch da. Verwendet wurde `docker run`. Die Compose-Datei ist nur auf gültigen Aufbau geprüft.

## Nicht geprüft

- Firefox, Safari und echte Mobilgeräte
- Bedienung mit einem Screenreader. axe-core findet nur einen Teil möglicher Hürden.
- Fachliche Richtigkeit über den Abgleich der Jahreszahlen hinaus
