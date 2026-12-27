import { useState } from 'react';
import { useTitel } from '../components/Bausteine';
import { useVoll } from '../content/voll';
import { normal } from '../services/suche';

export default function Glossar() {
  useTitel('Glossar');
  const [q, setQ] = useState(''), w = normal(q), l = [...useVoll('glossar')].sort((a, b) => a.begriff.localeCompare(b.begriff, 'de')).filter((g) => !w || normal(`${g.begriff} ${g.erklaerung}`).includes(w));
  return <div className="seite"><header className="seiten-kopf"><h1>Glossar</h1><p className="vorspann">Fachwörter kurz erklärt.</p></header><div className="filter"><label>Begriff suchen<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>{l.length ? <dl className="spalten glossar">{l.map((g) => <div key={g.begriff}><dt>{g.begriff}</dt><dd>{g.erklaerung}</dd></div>)}</dl> : <p className="leere-liste">Dieser Begriff fehlt noch.</p>}</div>;
}
