import type { Move, Puzzle } from './puzzle';

/** [lugar, giro horário, giro anti-horário] */
type Words = [place: string, clockwise: string, counter: string];

const CLOCK = 'no sentido horário';
const COUNTER = 'no sentido anti-horário';

const CUBE: Record<string, Words> = {
  R: ['lado direito', 'para cima', 'para baixo'],
  L: ['lado esquerdo', 'para baixo', 'para cima'],
  U: ['topo', 'para a esquerda', 'para a direita'],
  D: ['base', 'para a direita', 'para a esquerda'],
  F: ['frente', CLOCK, COUNTER],
  B: ['face de trás', 'para a esquerda, vista de cima', 'para a direita, vista de cima'],
  M: ['fatia do meio, em pé', 'para baixo', 'para cima'],
  E: ['fatia do meio, deitada', 'para a direita', 'para a esquerda'],
  S: ['fatia entre frente e trás', CLOCK, COUNTER],
  x: ['cubo inteiro', 'para trás', 'para a frente'],
  y: ['cubo inteiro', 'para a esquerda', 'para a direita'],
  z: ['cubo inteiro', 'tombando para a direita', 'tombando para a esquerda'],
};

/** De que lado se contam as camadas nos cubos grandes. */
const SIDE: Record<string, string> = { R: 'da direita', L: 'da esquerda', U: 'de cima', D: 'de baixo', F: 'da frente', B: 'de trás' };
const DEPTH: Record<string, string> = { w: 'duas camadas', '3w': 'três camadas', '2': 'segunda camada', '3': 'terceira camada', '2-3': 'segunda e terceira camadas' };

const PYRA: Record<string, Words> = {
  U: ['topo', 'para a esquerda', 'para a direita'],
  L: ['vértice esquerdo', CLOCK, COUNTER],
  R: ['vértice direito', CLOCK, COUNTER],
  B: ['vértice de trás', CLOCK, COUNTER],
  u: ['só a ponta de cima', 'para a esquerda', 'para a direita'],
  l: ['só a ponta esquerda', CLOCK, COUNTER],
  r: ['só a ponta direita', CLOCK, COUNTER],
  b: ['só a ponta de trás', CLOCK, COUNTER],
  y: ['pirâmide inteira', 'para a esquerda', 'para a direita'],
};

const MEGA: Record<string, Words> = {
  U: ['topo', 'para a esquerda', 'para a direita'],
  D: ['base', 'para a direita', 'para a esquerda'],
  y: ['Megaminx inteiro', 'para a esquerda', 'para a direita'],
  ...Object.fromEntries(
    Object.entries({
      F: 'frente', R: 'lado direito', L: 'lado esquerdo', BR: 'lado de trás, à direita', BL: 'lado de trás, à esquerda', DR: 'lado de baixo, à direita', DL: 'lado de baixo, à esquerda',
      DBR: 'lado de baixo, atrás à direita', DBL: 'lado de baixo, atrás à esquerda', B: 'lado de baixo, bem atrás',
    }).map(([k, place]) => [k, [place, CLOCK, COUNTER]]),
  ),
};

const SKEWB: Record<string, Words> = {
  ...Object.fromEntries(
    ['', 'D'].flatMap((h) =>
      Object.entries({ FR: 'na frente à direita', FL: 'na frente à esquerda', BR: 'atrás à direita', BL: 'atrás à esquerda' }).map(([k, where]) => [h + k, [`canto de ${h ? 'baixo' : 'cima'}, ${where}`, CLOCK, COUNTER]]),
    ),
  ),
  x: CUBE.x,
  y: CUBE.y,
  z: CUBE.z,
};

function describeSquare1(move: Move): string {
  if (move.axis === 1) return move.name === '/' ? 'metade da direita, meia-volta' : 'cubo inteiro, de cabeça para baixo';
  const top = move.mask === 1;
  const amount = Math.abs(move.turns);
  // Visto de frente, o topo e a base andam para o mesmo lado quando `turns` tem o mesmo sinal.
  const way = amount === 6 ? 'meia-volta' : `${amount * 30} graus para a ${move.turns < 0 ? 'esquerda' : 'direita'}`;
  return `${top ? 'topo' : 'base'}, ${way}`;
}

/** "lado direito, para cima", para quem ainda não decorou a notação. */
export function describe(puzzle: Puzzle, move: Move): string {
  if (puzzle.id === 'square-1') return describeSquare1(move);
  const m = /^(\d-\d|\d)?([A-Za-z]+?)(w?)(2?)('?)$/.exec(move.name);
  if (!m) return '';
  const [, depth = '', letter, wide, twice, back] = m;
  const table = { pyraminx: PYRA, megaminx: MEGA, skewb: SKEWB }[puzzle.id as string] ?? CUBE;
  const entry = table[letter];
  if (!entry) return '';
  const place = depth || wide ? `${DEPTH[depth + wide]} ${SIDE[letter]}` : entry[0];
  const way = back ? entry[2] : entry[1];
  if (!twice) return `${place}, ${way}`;
  return `${place}, ${puzzle.id === 'megaminx' ? `duas vezes ${way}` : 'meia-volta'}`;
}

export const isWhole = (move: Move) => /^[xyz]/.test(move.name);
