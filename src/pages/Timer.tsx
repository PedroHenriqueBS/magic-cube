import { RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Header, useTitle } from '../components/Layout';
import { PuzzleIcon } from '../components/PuzzleIcon';
import { PuzzleTabs } from '../components/PuzzleTabs';
import { TimesChart } from '../components/TimesChart';
import { times } from '../components/store';
import { PUZZLES, getInfo } from '../data/puzzles';
import { averageOf, best, clock, mean, value } from '../data/times';
import type { Solve } from '../data/times';
import type { PuzzleId } from '../engine/puzzle';
import { getPuzzle, isPuzzleId } from '../engine/puzzles';
import { LENGTH } from './Free';

const IDS = PUZZLES.map((p) => p.id);
const HOLD_MS = 300;
/** Nestes, a notação usada aqui não é a das competições: melhor embaralhar à mão. */
const BY_HAND: PuzzleId[] = ['skewb', 'megaminx', 'square-1'];
const NONE: Solve[] = [];

type Phase = 'parado' | 'segurando' | 'pronto' | 'correndo';

function Clock({ id }: { id: PuzzleId }) {
  const puzzle = getPuzzle(id);
  const list = times.use()[id] ?? NONE;
  const byHand = BY_HAND.includes(id);
  const make = useCallback(() => puzzle.scramble(LENGTH[id] ?? 20), [id, puzzle]);
  const [scramble, setScramble] = useState(make);
  const [phase, setPhase] = useState<Phase>('parado');
  const [now, setNow] = useState(0);
  const [removed, setRemoved] = useState<{ solve: Solve; at: number } | null>(null);
  const [many, setMany] = useState(false);
  const began = useRef(0);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const live = useRef<Phase>('parado');
  const mixed = useMemo(() => puzzle.applyAll(puzzle.solved(), scramble), [puzzle, scramble]);
  const text = scramble.map((m) => m.name).join(' ');

  const go = useCallback((p: Phase) => {
    live.current = p;
    setPhase(p);
  }, []);
  const update = useCallback((next: Solve[]) => times.set({ ...times.get(), [id]: next }), [id]);

  const press = useCallback(() => {
    if (live.current === 'correndo') {
      const ms = performance.now() - began.current;
      setNow(ms);
      go('parado');
      update([...(times.get()[id] ?? []), { ms, at: Date.now(), scramble: byHand ? '' : text }]);
      setScramble(make());
      setRemoved(null);
    } else if (live.current === 'parado') {
      go('segurando');
      hold.current = setTimeout(() => go('pronto'), HOLD_MS);
    }
  }, [byHand, go, id, make, text, update]);
  const release = useCallback(() => {
    clearTimeout(hold.current);
    if (live.current === 'pronto') {
      began.current = performance.now();
      setNow(0);
      go('correndo');
    } else if (live.current === 'segurando') go('parado');
  }, [go]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (live.current === 'correndo') {
        e.preventDefault();
        if (!e.repeat) press();
        return;
      }
      if (e.key !== ' ' || (e.target as HTMLElement).closest?.('a, button')) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const up = (e: KeyboardEvent) => e.key === ' ' && release();
    // Depois de um clique com o mouse, o espaço volta a ser do relógio, e não do botão clicado.
    const click = (e: MouseEvent) => e.detail > 0 && (document.activeElement as HTMLElement | null)?.blur();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('click', click);
    return () => {
      window.removeEventListener('click', click);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [press, release]);
  useEffect(() => () => clearTimeout(hold.current), []);
  useEffect(() => {
    if (phase !== 'correndo') return;
    const t = setInterval(() => setNow(performance.now() - began.current), 41);
    return () => clearInterval(t);
  }, [phase]);

  const last = list[list.length - 1];
  const running = phase === 'correndo';
  const quiet = `transition-opacity duration-300 ${phase === 'parado' ? '' : 'pointer-events-none opacity-0'}`;
  const shown = running ? now : phase === 'parado' && last && !removed ? value(last) : 0;
  const stats: [string, number | null][] = [['Melhor', best(list)], ['Média de 5', averageOf(list, 5)], ['Média de 12', averageOf(list, 12)], ['Média geral', mean(list)]];
  const edit = (i: number, penalty: Solve['penalty']) => update(list.map((s, k) => (k === i ? { ...s, penalty: s.penalty === penalty ? undefined : penalty } : s)));
  const recent = list.map((s, i) => ({ s, i })).reverse().slice(0, many ? undefined : 8);

  return (
    <>
      <section className="bg-stage">
        <div className="wrap flex min-h-[calc(100svh-190px)] flex-col">
          <div className={`mx-auto flex max-w-4xl items-center gap-4 pt-8 ${quiet}`}>
            {byHand ? (
              <p className="text-center text-soft">Embaralhe à mão. O texto do embaralhamento existe para os cubos de 2x2 a 7x7, a Pyraminx e o Mirror.</p>
            ) : (
              <>
                <p className={`text-center leading-relaxed font-medium tracking-wide ${scramble.length > 40 ? 'text-base' : 'text-xl sm:text-2xl'}`} aria-label="Embaralhamento">{text}</p>
                <button type="button" className="icon-btn text-soft hover:text-ink" onClick={() => setScramble(make())} aria-label="Outro embaralhamento" title="Outro embaralhamento"><RefreshCw size={18} /></button>
              </>
            )}
          </div>
          <div className="grid flex-1 cursor-pointer touch-none place-content-center justify-items-center py-10 select-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); press(); }} onPointerUp={release} onPointerCancel={release} data-testid="area">
            <p role="timer" className={`text-[clamp(72px,17vw,200px)] leading-none font-medium tracking-tighter tabular-nums transition-colors duration-150 ${phase === 'segurando' ? 'text-soft' : phase === 'pronto' ? 'text-ok' : ''}`}>{clock(shown)}</p>
            <p className={`mt-6 text-center text-soft ${running ? 'opacity-0' : ''}`}>{phase === 'pronto' ? 'Solte para começar' : phase === 'segurando' ? 'Continue segurando' : <><span className="hidden lg:inline">Segure espaço e solte para começar. Qualquer tecla para.</span><span className="lg:hidden">Segure o dedo aqui e solte para começar. Toque para parar.</span></>}</p>
          </div>
          <div className={`flex items-end justify-between gap-6 pb-6 ${quiet}`}>
            <p className="max-w-[34ch] text-sm leading-relaxed text-soft">{byHand ? '' : id === 'pyraminx' ? 'Comece resolvido, com o amarelo na base e o verde na frente. Deve ficar como no desenho.' : id === 'mirror' ? 'Comece resolvido e use os giros de um 3x3.' : 'Comece resolvido, com o amarelo em cima e o verde na frente. Deve ficar como no desenho.'}</p>
            {!byHand && <PuzzleIcon id={id} state={mixed} className="size-24 shrink-0 sm:size-28" />}
          </div>
        </div>
      </section>

      <section className={`wrap py-12 ${quiet}`}>
        {list.length ? (
          <>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-4">
              {stats.map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="mt-1 text-3xl font-medium tracking-tight tabular-nums">{clock(v)}</dd></div>)}
            </dl>
            <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div>
                <h2 className="mb-4 text-xl">Evolução</h2>
                {list.length > 1 ? <TimesChart list={list} /> : <p className="text-soft">O gráfico aparece a partir do segundo tempo.</p>}
              </div>
              <div>
                <h2 className="text-xl">Tempos</h2>
                <ol className="mt-2">
                  {recent.map(({ s, i }) => (
                    <li key={`${s.at}-${i}`} className="flex min-h-12 items-center gap-1 border-b border-line tabular-nums" title={s.scramble || undefined}>
                      <span className="w-10 text-sm text-soft">{i + 1}</span>
                      <span className={`mr-auto text-lg ${value(s) === best(list) ? 'font-semibold' : ''}`}>{clock(value(s))}{s.penalty === '+2' && <span className="text-sm text-soft"> (+2)</span>}</span>
                      {(['+2', 'dnf'] as const).map((p) => <button key={p} type="button" aria-pressed={s.penalty === p} aria-label={p === '+2' ? 'Somar 2 segundos' : 'Marcar como não terminado'} onClick={() => edit(i, p)} className={`min-h-11 min-w-11 cursor-pointer rounded-lg text-sm ${s.penalty === p ? 'font-semibold text-ink' : 'text-soft hover:text-ink'}`}>{p === 'dnf' ? 'DNF' : p}</button>)}
                      <button type="button" className="icon-btn text-soft hover:text-ink" aria-label={`Apagar o tempo ${i + 1}`} title="Apagar" onClick={() => { setRemoved({ solve: s, at: i }); update(list.filter((_, k) => k !== i)); }}><Trash2 size={17} /></button>
                    </li>
                  ))}
                </ol>
                {list.length > 8 && <button type="button" className="link mt-2" onClick={() => setMany(!many)}>{many ? 'Ver só os últimos' : `Ver todos os ${list.length}`}</button>}
              </div>
            </div>
          </>
        ) : (
          <p className="text-soft">O primeiro tempo que você fizer aparece aqui, com o melhor, as médias e o gráfico.</p>
        )}
        {removed && (
          <p role="status" className="mt-4 text-soft">Tempo de {clock(value(removed.solve))} apagado. <button type="button" className="link ml-1 text-ink" onClick={() => { update([...list.slice(0, removed.at), removed.solve, ...list.slice(removed.at)]); setRemoved(null); }}>Desfazer</button></p>
        )}
      </section>
    </>
  );
}

export default function Timer() {
  const { id = '3x3' } = useParams();
  const navigate = useNavigate();
  const known = isPuzzleId(id);
  useTitle(`Cronômetro ${known ? getInfo(id).name : ''} | Cubos`);
  if (!known) return <Navigate to="/cronometro" replace />;
  return (
    <main>
      <h1 className="sr-only">Cronômetro para {getInfo(id).name}</h1>
      <div className="bg-stage">
        <Header />
        <div className="wrap"><PuzzleTabs ids={IDS} value={id} onPick={(p) => void navigate(`/cronometro/${p}`, { replace: true })} className="-mx-3" /></div>
      </div>
      <Clock key={id} id={id} />
    </main>
  );
}
