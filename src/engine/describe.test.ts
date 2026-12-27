import { describe as group, expect, it } from 'vitest';
import { COURSES } from '../lessons/lessons';
import { describe } from './describe';
import { getPuzzle } from './puzzles';
import type { PuzzleId } from './puzzle';

const say = (id: PuzzleId, name: string) => describe(getPuzzle(id), getPuzzle(id).parse(name)[0]);

group('descrição dos giros', () => {
  it('explica a notação de cada cubo', () => {
    expect(say('3x3', "R'")).toBe('lado direito, para baixo');
    expect(say('4x4', 'Rw2')).toBe('duas camadas da direita, meia-volta');
    expect(say('6x6', "3U'")).toBe('terceira camada de cima, para a direita');
    expect(say('6x6', '3Rw')).toBe('três camadas da direita, para cima');
    expect(say('6x6', '2-3R')).toBe('segunda e terceira camadas da direita, para cima');
    expect(say('megaminx', "DR2'")).toBe('lado de baixo, à direita, duas vezes no sentido anti-horário');
    expect(say('skewb', 'DBL')).toBe('canto de baixo, atrás à esquerda, no sentido horário');
    expect(say('square-1', '(3,0)')).toBe('topo, 90 graus para a esquerda');
    expect(say('square-1', '(0,1)')).toBe('base, 30 graus para a direita');
    expect(say('square-1', '/')).toBe('metade da direita, meia-volta');
  });

  it('sabe explicar todos os giros usados nas aulas', () => {
    for (const course of COURSES) {
      const p = getPuzzle(course.id);
      for (const stage of course.stages) for (const c of stage.cases ?? []) for (const m of p.parse(c.alg.join(' '))) expect(describe(p, m), `${course.id}: ${m.name}`).not.toBe('');
    }
  });
});
