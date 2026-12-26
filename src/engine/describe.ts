import type { Move, Puzzle } from './puzzle';

const CUBE: Record<string, [string, string, string]> = {
  // letra: [camada, giro horário, giro anti-horário]
  R: ['lado direito', 'para cima', 'para baixo'],
  L: ['lado esquerdo', 'para baixo', 'para cima'],
  U: ['topo', 'para a esquerda', 'para a direita'],
  D: ['base', 'para a direita', 'para a esquerda'],
  F: ['frente', 'no sentido horário', 'no sentido anti-horário'],
  B: ['face de trás', 'para a esquerda, vista de cima', 'para a direita, vista de cima'],
  M: ['fatia do meio, em pé', 'para baixo', 'para cima'],
  E: ['fatia do meio, deitada', 'para a direita', 'para a esquerda'],
  S: ['fatia entre frente e trás', 'no sentido horário', 'no sentido anti-horário'],
  x: ['cubo inteiro', 'para trás', 'para a frente'],
  y: ['cubo inteiro', 'para a esquerda', 'para a direita'],
  z: ['cubo inteiro', 'tombando para a direita', 'tombando para a esquerda'],
};

const PYRA: Record<string, [string, string, string]> = {
  U: ['topo', 'para a esquerda', 'para a direita'],
  L: ['vértice esquerdo', 'no sentido horário', 'no sentido anti-horário'],
  R: ['vértice direito', 'no sentido horário', 'no sentido anti-horário'],
  B: ['vértice de trás', 'no sentido horário', 'no sentido anti-horário'],
  u: ['só a ponta de cima', 'para a esquerda', 'para a direita'],
  l: ['só a ponta esquerda', 'no sentido horário', 'no sentido anti-horário'],
  r: ['só a ponta direita', 'no sentido horário', 'no sentido anti-horário'],
  b: ['só a ponta de trás', 'no sentido horário', 'no sentido anti-horário'],
  y: ['pirâmide inteira', 'para a esquerda', 'para a direita'],
};

/** "lado direito para cima", para quem ainda não decorou a notação. */
export function describe(puzzle: Puzzle, move: Move): string {
  const m = /^([A-Za-z])(2?)('?)$/.exec(move.name);
  const entry = m && (puzzle.id === 'pyraminx' ? PYRA : CUBE)[m[1]];
  if (!m || !entry) return '';
  return `${entry[0]}, ${m[2] ? 'meia-volta' : m[3] ? entry[2] : entry[1]}`;
}

export const isWhole = (move: Move) => /^[xyz]/.test(move.name);
