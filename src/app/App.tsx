import { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router';
import { SearchBox } from '../components/SearchBox';
import Start from '../pages/Start';
import { aendere, istSpeicherbar, useFortschritt } from './store';

const Zeitreise = lazy(() => import('../pages/Zeitreise')), Karte = lazy(() => import('../pages/Karte')), ZeitleisteSeite = lazy(() => import('../pages/ZeitleisteSeite'));
const Verzeichnis = lazy(() => import('../pages/Verzeichnis')), Ereignis = lazy(() => import('../pages/Ereignis')), Person = lazy(() => import('../pages/Person')), Reich = lazy(() => import('../pages/Reich')), Konflikt = lazy(() => import('../pages/Konflikt'));
const Alltag = lazy(() => import('../pages/Alltag')), Technik = lazy(() => import('../pages/Technik')), Dokument = lazy(() => import('../pages/Dokument')), Vergleich = lazy(() => import('../pages/Vergleich')), Zusammenhang = lazy(() => import('../pages/Zusammenhang'));
const Epoche = lazy(() => import('../pages/Epoche')), Region = lazy(() => import('../pages/Region')), Lernen = lazy(() => import('../pages/Lernen')), Quiz = lazy(() => import('../pages/Quiz')), SucheSeite = lazy(() => import('../pages/SucheSeite')), Literatur = lazy(() => import('../pages/Literatur')), Glossar = lazy(() => import('../pages/Glossar'));

export const ENTDECKEN: [string, string, string][] = [
  ['/ereignisse', 'Ereignisse', 'Wendepunkte mit Ursachen, Verlauf und Folgen'], ['/personen', 'Persönlichkeiten', 'Leben, Entscheidungen und Streitfragen'],
  ['/reiche', 'Staaten und Reiche', 'Aufstieg, Alltag und Niedergang'], ['/konflikte', 'Kriege und Konflikte', 'Interessen, Phasen und Opfer'],
  ['/alltag', 'Gesellschaft und Alltag', 'Wohnen, Essen, Arbeit im Vergleich'], ['/technik', 'Wissenschaft und Technik', 'Von der Schrift bis zum Internet'],
  ['/vergleiche', 'Vergleiche', 'Zwei Fälle, gleiche Fragen'], ['/zusammenhaenge', 'Ursache und Wirkung', 'Wie eines zum anderen führte'],
];

class SeitenGrenze extends Component<{ children: ReactNode; pfad: string }, { fehler: boolean }> {
  state = { fehler: false };
  static getDerivedStateFromError() { return { fehler: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  componentDidUpdate(alt: { pfad: string }) { if (alt.pfad !== this.props.pfad && this.state.fehler) this.setState({ fehler: false }); }
  render() {
    return !this.state.fehler ? this.props.children : (
      <div className="seite" style={{ display: 'grid', gap: '1rem' }}>
        <h1>Diese Seite ließ sich nicht laden</h1>
        <p className="vorspann">Prüfe, ob der lokale Server noch läuft, und lade die Seite neu.</p>
        <div><button type="button" className="knopf haupt" onClick={() => location.reload()}>Seite neu laden</button></div>
      </div>
    );
  }
}

export function App() {
  const [menue, setMenue] = useState(false), [mehr, setMehr] = useState(false), [sucheOffen, setSucheOffen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), mehrRef = useRef<HTMLDivElement>(null);
  const { pathname, hash } = useLocation(), { darstellung, ruhig } = useFortschritt();
  const imMenue = ENTDECKEN.some(([p]) => pathname.startsWith(p)) || /^\/(ereignis|person|reich|konflikt|vergleich|zusammenhang)\//.test(pathname);

  useEffect(() => { setMenue(false); setMehr(false); if (!hash) scrollTo(0, 0); }, [pathname, hash]);
  useEffect(() => { document.documentElement.dataset.ruhig = String(ruhig); }, [ruhig]);
  // Vor dem ersten Bild anmelden, damit Strg+K schon wirkt, sobald die Seite zu sehen ist.
  useLayoutEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const tippt = (e.target as HTMLElement).closest?.('input, textarea, select');
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !tippt)) { e.preventDefault(); setSucheOffen(true); }
      if (e.key === 'Escape') setMehr(false);
    };
    const klick = (e: PointerEvent) => { if (!mehrRef.current?.contains(e.target as Node)) setMehr(false); };
    addEventListener('keydown', taste); addEventListener('pointerdown', klick);
    return () => { removeEventListener('keydown', taste); removeEventListener('pointerdown', klick); };
  }, []);
  useEffect(() => { if (sucheOffen) dialog.current?.showModal(); else dialog.current?.close(); }, [sucheOffen]);

  return (
    <>
      <a className="sprung" href="#inhalt">Zum Inhalt springen</a>
      <header className="kopf">
        <Link to="/" className="marke">
          <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="12" r="9" fill="none" stroke="var(--leise)" strokeWidth="2" /><path d="M7.5 12h17M16 3c-5.5 5.5-5.5 12.5 0 18M16 3c5.5 5.5 5.5 12.5 0 18" fill="none" stroke="var(--leise)" strokeWidth="1.4" /><path d="M2 27h28" stroke="var(--ton)" strokeWidth="2" /><circle cx="20" cy="27" r="3.6" fill="#f5b94a" /></svg>
          History Explorer
        </Link>
        <nav className={menue ? 'offen' : ''} id="hauptmenue" aria-label="Hauptmenü">
          <NavLink to="/zeitreise">Zeitreise</NavLink><NavLink to="/zeitleiste">Zeitleiste</NavLink><NavLink to="/karte">Weltkarte</NavLink>
          <div className="untermenue" ref={mehrRef}>
            <button type="button" aria-expanded={mehr} aria-controls="entdecken" className={imMenue ? 'active' : ''} onClick={() => setMehr(!mehr)}>Entdecken</button>
            <div id="entdecken" className={mehr ? 'offen' : ''}>{ENTDECKEN.map(([to, name, info]) => <NavLink key={to} to={to}>{name}<small>{info}</small></NavLink>)}</div>
          </div>
          <NavLink to="/quellen">Quellen</NavLink><NavLink to="/lernen">Lernen</NavLink>
        </nav>
        <button type="button" className="knopf klein" aria-label={darstellung === 'hell' ? 'Dunkel darstellen' : 'Hell darstellen'} onClick={() => aendere({ darstellung: darstellung === 'hell' ? 'dunkel' : 'hell' })}>{darstellung === 'hell' ? 'Dunkel' : 'Hell'}</button>
        <button type="button" className="knopf klein" onClick={() => setSucheOffen(true)} aria-keyshortcuts="Control+K /">Suchen</button>
        <button type="button" className="knopf klein menue-knopf" aria-expanded={menue} aria-controls="hauptmenue" onClick={() => setMenue(!menue)}>Menü</button>
      </header>
      <dialog ref={dialog} className="suchdialog" aria-label="Suche" onClose={() => setSucheOffen(false)} onClick={(e) => e.target === dialog.current && setSucheOffen(false)}>
        {sucheOffen && <SearchBox autoFocus onDone={() => setSucheOffen(false)} />}
        <div className="reihe" style={{ marginTop: '0.8rem', justifyContent: 'flex-end' }}><button type="button" className="knopf klein" onClick={() => setSucheOffen(false)}>Suche schließen</button></div>
      </dialog>
      <main id="inhalt" tabIndex={-1} style={{ outline: 'none' }}>
        <SeitenGrenze pfad={pathname}>
          <Suspense fallback={<div className="seite" role="status">Wird geladen …</div>}>
            <Routes>
              <Route path="/" element={<Start />} />
              <Route path="/zeitreise" element={<Zeitreise />} /><Route path="/karte" element={<Karte />} /><Route path="/zeitleiste" element={<ZeitleisteSeite />} />
              {(['ereignis', 'person', 'reich', 'konflikt', 'alltag', 'technik', 'dokument', 'vergleich', 'zusammenhang'] as const).map((art, i) => <Route key={art} path={['/ereignisse', '/personen', '/reiche', '/konflikte', '/alltag', '/technik', '/quellen', '/vergleiche', '/zusammenhaenge'][i]} element={<Verzeichnis key={art} art={art} />} />)}
              <Route path="/ereignis/:id" element={<Ereignis />} /><Route path="/person/:id" element={<Person />} /><Route path="/reich/:id" element={<Reich />} /><Route path="/konflikt/:id" element={<Konflikt />} />
              <Route path="/alltag/:id" element={<Alltag />} /><Route path="/technik/:id" element={<Technik />} /><Route path="/quelle/:id" element={<Dokument />} /><Route path="/vergleich/:id" element={<Vergleich />} /><Route path="/zusammenhang/:id" element={<Zusammenhang />} />
              <Route path="/epoche/:id" element={<Epoche />} /><Route path="/region/:id" element={<Region />} />
              <Route path="/lernen" element={<Lernen />} /><Route path="/quiz/:id" element={<Quiz />} /><Route path="/suche" element={<SucheSeite />} /><Route path="/literatur" element={<Literatur />} /><Route path="/glossar" element={<Glossar />} />
              <Route path="*" element={<NichtGefunden />} />
            </Routes>
          </Suspense>
        </SeitenGrenze>
      </main>
      <footer className="fuss">
        <p>{istSpeicherbar() ? 'Dein Fortschritt liegt nur auf diesem Rechner, im Projektordner.' : 'Der lokale Server speichert gerade nicht. Dein Fortschritt gilt nur für diese Sitzung.'}</p>
        <nav aria-label="Weitere Seiten" className="reihe"><Link to="/glossar">Glossar</Link><Link to="/literatur">Literatur und Datenstand</Link></nav>
        <label className="schalter"><input type="checkbox" checked={ruhig} onChange={(e) => aendere({ ruhig: e.target.checked })} />Weniger Bewegung</label>
      </footer>
    </>
  );
}

export function NichtGefunden() {
  return (
    <div className="seite" style={{ display: 'grid', gap: '1.2rem' }}>
      <h1>Diese Seite gibt es nicht</h1>
      <p className="vorspann">Vielleicht findest du dein Thema über die Suche oder auf der Zeitleiste.</p>
      <div className="reihe"><Link className="knopf haupt" to="/zeitreise">Zur Zeitreise</Link><Link className="knopf" to="/ereignisse">Alle Ereignisse ansehen</Link></div>
    </div>
  );
}
