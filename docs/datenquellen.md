# Quellen und Kartendaten

## Nachweise

469 Nachweise stehen in `content/quellen.yaml` und `content/quellen-lehrwerk.yaml`. In der Anwendung sind sie unter „Literatur und Datenstand“ und bei jedem Eintrag zu sehen. Am häufigsten vertreten sind das Office of the Historian (USA), LeMO vom Deutschen Historischen Museum, Livius.org, die Stanford Encyclopedia of Philosophy und Buchnachweise über Open Library.

`npm run check:quellen` ruft die Seiten auf und sucht die Jahreszahlen der Einträge im Hauptinhalt. Stand 27.12.2026:

| Ergebnis | Anzahl |
| --- | --- |
| Quellen erreichbar | 420 |
| Quellen ohne Serverantwort (Open Library) | 49 |
| Einträge, deren Jahreszahlen alle gefunden wurden | 328 |
| nur teilweise gefunden | 0 |
| nicht gefunden | 0 |
| ohne prüfbares Jahr | 4 |

Für Einträge, die zuvor nur auf OpenStax und Büchern beruhten, kamen Nachschlagewerke, Museums- und Universitätsseiten hinzu, vor allem EBSCO Research Starters und Encyclopedia.com. Das sind Überblicksdarstellungen, keine Forschungsliteratur. World History Encyclopedia, Metropolitan Museum, UNESCO, Britannica und Te Ara lehnen automatische Abrufe ab und sind deshalb nicht als Beleg eingetragen.

Der Abgleich bestätigt Zahlen, keine Deutungen. Er erkennt auch nicht, ob eine Zahl im passenden Zusammenhang steht. Deshalb hat Claude, ein KI-Modell, am 27.12.2026 zu jedem Jahr aller 328 Einträge die Textstellen durchgesehen. 27 Einträge hatten mindestens einen Zufallstreffer, drei weitere waren nur knapp belegt. Beim Salzmarsch meinte die 1930 zum Beispiel einen Putsch in Argentinien. Alle 30 haben seitdem eine Quelle, die das Jahr im passenden Zusammenhang nennt. Schon vorher waren vier Zufallstreffer behoben worden. Wer neue Einträge anlegt, muss die Textstelle selbst ansehen. Das Ergebnis steht bei jedem Eintrag. Eine Durchsicht durch Fachleute gab es nicht.

## OpenStax

Die Lehrbücher stehen unter CC BY-NC-SA und schließen die Nutzung durch Sprachmodelle aus. Aus ihrem Text wurde nichts übernommen, `npm run check:quellen` sucht dort nur nach Jahreszahlen.

Bei der Durchsicht der Textstellen am 27.12.2026 wurden Claude versehentlich auch kurze Ausschnitte von meist rund 200 Zeichen aus diesen Lehrbüchern angezeigt. Das widerspricht der Vorgabe des Verlags. Die Textkopien wurden danach gelöscht. Die 32 neuen Quellen stammen von anderen Anbietern.

## Quellentexte

Die 19 Quellentexte enthalten kurze Auszüge. Deutsche Fassungen sind meist eigene Arbeitsübersetzungen, oft nach einer englischen Übersetzung, und nicht fachlich geprüft. Einige der englischen Vorlagen sind neueren Datums, etwa zum Ashoka-Edikt und zur Magna Carta. Herkunft und Bearbeitung stehen bei jedem Text. Vor einer Veröffentlichung sind die Rechte an den Vorlagen zu prüfen.

## Karten

- **Historische Grenzen:** „historical-basemaps“ von André Ourednik, GPL-3.0, fester Stand `2bc211ee`. Daraus baut `npm run karten:bauen` 46 vereinfachte Karten mit deutschen Namen (`content/karten/namen.yaml`).
- **Küsten:** Natural Earth über das Paket `world-atlas`, gemeinfrei.
- Der Stand 1492 fehlt, weil er eine andere Quelle mit fast 2000 Einzelgebieten mischt. 1872, 1873 und 1879 gleichen ihren Nachbarn.
- Der letzte Stand ist 2012. Spätere Änderungen zeigt die Karte nicht.
- Vor 1815 sind Grenzen Annäherungen. Viele Gesellschaften hatten keine festen Grenzen, sie sind als Kulturräume gekennzeichnet.
