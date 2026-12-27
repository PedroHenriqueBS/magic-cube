import { expect, it } from 'vitest';
import { averageOf, best, clock, mean } from './times';
import type { Solve } from './times';

const s = (sec: number, penalty?: Solve['penalty']): Solve => ({ ms: sec * 1000, at: 0, scramble: '', penalty });

it('média de 5 tira o melhor e o pior', () => {
  expect(averageOf([s(10), s(20), s(30), s(40), s(90)], 5)).toBe(30000);
  expect(averageOf([s(1), s(10), s(20), s(30), s(40), s(90)], 5)).toBe(30000);
  expect(averageOf([s(10)], 5)).toBeNull();
});
it('um DNF conta como o pior, dois anulam', () => {
  expect(averageOf([s(10), s(20), s(30), s(40), s(5, 'dnf')], 5)).toBe(30000);
  expect(averageOf([s(10), s(20), s(30), s(40, 'dnf'), s(5, 'dnf')], 5)).toBe(Infinity);
});
it('+2 soma dois segundos', () => {
  expect(best([s(10, '+2'), s(11)])).toBe(11000);
  expect(mean([s(10, '+2'), s(20), s(5, 'dnf')])).toBe(16000);
});
it('formata o tempo', () => {
  expect([clock(9876), clock(83456), clock(60000), clock(Infinity), clock(null), clock(0)]).toEqual(['9,87', '1:23,45', '1:00,00', 'DNF', '-', '0,00']);
});
