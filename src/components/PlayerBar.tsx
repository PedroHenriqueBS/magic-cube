import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import type { ReactNode } from 'react';
import { describe } from '../engine/describe';
import type { Puzzle } from '../engine/puzzle';
import { Menu, SoundOption, SpeedOption } from './Menu';
import type { Player } from './usePlayer';

/** A sequência, com o próximo giro em rosa, e uma ação principal: assistir. */
export function PlayerBar({ puzzle, player, groups, options }: { puzzle: Puzzle; player: Player; groups: string[][]; options?: ReactNode }) {
  const { index, playing, expected, error, go, toggle, done } = player;
  let at = 0;
  const total = groups.reduce((n, g) => n + g.length, 0);
  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Sequência de giros">
        {groups.map((group, g) => (
          <div key={g} className="flex flex-wrap gap-1.5">
            {group.map((name) => {
              const i = at++;
              const state = i < index ? 'done' : i === index ? 'next' : 'todo';
              return <button key={i} type="button" className="chip" data-state={state} onClick={() => go(i + 1)} aria-label={`Ir para depois de ${name}`} aria-current={state === 'next' ? 'step' : undefined}>{name}</button>;
            })}
          </div>
        ))}
      </div>
      <p key={error?.at ?? 'ok'} aria-live="polite" className={`mt-3 min-h-6 ${error ? 'wiggle text-warn' : 'text-soft'}`}>
        {error?.text ?? (done ? 'Sequência completa.' : expected ? describe(puzzle, expected).replace(/^./, (c) => c.toUpperCase()) : '')}
      </p>
      <div className="mt-4 flex items-center gap-1">
        <button type="button" className={`btn mr-2 min-w-34 ${done ? 'btn-quiet' : ''}`} onClick={toggle}>
          {playing ? <Pause size={17} fill="currentColor" /> : done ? <RotateCcw size={17} /> : <Play size={17} fill="currentColor" />}
          {playing ? 'Pausar' : done ? 'Rever' : 'Assistir'}
        </button>
        <button type="button" className="icon-btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Voltar um giro" title="Voltar um giro (←)"><SkipBack size={19} /></button>
        <button type="button" className="icon-btn" onClick={() => go(index + 1)} disabled={done} aria-label="Avançar um giro" title="Avançar um giro (→)"><SkipForward size={19} /></button>
        <span className="ml-auto text-sm text-soft tabular-nums">{Math.min(index, total)} de {total}</span>
        <Menu>
          <SpeedOption />
          {options}
          <SoundOption />
        </Menu>
      </div>
    </div>
  );
}
