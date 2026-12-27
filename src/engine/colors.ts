import { cross, dot, len, norm, sub } from './geometry';
import type { V3 } from './geometry';
import type { Puzzle, PuzzleId, State } from './puzzle';
import { COLOR_NAME } from './puzzles';
import { qRotate } from './rotation';

/** Cubos em que dá para informar as cores do cubo real. */
export const READABLE: PuzzleId[] = ['2x2', '3x3', 'pyraminx'];

/** Cor de cada adesivo, como índice da face que tem aquela cor. `null` = ainda não informada. */
export type Colors = (number | null)[];

export interface Cell {
  /** Posição em `Colors`. */
  id: number;
  piece: number;
  /** Contorno do adesivo, visto de frente. */
  pts: [number, number][];
  /** Centro fixo do 3x3: a cor já é conhecida. */
  fixed: boolean;
}

export interface FaceNet {
  face: number;
  name: string;
  /** Como segurar o cubo para ver esta face do jeito desenhado. */
  hint: string;
  normal: V3;
  cells: Cell[];
}

export type Reading =
  | { ok: true; state: State }
  | { ok: false; missing: number; message: string; cells: number[] };

const firstId = (p: Puzzle) => {
  const from: number[] = [];
  let n = 0;
  for (const piece of p.pieces) {
    from.push(n);
    n += piece.stickers.length;
  }
  return { from, total: n };
};

const CUBE: [face: number, name: string, hint: string][] = [
  [4, 'Frente', 'Comece com o verde virado para você.'],
  [0, 'Direita', 'Vire o cubo para a esquerda. O lado direito vem para a frente.'],
  [5, 'Trás', 'Vire mais uma vez para a esquerda.'],
  [1, 'Esquerda', 'Vire mais uma vez para a esquerda.'],
  [2, 'Topo', 'Volte à frente e incline o cubo para você. A frente fica embaixo no desenho.'],
  [3, 'Base', 'Volte à frente e incline o cubo para trás. A frente fica em cima no desenho.'],
];
const PYRA: [face: number, name: string, hint: string][] = [
  [3, 'Frente', 'Deixe a ponta sem amarelo para cima.'],
  [1, 'Direita', 'Vire a pirâmide para a esquerda, sem inclinar.'],
  [2, 'Esquerda', 'Vire mais uma vez para a esquerda.'],
  [0, 'Base', 'Volte à frente e incline para trás. A frente fica em cima no desenho.'],
];

/** Desenho plano de cada face, com os adesivos na ordem de leitura. */
export function faceNets(p: Puzzle): FaceNet[] {
  const { from } = firstId(p);
  return (p.id === 'pyraminx' ? PYRA : CUBE).map(([face, name, hint]) => {
    const n = p.spec.solid[face].n;
    const up: V3 = Math.abs(n[1]) > 0.99 ? [0, 0, n[1] > 0 ? -1 : 1] : norm(sub([0, 1, 0], [n[0] * n[1], n[1] * n[1], n[2] * n[1]]));
    const right = cross(up, n);
    const cells = p.pieces.flatMap((piece, i) =>
      piece.stickers.flatMap((s, k) => {
        if (s.face !== face) return [];
        const pts = s.facet.pts.map((v): [number, number] => [dot(v, right), -dot(v, up)]);
        const middle = (k: 0 | 1) => (Math.min(...pts.map((v) => v[k])) + Math.max(...pts.map((v) => v[k]))) / 2;
        const mid = [middle(0), middle(1)];
        return [{ id: from[i] + k, piece: i, pts, mid, fixed: p.id === '3x3' && piece.kind === 'centro' }];
      }),
    );
    cells.sort((a, b) => (Math.abs(a.mid[1] - b.mid[1]) > 0.05 ? a.mid[1] - b.mid[1] : a.mid[0] - b.mid[0]));
    return { face, name, hint, normal: n, cells };
  });
}

export function blank(p: Puzzle): Colors {
  const out: Colors = Array(firstId(p).total).fill(null);
  for (const net of faceNets(p)) for (const c of net.cells) if (c.fixed) out[c.id] = net.face;
  return out;
}

/** Cores que se veem em um estado: o caminho inverso de `readColors`. */
export function colorsOf(p: Puzzle, state: State): Colors {
  const { from, total } = firstId(p);
  const out: Colors = Array(total).fill(null);
  p.pieces.forEach((piece, i) => {
    const center = qRotate(p.quat(state[i]), piece.center);
    const slot = p.pieces.findIndex((q) => len(sub(q.center, center)) < 1e-3);
    for (const s of piece.stickers) {
      const to = p.facing(s.face, state[i]);
      out[from[slot] + p.pieces[slot].stickers.findIndex((q) => q.face === to)] = s.face;
    }
  });
  return out;
}

const parity = (perm: number[]) => {
  const seen = new Set<number>();
  let odd = 0;
  perm.forEach((_, i) => {
    let n = 0;
    for (let j = i; !seen.has(j); j = perm[j]) {
      seen.add(j);
      n++;
    }
    if (n) odd += n - 1;
  });
  return odd % 2;
};

const REBUILD = 'Se todas as cores estiverem certas, alguém desmontou o cubo e remontou errado.';

/** Descobre a posição de cada peça pelas cores e confere se o cubo tem solução. */
export function readColors(p: Puzzle, colors: Colors): Reading {
  const { from } = firstId(p);
  // No feminino, para combinar com "cor" e "peça": amarela, vermelha, branca.
  const name = (face: number) => COLOR_NAME[p.spec.colors[face]].replace(/o$/, 'a');
  const cellsOf = (slot: number) => p.pieces[slot].stickers.map((_, k) => from[slot] + k);
  const fail = (message: string, cells: number[] = []): Reading => ({ ok: false, missing: 0, message, cells });

  const missing = colors.filter((c) => c === null).length;
  if (missing) return { ok: false, missing, message: '', cells: [] };

  const each = colors.length / p.spec.solid.length;
  for (let f = 0; f < p.spec.solid.length; f++) {
    const cells = colors.flatMap((c, i) => (c === f ? [i] : []));
    if (cells.length > each) return fail(`Há ${cells.length} adesivos na cor ${name(f)}, e só existem ${each}.`, cells);
  }

  const state = p.solved();
  /** where[peça] = lugar em que ela está. */
  const where: number[] = Array(p.pieces.length).fill(-1);
  for (let slot = 0; slot < p.pieces.length; slot++) {
    const spot = p.pieces[slot];
    const seen = new Map(spot.stickers.map((s, k) => [s.face, colors[from[slot] + k]!]));
    let found = -1;
    let twin = false;
    for (let i = 0; i < p.pieces.length && found < 0; i++) {
      const piece = p.pieces[i];
      if (piece.kind !== spot.kind) continue;
      for (let g = 0; g < p.group.size; g++) {
        if (len(sub(qRotate(p.quat(g), piece.center), spot.center)) > 1e-3) continue;
        if (!piece.stickers.every((s) => seen.get(p.facing(s.face, g)) === s.face)) continue;
        if (where[i] >= 0) {
          twin = true;
          continue;
        }
        found = i;
        state[i] = g;
        break;
      }
    }
    if (found < 0) {
      const list = [...seen.values()].map(name);
      const text = `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`;
      return fail(twin ? `A peça ${text} aparece duas vezes. Confira os adesivos marcados.` : `Não existe uma peça ${text}. Confira os adesivos marcados.`, cellsOf(slot));
    }
    where[found] = slot;
  }

  const ofKind = (kind: string) => p.pieces.flatMap((q, i) => (q.kind === kind ? [i] : []));
  const order = (list: number[]) => parity(list.map((i) => list.indexOf(where[i])));

  // Torção de uma quina: quantos passos, no sentido horário, o adesivo de cima ou de baixo se afastou.
  const twist = (i: number) => {
    const spot = p.pieces[where[i]];
    const home = p.pieces[i];
    const vertical = (faces: { face: number }[]) => faces.find((s) => s.face === 2 || s.face === 3)!.face;
    const start = vertical(spot.stickers);
    const now = p.facing(vertical(home.stickers), state[i]);
    if (now === start) return 0;
    const n = (f: number) => p.spec.solid[f].n;
    return dot(cross(n(start), n(now)), spot.center) > 0 ? 1 : 2;
  };
  // Meio virado: o adesivo de referência não está na face de referência do lugar.
  const flip = (i: number) => {
    const ref = (list: { face: number }[]) =>
      p.id === 'pyraminx'
        ? Math.min(...list.map((s) => s.face))
        : (list.find((s) => s.face === 2 || s.face === 3) ?? list.find((s) => s.face >= 4))!.face;
    return p.facing(ref(p.pieces[i].stickers), state[i]) === ref(p.pieces[where[i]].stickers) ? 0 : 1;
  };
  const sum = (list: number[], f: (i: number) => number) => list.reduce((n, i) => n + f(i), 0);

  const edges = ofKind('meio');
  if (p.id === 'pyraminx') {
    const top = p.pieces.findIndex((q) => q.kind === 'centro' && !q.stickers.some((s) => s.face === 0));
    if (where[top] !== top) return fail('A pirâmide está em outra posição. Deixe a ponta sem amarelo para cima e informe as cores de novo.');
    const frame = Array.from({ length: p.group.size }, (_, g) => g).find((g) =>
      ofKind('centro').every((i) => len(sub(qRotate(p.quat(g), p.pieces[i].center), p.pieces[where[i]].center)) < 1e-3));
    if (frame === undefined) return fail('Os centros não combinam entre si. Confira as peças logo abaixo das pontas.');
    if (order(edges)) return fail(`Dois meios parecem trocados. Confira os meios. ${REBUILD}`);
  } else {
    const corners = ofKind('quina');
    if (sum(corners, twist) % 3) return fail(`Uma quina está torcida. Confira as cores das quinas. ${REBUILD}`);
    if (p.id === '3x3' && order(corners) !== order(edges)) return fail(`Duas peças parecem trocadas. Confira meios e quinas. ${REBUILD}`);
  }
  if (sum(edges, flip) % 2) return fail(`Um meio está virado ao contrário. Confira as cores dos meios. ${REBUILD}`);
  return { ok: true, state };
}
