# Datenmodell

Verbindlich ist [src/content/schema.ts](../src/content/schema.ts). Unbekannte Felder, fehlende Pflichtangaben und Verweise ins Leere brechen den Build ab.

| Art | Datei in `content/` | Besonderheiten |
| --- | --- | --- |
| Ereignis | `ereignisse/<epoche>.yaml` | Ursachen, Folgen, Einordnung, Gewicht 1 bis 3 |
| Person | `personen/*.yaml` | Entscheidungen, Bedeutung, Kontroverse |
| Staat oder Reich | `reiche/*.yaml` | Kartennamen, Herrscher, zehn Themenabschnitte |
| Konflikt | `konflikte.yaml` | Parteien mit Interessen, Phasen, Folgen für Zivilisten |
| Alltag | `alltag.yaml` | mindestens drei Bilder aus Zeit und Ort |
| Technik | `technik.yaml` | Entwicklung, Wirkung, Schattenseiten |
| Quelle zum Lesen | `dokumente.yaml` | Auszug mit Herkunft der Übersetzung, Perspektive, Grenzen |
| Weg | `wege.yaml` | Linien aus Orten, Genauigkeit |
| Vergleich | `vergleiche.yaml` | mindestens vier Kriterien |
| Zusammenhang | `zusammenhaenge.yaml` | Knoten und Kanten, Grenzen des Schaubilds |
| Frage | `fragen.yaml` | genau eine richtige Antwort, Erklärung zu jeder |
| Lernpfad | `lernpfade.yaml` | Schritte als Verweise |
| Nachweis | `quellen.yaml`, `quellen-lehrwerk.yaml` | Titel und https-Adresse |
| Ort, Region, Epoche, Glossar | gleichnamige Dateien | |

## Zeitangaben

| Schreibweise | Bedeutung |
| --- | --- |
| `1789` oder `44 v. Chr.` | ein Jahr |
| `09.11.1989` | ein Tag |
| `1914 – 1918` | Zeitraum |
| `um 1000` | ungefähr |
| `9. Jh.` | Jahrhundert |
| `seit 1991` | dauert an |

## Verweise

Verweise haben die Form `art:id`, zum Beispiel `ereignis:mauerfall`.

## Einordnung

`gesichert` steht für gut belegte Tatsachen, `deutung` für eine verbreitete Erklärung der Forschung, `umstritten` für offene Fragen.
