import { ArrowRight } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Header, useTitle } from '../components/Layout';
import { PiecesStage } from '../components/PiecesStage';
import { PuzzleCanvas } from '../components/PuzzleCanvas';
import { PuzzleIcon } from '../components/PuzzleIcon';
import { COMBOS, exact, spoken } from '../data/combos';
import { LEVELS, PUZZLES, getInfo } from '../data/puzzles';
import { getPuzzle, isPuzzleId } from '../engine/puzzles';
import { getCourse } from '../lessons/lessons';
import type { PuzzleView } from '../three/PuzzleView';
import { Power } from './Home';

export default function Info() {
  const { id } = useParams();
  const known = isPuzzleId(id);
  const info = getInfo(known ? id : '3x3');
  const puzzle = getPuzzle(info.id);
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  useTitle(`${info.name} | Cubos`);
  if (!known) return <Navigate to="/" replace />;
  const course = getCourse(info.id);
  const next = PUZZLES[(PUZZLES.indexOf(info) + 1) % PUZZLES.length];
  const combos = COMBOS[info.id];
  const facts: [string, React.ReactNode][] = [
    ['Surgiu em', info.year],
    ['Criação', info.maker],
    ['Posições', spoken(combos) ?? <Power id={info.id} />],
    ['Máximo de giros para resolver', info.god],
    ['Dificuldade', LEVELS[info.level]],
  ];
  return (
    <main>
      <section className={`transition-colors duration-700 ${info.dark ? 'on-dark text-white' : ''}`} style={{ background: info.field }}>
        <Header dark={info.dark} />
        <div className="mx-auto grid max-w-[1400px] gap-x-10 px-4 pb-10 sm:px-6 lg:min-h-[calc(100svh-68px)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pb-14">
          <PuzzleCanvas id={info.id} onReady={onReady} label={`${info.name} em 3D, com as peças separadas.`} className="relative h-[46svh] min-h-80 lg:h-auto" />
          <div className="self-center">
            <h1 className="rise leading-[0.9] font-extrabold tracking-[-0.04em]" style={{ fontSize: info.name.length <= 3 ? 'clamp(72px, 10vw, 144px)' : 'clamp(48px, 6vw, 88px)' }}>{info.name}</h1>
            <p className="rise mt-3 mb-6 max-w-[32ch] text-xl leading-snug font-medium" style={{ animationDelay: '60ms' }}>{info.tagline}</p>
            {view && view.puzzle === puzzle && <PiecesStage key={info.id} view={view} puzzle={puzzle} />}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1400px] gap-x-16 gap-y-12 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-24">
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight">De onde veio</h2>
          <p className="mt-4 max-w-[62ch] text-xl leading-relaxed">{info.story}</p>
          <h2 className="mt-12 text-3xl font-extrabold tracking-tight">Vale saber</h2>
          <ul className="mt-4 grid max-w-[62ch] gap-3 text-lg leading-relaxed">
            {info.facts.map((f) => (
              <li key={f} className="grid grid-cols-[18px_minmax(0,1fr)] gap-3"><span className="mt-2 size-3.5 rounded-[4px]" style={{ background: info.dark ? '#f0b429' : info.field }} />{f}</li>
            ))}
          </ul>
        </div>
        <dl className="self-start">
          {facts.map(([k, v]) => (
            <div key={k} className="border-b border-line py-4 first:pt-0">
              <dt className="text-soft">{k}</dt>
              <dd className="text-2xl leading-tight font-bold">{v}</dd>
              {k === 'Posições' && combos < 10n ** 22n && <dd className="mt-1 break-words text-soft">{exact(combos)}</dd>}
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-ink text-white">
        <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="text-4xl font-extrabold tracking-tight">O caminho para resolver</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {info.how.map((h, i) => (
              <li key={h} className="rounded-3xl bg-white/10 p-5 text-xl leading-snug font-semibold">
                <span className="mb-6 grid size-10 place-items-center rounded-xl text-lg font-extrabold text-ink" style={{ background: info.dark ? '#f0b429' : info.field }}>{i + 1}</span>
                {h}
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            {course && <Link to={`/aprender/${info.id}`} className="btn btn-hint">Aprender passo a passo <ArrowRight size={20} /></Link>}
            <Link to={`/livre/${info.id}`} className="btn btn-light">Embaralhar e brincar</Link>
            {!course && <p className="text-white/75">A aula passo a passo deste ainda não está pronta.</p>}
          </div>
        </div>
      </section>

      <Link to={`/cubo/${next.id}`} className={`group block ${next.dark ? 'text-white' : ''}`} style={{ background: next.field }}>
        <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-4 py-10 sm:px-6">
          <PuzzleIcon id={next.id} className="size-24 shrink-0 transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110 sm:size-32" />
          <span className="text-3xl font-extrabold tracking-tight sm:text-5xl">A seguir: {next.name}</span>
          <ArrowRight size={40} className="ml-auto shrink-0 transition-transform duration-300 group-hover:translate-x-3" />
        </div>
      </Link>
    </main>
  );
}
