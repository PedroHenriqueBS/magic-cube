import { ArrowRight, Shuffle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { PlayerBar } from '../components/PlayerBar';
import { Dot } from '../components/PuzzleTabs';
import { Steps } from '../components/Steps';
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
  return <PlayerBar puzzle={puzzle} player={player} groups={groups} />;
}

function Guide({ view, puzzle, first, real, onAgain }: { view: PuzzleView; puzzle: Puzzle; first: State; real: boolean; onAgain: () => void }) {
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
  const jump = (k: number) => {
    setAuto(false);
    setAt(k);
  };

  if (!step) {
    return (
      <div className="rise">
        <h1 className="text-3xl">Resolvido</h1>
        <p className="mt-3 text-lg leading-relaxed text-soft">{steps.length ? `${total} giros em ${steps.length} passos.` : 'Este cubo já estava resolvido.'}</p>
        <div className="mt-7 grid gap-2">
          <button type="button" className="btn" onClick={onAgain}><Shuffle size={18} /> Embaralhar outro</button>
          <Link to={`/livre/${puzzle.id}`} className="btn btn-quiet">Tentar sem ajuda <ArrowRight size={18} /></Link>
        </div>
      </div>
    );
  }
  const now = stages.indexOf(step.stage);
  const inStage = steps.flatMap((s, k) => (s.stage === step.stage ? [k] : []));
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex items-center justify-between text-sm text-soft">
        <span className="flex min-h-8 items-center gap-2"><Dot id={puzzle.id} className="size-2.5" /> {real ? 'O seu ' : ''}{getInfo(puzzle.id).name}</span>
        <span className="tabular-nums">Passo {at + 1} de {steps.length}</span>
      </div>
      <Steps label="Etapas da resolução" now={now} steps={stages.map((title, i) => ({ title, done: i < now, onClick: () => jump(steps.findIndex((s) => s.stage === title)) }))} />
      <p className="mt-5 text-soft">{step.stage}{inStage.length > 1 && `, ${inStage.indexOf(at) + 1} de ${inStage.length}`}</p>
      <h1 key={`titulo-${at}`} className="rise mt-1 text-3xl">{step.title}</h1>
      <p className="mt-3 mb-6 text-lg leading-relaxed">{step.text}</p>
      <StepPlayer
        key={`passo-${at}`} view={view} puzzle={puzzle} step={step} start={starts[at]} autoplay={auto}
        onDone={(playing) => {
          setAuto(playing);
          setAt(at + 1);
          if (at + 1 === steps.length) view.celebrate();
          else if (steps[at + 1].stage !== step.stage) view.glow();
        }}
      />
      {real && <p className="mt-6 border-t border-line pt-5 leading-relaxed text-soft">Faça cada giro no seu cubo e na tela. Se os dois ficarem diferentes, <Link to={`/meu-cubo/${puzzle.id}`} className="underline underline-offset-4 hover:text-ink">informe as cores de novo</Link>.</p>}
      {!real && <button type="button" className="link mt-auto self-start pt-6" onClick={onAgain}>Embaralhar outro</button>}
    </div>
  );
}

export default function Solve() {
  const { id } = useParams();
  const given = useLocation().state as { state?: number[]; real?: boolean } | null;
  const ok = isPuzzleId(id) && canSolve(id);
  const puzzle = getPuzzle(ok ? id : '3x3');
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  const [game, setGame] = useState(() => {
    const fits = given?.state?.length === puzzle.pieces.length;
    return { n: 0, state: fits ? new Uint8Array(given!.state!) : mix(puzzle), real: fits && !!given?.real };
  });
  const info = getInfo(puzzle.id);
  useTitle(`Resolver o ${info.name} | Cubos`);
  if (!ok) return <Navigate to="/aprender" replace />;
  return (
    <Workspace id={puzzle.id} view={view} onReady={onReady} label={`${info.name} em 3D, sendo resolvido passo a passo.`}>
      {view && view.puzzle === puzzle && <Guide key={game.n} view={view} puzzle={puzzle} first={game.state} real={game.real} onAgain={() => setGame({ n: game.n + 1, state: mix(puzzle), real: false })} />}
    </Workspace>
  );
}
