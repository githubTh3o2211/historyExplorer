import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { GRADE, aendere, useFortschritt } from '../app/store';
import { StufenWahl, useTitel } from '../components/Bausteine';
import { Inline } from '../components/Text';
import { FRAGEARTEN, epocheNach, ereignisse, regionNach, regionen, reiche, verweis } from '../content';
import type { EreignisKurz, Grad } from '../content/schema';
import { useVoll } from '../content/voll';
import { Weltkarte } from '../karte/Weltkarte';
import { baueRunde, stellen, trifft, type Aufgabe } from '../lernen/aufgaben';
import { grenzen, jahrText, zeitText } from '../zeit/datum';

type Fertig = (ok: boolean) => void;
const Mehr = ({ link }: { link?: string }) => { const v = link && verweis(link); return v ? <p className="mehr-dazu"><Link to={v.url}>Nachlesen: {v.titel}</Link></p> : null; };

function Wahl({ a, fertig }: { a: Extract<Aufgabe, { art: 'wahl' }>; fertig: Fertig }) {
  const [wahl, setWahl] = useState<number | null>(null), f = a.frage;
  return (
    <fieldset className="frage">
      <legend><Inline>{f.frage}</Inline></legend>
      {f.zitat && <blockquote className="zitat">{f.zitat}</blockquote>}
      {f.antworten.map((x, i) => { const z = wahl !== null && (i === wahl || x.richtig); return <button key={x.t} type="button" disabled={wahl !== null} className={`antwort${z ? (x.richtig ? ' richtig' : ' falsch') : ''}`} onClick={() => { setWahl(i); fertig(x.richtig); }}><span>{z && <b>{x.richtig ? 'Richtig: ' : 'Nicht ganz: '}</b>}<Inline>{x.t}</Inline></span>{z && <small><Inline>{x.weil}</Inline></small>}</button>; })}
      {wahl !== null && <Mehr link={f.link} />}
    </fieldset>
  );
}
function Folge({ a, fertig }: { a: Extract<Aufgabe, { art: 'folge' }>; fertig: Fertig }) {
  const [liste, setListe] = useState<EreignisKurz[]>(a.gemischt), [ok, setOk] = useState<boolean>(), n = stellen(a.richtig, liste);
  const tausche = (i: number, j: number) => { const l = [...liste]; [l[i], l[j]] = [l[j], l[i]]; setListe(l); };
  return (
    <div className="frage">
      <p className="fragetext">Bringe die Ereignisse in die richtige Reihenfolge, das früheste zuerst.</p>
      <ol className="ordnen">{liste.map((e, i) => { const stimmt = a.richtig[i].id === e.id; return (
        <li key={e.id} className={ok === undefined ? '' : stimmt ? 'richtig' : 'falsch'}><span>{e.titel}{ok !== undefined && <small>{zeitText(e.zeit)}{!stimmt && ', falsche Stelle'}</small>}</span>
          {ok === undefined && <span className="reihe eng"><button type="button" className="knopf klein" disabled={i === 0} aria-label={`${e.titel} früher einordnen`} onClick={() => tausche(i, i - 1)}>↑</button><button type="button" className="knopf klein" disabled={i === liste.length - 1} aria-label={`${e.titel} später einordnen`} onClick={() => tausche(i, i + 1)}>↓</button></span>}</li>); })}</ol>
      {ok === undefined ? <div><button type="button" className="knopf haupt" onClick={() => { const r = n === liste.length; setOk(r); fertig(r); }}>Reihenfolge prüfen</button></div>
        : <div className={`antwort ${ok ? 'richtig' : 'falsch'}`} role="status"><span><b>{ok ? 'Richtig.' : `Nicht ganz: ${n} von ${liste.length} stehen richtig.`}</b></span>{!ok && <small>Richtig ist: {a.richtig.map((e) => `${e.titel} (${zeitText(e.zeit)})`).join(', dann ')}.</small>}</div>}
    </div>
  );
}
function Kartensuche({ a, fertig }: { a: Extract<Aufgabe, { art: 'karte' }>; fertig: Fertig }) {
  const [ok, setOk] = useState<boolean>(), [getippt, setGetippt] = useState(''), [liste, setListe] = useState(false);
  const loese = (r: boolean, t: string) => { if (ok !== undefined) return; setOk(r); setGetippt(t); fertig(r); };
  return (
    <div className="frage">
      <p className="fragetext">Die Karte zeigt die Welt im Jahr {jahrText(a.jahr)}. {liste ? <>In welcher Region lag „{a.reich.name}“?</> : <>Klicke auf ein Gebiet von „{a.reich.name}“.</>}</p>
      {!liste ? <Weltkarte jahr={a.jahr} hoehe="clamp(17rem, 48vh, 26rem)" namen={ok !== undefined} hervor={ok === undefined ? undefined : a.reich.karte} beschreibung="Stumme Weltkarte für die Suchaufgabe. Mit „Ohne Karte lösen“ gibt es Antworten zur Auswahl." onGebiet={(g) => g && loese(trifft(a.reich, g), g.n)} />
        : a.auswahl.map((r) => { const richtig = a.reich.regionen.includes(r), z = ok !== undefined && (richtig || getippt === r); return <button key={r} type="button" disabled={ok !== undefined} className={`antwort${z ? (richtig ? ' richtig' : ' falsch') : ''}`} onClick={() => loese(richtig, r)}><span>{z && <b>{richtig ? 'Richtig: ' : 'Nicht ganz: '}</b>}{regionNach.get(r)!.titel}</span></button>; })}
      {ok === undefined ? <div><button type="button" className="knopf klein" onClick={() => setListe(!liste)}>{liste ? 'Mit Karte lösen' : 'Ohne Karte lösen'}</button></div>
        : <div className={`antwort ${ok ? 'richtig' : 'falsch'}`} role="status"><span><b>{ok ? 'Richtig.' : liste ? 'Nicht ganz.' : `Nicht ganz: Das war „${getippt}“.`}</b></span><small>{a.reich.kurz}</small></div>}
      {ok !== undefined && <Mehr link={`reich:${a.reich.id}`} />}
    </div>
  );
}

export default function Quiz() {
  const { id = '' } = useParams();
  return id === 'alle' || epocheNach.has(id) ? <Runden key={id} id={id} /> : <NichtGefunden />;
}
function Runden({ id }: { id: string }) {
  const e = epocheNach.get(id), titel = e ? `Quiz: ${e.titel}` : 'Quiz: Alle Epochen', { grad, quiz } = useFortschritt(), [saat, setSaat] = useState(() => Math.floor(Math.random() * 1e9));
  useTitel(titel);
  return (
    <div className="seite schmal-seite">
      <header className="seiten-kopf"><h1>{titel}</h1><div className="reihe"><StufenWahl grad={grad} />{quiz[id] && <p className="leise">Bestes Ergebnis: {quiz[id].richtig} von {quiz[id].gesamt}</p>}</div></header>
      <Runde key={`${saat}-${grad}`} id={id} grad={grad} saat={saat} neu={() => setSaat(saat + 1)} />
    </div>
  );
}
function Runde({ id, grad, saat, neu }: { id: string; grad: Grad; saat: number; neu: () => void }) {
  const fragen = useVoll('fragen'), e = epocheNach.get(id), aufgaben = useMemo(() => baueRunde({ fragen, ereignisse, reiche, regionen: regionen.map((r) => r.id) }, e && grenzen(e.zeit), e?.id, grad, saat), [fragen, e, grad, saat]);
  const [nr, setNr] = useState(0), [stand, setStand] = useState<boolean[]>([]), oben = useRef<HTMLDivElement>(null), a = aufgaben[nr], beantwortet = stand[nr] !== undefined, richtig = stand.filter(Boolean).length;
  const fertig: Fertig = (ok) => {
    const s = [...stand]; s[nr] = ok; setStand(s);
    aendere((alt) => {
      const f = alt.fragen[a.id] ?? { richtig: 0, falsch: 0 }, r = s.filter(Boolean).length, letzte = s.length === aufgaben.length, best = alt.quiz[id];
      return { fragen: { ...alt.fragen, [a.id]: { richtig: f.richtig + Number(ok), falsch: f.falsch + Number(!ok) } }, ...(letzte && { quiz: { ...alt.quiz, [id]: best && best.richtig / best.gesamt > r / aufgaben.length ? best : { richtig: r, gesamt: aufgaben.length } } }) };
    });
  };
  const weiter = (n: number) => { setNr(n); requestAnimationFrame(() => { oben.current?.focus(); oben.current?.scrollIntoView({ block: 'start' }); }); };
  if (nr >= aufgaben.length) return (
    <div className="stand" ref={oben} tabIndex={-1}><h2>{richtig} von {aufgaben.length} richtig</h2><p>{richtig === aufgaben.length ? 'Alles richtig. Versuche die nächste Lernstufe.' : richtig >= aufgaben.length * 0.6 ? 'Das meiste sitzt. Die Erklärungen helfen beim Rest.' : 'Lies ein paar Einträge nach und versuche es noch einmal.'}</p>
      <ul className="auswertung">{aufgaben.map((x, i) => <li key={x.id}>{stand[i] ? 'Richtig' : 'Falsch'}: {x.art === 'wahl' ? x.frage.frage : x.art === 'folge' ? `Reihenfolge: ${x.richtig.map((r) => r.titel).join(', ')}` : `Karte: ${x.reich.name}`}</li>)}</ul>
      <div className="reihe"><button type="button" className="knopf haupt" onClick={neu}>Neue Runde</button><Link className="knopf" to="/lernen">Zu den Lernpfaden</Link></div></div>
  );
  return (
    <div ref={oben} tabIndex={-1} style={{ outline: 'none', scrollMarginTop: '6rem' }}>
      <div className="quiz-stand"><p role="status">Aufgabe {nr + 1} von {aufgaben.length}, {richtig} richtig</p><p className="leise">{FRAGEARTEN[a.art === 'wahl' ? a.frage.art : a.art]}, {GRADE[a.art === 'wahl' ? a.frage.grad : a.grad]}</p><progress value={nr + Number(beantwortet)} max={aufgaben.length} aria-label="Fortschritt der Runde" /></div>
      {a.art === 'wahl' ? <Wahl key={a.id} a={a} fertig={fertig} /> : a.art === 'folge' ? <Folge key={a.id} a={a} fertig={fertig} /> : <Kartensuche key={a.id} a={a} fertig={fertig} />}
      {beantwortet && <div className="reihe" style={{ marginTop: '1.4rem' }}><button type="button" className="knopf haupt" onClick={() => weiter(nr + 1)}>{nr + 1 < aufgaben.length ? 'Nächste Aufgabe' : 'Ergebnis ansehen'}</button></div>}
    </div>
  );
}
