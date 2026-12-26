import { len, sub } from './geometry';
import { FACE, COLOR_NAME } from './puzzles';
import type { Move, Puzzle, State } from './puzzle';
import { qRotate } from './rotation';

/** Um passo da resolução guiada, com a explicação e os giros que a pessoa vai ver. */
export interface SolveStep {
  stage: string;
  title: string;
  text: string;
  moves: Move[];
  /** Peças em destaque durante o passo. */
  pieces: number[];
}

/**
 * Resolve do jeito que uma pessoa aprende: por etapas, usando só os algoritmos das aulas.
 * Cada etapa é uma busca em largura curta em que os "passos" são os próprios algoritmos.
 */
class Tracker {
  /** Orientação de cada peça e, na última posição, a do cubo inteiro. */
  s: Uint8Array;
  readonly steps: SolveStep[] = [];
  private readonly G: number;
  private readonly slots: Int16Array;
  private readonly whole: number;

  constructor(readonly p: Puzzle, state: State, anchors: string) {
    this.G = p.group.size;
    this.slots = new Int16Array(p.pieces.length * this.G);
    p.pieces.forEach((piece, i) => {
      for (let g = 0; g < this.G; g++) {
        const c = qRotate(p.quat(g), piece.center);
        this.slots[i * this.G + g] = p.pieces.findIndex((q) => len(sub(q.center, c)) < 1e-3);
      }
    });
    this.whole = p.axes[0].cuts.length + 1;
    const fixed = p.pieces.flatMap((q, i) => (q.kind === anchors ? [i] : []));
    let frame = 0;
    if (fixed.length) {
      for (let h = 0; h < this.G; h++) if (fixed.every((i) => this.slot(i, h) === this.slot(i, state[i]))) frame = h;
    }
    this.s = new Uint8Array([...state, frame]);
  }

  /** Lugar onde a peça i fica se estiver na orientação g. */
  slot(i: number, g: number) {
    return this.slots[i * this.G + g];
  }

  apply(s: Uint8Array, moves: Move[]) {
    const out = s.slice();
    const last = out.length - 1;
    const all = (1 << this.whole) - 1;
    for (const m of moves) {
      const row = this.p.rotation(m.axis, m.turns) * this.G;
      for (let i = 0; i < last; i++) if (this.p.moves(i, out[i], m)) out[i] = this.p.group.mul[row + out[i]];
      if (m.mask === all) out[last] = this.p.group.mul[row + out[last]];
    }
    return out;
  }

  frame(s = this.s) {
    return s[s.length - 1];
  }
  done(i: number, s = this.s) {
    return s[i] === this.frame(s);
  }
  placed(i: number, s = this.s) {
    return this.slot(i, s[i]) === this.slot(i, this.frame(s));
  }

  /** Busca em largura sobre os algoritmos dados. Devolve a lista de algoritmos usados. */
  search(macros: string[], track: number[], goal: (s: Uint8Array) => boolean, limit = 400000): string[] {
    if (goal(this.s)) return [];
    const parsed = macros.map((m) => this.p.parse(m));
    const key = (s: Uint8Array) => {
      let k = String.fromCharCode(s[s.length - 1]);
      for (const i of track) k += String.fromCharCode(s[i]);
      return k;
    };
    const nodes: { s: Uint8Array; from: number; via: number }[] = [{ s: this.s, from: -1, via: -1 }];
    const seen = new Set([key(this.s)]);
    for (let at = 0; at < nodes.length && nodes.length < limit; at++) {
      for (let m = 0; m < macros.length; m++) {
        const s = this.apply(nodes[at].s, parsed[m]);
        const k = key(s);
        if (seen.has(k)) continue;
        seen.add(k);
        nodes.push({ s, from: at, via: m });
        if (goal(s)) {
          const path: string[] = [];
          for (let n = nodes.length - 1; nodes[n].from >= 0; n = nodes[n].from) path.unshift(macros[nodes[n].via]);
          return path;
        }
      }
    }
    throw new Error(`Etapa sem solução em ${this.p.id}`);
  }

  commit(stage: string, title: string, text: string, algs: string[], pieces: number[]) {
    if (!algs.length) return;
    const moves = algs.flatMap((a) => this.p.parse(a));
    this.s = this.apply(this.s, moves);
    this.steps.push({ stage, title, text, moves, pieces });
  }

  /** Nome de uma peça pelas cores: "branco, verde e laranja". */
  label(i: number) {
    const { colors } = this.p.spec;
    const names = this.p.pieces[i].stickers
      .map((s) => COLOR_NAME[colors[s.face]])
      .sort((a, b) => Number(b === 'branco') - Number(a === 'branco'));
    return names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
  }

  select(kind: string, face?: number, without?: number) {
    return this.p.pieces.flatMap((q, i) =>
      q.kind === kind &&
      (face === undefined || q.stickers.some((s) => s.face === face)) &&
      (without === undefined || !q.stickers.some((s) => s.face === without))
        ? [i]
        : [],
    );
  }
}

const TURN_U = ['U', "U'", 'U2'];
const TURN_Y = ['y', "y'", 'y2'];
export const ALG = {
  corner: "R U R' U'",
  right: "U R U' R' U' F' U F",
  left: "U' L' U L U F U' F'",
  cross: "F R U R' U' F'",
  edges: "R U R' U R U2 R' U",
  place: "U R U' L' U R' U' L",
  twist: "R' D' R D",
  pyraFlip: "R' L R L' U L' U' L",
  pyraCycle: "R U' R' U' R U' R'",
  pyraCycle2: "R U R' U R U R'",
};

const times = (n: number) => (n === 1 ? 'uma vez' : n === 2 ? 'duas vezes' : `${n} vezes`);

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

/** Gira as quinas amarelas com R' D' R D até o amarelo ficar em cima. */
function twistCorners(t: Tracker, stage: string) {
  const top = t.select('quina', FACE.U);
  const up = (i: number, s = t.s) => t.p.facing(FACE.U, s[i]) === FACE.U;
  const front = () => {
    const home = t.p.pieces.findIndex((q) => q.kind === 'quina' && q.center[0] > 0 && q.center[1] > 0 && q.center[2] > 0);
    return top.find((i) => t.slot(i, t.s[i]) === home)!;
  };
  const wrong = top.filter((i) => !up(i)).length;
  if (wrong) {
    for (let k = 1; k <= wrong; k++) {
      const spin = ['', ...TURN_U].find((u) => {
        const s = u ? t.apply(t.s, t.p.parse(u)) : t.s;
        const home = t.p.pieces.findIndex((q) => q.kind === 'quina' && q.center[0] > 0 && q.center[1] > 0 && q.center[2] > 0);
        return top.some((i) => t.slot(i, s[i]) === home && !up(i, s));
      })!;
      const algs: string[] = spin ? [spin] : [];
      let s = spin ? t.apply(t.s, t.p.parse(spin)) : t.s;
      const home = t.slot(front(), t.s[front()]);
      const target = top.find((i) => t.slot(i, s[i]) === home)!;
      while (!up(target, s)) {
        algs.push(ALG.twist, ALG.twist);
        s = t.apply(s, t.p.parse(`${ALG.twist} ${ALG.twist}`));
      }
      const reps = algs.filter((a) => a === ALG.twist).length;
      t.commit(
        stage,
        `Quina ${k} de ${wrong}`,
        `${spin ? 'Gire só o topo para trazer a próxima quina errada para a frente à direita' : 'Comece pela quina da frente à direita'} e repita ${ALG.twist} até o amarelo ficar em cima. Aqui foram ${reps} vezes. O resto do cubo parece bagunçado, mas volta no final.`,
        algs,
        [target],
      );
    }
  }
  const last = ['U', "U'", 'U2'].find((u) => top.every((i) => t.done(i, t.apply(t.s, t.p.parse(u)))));
  if (last) t.commit(stage, 'Último giro', 'Gire o topo até as cores das laterais baterem. Pronto!', [last], top);
}

function solve3x3(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, 'centro');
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
  if (flat(t.s) < 4) {
    const shape = flat(t.s) === 0 ? 'só o ponto do centro' : 'uma linha ou um L';
    const path = t.search([...TURN_U, ALG.cross], topEdges, (s) => flat(s) === 4);
    const reps = path.filter((a) => a === ALG.cross).length;
    t.commit('Cruz amarela', 'Forme a cruz', `No topo aparece ${shape} em amarelo. Faça ${ALG.cross}. Aqui foi ${times(reps)}.`, path, topEdges);
  }

  const aligned = (s: Uint8Array) => topEdges.every((e) => t.done(e, s));
  t.commit('Alinhar a cruz', 'Meios com os centros', `Faça as pontas da cruz combinarem com os centros. Quando duas vizinhas já combinam, deixe uma atrás e outra à direita e faça ${ALG.edges}.`, t.search([...TURN_U, ...TURN_Y, ALG.edges], topEdges, aligned), topEdges);

  t.commit('Posicionar quinas', 'Cada quina no seu canto', `Ache uma quina que já está no canto certo, mesmo torcida, e deixe-a na frente à direita. Faça ${ALG.place} até todas chegarem ao lugar.`, t.search([...TURN_Y, ALG.place], [...topCorners, ...topEdges], (s) => topCorners.every((c) => t.placed(c, s)) && aligned(s)), topCorners);

  twistCorners(t, 'Girar quinas');
  return t.steps;
}

function solve2x2(p: Puzzle, state: State): SolveStep[] {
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
  twistCorners(t, 'Girar quinas');
  return t.steps;
}

function solvePyraminx(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, 'centro');
  const at = (kind: string, axis: number) =>
    p.pieces.findIndex((q) => q.kind === kind && q.center.every((c, k) => Math.abs(c / len(q.center) - p.axes[axis].dir[k]) < 1e-2));
  const names = ['U', 'L', 'R', 'B'];
  const centers = names.map((_, a) => at('centro', a));
  const tips = names.map((_, a) => at('ponta', a));
  const base = t.select('meio', 0);
  const top = t.select('meio').filter((i) => !base.includes(i));

  // Os eixos podem estar em qualquer vértice: o que importa é cada ponta combinar com o centro logo abaixo.
  const tipMoves = names.flatMap((n) => [n.toLowerCase(), `${n.toLowerCase()}'`]);
  t.commit('Pontas', 'Alinhe as pontas', 'Cada ponta gira sozinha. Gire até ela ficar com as mesmas cores da peça logo abaixo.', t.search(tipMoves, [...tips, ...centers], (s) => tips.every((c, a) => s[c] === s[centers[a]])), tips);
  t.commit('Centros', 'Alinhe os centros', 'Gire cada vértice até os três centros de cada lado mostrarem a mesma cor.', t.search(names.flatMap((n) => [n, `${n}'`]), [...tips, ...centers], (s) => centers.every((c) => t.done(c, s))), centers);

  const corner = centers.slice(1);
  if (p.facing(0, t.frame()) !== 0) {
    throw new Error('Pyraminx fora da posição inicial');
  }
  for (;;) {
    const solved = base.filter((e) => t.done(e));
    if (solved.length === 3) break;
    const before = t.s;
    const path = t.search(['U', "U'", 'y', "y'", "R U' R'", "R U R'", "L' U L", "L' U' L"], [...base, ...corner], (s) =>
      base.filter((e) => t.done(e, s)).length > solved.length && solved.every((e) => t.done(e, s)) && corner.every((c) => t.done(c, s)));
    const after = path.reduce((s, a) => t.apply(s, p.parse(a)), before);
    const target = base.find((e) => t.done(e, after) && !solved.includes(e))!;
    t.commit('Base', `Meio ${solved.length + 1} de 3`, `Encaixe o meio ${t.label(target)} na base: abra espaço com um vértice, gire o topo e feche.`, path, [target]);
  }
  const all = [...top, ...centers, ...tips, ...base];
  t.commit('Topo', 'Os três últimos meios', `Faltam só os meios de cima. ${ALG.pyraCycle} troca os três de lugar e ${ALG.pyraFlip} vira dois deles.`, t.search(['U', "U'", 'y', "y'", ALG.pyraCycle, ALG.pyraCycle2, ALG.pyraFlip], all, (s) => all.every((i) => t.done(i, s))), top);
  return t.steps;
}

export const canSolve = (id: string) => id === '2x2' || id === '3x3' || id === 'pyraminx';

export function solve(p: Puzzle, state: State): SolveStep[] {
  if (p.id === '3x3') return solve3x3(p, state);
  if (p.id === '2x2') return solve2x2(p, state);
  if (p.id === 'pyraminx') return solvePyraminx(p, state);
  throw new Error(`Ainda não há resolução guiada para ${p.id}`);
}
