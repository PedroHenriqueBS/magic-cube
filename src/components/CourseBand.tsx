import { ArrowRight, ChevronDown } from 'lucide-react';
import { Link } from 'react-router';
import { LEVELS, getInfo } from '../data/puzzles';
import type { PuzzleId } from '../engine/puzzle';
import { isPuzzleId } from '../engine/puzzles';
import { COURSES, FIRST_COURSES, courseOf } from '../lessons/lessons';
import { PuzzleIcon } from './PuzzleIcon';
import { StepList } from './Steps';
import { lastLesson, progress } from './store';

function stateOf(id: PuzzleId, marks: string[]) {
  const course = courseOf(id);
  const left = course.stages.filter((s) => !marks.includes(`${id}/${s.id}`));
  return { course, done: course.stages.length - left.length, total: course.stages.length, next: left[0] ?? course.stages[0], finished: !left.length };
}

/** Situação de um curso: quanto falta e qual é a próxima etapa. */
export const useCourse = (id: PuzzleId) => stateOf(id, progress.use());

/** Curso em andamento mais recente. */
export function useResume(): PuzzleId | null {
  const id = lastLesson.use()?.split('/')[0];
  const marks = progress.use();
  if (!isPuzzleId(id)) return null;
  const now = stateOf(id, marks);
  return now.done > 0 && !now.finished ? id : null;
}

function useStages(id: PuzzleId) {
  const marks = progress.use();
  return courseOf(id).stages.map((s) => ({ title: s.title, done: marks.includes(`${id}/${s.id}`), to: `/aprender/${id}/${s.id}` }));
}

/** O botão diz em que etapa a pessoa vai cair. */
function Start({ id, quiet }: { id: PuzzleId; quiet?: boolean }) {
  const { course, done, next, finished } = useCourse(id);
  const n = course.stages.indexOf(next) + 1;
  return <Link to={`/aprender/${id}/${next.id}`} className={`btn mt-5 self-start ${quiet || finished ? 'btn-quiet' : ''}`}>{!done ? 'Começar pela etapa 1' : finished ? 'Rever a aula' : `Continuar na etapa ${n}`} <ArrowRight size={18} /></Link>;
}

function Bar({ id }: { id: PuzzleId }) {
  const { done, total } = useCourse(id);
  return (
    <>
      <div className="mt-5 h-1 rounded-full bg-fill-2"><div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${(done / total) * 100}%` }} /></div>
      <p className="mt-2 text-sm text-soft">{done ? `${done} de ${total} etapas` : `${total} etapas`}</p>
    </>
  );
}

function First({ id, full }: { id: PuzzleId; full?: boolean }) {
  const { summary } = courseOf(id);
  const stages = useStages(id);
  return (
    <article className="flex flex-col py-8 lg:px-8 lg:first:pl-0 lg:last:pr-0 lg:pt-2">
      <PuzzleIcon id={id} className="size-16" />
      <h3 className="mt-5 text-2xl">{getInfo(id).name}</h3>
      <p className="mt-2 max-w-[42ch] leading-relaxed text-soft lg:min-h-[4.9em] xl:min-h-[3.3em]">{summary}</p>
      <Bar id={id} />
      <Start id={id} />
      {full && <div className="mt-6"><StepList steps={stages} /></div>}
    </article>
  );
}

/** Os três cubos que não pedem nada antes. */
export function CourseBand({ full }: { full?: boolean }) {
  return <div className="grid divide-y divide-line lg:mt-6 lg:grid-cols-3 lg:divide-x lg:divide-y-0">{FIRST_COURSES.map((c) => <First key={c.id} id={c.id} full={full} />)}</div>;
}

function More({ id }: { id: PuzzleId }) {
  const info = getInfo(id);
  const stages = useStages(id);
  return (
    <article className="flex gap-5 border-t border-line py-7">
      <PuzzleIcon id={id} className="size-14 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="flex items-baseline justify-between gap-3 text-xl">{info.name} <span className="text-sm font-normal tracking-normal text-soft">{LEVELS[info.level]}</span></h3>
        <p className="mt-1.5 leading-relaxed text-soft md:min-h-[3.3em]">{courseOf(id).summary}</p>
        <Bar id={id} />
        <details className="group mt-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-soft hover:text-ink [&::-webkit-details-marker]:hidden">Ver as etapas <ChevronDown size={16} className="transition-transform group-open:rotate-180" /></summary>
          <StepList steps={stages} />
        </details>
        <Start id={id} quiet />
      </div>
    </article>
  );
}

export function MoreCourses() {
  return <div className="grid gap-x-14 md:grid-cols-2">{COURSES.slice(FIRST_COURSES.length).map((c) => <More key={c.id} id={c.id} />)}</div>;
}
