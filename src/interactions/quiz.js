import { place } from '../expeditions/active.js';
import { fmt } from '../hud/dom.js';

const shuffle = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const span = (s) => `Entre ${fmt(s.range[0])} y ${fmt(s.range[1])} m`;
const apart = (a, b) => a.range[1] < b.range[0] || b.range[1] < a.range[0];

/** Diez preguntas sacadas de los mismos datos que muestran las fichas: si cambia un dato, cambia la pregunta. */
export function buildQuiz(rnd = Math.random) {
  const about = shuffle(place.species, rnd);
  const names = about.slice(0, 4).map((s) => ({ q: `«${s.traits[1]}» ¿De qué animal hablamos?`, ok: s.common, no: shuffle(place.species.filter((o) => o !== s && o.group.split(' ')[0] !== s.group.split(' ')[0]), rnd).slice(0, 3).map((o) => o.common), why: `${s.common}, ${s.scientific}.` }));
  // Solo especies con al menos tres rangos distintos que no se solapan con el suyo: así hay una única respuesta correcta
  const depths = about.slice(4).map((s) => ({ s, far: shuffle([...new Set(place.species.filter((o) => apart(o, s)).map(span))], rnd) })).filter(({ far }) => far.length >= 3).slice(0, 2)
    .map(({ s, far }) => ({ q: `¿A qué profundidad se ha documentado esta especie: ${s.common}?`, ok: span(s), no: far.slice(0, 3), why: s.rangeNote }));
  const m = shuffle(place.milestones.filter((x) => x.quiz !== false), rnd); // un accidente mortal no es material de juego
  const marks = [{ q: `¿A qué profundidad corresponde esta referencia: ${m[0].name}?`, ok: `${fmt(m[0].depth)} m`, no: m.slice(1, 4).map((x) => `${fmt(x.depth)} m`), why: m[0].text }];
  const rest = 10 - names.length - depths.length - marks.length;
  return shuffle([...names, ...depths, ...marks, ...shuffle(place.questions, rnd).slice(0, rest)], rnd).map((x) => ({ ...x, options: shuffle([x.ok, ...x.no], rnd) }));
}
