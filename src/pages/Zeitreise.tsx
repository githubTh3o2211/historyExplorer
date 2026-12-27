import { useDeferredValue, useMemo } from 'react';
import { Link } from 'react-router';
import { Liste, naehe, useTitel } from '../components/Bausteine';
import { useJahr } from '../components/JahrWahl';
import { GRUPPEN, epocheBei, gruppeVon, konflikte, nachZeit, personen, reiche, technik, ton, verweis } from '../content';
import { Kartenbuehne, ereignisseUm } from '../karte/Buehne';
import { HEUTE, achse, beruehrt, grenzen, jahrText, jahreZwischen, zeitText } from '../zeit/datum';

export const REISEZIELE: [number, string][] = [[-500, 'Persien auf dem Höhepunkt'], [-221, 'China wird geeint'], [117, 'Rom ist am größten'], [750, 'Kalifat und Tang'], [1279, 'Mongolische Welt'], [1492, 'Vor der Überfahrt'], [1789, 'Revolution'], [1914, 'Am Rand des Krieges'], [1945, 'Neuanfang'], [1989, 'Mauerfall']];

export default function Zeitreise() {
  const [jahr, setJahr] = useJahr(1500);
  useTitel(`Zeitreise: ${jahrText(jahr)}`);
  return (
    <div className="seite breit">
      <header className="seiten-kopf"><h1>Zeitreise</h1><p className="vorspann">Wähle ein Jahr. Die Karte und alles darunter zeigen die Welt zu dieser Zeit.</p></header>
      <nav className="reihe eng" aria-label="Beliebte Reiseziele">{REISEZIELE.map(([j, t]) => <button key={j} type="button" className="knopf klein" aria-pressed={jahr === j} onClick={() => setJahr(j)}><b>{jahrText(j)}</b> {t}</button>)}</nav>
      <Kartenbuehne jahr={jahr} onJahr={setJahr} />
      <WeltIm jahr={useDeferredValue(jahr)} />
    </div>
  );
}

/** „Was geschah gleichzeitig?“: Reiche, Menschen und Ereignisse nach Weltteilen */
function WeltIm({ jahr }: { jahr: number }) {
  const a = achse(jahr), n = naehe(a), ep = epocheBei(a), T = jahrText(jahr);
  const teile = useMemo(() => {
    const ereignisse = ereignisseUm(jahr, n), da = reiche.filter((r) => beruehrt(r.zeit, a, a + 1));
    const leben = personen.filter((p) => p.leben.von && p.leben.bis ? p.leben.von.j <= jahr && p.leben.bis.j >= jahr : beruehrt(p.leben, a, a + 1));
    return GRUPPEN.map((g) => { const hier = (l: { regionen: string[] }) => l.regionen.some((r) => g.regionen.includes(r)); return { ...g, ereignisse: ereignisse.filter(hier).sort((x, y) => Math.abs(grenzen(x.zeit)[0] - a) - Math.abs(grenzen(y.zeit)[0] - a)), reiche: da.filter(hier), leben: leben.filter((p) => gruppeVon(p.regionen[0]).id === g.id) }; });
  }, [jahr, a, n]);
  const kriege = konflikte.filter((k) => beruehrt(k.zeit, a, a + 1));
  const neu = technik.filter((t) => grenzen(t.zeit)[0] <= a + 1).sort(nachZeit).slice(-3).reverse();
  return (
    <>
      <section className="block" aria-labelledby="h-gleichzeitig">
        <h2 id="h-gleichzeitig">Was geschah gleichzeitig?</h2>
        <p className="vorspann">{T} liegt in der Epoche „<Link to={`/epoche/${ep.id}`}>{ep.titel}</Link>“. Gezeigt werden Ereignisse bis zu {n} Jahre davor und danach{n > 10 && ', weil für diese Zeit weniger überliefert ist'}.</p>
        <div className="weltteile">
          {teile.map((t) => (
            <section key={t.id} style={ton(t.regionen[0])} aria-label={t.titel}>
              <h3>{t.titel}</h3>
              {t.reiche.length > 0 && <ul className="reichsliste">{t.reiche.map((r) => { const h = r.herrscher.filter((x) => beruehrt(x.zeit, a, a + 1)); return <li key={r.id}><Link to={`/reich/${r.id}`}>{r.name}</Link>{h.length > 0 && <small>{h.map((x) => x.name).join(', ')}</small>}</li>; })}</ul>}
              {t.ereignisse.length > 0 && <ul className="ereignisliste">{t.ereignisse.slice(0, 5).map((e) => <li key={e.id}><small>{zeitText(e.zeit)}</small><Link to={`/ereignis/${e.id}`}>{e.titel}</Link></li>)}</ul>}
              {t.leben.length > 0 && <p className="lebende">Es leben: {t.leben.map((p, i) => <span key={p.id}>{i > 0 && ', '}<Link to={`/person/${p.id}`}>{p.name}</Link>{p.leben.von && ` (${p.leben.von.um ? 'etwa ' : ''}${jahreZwischen(p.leben.von.j, jahr)})`}</span>)}</p>}
              {!t.reiche.length && !t.ereignisse.length && !t.leben.length && <p className="leise">Für diese Jahre ist hier noch nichts eingetragen. Das heißt nicht, dass nichts geschah: Oft fehlen schriftliche Quellen, oder diese Sammlung hat eine Lücke.</p>}
            </section>
          ))}
        </div>
      </section>
      <div className="zweispaltig">
        <section aria-labelledby="h-kriege"><h2 id="h-kriege">Kriege und Konflikte</h2>{kriege.length ? <Liste eintraege={kriege.map((k) => verweis(`konflikt:${k.id}`)!)} /> : <p className="leise">Kein eingetragener Konflikt in diesem Jahr.</p>}</section>
        <section aria-labelledby="h-neu"><h2 id="h-neu">Neueste Technik</h2>{neu.length ? <Liste eintraege={neu.map((t) => verweis(`technik:${t.id}`)!)} /> : <p className="leise">Noch keine Einträge vor dieser Zeit.</p>}</section>
      </div>
      <div className="reihe" style={{ marginTop: '2.4rem' }}>
        <Link className="knopf haupt" to={`/zeitleiste?von=${Math.round(a - n * 3)}&bis=${Math.min(HEUTE, Math.round(a + n * 3))}`}>Diese Jahre auf der Zeitleiste</Link>
        <Link className="knopf" to="/alltag">Wie lebten die Menschen?</Link>
      </div>
    </>
  );
}
