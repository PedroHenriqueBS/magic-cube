import type { Tracker } from './tracker';

interface Twist {
  alg: string;
  /** Lugar onde a quina é girada: em cima, na frente à direita. */
  home: number;
  /** Face de cima. */
  up: number;
  turns: string[];
  color: string;
}

/** Última etapa: gira cada quina no lugar, repetindo um algoritmo aos pares, e só o topo anda entre uma e outra. */
export function twistCorners(t: Tracker, stage: string, { alg, home, up, turns, color }: Twist) {
  const top = t.p.pieces.flatMap((q, i) => (q.kind === 'quina' && q.stickers.some((s) => s.face === up) ? [i] : []));
  const right = (i: number, s: Uint8Array) => t.p.facing(up, s[i]) === up;
  const front = (s: Uint8Array) => top.find((i) => t.slot(i, s[i]) === home)!;
  const wrong = top.filter((i) => !right(i, t.s)).length;
  const turn = (u: string) => (u ? t.apply(t.s, t.p.parse(u)) : t.s);
  for (let k = 1; k <= wrong; k++) {
    const spin = ['', ...turns].find((u) => !right(front(turn(u)), turn(u)))!;
    let s = turn(spin);
    const target = front(s);
    const algs = spin ? [spin] : [];
    while (!right(target, s)) {
      algs.push(alg, alg);
      s = t.apply(s, t.p.parse(`${alg} ${alg}`));
    }
    const reps = algs.filter((a) => a === alg).length;
    t.commit(
      stage,
      `Quina ${k} de ${wrong}`,
      `${spin ? 'Gire só o topo para trazer a próxima quina errada para a frente à direita' : 'Comece pela quina da frente à direita'} e repita ${alg} até o ${color} ficar em cima. Aqui foram ${reps} vezes. O resto parece bagunçado, mas volta no final.`,
      algs,
      [target],
    );
  }
  const last = turns.find((u) => top.every((i) => t.done(i, turn(u))));
  if (last) t.commit(stage, 'Último giro', 'Gire o topo até as cores das laterais baterem. Pronto!', [last], top);
}
