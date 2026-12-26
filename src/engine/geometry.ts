/** Geometria de sólidos convexos, usada para "fatiar" cada quebra-cabeça em peças. */

export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => scale(a, 1 / (len(a) || 1));
export const mean = (pts: readonly V3[]): V3 =>
  scale(pts.reduce<V3>((s, p) => add(s, p), [0, 0, 0]), 1 / pts.length);

/** Semiespaço n·p <= d. `face` é o índice da face externa, ou -1 para um corte interno. */
export interface Plane {
  n: V3;
  d: number;
  face: number;
}

export interface Facet {
  plane: Plane;
  /** Vértices em sentido anti-horário, vistos de fora. */
  pts: V3[];
}

const EPS = 1e-7;

/** Mantém a parte do polígono em que n·p <= d. */
function clip(pts: V3[], n: V3, d: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const da = dot(n, a) - d;
    const db = dot(n, b) - d;
    if (da <= EPS) out.push(a);
    if ((da < -EPS && db > EPS) || (da > EPS && db < -EPS)) {
      out.push(add(a, scale(sub(b, a), da / (da - db))));
    }
  }
  return dedupe(out);
}

function dedupe(pts: V3[]): V3[] {
  const out: V3[] = [];
  for (const p of pts) {
    if (!out.length || len(sub(p, out[out.length - 1])) > 1e-6) out.push(p);
  }
  if (out.length > 1 && len(sub(out[0], out[out.length - 1])) < 1e-6) out.pop();
  return out;
}

function area(pts: V3[]) {
  let s: V3 = [0, 0, 0];
  for (let i = 1; i + 1 < pts.length; i++) s = add(s, cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])));
  return len(s) / 2;
}

/** Faces do sólido convexo formado pela interseção dos semiespaços. */
export function polyhedron(planes: Plane[]): Facet[] {
  const facets: Facet[] = [];
  for (const plane of planes) {
    const { n, d } = plane;
    const u = norm(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const v = cross(n, u);
    const o = scale(n, d);
    const R = 20;
    let pts: V3[] = [
      add(o, add(scale(u, R), scale(v, R))),
      add(o, add(scale(u, -R), scale(v, R))),
      add(o, add(scale(u, -R), scale(v, -R))),
      add(o, add(scale(u, R), scale(v, -R))),
    ];
    for (const other of planes) {
      if (other === plane) continue;
      pts = clip(pts, other.n, other.d);
      if (pts.length < 3) break;
    }
    if (pts.length >= 3 && area(pts) > 1e-6) facets.push({ plane, pts });
  }
  return facets.length >= 4 ? facets : [];
}

export interface Cut {
  n: V3;
  d: number;
}

/** Corta um sólido por todos os planos e devolve as células que tocam a superfície. */
export function carve(solid: Plane[], cuts: Cut[]): Facet[][] {
  let cells: Facet[][] = [polyhedron(solid)];
  for (const { n, d } of cuts) {
    const next: Facet[][] = [];
    for (const cell of cells) {
      const planes = cell.map((f) => f.plane);
      const inside = polyhedron([...planes, { n, d, face: -1 }]);
      const outside = polyhedron([...planes, { n: scale(n, -1), d: -d, face: -1 }]);
      if (inside.length) next.push(inside);
      if (outside.length) next.push(outside);
    }
    cells = next;
  }
  return cells.filter((cell) => cell.some((f) => f.plane.face >= 0));
}

export function centroid(cell: Facet[]): V3 {
  const seen: V3[] = [];
  for (const f of cell) for (const p of f.pts) if (!seen.some((q) => len(sub(p, q)) < 1e-5)) seen.push(p);
  return mean(seen);
}

/** Recua os lados de um polígono convexo e arredonda os cantos. */
export function roundedInset(pts: V3[], n: V3, margin: number, radius: number, segments = 5): V3[] {
  let inner = pts;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const inward = norm(cross(n, sub(b, a)));
    inner = clip(inner, scale(inward, -1), -(dot(inward, a) + margin));
    if (inner.length < 3) return [];
  }
  const out: V3[] = [];
  for (let i = 0; i < inner.length; i++) {
    const p = inner[i];
    const prev = inner[(i + inner.length - 1) % inner.length];
    const next = inner[(i + 1) % inner.length];
    const t1 = Math.min(radius, len(sub(prev, p)) * 0.45);
    const t2 = Math.min(radius, len(sub(next, p)) * 0.45);
    const a = add(p, scale(norm(sub(prev, p)), t1));
    const b = add(p, scale(norm(sub(next, p)), t2));
    for (let k = 0; k <= segments; k++) {
      const t = k / segments;
      const s = 1 - t;
      out.push(add(add(scale(a, s * s), scale(p, 2 * s * t)), scale(b, t * t)));
    }
  }
  return dedupe(out);
}
