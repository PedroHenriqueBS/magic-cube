import { Color, DoubleSide, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, Vector3 } from 'three';

/** Adesivos coloridos que saltam do cubo quando ele fica resolvido. */
export class Confetti {
  readonly mesh: InstancedMesh;
  private readonly bits: { p: Vector3; v: Vector3; spin: Vector3; size: number }[] = [];
  private age = 0;

  constructor(colors: string[], radius: number, count = 110) {
    this.mesh = new InstancedMesh(new PlaneGeometry(0.13, 0.13), new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = Math.random() * 1.2 + 0.5;
      const v = new Vector3(Math.cos(a), up, Math.sin(a)).normalize();
      this.bits.push({
        p: v.clone().multiplyScalar(radius * 0.7),
        v: v.multiplyScalar(2.6 + Math.random() * 2.6),
        spin: new Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9),
        size: 0.6 + Math.random() * 0.8,
      });
      this.mesh.setColorAt(i, new Color(colors[i % colors.length]));
    }
  }

  /** Avança a animação. Devolve falso quando termina. */
  update(dt: number) {
    this.age += dt;
    const o = new Object3D();
    this.bits.forEach((b, i) => {
      b.v.y -= 6.5 * dt;
      b.v.multiplyScalar(1 - 0.9 * dt);
      b.p.addScaledVector(b.v, dt);
      o.position.copy(b.p);
      o.rotation.set(b.spin.x * this.age, b.spin.y * this.age, b.spin.z * this.age);
      o.scale.setScalar(b.size * Math.min(1, Math.max(0, (2.4 - this.age) * 1.6)));
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    return this.age < 2.4;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshBasicMaterial).dispose();
    this.mesh.dispose();
  }
}
