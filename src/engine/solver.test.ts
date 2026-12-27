import { describe, expect, it } from 'vitest';
import { getPuzzle } from './puzzles';
import { solve } from './solver';
import type { PuzzleId } from './puzzle';

/** Gerador pseudoaleatório fixo, para que uma falha possa ser repetida. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const cases: [PuzzleId, number, number][] = [
  ['2x2', 12, 150],
  ['3x3', 25, 60],
  ['pyraminx', 14, 150],
  ['skewb', 14, 60],
  ['mirror', 25, 20],
  ['4x4', 40, 6],
  ['5x5', 50, 3],
  ['6x6', 60, 2],
  ['7x7', 70, 1],
  ['megaminx', 60, 3],
  ['square-1', 24, 30],
];

describe.each(cases)('resolução guiada do %s', (id, length, runs) => {
  it(`resolve ${runs} embaralhamentos`, () => {
    const p = getPuzzle(id);
    let worst = 0;
    let moves = 0;
    for (let i = 0; i < runs; i++) {
      const start = p.applyAll(p.solved(), p.scramble(length, seeded(i + 1)));
      const t0 = performance.now();
      const steps = solve(p, start);
      worst = Math.max(worst, performance.now() - t0);
      const list = steps.flatMap((s) => s.moves);
      moves += list.length;
      expect(p.isSolved(p.applyAll(start, list)), `semente ${i + 1}`).toBe(true);
    }
    console.log(`${id}: média de ${(moves / runs).toFixed(0)} giros, pior tempo ${worst.toFixed(0)} ms`);
  }, 60000);

  it('não faz nada em um cubo já resolvido', () => {
    const p = getPuzzle(id);
    expect(solve(p, p.solved())).toEqual([]);
  });
});

it('resolve o 3x3 mesmo depois de giros de fatia e do cubo inteiro', () => {
  const p = getPuzzle('3x3');
  const start = p.applyAll(p.solved(), p.parse("M U x R' E F2 S z' D M' L2 y"));
  expect(p.isSolved(p.applyAll(start, solve(p, start).flatMap((s) => s.moves)))).toBe(true);
});
