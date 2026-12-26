import type { V3 } from './geometry';

/** Quatérnio [x, y, z, w]. */
export type Quat = readonly [number, number, number, number];

export const qAxis = (axis: V3, angle: number): Quat => {
  const s = Math.sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
};

export const qMul = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

export const qRotate = (q: Quat, v: V3): V3 => {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * tx + y * tz - z * ty,
    v[1] + w * ty + z * tx - x * tz,
    v[2] + w * tz + x * ty - y * tx,
  ];
};

const same = (a: Quat, b: Quat) => Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) > 0.99999;

/**
 * Grupo finito de rotações gerado pelos giros de um quebra-cabeça.
 * Guardar a orientação de cada peça como um índice deste grupo evita erro
 * numérico acumulado e deixa a busca do resolvedor barata.
 */
export class RotationGroup {
  readonly quats: Quat[] = [[0, 0, 0, 1]];
  /** mul[a * size + b] = a ∘ b (aplica b, depois a). */
  readonly mul: Uint8Array;
  readonly size: number;

  constructor(generators: Quat[]) {
    for (let i = 0; i < this.quats.length; i++) {
      for (const g of generators) {
        const q = qMul(g, this.quats[i]);
        if (this.find(q) < 0) this.quats.push(q);
      }
      if (this.quats.length > 255) throw new Error('Grupo de rotações grande demais');
    }
    this.size = this.quats.length;
    this.mul = new Uint8Array(this.size * this.size);
    for (let a = 0; a < this.size; a++) {
      for (let b = 0; b < this.size; b++) {
        this.mul[a * this.size + b] = this.find(qMul(this.quats[a], this.quats[b]));
      }
    }
  }

  find(q: Quat) {
    return this.quats.findIndex((p) => same(p, q));
  }
}
