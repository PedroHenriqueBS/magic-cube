import { ArrowRight, Check, Shuffle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { PlayerBar } from '../components/PlayerBar';
import { Workspace } from '../components/Workspace';
import { usePlayer } from '../components/usePlayer';
import { getInfo } from '../data/puzzles';
import type { Puzzle, State } from '../engine/puzzle';
import { getPuzzle, isPuzzleId } from '../engine/puzzles';
import { canSolve, solve } from '../engine/solver';
import type { SolveStep } from '../engine/solver';
import type { PuzzleView } from '../three/PuzzleView';

const mix = (p: Puzzle) => p.applyAll(p.solved(), p.scramble(p.id === '3x3' ? 22 : 11));

function StepPlayer({ view, puzzle, step, start, autoplay, onDone }: { view: PuzzleView; puzzle: Puzzle; step: SolveStep; start: State; autoplay: boolean; onDone: (playing: boolean) => void }) {
  const player = usePlayer({ view, puzzle, start, moves: step.moves, autoplay, onFinish: (_, playing) => onDone(playing) });
  useEffect(() => {
    view.pulse(step.pieces);
  }, [view, step]);
  const groups = useMemo(() => [step.moves.map((m) => m.name)], [step]);
  return <PlayerBar puzzle={puzzle} player={player} groups={groups} compact />;
}

function Guide({ view, puzzle, first, onAgain }: { view: PuzzleView; puzzle: Puzzle; first: State; onAgain: () => void }) {
  const { steps, starts } = useMemo(() => {
    const list = solve(puzzle, first);
    const from = [first];
    for (const s of list) from.push(puzzle.applyAll(from[from.length - 1], s.moves));
    return { steps: list, starts: from };
  }, [puzzle, first]);
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(false);
  const stages = useMemo(() => [...new Set(steps.map((s) => s.stage))], [steps]);
  const step = steps[at] as SolveStep | undefined;
  const total = steps.reduce((n, s) => n + s.moves.length, 0);

  if (!step) {
    return (
      <div className="pop">
        <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight">Resolvido!</h1>
        <p className="mt-3 text-lg">{steps.length ? `Foram ${total} giros em ${steps.length} passos. Quem treina por alguns dias já faz isso sem olhar.` : 'Este cubo já estava resolvido. Que tal embaralhar?'}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-hint" onClick={onAgain}><Shuffle size={20} /> Embaralhar outro</button>
          <Link to={`/livre/${puzzle.id}`} className="btn">Tentar sem ajuda <ArrowRight size={20} /></Link>
        </div>
      </div>
    );
  }
  const now = stages.indexOf(step.stage);
  return (
    <div>
      <p className="font-semibold text-soft">{step.stage}</p>
      <h1 key={`titulo-${at}`} className="rise mt-1 text-4xl leading-[1.05] font-extrabold tracking-tight">{step.title}</h1>
      <p className="mt-3 mb-6 text-lg leading-relaxed">{step.text}</p>
      <StepPlayer
        key={`passo-${at}`} view={view} puzzle={puzzle} step={step} start={starts[at]} autoplay={auto}
        onDone={(playing) => {
          setAuto(playing);
          setAt(at + 1);
          if (at + 1 === steps.length) view.celebrate();
        }}
      />
      <ol className="mt-8 grid gap-1">
        {stages.map((name, i) => {
          const list = steps.flatMap((s, k) => (s.stage === name ? [k] : []));
          const ok = i < now;
          return (
            <li key={name}>
              <button type="button" onClick={() => { setAuto(false); setAt(list[0]); }} aria-current={i === now ? 'step' : undefined}
                className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left font-medium transition-colors ${i === now ? 'bg-[#f0eff4]' : 'hover:bg-[#f7f6fa]'}`}>
                <span className={`grid size-6 shrink-0 place-items-center rounded-[7px] ${ok ? 'bg-ink text-white' : 'bg-[#dedce6]'}`}>{ok && <Check size={16} strokeWidth={3.5} />}</span>
                {name}
                <span className="ml-auto flex gap-1">
                  {list.map((k) => <span key={k} className={`size-2.5 rounded-[3px] transition-colors ${k < at ? 'bg-ink' : k === at ? 'bg-hint' : 'bg-[#cfccd9]'}`} />)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 font-semibold hover:underline" onClick={onAgain}><Shuffle size={18} /> Embaralhar outro</button>
    </div>
  );
}

export default function Solve() {
  const { id } = useParams();
  const given = (useLocation().state as { state?: number[] } | null)?.state;
  const ok = isPuzzleId(id) && canSolve(id);
  const puzzle = getPuzzle(ok ? id : '3x3');
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  const [game, setGame] = useState(() => ({ n: 0, state: given?.length === puzzle.pieces.length ? new Uint8Array(given) : mix(puzzle) }));
  const info = getInfo(puzzle.id);
  useTitle(`Resolver o ${info.name} passo a passo | Cubos`);
  if (!ok) return <Navigate to="/aprender" replace />;
  return (
    <Workspace id={puzzle.id} view={view} onReady={onReady} label={`${info.name} em 3D, sendo resolvido passo a passo.`}>
      {view && view.puzzle === puzzle && <Guide key={game.n} view={view} puzzle={puzzle} first={game.state} onAgain={() => setGame({ n: game.n + 1, state: mix(puzzle) })} />}
    </Workspace>
  );
}
