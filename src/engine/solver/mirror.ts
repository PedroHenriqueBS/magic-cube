import { getPuzzle } from '../puzzles';
import type { Puzzle, State } from '../puzzle';
import { solve3x3 } from './cube';
import type { SolveStep } from './tracker';

const reps = (text: string) => /Aqui fo(?:i|ram) [^.]+\./.exec(text)?.[0] ?? '';

/** Os mesmos passos do 3x3, explicados pelo tamanho das peças. */
const WORDS: Record<string, { stage: string; title?: string; text: (s: SolveStep) => string }> = {
  Preparar: { stage: 'Preparar', text: () => 'Vire o cubo inteiro até a camada mais fina ficar na frente e a segunda mais fina ficar embaixo.' },
  Margarida: { stage: 'Meios da base, em cima', text: () => 'Leve o meio em destaque para o topo, ao lado do centro, com a parte da base virada para cima.' },
  'Cruz branca': { stage: 'Cruz da base', text: () => 'Gire o topo até o meio em destaque ficar no mesmo nível do centro da frente. Depois faça F2 para descer a peça.' },
  'Quinas brancas': { stage: 'Quinas da base', text: (s) => `Deixe a quina em destaque em cima do lugar dela, na frente à direita, e repita R U R' U' até ela encaixar sem degrau. ${reps(s.text)}` },
  'Segunda camada': {
    stage: 'Segunda camada',
    text: (s) => (s.text.includes('preso') ? 'O meio em destaque estava preso no lugar errado. Primeiro ele sai, com um encaixe qualquer. Depois entra no lugar certo.' : `Nivele o meio em destaque com o centro da frente. Ele encaixa à ${/(direita|esquerda)\.$/.exec(s.text)?.[1] ?? 'direita'}, sem degrau.`),
  },
  'Cruz amarela': { stage: 'Cruz do topo', text: (s) => `Deixe os quatro meios de cima na altura do centro. Faça F R U R' U' F'. ${reps(s.text)}` },
  'Alinhar a cruz': { stage: 'Alinhar a cruz', title: 'Laterais niveladas', text: () => "Agora as laterais: quando dois meios vizinhos já estão nivelados, deixe um atrás e outro à direita e faça R U R' U R U2 R' U." },
  'Posicionar quinas': { stage: 'Posicionar quinas', text: () => "Ache uma quina que já é do canto em que está, mesmo torcida, e deixe-a na frente à direita. Faça U R U' L' U R' U' L até todas chegarem ao lugar." },
  'Girar quinas': { stage: 'Girar quinas', text: (s) => (s.title === 'Último giro' ? 'Gire o topo até as laterais ficarem lisas. Pronto!' : `Repita R' D' R D até a quina da frente à direita ficar no nível do topo. ${reps(s.text)} Entre uma quina e outra, gire só o topo.`) },
};

/** O Mirror é um 3x3 por dentro: resolve o 3x3 equivalente e traduz de volta. */
export function solveMirror(p: Puzzle, state: State): SolveStep[] {
  const p3 = getPuzzle('3x3');
  const key = (q: Puzzle, i: number) => [0, 1, 2].map((a) => q.layer(i, 0, a)).join('');
  const place = new Map(p.pieces.map((_, i) => [key(p, i), i]));
  const twin = p3.pieces.map((_, j) => place.get(key(p3, j))!);
  return solve3x3(p3, Uint8Array.from(twin, (i) => state[i])).map((s) => {
    const words = WORDS[s.stage];
    return { stage: words.stage, title: words.title ?? s.title, text: words.text(s).trim(), moves: s.moves.flatMap((m) => p.parse(m.name)), pieces: s.pieces.map((j) => twin[j]) };
  });
}
