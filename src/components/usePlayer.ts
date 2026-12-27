import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isWhole } from '../engine/describe';
import type { Move, Puzzle, State } from '../engine/puzzle';
import type { PuzzleView } from '../three/PuzzleView';
import { speed as speedStore } from './store';

interface Options {
  view: PuzzleView;
  puzzle: Puzzle;
  start: State;
  moves: Move[];
  autoplay?: boolean;
  /** `byHand` é verdadeiro quando a pessoa fez todos os giros arrastando. */
  onFinish?: (byHand: boolean, playing: boolean) => void;
}

/**
 * Reproduz uma sequência de giros. A pessoa pode assistir, avançar passo a passo
 * ou girar o próprio cubo: só o próximo giro certo é aceito.
 * Quem usa deve trocar a `key` do componente quando a sequência mudar.
 */
export function usePlayer({ view, puzzle, start, moves, autoplay = false, onFinish }: Options) {
  const states = useMemo(() => {
    const out = [start];
    for (const m of moves) out.push(puzzle.apply(out[out.length - 1], m));
    return out;
  }, [puzzle, start, moves]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const speed = speedStore.use();
  /** O que falta de uma meia-volta feita em duas partes. */
  const [rest, setRest] = useState<Move | null>(null);
  const [error, setError] = useState<{ text: string; at: number } | null>(null);
  const by = useRef<'start' | 'hand' | 'step'>('start');
  const hands = useRef(true);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });

  const expected: Move | null = rest ?? moves[index] ?? null;

  useEffect(() => {
    view.jump(start);
  }, [view, start]);

  const go = useCallback(
    (to: number, how: 'hand' | 'step' = 'step') => {
      const next = Math.min(moves.length, Math.max(0, to));
      if (!rest && next === index + 1) void view.turn(moves[index], 430 / speed);
      else if (!rest && next === index - 1) void view.turn(puzzle.invert(moves[index - 1]), 300 / speed);
      else if (rest || next !== index) view.jump(states[next]);
      if (next === 0) hands.current = true;
      else if (how === 'step') hands.current = false;
      by.current = next === 0 && how === 'step' ? 'start' : how;
      setRest(null);
      setError(null);
      setIndex(next);
    },
    [index, moves, puzzle, rest, speed, states, view],
  );

  const toggle = useCallback(() => {
    if (!playing && index >= moves.length) go(0);
    setPlaying((p) => !p);
  }, [go, index, moves.length, playing]);

  // Reprodução automática.
  useEffect(() => {
    if (!playing || index >= moves.length) return;
    const t = setTimeout(() => go(index + 1), index === 0 ? 450 : 640 / speed);
    return () => clearTimeout(t);
  }, [playing, index, moves.length, go, speed]);

  // Virar o cubo inteiro não dá para fazer arrastando: o site faz pela pessoa.
  useEffect(() => {
    if (playing || by.current === 'step' || !expected || !isWhole(expected)) return;
    const t = setTimeout(() => go(index + 1, 'hand'), index === 0 ? 1100 : 380);
    return () => clearTimeout(t);
  }, [playing, expected, go, index]);

  useEffect(() => {
    if (!moves.length || index < moves.length) return;
    const t = setTimeout(() => {
      finish.current?.(hands.current, playing);
      setPlaying(false);
    }, 480 / speed);
    return () => clearTimeout(t);
    // `playing` e `speed` só importam no instante em que a sequência termina.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, moves.length]);

  useEffect(() => {
    view.hint(playing ? null : expected, states[index]);
    return () => view.hint(null);
  }, [view, expected, playing, states, index]);

  useEffect(() => {
    view.interactive = !playing;
    view.events = {
      want: expected,
      onGrab: () => setError(null),
      allow: (m) => !!expected && puzzle.remaining(expected, m) !== undefined,
      onMove: (m) => {
        if (!expected) return;
        by.current = 'hand';
        const left = puzzle.remaining(expected, m) ?? null;
        setRest(left);
        if (!left) setIndex((i) => i + 1);
      },
      onReject: (m) => {
        view.nudge();
        if (m && expected) setError({ text: `Esse foi ${m.name || 'outro giro'}. Agora é ${expected.name}.`, at: performance.now() });
        else if (!expected) setError({ text: 'Esta sequência já terminou. Recomece para girar de novo.', at: performance.now() });
      },
    };
    return () => {
      view.events = {};
      view.interactive = true;
    };
  }, [view, puzzle, expected, playing]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return;
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === ' ' && !/BUTTON|A/.test(el.tagName)) toggle();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, index, toggle]);

  return { index, playing, expected, error, go, toggle, setPlaying, done: index >= moves.length };
}

export type Player = ReturnType<typeof usePlayer>;
