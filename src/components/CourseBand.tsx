import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router';
import { getInfo } from '../data/puzzles';
import { COURSES } from '../lessons/lessons';
import { PuzzleIcon } from './PuzzleIcon';
import { progress } from './store';

/** Três cursos lado a lado, com as etapas marcadas conforme a pessoa avança. */
export function CourseBand() {
  const done = progress.use();
  return (
    <div className="grid lg:grid-cols-3">
      {COURSES.map((c) => {
        const info = getInfo(c.id);
        const finished = c.stages.filter((s) => done.includes(`${c.id}/${s.id}`));
        const next = c.stages.find((s) => !done.includes(`${c.id}/${s.id}`));
        return (
          <article key={c.id} className="flex flex-col px-4 py-8 sm:px-8" style={{ background: info.field }}>
            <div className="flex items-end justify-between gap-4">
              <h3 className="text-5xl font-extrabold tracking-tight">{info.name}</h3>
              <PuzzleIcon id={c.id} className="size-28" />
            </div>
            <p className="mt-3 min-h-[4.5em] max-w-[42ch] text-lg leading-snug">{c.summary}</p>
            <ol className="mt-5 grid gap-0.5">
              {c.stages.map((s) => {
                const ok = done.includes(`${c.id}/${s.id}`);
                return (
                  <li key={s.id}>
                    <Link to={`/aprender/${c.id}/${s.id}`} className="-mx-2 flex min-h-11 items-center gap-3 rounded-xl px-2 font-medium transition-colors hover:bg-white/40">
                      <span className={`grid size-6 place-items-center rounded-[7px] ${ok ? 'bg-ink text-white' : 'bg-white/60'}`}>{ok && <Check size={16} strokeWidth={3.5} />}</span>
                      {s.title}
                    </Link>
                  </li>
                );
              })}
            </ol>
            <div className="mt-auto pt-6">
              <Link to={`/aprender/${c.id}/${(next ?? c.stages[0]).id}`} className="btn">
                {!finished.length ? 'Começar' : next ? 'Continuar' : 'Rever tudo'} <ArrowRight size={20} />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
