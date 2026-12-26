import type { PuzzleId } from '../engine/puzzle';

const fact = (n: number): bigint => (n < 2 ? 1n : BigInt(n) * fact(n - 1));

/** Posições de um cubo NxN: quinas, meios e centros, descontando peças iguais. */
function cube(n: number): bigint {
  const odd = n % 2 === 1;
  const wings = Math.floor((n - 2) / 2);
  const groups = Math.floor((n - 2) ** 2 / 4);
  let total = fact(8) * 3n ** 7n;
  if (odd) total *= (fact(12) / 2n) * 2n ** 11n;
  else total /= 24n;
  total *= fact(24) ** BigInt(wings);
  total *= fact(24) ** BigInt(groups);
  return total / fact(4) ** BigInt(6 * groups);
}

export const COMBOS: Record<PuzzleId, bigint> = {
  '2x2': cube(2),
  '3x3': cube(3),
  '4x4': cube(4),
  '5x5': cube(5),
  '6x6': cube(6),
  '7x7': cube(7),
  pyraminx: (fact(6) / 2n) * 2n ** 5n * 3n ** 4n * 3n ** 4n,
  skewb: 360n * 12n * 3n ** 6n,
  megaminx: (fact(20) / 2n) * 3n ** 19n * (fact(30) / 2n) * 2n ** 29n,
  'square-1': 170n * 2n * fact(8) * fact(8),
  mirror: cube(3),
};

const br = new Intl.NumberFormat('pt-BR');
const NAMES = ['', 'mil', 'milhões', 'bilhões', 'trilhões', 'quatrilhões', 'quintilhões'];

export const exact = (n: bigint) => br.format(n);
export const digits = (n: bigint) => n.toString().length;
export const log10 = (n: bigint) => {
  const s = n.toString();
  return s.length - 1 + Math.log10(Number(s.slice(0, 15)) / 10 ** (Math.min(15, s.length) - 1));
};

/** Mantissa e expoente, para números grandes demais para ler. */
export function power(n: bigint) {
  const e = Math.floor(log10(n));
  return { base: (10 ** (log10(n) - e)).toFixed(1).replace('.', ','), exp: e };
}

/** "43 quintilhões", ou null quando não há nome útil. */
export function spoken(n: bigint): string | null {
  const group = Math.floor((digits(n) - 1) / 3);
  if (!NAMES[group]) return null;
  const head = Number(n / 10n ** BigInt(group * 3 - 2)) / 100;
  return `${br.format(head >= 10 ? Math.floor(head) : Math.floor(head * 10) / 10)} ${NAMES[group]}`;
}

/** Tempo para testar todas as posições, uma por segundo. */
export function timeToTry(n: bigint): string {
  const days = n / 86400n;
  if (days < 730n) return `${exact(days)} dias`;
  const years = n / 31557600n;
  const name = spoken(years);
  if (name) return `${name}${/ilhões$/.test(name) ? ' de' : ''} anos`;
  const { base, exp } = power(years);
  return `${base} × 10^${exp} anos`;
}
