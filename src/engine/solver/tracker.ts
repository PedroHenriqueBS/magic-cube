import { len, sub } from '../geometry';
import { COLOR_NAME } from '../puzzles';
import type { Move, Puzzle, State } from '../puzzle';
import { qRotate } from '../rotation';

/** Um passo da resolução guiada, com a explicação e os giros que a pessoa vai ver. */
export interface SolveStep {
  stage: string;
  title: string;
  text: string;
  moves: Move[];
  /** Peças em destaque durante o passo. */
  pieces: number[];
}

/** Conjunto de algoritmos com o efeito de cada um já calculado, lugar por lugar. */
export class Kit {
  readonly algs: string[];
  readonly cost: number[];
  readonly slots: number;
  /** Rotação que o algoritmo m aplica à peça que está no lugar k: effect[m * slots + k]. */
  readonly effect: Uint8Array;
  /** Rotação do cubo inteiro feita pelo algoritmo. */
  readonly whole: Uint8Array;

  constructor(p: Puzzle, algs: string[]) {
    const all = [...new Set(algs)].map((alg) => ({ alg, moves: p.parse(alg) })).sort((a, b) => a.moves.length - b.moves.length);
    const { mul, size } = p.group;
    this.slots = p.pieces.length;
    this.algs = all.map((a) => a.alg);
    this.cost = all.map((a) => a.moves.length);
    this.effect = new Uint8Array(all.length * this.slots);
    this.whole = new Uint8Array(all.length);
    all.forEach(({ moves }, m) => {
      for (const move of moves) {
        const row = p.rotation(move.axis, move.turns) * size;
        for (let k = m * this.slots; k < (m + 1) * this.slots; k++) {
          if (p.moves(k - m * this.slots, this.effect[k], move)) this.effect[k] = mul[row + this.effect[k]];
        }
        if (isWhole(p, move)) this.whole[m] = mul[row + this.whole[m]];
      }
    });
  }
}

/** Junta giros seguidos da mesma camada. Com `strict`, só tira os que se anulam, para não esconder os algoritmos. */
function merge(p: Puzzle, moves: Move[], strict: boolean): Move[] {
  const out: Move[] = [];
  for (const m of moves) {
    const last = out[out.length - 1];
    if (last?.axis !== m.axis || last.mask !== m.mask) {
      out.push(m);
      continue;
    }
    const turns = p.wrap(m.axis, last.turns + m.turns);
    if (turns && strict) {
      out.push(m);
      continue;
    }
    out.pop();
    if (turns) out.push(p.named({ ...m, turns }));
  }
  return out;
}

/** Verdadeiro se o giro leva todas as camadas, ou seja, vira o cubo inteiro. */
export const isWhole = (p: Puzzle, m: Move) => m.mask === (1 << (p.axes[m.axis].cuts.length + 1)) - 1;

/**
 * Resolve do jeito que uma pessoa aprende: por etapas, usando só os algoritmos das aulas.
 * Cada etapa é uma busca em largura curta em que os "passos" são os próprios algoritmos.
 */
export class Tracker {
  /** Orientação de cada peça e, na última posição, a do cubo inteiro. */
  s: Uint8Array;
  readonly steps: SolveStep[] = [];
  /** Junta giros seguidos da mesma camada, como F2 F' em F. */
  tidy = false;
  private readonly G: number;
  private readonly slots: Int16Array;

  constructor(readonly p: Puzzle, state: State, anchors: string) {
    this.G = p.group.size;
    this.slots = new Int16Array(p.pieces.length * this.G);
    p.pieces.forEach((piece, i) => {
      for (let g = 0; g < this.G; g++) {
        const c = qRotate(p.quat(g), piece.center);
        this.slots[i * this.G + g] = p.pieces.findIndex((q) => len(sub(q.center, c)) < 1e-3);
      }
    });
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

  /** Orientação de uma única peça depois de um giro. */
  one(i: number, g: number, m: Move) {
    return this.p.moves(i, g, m) ? this.p.group.mul[this.p.rotation(m.axis, m.turns) * this.G + g] : g;
  }

  apply(s: Uint8Array, moves: Move[]) {
    const out = s.slice();
    const last = out.length - 1;
    for (const m of moves) {
      const row = this.p.rotation(m.axis, m.turns) * this.G;
      for (let i = 0; i < last; i++) if (this.p.moves(i, out[i], m)) out[i] = this.p.group.mul[row + out[i]];
      if (isWhole(this.p, m)) out[last] = this.p.group.mul[row + out[last]];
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

  /**
   * Leva uma das peças `targets` ao lugar dela sem estragar as que já estão prontas,
   * pelo caminho com menos giros entre os algoritmos do kit.
   */
  carry(targets: number[], solved: number[], kit: Kit): { target: number; algs: string[] } {
    const { G } = this;
    const { mul } = this.p.group;
    const { algs, cost, effect, whole, slots } = kit;
    let best: { target: number; algs: string[] } | null = null;
    let bound = Infinity;
    /** Algoritmos que preservam as peças prontas, para cada posição do cubo inteiro. */
    const safe = new Map<number, number[]>();
    const usable = (frame: number) => {
      let list = safe.get(frame);
      if (!list) {
        const at = solved.map((i) => this.slot(i, frame));
        list = [];
        for (let m = 0; m < algs.length; m++) if (at.every((k) => effect[m * slots + k] === whole[m])) list.push(m);
        safe.set(frame, list);
      }
      return list;
    };
    for (const target of targets) {
      // Cada nó é (orientação da peça, orientação do cubo inteiro).
      const first = this.s[target] * G + this.frame();
      const from = new Map([[first, { cost: 0, prev: -1, via: -1 }]]);
      const open: number[][] = [[first]];
      search: for (let now = 0; now < open.length && now < bound; now++) {
        for (const node of open[now] ?? []) {
          if (from.get(node)!.cost !== now) continue;
          const g = Math.floor(node / G);
          const frame = node % G;
          if (g === frame) {
            const path: string[] = [];
            for (let n = from.get(node)!; n.prev >= 0; n = from.get(n.prev)!) path.unshift(algs[n.via]);
            best = { target, algs: path };
            bound = now;
            break search;
          }
          const slot = this.slot(target, g);
          for (const m of usable(frame)) {
            const total = now + cost[m];
            if (total >= bound) break;
            const id = mul[effect[m * slots + slot] * G + g] * G + mul[whole[m] * G + frame];
            if (id === node || (from.get(id)?.cost ?? Infinity) <= total) continue;
            from.set(id, { cost: total, prev: node, via: m });
            (open[total] ??= []).push(id);
          }
        }
      }
    }
    if (!best) throw new Error(`Peça sem caminho em ${this.p.id}`);
    return best;
  }

  commit(stage: string, title: string, text: string, algs: string[], pieces: number[]) {
    if (!algs.length) return;
    const moves = merge(this.p, algs.flatMap((a) => this.p.parse(a)), !this.tidy);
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
