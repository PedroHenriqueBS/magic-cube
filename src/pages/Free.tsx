import { GraduationCap, Redo2, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { PuzzleIcon } from '../components/PuzzleIcon';
import { Workspace } from '../components/Workspace';
import { bests } from '../components/store';
import { PUZZLES, getInfo } from '../data/puzzles';
import type { Move, PuzzleId } from '../engine/puzzle';
import { getPuzzle, isPuzzleId } from '../engine/puzzles';
import { canSolve } from '../engine/solver';
import type { PuzzleView } from '../three/PuzzleView';

const LENGTH: Partial<Record<PuzzleId, number>> = { '2x2': 11, '3x3': 22, '4x4': 40, '5x5': 50, '6x6': 60, '7x7': 70, pyraminx: 12, skewb: 11, megaminx: 60, 'square-1': 24, mirror: 22 };

export const clock = (ms: number) => {
  const s = ms / 1000;
  const m = Math.floor(s / 60);
  return `${m ? `${m}:` : ''}${(s % 60).toFixed(2).padStart(m ? 5 : 4, '0')}`.replace('.', ',');
};

type Phase = 'livre' | 'embaralhando' | 'pronto' | 'valendo' | 'fim';

function Panel({ view, id }: { view: PuzzleView; id: PuzzleId }) {
  const puzzle = getPuzzle(id);
  const info = getInfo(id);
  const navigate = useNavigate();
  const best = bests.use()[id];
  const [past, setPast] = useState<Move[]>([]);
  const [future, setFuture] = useState<Move[]>([]);
  const [phase, setPhase] = useState<Phase>('livre');
  const [time, setTime] = useState(0);
  const [record, setRecord] = useState(false);
  const [stuck, setStuck] = useState(0);
  const began = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (phase !== 'valendo') return;
    const t = setInterval(() => setTime(performance.now() - began.current), 47);
    return () => clearInterval(t);
  }, [phase]);

  /** Contabiliza um giro já feito na tela. */
  const played = useCallback((m: Move) => {
    setStuck(0);
    setPast((p) => [...p, m]);
    setFuture([]);
    const now = performance.now();
    if (phase === 'pronto') {
      began.current = now;
      setPhase('valendo');
    }
    if ((phase === 'valendo' || phase === 'pronto') && puzzle.isSolved(view.state)) {
      const ms = now - began.current;
      setTime(ms);
      setPhase('fim');
      view.celebrate();
      const old = bests.get()[id];
      setRecord(old === undefined || ms < old);
      if (old === undefined || ms < old) bests.set({ ...bests.get(), [id]: ms });
    }
  }, [id, phase, puzzle, view]);

  const locked = phase === 'embaralhando';
  useEffect(() => {
    view.interactive = !locked;
    view.events = { onMove: played, onReject: (m) => m === null && setStuck((n) => n + 1) };
    return () => {
      view.events = {};
    };
  }, [view, played, locked]);

  const turn = useCallback((m: Move) => {
    if (locked) return;
    view.flush();
    if (puzzle.blocked(view.state, m)) {
      view.nudge();
      setStuck((n) => n + 1);
      return;
    }
    void view.turn(m, 220).then(() => alive.current && played(m));
  }, [locked, played, puzzle, view]);

  const undo = useCallback(() => {
    const m = past[past.length - 1];
    if (!m || locked) return;
    view.flush();
    void view.turn(puzzle.invert(m), 200);
    setPast(past.slice(0, -1));
    setFuture([m, ...future]);
  }, [future, locked, past, puzzle, view]);

  const redo = useCallback(() => {
    const [m, ...rest] = future;
    if (!m || locked) return;
    view.flush();
    void view.turn(m, 200);
    setPast([...past, m]);
    setFuture(rest);
  }, [future, locked, past, view]);

  const reset = () => {
    view.jump(puzzle.solved());
    setPast([]);
    setFuture([]);
    setPhase('livre');
    setTime(0);
    setStuck(0);
  };

  const scramble = async () => {
    reset();
    setPhase('embaralhando');
    const moves = puzzle.scramble(LENGTH[id] ?? 20);
    const ms = Math.max(45, Math.min(150, 2600 / moves.length));
    for (const m of moves) {
      await view.turn(m, ms);
      if (!alive.current) return;
    }
    setPhase('pronto');
  };

  // Teclado: a letra gira, Shift inverte.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.ctrlKey || e.metaKey) return;
      const letter = e.key.length === 1 ? e.key.toUpperCase() : '';
      const move = puzzle.spec.named[letter];
      if (!move) return;
      turn(puzzle.parse(`${letter}${e.shiftKey ? "'" : ''}`)[0]);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [puzzle, redo, turn, undo]);

  const pad = Object.keys(puzzle.spec.named).filter((n) => /^[A-Z]{1,3}$/.test(n) && n.length < 4);
  const timing = phase === 'valendo' || phase === 'fim' || phase === 'pronto';
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-4xl leading-none font-extrabold tracking-tight">{info.name}</h1>
        <Link to={`/cubo/${id}`} className="font-semibold underline underline-offset-4">Sobre este cubo</Link>
      </div>
      <div className="mt-6 flex items-end justify-between gap-4 rounded-3xl bg-ink px-5 py-4 text-white">
        <div>
          <p className="text-white/75">{phase === 'embaralhando' ? 'Embaralhando' : phase === 'pronto' ? 'O tempo começa no seu primeiro giro' : phase === 'fim' ? (record ? 'Seu novo recorde!' : 'Resolvido!') : phase === 'valendo' ? 'Valendo' : 'Embaralhe para cronometrar'}</p>
          <p className={`text-6xl leading-none font-extrabold tracking-tight tabular-nums ${phase === 'fim' ? 'pop' : ''} ${timing ? '' : 'text-white/40'}`}>{clock(timing ? time : 0)}</p>
        </div>
        <div className="shrink-0 text-right text-white/75 tabular-nums">
          <p>{past.length} {past.length === 1 ? 'giro' : 'giros'}</p>
          {best !== undefined && <p>Recorde {clock(best)}</p>}
        </div>
      </div>
      <button type="button" className="btn btn-hint mt-4 min-h-14 w-full text-lg" onClick={() => void scramble()} disabled={locked}><Shuffle size={22} /> Embaralhar</button>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button type="button" className="btn btn-light px-2 [--btn:#f0eff4]" onClick={undo} disabled={!past.length || locked}><Undo2 size={19} /> Desfazer</button>
        <button type="button" className="btn btn-light px-2 [--btn:#f0eff4]" onClick={redo} disabled={!future.length || locked}><Redo2 size={19} /> Refazer</button>
        <button type="button" className="btn btn-light px-2 [--btn:#f0eff4]" onClick={reset} disabled={locked}><RotateCcw size={18} /> Zerar</button>
      </div>
      {canSolve(id) && (
        <button type="button" className="btn mt-3 w-full" disabled={locked} onClick={() => { view.flush(); void navigate(`/resolver/${id}`, { state: { state: [...view.state] } }); }}>
          <GraduationCap size={22} /> Me ensine a resolver daqui
        </button>
      )}
      {id === 'square-1' && (
        <p key={stuck} className={`mt-5 rounded-2xl p-4 ${stuck ? 'wiggle bg-[#ffe0ee]' : 'bg-[#f0eff4]'}`}>{stuck ? 'Travou: há uma peça atravessando o corte. Gire o topo ou a base até abrir caminho.' : 'Arraste o topo ou a base para girar de 30 em 30 graus. Arraste a metade direita para cima ou para baixo para virar a barra.'}</p>
      )}
      {pad.length > 0 && id !== 'skewb' && (
        <details className="mt-5" open={pad.length <= 9}>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Girar por botões{pad.every((k) => k.length === 1) ? ' ou pelo teclado' : ''}</summary>
          <div className="mt-1 grid grid-cols-6 gap-2">
            {pad.flatMap((n) => [n, `${n}'`]).map((n) => <button key={n} type="button" className="chip w-full text-base" disabled={locked} onClick={() => turn(puzzle.parse(n)[0])}>{n}</button>)}
          </div>
          {pad.every((k) => k.length === 1) && <p className="mt-3 text-soft">No teclado, a letra gira no sentido horário e Shift com a letra inverte.</p>}
        </details>
      )}
      <div className="mt-auto pt-6">
        <p className="mb-2 font-semibold">Trocar de cubo</p>
        <div className="grid grid-cols-6 gap-1">
          {PUZZLES.map((p) => (
            <Link key={p.id} to={`/livre/${p.id}`} replace aria-label={p.name} title={p.name} aria-current={p.id === id ? 'page' : undefined} className={`grid aspect-square place-items-center rounded-xl transition-colors ${p.id === id ? '' : 'hover:bg-[#f0eff4]'}`} style={p.id === id ? { background: p.field } : undefined}>
              <PuzzleIcon id={p.id} className="size-4/5" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Free() {
  const { id = '3x3' } = useParams();
  const known = isPuzzleId(id);
  const puzzleId = known ? id : '3x3';
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  useTitle(`${getInfo(puzzleId).name} livre | Cubos`);
  if (!known) return <Navigate to="/livre" replace />;
  return (
    <Workspace id={puzzleId} view={view} onReady={onReady} label={`${getInfo(puzzleId).name} em 3D. Arraste as peças para girar.`}>
      {view && <Panel key={puzzleId} view={view} id={puzzleId} />}
    </Workspace>
  );
}
