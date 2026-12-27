import { useEffect, useRef } from 'react';
import { getInfo } from '../data/puzzles';
import type { PuzzleId } from '../engine/puzzle';

/** Nomes dos cubos em uma linha só. */
export function PuzzleTabs({ ids, value, onPick, className = '' }: { ids: PuzzleId[]; value: PuzzleId; onPick: (id: PuzzleId) => void; className?: string }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row.current && el) row.current.scrollTo({ left: el.offsetLeft - (row.current.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
  }, [value]);
  return (
    <div ref={row} role="group" aria-label="Escolha um cubo" className={`no-bar relative flex overflow-x-auto ${className}`}>
      {ids.map((id) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)}
          className={`relative min-h-12 shrink-0 cursor-pointer px-3 transition-colors after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-ink after:transition-transform after:duration-300 ${id === value ? 'font-medium text-ink' : 'text-soft after:scale-x-0 hover:text-ink'}`}>
          {getInfo(id).name}
        </button>
      ))}
    </div>
  );
}

/** A cor do cubo, como detalhe ao lado do nome. */
export function Dot({ id, className = 'size-3' }: { id: PuzzleId; className?: string }) {
  const info = getInfo(id);
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-[3px] ${className}`} style={{ background: info.dark ? '#f0b429' : info.field }} />;
}
