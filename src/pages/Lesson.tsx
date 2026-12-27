import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { Toggle } from '../components/Menu';
import { NotationStage } from '../components/NotationStage';
import { PiecesStage } from '../components/PiecesStage';
import { PlayerBar } from '../components/PlayerBar';
import { Dot } from '../components/PuzzleTabs';
import { Steps } from '../components/Steps';
import { Workspace } from '../components/Workspace';
import { allColors, complete, lastLesson, progress } from '../components/store';
import { usePlayer } from '../components/usePlayer';
import { getInfo } from '../data/puzzles';
import type { Puzzle } from '../engine/puzzle';
import { getPuzzle } from '../engine/puzzles';
import { getCourse } from '../lessons/lessons';
import type { Case, Stage } from '../lessons/lessons';
import type { PuzzleView } from '../three/PuzzleView';

function CasePlayer({ view, puzzle, item, focus, onDone }: { view: PuzzleView; puzzle: Puzzle; item: Case; focus?: Stage['focus']; onDone: () => void }) {
  const [result, setResult] = useState<'hand' | 'watched' | null>(null);
  const all = allColors.use();
  const { start, moves, groups } = useMemo(() => {
    const blocks = item.alg.map((a) => puzzle.parse(a));
    const list = blocks.flat();
    const end = puzzle.applyAll(puzzle.solved(), puzzle.parse(item.base ?? ''));
    return { start: puzzle.applyAll(end, puzzle.inverse(list)), moves: list, groups: blocks.map((b) => b.map((m) => m.name)) };
  }, [puzzle, item]);
  const player = usePlayer({
    view, puzzle, start, moves,
    onFinish: (byHand) => {
      setResult(byHand ? 'hand' : 'watched');
      view.glow(focus && !all ? puzzle.pieces.flatMap((p, i) => (focus(p) ? [i] : [])) : undefined);
      onDone();
    },
  });
  return (
    <div>
      <p className="mb-5 leading-relaxed">{item.look}</p>
      <PlayerBar puzzle={puzzle} player={player} groups={groups} options={focus && <Toggle on={all} set={allColors.set}>Mostrar todas as cores</Toggle>} />
      {result && player.done ? (
        <p className="rise mt-6 leading-relaxed">
          {result === 'hand' ? 'Você fez com as próprias mãos. Repita até não precisar olhar as letras.' : 'Agora é a sua vez: gire o cubo seguindo a seta rosa.'}
          <button type="button" className="link ml-2" onClick={() => player.go(0)}>{result === 'hand' ? 'Repetir' : 'Fazer eu mesmo'}</button>
        </p>
      ) : (
        <p className="mt-6 leading-relaxed text-soft">{item.text}</p>
      )}
    </div>
  );
}

function Cases({ view, puzzle, stage, onDone }: { view: PuzzleView; puzzle: Puzzle; stage: Stage; onDone: () => void }) {
  const cases = stage.cases!;
  const [at, setAt] = useState(0);
  const all = allColors.use();
  useEffect(() => {
    const { focus } = stage;
    view.focus(focus && !all ? puzzle.pieces.flatMap((p, i) => (focus(p) ? [i] : [])) : null);
    return () => view.focus(null);
  }, [view, puzzle, stage, all]);
  return (
    <div>
      {cases.length > 1 && (
        <div className="no-bar mb-5 flex gap-6 overflow-x-auto border-b border-line" role="tablist" aria-label="Casos desta etapa">
          {cases.map((c, i) => (
            <button key={c.id} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)} className={`-mb-px min-h-11 shrink-0 cursor-pointer border-b-2 transition-colors ${i === at ? 'border-ink font-medium' : 'border-transparent text-soft hover:text-ink'}`}>{c.tab}</button>
          ))}
        </div>
      )}
      <CasePlayer key={cases[at].id} view={view} puzzle={puzzle} item={cases[at]} focus={stage.focus} onDone={onDone} />
    </div>
  );
}

export default function Lesson() {
  const params = useParams();
  const course = getCourse(params.id);
  const navigate = useNavigate();
  const done = progress.use();
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  const index = course ? course.stages.findIndex((s) => s.id === params.stage) : -1;
  const stage = course?.stages[index];
  const key = stage && `${course!.id}/${stage.id}`;
  useTitle(stage ? `${stage.title}, ${course!.id} | Cubos` : 'Aprender | Cubos');

  useEffect(() => {
    view?.resetCamera();
  }, [view, params.stage]);
  useEffect(() => {
    if (key) lastLesson.set(key);
  }, [key]);

  if (!course) return <Navigate to="/aprender" replace />;
  if (!stage) {
    const next = course.stages.find((s) => !done.includes(`${course.id}/${s.id}`)) ?? course.stages[0];
    return <Navigate to={`/aprender/${course.id}/${next.id}`} replace />;
  }
  const puzzle = getPuzzle(course.id);
  const info = getInfo(course.id);
  const finish = () => complete(course.id, stage.id);
  const next = course.stages[index + 1];
  const prev = course.stages[index - 1];
  const ready = done.includes(key!);
  return (
    <Workspace id={course.id} view={view} onReady={onReady} label={`${info.name} em 3D. Etapa: ${stage.title}.`} note={course.hold}>
      <div className="flex min-h-full flex-col">
        <div className="flex items-center justify-between text-sm text-soft">
          <Link to="/aprender" className="flex min-h-8 items-center gap-2 hover:text-ink"><Dot id={course.id} className="size-2.5" /> {info.name}</Link>
          <span className="tabular-nums">{index + 1} de {course.stages.length}</span>
        </div>
        <Steps label="Etapas" now={index} steps={course.stages.map((s) => ({ title: s.title, done: done.includes(`${course.id}/${s.id}`), to: `/aprender/${course.id}/${s.id}` }))} />
        <div key={stage.id} className="mt-5">
          <h1 className="rise text-3xl">{stage.title}</h1>
          <p className="rise mt-3 mb-6 text-lg leading-relaxed" style={{ animationDelay: '50ms' }}>{stage.goal}</p>
          {view && view.puzzle === puzzle && (
            <>
              {stage.kind === 'pieces' && <PiecesStage view={view} puzzle={puzzle} />}
              {stage.kind === 'notation' && <NotationStage view={view} puzzle={puzzle} onDone={finish} />}
              {stage.kind === 'cases' && <Cases view={view} puzzle={puzzle} stage={stage} onDone={finish} />}
            </>
          )}
          {stage.kind === 'final' && (
            <div className="grid gap-2">
              <Link to={`/resolver/${course.id}`} className="btn" onClick={finish}>Resolver com ajuda <ArrowRight size={18} /></Link>
              <Link to={`/meu-cubo/${course.id}`} className="btn btn-quiet" onClick={finish}>Usar o meu cubo real</Link>
              <Link to={`/livre/${course.id}`} className="btn btn-quiet" onClick={finish}>Tentar sem ajuda</Link>
            </div>
          )}
          {stage.tip && <p className="mt-6 border-t border-line pt-5 leading-relaxed text-soft"><span className="font-medium text-ink">Dica.</span> {stage.tip}</p>}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-8">
          {prev ? <Link to={`/aprender/${course.id}/${prev.id}`} className="icon-btn -ml-2.5" aria-label={`Anterior: ${prev.title}`} title={prev.title}><ArrowLeft size={20} /></Link> : <span />}
          {next && <button type="button" className={`btn ${ready ? '' : 'btn-quiet'}`} onClick={() => { finish(); void navigate(`/aprender/${course.id}/${next.id}`); }}>{next.title} <ArrowRight size={18} /></button>}
        </div>
      </div>
    </Workspace>
  );
}
