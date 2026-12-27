import { describe, expect, it } from 'vitest';
import { FACE, getPuzzle } from '../engine/puzzles';
import type { Move, Piece, State } from '../engine/puzzle';
import { qRotate } from '../engine/rotation';
import { COURSES } from './lessons';
import type { Case } from './lessons';

/** Estado inicial de um caso: o final, com o algoritmo desfeito. */
const startOf = (id: string, c: Case) => {
  const p = getPuzzle(id as never);
  const end = p.applyAll(p.solved(), p.parse(c.base ?? ''));
  return { p, end, start: p.applyAll(end, p.inverse(p.parse(c.alg.join(' ')))) };
};

const whole = (list: Move[]) => list.filter((m) => /^[xyz]/.test(m.name));

/** Orientação do cubo inteiro, que muda com x, y e z. */
const frameOf = (id: string, c: Case) => {
  const p = getPuzzle(id as never);
  return p.applyAll(p.solved(), [...whole(p.parse(c.base ?? '')), ...whole(p.inverse(p.parse(c.alg.join(' '))))])[0];
};

for (const course of COURSES) {
  describe(course.id, () => {
    it('tem etapas com nomes únicos e termina com o cubo inteiro', () => {
      expect(new Set(course.stages.map((s) => s.id)).size).toBe(course.stages.length);
      expect(course.stages.at(-1)!.kind).toBe('final');
      for (const s of course.stages) expect(new Set(s.cases?.map((c) => c.id)).size).toBe(s.cases?.length ?? 0);
    });
    for (const stage of course.stages) {
      for (const c of stage.cases ?? []) {
        it(`${stage.id}: ${c.tab}`, () => {
          const { p, start } = startOf(course.id, c);
          const frame = frameOf(course.id, c);
          const focus = c.focus ?? stage.focus ?? (() => true);
          /** Peças de centro da mesma cor são iguais: só importa o lado em que estão. */
          const home = (q: Piece, i: number) => (q.kind === 'centro' ? p.facing(q.stickers[0].face, start[i]) === p.facing(q.stickers[0].face, frame) : start[i] === frame);
          expect(p.isSolved(start), 'o caso começa resolvido').toBe(false);
          expect(p.pieces.some((q, i) => focus(q) && !home(q, i)), 'nenhuma peça colorida está fora do lugar').toBe(true);
          if (stage.ready) expect(p.pieces.flatMap((q, i) => (stage.ready!(q) && !home(q, i) ? [i] : [])), 'peça de uma etapa anterior fora do lugar').toEqual([]);
          // Em qualquer etapa, o fim do caso é o cubo resolvido (ou a margarida pronta).
          const end = p.applyAll(start, p.parse(c.alg.join(' ')));
          if (c.base && !/^[xyz]2?'?$/.test(c.base)) {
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
