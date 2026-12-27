import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { useGesehen } from '../app/store';
import { Quellen, SeitenKopf, useTitel } from '../components/Bausteine';
import { Prosa } from '../components/Text';
import { verweis, zusammenhaenge } from '../content';
import { useVoll } from '../content/voll';
import { KH, KW, legeGraph, umbruch } from '../lernen/graph';

export default function Zusammenhang() {
  const { id = '' } = useParams();
  return zusammenhaenge.some((z) => z.id === id) ? <Seite key={id} id={id} /> : <NichtGefunden />;
}
function Seite({ id }: { id: string }) {
  const z = useVoll('zusammenhaenge').find((x) => x.id === id)!, [wahl, setWahl] = useState(z.knoten[0].id), rahmen = useRef<HTMLDivElement>(null);
  useTitel(z.titel); useGesehen(`zusammenhang:${id}`);
  const { pos, breite, hoehe } = useMemo(() => legeGraph(z.knoten.map((k) => k.id), z.kanten), [z]), k = z.knoten.find((x) => x.id === wahl)!, titel = (n: string) => z.knoten.find((x) => x.id === n)!.titel;
  const rein = z.kanten.filter((e) => e.nach === wahl), raus = z.kanten.filter((e) => e.von === wahl), nah = new Set([wahl, ...rein.map((e) => e.von), ...raus.map((e) => e.nach)]), ziel = k.link && verweis(k.link);
  useEffect(() => { const r = rahmen.current; if (r && r.scrollWidth > r.clientWidth) r.scrollTo({ left: (pos.get(wahl)!.x / breite) * r.scrollWidth - r.clientWidth / 2 }); }, [wahl, pos, breite]);
  return (
    <article className="seite">
      <SeitenKopf pfad={<Link to="/zusammenhaenge">Ursache und Wirkung</Link>} titel={z.titel} kurz={z.kurz} />
      <div className="karte graph">
        <div className="karte-rahmen" ref={rahmen}>
          <svg viewBox={`0 0 ${breite} ${hoehe}`} role="group" aria-label={`Schaubild: ${z.titel}. Von oben nach unten: Ursachen führen zu Folgen.`}>
            <defs><marker id="pf" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="var(--linie)" /></marker><marker id="pfa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="var(--natrium)" /></marker></defs>
            {z.kanten.map((e, i) => { const a = pos.get(e.von)!, b = pos.get(e.nach)!, an = e.von === wahl || e.nach === wahl, runter = b.y > a.y, y1 = a.y + (runter ? KH / 2 : -KH / 2), y2 = b.y + (runter ? -KH / 2 - 3 : KH / 2 + 3), m = (y1 + y2) / 2; return <path key={i} d={a.y === b.y ? `M${a.x} ${a.y + KH / 2} C${a.x} ${a.y + KH} ${b.x} ${b.y + KH} ${b.x} ${b.y + KH / 2 + 3}` : `M${a.x} ${y1} C${a.x} ${m} ${b.x} ${m} ${b.x} ${y2}`} className={an ? 'an' : 'aus'} markerEnd={`url(#${an ? 'pfa' : 'pf'})`} />; })}
            {z.knoten.map((n) => { const p = pos.get(n.id)!, zeilen = umbruch(n.titel); return (
              <g key={n.id} role="button" tabIndex={0} aria-pressed={n.id === wahl} aria-label={`${n.zeit ? `${n.zeit} ` : ''}${n.titel}`} transform={`translate(${p.x} ${p.y})`} className={`knoten${nah.has(n.id) ? '' : ' fern'}${n.id === wahl ? ' gewaehlt' : ''}`} onClick={() => setWahl(n.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setWahl(n.id); } }}>
                <rect x={-KW / 2} y={-KH / 2} width={KW} height={KH} rx="7" />{n.zeit && <text className="zeit" y={-KH / 2 + 17} textAnchor="middle">{`${n.zeit} `}</text>}{zeilen.map((t, i) => <text key={i} y={(n.zeit ? 9 : 5) + (i - (zeilen.length - 1) / 2) * 17} textAnchor="middle">{`${t} `}</text>)}
              </g>); })}
          </svg>
        </div>
        <aside aria-live="polite">
          {k.zeit && <p className="leise">{k.zeit}</p>}<h2>{k.titel}</h2><p>{k.text}</p>{ziel && <div><Link className="knopf" to={ziel.url}>{ziel.titel}</Link></div>}
          {rein.length > 0 && <><h3>Kommt von</h3><ul>{rein.map((e) => <li key={e.von}><button type="button" onClick={() => setWahl(e.von)}>{titel(e.von)}</button><span className="leise">{e.text}</span></li>)}</ul></>}
          {raus.length > 0 && <><h3>Führt zu</h3><ul>{raus.map((e) => <li key={e.nach}><button type="button" onClick={() => setWahl(e.nach)}>{titel(e.nach)}</button><span className="leise">{e.text}</span></li>)}</ul></>}
        </aside>
      </div>
      <div className="zweispaltig"><section><h2>Was dieses Bild vereinfacht</h2><Prosa>{z.grenzen}</Prosa></section><section><h2>Quellen</h2><Quellen ids={z.quellen} /></section></div>
    </article>
  );
}
