import { COLOR_NAME, FACE, getPuzzle } from '../puzzles';
import type { Puzzle, State } from '../puzzle';
import { solveLayers } from './cube';
import { Tracker } from './tracker';
import type { SolveStep } from './tracker';

/**
 * Cubos de 4x4 a 7x7, pelo método de redução: centros, depois meios, e o que sobra é um 3x3.
 */

const flip = (m: string) => (m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : `${m}'`);
const turns = (m: string) => [m, `${m}'`, `${m}2`];
const OUTER = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap(turns);
const LETTER = 'RLUDFB';
/** Cores dos lados na ordem em que aparecem girando com y, com o amarelo em cima. */
const AROUND = [FACE.F, FACE.R, FACE.B, FACE.L];

/** Vira um par de meios (ou só a fatia dada) que está em cima, na frente. Não mexe em mais nada. */
export const flipAlg = (r: string, l: string) => `${r}2 B2 U2 ${l} U2 ${r}' U2 ${r} U2 F2 ${r} F2 ${l}' B2 ${r}2`;
/** Troca o meio da direita com o da esquerda, em cima. */
export const swapAlg = (r: string, u: string) => `${r}2 U2 ${r}2 ${u}2 ${r}2 ${u}2`;
/** Nomes usados nas paridades: a fatia interna (ou as duas, no 6x6) e o giro largo. */
export const inner = (n: number) => (n === 6 ? { r: '2-3R', l: '2-3L', u: '3Uw' } : { r: '2R', l: '2L', u: 'Uw' });

const sizeOf = (p: Puzzle) => p.axes[0].cuts.length + 1;

/** Efeito de cada giro sobre os lugares: `from[k]` diz de onde veio a peça que ficou no lugar k. */
class Perms {
  private readonly cache = new Map<string, Int16Array>();
  constructor(private readonly t: Tracker) {}
  get(name: string) {
    let from = this.cache.get(name);
    if (!from) {
      const { p } = this.t;
      const [m] = p.parse(name);
      from = Int16Array.from(p.pieces, (_, k) => k);
      for (let k = 0; k < p.pieces.length; k++) if (p.moves(k, 0, m)) from[this.t.slot(k, p.rotation(m.axis, m.turns))] = k;
      this.cache.set(name, from);
    }
    return from;
  }
}

// ---------- Centros ----------

interface Cycle {
  alg: string[];
  /** Lugares que mudam e de onde vem a peça de cada um. */
  cells: [to: number, from: number][];
}

const cycleCache = new Map<string, Cycle[]>();

/** Fatias que atravessam a face, com os nomes que se usa no cubo de verdade. */
function slices(n: number, face: 'U' | 'F') {
  const pairs = face === 'U' ? [['R', 'L', 'M'], ['F', 'B', 'S']] : [['U', 'D', 'E'], ['R', 'L', 'M']];
  return pairs.map(([a, b, mid]) => [
    ...[a, b].flatMap((x) => [`${x}w`, ...(n > 5 ? [`3${x}`, `3${x}w`] : [])]),
    ...(n % 2 ? [mid] : []),
  ]);
}

/** Trocas de três centros: oito giros que não mexem em mais nenhum centro. */
function cycles(t: Tracker, perms: Perms, face: 'U' | 'F', centers: number[]): Cycle[] {
  const key = `${t.p.id}${face}`;
  let list = cycleCache.get(key);
  if (list) return list;
  list = [];
  for (const group of slices(sizeOf(t.p), face)) {
    const all = group.flatMap(turns);
    for (const a of all) {
      for (const b of all) {
        if (a[0] === b[0] && a.replace(/['2]$/, '') === b.replace(/['2]$/, '')) continue;
        for (const f of [face, `${face}'`]) {
          const alg = [a, f, b, flip(f), flip(a), f, flip(b), flip(f)];
          const chain = alg.map((m) => perms.get(m)).reverse();
          const cells: Cycle['cells'] = [];
          for (const k of centers) {
            const from = chain.reduce((x, perm) => perm[x], k);
            if (from !== k) cells.push([k, from]);
            if (cells.length > 3) break;
          }
          if (cells.length === 3) list.push({ alg, cells });
        }
      }
    }
  }
  cycleCache.set(key, list);
  return list;
}

function centers(t: Tracker, perms: Perms) {
  const { p } = t;
  const n = sizeOf(p);
  const pieces = t.select('centro');
  const own = (i: number) => p.pieces[i].stickers[0].face;
  const cells = LETTER.split('').map((_, f) => pieces.filter((i) => own(i) === f));
  /** Cor que está, agora, em cada lugar de centro. */
  const paint = (s = t.s) => {
    const col = new Int8Array(p.pieces.length);
    for (const i of pieces) col[t.slot(i, s[i])] = own(i);
    return col;
  };
  const count = (col: Int8Array, face: number, color: number) => cells[face].filter((k) => col[k] === color).length;
  const fixed = n % 2 ? cells.map((list) => list.find((k) => p.pieces[k].center.filter((v) => Math.abs(v) < 1e-6).length === 2)!) : null;
  const name = (color: number) => COLOR_NAME[p.spec.colors[color]];

  /** A melhor sequência curta: ajusta os dois lados, abre uma fatia, gira o centro e fecha. */
  const next = (col: Int8Array, face: 'U' | 'F', color: number, done: number[]): string[] => {
    const T = LETTER.indexOf(face);
    const have = count(col, T, color);
    let best: string[] = [];
    let score = 0;
    const still = [face, `${face}'`, `${face}2`];
    for (const group of slices(n, face)) {
      for (const slice of group.flatMap(turns)) {
        const open = perms.get(slice);
        const close = perms.get(flip(slice));
        const moved = cells[T].find((k) => open[k] !== k)!;
        const src = p.pieces[open[moved]].stickers[0].face;
        if (done.includes(src)) continue;
        for (const a of ['', ...still]) {
          for (const b of ['', ...turns(LETTER[src])]) {
            for (const spin of still) {
              const alg = [a, b, slice, spin, flip(slice)].filter(Boolean);
              const turn = perms.get(spin);
              const pa = a && perms.get(a);
              const pb = b && perms.get(b);
              let got = 0;
              for (const k of cells[T]) {
                let x = open[turn[close[k]]];
                if (pb) x = pb[x];
                if (pa) x = pa[x];
                if (col[x] === color) got++;
              }
              const s = (got - have) / alg.length;
              if (s > score + 1e-9) {
                score = s;
                best = alg;
              }
            }
          }
        }
      }
    }
    if (best.length) return best;
    // Nada mais entra só com abrir e fechar: troca três centros de uma vez.
    let cost = Infinity;
    for (const { alg, cells: list } of cycles(t, perms, face, pieces)) {
      const src = list.map(([, from]) => p.pieces[from].stickers[0].face).find((f) => f !== T);
      if (src === undefined || done.includes(src)) continue;
      for (const a of ['', ...still]) {
        for (const b of ['', ...turns(LETTER[src])]) {
          const total = alg.length + Number(!!a) + Number(!!b);
          if (total >= cost) continue;
          const at = (k: number) => {
            let x = k;
            if (b) x = perms.get(b)[x];
            if (a) x = perms.get(a)[x];
            return col[x];
          };
          let gain = 0;
          let ok = true;
          for (const [to, from] of list) {
            const f = p.pieces[to].stickers[0].face;
            if (f === T) gain += Number(at(from) === color) - Number(at(to) === color);
            else if (done.includes(f) && at(from) !== at(to)) ok = false;
          }
          if (ok && gain > 0) {
            cost = total;
            best = [a, b, ...alg].filter(Boolean);
          }
        }
      }
    }
    if (!best.length) throw new Error(`Centro sem solução em ${p.id}`);
    return best;
  };

  const fill = (face: 'U' | 'F', color: number, done: number[], lead: string[], order: string) => {
    const T = LETTER.indexOf(face);
    let algs = [...lead];
    let s = t.apply(t.s, algs.flatMap((a) => p.parse(a)));
    let col = paint(s);
    let have = count(col, T, color);
    let shown = have;
    const size = cells[T].length;
    // Cada passo encaixa mais ou menos uma fileira.
    const chunk = Math.max(2, n - 2);
    const save = () => {
      t.commit('Centros', `Centro ${name(color)}: ${have} de ${size}`, `${order} ${n === 4 || have < size ? '' : 'Este centro está pronto. '}Traga as peças para perto, abra uma fatia, gire a face e feche a fatia.`.replace(/\s+/g, ' '), algs, cells[T].flatMap((k) => pieces.filter((i) => own(i) === color && t.slot(i, s[i]) === k)));
      algs = [];
      shown = have;
    };
    while (have < size) {
      const step = next(col, face, color, done);
      algs.push(...step);
      s = t.apply(s, step.flatMap((a) => p.parse(a)));
      col = paint(s);
      have = count(col, T, color);
      if (have === size || have - shown >= chunk) save();
    }
    if (algs.length) save();
  };

  const solved = () => {
    const col = paint();
    return cells.every((list) => list.every((k) => col[k] === col[list[0]]));
  };
  if (solved()) return;

  // Branco em cima primeiro, porque ali dá para ver. Depois ele vai para baixo.
  const lead = (goal: (col: Int8Array) => number, options: string[][]) =>
    options.map((algs) => ({ algs, score: goal(paint(t.apply(t.s, algs.flatMap((a) => p.parse(a))))) - algs.length * 0.1 })).reduce((a, b) => (b.score > a.score ? b : a)).algs;
  const onTop = (color: number) => (col: Int8Array) => (fixed && col[fixed[FACE.U]] !== color ? -99 : count(col, FACE.U, color));
  const hold = lead(onTop(FACE.D), [[], ['x'], ["x'"], ['x2'], ['z'], ["z'"]]);
  fill('U', FACE.D, [], hold, 'Comece pelo branco, em cima.');
  fill('U', FACE.U, [FACE.D], ['x2'], 'Vire o cubo: o branco vai para baixo, e o amarelo é montado em cima.');
  const first = AROUND.map((color) => ({
    color,
    algs: lead((col) => (fixed && col[fixed[FACE.F]] !== color ? -99 : count(col, FACE.F, color)), [[], ['y'], ["y'"], ['y2']]),
  })).map((o) => ({ ...o, score: count(paint(t.apply(t.s, o.algs.flatMap((a) => p.parse(a)))), FACE.F, o.color) + (fixed && paint(t.apply(t.s, o.algs.flatMap((a) => p.parse(a))))[fixed[FACE.F]] !== o.color ? -99 : 0) })).reduce((a, b) => (b.score > a.score ? b : a));
  const from = AROUND.indexOf(first.color as (typeof AROUND)[number]);
  for (let k = 0; k < 4; k++) {
    if (solved()) return;
    fill('F', AROUND[(from + k) % 4], [FACE.U, FACE.D, FACE.L, FACE.B].slice(0, 2 + k), k ? ['y'] : first.algs, k ? 'Vire o cubo para o próximo lado.' : 'Agora os lados. Use só fatias deitadas, que não mexem no branco nem no amarelo.');
  }
}

// ---------- Meios ----------

const WINGS_LEFT = ["L' U L", "L' U' L", "L' U2 L", "F U F'", "F U' F'", "F U2 F'"];
const WINGS_RIGHT = ["R U R'", "R U' R'", "R U2 R'", "F' U F", "F' U' F", "F' U2 F"];
export const FLIP_RIGHT = "R U R' F R' F' R";

function edges(t: Tracker) {
  const { p } = t;
  const n = sizeOf(p);
  const wings = t.select('meio');
  const sideOf = (k: number) => p.pieces[k].stickers.map((s) => s.face).sort().join('');
  const groups = [...new Set(wings.map(sideOf))].map((key) => wings.filter((i) => sideOf(i) === key));
  /** Distância até o meio da aresta. */
  const off = (i: number) => {
    const { stickers, center } = p.pieces[i];
    const across = stickers.map((s) => Math.floor(s.face / 2));
    return Math.abs(center[[0, 1, 2].find((a) => !across.includes(a))!]);
  };
  groups.forEach((g) => g.sort((a, b) => off(a) - off(b)));
  /** Número (0 a 11) da aresta em que cada lugar fica. */
  const edgeOf = new Int8Array(p.pieces.length).fill(-1);
  groups.forEach((g, e) => g.forEach((k) => (edgeOf[k] = e)));
  const spot = (i: number, g: number) => edgeOf[t.slot(i, g)];
  const named = (a: number, b: number) => groups.findIndex((g) => sideOf(g[0]) === [a, b].sort().join(''));
  const LEFT = named(FACE.L, FACE.F);
  const RIGHT = named(FACE.R, FACE.F);
  const FRONT = named(FACE.U, FACE.F);
  const outer = OUTER.map((name) => {
    const [move] = p.parse(name);
    return { move, spots: groups.map((g) => spot(g[0], t.one(g[0], 0, move))) };
  });
  const rows = ['Uw', 'Dw', ...(n > 5 ? ['3U', '3D'] : [])].flatMap((r) => [r, `${r}'`]).map((name) => ({ name, back: flip(name), move: p.parse(name)[0] }));
  const whole = (g: number[], s = t.s) => g.every((i) => s[i] === s[g[0]]);

  /**
   * Leva a peça \`w\` para junto de \`ref\`: giros das faces até as duas ficarem na frente,
   * uma de cada lado, e então fatia, troca, fatia de volta.
   */
  const join = (group: number[], w: number, flips: boolean, limit: number) => {
    const [ref] = group;
    const kept = group.filter((i) => t.s[i] === t.s[ref]);
    const complete = groups.filter((g) => whole(g));
    const holds = (s: Uint8Array) => whole([...kept, w], s) && complete.every((g) => whole(g, s));
    let best: string[] | null = null;
    let cost = limit;
    // Estado da busca em um número só: orientação das duas peças e quais lugares têm aresta completa.
    let full = 0;
    for (const g of complete) full |= 1 << spot(g[0], t.s[g[0]]);
    const seen = new Set<number>();
    interface Node { a: number; b: number; full: number; via: number; prev: Node | null }
    let level: Node[] = [{ a: t.s[ref], b: t.s[w], full, via: -1, prev: null }];
    for (let depth = 0; depth < 5 && depth + 5 < cost && level.length; depth++) {
      const after: Node[] = [];
      for (const node of level) {
        const [a, b] = [spot(ref, node.a), spot(w, node.b)];
        if ((a === LEFT && b === RIGHT) || (a === RIGHT && b === LEFT)) {
          const fits = flips ? rows : rows.filter((r) => t.one(w, node.b, r.move) === node.a && t.one(ref, node.a, r.move) === node.a);
          if (fits.length) {
            const path: string[] = [];
            for (let n: Node = node; n.prev; n = n.prev) path.unshift(OUTER[n.via]);
            const s = t.apply(t.s, path.flatMap((m) => p.parse(m)));
            for (const row of fits) {
              for (const swap of flips ? [FLIP_RIGHT] : a === LEFT ? WINGS_LEFT : WINGS_RIGHT) {
                const tail = [row.name, swap, row.back];
                const total = depth + 2 + swap.split(' ').length;
                if (total >= cost || !holds(t.apply(s, tail.flatMap((m) => p.parse(m))))) continue;
                cost = total;
                best = [...path, ...tail];
              }
            }
          }
        }
        if (depth === 4) continue;
        for (let m = 0; m < outer.length; m++) {
          if (node.via >= 0 && Math.floor(node.via / 3) === Math.floor(m / 3)) continue;
          const { move, spots } = outer[m];
          const x = t.one(ref, node.a, move);
          const y = t.one(w, node.b, move);
          let next = 0;
          for (let k = 0; k < 12; k++) if ((node.full >> k) & 1) next |= 1 << spots[k];
          const key = (x * 24 + y) * 4096 + next;
          if (seen.has(key)) continue;
          seen.add(key);
          after.push({ a: x, b: y, full: next, via: m, prev: node });
        }
      }
      level = after;
    }
    return best && { algs: best, cost };
  };

  const label = (i: number) => t.label(i);
  for (;;) {
    const open = groups.filter((g) => !whole(g));
    if (!open.length) return;
    const missing = (g: number[]) => g.filter((i) => t.s[i] !== t.s[g[0]]).length;
    const group = open.reduce((a, b) => (missing(b) < missing(a) ? b : a));
    const title = `Aresta ${13 - open.length} de 12`;
    const algs: string[] = [];
    const before = t.s;
    let parity = '';
    while (!whole(group)) {
      const place = spot(group[0], t.s[group[0]]);
      const lost = group.filter((i) => t.s[i] !== t.s[group[0]] && spot(i, t.s[i]) !== place);
      let found = null as { algs: string[]; cost: number } | null;
      for (const flips of [false, true]) {
        for (const w of lost) {
          found = join(group, w, flips, found?.cost ?? Infinity) ?? found;
        }
        if (found) break;
      }
      if (!found) {
        if (lost.length) throw new Error(`Aresta sem solução em ${p.id}`);
        // As duas peças da mesma fatia estão trocadas dentro da própria aresta: paridade.
        const wrong = group.find((i) => t.s[i] !== t.s[group[0]])!;
        const depth = Math.round((n - 1) / 2 - off(wrong) * (n / 2)) + 1;
        const bring = t.search(OUTER, group, (s) => spot(group[0], s[group[0]]) === FRONT);
        parity = flipAlg(`${depth}R`, `${depth}L`);
        found = { algs: [...bring, parity], cost: 0 };
      }
      algs.push(...found.algs);
      t.s = t.apply(t.s, found.algs.flatMap((a) => p.parse(a)));
    }
    t.s = before;
    const last = open.length <= 2 && algs.some((a) => a === FLIP_RIGHT);
    t.commit(
      'Meios',
      title,
      parity
        ? `As peças de ${label(group[0])} estão na mesma aresta, mas trocadas entre si. É a paridade: deixe a aresta em cima, na frente, e faça a sequência inteira, sem pular nada.`
        : last
          ? `Faltam só duas arestas. Com as duas na frente, a fatia abre, ${FLIP_RIGHT} vira a da direita e a fatia fecha.`
          : `Junte as peças de ${label(group[0])}. Deixe uma em cada lado da frente. A fatia encosta as duas, três giros guardam o par em cima e a fatia volta.`,
      algs,
      group,
    );
  }
}

// ---------- O 3x3 que sobra ----------

/** Rastreador do 3x3 que repete, no cubo grande, cada passo que dá. */
class Reduced extends Tracker {
  private readonly twins: number[][];
  constructor(private readonly big: Tracker) {
    const p3 = getPuzzle('3x3');
    super(p3, Reduced.read(p3, big), 'centro');
    this.twins = p3.pieces.map((q) => Reduced.twins(q.center, big.p));
  }

  private static twins(center: readonly number[], p: Puzzle) {
    const zeros = center.filter((v) => Math.abs(v) < 0.1).length;
    const kind = ['quina', 'meio', 'centro'][zeros];
    return p.pieces.flatMap((q, i) => {
      if (q.kind !== kind) return [];
      const main = Math.max(...q.center.map(Math.abs));
      return q.center.every((v, a) => (Math.abs(v) > main - 0.05 ? Math.sign(v) : 0) === (Math.abs(center[a]) < 0.1 ? 0 : Math.sign(center[a]))) || (zeros === 0 && q.center.every((v, a) => v * center[a] > 0)) ? [i] : [];
    });
  }

  private static read(p3: Puzzle, big: Tracker): State {
    const { p } = big;
    const face = (i: number) => p.pieces[i].stickers[0].face;
    const middle = big.select('centro');
    let frame = 0;
    for (let h = 0; h < p.group.size; h++) if (middle.every((i) => p.facing(face(i), h) === p.facing(face(i), big.s[i]))) frame = h;
    return Uint8Array.from(p3.pieces, (q) => (q.kind === 'centro' ? frame : big.s[Reduced.twins(q.center, p)[0]]));
  }

  override commit(stage: string, title: string, text: string, algs: string[], pieces: number[]) {
    super.commit(stage, title, text, algs, pieces);
    this.big.commit(stage, title, text, algs, pieces.flatMap((i) => this.twins[i]));
  }

  parity(kind: 'flip' | 'swap') {
    const n = sizeOf(this.big.p);
    const { r, l, u } = inner(n);
    if (kind === 'flip') {
      const { p } = this;
      const topEdges = this.select('meio', FACE.U);
      const front = p.pieces.findIndex((q) => q.kind === 'meio' && q.center[1] > 0.1 && q.center[2] > 0.1);
      const up = (i: number, s: Uint8Array) => p.facing(FACE.U, s[i]) === FACE.U;
      const spin = this.search(['U', "U'", 'U2'], topEdges, (s) => topEdges.some((i) => this.slot(i, s[i]) === front && !up(i, s)));
      this.big.commit('Paridade', 'Um meio virado', 'Um número ímpar de meios mostra amarelo em cima. No 3x3 isso nunca acontece. Deixe um meio virado na frente e faça a sequência inteira: ela vira só ele.', [...spin, flipAlg(r, l)], topEdges.flatMap((i) => this.twins[i]));
    } else {
      this.big.commit('Paridade', 'Duas quinas trocadas', 'A cruz está certa, mas só duas quinas precisam trocar de lugar. No 3x3 isso nunca acontece. Esta sequência troca dois meios, e depois é só alinhar a cruz de novo.', [swapAlg(r, u)], this.select('quina', FACE.U).flatMap((i) => this.twins[i]));
    }
    this.s = new Uint8Array([...Reduced.read(this.p, this.big), this.frame()]);
  }
}

export function solveBig(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, '');
  if (p.isSolved(state)) return [];
  t.tidy = true;
  centers(t, new Perms(t));
  edges(t);
  t.tidy = false;
  const r = new Reduced(t);
  solveLayers(r, sizeOf(p) % 2 ? undefined : (kind) => r.parity(kind));
  return t.steps;
}
