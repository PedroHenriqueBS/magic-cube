import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { describe } from '../engine/describe';
import type { Move, Puzzle, PuzzleId } from '../engine/puzzle';
import type { PuzzleView } from '../three/PuzzleView';

const GOAL = 5;
const FACES = ['R', 'L', 'U', 'D', 'F', 'B'];
const wide = (depth = '') => FACES.map((f) => `${depth}${f}w`);
const slice = (depth: number) => FACES.map((f) => `${depth}${f}`);
const HALF = 'O apóstrofo inverte o sentido. O 2 é meia-volta, e aí tanto faz o lado.';

interface Keys {
  rows: string[][];
  /** Terminações possíveis: sentido e quantidade. */
  ends: string[];
  help: string;
  /** Com muitas letras, a terminação é escolhida à parte. */
  split?: boolean;
}

const cube: Keys = { rows: [FACES], ends: ['', "'", '2'], help: HALF };
const KEYS: Record<PuzzleId, Keys> = {
  '2x2': cube,
  '3x3': cube,
  mirror: cube,
  '4x4': { ...cube, rows: [FACES, wide()], split: true },
  '5x5': { ...cube, rows: [FACES, wide(), ['M', 'E', 'S']], split: true },
  '6x6': { ...cube, rows: [FACES, wide(), slice(3), wide('3')], split: true },
  '7x7': { ...cube, rows: [FACES, wide(), slice(3), wide('3'), ['M', 'E', 'S']], split: true },
  pyraminx: { rows: [['U', 'L', 'R', 'B'], ['u', 'l', 'r', 'b']], ends: ['', "'"], help: 'O apóstrofo inverte o sentido. Aqui não existe giro duplo: dois giros para um lado são um para o outro.' },
  skewb: { rows: [['FR', 'FL', 'BR', 'BL'], ['DFR', 'DFL', 'DBR', 'DBL']], ends: ['', "'"], help: 'O apóstrofo inverte o sentido. Os nomes dizem o canto que gira. Nas competições a notação é outra, com menos cantos.' },
  megaminx: { rows: [['U', 'F', 'R', 'L', 'BR', 'BL'], ['D', 'DR', 'DL', 'DBR', 'DBL', 'B']], ends: ['', "'", '2', "2'"], help: "O apóstrofo inverte o sentido. O 2 repete o giro. Como a volta tem cinco partes, 2 e 2' param em lugares diferentes.", split: true },
  'square-1': { rows: [['(1,0)', '(-1,0)', '(3,0)', '(-3,0)'], ['(0,1)', '(0,-1)', '(0,3)', '(0,-3)'], ['/']], ends: [''], help: 'O primeiro número é o topo e o segundo é a base. Cada unidade vale 30 graus, no sentido horário de quem olha a camada de frente. A barra só vira quando nenhuma peça atravessa o corte.' },
};
const END_NAME: Record<string, string> = { '': 'Horário', "'": "Anti-horário '", '2': 'Duplo 2', "2'": "Duplo 2'" };

/** Teclado de giros para experimentar, e um treino em que a pessoa faz o giro pedido. */
export function NotationStage({ view, puzzle, onDone }: { view: PuzzleView; puzzle: Puzzle; onDone: () => void }) {
  const keys = KEYS[puzzle.id];
  const pool = useMemo(() => keys.rows.flat().flatMap((l) => keys.ends.map((e) => l + e)), [keys]);
  const [end, setEnd] = useState('');
  const [last, setLast] = useState<Move | null>(null);
  const [stuck, setStuck] = useState(0);
  const [quiz, setQuiz] = useState<{ ask: Move; left: Move; hits: number; misses: number; wrong: string | null } | null>(null);
  const [won, setWon] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  const question = useCallback((hits: number, avoid?: string) => {
    const fits = pool.map((n) => puzzle.parse(n)[0]).filter((m) => m.name !== avoid && !puzzle.blocked(view.state, m));
    const ask = fits[Math.floor(Math.random() * fits.length)];
    return { ask, left: ask, hits, misses: 0, wrong: null };
  }, [pool, puzzle, view]);

  useEffect(() => {
    view.jump(puzzle.solved());
  }, [view, puzzle]);

  useEffect(() => {
    view.hint(quiz && quiz.misses > 1 ? quiz.left : null);
    view.events = quiz
      ? {
          want: quiz.left,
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
              view.glow();
              done.current();
            } else setQuiz(question(hits, quiz.ask.name));
          },
          onReject: (m) => {
            view.nudge();
            if (m) setQuiz({ ...quiz, misses: quiz.misses + 1, wrong: m.name || 'outro giro' });
          },
        }
      : { onMove: (m) => { setStuck(0); setLast(m); }, onReject: (m) => m === null && setStuck((n) => n + 1) };
    return () => {
      view.events = {};
      view.hint(null);
    };
  }, [view, puzzle, quiz, question]);

  const press = (name: string) => {
    const [m] = puzzle.parse(name);
    view.flush();
    if (puzzle.blocked(view.state, m)) {
      view.nudge();
      setStuck((n) => n + 1);
      return;
    }
    setStuck(0);
    void view.turn(m, 480);
    setLast(m);
  };

  if (quiz) {
    return (
      <div>
        <div className="flex items-center justify-between border-t border-line pt-5">
          <p className="text-soft">Faça este giro no cubo</p>
          <div className="flex gap-1.5" aria-label={`${quiz.hits} de ${GOAL} acertos`}>
            {Array.from({ length: GOAL }, (_, i) => <span key={i} className={`size-2.5 rounded-[3px] transition-colors ${i < quiz.hits ? 'bg-ink' : 'bg-fill-2'}`} />)}
          </div>
        </div>
        <p key={quiz.hits} className="rise my-8 text-center text-7xl font-semibold tracking-tight" data-testid="pedido">{quiz.ask.name}</p>
        <p key={`${quiz.hits}-${quiz.misses}`} aria-live="polite" className={`min-h-12 text-center ${quiz.wrong ? 'wiggle text-warn' : 'text-soft'}`}>
          {quiz.wrong ? `Esse foi ${quiz.wrong}. ${quiz.misses > 1 ? `Siga a seta: ${describe(puzzle, quiz.ask)}.` : 'Tente de novo.'}` : quiz.left !== quiz.ask ? `Quase. Ainda falta ${quiz.left.name}.` : 'Arraste a camada certa, para o lado certo.'}
        </p>
        <button type="button" className="btn btn-quiet mt-4 w-full" onClick={() => setQuiz(null)}>Parar o treino</button>
      </div>
    );
  }

  const ends = keys.split ? [end] : keys.ends;
  return (
    <div>
      {keys.split && (
        <div className="mb-4 flex rounded-lg bg-fill" role="group" aria-label="Sentido do giro">
          {keys.ends.map((e) => <button key={e} type="button" aria-pressed={end === e} onClick={() => setEnd(e)} className={`min-h-10 flex-auto cursor-pointer rounded-lg px-2 text-sm ${end === e ? 'bg-ink font-medium text-paper' : 'text-soft hover:text-ink'}`}>{puzzle.id !== 'megaminx' && e === '2' ? 'Meia-volta 2' : END_NAME[e]}</button>)}
        </div>
      )}
      <div className="grid gap-4">
        {keys.rows.map((row) => (
          <div key={row[0]} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
            {ends.flatMap((suffix) => row.map((l) => (
              <button key={l + suffix} type="button" className="chip w-full px-0" data-state={last && puzzle.same(last, puzzle.parse(l + suffix)[0]) ? 'next' : undefined} onClick={() => press(l + suffix)}>{l + suffix}</button>
            )))}
          </div>
        ))}
      </div>
      <p key={stuck} aria-live="polite" className={`mt-5 min-h-12 ${stuck ? 'wiggle text-warn' : ''}`}>
        {stuck ? 'Travou: há uma peça atravessando o corte. Gire o topo ou a base e tente de novo.' : last ? <><b>{last.name || 'Fatia'}</b> {describe(puzzle, last) && `é ${describe(puzzle, last)}.`}</> : 'Aperte uma tecla ou arraste uma camada para ver o nome do giro.'}
      </p>
      <p className="text-soft">{keys.help}</p>
      <button type="button" className={`btn mt-5 w-full ${won ? 'btn-quiet' : ''}`} onClick={() => { view.jump(puzzle.solved()); setWon(false); setLast(null); setStuck(0); setQuiz(question(0)); }}>
        {won ? 'Treinar de novo' : 'Treinar: acerte 5 giros'}
      </button>
      {won && <p className="rise mt-3 text-center text-ok">Cinco acertos. Você já lê a notação.</p>}
    </div>
  );
}
