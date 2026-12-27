import { ArrowRight, Delete } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useTitle } from '../components/Layout';
import { PuzzleTabs } from '../components/PuzzleTabs';
import { Workspace } from '../components/Workspace';
import { drafts } from '../components/store';
import { getInfo } from '../data/puzzles';
import { blank, colorsOf, faceNets, readColors } from '../engine/colors';
import type { Colors, FaceNet } from '../engine/colors';
import type { Puzzle, PuzzleId } from '../engine/puzzle';
import { COLOR_NAME, getPuzzle } from '../engine/puzzles';
import { canSolve } from '../engine/solver';
import type { PuzzleView } from '../three/PuzzleView';

const IDS: PuzzleId[] = ['2x2', '3x3', 'pyraminx'];
const EMPTY = '#74747f';
const HOLD: Partial<Record<PuzzleId, string>> = {
  '2x2': 'Escolha uma posição e não mude: o 2x2 não tem centro para servir de guia.',
  '3x3': 'Segure com o centro amarelo em cima e o verde na frente.',
  pyraminx: 'Segure com a ponta sem amarelo para cima.',
};

function Net({ net, colors, puzzle, cursor, bad, onPick, small }: { net: FaceNet; colors: Colors; puzzle: Puzzle; cursor?: number; bad: number[]; onPick?: (id: number) => void; small?: boolean }) {
  const all = net.cells.flatMap((c) => c.pts);
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const pad = 0.07;
  return (
    <svg viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} className="block size-full">
      {net.cells.map((c, i) => {
        const mid = [0, 1].map((k) => c.pts.reduce((s, p) => s + p[k], 0) / c.pts.length);
        // Encolhe o contorno em direção ao centro, para sobrar um vão entre os adesivos.
        const pts = c.pts.map((p) => p.map((v, k) => (mid[k] + (v - mid[k]) * 0.86).toFixed(3)).join(',')).join(' ');
        const color = colors[c.id];
        const mark = bad.includes(c.id) ? 'var(--color-warn)' : c.id === cursor ? 'var(--color-hint)' : 'var(--color-line)';
        const strong = bad.includes(c.id) || c.id === cursor;
        return (
          <polygon key={c.id} points={pts} strokeLinejoin="round" strokeWidth={strong ? 0.07 : 0.03} stroke={mark} fill={color === null ? 'var(--color-fill)' : puzzle.spec.colors[color]}
            {...(small || !onPick || c.fixed ? {} : { onClick: () => onPick(c.id), role: 'button', 'aria-label': `Adesivo ${i + 1}: ${color === null ? 'vazio' : COLOR_NAME[puzzle.spec.colors[color]]}`, className: 'cursor-pointer' })} />
        );
      })}
    </svg>
  );
}

function Editor({ view, puzzle }: { view: PuzzleView; puzzle: Puzzle }) {
  const navigate = useNavigate();
  const nets = useMemo(() => faceNets(puzzle), [puzzle]);
  const order = useMemo(() => nets.flatMap((n) => n.cells.filter((c) => !c.fixed).map((c) => c.id)), [nets]);
  const saved = drafts.use()[puzzle.id];
  const colors = useMemo(() => (saved?.length === blank(puzzle).length ? saved : blank(puzzle)), [saved, puzzle]);
  const [cursor, setCursor] = useState(() => order.find((id) => colors[id] === null) ?? order[0]);
  const face = nets.findIndex((n) => n.cells.some((c) => c.id === cursor));
  const net = nets[face];
  const reading = useMemo(() => readColors(puzzle, colors), [puzzle, colors]);
  const bad = useMemo(() => (reading.ok ? [] : reading.cells), [reading]);
  const each = colors.length / nets.length;
  const save = useCallback((next: Colors) => drafts.set({ ...drafts.get(), [puzzle.id]: next }), [puzzle]);

  const put = useCallback((color: number | null) => {
    const next = [...colors];
    next[cursor] = color;
    save(next);
    const at = order.indexOf(cursor);
    // Segue para o próximo vazio; se não houver, para o próximo da leitura.
    if (color !== null) setCursor([...order.slice(at + 1), ...order].find((id) => next[id] === null) ?? order[Math.min(at + 1, order.length - 1)]);
  }, [colors, cursor, order, save]);

  const back = useCallback(() => {
    const at = order.indexOf(cursor);
    const target = colors[cursor] !== null || !at ? cursor : order[at - 1];
    const next = [...colors];
    next[target] = null;
    save(next);
    setCursor(target);
  }, [colors, cursor, order, save]);

  // O modelo 3D mostra as cores informadas e se vira para a face atual.
  useEffect(() => {
    view.jump(puzzle.solved());
    view.interactive = false;
    return () => {
      view.interactive = true;
      view.events = {};
    };
  }, [view, puzzle]);
  useEffect(() => {
    const first: number[] = [];
    puzzle.pieces.reduce((n, p) => (first.push(n), n + p.stickers.length), 0);
    view.recolor((piece, sticker) => {
      const id = first[piece] + sticker;
      const c = colors[id];
      return c !== null ? puzzle.spec.colors[c] : id === cursor ? '#ff1f8f' : EMPTY;
    });
    view.events = {
      onTap: (piece, f) => {
        const k = puzzle.pieces[piece].stickers.findIndex((s) => s.face === f);
        if (k >= 0 && order.includes(first[piece] + k)) setCursor(first[piece] + k);
      },
    };
  }, [view, puzzle, colors, cursor, order]);
  useEffect(() => {
    const [x, y, z] = net.normal;
    if (Math.abs(y) > 0.9) view.lookAt(0, y > 0 ? 1.15 : -1.15);
    else view.lookAt(Math.atan2(x, z) + 0.28, puzzle.id === 'pyraminx' ? 0.3 : 0.32);
  }, [view, net, puzzle]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key) - 1;
      if (e.key !== ' ' && n >= 0 && n < nets.length) put(n);
      else if (e.key === 'Backspace') back();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [put, back, nets.length]);

  const example = () => save(colorsOf(puzzle, puzzle.applyAll(puzzle.solved(), puzzle.scramble(18))));
  const clear = () => {
    save(blank(puzzle));
    setCursor(order[0]);
  };
  const filled = order.filter((id) => colors[id] !== null).length;
  return (
    // Clique com o mouse não deixa contorno de foco: na paleta, ele pareceria a cor escolhida.
    <div className="flex min-h-full flex-col" onClick={(e) => e.detail > 0 && (document.activeElement as HTMLElement | null)?.blur()}>
      <h1 className="text-3xl">Resolver o meu cubo</h1>
      <p className="mt-3 leading-relaxed text-soft">{HOLD[puzzle.id]}</p>

      <div className="mt-6 flex items-start gap-5 border-t border-line pt-6">
        <div className="w-36 shrink-0 sm:w-44"><Net net={net} colors={colors} puzzle={puzzle} cursor={cursor} bad={bad} onPick={setCursor} /></div>
        <div className="min-w-0">
          <p className="text-xl font-semibold tracking-tight">{net.name}</p>
          <p className="mt-1.5 leading-relaxed text-soft">{puzzle.id === '2x2' && face === 0 ? 'Comece pelo lado virado para você.' : net.hint}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Cores">
        {puzzle.spec.colors.map((c, i) => {
          const left = each - colors.filter((x) => x === i).length;
          return (
            <button key={c} type="button" onClick={() => put(i)} aria-label={`${COLOR_NAME[c]}, faltam ${Math.max(0, left)}`} title={`${COLOR_NAME[c]} (tecla ${i + 1})`} className="grid cursor-pointer justify-items-center gap-1 transition active:scale-95">
              <span className={`size-11 rounded-xl border border-ink/15 transition-opacity sm:size-12 ${left <= 0 ? 'opacity-30' : ''}`} style={{ background: c }} />
              <span className={`text-sm tabular-nums ${left < 0 ? 'text-warn' : 'text-soft'}`}>{left}</span>
            </button>
          );
        })}
        <button type="button" className="icon-btn mb-6" onClick={back} disabled={!filled} aria-label="Apagar" title="Apagar (Backspace)"><Delete size={20} /></button>
      </div>

      <div className="mt-5 flex gap-2" role="group" aria-label="Lados do cubo">
        {nets.map((n, i) => (
          <button key={n.face} type="button" aria-pressed={i === face} aria-label={n.name} title={n.name} onClick={() => setCursor(n.cells.find((c) => !c.fixed && colors[c.id] === null)?.id ?? n.cells.find((c) => !c.fixed)!.id)}
            className={`min-w-0 flex-1 cursor-pointer rounded-xl p-1.5 transition-colors ${i === face ? 'bg-fill-2' : 'hover:bg-fill'}`}>
            <span className="mx-auto block max-w-14"><Net net={n} colors={colors} puzzle={puzzle} bad={bad} small /></span>
          </button>
        ))}
      </div>

      <p aria-live="polite" className={`mt-5 min-h-12 leading-relaxed ${!reading.ok && reading.message ? 'text-warn' : 'text-soft'}`}>
        {reading.ok ? 'Tudo certo. Este cubo tem solução.' : reading.message || `Toque nas cores na ordem da leitura. Faltam ${reading.missing}.`}
      </p>
      <button type="button" className="btn mt-3 w-full" disabled={!reading.ok} onClick={() => reading.ok && void navigate(`/resolver/${puzzle.id}`, { state: { state: [...reading.state], real: true } })}>Ensinar a resolver <ArrowRight size={18} /></button>
      <div className="mt-auto flex gap-6 pt-5 text-sm text-soft">
        <button type="button" className="min-h-11 cursor-pointer hover:text-ink" onClick={example}>Usar um exemplo</button>
        {filled > 0 && <button type="button" className="min-h-11 cursor-pointer hover:text-ink" onClick={clear}>Limpar tudo</button>}
      </div>
    </div>
  );
}

export default function MyCube() {
  const { id = '3x3' } = useParams();
  const navigate = useNavigate();
  const ok = canSolve(id);
  const puzzle = getPuzzle((ok ? id : '3x3') as PuzzleId);
  const [ready, setReady] = useState<{ view: PuzzleView; id: PuzzleId } | null>(null);
  const [view, setView] = useState<PuzzleView | null>(null);
  const onReady = useCallback((v: PuzzleView) => {
    // Espera a troca de cubo terminar: as cores só podem ser pintadas nas peças novas.
    v.flush();
    setView(v);
    setReady({ view: v, id: v.puzzle.id });
  }, []);
  useTitle('Resolver o meu cubo | Cubos');
  if (!ok) return <Navigate to="/meu-cubo" replace />;
  return (
    <Workspace id={puzzle.id} view={view} onReady={onReady} label={`${getInfo(puzzle.id).name} em 3D com as cores informadas.`} note="Toque em um adesivo para corrigir"
      top={<PuzzleTabs ids={IDS} value={puzzle.id} onPick={(p) => void navigate(`/meu-cubo/${p}`, { replace: true })} className="shrink-0 px-1 sm:px-5" />}>
      {ready?.id === puzzle.id && <Editor key={puzzle.id} view={ready.view} puzzle={puzzle} />}
    </Workspace>
  );
}
