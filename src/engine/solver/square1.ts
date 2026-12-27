import { qRotate } from '../rotation';
import type { Puzzle, State } from '../puzzle';
import { ALG, times } from './algs';
import { Tracker } from './tracker';
import type { SolveStep } from './tracker';

/**
 * As 24 casas de 30 graus do Square-1: 0 a 11 no topo e 12 a 23 na base, em sentido anti-horário a partir
 * da direita. Cada casa guarda o número da peça que está ali; uma quina ocupa duas casas.
 */
type Ring = number[];

const mod = (n: number) => ((n % 12) + 12) % 12;
const wrap = (n: number) => (mod(n) > 6 ? mod(n) - 12 : mod(n));
const pair = (u: number, d: number) => `(${wrap(u)},${wrap(d)})`;
const turn = (r: Ring, u: number, d: number): Ring => r.map((_, k) => (k < 12 ? r[mod(k + u)] : r[12 + mod(k - d)]));
const slash = (r: Ring): Ring => {
  const out = [...r];
  for (const k of [9, 10, 11, 0, 1, 2]) {
    const m = 12 + mod(-1 - k);
    out[k] = r[m];
    out[m] = r[k];
  }
  return out;
};
const PLACES = Array.from({ length: 24 }, (_, k) => k);
const moved = new Map<string, Ring>();
/** Aplica um algoritmo. O efeito de cada um sobre as casas é calculado uma vez só. */
const run = (r: Ring, alg: string): Ring => {
  let from = moved.get(alg);
  if (!from) {
    from = [...alg.matchAll(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\//g)].reduce((x, [token, u, d]) => (token === '/' ? slash(x) : turn(x, Number(u), Number(d))), PLACES);
    moved.set(alg, from);
  }
  return from.map((k) => r[k]);
};
/** Menor número entre as 12 rotações de cada desenho de cortes: o mesmo para camadas de mesma forma. */
const SHAPE = Array.from({ length: 4096 }, (_, m) => Math.min(...Array.from({ length: 12 }, (__, k) => ((m >> k) | (m << (12 - k))) & 4095)));
const QUARTERS = [0, 3, 6, -3];

export function solveSquare1(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, '');
  const small = p.pieces.map((q) => q.kind === 'meio');
  const read = (s: ArrayLike<number>): Ring => {
    const ring: Ring = new Array<number>(24).fill(-1);
    p.pieces.forEach((q, i) => {
      if (q.kind === 'miolo') return;
      const c = qRotate(p.quat(s[i]), q.center);
      const at = (Math.atan2(-c[2], c[0]) * 6) / Math.PI;
      const base = c[1] > 0 ? 0 : 12;
      for (const k of small[i] ? [at] : [at - 0.5, at + 0.5]) ring[base + mod(Math.round(k))] = i;
    });
    return ring;
  };
  // A metade esquerda do meio diz qual lado está para cima: a barra nunca mexe nela.
  const [left, right] = [true, false].map((l) => p.pieces.findIndex((q) => q.kind === 'miolo' && q.center[0] < 0 === l));
  if (t.s[left] !== 0) t.commit('Forma de cubo', 'Segure o cubo', 'Vire o cubo inteiro de cabeça para baixo, para a metade esquerda do meio ficar na posição certa.', ['x2'], [left]);
  const home = read(p.solved());
  const upper = new Set(home.slice(0, 12));
  let ring = read(t.s);
  const save = (stage: string, title: string, text: string, algs: string[], pieces: number[]) => {
    t.commit(stage, title, text, algs, pieces);
    ring = read(t.s);
  };
  /** Casa do primeiro meio de uma camada em forma de cubo, ou -1 se ela não tem essa forma. */
  const offset = (r: Ring, base: number) => [0, 1, 2].findIndex((o) => QUARTERS.every((q) => small[r[base + mod(q + o)]]));
  const square = (r: Ring) => offset(r, 0) >= 0 && offset(r, 12) >= 0;
  const level = (r: Ring) => pair(offset(r, 0), -offset(r, 12));

  /** Busca em largura: \`next\` devolve as jogadas possíveis, \`key\` diz o que importa nesta etapa. */
  const search = (key: (r: Ring) => number, goal: (r: Ring) => boolean, next: (r: Ring) => string[]): string[] => {
    const nodes: { r: Ring; prev: number; alg: string }[] = [{ r: ring, prev: -1, alg: '' }];
    const seen = new Set([key(ring)]);
    for (let at = 0; at < nodes.length; at++) {
      if (goal(nodes[at].r)) {
        const path: string[] = [];
        for (let n = at; nodes[n].prev >= 0; n = nodes[n].prev) path.unshift(nodes[n].alg);
        return path;
      }
      for (const alg of next(nodes[at].r)) {
        const r = run(nodes[at].r, alg);
        const k = key(r);
        if (seen.has(k)) continue;
        seen.add(k);
        nodes.push({ r, prev: at, alg });
      }
    }
    throw new Error('Etapa sem solução no Square-1');
  };
  /** O mesmo padrão, não importa como cada camada foi girada. Só vale na forma de cubo. */
  const loose = (r: Ring, label: (i: number) => number) => {
    let key = 0;
    for (const b of [0, 12]) {
      const o = offset(r, b);
      let best = Infinity;
      for (const q of QUARTERS) {
        let n = 0;
        for (let k = 0; k < 12; k++) if (k % 3 < 2) n = n * 4 + label(r[b + mod(o + q + k)]);
        best = Math.min(best, n);
      }
      key = key * 65536 + best;
    }
    return key;
  };
  const spins = QUARTERS.flatMap((a) => QUARTERS.map((b) => [a, b]));
  const corners = p.pieces.flatMap((q, i) => (q.kind === 'quina' ? [i] : []));
  const edges = p.pieces.flatMap((q, i) => (q.kind === 'meio' ? [i] : []));

  if (!square(ring)) {
    const cuts = (r: Ring, b: number) => {
      let m = 0;
      for (let k = 0; k < 12; k++) if (r[b + k] !== r[b + mod(k + 1)]) m |= 1 << k;
      return m;
    };
    /** Giros de uma camada que deixam a barra livre: os cortes 2 e 8 precisam estar abertos. */
    const open = (r: Ring, b: number) => PLACES.slice(0, 12).filter((k) => [2, 8].every((c) => (cuts(r, b) >> mod(b ? c - k : c + k)) & 1)).map(wrap);
    const path = search((r) => SHAPE[cuts(r, 0)] * 4096 + SHAPE[cuts(r, 12)], square, (r) => {
      const downs = open(r, 12);
      return open(r, 0).flatMap((u) => downs.map((v) => `${pair(u, v)}/`));
    });
    path.forEach((alg, k) =>
      save('Forma de cubo', `Barra ${k + 1} de ${path.length}`, k + 1 === path.length ? 'Alinhe o topo e a base e vire a última barra: a forma de cubo aparece.' : 'Ainda não olhe as cores, só o formato. Gire o topo e a base até a barra ficar livre e vire a metade da direita.', [alg], [...corners, ...edges]),
    );
  }

  /** Jogadas que não estragam a forma de cubo. */
  const kept = (r: Ring) =>
    [[0, 2], [2, 0]].flatMap(([a, b]) => spins.map(([u, d]) => `${pair(offset(r, 0) - a + u, b - offset(r, 12) + d)}/`));
  const side = (i: number) => (upper.has(i) ? 0 : 1);
  const cornersApart = (r: Ring) => r.every((i, k) => small[i] || upper.has(i) === k < 12);
  if (!cornersApart(ring)) {
    const path = search((r) => loose(r, (i) => (small[i] ? 0 : side(i))), cornersApart, kept);
    save('Quinas por camada', 'Cada quina na sua camada', 'Junte na metade da direita as quinas que estão na camada errada, em cima e embaixo. A barra troca as duas metades de camada.', path, corners);
  }

  /** Repete um algoritmo girando o topo e a base entre uma vez e outra. */
  const plain = (alg: string) => alg.replaceAll(' ', '');
  const repeat = (algs: string[]) => () => algs.flatMap((alg) => spins.map(([u, d]) => (u || d ? pair(u, d) : '') + plain(alg)));
  const split = (path: string[], algs: string[]) =>
    path.flatMap((a) => {
      const alg = algs.find((x) => a.endsWith(plain(x)))!;
      return [a.slice(0, a.length - plain(alg).length), alg].filter(Boolean);
    });
  const straight = () => {
    const alg = level(ring);
    return alg === '(0,0)' ? [] : [alg];
  };
  const stage = (use: string[], key: (r: Ring) => number, goal: (r: Ring) => boolean) => {
    // Começa com as duas camadas alinhadas com o meio.
    const first = straight();
    const kept = ring;
    ring = run(ring, first.join(''));
    const path = split(search(key, goal, repeat(use)), use);
    ring = kept;
    return { algs: path.length ? [...first, ...path] : [], reps: path.filter((a) => use.includes(a)).length };
  };

  const apart = (r: Ring) => r.every((i, k) => upper.has(i) === k < 12);
  if (!apart(ring)) {
    const { algs, reps } = stage([ALG.sqLayers, ALG.sqLayersNear], (r) => loose(r, side), apart);
    save('Meios por camada', 'Cada meio na sua camada', `${algs.includes(ALG.sqLayers) ? `${ALG.sqLayers} troca dois meios opostos do topo com dois da base. ` : ''}${algs.includes(ALG.sqLayersNear) ? `${ALG.sqLayersNear} troca dois vizinhos. ` : ''}Antes de cada um, gire as camadas para trazer os meios errados. Aqui foi ${times(reps)}.`, algs, edges);
  }

  /** Número de 0 a 3 de cada peça dentro da sua camada e do seu tipo. */
  const rank = p.pieces.map((_, i) => (home.includes(i) ? Math.floor((home.indexOf(i) % 12) / 3) : 0));
  const cycle = (r: Ring) => loose(r, (i) => (small[i] ? 0 : rank[i]));
  const wanted = cycle(home);
  if (cycle(ring) !== wanted) {
    const { algs, reps } = stage([ALG.sqCorners], cycle, (r) => cycle(r) === wanted);
    save('Posicionar quinas', 'As quinas em ordem', `Este troca as duas quinas da frente, em cima e embaixo ao mesmo tempo. Gire as camadas para escolher quais. Aqui foi ${times(reps)}.`, algs, corners);
  }

  const match = (r: Ring) => r.every((i, k) => i === home[k]);
  /** Giro que leva as quinas de cada camada ao lugar. */
  const settle = (r: Ring) => {
    const [a, b] = [1, 13].map((k) => r.findIndex((i, c) => i === home[k] && r[c < 12 ? mod(c - 1) : 12 + mod(c - 1)] !== i));
    return pair(a - 1, 13 - b);
  };
  const tight = (r: Ring) => run(r, settle(r));
  const order = (r: Ring) => tight(r).reduce((n, i, k) => (k % 3 ? n : n * 4 + rank[i]), 0);
  if (!match(tight(ring))) {
    const now = tight(ring);
    // Trocas que faltam: se forem ímpares, só a paridade resolve.
    const left = new Set(edges);
    let cycles = 0;
    for (const e of edges) {
      if (left.has(e)) cycles++;
      for (let i = e; left.delete(i); i = now[home.indexOf(i)]);
    }
    if ((edges.length - cycles) % 2) {
      const lead = settle(ring);
      save('Paridade', 'Uma troca a mais', 'Falta um número ímpar de trocas, e nenhum algoritmo curto resolve isso. Esta sequência é longa: ela sai da forma de cubo, troca dois meios do topo e volta.', [...(lead === '(0,0)' ? [] : [lead]), ALG.sqParity], edges);
    }
    if (!match(tight(ring))) {
      const { algs, reps } = stage([ALG.sqEdges], order, (r) => match(tight(r)));
      const last = settle(run(ring, algs.join('').replaceAll(' ', '')));
      save('Posicionar meios', 'Os meios em ordem', `Este troca o meio da frente com o da esquerda, em cima, e o da frente com o da direita, embaixo. Aqui foi ${times(reps)}.`, last === '(0,0)' ? algs : [...algs, last], edges);
    }
  }
  if (!match(ring)) save('Posicionar meios', 'Último ajuste', 'Gire o topo e a base até as cores dos lados combinarem.', [settle(ring)], corners);
  if (t.s[right] !== 0) save('Camada do meio', 'A metade virada', `A metade da direita do meio está ao contrário. ${ALG.sqMiddle} vira só ela.`, [ALG.sqMiddle], [right]);
  return t.steps;
}
