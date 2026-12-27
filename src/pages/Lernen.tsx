import { Link } from 'react-router';
import { GRADE, useFortschritt } from '../app/store';
import { StufenWahl, useTitel } from '../components/Bausteine';
import { ARTEN, epochen, lernpfade, verweis } from '../content';
import { zeitText } from '../zeit/datum';

export default function Lernen() {
  useTitel('Lernen');
  const { gesehen, quiz, fragen, grad } = useFortschritt(), fertig = (s: string) => (s.startsWith('quiz:') ? !!quiz[s.slice(5)] : !!gesehen[s]);
  const beantwortet = Object.values(fragen).reduce((s, f) => s + f.richtig + f.falsch, 0), richtig = Object.values(fragen).reduce((s, f) => s + f.richtig, 0);
  return (
    <div className="seite">
      <header className="seiten-kopf"><h1>Lernen</h1><p className="vorspann">Folge einem Lernpfad oder teste dich im Quiz. Dein Fortschritt bleibt auf diesem Rechner.</p></header>
      <div className="stand"><div className="reihe"><StufenWahl grad={grad} /><p className="leise">Die Stufe bestimmt, wie schwer die Fragen sind und welche Abschnitte schon aufgeklappt sind.</p></div><p>{Object.keys(gesehen).length} Seiten angesehen, {beantwortet} Aufgaben gelöst{beantwortet > 0 && `, davon ${Math.round((richtig / beantwortet) * 100)} % richtig`}.</p></div>
      <section className="block" aria-labelledby="h-quiz">
        <h2 id="h-quiz">Quiz</h2><p className="vorspann">Zehn Aufgaben je Runde: Fragen, Reihenfolgen und Suchaufgaben auf der Karte.</p>
        <ul className="quizliste">{[{ id: 'alle', titel: 'Alle Epochen gemischt', zeit: undefined }, ...epochen].map((e) => <li key={e.id}><Link to={`/quiz/${e.id}`}><strong>{e.titel}</strong><small>{e.zeit ? zeitText(e.zeit) : '3000 Jahre'}{quiz[e.id] && `, bestes Ergebnis ${quiz[e.id].richtig} von ${quiz[e.id].gesamt}`}</small></Link></li>)}</ul>
      </section>
      <section className="block" aria-labelledby="h-pfade">
        <h2 id="h-pfade">Lernpfade</h2>
        <div className="lernpfade">{lernpfade.map((p) => { const n = p.schritte.filter(fertig).length, weiter = p.schritte.find((s) => !fertig(s)); return (
          <details key={p.id} className="teil" open={n > 0 && !!weiter}><summary><h3>{p.titel}<small className="leise">{GRADE[p.grad]}, {n} von {p.schritte.length} Schritten</small></h3></summary>
            <p>{p.beschreibung}</p><progress value={n} max={p.schritte.length} aria-label={`Fortschritt: ${p.titel}`} />
            <ol className="pfadschritte">{p.schritte.map((s) => { const v = verweis(s)!; return <li key={s} className={fertig(s) ? 'fertig' : ''}><Link to={v.url}>{v.titel}</Link><small>{ARTEN[v.art]?.name ?? 'Quiz'}{fertig(s) && ', erledigt'}</small></li>; })}</ol>
            {weiter && <p><Link className="knopf" to={verweis(weiter)!.url}>{n ? 'Weiter' : 'Beginnen'}: {verweis(weiter)!.titel}</Link></p>}</details>); })}</div>
      </section>
    </div>
  );
}
