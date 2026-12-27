import { ArrowRight, Redo2, RotateCcw, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { Menu, SoundOption } from '../components/Menu';
import { PuzzleTabs } from '../components/PuzzleTabs';
import { Workspace } from '../components/Workspace';
import { bests } from '../components/store';
import { PUZZLES, getInfo } from '../data/puzzles';
import { clock } from '../data/times';
import type { Move, PuzzleId } from '../engine/puzzle';
import { getPuzzle, isPuzzleId } from '../engine/puzzles';
import { canSolve } from '../engine/solver';
import type { PuzzleView } from '../three/PuzzleView';

const IDS = PUZZLES.map((p) => p.id);
export const LENGTH: Partial<Record<PuzzleId, number>> = { '2x2': 11, '3x3': 22, '4x4': 40, '5x5': 50, '6x6': 60, '7x7': 70, pyraminx: 12, skewb: 11, megaminx: 60, 'square-1': 24, mirror: 22 };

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
  const status = { livre: 'Embaralhe para cronometrar', embaralhando: 'Embaralhando', pronto: 'O tempo começa no seu primeiro giro', valendo: 'Valendo', fim: record ? 'Resolvido, e é o seu recorde' : 'Resolvido' }[phase];
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl">{info.name}</h1>
        <Menu>
          <SoundOption />
          <Link to={`/cubo/${id}`} className="flex min-h-11 items-center rounded-xl px-3 hover:bg-fill">Sobre este cubo</Link>
        </Menu>
      </div>
      <div className="mt-8">
        <p aria-live="polite" className="text-soft">{status}</p>
        <p className={`mt-1 text-6xl font-medium tracking-tight tabular-nums transition-colors ${timing ? '' : 'text-soft/50'}`}>{clock(timing ? time : 0)}</p>
        <p className="mt-2 text-sm text-soft tabular-nums">{past.length} {past.length === 1 ? 'giro' : 'giros'}{best !== undefined && <span>, recorde {clock(best)}</span>}</p>
      </div>
      <div className="mt-7 flex items-center gap-1">
        <button type="button" className="btn mr-2 flex-1" onClick={() => void scramble()} disabled={locked}>Embaralhar</button>
        <button type="button" className="icon-btn" onClick={undo} disabled={!past.length || locked} aria-label="Desfazer" title="Desfazer (Ctrl+Z)"><Undo2 size={19} /></button>
        <button type="button" className="icon-btn" onClick={redo} disabled={!future.length || locked} aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)"><Redo2 size={19} /></button>
        <button type="button" className="icon-btn" onClick={reset} disabled={locked} aria-label="Zerar" title="Zerar"><RotateCcw size={18} /></button>
      </div>
      {canSolve(id) && (
        <button type="button" className="btn btn-quiet mt-2 w-full" disabled={locked} onClick={() => { view.flush(); void navigate(`/resolver/${id}`, { state: { state: [...view.state] } }); }}>Ensinar a resolver daqui <ArrowRight size={18} /></button>
      )}
      {id === 'square-1' && (
        <p key={stuck} className={`mt-6 leading-relaxed ${stuck ? 'wiggle text-warn' : 'text-soft'}`}>{stuck ? 'Travou: há uma peça atravessando o corte. Gire o topo ou a base até abrir caminho.' : 'Arraste o topo ou a base para girar de 30 em 30 graus. Arraste a metade direita para cima ou para baixo para virar a barra.'}</p>
      )}
      {pad.length > 0 && id !== 'skewb' && (
        <details className="mt-6 border-t border-line pt-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-soft hover:text-ink">Girar por botões{pad.every((k) => k.length === 1) ? ' ou teclado' : ''}</summary>
          <div className="mt-2 grid grid-cols-6 gap-1.5">
            {pad.flatMap((n) => [n, `${n}'`]).map((n) => <button key={n} type="button" className="chip text-base" disabled={locked} onClick={() => turn(puzzle.parse(n)[0])}>{n}</button>)}
          </div>
          {pad.every((k) => k.length === 1) && <p className="mt-3 text-sm text-soft">No teclado, a letra gira no sentido horário e Shift com a letra inverte.</p>}
        </details>
      )}
    </div>
  );
}

export default function Free() {
  const { id = '3x3' } = useParams();
  const navigate = useNavigate();
  const known = isPuzzleId(id);
  const puzzleId = known ? id : '3x3';
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => setView(v), []);
  useTitle(`${getInfo(puzzleId).name} livre | Cubos`);
  if (!known) return <Navigate to="/livre" replace />;
  return (
    <Workspace id={puzzleId} view={view} onReady={onReady} label={`${getInfo(puzzleId).name} em 3D. Arraste as peças para girar.`} note="Arraste uma peça para girar" top={<PuzzleTabs ids={IDS} value={puzzleId} onPick={(p) => void navigate(`/livre/${p}`, { replace: true })} className="shrink-0 px-1 sm:px-5" />}>
      {view && <Panel key={puzzleId} view={view} id={puzzleId} />}
    </Workspace>
  );
}
