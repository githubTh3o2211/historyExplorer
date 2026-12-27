import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { ListenEintrag, useTitel } from '../components/Bausteine';
import { ARTEN, epocheNach, epochen, regionen, zeitUndOrt } from '../content';
import { holeSuche } from '../services/suchindex';
import { grenzen } from '../zeit/datum';

export default function SucheSeite() {
  const [p, setP] = useSearchParams(), q = p.get('q') ?? '', art = p.get('art') ?? '', region = p.get('region') ?? '', epoche = p.get('epoche') ?? '';
  useTitel(q ? `Suche: ${q}` : 'Suche');
  const treffer = useMemo(() => { const ep = epocheNach.get(epoche), [von, bis] = ep ? grenzen(ep.zeit) : []; return q.trim().length < 2 ? [] : holeSuche().suche(q, 80, { art: art || undefined, region: region || undefined, von, bis }); }, [q, art, region, epoche]);
  const setze = (k: string, v: string) => setP((alt) => { const n = new URLSearchParams(alt); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  return (
    <div className="seite">
      <header className="seiten-kopf"><h1>Suche</h1></header>
      <div className="filter">
        <label className="breit">Suchbegriff oder Jahr<input type="search" autoFocus value={q} onChange={(e) => setze('q', e.target.value)} placeholder="Reformation, Samarkand, 1492 …" /></label>
        <label>Bereich<select value={art} onChange={(e) => setze('art', e.target.value)}><option value="">alles</option>{Object.entries(ARTEN).map(([k, v]) => <option key={k} value={k}>{v.mehrzahl}</option>)}</select></label>
        <label>Region<select value={region} onChange={(e) => setze('region', e.target.value)}><option value="">alle Regionen</option>{regionen.map((r) => <option key={r.id} value={r.id}>{r.titel}</option>)}</select></label>
        <label>Epoche<select value={epoche} onChange={(e) => setze('epoche', e.target.value)}><option value="">alle Epochen</option>{epochen.map((r) => <option key={r.id} value={r.id}>{r.titel}</option>)}</select></label>
      </div>
      <p role="status" className="leise">{q.trim().length < 2 ? 'Gib mindestens zwei Zeichen ein.' : treffer.length ? `${treffer.length}${treffer.length === 80 ? ' oder mehr' : ''} Treffer` : 'Nichts gefunden. Prüfe die Schreibweise oder nimm einen Filter zurück.'}</p>
      <ul className="themenliste">{treffer.map((t) => <ListenEintrag key={t.art + t.id} e={t} meta={[ARTEN[t.art]!.name, zeitUndOrt(t)].filter(Boolean).join(', ')} />)}</ul>
    </div>
  );
}
