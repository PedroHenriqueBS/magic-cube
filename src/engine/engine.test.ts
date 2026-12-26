import { describe, expect, it } from 'vitest';
import { PUZZLE_IDS, getPuzzle } from './puzzles';
import type { PuzzleId } from './puzzle';

const expected: Record<PuzzleId, Record<string, number>> = {
  '2x2': { quina: 8 },
  '3x3': { quina: 8, meio: 12, centro: 6 },
  '4x4': { quina: 8, meio: 24, centro: 24 },
  '5x5': { quina: 8, meio: 36, centro: 54 },
  '6x6': { quina: 8, meio: 48, centro: 96 },
  '7x7': { quina: 8, meio: 60, centro: 150 },
  pyraminx: { ponta: 4, centro: 4, meio: 6 },
  skewb: { quina: 8, centro: 6 },
  megaminx: { quina: 20, meio: 30, centro: 12 },
  'square-1': { quina: 8, meio: 8, miolo: 2 },
  mirror: { quina: 8, meio: 12, centro: 6 },
};

describe.each(PUZZLE_IDS)('%s', (id) => {
  const p = getPuzzle(id);

  it('tem as peças certas', () => {
    const count: Record<string, number> = {};
    for (const piece of p.pieces) count[piece.kind] = (count[piece.kind] ?? 0) + 1;
    expect(count).toEqual(expected[id]);
  });

  it('embaralha e volta ao estado resolvido', () => {
    const moves = p.scramble(30);
    expect(moves).toHaveLength(30);
    expect(moves.every((m) => m.name)).toBe(true);
    const mixed = p.applyAll(p.solved(), moves);
    expect(p.isSolved(p.solved())).toBe(true);
    expect(p.isSolved(mixed)).toBe(false);
    expect(p.isSolved(p.applyAll(mixed, p.inverse(moves)))).toBe(true);
  });

  it('cada giro volta ao início depois de uma volta completa', () => {
    p.axes.forEach((a, axis) => {
      for (const mask of new Set(a.grab.filter(Boolean))) {
        let s = p.solved();
        for (let i = 0; i < p.order(axis); i++) s = p.apply(s, p.named({ axis, mask, turns: 1 }));
        expect([...s]).toEqual([...p.solved()]);
      }
    });
  });
});

describe('notação do 3x3', () => {
  const p = getPuzzle('3x3');
  const order = (alg: string) => {
    let s = p.solved();
    const m = p.parse(alg);
    for (let i = 1; i < 2000; i++) if (p.isSolved((s = p.applyAll(s, m)))) return i;
    return -1;
  };
  it("R U R' U' tem ordem 6 e R U tem ordem 105", () => {
    expect(order("R U R' U'")).toBe(6);
    expect(order('R U')).toBe(105);
  });
  it('nomeia e lê os mesmos giros', () => {
    for (const n of ["R", "R'", 'R2', "U'", 'F2', "L'", 'D', 'B', 'M', "E'", 'S', 'y']) {
      const [m] = p.parse(n);
      expect(p.named(m).name).toBe(n);
    }
  });
});

describe('Square-1', () => {
  it('trava a barra quando uma quina atravessa o corte', () => {
    const p = getPuzzle('square-1');
    const slash = p.named({ axis: 1, mask: 1, turns: 1 });
    expect(p.blocked(p.solved(), slash)).toBe(false);
    const turned = (t: number) => p.apply(p.solved(), p.named({ axis: 0, mask: 1, turns: t }));
    expect([1, 2, 3].map((t) => p.blocked(turned(t), slash))).toContain(true);
    expect(p.blocked(turned(3), slash)).toBe(false);
  });
});
