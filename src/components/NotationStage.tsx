import { useCallback, useEffect, useRef, useState } from 'react';
import { describe } from '../engine/describe';
import type { Move, Puzzle } from '../engine/puzzle';
import type { PuzzleView } from '../three/PuzzleView';

const GOAL = 5;

/** Teclado de giros para experimentar, e um treino em que a pessoa faz o giro pedido. */
export function NotationStage({ view, puzzle, onDone }: { view: PuzzleView; puzzle: Puzzle; onDone: () => void }) {
  const pyra = puzzle.id === 'pyraminx';
  const letters = pyra ? ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'] : ['R', 'L', 'U', 'D', 'F', 'B'];
  const [last, setLast] = useState<Move | null>(null);
  const [quiz, setQuiz] = useState<{ ask: Move; left: Move; hits: number; misses: number; wrong: string | null } | null>(null);
  const [won, setWon] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  const pick = useCallback(
    (avoid?: string) => {
      const pool = letters.flatMap((l) => (pyra ? [l, `${l}'`] : [l, `${l}'`, `${l}2`])).filter((m) => m !== avoid);
      return puzzle.parse(pool[Math.floor(Math.random() * pool.length)])[0];
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [puzzle],
  );

  const question = useCallback((hits: number, avoid?: string) => {
    const ask = pick(avoid);
    return { ask, left: ask, hits, misses: 0, wrong: null };
  }, [pick]);

  useEffect(() => {
    view.jump(puzzle.solved());
  }, [view, puzzle]);

  useEffect(() => {
    view.hint(quiz && quiz.misses > 1 ? quiz.left : null);
    view.events = quiz
      ? {
          allow: (m) => puzzle.remaining(quiz.left, m) !== undefined,
          onMove: (m) => {
            const left = puzzle.remaining(quiz.left, m);
            if (left) {
              setQuiz({ ...quiz, left, wrong: null });
              return;
            }
            const hits = quiz.hits + 1;
            if (hits >= GOAL) {
              setQuiz(null);
              setWon(true);
              view.celebrate();
              done.current();
            } else setQuiz(question(hits, quiz.ask.name));
          },
          onReject: (m) => {
            view.nudge();
            if (m) setQuiz({ ...quiz, misses: quiz.misses + 1, wrong: m.name });
          },
        }
      : { onMove: setLast };
    return () => {
      view.events = {};
      view.hint(null);
    };
  }, [view, puzzle, quiz, question]);

  const press = (name: string) => {
    const [m] = puzzle.parse(name);
    void view.turn(m, 480);
    setLast(m);
  };

  if (quiz) {
    return (
      <div className="rounded-3xl bg-[#f0eff4] p-5">
        <div className="flex items-center justify-between">
          <p className="font-semibold">Faça este giro no cubo</p>
          <div className="flex gap-1.5" aria-label={`${quiz.hits} de ${GOAL} acertos`}>
            {Array.from({ length: GOAL }, (_, i) => <span key={i} className={`size-5 rounded-md transition-colors ${i < quiz.hits ? 'bg-ink' : 'bg-white'}`} />)}
          </div>
        </div>
        <p key={quiz.hits} className="pop my-5 text-center text-8xl font-extrabold tracking-tight">{quiz.ask.name}</p>
        <p key={`${quiz.hits}-${quiz.misses}`} aria-live="polite" className={`min-h-12 text-center font-medium ${quiz.wrong ? 'wiggle text-[#b8005c]' : 'text-soft'}`}>
          {quiz.wrong ? `Esse foi ${quiz.wrong}. ${quiz.misses > 1 ? `Siga a seta: ${describe(puzzle, quiz.ask)}.` : 'Tente de novo.'}` : quiz.left !== quiz.ask ? 'Metade feita. Gire mais uma vez.' : 'Arraste a camada certa, para o lado certo.'}
        </p>
        <button type="button" className="btn btn-light mt-2 w-full" onClick={() => setQuiz(null)}>Parar o treino</button>
      </div>
    );
  }

  const rows = pyra ? [letters.slice(0, 4), letters.slice(4)] : [letters];
  return (
    <div>
      <div className="grid gap-4">
        {rows.map((row) => (
          <div key={row[0]} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
            {(pyra ? ['', "'"] : ['', "'", '2']).flatMap((suffix) => row.map((l) => (
              <button key={l + suffix} type="button" className={`btn px-0 text-lg ${last?.name === l + suffix ? 'btn-hint' : 'btn-light [--btn:#f0eff4]'}`} onClick={() => press(l + suffix)}>{l + suffix}</button>
            )))}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="mt-5 min-h-14 text-lg">
        {last ? <><b>{last.name || 'Fatia'}</b> {describe(puzzle, last) && `é ${describe(puzzle, last)}.`}</> : 'Aperte uma tecla ou arraste uma camada para ver o nome do giro.'}
      </p>
      <p className="text-soft">O apóstrofo inverte o sentido. {pyra ? 'Aqui não existe giro duplo: dois giros para um lado são um para o outro.' : 'O 2 é meia-volta, e aí tanto faz o lado.'}</p>
      <button type="button" className="btn mt-5 w-full" onClick={() => { view.jump(puzzle.solved()); setWon(false); setLast(null); setQuiz(question(0)); }}>
        {won ? 'Treinar de novo' : 'Treinar: acerte 5 giros'}
      </button>
      {won && <p className="pop mt-3 text-center font-semibold text-ok">Cinco acertos. Você já lê a notação.</p>}
    </div>
  );
}
