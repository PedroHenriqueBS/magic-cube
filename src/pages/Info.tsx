import { ArrowRight } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Header, useTitle } from '../components/Layout';
import { PiecesStage } from '../components/PiecesStage';
import { PuzzleCanvas } from '../components/PuzzleCanvas';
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
  const facts: [string, ReactNode][] = [
    ['Surgiu em', info.year],
    ['Criação', info.maker],
    ['Posições', combos < 10n ** 22n ? <span title={exact(combos)}>{spoken(combos)}</span> : <Power id={info.id} />],
    ['Máximo de giros', info.god],
    ['Dificuldade', LEVELS[info.level]],
  ];
  return (
    <main>
      <section className="bg-stage">
        <Header />
        <div className="wrap grid gap-x-14 pb-12 lg:min-h-[calc(100svh-64px)] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <PuzzleCanvas id={info.id} onReady={onReady} label={`${info.name} em 3D, com as peças separadas.`} className="relative h-[44svh] min-h-80 lg:h-auto" />
          <div className="self-center">
            <h1 className="rise text-5xl">{info.name}</h1>
            <p className="rise mt-3 mb-8 max-w-[38ch] text-lg leading-relaxed text-soft" style={{ animationDelay: '50ms' }}>{info.tagline}</p>
            {view && view.puzzle === puzzle && <PiecesStage key={info.id} view={view} puzzle={puzzle} />}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to={course ? `/aprender/${info.id}` : `/livre/${info.id}`} className="btn">{course ? 'Aprender' : 'Brincar'} <ArrowRight size={18} /></Link>
              {course ? <Link to={`/livre/${info.id}`} className="link">Brincar</Link> : <span className="text-soft">Ainda sem aula passo a passo.</span>}
            </div>
          </div>
        </div>
      </section>

      <dl className="wrap grid grid-cols-2 gap-x-8 gap-y-6 border-b border-line py-10 md:grid-cols-5">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-soft">{k}</dt>
            <dd className="mt-1 text-lg leading-snug font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="wrap grid gap-x-16 gap-y-12 py-16 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl">De onde veio</h2>
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed">{info.story}</p>
          <ul className="mt-6 grid max-w-[60ch] gap-3 leading-relaxed text-soft">{info.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
        <div>
          <h2 className="text-2xl">Como se resolve</h2>
          <ol className="mt-4 border-t border-line">
            {info.how.map((h, i) => <li key={h} className="grid grid-cols-[40px_minmax(0,1fr)] border-b border-line py-4 text-lg"><span className="text-soft tabular-nums">{i + 1}</span>{h}</li>)}
          </ol>
        </div>
      </section>

      <Link to={`/cubo/${next.id}`} className="group block bg-stage">
        <span className="wrap flex items-center justify-between py-9 text-2xl font-semibold tracking-tight">A seguir: {next.name} <ArrowRight className="transition-transform group-hover:translate-x-2" /></span>
      </Link>
    </main>
  );
}
