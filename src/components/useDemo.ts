import { useEffect } from 'react';
import type { Move } from '../engine/puzzle';
import type { PuzzleView } from '../three/PuzzleView';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Enquanto ninguém mexe, o cubo se embaralha e se resolve sozinho. */
export function useDemo(view: PuzzleView | null, id: string) {
  useEffect(() => {
    if (!view) return;
    const p = view.puzzle;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const history: Move[] = [];
    let alive = true;
    let quiet = performance.now() + 2200;
    const rest = (ms: number) => (quiet = performance.now() + ms);
    const ready = () => alive && performance.now() > quiet;
    view.autoSpin = !calm;
    view.events = {
      onGrab: () => {
        view.autoSpin = false;
        rest(6000);
      },
      onMove: (m) => {
        history.push(m);
        rest(6000);
        if (p.isSolved(view.state)) {
          history.length = 0;
          view.celebrate();
        }
      },
      onReject: () => rest(6000),
    };
    const run = async () => {
      while (alive) {
        await wait(250);
        if (calm || !ready() || view.busy) continue;
        view.autoSpin = true;
        if (!history.length) {
          for (const m of p.scramble(p.id === 'square-1' ? 9 : 7)) {
            if (!ready()) break;
            await view.turn(m, 460);
            if (alive) history.push(m);
          }
          if (ready()) rest(500);
        } else {
          while (history.length && ready()) {
            const m = history.pop()!;
            await view.turn(p.invert(m), 400);
          }
          if (!history.length) rest(2600);
        }
      }
    };
    void run();
    return () => {
      alive = false;
      view.autoSpin = false;
      view.events = {};
    };
  }, [view, id]);
}
