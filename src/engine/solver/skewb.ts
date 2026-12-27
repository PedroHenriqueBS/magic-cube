import { FACE } from '../puzzles';
import type { Puzzle, State } from '../puzzle';
import { ALG, TURN_Y, times } from './algs';
import { Kit, Tracker } from './tracker';
import type { SolveStep } from './tracker';

/** Encaixes da quina branca na frente à direita, sem mexer nas outras três. */
const INSERTS = ["FR'", 'FR', "FL FR' FL'", "BR' FR BR", "FR BR' FR BR", "FR' FL FR' FL'", "FL FR FL' FR'", "BR' FR' BR FR"];
let kit: Kit | null = null;

export function solveSkewb(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, '');
  t.tidy = true;
  const face = (i: number, s = t.s) => p.facing(p.pieces[i].stickers[0].face, s[i]);
  const centers = t.select('centro');
  const white = t.select('quina', FACE.D);
  const top = t.select('quina', FACE.U);
  const base = centers.find((i) => p.pieces[i].stickers[0].face === FACE.D)!;

  const down = (s: Uint8Array) => face(base, s) === FACE.D;
  if (!down(t.s)) t.commit('Quinas brancas', 'Segure o cubo', 'Vire o cubo inteiro até o centro branco ficar embaixo.', t.search(['x', "x'", 'x2', 'z', "z'", 'z2'], [base], down), [base]);

  // Os lados são definidos pela primeira quina que já estiver com o branco embaixo.
  const settle = () => {
    const low = white.filter((c) => p.facing(FACE.D, t.s[c]) === FACE.D);
    const score = (c: number) => white.filter((d) => t.s[d] === t.s[c]).length;
    const ref = low.sort((a, b) => score(b) - score(a))[0];
    if (ref !== undefined) t.s[t.s.length - 1] = t.s[ref];
    return ref !== undefined;
  };
  if (!settle()) {
    const path = t.search([...TURN_Y, "FR'", 'FR'], [...white, base], (s) => down(s) && white.some((c) => p.facing(FACE.D, s[c]) === FACE.D));
    t.commit('Quinas brancas', 'A primeira quina', 'Gire um canto de cima até uma quina ficar com o branco no chão. As cores dela definem os lados.', path, white);
    settle();
  }
  kit ??= new Kit(p, [...TURN_Y, ...INSERTS]);
  for (;;) {
    const ready = white.filter((c) => t.done(c));
    if (ready.length === 4) break;
    const { target, algs } = t.carry(white.filter((c) => !ready.includes(c)), ready, kit);
    t.commit('Quinas brancas', `Quina ${ready.length + 1} de 4`, `Traga para a frente, à direita, o lugar da quina ${t.label(target)}. Depois encaixe com os giros dos cantos de cima.`, algs, [target]);
  }

  const yellow = (s: Uint8Array) => top.every((c) => t.done(c, s));
  if (!yellow(t.s)) {
    const path = t.search([...TURN_Y, ALG.skewb], [...top, ...white], yellow);
    t.commit('Quinas de cima', 'Quatro amarelos em cima', `Faça ${ALG.skewb}. Aqui foi ${times(path.filter((a) => a === ALG.skewb).length)}, virando o cubo quando preciso.`, path, top);
  }

  const home = (s: Uint8Array) => centers.every((c) => face(c, s) === p.facing(p.pieces[c].stickers[0].face, t.frame(s)));
  if (!home(t.s)) {
    const path = t.search([...TURN_Y, ALG.skewbThree, ALG.skewbTwo], [...centers, ...top], home);
    const parts = path.filter((a) => a.length > 3).length;
    t.commit('Centros', 'Os cinco centros', `É o mesmo algoritmo. Duas vezes, com y2 no meio, troca três centros. Três vezes seguidas troca dois pares. Aqui ${parts === 1 ? 'bastou um deles' : `foram ${parts}`}.`, path, centers.filter((c) => c !== base));
  }
  return t.steps;
}
