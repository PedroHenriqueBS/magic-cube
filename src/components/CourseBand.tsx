import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router';
import { getInfo } from '../data/puzzles';
import type { PuzzleId } from '../engine/puzzle';
import { COURSES, getCourse } from '../lessons/lessons';
import { PuzzleIcon } from './PuzzleIcon';
import { Dot } from './PuzzleTabs';
import { lastLesson, progress } from './store';

/** Situação de um curso: quanto falta e qual é a próxima etapa. */
export function useCourse(id: PuzzleId | undefined) {
  const done = progress.use();
  const course = getCourse(id);
  if (!course) return null;
  const left = course.stages.filter((s) => !done.includes(`${course.id}/${s.id}`));
  return { course, done: course.stages.length - left.length, total: course.stages.length, next: left[0] ?? course.stages[0], finished: !left.length };
}

/** Curso em andamento mais recente. */
export function useResume(): PuzzleId | null {
  const id = lastLesson.use()?.split('/')[0];
  const now = useCourse(id as PuzzleId | undefined);
  return now && now.done > 0 && !now.finished ? now.course.id : null;
}

function Course({ id, full }: { id: PuzzleId; full?: boolean }) {
  const { course, done, total, next, finished } = useCourse(id)!;
  const marks = progress.use();
  const info = getInfo(id);
  return (
    <article className="flex flex-col py-8 lg:px-8 lg:first:pl-0 lg:last:pr-0">
      <PuzzleIcon id={id} className="size-16" />
      <h3 className="mt-5 text-2xl">{info.name}</h3>
      <p className="mt-2 max-w-[42ch] leading-relaxed text-soft lg:min-h-[3.3em]">{course.summary}</p>
      <div className="mt-5 h-1 rounded-full bg-fill-2"><div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${(done / total) * 100}%` }} /></div>
      <p className="mt-2 text-sm text-soft">{done ? `${done} de ${total} etapas` : `${total} etapas`}</p>
      {full && (
        <ol className="mt-5">
          {course.stages.map((s) => {
            const ok = marks.includes(`${id}/${s.id}`);
            return (
              <li key={s.id}>
                <Link to={`/aprender/${id}/${s.id}`} className="group flex min-h-11 items-center gap-3 border-b border-line transition-colors hover:border-ink">
                  <span className={ok ? 'text-soft' : ''}>{s.title}</span>
                  {ok ? <Check size={17} className="ml-auto text-soft" aria-label="concluída" /> : <ArrowRight size={16} className="ml-auto opacity-0 transition-opacity group-hover:opacity-100" />}
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      <Link to={`/aprender/${id}/${next.id}`} className="link mt-5 self-start"><Dot id={id} className="size-2.5" />{!done ? 'Começar' : finished ? 'Rever' : `Continuar: ${next.title}`}</Link>
    </article>
  );
}

export function CourseBand({ full }: { full?: boolean }) {
  return <div className="grid divide-y divide-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">{COURSES.map((c) => <Course key={c.id} id={c.id} full={full} />)}</div>;
}
