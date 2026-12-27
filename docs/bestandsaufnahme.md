# Bestandsaufnahme der Referenzprojekte

Untersucht wurden Physics Explorer (`physics`), Chemistry Explorer (`chemymaster`) und Mathematics Explorer (`mathematikExplorer`). Sie wurden nur gelesen.

## Gemeinsame Technik

| Bereich | Alle drei Projekte | History Explorer |
| --- | --- | --- |
| Oberfläche | React 19, TypeScript, Vite, React Router | gleich |
| Inhalte | YAML, mit zod geprüft, beim Bauen eingelesen | gleich |
| Fortschritt | JSON-Datei über einen kleinen Node-Server | gleich |
| 3D | three.js mit React Three Fiber | entfällt, der Globus ist mit d3-geo gezeichnet |
| Formeln | KaTeX | entfällt |
| Tests | Vitest, Playwright mit installiertem Chrome | gleich, dazu axe-core |
| Schriften | Archivo und STIX Two Text, lokal ausgeliefert | gleich |

Vorlage für den Aufbau war Chemistry Explorer: `src/app`, `src/components`, `src/content`, `src/pages`, `src/services`, `src/styles`, dazu `backend`, `content`, `docker`, `docs`, `scripts` und `tests`.

## Design-System

`src/styles/app.css` stammt aus Chemistry Explorer. Ergänzungen für Geschichte stehen getrennt in `src/styles/geschichte.css`.

| Zweck | Variable | Dunkel | Hell |
| --- | --- | --- | --- |
| Hintergrund | `--nacht` | `#0c2028` | `#f2f6f3` |
| Karte und Startbild | `--buehne` | `#07161c` | `#e3ecea` |
| Fläche | `--flaeche` | `#13303a` | `#e1ebe8` |
| Linie | `--linie` | `#2f5663` | `#a7c0c0` |
| Text | `--text` | `#ecf1ec` | `#0d2831` |
| Nebentext | `--leise` | `#a9c0c2` | `#41606a` |
| Hauptaktion und Auswahl | `--natrium` | `#f5b94a` | `#f5b94a` |

- Überschriften und Bedienelemente nutzen Archivo, Lesetexte STIX Two Text.
- Dunkel ist die Voreinstellung. Karten und Startbild bleiben auch in der hellen Darstellung dunkel.
- Gelb steht nur für Auswahl und Hauptaktion. Jeder Weltteil hat eine eigene Farbe (`ton(region)`), die auf Zeitleiste, Listen und Seitenkopf gleich ist.
- Tastaturfokus ist überall sichtbar, Bewegung lässt sich abschalten.

## Was für Geschichte neu ist

Zeitrechnung ohne Jahr 0, Weltkarte mit historischen Grenzen, zoombare Zeitleiste, Einstufung von Aussagen (gesichert, Deutung, umstritten) und der Abgleich von Jahreszahlen mit den Quellen.
