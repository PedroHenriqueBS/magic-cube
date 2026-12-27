import { Puzzle, carve, norm, scale } from './puzzle';
import type { Axis, Cut, Facet, Move, NamedMove, Plane, PuzzleId, PuzzleSpec, V3 } from './puzzle';

export const COLOR = {
  yellow: '#ffd400',
  white: '#ffffff',
  green: '#00a651',
  blue: '#0a57d6',
  orange: '#ff7a00',
  red: '#d8142b',
};

export const COLOR_NAME: Record<string, string> = {
  [COLOR.yellow]: 'amarelo',
  [COLOR.white]: 'branco',
  [COLOR.green]: 'verde',
  [COLOR.blue]: 'azul',
  [COLOR.orange]: 'laranja',
  [COLOR.red]: 'vermelho',
  // Só no Megaminx.
  '#59b8ff': 'azul-claro',
  '#f7e7a6': 'creme',
  '#ff8fc7': 'rosa',
  '#8fd62a': 'verde-claro',
  '#7b2fbf': 'roxo',
  '#0a7a3b': 'verde-escuro',
  '#0a4fc4': 'azul-escuro',
  '#8b929c': 'cinza',
};

const X: V3 = [1, 0, 0];
const Y: V3 = [0, 1, 0];
const Z: V3 = [0, 0, 1];

/** Faces na ordem direita, esquerda, cima, baixo, frente, trás. */
export const FACE = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 } as const;

const box = (r: number, l: number, u: number, d: number, f: number, b: number): Plane[] => [
  { n: X, d: r, face: 0 },
  { n: scale(X, -1), d: l, face: 1 },
  { n: Y, d: u, face: 2 },
  { n: scale(Y, -1), d, face: 3 },
  { n: Z, d: f, face: 4 },
  { n: scale(Z, -1), d: b, face: 5 },
];

const cubeColors = [COLOR.orange, COLOR.red, COLOR.yellow, COLOR.white, COLOR.green, COLOR.blue];
const byStickers = (p: { stickers: number }) => ['', 'centro', 'meio', 'quina'][p.stickers] ?? 'quina';

function cube(n: number): PuzzleSpec {
  const cuts = Array.from({ length: n - 1 }, (_, i) => 1 - (2 * (i + 1)) / n);
  const all = (1 << n) - 1;
  const axis = (dir: V3): Axis => ({
    dir,
    step: Math.PI / 2,
    cuts,
    grab: Array.from({ length: n }, (_, i) => 1 << i),
  });
  const named: Record<string, NamedMove> = {};
  const outer: [string, string, number][] = [['R', 'L', 0], ['U', 'D', 1], ['F', 'B', 2]];
  for (const [pos, neg, a] of outer) {
    named[pos] = { axis: a, mask: 1, sign: -1 };
    named[neg] = { axis: a, mask: 1 << (n - 1), sign: 1 };
    for (let k = 1; k < Math.floor(n / 2); k++) {
      named[`${k + 1}${pos}`] = { axis: a, mask: 1 << k, sign: -1 };
      named[`${k + 1}${neg}`] = { axis: a, mask: 1 << (n - 1 - k), sign: 1 };
    }
  }
  // Giros largos (Rw, 3Rw): a face e as camadas vizinhas juntas, como nas competições.
  const mix = [1, 1 << (n - 1)];
  for (let k = 2; k <= Math.floor(n / 2) && n > 3; k++) {
    const near = (1 << k) - 1;
    const far = near << (n - k);
    const prefix = k > 2 ? String(k) : '';
    for (const [pos, neg, a] of outer) {
      named[`${prefix}${pos}w`] = { axis: a, mask: near, sign: -1 };
      named[`${prefix}${neg}w`] = { axis: a, mask: far, sign: 1 };
    }
    mix.push(near);
    if (near !== all - far) mix.push(far);
  }
  if (n === 6) {
    // As duas fatias internas de um lado, juntas: usadas nas paridades.
    named['2-3R'] = { axis: 0, mask: 6, sign: -1 };
    named['2-3L'] = { axis: 0, mask: 24, sign: 1 };
  }
  if (n % 2) {
    const mid = 1 << ((n - 1) / 2);
    named.M = { axis: 0, mask: mid, sign: 1 };
    named.E = { axis: 1, mask: mid, sign: 1 };
    named.S = { axis: 2, mask: mid, sign: -1 };
  }
  named.x = { axis: 0, mask: all, sign: -1 };
  named.y = { axis: 1, mask: all, sign: -1 };
  named.z = { axis: 2, mask: all, sign: -1 };
  const solid = box(1, 1, 1, 1, 1, 1);
  const planes: Cut[] = [X, Y, Z].flatMap((d) => cuts.map((c) => ({ n: d, d: c })));
  return {
    id: `${n}x${n}` as PuzzleId,
    solid,
    cells: carve(solid, planes),
    axes: [axis(X), axis(Y), axis(Z)],
    named,
    colors: cubeColors,
    kinds: byStickers,
    size: 2 / n,
    core: n === 2 ? 0 : 1 - 2 / n - 0.02,
    mix,
    view: [0.56, 0.5],
  };
}

function mirror(): PuzzleSpec {
  const base = cube(3);
  const solid = box(0.87, 1.13, 1.27, 0.73, 0.6, 1.4);
  const planes: Cut[] = [X, Y, Z].flatMap((d) => [1 / 3, -1 / 3].map((c) => ({ n: d, d: c })));
  return {
    ...base,
    id: 'mirror',
    solid,
    cells: carve(solid, planes),
    colors: Array(6).fill('#f0b429'),
    core: 0.32,
    metal: true,
    middle: [-0.13, 0.27, -0.4],
  };
}

function pyraminx(): PuzzleSpec {
  const r = 0.56;
  const s = Math.sqrt(8) / 3;
  const h = Math.sqrt(3) / 2;
  const tips: Record<string, V3> = {
    U: Y,
    L: [-s * h, -1 / 3, s / 2],
    R: [s * h, -1 / 3, s / 2],
    B: [0, -1 / 3, -s],
  };
  const names = ['U', 'L', 'R', 'B'];
  const solid: Plane[] = names.map((k, face) => ({ n: scale(tips[k], -1), d: r, face }));
  const cuts = [(5 * r) / 3, r / 3];
  const named: Record<string, NamedMove> = {};
  names.forEach((k, axis) => {
    named[k] = { axis, mask: 3, sign: -1 };
    named[k.toLowerCase()] = { axis, mask: 1, sign: -1 };
  });
  named.y = { axis: 0, mask: 7, sign: -1 };
  return {
    id: 'pyraminx',
    solid,
    cells: carve(solid, names.flatMap((k) => cuts.map((d) => ({ n: tips[k], d })))),
    axes: names.map((k) => ({ dir: tips[k], step: (2 * Math.PI) / 3, cuts, grab: [1, 3, 0] })),
    named,
    // Faces opostas a U, L, R e B: base, direita, esquerda e frente.
    colors: [COLOR.yellow, COLOR.blue, COLOR.red, COLOR.green],
    kinds: ({ stickers, center }) =>
      stickers === 2 ? 'meio' : Math.max(...names.map((k) => center[0] * tips[k][0] + center[1] * tips[k][1] + center[2] * tips[k][2])) > cuts[0] ? 'ponta' : 'centro',
    size: 0.62,
    core: 0.2,
    middle: [0, 0.22, 0],
    view: [0.78, 0.34],
  };
}

function skewb(): PuzzleSpec {
  // Cada letra é um canto: F ou B, R ou L. O D na frente indica os cantos de baixo.
  const dirs: [string, string, V3][] = [
    ['FR', 'DBL', norm([1, 1, 1])],
    ['FL', 'DBR', norm([-1, 1, 1])],
    ['BL', 'DFR', norm([-1, 1, -1])],
    ['BR', 'DFL', norm([1, 1, -1])],
  ];
  const solid = box(1, 1, 1, 1, 1, 1);
  const named: Record<string, NamedMove> = {};
  dirs.forEach(([name], axis) => (named[name] = { axis, mask: 1, sign: -1 }));
  dirs.forEach(([, name], axis) => (named[name] = { axis, mask: 2, sign: 1 }));
  // Eixos sem corte: servem só para virar o cubo inteiro.
  ['x', 'y', 'z'].forEach((name, i) => (named[name] = { axis: dirs.length + i, mask: 1, sign: -1 }));
  return {
    id: 'skewb',
    solid,
    cells: carve(solid, dirs.map(([, , n]) => ({ n, d: 0 }))),
    axes: [
      ...dirs.map(([, , dir]) => ({ dir, step: (2 * Math.PI) / 3, cuts: [0], grab: [1, 2] })),
      ...[X, Y, Z].map((dir) => ({ dir, step: Math.PI / 2, cuts: [], grab: [0] })),
    ],
    named,
    colors: cubeColors,
    kinds: ({ stickers }) => (stickers === 1 ? 'centro' : 'quina'),
    size: 0.8,
    core: 0,
    view: [0.56, 0.5],
  };
}

function megaminx(): PuzzleSpec {
  const d = 1.16;
  const y = 1 / Math.sqrt(5);
  const ring = 2 / Math.sqrt(5);
  const at = (deg: number, h: number): V3 => [ring * Math.sin((deg * Math.PI) / 180), h, ring * Math.cos((deg * Math.PI) / 180)];
  const faces: [string, V3, string][] = [
    ['U', Y, '#8b929c'],
    ['F', at(0, y), '#ff7a00'],
    ['R', at(72, y), '#59b8ff'],
    ['BR', at(144, y), '#f7e7a6'],
    ['BL', at(216, y), '#ff8fc7'],
    ['L', at(288, y), '#8fd62a'],
    ['DR', at(36, -y), '#7b2fbf'],
    ['DBR', at(108, -y), '#0a7a3b'],
    ['B', at(180, -y), '#d8142b'],
    ['DBL', at(252, -y), '#0a4fc4'],
    ['DL', at(324, -y), '#ffd400'],
    ['D', scale(Y, -1), '#ffffff'],
  ];
  const solid: Plane[] = faces.map(([, n], face) => ({ n, d, face }));
  const cut = d * 0.72;
  const named: Record<string, NamedMove> = {};
  faces.forEach(([name], axis) => (named[name] = { axis, mask: 1, sign: -1 }));
  named.y = { axis: 0, mask: 3, sign: -1 };
  return {
    id: 'megaminx',
    solid,
    cells: carve(solid, faces.map(([, n]) => ({ n, d: cut }))),
    axes: faces.map(([, dir]) => ({ dir, step: (2 * Math.PI) / 5, cuts: [cut], grab: [1, 0] })),
    named,
    colors: faces.map(([, , c]) => c),
    kinds: byStickers,
    size: 0.46,
    core: cut * 0.98,
    view: [0.3, 0.42],
  };
}

function square1(): PuzzleSpec {
  const h = 1 / 3;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  // Linha vertical pelo eixo, no ângulo dado (0 = direita, 90 = frente).
  const line = (deg: number): V3 => [Math.sin(rad(deg)), 0, -Math.cos(rad(deg))];
  const slash: V3 = [Math.cos(rad(15)), 0, Math.sin(rad(15))];
  const solid = box(1, 1, 1, 1, 1, 1);
  const slab = (lo: number, hi: number): Plane[] => [
    ...solid.filter((p) => Math.abs(p.n[1]) < 0.5 || (p.n[1] > 0 ? hi === 1 : lo === -1)),
    ...(hi === 1 ? [] : [{ n: Y, d: hi, face: -1 }]),
    ...(lo === -1 ? [] : [{ n: scale(Y, -1), d: -lo, face: -1 }]),
  ];
  const wedges = [15, 75, 105, 165].map((a) => ({ n: line(a), d: 0 }));
  const cells: Facet[][] = [
    ...carve(slab(h, 1), wedges),
    ...carve(slab(-h, h), [{ n: slash, d: 0 }]),
    ...carve(slab(-1, -h), wedges),
  ];
  return {
    id: 'square-1',
    solid,
    cells,
    axes: [
      { dir: Y, step: Math.PI / 6, cuts: [h, -h], grab: [1, 0, 4] },
      { dir: slash, step: Math.PI, cuts: [0], grab: [1, 2] },
    ],
    named: {},
    // "(3, -1)" gira o topo e a base; "/" vira a metade da direita; "x2" põe o cubo inteiro de cabeça para baixo.
    read: (alg) =>
      [...alg.matchAll(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\/|x2/g)].flatMap(([token, u, d]) =>
        token === 'x2' ? [{ axis: 1, mask: 3, turns: 1 }] : token === '/' ? [{ axis: 1, mask: 1, turns: 1 }] : [{ axis: 0, mask: 1, turns: -Number(u) }, { axis: 0, mask: 4, turns: Number(d) }].filter((m) => m.turns)),
    format: (m: Move) => (m.axis === 1 ? (m.mask === 3 ? 'x2' : '/') : m.mask === 1 ? `(${-m.turns}, 0)` : `(0, ${m.turns})`),
    colors: cubeColors,
    kinds: ({ stickers, center }) => (Math.abs(center[1]) < 0.1 ? 'miolo' : stickers === 3 ? 'quina' : 'meio'),
    size: 0.6,
    core: 0,
    view: [0.42, 0.5],
    bandaged: true,
  };
}

const build: Record<PuzzleId, () => PuzzleSpec> = {
  '2x2': () => cube(2),
  '3x3': () => cube(3),
  '4x4': () => cube(4),
  '5x5': () => cube(5),
  '6x6': () => cube(6),
  '7x7': () => cube(7),
  pyraminx,
  skewb,
  megaminx,
  'square-1': square1,
  mirror,
};

export const PUZZLE_IDS = Object.keys(build) as PuzzleId[];
export const isPuzzleId = (id: string | undefined): id is PuzzleId => !!id && id in build;

const cache = new Map<PuzzleId, Puzzle>();

/** Os quebra-cabeças são construídos uma única vez, na primeira vez em que são pedidos. */
export function getPuzzle(id: PuzzleId): Puzzle {
  let p = cache.get(id);
  if (!p) cache.set(id, (p = new Puzzle(build[id]())));
  return p;
}
