# Architektur

```
content/*.yaml ──► content-plugin.ts ──► virtual:inhalte       (Kurzfassungen, sofort)
  (Texte)           prüft mit zod    ├──► virtual:voll/<art>    (lange Texte, beim Öffnen)
                                     └──► virtual:quellen       (Quellen und Abgleich)
historical-basemaps ──► scripts/baue-karten.mjs ──► public/karten/*.json

Browser ──► backend/server.mjs ──► dist/
                              └──► /api/fortschritt ──► data/fortschritt.json
```

## Ordner

| Ordner | Aufgabe |
| --- | --- |
| `src/zeit` | Zeitangaben lesen, rechnen und ausgeben |
| `src/content` | Datenmodell, Laden, Verweise zwischen Einträgen |
| `src/karte` | Weltkarte, Globus und Geometrie |
| `src/zeitleiste` | Anordnung (reine Funktion) und Anzeige |
| `src/lernen` | Quizrunden und Schaubilder |
| `src/services` | Suche, Jahrestage, Speicherschnittstelle |
| `src/pages` | eine Datei je Seite, erst beim Aufruf geladen |
| `backend` | Server ohne fremde Pakete |

## Zeit

Ein Jahr 0 gibt es nicht. `achse()` rechnet Jahre in eine lückenlose Zahlenachse um, `jahrVon()` zurück. Tagesdaten vor dem 15. Oktober 1582 gelten als julianisch, die Umrechnung steht beim Eintrag. Unsichere Angaben behalten ihre Genauigkeit, etwa „um 1000“ oder „9. Jh.“.

## Karte

Die Karte zeichnet auf eine Leinwand. Flächen werden einmal in der Grundgröße berechnet und beim Zoomen nur verschoben und vergrößert. Zu einem Jahr gehört der letzte frühere von 46 Kartenständen. Grenzen vor 1815 sind gestrichelt, weil sie nur ungefähr sind. Dieselben Angaben stehen als Liste unter der Karte.

## Zeitleiste

`ordneAn()` verteilt Einträge auf Reihen und fasst zu dichte Stellen zusammen. Wichtige Ereignisse haben Vorrang. Der Ausschnitt steht in der Adresse und lässt sich so weitergeben.

## Server

Er lauscht nur auf 127.0.0.1. Änderungen am Fortschritt brauchen die Kopfzeile `X-History-Explorer: 1`, damit fremde Webseiten nichts schreiben können. Für Konten und Abgleich zwischen Geräten sind `profil` und `geaendert` im Datenformat vorgesehen, umgesetzt ist beides nicht.
