import { useEffect } from 'react';
import type { Puzzle } from '../engine/puzzle';
import { getPuzzle } from '../engine/puzzles';
import type { PuzzleView } from '../three/PuzzleView';
import { Toggle } from './Menu';
import { painted } from './store';

/** No Mirror, mostra as cores do 3x3 equivalente para quem ainda não lê os tamanhos. */
export function PaintOption({ view, puzzle }: { view: PuzzleView; puzzle: Puzzle }) {
  const on = painted.use();
  useEffect(() => {
    const colors = on ? getPuzzle('3x3').spec.colors : puzzle.spec.colors;
    view.flush();
    view.recolor((piece, sticker) => colors[puzzle.pieces[piece].stickers[sticker].face]);
  }, [view, puzzle, on]);
  return <div className="-mx-3 mb-4"><Toggle on={on} set={painted.set}>Pintar com as cores do 3x3</Toggle></div>;
}
