import type { Alles } from '@/content/load';
import { baueRunde } from '@/lernen/aufgaben';

/** In der Datei steht die richtige Antwort oben. Entscheidend ist, dass sie in der Runde gemischt ist. */
export function ausgewogen(a: Alles) {
  const stellen = new Set<number>();
  for (let s = 0; s < 5; s++) for (const x of baueRunde({ fragen: a.fragen, ereignisse: a.ereignisse, reiche: a.reiche, regionen: a.regionen.map((r) => r.id) }, undefined, undefined, 2, s)) if (x.art === 'wahl') stellen.add(x.frage.antworten.findIndex((y) => y.richtig));
  return stellen.size >= 3;
}
