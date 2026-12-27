import { ArrowRight, Shuffle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { PaintOption } from '../components/PaintOption';
import { PlayerBar } from '../components/PlayerBar';
import { Dot } from '../components/PuzzleTabs';
import { NextBar, Steps } from '../components/Steps';
import { Workspace } from '../components/Workspace';
import { usePlayer } from '../components/usePlayer';
import { LENGTH, getInfo } from '../data/puzzles';
import type { Puzzle, State } from '../engine/puzzle';
import { getPuzzle, isPuzzleId } from '../engine/puzzles';
import { solve } from '../engine/solver';
import type { SolveStep } from '../engine/solver';
import type { PuzzleView } from '../three/PuzzleView';

const mix = (p: Puzzle) => p.applyAll(p.solved(), p.scramble(LENGTH[p.id]));

function StepPlayer({ view, puzzle, step, start, autoplay, onDone }: { view: PuzzleView; puzzle: Puzzle; step: SolveStep; start: State; autoplay: boolean; onDone: (playing: boolean) => void }) {
  const player = usePlayer({ view, puzzle, start, moves: step.moves, autoplay, onFinish: (_, playing) => onDone(playing) });
  useEffect(() => {
    view.pulse(step.pieces);
  }, [view, step]);
  const groups = useMemo(() => [step.moves.map((m) => m.name)], [step]);
  return <PlayerBar puzzle={puzzle} player={player} groups={groups} />;
}

interface Plan {
  steps: SolveStep[];
  starts: State[];
}

function plan(puzzle: Puzzle, first: State): Plan {
  const steps = solve(puzzle, first);
  const starts = [first];
  for (const s of steps) starts.push(puzzle.applyAll(starts[starts.length - 1], s.moves));
  return { steps, starts };
}

/** Nos cubos grandes a conta leva um instante: mostra o cubo embaralhado e avisa enquanto isso. */
function Prepare({ view, puzzle, first, real, onAgain }: { view: PuzzleView; puzzle: Puzzle; first: State; real: boolean; onAgain: () => void }) {
  const [ready, setReady] = useState<Plan | null>(() => (puzzle.pieces.length < 40 ? plan(puzzle, first) : null));
  useEffect(() => {
    if (ready) return;
    view.jump(first);
    const t = setTimeout(() => setReady(plan(puzzle, first)), 60);
    return () => clearTimeout(t);
  }, [ready, view, puzzle, first]);
  return ready ? <Guide view={view} puzzle={puzzle} plan={ready} real={real} onAgain={onAgain} /> : <p className="text-lg text-soft" role="status">Montando o passo a passo...</p>;
}

function Guide({ view, puzzle, plan: { steps, starts }, real, onAgain }: { view: PuzzleView; puzzle: Puzzle; plan: Plan; real: boolean; onAgain: () => void }) {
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
      <p className="-mt-2 flex min-h-9 items-center gap-2 text-sm text-soft"><Dot id={puzzle.id} className="size-2.5" /> Resolvendo o {real ? 'seu ' : ''}{getInfo(puzzle.id).name}</p>
      <Steps label="Etapas da resolução" now={now} steps={stages.map((title, i) => ({ title, done: i < now, onClick: () => jump(steps.findIndex((s) => s.stage === title)) }))} />
      <p className="mt-6 text-soft">{step.stage}{inStage.length > 1 && `, passo ${inStage.indexOf(at) + 1} de ${inStage.length}`}</p>
      <h1 key={`titulo-${at}`} className="rise mt-1 text-3xl">{step.title}</h1>
      <p className="mt-3 mb-6 text-lg leading-relaxed">{step.text}</p>
      {puzzle.id === 'mirror' && <PaintOption view={view} puzzle={puzzle} />}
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
      {!real && <button type="button" className="link mt-4 mb-4 self-start" onClick={onAgain}>Embaralhar outro</button>}
      <NextBar
        back={at > 0 ? { label: `Passo anterior: ${steps[at - 1].title}`, go: () => jump(at - 1) } : undefined}
        next={at + 1 < steps.length ? { kind: `Pular para o passo ${at + 2} de ${steps.length}`, title: steps[at + 1].title, go: () => jump(at + 1) } : { kind: 'Último passo', title: 'Ver o resultado', go: () => jump(at + 1) }}
        note={at === 0 ? 'Assista ou gire você mesmo. O passo seguinte abre sozinho.' : undefined}
      />
    </div>
  );
}

export default function Solve() {
  const { id } = useParams();
  const given = useLocation().state as { state?: number[]; real?: boolean } | null;
  const ok = isPuzzleId(id);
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
      {view && view.puzzle === puzzle && <Prepare key={`${puzzle.id}-${game.n}`} view={view} puzzle={puzzle} first={game.state} real={game.real} onAgain={() => setGame({ n: game.n + 1, state: mix(puzzle), real: false })} />}
    </Workspace>
  );
}
