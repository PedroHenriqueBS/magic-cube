import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { getInfo } from '../data/puzzles';
import type { Puzzle } from '../engine/puzzle';
import type { PuzzleView } from '../three/PuzzleView';

export const plural = (kind: string, n: number) => (n === 1 ? kind : `${kind}s`);

/** Abre o cubo e mostra cada tipo de peça. Tocar em uma peça também escolhe o tipo. */
export function PiecesStage({ view, puzzle, open = 0.45 }: { view: PuzzleView; puzzle: Puzzle; open?: number }) {
  const [amount, setAmount] = useState(open);
  const [kind, setKind] = useState<string | null>(null);
  const info = getInfo(puzzle.id);
  const kinds = Object.keys(info.kinds);
  const count = (k: string) => puzzle.pieces.filter((p) => p.kind === k).length;

  useEffect(() => {
    view.explode(amount);
  }, [view, amount]);

  useEffect(() => {
    const chosen = kind ? puzzle.pieces.flatMap((p, i) => (p.kind === kind ? [i] : [])) : null;
    view.focus(chosen);
    if (chosen) view.pulse(chosen);
  }, [view, puzzle, kind]);

  useEffect(() => {
    view.jump(puzzle.solved());
    view.interactive = false;
    view.events = { onTap: (i) => setKind((now) => (now === puzzle.pieces[i].kind ? null : puzzle.pieces[i].kind)) };
    return () => {
      view.interactive = true;
      view.events = {};
      view.explode(0);
      view.focus(null);
    };
  }, [view, puzzle]);

  return (
    <div>
      <label htmlFor="abrir" className="font-semibold">Abra o {puzzle.id === 'pyraminx' ? 'quebra-cabeça' : 'cubo'}</label>
      <input id="abrir" type="range" min={0} max={1} step={0.01} value={amount} className="slider" style={{ '--fill': `${amount * 100}%` } as CSSProperties} onChange={(e) => setAmount(Number(e.target.value))} />
      <div className="mt-3 grid gap-1.5" role="group" aria-label="Tipos de peça">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}
            className={`grid cursor-pointer grid-cols-[56px_minmax(0,1fr)] items-baseline gap-x-3 rounded-2xl px-4 py-3 text-left transition-colors ${kind === k ? 'bg-ink text-white' : 'bg-[#f0eff4] text-ink hover:bg-[#e2e0ea]'}`}>
            <span className="text-3xl leading-none font-extrabold tabular-nums">{count(k)}</span>
            <span>
              <span className="block text-lg font-semibold first-letter:uppercase">{plural(k, count(k))}</span>
              <span className={kind === k ? 'text-white/80' : 'text-soft'}>{info.kinds[k]}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
