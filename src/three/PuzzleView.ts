import {
  CanvasTexture, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping,
  PMREMGenerator, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Move, Puzzle, State } from '../engine/puzzle';
import { HintArrow } from './arrow';
import { Confetti } from './confetti';
import { paint, pieceMesh } from './mesh';
import type { PieceMesh } from './mesh';

export interface ViewEvents {
  /** A pessoa completou um giro arrastando. */
  onMove?: (move: Move) => void;
  /** Filtra os giros feitos pela pessoa. Devolver falso faz a camada voltar. */
  allow?: (move: Move) => boolean;
  onReject?: (move: Move | null) => void;
  onTap?: (piece: number, face: number) => void;
  onGrab?: () => void;
  /** Giro esperado agora. Se ele move várias camadas, arrastar uma delas leva todas. */
  want?: Move | null;
}

interface Part {
  mesh: Mesh;
  data: PieceMesh;
  dir: Vector3;
  dim: number;
  dimTo: number;
  pop: number;
  glow: number;
  delay: number;
}

interface Turn {
  move: Move;
  parts: number[];
  from: number;
  to: number;
  t: number;
  ms: number;
  commit: boolean;
  bounce?: boolean;
  done?: () => void;
}

interface Drag {
  id: number;
  x: number;
  y: number;
  moved: boolean;
  piece: number;
  face: number;
  options: { axis: number; mask: number; s: Vector2; weak: boolean }[];
  pick?: { axis: number; mask: number; s: Vector2; parts: number[] };
  angle: number;
  time: number;
  speed: number;
}

const smooth = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const outBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const outElastic = (t: number) => (t >= 1 ? 1 : 1 - Math.cos(t * 14) * (1 - t) ** 2);

/** Cena 3D de um quebra-cabeça: desenha, anima e recebe os gestos. Guarda o estado atual das peças. */
export class PuzzleView {
  events: ViewEvents = {};
  /** Chamado ao fim de cada giro, venha da animação ou da pessoa. */
  onTurn: (() => void) | null = null;
  /** Falso impede girar camadas; a câmera continua livre. */
  interactive = true;
  autoSpin = false;
  state: State = new Uint8Array();
  puzzle!: Puzzle;

  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 0.1, 60);
  private readonly root = new Group();
  private readonly lights = new Group();
  private readonly shadow: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
  private readonly coreMaterial = new MeshStandardMaterial({ color: '#0c0b10', roughness: 0.6 });
  private readonly ray = new Raycaster();
  private readonly resize: ResizeObserver;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private parts: Part[] = [];
  private core: Mesh | null = null;
  private turnNow: Turn | null = null;
  private queue: Turn[] = [];
  private drag: Drag | null = null;
  private orbit: { id: number; x: number; y: number } | null = null;
  private arrow: HintArrow | null = null;
  private confetti: Confetti | null = null;
  private az = 0.6;
  private el = 0.5;
  private azTo = 0.6;
  private elTo = 0.5;
  private spinVel = 0;
  private explodeNow = 0;
  private explodeTo = 0;
  private birth = 1;
  /** Raio que a câmera enquadra agora, para onde ele vai, e o estado que serviu de medida. */
  private sizeNow = 0;
  private sizeTo = 0;
  private sized: State | null = null;
  private leaving: { t: number; next: () => void } | null = null;
  private shake = 0;
  private cheer = 0;
  private last = 0;
  private clock = 0;
  private frame = 0;
  private dirty = true;
  /** Falso quando o cubo saiu da tela com a rolagem: nada é desenhado. */
  private seen = true;
  private readonly watch = new IntersectionObserver(([e]) => {
    this.seen = e.isIntersecting;
    this.dirty = true;
  });

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = NoToneMapping;
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const key = new DirectionalLight('#ffffff', 1.55);
    key.position.set(2.5, 5, 6);
    const rim = new DirectionalLight('#ffffff', 0.6);
    rim.position.set(-5, 2, -3);
    this.lights.add(key, rim);
    this.scene.add(this.lights, new HemisphereLight('#ffffff', '#c9c6d4', 1.15), this.root);

    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    // Queda em curva suave: em linha reta, a borda da sombra aparece no fundo claro.
    for (let i = 0; i <= 12; i++) fade.addColorStop(i / 12, `rgba(0,0,0,${(0.32 * (1 - i / 12) ** 2.4).toFixed(3)})`);
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    this.shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);

    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(canvas);
    this.watch.observe(canvas);
    canvas.addEventListener('pointerdown', this.down);
    canvas.addEventListener('pointermove', this.move);
    canvas.addEventListener('pointerup', this.up);
    canvas.addEventListener('pointercancel', this.up);
    this.frame = requestAnimationFrame(this.tick);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.watch.disconnect();
    this.canvas.removeEventListener('pointerdown', this.down);
    this.canvas.removeEventListener('pointermove', this.move);
    this.canvas.removeEventListener('pointerup', this.up);
    this.canvas.removeEventListener('pointercancel', this.up);
    this.clear();
    this.hint(null);
    this.confetti?.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.map?.dispose();
    this.shadow.material.dispose();
    this.material.dispose();
    this.coreMaterial.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }

  // ---------- Comandos ----------

  /** Troca o quebra-cabeça: o atual se desmonta e o novo se monta peça por peça. */
  load(puzzle: Puzzle, state: State = puzzle.solved()) {
    const swap = () => {
      this.clear();
      this.puzzle = puzzle;
      this.state = state;
      const { spec } = puzzle;
      this.material.metalness = spec.metal ? 0.85 : 0;
      this.material.roughness = spec.metal ? 0.26 : 0.42;
      this.scene.environmentIntensity = spec.metal ? 1.25 : 0.3;
      puzzle.pieces.forEach((piece, i) => {
        const data = pieceMesh(puzzle, i);
        const mesh = new Mesh(data.geometry, this.material);
        mesh.userData.piece = i;
        this.root.add(mesh);
        const dir = new Vector3(...piece.center);
        this.parts.push({ mesh, data, dir, dim: 0, dimTo: 0, pop: 0, glow: 0, delay: Math.random() * 0.45 });
      });
      if (spec.core) {
        this.core = new Mesh(new SphereGeometry(spec.core, 32, 20), this.coreMaterial);
        this.root.add(this.core);
      }
      [this.azTo, this.elTo] = spec.view;
      this.az = this.azTo;
      this.el = this.elTo;
      this.birth = this.calm ? 1 : 0;
      this.sized = state;
      this.sizeTo = this.sizeNow = puzzle.reach(state);
      this.shadow.position.y = puzzle.bottom - 0.5;
      this.shadow.scale.setScalar(puzzle.radius * 2.15);
      this.fit();
    };
    this.cancel();
    this.hint(null);
    if (this.parts.length && this.puzzle !== puzzle && !this.calm) {
      this.leaving = { t: 0, next: swap };
      this.puzzle = puzzle;
      this.state = state;
    } else swap();
  }

  /** Vai direto para um estado, sem animar. */
  jump(state: State) {
    this.cancel();
    this.state = state;
    this.dirty = true;
  }

  /** Anima um giro e só resolve quando ele termina. Giros seguidos entram em fila. */
  turn(move: Move, ms = 420): Promise<void> {
    return new Promise((done) => {
      this.queue.push({ move, parts: [], from: 0, to: 0, t: 0, ms, commit: true, done });
    });
  }

  /** Termina na hora tudo o que ainda está animando. */
  flush() {
    if (this.leaving) this.finishLeaving();
    while (this.turnNow || this.queue.length) {
      if (!this.turnNow) this.start(this.queue.shift()!);
      this.finish();
    }
    this.dirty = true;
  }

  get busy() {
    return !!this.turnNow || this.queue.length > 0 || !!this.leaving;
  }

  explode(amount: number) {
    this.explodeTo = amount;
  }

  /** Deixa só estas peças coloridas. `null` acende todas. */
  focus(pieces: number[] | null) {
    const on = pieces && new Set(pieces);
    this.parts.forEach((p, i) => (p.dimTo = on && !on.has(i) ? 1 : 0));
    this.dirty = true;
  }

  /** Faz estas peças pulsarem para chamar atenção. */
  pulse(pieces: number[]) {
    pieces.forEach((i) => this.parts[i] && (this.parts[i].pop = 1));
  }

  hint(move: Move | null, state: State = this.state) {
    if (this.arrow) {
      this.root.remove(this.arrow.group);
      this.arrow.dispose();
      this.arrow = null;
    }
    if (move) {
      this.arrow = new HintArrow(this.puzzle, state, move);
      this.root.add(this.arrow.group);
    }
    this.dirty = true;
  }

  /** Erro: o cubo balança de leve. */
  nudge() {
    this.shake = 1;
  }

  /** Etapa concluída: uma luz rápida passa pelas peças. */
  glow(pieces?: number[]) {
    const on = pieces && new Set(pieces);
    this.parts.forEach((p, i) => {
      if (!on || on.has(i)) p.glow = 1 + p.delay;
    });
  }

  /** Troca a cor de cada adesivo. */
  recolor(color: (piece: number, sticker: number) => string) {
    this.parts.forEach((p, i) => {
      p.data.stickers.forEach((s, k) => s.color.set(color(i, k)));
      paint(p.data, p.dim);
    });
    this.dirty = true;
  }

  /** Leva a câmera até um ângulo, pelo caminho mais curto. */
  lookAt(az: number, el: number) {
    this.azTo = az;
    this.elTo = el;
    this.az = az + Math.atan2(Math.sin(this.az - az), Math.cos(this.az - az));
    this.spinVel = 0;
  }

  /** Cubo inteiro resolvido: volta completa e confete. */
  celebrate() {
    if (this.calm) return;
    this.cheer = 1;
    this.confetti?.dispose();
    if (this.confetti) this.scene.remove(this.confetti.mesh);
    this.confetti = new Confetti([...new Set(this.puzzle.spec.colors)], this.puzzle.radius);
    this.scene.add(this.confetti.mesh);
  }

  resetCamera() {
    this.lookAt(...this.puzzle.spec.view);
  }

  // ---------- Quadro a quadro ----------

  private clear() {
    for (const p of this.parts) {
      this.root.remove(p.mesh);
      p.data.geometry.dispose();
    }
    this.parts = [];
    if (this.core) {
      this.root.remove(this.core);
      this.core.geometry.dispose();
      this.core = null;
    }
  }

  private cancel() {
    if (this.leaving) this.finishLeaving();
    const pending = [this.turnNow, ...this.queue];
    this.turnNow = null;
    this.queue = [];
    this.drag = null;
    pending.forEach((t) => t?.done?.());
  }

  private finishLeaving() {
    const next = this.leaving!.next;
    this.leaving = null;
    next();
  }

  private fit() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private distance() {
    const v = (this.camera.fov * Math.PI) / 360;
    const half = Math.min(v, Math.atan(Math.tan(v) * this.camera.aspect));
    return ((this.sizeNow || 1.7) * (1.08 + this.explodeNow * 0.62)) / Math.sin(half);
  }

  private start(turn: Turn) {
    const { step } = this.puzzle.axes[turn.move.axis];
    if (turn.commit && !turn.parts.length) {
      turn.parts = this.moving(turn.move);
      turn.to = turn.move.turns * step;
    }
    this.turnNow = turn;
  }

  private moving(move: Pick<Move, 'axis' | 'mask'>) {
    return this.parts.flatMap((_, i) => (this.puzzle.moves(i, this.state[i], move) ? [i] : []));
  }

  private finish() {
    const t = this.turnNow!;
    this.turnNow = null;
    if (t.commit) {
      this.state = this.puzzle.apply(this.state, t.move);
      this.onTurn?.();
    }
    this.dirty = true;
    t.done?.();
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    // Em monitores de 144 ou 200 Hz, 60 quadros por segundo bastam. Com o dedo no cubo, até 120.
    if (now - this.last < (this.orbit || this.drag ? 6 : 12)) return;
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this.clock += dt;
    let active = this.dirty;
    this.dirty = false;

    if (this.leaving) {
      active = true;
      this.leaving.t += dt / 0.24;
      if (this.leaving.t >= 1) this.finishLeaving();
    }
    if (!this.leaving && !this.turnNow && this.queue.length && !this.drag) this.start(this.queue.shift()!);

    let spin: { parts: Set<number>; q: Quaternion } | null = null;
    const swing = (parts: number[], axis: number, angle: number) => ({
      parts: new Set(parts),
      q: new Quaternion().setFromAxisAngle(new Vector3(...this.puzzle.axes[axis].dir), angle),
    });
    if (this.turnNow) {
      active = true;
      const t = this.turnNow;
      const rush = 1 + this.queue.length * 0.35;
      t.t += (dt * 1000 * rush) / t.ms;
      if (t.t >= 1) {
        this.finish();
      } else {
        const k = t.bounce ? outElastic(t.t) : smooth(t.t);
        spin = swing(t.parts, t.move.axis, t.from + (t.to - t.from) * k);
      }
    } else if (this.drag?.pick) {
      active = true;
      spin = swing(this.drag.pick.parts, this.drag.pick.axis, this.drag.angle);
    }

    const ease = 1 - Math.exp(-dt * 9);
    // Mirror e Square-1 crescem ao perder a forma: a câmera se afasta junto.
    if (this.puzzle && this.sized !== this.state) {
      this.sized = this.state;
      // Só volta a aproximar com o cubo resolvido, para a imagem não ir e vir a cada giro.
      const reach = this.puzzle.reach(this.state);
      this.sizeTo = reach <= this.puzzle.radius + 0.01 ? this.puzzle.radius : Math.max(this.sizeTo, reach);
    }
    if (Math.abs(this.sizeTo - this.sizeNow) > 0.002) {
      this.sizeNow += (this.sizeTo - this.sizeNow) * (1 - Math.exp(-dt * 5));
      active = true;
    }
    if (Math.abs(this.explodeTo - this.explodeNow) > 0.001) {
      this.explodeNow += (this.explodeTo - this.explodeNow) * ease;
      active = true;
    }
    if (this.birth < 1) {
      this.birth = Math.min(1, this.birth + dt / 1.05);
      active = true;
    }
    if (this.cheer > 0) {
      this.cheer = Math.max(0, this.cheer - dt / 1.1);
      active = true;
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt / 0.45);
      active = true;
    }
    if (this.confetti) {
      active = true;
      if (!this.confetti.update(dt)) {
        this.scene.remove(this.confetti.mesh);
        this.confetti.dispose();
        this.confetti = null;
      }
    }

    if (this.autoSpin && !this.orbit && !this.drag && !this.calm) this.azTo += dt * 0.22;
    if (!this.orbit && Math.abs(this.spinVel) > 0.01) {
      this.azTo += this.spinVel * dt;
      this.spinVel *= Math.exp(-dt * 4);
    }
    if (Math.abs(this.azTo - this.az) + Math.abs(this.elTo - this.el) > 0.0005) {
      const k = 1 - Math.exp(-dt * 14);
      this.az += (this.azTo - this.az) * k;
      this.el += (this.elTo - this.el) * k;
      active = true;
    }

    const leave = this.leaving ? this.leaving.t : 0;
    const cheerWave = Math.sin(this.cheer * Math.PI) * 0.16;
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      if (p.dim !== p.dimTo || p.glow > 0) {
        p.dim += Math.sign(p.dimTo - p.dim) * Math.min(Math.abs(p.dimTo - p.dim), dt * 4);
        p.glow = Math.max(0, p.glow - dt / 0.7);
        paint(p.data, p.dim, p.glow > 0 && p.glow < 1 ? Math.sin(p.glow * Math.PI) : 0);
        active = true;
      }
      if (p.pop > 0) {
        p.pop = Math.max(0, p.pop - dt / 1.3);
        active = true;
      }
      if (!active) continue;
      if (!this.leaving) p.mesh.quaternion.set(...this.puzzle.quat(this.state[i]));
      if (spin?.parts.has(i)) p.mesh.quaternion.premultiply(spin.q);
      const born = Math.min(1, Math.max(0, (this.birth - p.delay) / (1 - 0.45)));
      const grow = born >= 1 ? 1 : outBack(born);
      const away = this.explodeNow * 0.75 + cheerWave + (1 - grow) * 1.6 + leave * 1.1;
      const beat = p.pop > 0 ? Math.abs(Math.sin(p.pop * Math.PI * 2)) * 0.13 : 0;
      p.mesh.position.copy(p.dir).multiplyScalar(away + beat).applyQuaternion(p.mesh.quaternion);
      p.mesh.scale.setScalar(Math.max(0.0001, grow * (1 - leave)));
    }

    if (this.arrow) {
      this.arrow.group.visible = !this.busy && !this.drag?.pick;
      active = true;
    }
    if (!active || !this.puzzle || !this.seen) return;

    const m = this.puzzle.middle;
    this.root.position.set(-m[0] + Math.sin(this.shake * 26) * this.shake * 0.07, -m[1], -m[2]);
    this.root.rotation.y = (1 - smooth(this.birth)) * -1.5 + smooth(this.cheer) * Math.PI * 2;
    if (this.core) this.core.scale.setScalar(Math.max(0.0001, this.birth * (1 - leave)));
    this.shadow.visible = this.el > 0.02;
    this.shadow.material.opacity = Math.min(1, this.el * 2.4) * this.birth * (1 - leave) * (1 - this.explodeNow * 0.5);

    // A luz acompanha a câmera: o lado visível nunca fica no escuro.
    this.lights.rotation.y = this.az - 0.45;
    const d = this.distance();
    this.camera.position.set(Math.sin(this.az) * Math.cos(this.el) * d, Math.sin(this.el) * d, Math.cos(this.az) * Math.cos(this.el) * d);
    this.camera.lookAt(0, 0, 0);
    this.arrow?.update(this.camera.position, this.clock);
    this.renderer.render(this.scene, this.camera);
  };

  // ---------- Gestos ----------

  private point(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    return new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  }

  private cast(e: PointerEvent) {
    this.root.updateMatrixWorld();
    this.ray.setFromCamera(this.point(e), this.camera);
    return this.ray.intersectObjects(this.parts.map((p) => p.mesh), false)[0];
  }

  private readonly down = (e: PointerEvent) => {
    if (this.drag || this.orbit || !this.puzzle || this.leaving) return;
    this.canvas.setPointerCapture(e.pointerId);
    this.events.onGrab?.();
    const hit = this.cast(e);
    if (!hit || !hit.face) {
      this.orbit = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.spinVel = 0;
      return;
    }
    if (this.interactive) this.flush();
    const piece = hit.object.userData.piece as number;
    const inside = hit.face.normal.toArray();
    const sticker = this.puzzle.stickerAt(piece, inside);
    const normal = new Vector3(...(sticker?.facet.plane.n ?? inside)).applyQuaternion(hit.object.quaternion);
    const point = this.root.worldToLocal(hit.point.clone());
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const screen = (p: Vector3) => {
      const v = this.root.localToWorld(p.clone()).project(this.camera);
      return new Vector2((v.x * w) / 2, (-v.y * h) / 2);
    };
    const at = screen(point);
    const options = this.interactive
      ? this.puzzle.axes.flatMap((axis, a) => {
          const layer = this.puzzle.layer(piece, this.state[piece], a);
          const want = this.events.want;
          // Giro largo pedido: qualquer camada do conjunto leva as outras junto.
          const mask = axis.grab[layer] && want?.axis === a && (want.mask >> layer) & 1 ? want.mask : axis.grab[layer];
          if (!mask) return [];
          const dir = new Vector3(...axis.dir);
          const tangent = dir.clone().cross(point);
          const s = screen(point.clone().addScaledVector(tangent, 0.02)).sub(at).divideScalar(0.02);
          return s.length() < 1 ? [] : [{ axis: a, mask, s, weak: Math.abs(dir.dot(normal)) > 0.95 }];
        })
      : [];
    const strong = options.filter((o) => !o.weak);
    this.drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, piece, face: sticker?.face ?? -1,
      options: strong.length ? strong : options, angle: 0, time: e.timeStamp, speed: 0,
    };
  };

  private readonly move = (e: PointerEvent) => {
    if (this.orbit?.id === e.pointerId) {
      const dx = e.clientX - this.orbit.x;
      const dy = e.clientY - this.orbit.y;
      this.azTo -= dx * 0.009;
      this.elTo = Math.min(1.45, Math.max(-1.45, this.elTo + dy * 0.009));
      this.spinVel = -dx * 0.25;
      this.orbit.x = e.clientX;
      this.orbit.y = e.clientY;
      return;
    }
    const d = this.drag;
    if (!d || d.id !== e.pointerId) {
      if (e.pointerType === 'mouse' && !this.busy && this.puzzle) this.canvas.style.cursor = this.cast(e) ? (this.interactive ? 'grab' : 'pointer') : 'move';
      return;
    }
    const v = new Vector2(e.clientX - d.x, e.clientY - d.y);
    if (!d.pick) {
      if (v.length() < 7) return;
      d.moved = true;
      if (!d.options.length) {
        // Sem camada para girar: o gesto vira rotação da câmera.
        this.drag = null;
        this.orbit = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      const top = Math.max(...d.options.map((o) => o.s.length()));
      const score = (o: (typeof d.options)[number]) => (Math.abs(v.dot(o.s)) / (v.length() * o.s.length())) * Math.min(1, (o.s.length() / top) * 2);
      const best = d.options.reduce((a, b) => (score(b) > score(a) ? b : a));
      if (this.puzzle.blocked(this.state, best)) {
        this.drag = null;
        this.nudge();
        this.events.onReject?.(null);
        return;
      }
      d.pick = { ...best, parts: this.moving(best) };
      this.canvas.style.cursor = 'grabbing';
    }
    const angle = v.dot(d.pick.s) / d.pick.s.lengthSq();
    const dt = Math.max(1, e.timeStamp - d.time) / 1000;
    d.speed = d.speed * 0.6 + ((angle - d.angle) / dt) * 0.4;
    d.angle = angle;
    d.time = e.timeStamp;
  };

  private readonly up = (e: PointerEvent) => {
    if (this.orbit?.id === e.pointerId) {
      this.orbit = null;
      return;
    }
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    this.canvas.style.cursor = 'grab';
    if (!d.pick) {
      if (!d.moved && e.type === 'pointerup') this.events.onTap?.(d.piece, d.face);
      return;
    }
    const { axis, mask, parts } = d.pick;
    const { step } = this.puzzle.axes[axis];
    const flick = e.timeStamp - d.time < 60 ? d.speed * 0.12 : 0;
    const raw = (d.angle + flick) / step;
    let turns = Math.abs(raw) > 0.28 && Math.abs(raw) < 1 ? Math.sign(raw) : Math.round(raw);
    if (this.puzzle.wrap(axis, turns) === 0) turns = 0;
    const move = this.puzzle.named({ axis, mask, turns: this.puzzle.wrap(axis, turns) });
    const ok = turns !== 0 && (this.events.allow?.(move) ?? true);
    if (ok) {
      this.start({ move, parts, from: d.angle, to: turns * step, t: 0, ms: 170, commit: true, done: () => this.events.onMove?.(move) });
    } else {
      this.start({ move, parts, from: d.angle, to: 0, t: 0, ms: turns ? 480 : 160, commit: false, bounce: turns !== 0 });
      if (turns) this.events.onReject?.(move);
    }
  };
}
