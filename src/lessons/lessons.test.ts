import { describe, expect, it } from 'vitest';
import { FACE, getPuzzle } from '../engine/puzzles';
import type { State } from '../engine/puzzle';
import { len, sub } from '../engine/geometry';
import { qRotate } from '../engine/rotation';
import { COURSES } from './lessons';
import type { Case } from './lessons';

/** Estado inicial de um caso: o final, com o algoritmo desfeito. */
const startOf = (id: string, c: Case) => {
  const p = getPuzzle(id as never);
  const end = p.applyAll(p.solved(), p.parse(c.base ?? ''));
  return { p, end, start: p.applyAll(end, p.inverse(p.parse(c.alg.join(' ')))) };
};

/** Orientação do cubo inteiro, que muda com y. */
const frameOf = (id: string, c: Case) => {
  const p = getPuzzle(id as never);
  const turns = p.inverse(p.parse(c.alg.join(' '))).filter((m) => /^[xyz]/.test(m.name));
  return p.applyAll(p.solved(), turns)[0];
};

for (const course of COURSES) {
  describe(course.id, () => {
    for (const stage of course.stages) {
      for (const c of stage.cases ?? []) {
        it(`${stage.id}: ${c.tab}`, () => {
          const { p, start } = startOf(course.id, c);
          const frame = frameOf(course.id, c);
          const focus = stage.focus ?? (() => true);
          const moved = (s: State) => p.pieces.flatMap((q, i) => (focus(q) && q.kind !== 'centro' && s[i] !== frame ? [i] : []));
          if (stage.id !== 'pontas-e-centros') expect(moved(start).length, 'o caso começa resolvido').toBeGreaterThan(0);
          else expect(p.pieces.some((q, i) => focus(q) && start[i] !== frame)).toBe(true);
          if (stage.ready) {
            p.pieces.forEach((q, i) => {
              if (!stage.ready!(q)) return;
              const now = qRotate(p.quat(start[i]), q.center);
              const want = qRotate(p.quat(frame), q.center);
              expect(len(sub(now, want)), `${stage.id} começa com uma peça anterior fora do lugar`).toBeLessThan(1e-3);
              if (q.kind !== 'centro') expect(start[i]).toBe(frame);
            });
          }
          // Em qualquer etapa, o fim do caso é o cubo resolvido (ou a margarida pronta).
          const end = p.applyAll(start, p.parse(c.alg.join(' ')));
          if (c.base) {
            const petals = p.pieces.filter((q, i) => q.kind === 'meio' && q.stickers.some((s) => s.face === FACE.D && p.facing(s.face, end[i]) === FACE.U));
            expect(petals).toHaveLength(4);
          } else expect(p.isSolved(end)).toBe(true);
        });
      }
    }
  });
}

describe('os textos descrevem o que aparece no cubo', () => {
  const p = getPuzzle('3x3');
  const course = COURSES.find((c) => c.id === '3x3')!;
  const load = (stage: string, id: string) => {
    const c = course.stages.find((s) => s.id === stage)!.cases!.find((k) => k.id === id)!;
    return { start: startOf('3x3', c).start, frame: frameOf('3x3', c) };
  };
  const place = (i: number, g: number) => qRotate(p.quat(g), p.pieces[i].center).map((v) => Math.round(v * 1.5));
  const top = p.pieces.flatMap((q, i) => (q.kind === 'meio' && q.stickers.some((s) => s.face === FACE.U) ? [i] : []));
  const up = (start: State) => top.filter((i) => p.facing(FACE.U, start[i]) === FACE.U).map((i) => place(i, start[i]).join()).sort();
  const right = (start: State, frame: number, kind = 'meio') =>
    p.pieces.flatMap((q, i) => (q.kind === kind && q.stickers.some((s) => s.face === FACE.U) && place(i, start[i]).join() === place(i, frame).join() ? [place(i, start[i]).join()] : [])).sort();

  it('quinas brancas: direita, cima e frente', () => {
    const corner = p.pieces.findIndex((q) => q.kind === 'quina' && q.center[0] > 0 && q.center[1] < 0 && q.center[2] > 0);
    const facing = (id: string) => p.facing(FACE.D, load('quinas-brancas', id).start[corner]);
    expect([facing('direita'), facing('cima'), facing('frente')]).toEqual([FACE.R, FACE.U, FACE.F]);
  });
  it('cruz amarela: linha deitada, L para trás e esquerda, ponto', () => {
    expect(up(load('cruz-amarela', 'linha').start)).toEqual(['-1,1,0', '1,1,0'].sort());
    expect(up(load('cruz-amarela', 'l').start)).toEqual(['-1,1,0', '0,1,-1'].sort());
    expect(up(load('cruz-amarela', 'ponto').start)).toEqual([]);
  });
  it('alinhar: vizinhos atrás e à direita, opostos à esquerda e à direita', () => {
    const a = load('alinhar-cruz', 'vizinhos');
    expect(right(a.start, a.frame)).toEqual(['0,1,-1', '1,1,0'].sort());
    const b = load('alinhar-cruz', 'opostos');
    expect(right(b.start, b.frame)).toEqual(['-1,1,0', '1,1,0'].sort());
  });
  it('posicionar: uma certa na frente à direita, ou nenhuma', () => {
    const a = load('posicionar-quinas', 'uma-certa');
    expect(right(a.start, a.frame, 'quina')).toEqual(['1,1,1']);
    const b = load('posicionar-quinas', 'nenhuma');
    expect(right(b.start, b.frame, 'quina')).toEqual([]);
  });
});
