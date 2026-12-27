import { useEffect, useRef, useState } from 'react';
import { averageOf, clock, value } from '../data/times';
import type { Solve } from '../data/times';

const H = 200;
const PAD = { top: 14, right: 14, bottom: 14, left: 52 };
const STEPS = [500, 1000, 2000, 5000, 10000, 15000, 30000, 60000, 120000, 300000, 600000];

/** Cada tempo é um ponto; a linha é a média de 5. Mostra os últimos 50. */
export function TimesChart({ list }: { list: Solve[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, e.contentRect.width)));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const from = Math.max(0, list.length - 50);
  const rows = list.slice(from).map((s, i) => ({ n: from + i + 1, solve: s, time: value(s), avg: averageOf(list, 5, from + i + 1) }));
  const shown = rows.flatMap((r) => [r.time, r.avg]).filter((v): v is number => v !== null && Number.isFinite(v));
  if (!shown.length) return <div ref={box} />;
  const lo = Math.min(...shown);
  const hi = Math.max(...shown);
  const step = STEPS.find((s) => (hi - lo) / s <= 3.5) ?? 1200000;
  const y0 = Math.max(0, Math.floor(lo / step) * step);
  const y1 = Math.max(y0 + step, Math.ceil(hi / step) * step);
  const x = (i: number) => PAD.left + (rows.length < 2 ? 0.5 : i / (rows.length - 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - y0) / (y1 - y0)) * (H - PAD.top - PAD.bottom);
  const ticks = Array.from({ length: Math.round((y1 - y0) / step) + 1 }, (_, i) => y0 + i * step);
  // Eixo em uma unidade só: segundos, ou minutos quando algum valor passa de um minuto.
  const label = (t: number) => (y1 >= 60000 ? `${Math.floor(t / 60000)}:${String((t % 60000) / 1000).padStart(2, '0')}` : `${String(t / 1000).replace('.', ',')} s`);
  // Um DNF na média interrompe a linha em vez de ligar pontos que não existem.
  let pen = false;
  const line = rows.map((r, i) => {
    if (r.avg === null || !Number.isFinite(r.avg)) {
      pen = false;
      return '';
    }
    const cmd = `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(r.avg).toFixed(1)}`;
    pen = true;
    return cmd;
  }).join('');
  const hover = at !== null ? rows[at] : undefined;
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const k = Math.round(((px - PAD.left) / (width - PAD.left - PAD.right)) * (rows.length - 1));
    setAt(Math.min(rows.length - 1, Math.max(0, k || 0)));
  };
  return (
    <figure className="m-0">
      <figcaption className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-soft">
        <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[light-dark(#8a8a94,#85858f)]" /> Cada tempo</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-4 rounded-full bg-ink" /> Média de 5</span>
      </figcaption>
      <div ref={box} className="relative min-w-0 overflow-hidden">
        <svg width={width} height={H} className="block touch-pan-y" role="img" aria-label={`Evolução dos últimos ${rows.length} tempos. A lista ao lado traz os valores.`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-line)" />
              <text x={PAD.left - 10} y={y(t)} dy="0.35em" textAnchor="end" fontSize="13" fill="var(--color-soft)" className="tabular-nums">{label(t)}</text>
            </g>
          ))}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--color-soft)" />}
          {rows.map((r, i) => Number.isFinite(r.time) && <circle key={r.n} cx={x(i)} cy={y(r.time)} r={i === at ? 5 : 4} fill="light-dark(#8a8a94, #85858f)" stroke="var(--color-paper)" strokeWidth={2} />)}
          <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        {hover && at !== null && (
          <div className="pointer-events-none absolute top-1 rounded-xl border border-line bg-paper px-3 py-2 text-sm whitespace-nowrap tabular-nums" style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }}>
            <p className="text-soft">Tempo {hover.n}</p>
            <p className="font-medium">{clock(hover.time)}</p>
            {hover.avg !== null && <p className="text-soft">Média de 5: {clock(hover.avg)}</p>}
          </div>
        )}
      </div>
    </figure>
  );
}
