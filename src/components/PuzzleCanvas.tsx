import { useEffect, useRef, useState } from 'react';
import { getPuzzle } from '../engine/puzzles';
import type { PuzzleId } from '../engine/puzzle';
import { PuzzleView } from '../three/PuzzleView';
import { PuzzleIcon } from './PuzzleIcon';
import { click } from './store';

interface Props {
  id: PuzzleId;
  onReady: (view: PuzzleView) => void;
  label: string;
  className?: string;
}

/** Tela 3D. A cena é criada uma vez e troca de quebra-cabeça quando `id` muda. */
export function PuzzleCanvas({ id, onReady, label, className = '' }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<PuzzleView | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let v: PuzzleView;
    try {
      v = new PuzzleView(canvas.current!);
    } catch {
      setFailed(true);
      return;
    }
    v.onTurn = click;
    setView(v);
    return () => {
      v.dispose();
      setView(null);
    };
  }, []);

  useEffect(() => {
    if (!view) return;
    view.load(getPuzzle(id));
    onReady(view);
  }, [view, id, onReady]);

  if (failed) {
    return (
      <div className={`grid place-items-center gap-4 p-8 text-center ${className}`}>
        <PuzzleIcon id={id} className="w-1/2 max-w-64" />
        <p>Este navegador não conseguiu abrir o 3D. Ative a aceleração de hardware ou tente outro navegador.</p>
      </div>
    );
  }
  return (
    <div className={className}>
      <canvas ref={canvas} role="img" aria-label={label} className="block size-full touch-none" />
    </div>
  );
}
