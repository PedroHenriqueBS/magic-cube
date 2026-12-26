import { ArrowLeft, ArrowRight, Check, Lightbulb } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { NotationStage } from '../components/NotationStage';
import { PiecesStage } from '../components/PiecesStage';
import { PlayerBar } from '../components/PlayerBar';
import { Workspace } from '../components/Workspace';
import { complete, progress } from '../components/store';
import { usePlayer } from '../components/usePlayer';
import { getInfo } from '../data/puzzles';
import { getPuzzle } from '../engine/puzzles';
import type { Puzzle } from '../engine/puzzle';
import { getCourse } from '../lessons/lessons';
import type { Case, Stage } from '../lessons/lessons';
import type { PuzzleView } from '../three/PuzzleView';

function CasePlayer({ view, puzzle, item, onDone }: { view: PuzzleView; puzzle: Puzzle; item: Case; onDone: () => void }) {
  const [result, setResult] = useState<'hand' | 'watched' | null>(null);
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
      if (byHand) view.celebrate();
      onDone();
    },
  });
  return (
    <div>
      <p className="mb-4 text-lg leading-snug">{item.look}</p>
      <PlayerBar puzzle={puzzle} player={player} groups={groups} />
      {result && player.done ? (
        <div className="pop mt-5 rounded-2xl bg-[#f0eff4] p-4">
          <p className="text-lg font-bold">{result === 'hand' ? 'Você fez com as próprias mãos!' : 'Agora é a sua vez.'}</p>
          <p className="mt-0.5 text-soft">{result === 'hand' ? 'Repita algumas vezes até não precisar mais olhar as letras.' : 'Recomece e gire o cubo você mesmo, seguindo a seta rosa.'}</p>
          <button type="button" className="btn btn-hint mt-3" onClick={() => player.go(0)}>{result === 'hand' ? 'Repetir' : 'Fazer eu mesmo'}</button>
        </div>
      ) : (
        <p className="mt-5 leading-relaxed text-soft">{item.text}</p>
      )}
    </div>
  );
}

function Cases({ view, puzzle, stage, onDone }: { view: PuzzleView; puzzle: Puzzle; stage: Stage; onDone: () => void }) {
  const cases = stage.cases!;
  const [at, setAt] = useState(0);
  const [all, setAll] = useState(false);
  useEffect(() => {
    const { focus } = stage;
    view.focus(focus && !all ? puzzle.pieces.flatMap((p, i) => (focus(p) ? [i] : [])) : null);
    return () => view.focus(null);
  }, [view, puzzle, stage, all]);
  return (
    <div>
      {cases.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Casos desta etapa">
          {cases.map((c, i) => (
            <button key={c.id} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)} className={`min-h-11 cursor-pointer rounded-xl px-4 font-semibold transition-colors ${i === at ? 'bg-ink text-white' : 'bg-[#f0eff4] hover:bg-[#e2e0ea]'}`}>{c.tab}</button>
          ))}
        </div>
      )}
      <CasePlayer key={cases[at].id} view={view} puzzle={puzzle} item={cases[at]} onDone={onDone} />
      {stage.focus && (
        <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 font-medium">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="size-5 accent-ink" />
          Mostrar todas as cores
        </label>
      )}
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
  useTitle(stage ? `${stage.title}, ${course!.id} | Cubos` : 'Aprender | Cubos');

  useEffect(() => {
    view?.resetCamera();
  }, [view, params.stage]);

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
  return (
    <Workspace
      id={course.id} view={view} onReady={onReady}
      label={`${info.name} em 3D. Etapa: ${stage.title}.`}
      overlay={
        <div>
          <nav aria-label="Etapas" className="flex gap-1">
            {course.stages.map((s, i) => {
              const ok = done.includes(`${course.id}/${s.id}`);
              return (
                <Link key={s.id} to={`/aprender/${course.id}/${s.id}`} title={s.title} aria-label={`Etapa ${i + 1}: ${s.title}${ok ? ', concluída' : ''}`} aria-current={i === index ? 'step' : undefined}
                  className={`grid h-8 place-items-center rounded-lg text-sm font-bold transition-all duration-300 ${i === index ? 'w-10 bg-white' : 'w-6 sm:w-8'} ${i !== index && (ok ? 'bg-ink text-white' : 'bg-white/45 hover:bg-white/80')}`}>
                  {ok ? <Check size={15} strokeWidth={3.5} /> : i + 1}
                </Link>
              );
            })}
          </nav>
          <p className="mt-3 hidden font-medium lg:block">{course.hold}</p>
        </div>
      }
    >
      <div key={stage.id} className="flex min-h-full flex-col">
        <h1 className="rise text-4xl leading-[1.05] font-extrabold tracking-tight">{stage.title}</h1>
        <p className="rise mt-3 mb-6 text-lg leading-relaxed" style={{ animationDelay: '60ms' }}>{stage.goal}</p>
        {view && view.puzzle === puzzle && (
          <>
            {stage.kind === 'pieces' && <PiecesStage view={view} puzzle={puzzle} />}
            {stage.kind === 'notation' && <NotationStage view={view} puzzle={puzzle} onDone={finish} />}
            {stage.kind === 'cases' && <Cases view={view} puzzle={puzzle} stage={stage} onDone={finish} />}
          </>
        )}
        {stage.kind === 'final' && (
          <div className="grid gap-3">
            <Link to={`/resolver/${course.id}`} className="btn btn-hint" onClick={finish}>Resolver comigo <ArrowRight size={20} /></Link>
            <Link to={`/livre/${course.id}`} className="btn" onClick={finish}>Tentar sem ajuda</Link>
          </div>
        )}
        {stage.tip && (
          <p className="mt-5 flex gap-3 rounded-2xl p-4 leading-relaxed" style={{ background: `color-mix(in srgb, ${info.field} 32%, white)` } as CSSProperties}>
            <Lightbulb size={22} className="mt-0.5 shrink-0" /> {stage.tip}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-8">
          {prev ? <Link to={`/aprender/${course.id}/${prev.id}`} className="inline-flex min-h-12 items-center gap-2 rounded-xl px-2 font-semibold hover:underline"><ArrowLeft size={20} /> Anterior</Link> : <span />}
          {next && (
            <button type="button" className="btn" onClick={() => { finish(); void navigate(`/aprender/${course.id}/${next.id}`); }}>
              {next.title} <ArrowRight size={20} />
            </button>
          )}
        </div>
      </div>
    </Workspace>
  );
}
