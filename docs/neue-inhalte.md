# Neue Inhalte ergänzen

1. Passende Datei in `content/` öffnen (Übersicht in [datenmodell.md](datenmodell.md)) und einen ähnlichen Eintrag kopieren.
2. Eine neue `id` aus Kleinbuchstaben, Ziffern und Bindestrichen vergeben.
3. Mindestens eine Quelle angeben. Fehlt sie im Verzeichnis, zuerst in `content/quellen.yaml` eintragen.
4. Prüfen: `npm run check:inhalte`. Mit Internet auch `npm run check:quellen`.
5. `npm run build` und die Seite ansehen. Bei laufendem `npm run dev` lädt sie von selbst neu.

## Beispiel

```yaml
- id: mauerfall
  titel: Fall der Berliner Mauer
  zeit: 09.11.1989
  typ: revolution
  themen: [politik, gesellschaft]
  regionen: [europa]
  orte: [berlin]
  gewicht: 1
  kurz: Ein bis zwei Sätze, die für sich stehen.
  folgen:
    - Mindestens eine Folge
  einordnung:
    - { art: umstritten, text: 'Worüber die Forschung streitet.' }
  quellen: [id-aus-dem-quellenverzeichnis]
```

## Regeln für Texte

- Nur schreiben, was die angegebene Quelle trägt. Keine erfundenen Zitate.
- Bei Opferzahlen Spannen nennen und sagen, woher sie kommen.
- Strittiges unter `einordnung` kennzeichnen.
- Bei Übersetzungen unter `bearbeitung` angeben, von wem sie stammen und ob sie gekürzt sind.
- Gewalt sachlich beschreiben und Betroffene nennen.

## Fragen

Jede Epoche braucht so viele Fragen, dass auf jeder Stufe eine Runde mit zehn Aufgaben entsteht. Ein Test prüft das.

## Neue Kartenstände

Das Jahr in `scripts/baue-karten.mjs` ergänzen, `npm run karten:bauen` ausführen und fehlende deutsche Namen in `content/karten/namen.yaml` nachtragen.
