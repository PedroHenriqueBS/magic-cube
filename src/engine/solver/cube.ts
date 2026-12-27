import { FACE } from '../puzzles';
import type { Puzzle, State } from '../puzzle';
import { ALG, TURN_U, TURN_Y, times } from './algs';
import { twistCorners } from './twist';
import { Tracker } from './tracker';
import type { SolveStep } from './tracker';

/** Quinas brancas embaixo, uma de cada vez. Vale para o 2x2 e para o 3x3. */
function whiteCorners(t: Tracker, stage: string) {
  const corners = t.select('quina', FACE.D);
  for (;;) {
    const solved = corners.filter((c) => t.done(c));
    if (solved.length === 4) return;
    const before = t.s;
    const path = t.search(
      [...TURN_U, ...TURN_Y, ALG.corner],
      corners,
      (s) => corners.filter((c) => t.done(c, s)).length > solved.length && solved.every((c) => t.done(c, s)),
    );
    const after = path.reduce((s, a) => t.apply(s, t.p.parse(a)), before);
    const target = corners.find((c) => t.done(c, after) && !solved.includes(c))!;
    const reps = path.filter((a) => a === ALG.corner).length;
    t.commit(
      stage,
      `Quina ${solved.length + 1} de 4`,
      `Procure a quina ${t.label(target)}. Deixe-a em cima do lugar dela, na frente à direita, e repita ${ALG.corner} até o branco ficar embaixo e as cores baterem. Aqui foi ${times(reps)}.`,
      path,
      [target],
    );
  }
}

/** Verdadeiro se faltam trocas em número ímpar para estas peças chegarem ao lugar. */
function odd(t: Tracker, pieces: number[]) {
  const home = new Map(pieces.map((i) => [t.slot(i, t.frame()), i]));
  const left = new Set(pieces);
  let cycles = 0;
  for (const start of pieces) {
    if (left.has(start)) cycles++;
    for (let i = start; left.delete(i); i = home.get(t.slot(i, t.s[i]))!);
  }
  return (pieces.length - cycles) % 2 === 1;
}

/** Lugar da quina de cima, à frente e à direita. */
const frontRight = (p: Puzzle) => p.pieces.findIndex((q) => q.kind === 'quina' && q.center.every((v) => v > 0));

export const solve3x3 = (p: Puzzle, state: State): SolveStep[] => solveLayers(new Tracker(p, state, 'centro'));

/** Método de camadas. `parity` corrige, nos cubos pares, os casos que não existem no 3x3. */
export function solveLayers(t: Tracker, parity?: (kind: 'flip' | 'swap') => void): SolveStep[] {
  const { p } = t;
  const edges = t.select('meio', FACE.D);
  const mids = t.select('meio').filter((i) => !p.pieces[i].stickers.some((s) => s.face === FACE.U || s.face === FACE.D));
  const topEdges = t.select('meio', FACE.U);
  const topCorners = t.select('quina', FACE.U);
  const down = (s: Uint8Array) => p.facing(FACE.D, t.frame(s)) === FACE.D;

  if (!down(t.s)) {
    t.commit('Preparar', 'Segure o cubo', 'Vire o cubo inteiro até o centro amarelo ficar em cima e o branco embaixo.', t.search(['x', "x'", 'x2', 'z', "z'", 'z2'], [], down), t.select('centro'));
  }

  if (!edges.every((e) => t.done(e))) {
    const petal = (i: number, s: Uint8Array) => {
      const home = p.pieces[t.slot(i, s[i])];
      return home.center[1] > 0.4 && p.facing(FACE.D, s[i]) === FACE.U;
    };
    for (;;) {
      const count = edges.filter((e) => petal(e, t.s)).length;
      if (count === 4) break;
      const before = t.s;
      const singles = ['R', 'L', 'F', 'B', 'U', 'D'].flatMap((m) => [m, `${m}'`, `${m}2`]);
      const path = t.search(singles, edges, (s) => edges.filter((e) => petal(e, s)).length > count);
      const after = path.reduce((s, a) => t.apply(s, p.parse(a)), before);
      const target = edges.find((e) => petal(e, after) && !petal(e, before))!;
      t.commit('Margarida', `Pétala ${count + 1} de 4`, `Leve o meio ${t.label(target)} para o topo, com o branco virado para cima, ao lado do centro amarelo.`, path, [target]);
    }
    for (;;) {
      const solved = edges.filter((e) => t.done(e));
      if (solved.length === 4) break;
      const before = t.s;
      const path = t.search([...TURN_U, ...TURN_Y, 'F2'], edges, (s) =>
        edges.filter((e) => t.done(e, s)).length > solved.length && edges.every((e) => t.done(e, s) || petal(e, s)));
      const after = path.reduce((s, a) => t.apply(s, p.parse(a)), before);
      const target = edges.find((e) => t.done(e, after) && !solved.includes(e))!;
      t.commit('Cruz branca', `Braço ${solved.length + 1} de 4`, `Gire o topo até a cor lateral do meio ${t.label(target)} encontrar o centro da mesma cor. Com ele de frente para você, faça F2 para descer o branco.`, path, [target]);
    }
  }

  whiteCorners(t, 'Quinas brancas');

  for (;;) {
    const solved = mids.filter((e) => t.done(e));
    if (solved.length === 4) break;
    const before = t.s;
    const path = t.search([...TURN_U, ...TURN_Y, ALG.right, ALG.left], mids, (s) =>
      mids.filter((e) => t.done(e, s)).length > solved.length && solved.every((e) => t.done(e, s)));
    const after = path.reduce((s, a) => t.apply(s, p.parse(a)), before);
    const target = mids.find((e) => t.done(e, after) && !solved.includes(e))!;
    const used = path.filter((a) => a === ALG.right || a === ALG.left);
    const side = used[used.length - 1] === ALG.right ? 'direita' : 'esquerda';
    t.commit(
      'Segunda camada',
      `Meio ${solved.length + 1} de 4`,
      used.length > 1
        ? `O meio ${t.label(target)} estava preso no lugar errado. Primeiro ele sai, com um encaixe qualquer. Depois entra pela ${side}.`
        : `Forme um T: o meio ${t.label(target)} alinhado com o centro da frente. A cor de cima mostra o lado: ele encaixa à ${side}.`,
      path,
      [target],
    );
  }

  const flat = (s: Uint8Array) => topEdges.filter((e) => p.facing(FACE.U, s[e]) === FACE.U).length;
  if (flat(t.s) % 2) parity?.('flip');
  if (flat(t.s) < 4) {
    const shape = flat(t.s) === 0 ? 'só o ponto do centro' : 'uma linha ou um L';
    const path = t.search([...TURN_U, ALG.cross], topEdges, (s) => flat(s) === 4);
    const reps = path.filter((a) => a === ALG.cross).length;
    t.commit('Cruz amarela', 'Forme a cruz', `No topo aparece ${shape} em amarelo. Faça ${ALG.cross}. Aqui foi ${times(reps)}.`, path, topEdges);
  }

  const aligned = (s: Uint8Array) => topEdges.every((e) => t.done(e, s));
  const align = () => t.commit('Alinhar a cruz', 'Meios com os centros', `Faça as pontas da cruz combinarem com os centros. Quando duas vizinhas já combinam, deixe uma atrás e outra à direita e faça ${ALG.edges}.`, t.search([...TURN_U, ...TURN_Y, ALG.edges], topEdges, aligned), topEdges);
  align();
  if (odd(t, topCorners) && parity) {
    parity('swap');
    align();
  }

  t.commit('Posicionar quinas', 'Cada quina no seu canto', `Ache uma quina que já está no canto certo, mesmo torcida, e deixe-a na frente à direita. Faça ${ALG.place} até todas chegarem ao lugar.`, t.search([...TURN_Y, ALG.place], [...topCorners, ...topEdges], (s) => topCorners.every((c) => t.placed(c, s)) && aligned(s)), topCorners);

  twistCorners(t, 'Girar quinas', { alg: ALG.twist, home: frontRight(p), up: FACE.U, turns: TURN_U, color: 'amarelo' });
  return t.steps;
}

export function solve2x2(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, '');
  const white = t.select('quina', FACE.D);
  const top = t.select('quina', FACE.U);
  // Sem centros, a referência é a primeira quina branca que ficar com o branco embaixo.
  const down = (s: Uint8Array) => white.some((c) => p.facing(FACE.D, s[c]) === FACE.D);
  if (!down(t.s)) {
    const path = t.search(['x', "x'", 'x2', 'z', "z'", 'z2'], white, down);
    t.commit('Primeira camada', 'Escolha uma quina', 'Vire o cubo inteiro até uma quina ficar com o branco para baixo. Ela será a sua referência.', path, white);
  }
  const score = (c: number) => white.filter((d) => t.s[d] === t.s[c]).length;
  const ref = white.filter((c) => p.facing(FACE.D, t.s[c]) === FACE.D).sort((a, b) => score(b) - score(a))[0];
  t.s[t.s.length - 1] = t.s[ref];

  whiteCorners(t, 'Primeira camada');
  t.commit('Posicionar quinas', 'Cada quina no seu canto', `Olhe só as cores de cada quina, sem ligar para a posição delas. Gire o topo e faça ${ALG.place} até todas estarem no canto certo.`, t.search([...TURN_U, ...TURN_Y, ALG.place], top, (s) => top.every((c) => t.placed(c, s))), top);
  twistCorners(t, 'Girar quinas', { alg: ALG.twist, home: frontRight(p), up: FACE.U, turns: TURN_U, color: 'amarelo' });
  return t.steps;
}
