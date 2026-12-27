import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ARTEN, ton, zeitUndOrt } from '../content';
import { zeitEingabe } from '../services/suche';
import { holeSuche } from '../services/suchindex';
import { zeitText } from '../zeit/datum';

const finde = (text: string) => {
  if (text.trim().length < 2) return [];
  const zeit = zeitEingabe(text), l = holeSuche().suche(text, 8).map((t) => ({ url: t.url, titel: t.titel, art: ARTEN[t.art]!.name, info: [zeitUndOrt(t), t.kurz].filter(Boolean).join(': '), region: t.regionen[0] as string | undefined }));
  return zeit ? [{ url: `/zeitreise?jahr=${zeit.von!.j}`, titel: `Zeitreise: ${zeitText(zeit)}`, art: 'Zeitreise', info: 'Die Welt in diesem Jahr auf der Karte', region: undefined as string | undefined }, ...l] : l;
};

export function SearchBox({ schwebend = false, autoFocus = false, onDone }: { schwebend?: boolean; autoFocus?: boolean; onDone?: () => void }) {
  const [text, setText] = useState(''), [aktiv, setAktiv] = useState(0), [offen, setOffen] = useState(true);
  const deferred = useDeferredValue(text), navigate = useNavigate(), id = useId(), box = useRef<HTMLDivElement>(null);
  const treffer = useMemo(() => finde(deferred), [deferred]);
  useEffect(() => setAktiv(0), [deferred]);
  const fertig = () => { setText(''); onDone?.(); }, zeigen = offen && deferred.trim().length >= 2, alle = `/suche?q=${encodeURIComponent(text)}`;
  return (
    <div className="suche" ref={box} role="search" onBlur={(e) => { if (schwebend && !box.current?.contains(e.relatedTarget)) setOffen(false); }} onFocus={() => setOffen(true)}>
      <label className="nur-vorlesen" htmlFor={id}>Suche nach Ereignissen, Personen, Reichen, Orten und Jahren</label>
      <input id={id} type="search" value={text} autoFocus={autoFocus} autoComplete="off" role="combobox" aria-expanded={zeigen && treffer.length > 0} aria-controls={`${id}-liste`} aria-activedescendant={zeigen && treffer[aktiv] ? `${id}-${aktiv}` : undefined}
        placeholder="1789, Mansa Musa oder Seidenstraße" onChange={(e) => { setText(e.target.value); setOffen(true); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAktiv((a) => Math.min(a + 1, treffer.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAktiv((a) => Math.max(a - 1, 0)); }
          else if (e.key === 'Enter') {
            // Die Trefferliste hinkt schnellem Tippen hinterher. Enter gilt immer dem, was im Feld steht.
            const t = text === deferred ? treffer[aktiv] : finde(text)[0];
            if (t) { navigate(t.url); fertig(); }
          }
          else if (e.key === 'Escape' && schwebend) setOffen(false);
        }} />
      {zeigen && (
        <div className={`treffer${schwebend ? ' schwebend' : ''}`}>
          <ul id={`${id}-liste`} role="listbox" aria-label="Suchergebnisse">
            {treffer.map((t, i) => (
              <li key={t.url + t.titel} id={`${id}-${i}`} role="option" aria-selected={i === aktiv}>
                <Link to={t.url} className={i === aktiv ? 'aktiv' : ''} style={ton(t.region)} tabIndex={-1} onClick={fertig}>{t.titel} <span className="leise">({t.art})</span><small>{t.info}</small></Link>
              </li>
            ))}
          </ul>
          {treffer.length ? <Link className="alle-treffer" to={alle} onClick={fertig}>Alle Treffer mit Filtern ansehen</Link> : <p style={{ padding: '0.7rem' }}>Nichts gefunden. Versuche ein einzelnes Wort oder ein Jahr, zum Beispiel „Reformation“ oder „1492“.</p>}
        </div>
      )}
    </div>
  );
}
