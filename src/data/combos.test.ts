import { expect, it } from 'vitest';
import { COMBOS, digits, power, spoken, timeToTry } from './combos';

it('bate com os valores conhecidos', () => {
  expect(COMBOS['2x2']).toBe(3674160n);
  expect(COMBOS['3x3']).toBe(43252003274489856000n);
  expect(COMBOS['4x4']).toBe(7401196841564901869874093974498574336000000000n);
  expect(COMBOS.pyraminx).toBe(75582720n);
  expect(COMBOS.skewb).toBe(3149280n);
  expect(COMBOS['square-1']).toBe(552738816000n);
  expect([power(COMBOS['5x5']), power(COMBOS['6x6']), power(COMBOS['7x7']), power(COMBOS.megaminx)].map((p) => p.exp)).toEqual([74, 116, 160, 68]);
  expect(digits(COMBOS['3x3'])).toBe(20);
});

it('fala os números em português', () => {
  expect(spoken(COMBOS['3x3'])).toBe('43 quintilhões');
  expect(spoken(COMBOS['2x2'])).toBe('3,6 milhões');
  expect(spoken(COMBOS['4x4'])).toBeNull();
  expect(timeToTry(COMBOS['2x2'])).toBe('42 dias');
  expect(timeToTry(COMBOS['3x3'])).toBe('1,3 trilhões de anos');
});
