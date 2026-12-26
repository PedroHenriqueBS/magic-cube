import { ArrowRight, ChevronLeft, ChevronRight, Hand } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { CourseBand } from '../components/CourseBand';
import { Header, useTitle } from '../components/Layout';
import { PuzzleCanvas } from '../components/PuzzleCanvas';
import { PuzzleIcon } from '../components/PuzzleIcon';
import { useDemo } from '../components/useDemo';
import { COMBOS, exact, log10, power, spoken, timeToTry } from '../data/combos';
import { LEVELS, PUZZLES, getInfo } from '../data/puzzles';
import type { PuzzleId } from '../engine/puzzle';
import { getCourse } from '../lessons/lessons';
import type { PuzzleView } from '../three/PuzzleView';

/** Número em potência de dez, com o expoente elevado. */
export function Power({ id }: { id: PuzzleId }) {
  const { base, exp } = power(COMBOS[id]);
  return <>{base} × 10<sup className="text-[0.6em]">{exp}</sup></>;
}

function Showcase() {
  const [id, setId] = useState<PuzzleId>('3x3');
  const [view, setView] = useState<PuzzleView | null>(null);
  const [touched, setTouched] = useState(false);
  const shelf = useRef<HTMLDivElement>(null);
  const info = getInfo(id);
  const course = getCourse(id);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  useDemo(view, id);

  const step = useCallback((d: number) => {
    setId((now) => PUZZLES[(PUZZLES.findIndex((p) => p.id === now) + d + PUZZLES.length) % PUZZLES.length].id);
  }, []);

  useEffect(() => {
    const row = shelf.current;
    const el = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && el) row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
  }, [id]);

  const short = info.name.length <= 3;
  return (
    <section
      className={`relative flex min-h-[max(100svh,660px)] flex-col overflow-hidden transition-colors duration-700 ${info.dark ? 'on-dark text-white' : ''}`}
      style={{ background: info.field }}
    >
      <Header dark={info.dark} />
      <div className="relative mx-auto grid w-full max-w-[1400px] flex-1 grid-rows-[minmax(300px,1fr)_auto] px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1">
        <div className="relative order-1 lg:order-2" onPointerDown={() => setTouched(true)}>
          <PuzzleCanvas id={id} onReady={onReady} label={`${info.name} em 3D. Arraste as peças para girar.`} className="absolute inset-x-0 top-0 bottom-8 lg:bottom-0 lg:-left-16" />
          <button type="button" className="icon-btn absolute top-1/2 left-0 lg:hidden" onClick={() => step(-1)} aria-label="Cubo anterior"><ChevronLeft /></button>
          <button type="button" className="icon-btn absolute top-1/2 right-0 lg:hidden" onClick={() => step(1)} aria-label="Próximo cubo"><ChevronRight /></button>
          <p className={`pointer-events-none absolute inset-x-0 bottom-1 flex items-center justify-center gap-2 text-sm font-medium transition-opacity duration-500 lg:bottom-6 ${touched ? 'opacity-0' : ''}`}>
            <Hand size={18} /> <span>Arraste uma peça para girar<span className="hidden sm:inline">. Arraste o fundo para olhar em volta</span></span>
          </p>
        </div>
        <div key={id} className="order-2 flex flex-col justify-center pt-3 pb-4 lg:order-1 lg:pb-10">
          <h1 className="rise leading-[0.86] font-extrabold tracking-[-0.045em]" style={{ fontSize: short ? 'clamp(76px, 15vw, 224px)' : 'clamp(52px, 7.4vw, 112px)' }}>{info.name}</h1>
          <p className="rise mt-4 max-w-[30ch] text-xl leading-snug font-medium sm:text-2xl" style={{ animationDelay: '70ms' }}>{info.tagline}</p>
          <div className="rise mt-6 flex flex-wrap gap-3" style={{ animationDelay: '140ms' }}>
            {course ? (
              <Link to={`/aprender/${id}`} className={`btn ${info.dark ? 'btn-light' : ''}`}>Aprender passo a passo <ArrowRight size={20} /></Link>
            ) : (
              <Link to={`/livre/${id}`} className={`btn ${info.dark ? 'btn-light' : ''}`}>Embaralhar e brincar <ArrowRight size={20} /></Link>
            )}
            <Link to={`/cubo/${id}`} className="btn btn-light">Saber mais</Link>
          </div>
        </div>
      </div>
      <div ref={shelf} className="no-bar relative z-10 mx-auto flex w-full max-w-[1400px] gap-1 overflow-x-auto px-4 pt-1 pb-4 sm:px-6 xl:justify-between" role="group" aria-label="Escolha um cubo">
        {PUZZLES.map((p) => (
          <button
            key={p.id} type="button" onClick={() => setId(p.id)} aria-pressed={p.id === id}
            className={`group grid w-24 shrink-0 cursor-pointer justify-items-center gap-1 rounded-2xl px-2 pt-2.5 pb-2 text-[15px] font-medium transition-colors duration-300 ${p.id === id ? 'bg-white text-ink' : info.dark ? 'hover:bg-white/15' : 'hover:bg-white/35'}`}
          >
            <PuzzleIcon id={p.id} className={`size-13 transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6 ${p.id === id ? 'scale-110' : ''}`} />
            {p.name}
          </button>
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
    <section className="bg-ink text-white">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-24">
        <div>
          <h2 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">Quantas posições cabem em um cubo?</h2>
          <p className="mt-4 max-w-[46ch] text-lg text-white/75">Cada barra conta os zeros, não o valor. Um passo a mais já é dez vezes mais posições. Toque em um cubo para comparar.</p>
          <div key={id} className="rise mt-10">
            <p className="text-lg text-white/75">Testando uma posição por segundo, o {info.name} levaria</p>
            <p className="mt-1 text-4xl leading-tight font-extrabold sm:text-5xl" style={{ color: info.dark ? '#f0b429' : info.field }}>
              <Time text={timeToTry(n)} />
            </p>
            <p className="mt-4 text-lg break-words text-white/75">{n < 10n ** 22n ? `${exact(n)} posições` : <><Power id={id} /> posições</>}</p>
          </div>
        </div>
        <div className="grid gap-1.5 self-center">
          {list.map((p) => {
            const w = (log10(COMBOS[p.id]) / max) * 100;
            const color = p.dark ? '#f0b429' : p.field;
            return (
              <button key={p.id} type="button" onClick={() => setId(p.id)} aria-pressed={p.id === id} className="group grid min-h-11 cursor-pointer grid-cols-[84px_minmax(0,1fr)] items-center gap-3 rounded-lg text-left font-medium">
                <span className={p.id === id ? '' : 'text-white/75'}>{p.name}</span>
                <span className="flex items-center gap-3">
                  <span className="h-7 origin-left rounded-lg transition-[transform,opacity] duration-300 group-hover:scale-y-115" style={{ width: `calc((100% - 92px) * ${w / 100})`, background: color, opacity: p.id === id ? 1 : 0.55 } as CSSProperties} />
                  <span className="text-sm whitespace-nowrap text-white/75">{spoken(COMBOS[p.id])?.replace(/ .*/, (s) => s.replace('quintilhões', 'quint.').replace('trilhões', 'tri').replace('bilhões', 'bi').replace('milhões', 'mi')) ?? <Power id={p.id} />}</span>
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
    <section>
      <div className="mx-auto max-w-[1400px] px-4 pt-16 pb-8 sm:px-6 lg:pt-24">
        <h2 className="max-w-[18ch] text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">Meio século de cubos, do primeiro ao mais estranho</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {[...PUZZLES].sort((a, b) => Number(a.year) - Number(b.year)).map((p) => (
          <Link key={p.id} to={`/cubo/${p.id}`} className={`group flex flex-col p-4 sm:p-6 ${p.dark ? 'text-white' : ''}`} style={{ background: p.field }}>
            <PuzzleIcon id={p.id} className="mx-auto my-3 w-3/5 max-w-40 transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-110 group-hover:-rotate-12" />
            <span className="mt-auto text-2xl font-extrabold tracking-tight">{p.name}</span>
            <span className="font-medium">{p.year}. {LEVELS[p.level]}.</span>
          </Link>
        ))}
        <Link to="/livre" className="group flex flex-col justify-end bg-white p-4 sm:p-6">
          <span className="text-2xl leading-tight font-extrabold tracking-tight">Brincar com qualquer um deles</span>
          <span className="mt-1 inline-flex items-center gap-1.5 font-medium">Cubo livre <ArrowRight size={18} className="transition-transform group-hover:translate-x-1.5" /></span>
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  useTitle('Cubos: aprenda a resolver em 3D');
  return (
    <main>
      <Showcase />
      <section>
        <div className="mx-auto max-w-[1400px] px-4 pt-16 pb-8 sm:px-6 lg:pt-24">
          <h2 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">Comece por um destes três</h2>
          <p className="mt-3 max-w-[60ch] text-lg text-soft">Cada aula mostra o giro, espera você fazer e avisa se saiu errado. O progresso fica guardado neste navegador.</p>
        </div>
        <CourseBand />
      </section>
      <Combos />
      <Gallery />
    </main>
  );
}
