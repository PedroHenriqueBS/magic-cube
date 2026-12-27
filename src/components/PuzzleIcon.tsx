import { memo } from 'react';
import { cross, dot, norm, roundedInset } from '../engine/geometry';
import type { V3 } from '../engine/geometry';
import { polyhedron } from '../engine/geometry';
import { getPuzzle } from '../engine/puzzles';
import type { PuzzleId, State } from '../engine/puzzle';
import { qRotate } from '../engine/rotation';

const cache = new Map<PuzzleId, { body: string[]; stickers: { d: string; fill: string }[]; box: string }>();

/** Desenho 2D feito da mesma geometria do modelo 3D. */
function draw(id: PuzzleId, state?: State) {
  const done = !state && cache.get(id);
  if (done) return done;
  const p = getPuzzle(id);
  const [az, el] = p.spec.view;
  const view: V3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  const right = norm(cross([0, 1, 0], view));
  const up = cross(view, right);
  const flat = (v: V3) => [dot(v, right), -dot(v, up)] as const;
  const path = (pts: V3[]) => `M${pts.map((v) => flat(v).map((x) => x.toFixed(3)).join(' ')).join('L')}Z`;
  const faces = polyhedron(p.spec.solid).filter((f) => dot(f.plane.n, view) > 0.02);
  const shade = (hex: string, n: V3) => {
    if (!p.spec.metal) return hex;
    const k = 0.62 + 0.45 * Math.max(0, dot(n, norm([0.2, 1, 0.5])));
    return `rgb(${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).join(' ')})`;
  };
  const stickers = p.pieces.flatMap((piece, i) => {
    const turn = (v: V3) => (state ? qRotate(p.quat(state[i]), v) : v);
    return piece.stickers
      .filter((s) => dot(turn(s.facet.plane.n), view) > 0.02)
      .map((s) => ({
        d: path(roundedInset(s.facet.pts, s.facet.plane.n, p.spec.size * 0.06, p.spec.size * 0.15, 3).map(turn)),
        fill: shade(p.spec.colors[s.face], turn(s.facet.plane.n)),
      }));
  });
  const pts = faces.flatMap((f) => f.pts.map(flat));
  const xs = pts.map((v) => v[0]);
  const ys = pts.map((v) => v[1]);
  const pad = 0.1;
  const [x, y] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  const [w, h] = [Math.max(...xs) + pad - x, Math.max(...ys) + pad - y];
  const side = Math.max(w, h);
  const out = { body: faces.map((f) => path(f.pts)), stickers, box: `${x - (side - w) / 2} ${y - (side - h) / 2} ${side} ${side}` };
  if (!state) cache.set(id, out);
  return out;
}

export const PuzzleIcon = memo(function PuzzleIcon({ id, state, className }: { id: PuzzleId; state?: State; className?: string }) {
  const { body, stickers, box } = draw(id, state);
  return (
    <svg viewBox={box} className={className} aria-hidden="true">
      {body.map((d) => (
        <path key={d} d={d} fill="#17151d" stroke="#17151d" strokeWidth={0.1} strokeLinejoin="round" />
      ))}
      {stickers.map((s) => (
        <path key={s.d} d={s.d} fill={s.fill} />
      ))}
    </svg>
  );
});
