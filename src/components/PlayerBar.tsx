import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { describe } from '../engine/describe';
import type { Puzzle } from '../engine/puzzle';
import type { Player } from './usePlayer';

const SPEEDS = [0.5, 1, 2];

/** Giros da sequência em blocos, com o próximo em destaque, e os controles de reprodução. */
export function PlayerBar({ puzzle, player, groups, compact }: { puzzle: Puzzle; player: Player; groups: string[][]; compact?: boolean }) {
  const { index, playing, expected, error, go, toggle, speed, setSpeed, done } = player;
  let at = 0;
  const total = groups.reduce((n, g) => n + g.length, 0);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-x-3 gap-y-2" aria-label="Sequência de giros">
        {groups.map((group, g) => (
          <div key={g} className="flex flex-wrap gap-1.5 rounded-2xl">
            {group.map((name) => {
              const i = at++;
              const state = i < index ? 'done' : i === index ? 'next' : 'todo';
              return (
                <button key={i} type="button" className="chip" data-state={state} onClick={() => go(i + 1)} aria-label={`Ir para depois de ${name}`} aria-current={state === 'next' ? 'step' : undefined}>
                  {name}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p key={error?.at ?? 'ok'} aria-live="polite" className={`min-h-6 font-medium ${error ? 'wiggle text-[#b8005c]' : 'text-soft'}`}>
        {error?.text ?? (done ? 'Sequência completa.' : expected ? <><b className="text-ink">{expected.name}</b>: {describe(puzzle, expected)}</> : '')}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn min-w-36" onClick={toggle}>
          {playing ? <Pause size={20} fill="currentColor" /> : done ? <RotateCcw size={20} /> : <Play size={20} fill="currentColor" />}
          {playing ? 'Pausar' : done ? 'Rever' : 'Assistir'}
        </button>
        <button type="button" className="icon-btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Voltar um giro" title="Voltar um giro (←)">
          <SkipBack size={22} />
        </button>
        <button type="button" className="icon-btn" onClick={() => go(index + 1)} disabled={done} aria-label="Avançar um giro" title="Avançar um giro (→)">
          <SkipForward size={22} />
        </button>
        {!compact && (
          <button type="button" className="icon-btn" onClick={() => { player.setPlaying(false); go(0); }} disabled={index === 0} aria-label="Recomeçar" title="Recomeçar">
            <RotateCcw size={20} />
          </button>
        )}
        <span className="ml-auto text-sm text-soft tabular-nums">{Math.min(index, total)} de {total}</span>
        <button type="button" className="icon-btn w-13 text-sm font-semibold" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={`Velocidade ${speed}. Trocar.`} title="Velocidade">
          {String(speed).replace('.', ',')}×
        </button>
      </div>
    </div>
  );
}
