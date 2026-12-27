import type { Piece, PuzzleId } from '../engine/puzzle';

export interface Case {
  id: string;
  tab: string;
  /** Como reconhecer o caso no cubo. */
  look: string;
  /** Algoritmo, dividido nos blocos que a pessoa repete. */
  alg: string[];
  /** Giros aplicados ao cubo resolvido para chegar ao fim do caso. */
  base?: string;
  text: string;
  /** Peças coloridas neste caso, quando não são as da etapa toda. */
  focus?: (p: Piece) => boolean;
}

export interface Stage {
  id: string;
  title: string;
  goal: string;
  kind: 'pieces' | 'notation' | 'cases' | 'final';
  tip?: string;
  /** Peças que ficam coloridas; o resto fica cinza. */
  focus?: (p: Piece) => boolean;
  /** Peças que já estão prontas quando a etapa começa. */
  ready?: (p: Piece) => boolean;
  cases?: Case[];
  /** Aula que ajuda nesta etapa. */
  link?: { to: string; label: string };
}

export interface Course {
  id: PuzzleId;
  summary: string;
  hold: string;
  stages: Stage[];
}

export const has = (p: Piece, face: number) => p.stickers.some((s) => s.face === face);
export const repeat = (alg: string, n: number) => Array<string>(n).fill(alg);
