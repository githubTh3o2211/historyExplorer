import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useTitel } from '../components/Bausteine';
import { DATENSTAND, dokumente, ereignisse, konflikte, kartenJahre, personen, reiche, technik } from '../content';
import { useQuellen } from '../content/voll';
import { normal } from '../services/suche';
import { jahrText } from '../zeit/datum';

const ART = { lehrwerk: 'Lehrwerke', fachbuch: 'Fachbücher', aufsatz: 'Aufsätze', museum: 'Museen', archiv: 'Archive', nachschlagewerk: 'Nachschlagewerke', behoerde: 'Behörden und Organisationen', edition: 'Editionen', daten: 'Datensätze' } as const;
export default function Literatur() {
  useTitel('Literatur und Datenstand');
  const { liste, belege } = useQuellen(), { hash } = useLocation(), [q, setQ] = useState(''), w = normal(q), n = (s: string) => Object.values(belege.stand).filter((x) => x === s).length;
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' }); }, [hash]);
  return (
    <div className="seite">
      <header className="seiten-kopf"><h1>Literatur und Datenstand</h1><p className="vorspann">Woher die Angaben stammen, wie sie geprüft wurden und wo die Grenzen liegen.</p></header>
      <div className="zweispaltig">
        <section><h2>Datenstand</h2><div className="text"><p>Angaben zu laufenden Ereignissen wurden bis zum <strong>{DATENSTAND}</strong> geprüft. Was danach geschah, fehlt hier.</p><p>Die Sammlung umfasst {ereignisse.length} Ereignisse, {personen.length} Personen, {reiche.length} Staaten und Reiche, {konflikte.length} Konflikte, {technik.length} technische Entwicklungen und {dokumente.length} Quellen. Sie wählt aus und ist nicht vollständig. Besonders für Ozeanien, das südliche Afrika und Südamerika vor 1400 gibt es Lücken.</p></div></section>
        <section><h2>Wie geprüft wurde</h2><div className="text"><p>Jeder Eintrag nennt seine Quellen. Ein Programm hat die Jahreszahlen der Einträge auf den angegebenen Seiten gesucht: {n('ja')} Einträge ganz, {n('teilweise')} teilweise und {n('nein')} nicht wiedergefunden, {n('offen')} ohne prüfbares Jahr. Das Ergebnis steht unter jedem Eintrag.</p><p>Dieser Abgleich bestätigt Zahlen, keine Deutungen. Eine Durchsicht durch Fachleute gab es bisher nicht. Deutsche Fassungen von Quellentexten sind eigene Arbeitsübersetzungen, wenn nichts anderes dabeisteht.</p></div></section>
        <section><h2>Lizenz</h2><div className="text"><p>History Explorer ist frei und kostenlos. Das Programm steht unter GPL-3.0, die eigenen Texte stehen unter CC BY 4.0. Der <a href="https://github.com/githubTh3o2211/historyExplorer" target="_blank" rel="noreferrer">Quellcode liegt auf GitHub</a>. Für die Vorlagen der Quellentexte gelten eigene Rechte.</p></div></section>
        <section id="karten"><h2>Kartendaten</h2><div className="text"><p>Die Grenzen stammen aus dem freien Datensatz „historical-basemaps“ von André Ourednik (Lizenz GPL-3.0). Er enthält {kartenJahre.length} hier verwendete Zeitschnitte von {jahrText(kartenJahre[0])} bis {kartenJahre.at(-1)}. Zwischen zwei Zeitschnitten zeigt die Karte den früheren.</p><p>Der Datensatz ist eine Annäherung. Grenzen vor 1815 gelten hier alle als ungefähr und sind gestrichelt. Nach 2012 gibt es keine neue Karte, Änderungen wie die Annexion der Krim 2014 sind deshalb nicht eingezeichnet. Eine Fläche auf der Karte ist kein Urteil über Gebietsansprüche.</p></div></section>
        <section><h2>Kalender</h2><div className="text"><p>Ein Jahr 0 gibt es nicht: Auf 1 v. Chr. folgt 1 n. Chr. Tagesdaten vor dem 15. Oktober 1582 stehen im julianischen Kalender, die Umrechnung steht beim Eintrag.</p></div></section>
      </div>
      <section className="block" aria-labelledby="h-verzeichnis">
        <h2 id="h-verzeichnis">Verzeichnis der {liste.length} Quellen</h2>
        <div className="filter"><label>Suchen<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Titel, Autor oder Herausgeber" /></label></div>
        {(Object.keys(ART) as (keyof typeof ART)[]).map((a) => { const l = liste.filter((x) => x.art === a && (!w || normal(`${x.titel} ${x.autor ?? ''} ${x.verlag ?? ''}`).includes(w))); return l.length > 0 && <section key={a} className="literatur"><h3>{ART[a]}</h3><ul className="quellen">{l.map((x) => <li key={x.id} id={x.id}><a href={x.url} target="_blank" rel="noreferrer">{x.titel}</a> <small>{[x.autor, x.verlag, x.jahr].filter(Boolean).join(', ')}{x.hinweis && `. ${x.hinweis}`}</small></li>)}</ul></section>; })}
      </section>
    </div>
  );
}
