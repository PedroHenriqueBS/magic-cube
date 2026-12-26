import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { dot, len, scale, sub } from '../engine/geometry';
import type { Move, Puzzle, State } from '../engine/puzzle';
import { qRotate } from '../engine/rotation';

export const HINT = '#ff1f8f';

type Shape = 'band' | 'ring';

function arrowGeometry(shape: Shape, radius: number, width: number, span: number, sign: number, grow = 0) {
  const pos: number[] = [];
  const at = (a: number, w: number, side: number) => {
    const t = a * sign;
    if (shape === 'band') return [radius * Math.cos(t), radius * Math.sin(t), (side * w) / 2];
    const r = radius + (side * w) / 2;
    return [r * Math.cos(t), r * Math.sin(t), 0];
  };
  const quad = (a0: number, w0: number, a1: number, w1: number) => {
    const [p, q, s, t] = [at(a0, w0, -1), at(a0, w0, 1), at(a1, w1, 1), at(a1, w1, -1)];
    pos.push(...p, ...q, ...s, ...p, ...s, ...t);
  };
  const pad = grow / radius;
  const head = (width * 1.9) / radius;
  const from = -span / 2 - pad;
  const neck = span / 2 - head;
  const n = 32;
  for (let i = 0; i < n; i++) {
    quad(from + ((neck - from) * i) / n, width + grow * 2, from + ((neck - from) * (i + 1)) / n, width + grow * 2);
  }
  const wide = width * 2.5 + grow * 5;
  const start = neck - pad;
  const tip = span / 2 + pad * 2;
  for (let i = 0; i < 8; i++) {
    quad(start + ((tip - start) * i) / 8, wide * (1 - i / 8), start + ((tip - start) * (i + 1)) / 8, wide * (1 - (i + 1) / 8));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  return g;
}

/** Seta curva que mostra qual camada girar e para que lado. */
export class HintArrow {
  readonly group = new Group();
  private readonly axis = new Vector3();
  private readonly parts: Record<Shape, Group> = { band: new Group(), ring: new Group() };
  private readonly fill = new MeshBasicMaterial({ color: HINT, side: DoubleSide, transparent: true, toneMapped: false });
  private readonly edge = new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide, transparent: true, toneMapped: false });
  private readonly inverse: Quaternion;
  private readonly sign: number;
  private readonly facing: boolean;

  constructor(puzzle: Puzzle, state: State, move: Move) {
    const { dir } = puzzle.axes[move.axis];
    this.axis.set(...dir);
    this.sign = Math.sign(move.turns);
    let lo = Infinity;
    let hi = -Infinity;
    let r = 0;
    puzzle.pieces.forEach((piece, i) => {
      if (!puzzle.moves(i, state[i], move)) return;
      for (const s of piece.stickers) {
        for (const v of s.facet.pts) {
          const p = qRotate(puzzle.quat(state[i]), v);
          const h = dot(p, dir);
          lo = Math.min(lo, h);
          hi = Math.max(hi, h);
          r = Math.max(r, len(sub(p, scale(dir, h))));
        }
      }
    });
    // A camada do lado negativo do eixo tem a face virada para -dir.
    const outward = lo + hi < 0 ? -1 : 1;
    this.facing = move.mask !== (1 << (puzzle.axes[move.axis].cuts.length + 1)) - 1;
    const w = Math.min(0.125, (hi - lo) * 0.3);
    const build = (shape: Shape, radius: number, width: number, span: number, z: number) => {
      const back = new Mesh(arrowGeometry(shape, radius, width, span, this.sign, 0.035), this.edge);
      const front = new Mesh(arrowGeometry(shape, shape === 'band' ? radius + 0.012 : radius, width, span, this.sign), this.fill);
      if (shape === 'ring') front.position.z = 0.012 * outward;
      back.renderOrder = 1;
      front.renderOrder = 2;
      const part = this.parts[shape];
      part.add(back, front);
      part.position.z = z;
      this.group.add(part);
    };
    build('band', r * 1.05, w, 1.15, (lo + hi) / 2);
    build('ring', r * 0.52, 0.12, 3.6, (outward > 0 ? hi : lo) + 0.09 * outward);
    this.group.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), this.axis);
    this.inverse = this.group.quaternion.clone().invert();
    this.outward = outward;
  }

  private readonly outward: number;

  /** Mantém a seta virada para a câmera e a faz deslizar no sentido do giro. */
  update(camera: Vector3, time: number) {
    const local = camera.clone().normalize().applyQuaternion(this.inverse);
    const ring = this.facing && local.z * this.outward > 0.62;
    this.parts.ring.visible = ring;
    this.parts.band.visible = !ring;
    const beat = (time % 1.5) / 1.5;
    const slide = 1 - (1 - Math.min(1, beat * 1.4)) ** 3;
    const mid = Math.atan2(local.y, local.x);
    const angle = mid + this.sign * (slide - 0.6) * (ring ? 0.9 : 0.42);
    this.parts.band.rotation.z = angle;
    this.parts.ring.rotation.z = angle;
    const alpha = Math.min(1, beat * 6) * Math.min(1, (1 - beat) * 5);
    this.fill.opacity = 0.35 + 0.65 * alpha;
    this.edge.opacity = this.fill.opacity;
  }

  dispose() {
    this.group.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    this.fill.dispose();
    this.edge.dispose();
  }
}
