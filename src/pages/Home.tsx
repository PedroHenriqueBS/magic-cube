import { ArrowRight } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { CourseBand, useCourse, useResume } from '../components/CourseBand';
import { Header, useTitle } from '../components/Layout';
import { PuzzleCanvas } from '../components/PuzzleCanvas';
import { PuzzleIcon } from '../components/PuzzleIcon';
import { Dot, PuzzleTabs } from '../components/PuzzleTabs';
import { useDemo } from '../components/useDemo';
import { COMBOS, exact, log10, power, spoken, timeToTry } from '../data/combos';
import { PUZZLES, getInfo } from '../data/puzzles';
import type { PuzzleId } from '../engine/puzzle';
import { COURSES } from '../lessons/lessons';
import type { PuzzleView } from '../three/PuzzleView';

const IDS = PUZZLES.map((p) => p.id);

/** Número em potência de dez, com o expoente elevado. */
export function Power({ id }: { id: PuzzleId }) {
  const { base, exp } = power(COMBOS[id]);
  return <>{base} × 10<sup className="text-[0.6em]">{exp}</sup></>;
}

function Hero() {
  const resume = useResume();
  const [id, setId] = useState<PuzzleId>(resume ?? '3x3');
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  useDemo(view, id);
  const info = getInfo(id);
  const course = useCourse(id);
  const going = course.done > 0 && !course.finished;
  const name = `${id === 'pyraminx' ? 'a' : 'o'} ${info.name}`;
  return (
    <section className="flex min-h-[max(100svh,600px)] flex-col bg-stage">
      <Header />
      <div className="wrap grid flex-1 grid-rows-[minmax(280px,1fr)_auto] gap-x-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
        <PuzzleCanvas id={id} onReady={onReady} label={`${info.name} em 3D. Arraste as peças para girar.`} className="relative min-h-0 lg:order-2" />
        <div key={id} className="flex flex-col justify-center pb-6 lg:min-h-[380px] lg:pb-0">
          <h1 className="rise text-[2.6rem] leading-[1.06] sm:text-6xl">{`Resolva ${name}, giro a giro`}</h1>
          {going ? (
            <div className="rise mt-5 max-w-sm" style={{ animationDelay: '60ms' }}>
              <p className="text-lg leading-relaxed">Você parou em <span className="font-medium">{course.next.title}</span>.</p>
              <div className="mt-4 h-1 rounded-full bg-fill-2"><div className="h-full rounded-full bg-ink" style={{ width: `${(course.done / course.total) * 100}%` }} /></div>
              <p className="mt-2 text-sm text-soft">{course.done} de {course.total} etapas</p>
            </div>
          ) : (
            <p className="rise mt-5 max-w-[34ch] text-lg leading-relaxed text-soft" style={{ animationDelay: '60ms' }}>{info.tagline}</p>
          )}
          <div className="rise mt-7 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ animationDelay: '120ms' }}>
            <Link to={`/aprender/${id}/${course.next.id}`} className="btn">{going ? 'Continuar' : course.finished ? 'Rever a aula' : 'Aprender passo a passo'} <ArrowRight size={18} /></Link>
            <Link to={`/cubo/${id}`} className="link">Sobre o cubo</Link>
          </div>
        </div>
      </div>
      <div className="wrap"><div className="border-t border-line"><PuzzleTabs ids={IDS} value={id} onPick={setId} className="-mx-3 py-2 xl:justify-between" /></div></div>
    </section>
  );
}

function InHand() {
  const items = [
    ['/meu-cubo', 'Resolver o meu cubo', 'Informe as cores do cubo que está na sua mão e siga giro a giro até o fim.'],
    ['/cronometro', 'Cronometrar', 'Embaralhamento escrito, média de 5 e a sua evolução.'],
  ];
  return (
    <section className="wrap">
      <div className="grid divide-y divide-line border-b border-line md:grid-cols-2 md:divide-x md:divide-y-0">
      {items.map(([to, title, text]) => (
        <Link key={to} to={to} className="group flex items-start gap-6 py-9 md:px-8 md:first:pl-0 md:last:pr-0">
          <span>
            <span className="block text-xl font-semibold tracking-tight">{title}</span>
            <span className="mt-1.5 block max-w-[40ch] leading-relaxed text-soft">{text}</span>
          </span>
          <ArrowRight size={22} className="mt-0.5 ml-auto shrink-0 transition-transform group-hover:translate-x-1.5" />
        </Link>
      ))}
      </div>
    </section>
  );
}

function Combos() {
  const list = [...PUZZLES].sort((a, b) => log10(COMBOS[a.id]) - log10(COMBOS[b.id]));
  const [id, setId] = useState<PuzzleId>('3x3');
  const info = getInfo(id);
  const n = COMBOS[id];
  const max = log10(COMBOS['7x7']);
  return (
    <section className="bg-stage">
      <div className="wrap grid gap-x-16 gap-y-10 py-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:py-24">
        <div>
          <h2 className="text-3xl">Quantas posições cabem em um cubo</h2>
          <p className="mt-3 max-w-[44ch] leading-relaxed text-soft">As barras contam os zeros. Uma casa a mais já é dez vezes mais posições.</p>
          <div key={id} className="rise mt-10">
            <p className="flex items-center gap-2 text-soft"><Dot id={id} /> {info.name}, testando uma por segundo</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight"><Time text={timeToTry(n)} /></p>
            <p className="mt-2 break-words text-soft tabular-nums">{n < 10n ** 22n ? `${exact(n)} posições` : <><Power id={id} /> posições</>}</p>
          </div>
        </div>
        <div className="self-center">
          {list.map((p) => {
            const on = p.id === id;
            return (
              <button key={p.id} type="button" onClick={() => setId(p.id)} aria-pressed={on} className={`group grid min-h-10 w-full cursor-pointer grid-cols-[84px_minmax(0,1fr)] items-center gap-3 text-left transition-colors hover:text-ink ${on ? 'font-medium' : 'text-soft'}`}>
                {p.name}
                <span className="flex items-center gap-3">
                  <span className="h-2.5 rounded-r-[4px] transition-colors duration-300" style={{ width: `calc((100% - 128px) * ${log10(COMBOS[p.id]) / max})`, background: on ? (p.dark ? '#f0b429' : p.field) : 'color-mix(in srgb, var(--color-soft) 38%, transparent)' }} />
                  <span className="text-sm whitespace-nowrap tabular-nums">{spoken(COMBOS[p.id]) ?? <Power id={p.id} />}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Troca "10^148" por 10 com expoente elevado. */
function Time({ text }: { text: string }) {
  const m = /^(.*10)\^(\d+)(.*)$/.exec(text);
  return m ? <>{m[1]}<sup className="text-[0.55em]">{m[2]}</sup>{m[3]}</> : <>{text}</>;
}

function Gallery() {
  return (
    <section className="wrap py-16 lg:py-24">
      <h2 className="text-3xl">Todos os cubos</h2>
      <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {[...PUZZLES].sort((a, b) => Number(a.year) - Number(b.year)).map((p) => (
          <Link key={p.id} to={`/cubo/${p.id}`} className="group">
            <span className="grid aspect-[4/3] place-items-center rounded-2xl bg-stage"><PuzzleIcon id={p.id} className="w-2/5 transition-transform duration-500 ease-out group-hover:scale-110 group-hover:-rotate-6" /></span>
            <span className="mt-3 flex items-baseline justify-between"><span className="font-medium">{p.name}</span><span className="text-sm text-soft tabular-nums">{p.year}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  useTitle('Cubos: aprenda a resolver em 3D');
  return (
    <main>
      <Hero />
      <InHand />
      <section className="wrap pt-14 pb-10">
        <h2 className="text-3xl">Aulas</h2>
        <p className="mt-3 max-w-[58ch] text-lg leading-relaxed text-soft">Cada aula é dividida em etapas curtas, que você avança uma por uma.</p>
        <CourseBand />
        <Link to="/aprender" className="group flex items-center justify-between border-t border-line py-7 text-xl font-semibold tracking-tight">Ver as {COURSES.length} aulas, do 2x2 ao 7x7 <ArrowRight size={22} className="transition-transform group-hover:translate-x-1.5" /></Link>
      </section>
      <Combos />
      <Gallery />
    </main>
  );
}
