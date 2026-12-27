import { cross, dot } from '../geometry';
import type { Puzzle, State } from '../puzzle';
import { ALG, times } from './algs';
import { twistCorners } from './twist';
import { Kit, Tracker } from './tracker';
import type { SolveStep } from './tracker';

const TURN_U = ['U', "U'", 'U2', "U2'"];
const TURN_Y = ['y', "y'", 'y2', "y2'"];
const flip = (m: string) => (m.endsWith("'") ? m.slice(0, -1) : `${m}'`);

/** Giros simples, "abre, gira, fecha" e os encaixes do 3x3, com cada face da frente no papel de topo. */
function inserts(p: Puzzle): string[] {
  const names = Object.keys(p.spec.named).filter((n) => n !== 'y').sort((a, b) => p.spec.named[a].axis - p.spec.named[b].axis);
  const turns = (n: string) => [n, `${n}'`, `${n}2`, `${n}2'`];
  const front = ['U', 'F', 'R', 'L', 'DR', 'DL'];
  const near = (a: string, b: string) => Math.abs(dot(p.axes[names.indexOf(a)].dir, p.axes[names.indexOf(b)].dir) - 1 / Math.sqrt(5)) < 0.01;
  const out = [...TURN_Y, ...names.flatMap(turns)];
  for (const x of front) {
    for (const y of names) {
      if (!near(x, y)) continue;
      for (const open of [x, `${x}'`]) {
        for (const turn of turns(y)) {
          out.push(`${open} ${turn} ${flip(open)}`);
          // Afasta primeiro o que já está pronto na frente, encaixa ao lado e traz tudo de volta.
          if (x !== 'F' && near('F', x)) for (const away of turns('F')) out.push(`${away} ${open} ${turn} ${flip(open)} ${flip(away)}`);
        }
      }
    }
  }
  for (const q of p.pieces) {
    if (q.kind !== 'quina') continue;
    let [a, b, c] = q.stickers.map((s) => s.face);
    // Ordem horária, vista de fora.
    if (dot(cross(p.axes[a].dir, p.axes[b].dir), p.axes[c].dir) > 0) [b, c] = [c, b];
    for (const [t, m, n] of [[a, b, c], [b, c, a], [c, a, b]].map((k) => k.map((i) => names[i]))) {
      if (!front.includes(t) || !front.includes(m) || !front.includes(n)) continue;
      out.push(`${t} ${m} ${t}' ${m}' ${t}' ${n}' ${t} ${n}`, `${t}' ${n}' ${t} ${n} ${t} ${m} ${t}' ${m}'`);
    }
  }
  return out;
}

let kit: Kit | null = null;

export function solveMegaminx(p: Puzzle, state: State): SolveStep[] {
  const t = new Tracker(p, state, 'centro');
  t.tidy = true;
  const up = p.spec.named.U.axis;
  const down = p.spec.named.D.axis;
  const low = ['DR', 'DBR', 'B', 'DBL', 'DL'].map((n) => p.spec.named[n].axis);
  const pick = (kind: string, onDown: boolean, onUp: boolean, lows: number) =>
    p.pieces.flatMap((q, i) => {
      const faces = q.stickers.map((s) => s.face);
      return q.kind === kind && faces.includes(down) === onDown && faces.includes(up) === onUp && faces.filter((f) => low.includes(f)).length === lows ? [i] : [];
    });
  kit ??= new Kit(p, inserts(p));
  const tools = kit;
  const solved: number[] = [];
  const stage = (name: string, pieces: number[], text: (label: string, algs: string[]) => string, title: (n: number) => string) => {
    let n = pieces.filter((i) => t.done(i)).length;
    const ready = pieces.filter((i) => t.done(i));
    while (n < pieces.length) {
      const { target, algs } = t.carry(pieces.filter((i) => !ready.includes(i)), [...solved, ...ready], tools);
      t.commit(name, title(n + 1), text(t.label(target), algs), algs, [target]);
      ready.push(target);
      n++;
    }
    solved.push(...pieces);
  };
  stage('Estrela branca', pick('meio', true, false, 1), (l) => `Leve o meio ${l} para baixo, com o branco no chão e a outra cor no lado igual.`, (n) => `Ponta ${n} de 5`);
  stage('Quinas brancas', pick('quina', true, false, 2), (l) => `Encaixe a quina ${l} entre os dois lados das cores dela, com o branco no chão.`, (n) => `Quina ${n} de 5`);
  stage('Meios de baixo', pick('meio', false, false, 2), (l) => `O meio ${l} entra entre dois lados de baixo. A face logo acima faz o papel do topo.`, (n) => `Meio ${n} de 5`);
  // Um "V" por vez: a quina de baixo de cada face e os dois meios ao lado dela.
  const rise = [...pick('quina', false, false, 2), ...pick('meio', false, false, 1)];
  const vees = ['F', 'R', 'BR', 'BL', 'L'].map((n) => rise.filter((i) => p.pieces[i].stickers.some((q) => q.face === p.spec.named[n].axis)));
  vees.forEach((vee, k) => {
    const [corner, ...sides] = vee;
    stage('Subir pelo meio', [corner], (l) => `Leve a quina ${l} para a ponta de baixo da face.`, () => `Face ${k + 1} de 5: a quina`);
    stage('Subir pelo meio', sides, (l) => `Encaixe o meio ${l} ao lado da quina. A face vizinha faz o papel do topo.`, (n) => `Face ${k + 1} de 5: meio ${n} de 2`);
  });
  stage('Última faixa', pick('quina', false, false, 1), (l) => `Encaixe a quina ${l} no vão entre dois lados.`, (n) => `Quina ${n} de 5`);
  stage('Última faixa', pick('meio', false, false, 0), (l) => `Encaixe o meio ${l} com o topo, como na segunda camada do 3x3.`, (n) => `Meio ${n} de 5`);

  const edges = pick('meio', false, true, 0);
  const corners = pick('quina', false, true, 0);
  const flat = (s: Uint8Array) => edges.every((e) => p.facing(up, s[e]) === up);
  if (!flat(t.s)) {
    const path = t.search([...TURN_U, ...TURN_Y, ALG.cross], edges, flat);
    t.commit('Estrela cinza', 'Forme a estrela', `Faça ${ALG.cross} até os cinco meios mostrarem cinza em cima. Aqui foi ${times(path.filter((a) => a === ALG.cross).length)}.`, path, edges);
  }
  t.commit('Alinhar a estrela', 'Pontas com os lados', `Gire o topo até o máximo de pontas combinar. Depois use ${ALG.megaEdges}, que troca três pontas de lugar.`, t.search([...TURN_U, ...TURN_Y, ALG.megaEdges], edges, (s) => edges.every((e) => t.done(e, s))), edges);
  t.commit('Posicionar quinas', 'Cada quina no seu canto', `${ALG.megaPlace} troca três quinas de lugar e não mexe em mais nada. Elas ainda podem ficar torcidas.`, t.search([...TURN_Y, ALG.megaPlace], [...corners, ...edges], (s) => corners.every((c) => t.placed(c, s))), corners);
  const home = corners.find((i) => ['F', 'R'].every((n) => p.pieces[i].stickers.some((q) => q.face === p.spec.named[n].axis)))!;
  twistCorners(t, 'Girar quinas', { alg: ALG.megaTwist, home, up, turns: TURN_U, color: 'cinza' });
  return t.steps;
}
