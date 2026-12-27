import type { Puzzle, PuzzleId, State } from '../puzzle';
import { solveBig } from './big';
import { solve2x2, solve3x3 } from './cube';
import { solveMegaminx } from './megaminx';
import { solveMirror } from './mirror';
import { solvePyraminx } from './pyraminx';
import { solveSkewb } from './skewb';
import { solveSquare1 } from './square1';
import type { SolveStep } from './tracker';

export { ALG } from './algs';
export type { SolveStep };

const SOLVERS: Record<PuzzleId, (p: Puzzle, state: State) => SolveStep[]> = {
  '2x2': solve2x2,
  '3x3': solve3x3,
  '4x4': solveBig,
  '5x5': solveBig,
  '6x6': solveBig,
  '7x7': solveBig,
  pyraminx: solvePyraminx,
  skewb: solveSkewb,
  megaminx: solveMegaminx,
  'square-1': solveSquare1,
  mirror: solveMirror,
};

export const solve = (p: Puzzle, state: State): SolveStep[] => (p.isSolved(state) ? [] : SOLVERS[p.id](p, state));
