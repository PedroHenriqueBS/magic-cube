import { describe, expect, it } from 'vitest';
import { blank, colorsOf, faceNets, readColors } from './colors';
import type { Colors } from './colors';
import { getPuzzle } from './puzzles';
import { solve } from './solver';

describe.each(['2x2', '3x3', 'pyraminx'] as const)('cores do %s', (id) => {
  const p = getPuzzle(id);

  it('lê 40 cubos embaralhados e resolve cada um', () => {
    for (let i = 0; i < 40; i++) {
      const start = p.applyAll(p.solved(), p.scramble(20));
      const colors = colorsOf(p, start);
      const read = readColors(p, colors);
      if (!read.ok) throw new Error(read.message);
      expect(colorsOf(p, read.state)).toEqual(colors);
      const end = p.applyAll(read.state, solve(p, read.state).flatMap((s) => s.moves));
      expect(p.isSolved(end)).toBe(true);
    }
  });

  it('aceita o cubo segurado de outro jeito quando não há centro fixo', () => {
    if (id === '3x3') return;
    for (const turn of id === '2x2' ? ['x', "y'", 'z2', "x y'"] : ['y', "y'"]) {
      const start = p.applyAll(p.applyAll(p.solved(), p.scramble(15)), p.parse(turn));
      const read = readColors(p, colorsOf(p, start));
      if (!read.ok) throw new Error(read.message);
      expect(p.isSolved(p.applyAll(read.state, solve(p, read.state).flatMap((s) => s.moves)))).toBe(true);
    }
  });

  it('cobre cada adesivo uma vez, em ordem de leitura', () => {
    const nets = faceNets(p);
    const ids = nets.flatMap((n) => n.cells.map((c) => c.id));
    expect(new Set(ids).size).toBe(blank(p).length);
    const mid = (pts: [number, number][], k: 0 | 1) => (Math.min(...pts.map((v) => v[k])) + Math.max(...pts.map((v) => v[k]))) / 2;
    for (const { cells } of nets) {
      cells.slice(1).forEach((c, i) => {
        const dy = mid(c.pts, 1) - mid(cells[i].pts, 1);
        const dx = mid(c.pts, 0) - mid(cells[i].pts, 0);
        expect(dy > 0.05 || (Math.abs(dy) < 0.05 && dx > 0.05)).toBe(true);
      });
    }
  });

  it('avisa quantos adesivos faltam', () => {
    const read = readColors(p, blank(p));
    expect(read.ok ? 0 : read.missing).toBe(blank(p).filter((c) => c === null).length);
  });
});

describe('cubos impossíveis', () => {
  const p = getPuzzle('3x3');
  const message = (change: (c: Colors) => void, q = p) => {
    const colors = colorsOf(q, q.solved());
    change(colors);
    const read = readColors(q, colors);
    return read.ok ? 'ok' : read.message;
  };
  const cells = (kind: string, n = 0, q = p) => {
    const i = q.pieces.flatMap((x, k) => (x.kind === kind ? [k] : []))[n];
    return faceNets(q).flatMap((f) => f.cells).filter((c) => c.piece === i).map((c) => c.id).sort((a, b) => a - b);
  };
  const cycle = (c: Colors, ids: number[]) => {
    const old = ids.map((i) => c[i]);
    ids.forEach((id, k) => (c[id] = old[(k + 1) % ids.length]));
  };
  it('meio virado', () => expect(message((c) => cycle(c, cells('meio')))).toMatch(/meio está virado/));
  it('quina torcida', () => expect(message((c) => cycle(c, cells('quina')))).toMatch(/torcida|Não existe/));
  it('duas peças trocadas', () => {
    // Troca dois meios que têm a cor amarela em comum.
    const nets = faceNets(p);
    const top = nets.find((n) => n.face === 2)!.cells.filter((c) => p.pieces[c.piece].kind === 'meio').slice(0, 2);
    const side = top.map((t) => nets.flatMap((n) => n.cells).find((c) => c.piece === t.piece && c.id !== t.id)!.id);
    expect(message((c) => cycle(c, side))).toMatch(/trocadas/);
  });
  it('cor demais e peça que não existe', () => {
    const [a] = cells('meio');
    expect(message((c) => (c[a] = c[a] === 0 ? 1 : 0))).toMatch(/Há 10 adesivos/);
    expect(message((c) => cycle(c, [cells('meio', 0)[0], cells('meio', 11)[0]]))).toMatch(/Não existe|duas vezes/);
  });
  it('meio virado na pirâmide', () => {
    const q = getPuzzle('pyraminx');
    expect(message((c) => cycle(c, cells('meio', 0, q)), q)).toMatch(/meio está virado/);
  });
});
