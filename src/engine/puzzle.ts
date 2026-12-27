import { centroid, carve, dot, len, mean, norm, scale, sub } from './geometry';
import type { Cut, Facet, Plane, V3 } from './geometry';
import { RotationGroup, qAxis, qRotate } from './rotation';
import type { Quat } from './rotation';

export type PuzzleId =
  | '2x2' | '3x3' | '4x4' | '5x5' | '6x6' | '7x7'
  | 'pyraminx' | 'skewb' | 'megaminx' | 'square-1' | 'mirror';

export interface Axis {
  dir: V3;
  /** Menor giro permitido neste eixo, em radianos. */
  step: number;
  /** Distâncias dos cortes ao longo do eixo, da mais externa para a mais interna. */
  cuts: number[];
  /** Camadas que giram juntas quando a pessoa arrasta uma peça da camada i. 0 = não gira. */
  grab: number[];
}

/** Um giro: `mask` marca as camadas do eixo, `turns` é positivo no sentido anti-horário visto de `dir`. */
export interface Move {
  axis: number;
  mask: number;
  turns: number;
  name: string;
}

export interface NamedMove {
  axis: number;
  mask: number;
  /** Valor de `turns` para um giro horário simples. */
  sign: 1 | -1;
}

export interface Piece {
  cell: Facet[];
  center: V3;
  stickers: { face: number; facet: Facet }[];
  kind: string;
}

/** Orientação de cada peça, como índice do grupo de rotações. */
export type State = Uint8Array;

export interface PuzzleSpec {
  id: PuzzleId;
  solid: Plane[];
  cells: Facet[][];
  axes: Axis[];
  named: Record<string, NamedMove>;
  /** Cor de cada face. */
  colors: string[];
  kinds: (piece: { stickers: number; center: V3; cell: Facet[] }) => string;
  /** Tamanho típico de uma peça: controla arredondamento, folga e margem dos adesivos. */
  size: number;
  core: number;
  view: [azimuth: number, elevation: number];
  metal?: boolean;
  /** Camadas usadas para embaralhar, quando não são as mesmas que se arrastam. */
  mix?: number[];
  /** Ponto que fica no centro da tela, quando não é a origem. */
  middle?: V3;
  bandaged?: boolean;
  format?: (move: Move) => string;
  /** Leitura de algoritmos, quando a notação não é feita de letras. */
  read?: (alg: string) => Omit<Move, 'name'>[];
}

export class Puzzle {
  readonly id: PuzzleId;
  readonly pieces: Piece[];
  readonly group: RotationGroup;
  /** Raio da esfera que contém o quebra-cabeça. */
  readonly radius: number;
  /** Ponto que fica no centro da tela. */
  readonly middle: V3;
  /** Altura da base, medida a partir de `middle`. */
  readonly bottom: number;
  private readonly layers: Uint8Array;
  private readonly spans: Int8Array | null = null;
  private readonly faceOf: Int8Array;
  private readonly rotCache: number[][] = [];

  constructor(readonly spec: PuzzleSpec) {
    this.id = spec.id;
    this.pieces = spec.cells.map((cell) => {
      const center = centroid(cell);
      const outer = cell.filter((f) => f.plane.face >= 0);
      return {
        cell,
        center,
        stickers: outer.map((facet) => ({ face: facet.plane.face, facet })),
        kind: spec.kinds({ stickers: outer.length, center, cell }),
      };
    });
    this.group = new RotationGroup(spec.axes.map((a) => qAxis(a.dir, a.step)));

    const corners = this.pieces.flatMap((p) => p.stickers.flatMap((s) => s.facet.pts));
    const lo = [0, 1, 2].map((i) => Math.min(...corners.map((c) => c[i])));
    this.middle = spec.middle ?? [0, 0, 0];
    this.bottom = lo[1] - this.middle[1];
    this.radius = Math.max(...corners.map((c) => len(sub(c, this.middle))));

    const G = this.group.size;
    const A = spec.axes.length;
    this.layers = new Uint8Array(this.pieces.length * G * A);
    if (spec.bandaged) this.spans = new Int8Array(this.pieces.length * G * A);
    this.pieces.forEach((piece, p) => {
      for (let g = 0; g < G; g++) {
        const q = this.group.quats[g];
        const c = qRotate(q, piece.center);
        spec.axes.forEach((axis, a) => {
          const at = (p * G + g) * A + a;
          const h = dot(c, axis.dir);
          this.layers[at] = axis.cuts.filter((cut) => h < cut).length;
          if (this.spans) {
            const hs = piece.cell.flatMap((f) => f.pts.map((v) => dot(qRotate(q, v), axis.dir)));
            const min = Math.min(...hs);
            const max = Math.max(...hs);
            if (axis.cuts.some((cut) => min < cut - 1e-4 && max > cut + 1e-4)) this.spans[at] = 1;
          }
        });
      }
    });

    const F = spec.solid.length;
    this.faceOf = new Int8Array(F * G);
    for (let f = 0; f < F; f++) {
      for (let g = 0; g < G; g++) {
        const n = qRotate(this.group.quats[g], spec.solid[f].n);
        this.faceOf[f * G + g] = spec.solid.findIndex((s) => dot(s.n, n) > 0.999);
      }
    }
  }

  get axes() {
    return this.spec.axes;
  }

  /** Distância da ponta mais afastada. Só muda nos cubos que perdem a forma: Mirror e Square-1. */
  reach(state: State): number {
    if (!this.spec.middle && !this.spec.bandaged) return this.radius;
    let far = 0;
    this.pieces.forEach((piece, p) => {
      const q = this.group.quats[state[p]];
      for (const s of piece.stickers) for (const v of s.facet.pts) far = Math.max(far, len(sub(qRotate(q, v), this.middle)));
    });
    return far;
  }

  solved(): State {
    return new Uint8Array(this.pieces.length);
  }

  layer(piece: number, g: number, axis: number) {
    return this.layers[(piece * this.group.size + g) * this.axes.length + axis];
  }

  moves(piece: number, g: number, move: Pick<Move, 'axis' | 'mask'>) {
    return ((move.mask >> this.layer(piece, g, move.axis)) & 1) === 1;
  }

  /** Índice, no grupo, da rotação feita por um giro. */
  rotation(axis: number, turns: number): number {
    const n = this.order(axis);
    const known = (this.rotCache[axis] ??= []);
    const k = ((turns % n) + n) % n;
    const { dir, step } = this.axes[axis];
    return (known[k] ??= this.group.find(qAxis(dir, step * k)));
  }

  apply(state: State, move: Move): State {
    const out = state.slice();
    const row = this.rotation(move.axis, move.turns) * this.group.size;
    for (let p = 0; p < this.pieces.length; p++) {
      if (this.moves(p, state[p], move)) out[p] = this.group.mul[row + state[p]];
    }
    return out;
  }

  applyAll(state: State, moves: Move[]): State {
    return moves.reduce((s, m) => this.apply(s, m), state);
  }

  /** Verdadeiro se alguma peça atravessa o corte e trava o giro (Square-1). */
  blocked(state: State, move: Pick<Move, 'axis' | 'mask'>): boolean {
    if (!this.spans || move.mask === (1 << (this.axes[move.axis].cuts.length + 1)) - 1) return false;
    const G = this.group.size;
    const A = this.axes.length;
    for (let p = 0; p < this.pieces.length; p++) if (this.spans[(p * G + state[p]) * A + move.axis]) return true;
    return false;
  }

  /** Resolvido quando cada face mostra adesivos de uma única face original. */
  isSolved(state: State): boolean {
    const G = this.group.size;
    const seen = new Map<number, number>();
    for (let p = 0; p < this.pieces.length; p++) {
      for (const s of this.pieces[p].stickers) {
        const now = this.faceOf[s.face * G + state[p]];
        if (now < 0) return false;
        const was = seen.get(now);
        if (was === undefined) seen.set(now, s.face);
        else if (was !== s.face) return false;
      }
    }
    return true;
  }

  /** Face para onde aponta, agora, o adesivo que nasceu na face `face`. */
  facing(face: number, g: number) {
    return this.faceOf[face * this.group.size + g];
  }

  order(axis: number) {
    return Math.round((2 * Math.PI) / this.axes[axis].step);
  }

  /** Reduz `turns` ao menor giro equivalente. */
  wrap(axis: number, turns: number) {
    const n = this.order(axis);
    let t = ((turns % n) + n) % n;
    if (t > n / 2) t -= n;
    return t;
  }

  same(a: Move, b: Move) {
    return a.axis === b.axis && a.mask === b.mask && this.wrap(a.axis, a.turns - b.turns) === 0;
  }

  /**
   * O que ainda falta de `expected` depois que a pessoa faz `move`.
   * Um giro longo, como a meia-volta, pode ser feito em partes. Devolve `undefined` se o giro não serve.
   */
  remaining(expected: Move, move: Move): Move | null | undefined {
    if (this.same(expected, move)) return null;
    if (move.axis !== expected.axis || move.mask !== expected.mask) return undefined;
    const turns = this.wrap(expected.axis, expected.turns - move.turns);
    return Math.abs(turns) < Math.abs(expected.turns) ? this.named({ ...expected, turns }) : undefined;
  }

  invert(move: Move): Move {
    return this.named({ ...move, turns: -move.turns });
  }

  inverse(moves: Move[]): Move[] {
    return [...moves].reverse().map((m) => this.invert(m));
  }

  /** Preenche o nome de um giro a partir do eixo e das camadas. */
  named(move: Omit<Move, 'name'>): Move {
    const full = { ...move, name: '' };
    if (this.spec.format) return { ...full, name: this.spec.format(full) };
    for (const [name, m] of Object.entries(this.spec.named)) {
      if (m.axis !== move.axis || m.mask !== move.mask) continue;
      const t = move.turns * m.sign;
      const count = Math.abs(t) === 1 ? '' : String(Math.abs(t));
      return { ...full, name: `${name}${count}${t < 0 && Math.abs(t) * 2 !== this.order(move.axis) ? "'" : ''}` };
    }
    return full;
  }

  parse(alg: string): Move[] {
    if (this.spec.read) return this.spec.read(alg).map((m) => this.named(m));
    return alg
      .replace(/[()]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => {
        const m = /^(.+?)(\d*)('?)$/.exec(token);
        const base = m && this.spec.named[m[1]];
        if (!base) throw new Error(`Movimento desconhecido em ${this.id}: ${token}`);
        const turns = (m[2] ? Number(m[2]) : 1) * (m[3] ? -1 : 1) * base.sign;
        return { axis: base.axis, mask: base.mask, turns, name: token };
      });
  }

  /** Sequência aleatória de giros, sem repetir o mesmo eixo duas vezes seguidas. */
  scramble(length: number, random: () => number = Math.random): Move[] {
    if (this.spec.bandaged) return this.scrambleSquare1(length, random);
    const out: Move[] = [];
    let state = this.solved();
    let last = -1;
    for (let guard = 0; out.length < length && guard < length * 50; guard++) {
      const axis = Math.floor(random() * this.axes.length);
      if (axis === last) continue;
      const usable = this.spec.mix ?? [...new Set(this.axes[axis].grab.filter(Boolean))];
      if (!usable.length) continue;
      const mask = usable[Math.floor(random() * usable.length)];
      const n = this.order(axis);
      const turns = this.wrap(axis, 1 + Math.floor(random() * (n - 1)));
      const move = this.named({ axis, mask, turns });
      if (this.blocked(state, move)) continue;
      state = this.apply(state, move);
      out.push(move);
      last = axis;
    }
    return out;
  }

  /** No Square-1 só valem combinações de camadas que deixam a barra livre. */
  private scrambleSquare1(length: number, random: () => number): Move[] {
    const out: Move[] = [];
    let state = this.solved();
    const slash = this.named({ axis: 1, mask: 1, turns: 1 });
    while (out.length < length) {
      const options: Move[][] = [];
      for (let u = -5; u <= 6; u++) {
        for (let d = -5; d <= 6; d++) {
          if (!u && !d) continue;
          const pair: Move[] = [];
          if (u) pair.push(this.named({ axis: 0, mask: 1, turns: u }));
          if (d) pair.push(this.named({ axis: 0, mask: 4, turns: d }));
          if (!this.blocked(this.applyAll(state, pair), slash)) options.push(pair);
        }
      }
      const step = [...options[Math.floor(random() * options.length)], slash];
      out.push(...step);
      state = this.applyAll(state, step);
    }
    return out.slice(0, length);
  }

  quat(g: number): Quat {
    return this.group.quats[g];
  }

  /** Adesivo da peça mais alinhado a uma direção local, ou null se a direção aponta para dentro. */
  stickerAt(piece: number, local: V3) {
    let best: Piece['stickers'][number] | null = null;
    let score = 0.6;
    for (const s of this.pieces[piece].stickers) {
      const d = dot(s.facet.plane.n, local);
      if (d > score) {
        score = d;
        best = s;
      }
    }
    return best;
  }
}

export { carve, mean, norm, scale };
export type { Cut, Facet, Plane, V3 };
