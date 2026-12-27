import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { verweis } from '../content';

/** Kleine Auszeichnung für Inhaltstexte: **fett** und [Text](art:id) */
export function Inline({ children }: { children: string }): ReactNode {
  return children.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([a-z]+:[a-z0-9-]+\))/).map((s, i) => {
    if (s.startsWith('**')) return <strong key={i}>{s.slice(2, -2)}</strong>;
    const l = /^\[([^\]]+)\]\(([a-z]+:[a-z0-9-]+)\)$/.exec(s), z = l && verweis(l[2]);
    return z ? <Link key={i} to={z.url}>{l[1]}</Link> : <Fragment key={i}>{s}</Fragment>;
  });
}
export function Prosa({ children }: { children: string }) {
  return <div className="text">{children.split('\n').map((z) => z.trim()).filter(Boolean).map((z, i) => <p key={i}><Inline>{z}</Inline></p>)}</div>;
}
export const Punkte = ({ liste, geordnet = false }: { liste: string[]; geordnet?: boolean }) => {
  const L = geordnet ? 'ol' : 'ul';
  return <div className="text"><L>{liste.map((t, i) => <li key={i}><Inline>{t}</Inline></li>)}</L></div>;
};
