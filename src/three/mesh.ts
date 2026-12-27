import { BufferAttribute, BufferGeometry, Color } from 'three';
import { add, cross, dot, len, mean, norm, polyhedron, roundedInset, scale, sub } from '../engine/geometry';
import type { V3 } from '../engine/geometry';
import type { Puzzle } from '../engine/puzzle';

const BODY = new Color('#15141a');
const MUTED = new Color('#5d5c68');

export interface PieceMesh {
  geometry: BufferGeometry;
  /** Trechos de vértices de cada adesivo, com a cor normal. */
  stickers: { from: number; to: number; color: Color }[];
}

const slerp = (a: V3, b: V3, t: number): V3 => {
  const w = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
  if (w < 1e-4) return a;
  const s = Math.sin(w);
  return add(scale(a, Math.sin((1 - t) * w) / s), scale(b, Math.sin(t * w) / s));
};

/** Malha de uma peça: corpo com arestas arredondadas mais um adesivo em relevo por face externa. */
export function pieceMesh(puzzle: Puzzle, index: number): PieceMesh {
  const { size, colors } = puzzle.spec;
  const piece = puzzle.pieces[index];
  const gap = size * 0.012;
  const r = size * 0.075;
  const seg = size < 0.45 ? 2 : 3;
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];

  const tri = (p: V3[], n: V3[], c: Color) => {
    const g = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    if (len(g) < 1e-12) return;
    const order = dot(g, add(add(n[0], n[1]), n[2])) >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of order) {
      pos.push(...p[i]);
      nor.push(...n[i]);
      col.push(c.r, c.g, c.b);
    }
  };

  // Corpo: encolhe o sólido e soma uma esfera de raio r (faces, arestas e cantos).
  const inner = polyhedron(piece.cell.map((f) => ({ ...f.plane, d: f.plane.d - gap - r })));
  const verts: { p: V3; normals: V3[] }[] = [];
  const idOf = (p: V3) => {
    let i = verts.findIndex((v) => len(sub(v.p, p)) < 1e-4);
    if (i < 0) i = verts.push({ p, normals: [] }) - 1;
    return i;
  };
  const edges = new Map<string, { a: V3; b: V3; n: V3 }>();
  for (const f of inner) {
    const n = f.plane.n;
    const ids = f.pts.map(idOf);
    ids.forEach((id) => verts[id].normals.push(n));
    const top = f.pts.map((p) => add(p, scale(n, r)));
    for (let i = 1; i + 1 < top.length; i++) tri([top[0], top[i], top[i + 1]], [n, n, n], BODY);
    ids.forEach((id, i) => {
      const next = ids[(i + 1) % ids.length];
      const key = id < next ? `${id}_${next}` : `${next}_${id}`;
      const twin = edges.get(key);
      if (!twin) {
        edges.set(key, { a: verts[id].p, b: verts[next].p, n });
        return;
      }
      for (let k = 0; k < seg; k++) {
        const n0 = slerp(twin.n, n, k / seg);
        const n1 = slerp(twin.n, n, (k + 1) / seg);
        const [a, b] = [twin.a, twin.b];
        const [a0, a1, b0, b1] = [add(a, scale(n0, r)), add(a, scale(n1, r)), add(b, scale(n0, r)), add(b, scale(n1, r))];
        tri([a0, b0, b1], [n0, n0, n1], BODY);
        tri([a0, b1, a1], [n0, n1, n1], BODY);
      }
    });
  }
  for (const { p, normals } of verts) {
    const c = norm(mean(normals));
    const u = norm(cross(c, Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const v = cross(c, u);
    const ring = [...normals].sort((a, b) => Math.atan2(dot(a, v), dot(a, u)) - Math.atan2(dot(b, v), dot(b, u)));
    ring.forEach((n, i) => {
      const m = ring[(i + 1) % ring.length];
      for (let k = 0; k < seg; k++) {
        const ns = [c, slerp(n, m, k / seg), slerp(n, m, (k + 1) / seg)];
        tri(ns.map((x) => add(p, scale(x, r))), ns, BODY);
      }
    });
  }

  const stickers = piece.stickers.map(({ face, facet }) => {
    const n = facet.plane.n;
    const color = new Color(colors[face]);
    const from = pos.length / 3;
    const base = scale(n, -gap - size * 0.004);
    const lift = scale(n, size * 0.012 - gap);
    const low = roundedInset(facet.pts, n, size * 0.07, size * 0.17);
    const high = roundedInset(facet.pts, n, size * 0.082, size * 0.16);
    const top = high.map((p) => add(p, lift));
    const center = mean(top);
    top.forEach((p, i) => tri([center, p, top[(i + 1) % top.length]], [n, n, n], color));
    if (low.length === high.length) {
      const bottom = low.map((p) => add(p, base));
      bottom.forEach((p, i) => {
        const j = (i + 1) % bottom.length;
        const side = norm(add(norm(sub(p, center)), scale(n, 0.6)));
        const next = norm(add(norm(sub(bottom[j], center)), scale(n, 0.6)));
        tri([p, bottom[j], top[j]], [side, next, next], color);
        tri([p, top[j], top[i]], [side, next, side], color);
      });
    }
    return { from, to: pos.length / 3, color };
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geometry.computeBoundingSphere();
  return { geometry, stickers };
}

const mix = new Color();

const WHITE = new Color('#ffffff');

/** Apaga (dim = 1) ou ilumina (glow = 1) os adesivos de uma peça. */
export function paint(mesh: PieceMesh, dim: number, glow = 0) {
  const attr = mesh.geometry.getAttribute('color') as BufferAttribute;
  for (const s of mesh.stickers) {
    mix.copy(s.color).lerp(MUTED, dim).lerp(WHITE, glow * 0.65);
    for (let i = s.from; i < s.to; i++) attr.setXYZ(i, mix.r, mix.g, mix.b);
  }
  attr.needsUpdate = true;
}
