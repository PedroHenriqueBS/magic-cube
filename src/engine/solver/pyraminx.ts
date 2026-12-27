import { len } from '../geometry';
import type { Puzzle, State } from '../puzzle';
import { ALG } from './algs';
import { Tracker } from './tracker';
import type { SolveStep } from './tracker';

export function solvePyraminx(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, 'centro');
  const at = (kind: string, axis: number) =>
    p.pieces.findIndex((q) => q.kind === kind && q.center.every((c, k) => Math.abs(c / len(q.center) - p.axes[axis].dir[k]) < 1e-2));
  const names = ['U', 'L', 'R', 'B'];
  const centers = names.map((_, a) => at('centro', a));
  const tips = names.map((_, a) => at('ponta', a));
  const base = t.select('meio', 0);
  const top = t.select('meio').filter((i) => !base.includes(i));

  // Os eixos podem estar em qualquer vértice: o que importa é cada ponta combinar com o centro logo abaixo.
  const tipMoves = names.flatMap((n) => [n.toLowerCase(), `${n.toLowerCase()}'`]);
  t.commit('Pontas', 'Alinhe as pontas', 'Cada ponta gira sozinha. Gire até ela ficar com as mesmas cores da peça logo abaixo.', t.search(tipMoves, [...tips, ...centers], (s) => tips.every((c, a) => s[c] === s[centers[a]])), tips);
  t.commit('Centros', 'Alinhe os centros', 'Gire cada vértice até os três centros de cada lado mostrarem a mesma cor.', t.search(names.flatMap((n) => [n, `${n}'`]), [...tips, ...centers], (s) => centers.every((c) => t.done(c, s))), centers);

  const corner = centers.slice(1);
  if (p.facing(0, t.frame()) !== 0) {
    throw new Error('Pyraminx fora da posição inicial');
  }
  for (;;) {
    const solved = base.filter((e) => t.done(e));
    if (solved.length === 3) break;
    const before = t.s;
    const path = t.search(['U', "U'", 'y', "y'", "R U' R'", "R U R'", "L' U L", "L' U' L"], [...base, ...corner], (s) =>
      base.filter((e) => t.done(e, s)).length > solved.length && solved.every((e) => t.done(e, s)) && corner.every((c) => t.done(c, s)));
    const after = path.reduce((s, a) => t.apply(s, p.parse(a)), before);
    const target = base.find((e) => t.done(e, after) && !solved.includes(e))!;
    t.commit('Base', `Meio ${solved.length + 1} de 3`, `Encaixe o meio ${t.label(target)} na base: abra espaço com um vértice, gire o topo e feche.`, path, [target]);
  }
  const all = [...top, ...centers, ...tips, ...base];
  t.commit('Topo', 'Os três últimos meios', `Faltam só os meios de cima. ${ALG.pyraCycle} troca os três de lugar e ${ALG.pyraFlip} vira dois deles.`, t.search(['U', "U'", 'y', "y'", ALG.pyraCycle, ALG.pyraCycle2, ALG.pyraFlip], all, (s) => all.every((i) => t.done(i, s))), top);
  return t.steps;
}
