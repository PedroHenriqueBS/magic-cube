import { ArrowRight, Check } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { Toggle } from '../components/Menu';
import { NotationStage } from '../components/NotationStage';
import { PaintOption } from '../components/PaintOption';
import { PiecesStage } from '../components/PiecesStage';
import { PlayerBar } from '../components/PlayerBar';
import { Dot } from '../components/PuzzleTabs';
import { NextBar, Steps } from '../components/Steps';
import { Workspace } from '../components/Workspace';
import { allColors, complete, guided, lastLesson, progress } from '../components/store';
import { usePlayer } from '../components/usePlayer';
import { getInfo } from '../data/puzzles';
import type { Puzzle } from '../engine/puzzle';
import { READABLE } from '../engine/colors';
import { getPuzzle } from '../engine/puzzles';
import { getCourse } from '../lessons/lessons';
import type { Case, Course, Stage } from '../lessons/lessons';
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

/** Primeira visita: o que é uma etapa e como passar para a seguinte. */
function HowItWorks({ total }: { total: number }) {
  return (
    <div className="mt-5 rounded-2xl bg-stage p-5 leading-relaxed">
      <p className="font-medium">Como funciona</p>
      <p className="mt-1 text-soft">Esta aula tem {total} etapas, e você está na primeira. Leia, mexa no cubo e, quando quiser continuar, toque em <span className="font-medium text-ink">Próxima etapa</span>, no pé da tela.</p>
    </div>
  );
}

function StageBody({ view, puzzle, course, index }: { view: PuzzleView | null; puzzle: Puzzle; course: Course; index: number }) {
  const navigate = useNavigate();
  const stage = course.stages[index];
  const cases = stage.cases ?? [];
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState<string[]>([]);
  const [trained, setTrained] = useState(false);
  const all = allColors.use();
  const isGuided = guided.use();
  const wasDone = progress.use().includes(`${course.id}/${stage.id}`);
  const item = cases.at(at);
  const focus = item?.focus ?? stage.focus;
  const live = view && view.puzzle === puzzle ? view : null;

  const top = () => {
    document.getElementById('painel')?.scrollTo({ top: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  useEffect(top, []);
  useEffect(() => {
    if (!live) return;
    live.focus(focus && !all ? puzzle.pieces.flatMap((p, i) => (focus(p) ? [i] : [])) : null);
    return () => live.focus(null);
  }, [live, puzzle, focus, all]);

  const finish = () => complete(course.id, stage.id);
  const caseDone = (id: string) => {
    const list = seen.includes(id) ? seen : [...seen, id];
    setSeen(list);
    if (list.length === cases.length) finish();
  };
  const pick = (i: number) => {
    setAt(i);
    top();
  };
  const open = (i: number) => void navigate(`/aprender/${course.id}/${course.stages[i].id}`);

  const following = course.stages.at(index + 1);
  const nextCase = cases.at(at + 1);
  const moreCases = at + 1 < cases.length;
  const ready = item ? seen.includes(item.id) : stage.kind === 'pieces' || trained;
  const next = moreCases
    ? { kind: `Próximo caso, ${at + 2} de ${cases.length}`, title: nextCase!.tab, go: () => pick(at + 1) }
    : index + 1 < course.stages.length
      ? { kind: 'Próxima etapa', title: following!.title, go: () => { finish(); guided.set(true); open(index + 1); } }
      : { kind: 'Última etapa', title: 'Resolver com ajuda', go: () => { finish(); void navigate(`/resolver/${course.id}`); } };
  const back = item && at > 0 ? { label: `Caso anterior: ${cases[at - 1].tab}`, go: () => pick(at - 1) } : index > 0 ? { label: `Etapa anterior: ${course.stages[index - 1].title}`, go: () => open(index - 1) } : undefined;
  const note = ready && item
    ? <><Check size={17} className="text-ok" aria-hidden /> <span className="text-ink">{moreCases ? 'Caso concluído.' : 'Etapa concluída.'}</span></>
    : !isGuided && index > 0 && item ? 'Assista ou gire você mesmo. Depois siga por aqui.' : undefined;

  return (
    <>
      {index === 0 && !isGuided && <HowItWorks total={course.stages.length} />}
      <div className="mt-6 pb-4">
        <h1 className="rise text-3xl">{stage.title}</h1>
        <p className="rise mt-3 mb-6 text-lg leading-relaxed" style={{ animationDelay: '50ms' }}>{stage.goal}</p>
        {live && stage.kind === 'pieces' && <PiecesStage view={live} puzzle={puzzle} />}
        {live && stage.kind === 'notation' && <NotationStage view={live} puzzle={puzzle} onDone={() => { setTrained(true); finish(); }} />}
        {live && item && (
          <>
            {puzzle.id === 'mirror' && <PaintOption view={live} puzzle={puzzle} />}
            {cases.length > 1 && (
              <div className="no-bar mb-5 flex gap-6 overflow-x-auto border-b border-line" role="tablist" aria-label="Casos desta etapa">
                {cases.map((c, i) => (
                  <button key={c.id} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)} className={`-mb-px flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 border-b-2 transition-colors ${i === at ? 'border-ink font-medium' : 'border-transparent text-soft hover:text-ink'}`}>
                    {c.tab}{seen.includes(c.id) && <Check size={15} className="text-ok" aria-label="concluído" />}
                  </button>
                ))}
              </div>
            )}
            <CasePlayer key={item.id} view={live} puzzle={puzzle} item={item} focus={focus} onDone={() => caseDone(item.id)} />
          </>
        )}
        {stage.kind === 'final' && (
          <div className="grid gap-2">
            {READABLE.includes(course.id) && <Link to={`/meu-cubo/${course.id}`} className="btn btn-quiet" onClick={finish}>Usar o meu cubo real</Link>}
            <Link to={`/livre/${course.id}`} className="btn btn-quiet" onClick={finish}>Tentar sem ajuda</Link>
            <Link to="/aprender" className="btn btn-quiet">Escolher outra aula</Link>
          </div>
        )}
        {stage.tip && <p className="mt-6 border-t border-line pt-5 leading-relaxed text-soft"><span className="font-medium text-ink">Dica.</span> {stage.tip}</p>}
        {stage.link && <Link to={stage.link.to} className="link mt-3">{stage.link.label} <ArrowRight size={16} /></Link>}
      </div>
      <NextBar back={back} next={next} strong={stage.kind === 'final' || ready || (wasDone && !item)} note={note} />
    </>
  );
}

export default function Lesson() {
  const params = useParams();
  const course = getCourse(params.id);
  const done = progress.use();
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  const index = course ? course.stages.findIndex((s) => s.id === params.stage) : -1;
  const stage = course?.stages[index];
  const key = stage && `${course!.id}/${stage.id}`;
  useTitle(stage ? `${stage.title}, ${getInfo(course!.id).name} | Cubos` : 'Aprender | Cubos');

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
  const info = getInfo(course.id);
  return (
    <Workspace id={course.id} view={view} onReady={onReady} label={`${info.name} em 3D. Etapa: ${stage.title}.`} note={course.hold}>
      <div className="flex min-h-full flex-col">
        <Link to="/aprender" className="-mt-2 flex min-h-9 items-center gap-2 self-start text-sm text-soft hover:text-ink"><Dot id={course.id} className="size-2.5" /> Aula: {info.name}</Link>
        <Steps key={`etapas-${key}`} label="Etapas da aula" now={index} steps={course.stages.map((s) => ({ title: s.title, done: done.includes(`${course.id}/${s.id}`), to: `/aprender/${course.id}/${s.id}` }))} />
        <StageBody key={key} view={view} puzzle={getPuzzle(course.id)} course={course} index={index} />
      </div>
    </Workspace>
  );
}
