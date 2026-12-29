// Lógica de «Conoce tu placa»: qué partes tiene la placa y la ronda de preguntas.
// Los textos están en js/data/board-parts.js y el dibujo, en js/board-view.js.
import { BOARD_PARTS } from './data/board-parts.js';

export const ROUND = 8;          // preguntas por ronda, si la placa tiene partes suficientes
export const TRIES = 2;          // fallos antes de enseñar la respuesta

/** Partes que tiene de verdad esta placa, numeradas. `zones` sale del dibujo en 3D. */
export function partsOn(zones, extras = false) {
  const present = new Set(zones.map(z => z.id));
  return BOARD_PARTS.filter(p => present.has(p.id) && (extras || !p.extra)).map((p, i) => ({ ...p, n: i + 1 }));
}

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Ronda nueva: se alternan «búscalo en la placa» (find) y «¿qué es esto?» (name,
 * con cuatro opciones). Ninguna parte se repite.
 */
export function newQuiz(parts, random = Math.random) {
  const questions = shuffle(parts, random).slice(0, ROUND).map((p, i) => {
    const q = { id: p.id, kind: i % 2 ? 'name' : 'find', wrong: [], solved: false };
    if (q.kind === 'name') q.options = shuffle([p, ...shuffle(parts.filter(o => o !== p), random).slice(0, 3)], random).map(o => o.id);
    return q;
  });
  return { questions, at: 0 };
}

/** La pregunta ha terminado: porque se ha acertado o porque se han gastado los intentos. */
export const closed = q => q.solved || q.wrong.length >= TRIES;

/** Anota una respuesta a la pregunta actual. Repetir un fallo no cuenta dos veces. */
export function answerQuiz(quiz, id) {
  const q = quiz.questions[quiz.at];
  if (closed(q) || q.wrong.includes(id)) return q;
  if (id === q.id) q.solved = true; else q.wrong.push(id);
  return q;
}

/** Resultado: aciertos a la primera y partes que conviene repasar. */
export function quizResult({ questions }) {
  const first = questions.filter(q => q.solved && !q.wrong.length);
  return { first: first.length, total: questions.length, review: questions.filter(q => !first.includes(q)).map(q => q.id) };
}
