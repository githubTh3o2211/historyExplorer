import { useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { epocheBei, epochen } from '../content';
import { HEUTE, achse, grenzen, jahrText, jahrVon, liesZeit, plus } from '../zeit/datum';

export const JAHR_MIN = -1000;
export const jahrGrenze = (j: number) => Math.min(HEUTE, Math.max(JAHR_MIN, j || 1));
/** Liest „1500“, „44 v. Chr.“ oder „-44“ */
export function liesJahr(t: string): number | undefined {
  const s = t.trim();
  if (/^-\d{1,4}$/.test(s)) return +s ? jahrGrenze(+s) : undefined;
  try { return jahrGrenze(liesZeit(s.replace(/\s*v\.?\s*chr\.?$/i, ' v. Chr.').replace(/\s*n\.?\s*chr\.?$/i, ' n. Chr.')).von!.j); } catch { return undefined; }
}
/** Jahr im Zustand und in der Adresse. Die Adresse folgt erst, wenn kurz nichts mehr passiert, damit der Regler flüssig bleibt. */
export function useJahr(standard: number, name = 'jahr'): [number, (j: number) => void] {
  const [p, setP] = useSearchParams(), roh = p.get(name), ausAdresse = roh ? liesJahr(roh) : undefined;
  const [jahr, setJahr] = useState(ausAdresse ?? jahrGrenze(standard)), timer = useRef<ReturnType<typeof setTimeout>>(undefined), letzte = useRef(ausAdresse);
  useEffect(() => { if (ausAdresse !== undefined && ausAdresse !== letzte.current) { letzte.current = ausAdresse; setJahr(ausAdresse); } }, [ausAdresse]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [jahr, (j) => {
    const n = jahrGrenze(j);
    setJahr(n); clearTimeout(timer.current);
    timer.current = setTimeout(() => { letzte.current = n; setP((alt) => { const x = new URLSearchParams(alt); x.set(name, String(n)); return x; }, { replace: true, preventScrollReset: true }); }, 300);
  }];
}

export function JahrWahl({ jahr, onJahr, name = 'Jahr', laufen = true }: { jahr: number; onJahr: (j: number) => void; name?: string; laufen?: boolean }) {
  const id = useId(), [text, setText] = useState(jahrText(jahr)), [falsch, setFalsch] = useState(false), [laeuft, setLaeuft] = useState(false);
  const jetzt = useRef(jahr), setze = useRef(onJahr);
  jetzt.current = jahr; setze.current = onJahr;
  useEffect(() => { setText(jahrText(jahr)); setFalsch(false); }, [jahr]);
  useEffect(() => {
    if (!laeuft) return;
    const t = setInterval(() => { if (jetzt.current >= HEUTE) setLaeuft(false); else setze.current(plus(jetzt.current, 5)); }, 140);
    return () => clearInterval(t);
  }, [laeuft]);
  const uebernimm = () => { const j = liesJahr(text); setFalsch(j === undefined); if (j !== undefined) { onJahr(j); setText(jahrText(j)); } };
  return (
    <div className="jahrwahl">
      <form onSubmit={(e) => { e.preventDefault(); uebernimm(); }}>
        <label htmlFor={id}>{name}</label>
        <input id={id} value={text} autoComplete="off" aria-invalid={falsch} aria-describedby={falsch ? `${id}-f` : undefined} onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} onBlur={uebernimm} />
      </form>
      {falsch && <p id={`${id}-f`} role="alert">Bitte ein Jahr eingeben, zum Beispiel 1789 oder 44 v. Chr.</p>}
      <input type="range" aria-label={`${name} auf der Zeitachse`} aria-valuetext={jahrText(jahr)} min={achse(JAHR_MIN)} max={HEUTE} value={achse(jahr)} onChange={(e) => { setLaeuft(false); onJahr(jahrVon(+e.target.value)); }} />
      <div className="jahr-epochen" aria-hidden="true">{epochen.map((e) => { const [a, b] = grenzen(e.zeit); return <i key={e.id} title={e.titel} style={{ flexGrow: Math.max(1, b - a) }} className={e === epocheBei(achse(jahr)) ? 'an' : ''} />; })}</div>
      <div className="reihe eng">
        {[-100, -10, -1, 1, 10, 100].map((n) => <button key={n} type="button" className="knopf klein" aria-label={`${Math.abs(n)} ${Math.abs(n) === 1 ? 'Jahr' : 'Jahre'} ${n < 0 ? 'zurück' : 'vor'}`} onClick={() => onJahr(plus(jahr, n))}>{n < 0 ? '−' : '+'}{Math.abs(n)}</button>)}
        {laufen && <button type="button" className="knopf klein" aria-pressed={laeuft} onClick={() => { if (!laeuft && jahr >= HEUTE) onJahr(JAHR_MIN); setLaeuft(!laeuft); }}>{laeuft ? 'Anhalten' : 'Abspielen'}</button>}
      </div>
    </div>
  );
}
