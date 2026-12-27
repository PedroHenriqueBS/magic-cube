import type { Piece } from '../engine/puzzle';
import { FACE } from '../engine/puzzles';
import { ALG } from '../engine/solver';
import { has, repeat } from './types';
import type { Course } from './types';

const white = (p: Piece) => has(p, FACE.D);
const corner = (p: Piece) => p.kind === 'quina';

export const courseSkewb: Course = {
  id: 'skewb',
  summary: 'Um lado feito com a intuição e um só algoritmo, de quatro giros, para todo o resto.',
  hold: 'Segure com o amarelo em cima e o verde na frente.',
  stages: [
    { id: 'pecas', title: 'Conheça as peças', kind: 'pieces', goal: 'São só 14 peças: oito quinas e seis centros. Os cortes passam na diagonal, então cada giro move metade do cubo.' },
    { id: 'giros', title: 'Leia os giros', kind: 'notation', goal: 'Aqui quem gira são os cantos. F é frente, B é trás, R é direita e L é esquerda. FR é o canto de cima, na frente à direita.' },
    {
      id: 'quinas-brancas', title: 'As quinas brancas', kind: 'cases',
      goal: 'Deixe o centro branco embaixo e encaixe as quatro quinas brancas, com as cores dos lados combinando.',
      tip: 'Escolha uma quina, deixe o branco no chão e use-a como referência para as outras. Quina branca presa no lugar errado sai com um giro qualquer do canto acima dela.',
      focus: white, ready: (p) => white(p) && !(corner(p) && has(p, FACE.R) && has(p, FACE.F)),
      cases: [
        { id: 'um-giro', tab: 'Um giro', look: 'O lugar vazio está na frente, à direita. A quina está em cima, à esquerda, com o branco virado para a esquerda.', alg: ["FR'"], text: 'Um giro do canto já leva a quina para baixo. Se ela estivesse atrás à direita, com o branco virado para trás, seria FR.' },
        { id: 'frente', tab: 'Branco na frente', look: 'A quina está no mesmo lugar, mas o branco aponta para você.', alg: ["FL FR' FL'"], text: 'O primeiro giro vira a quina, o segundo encaixa e o terceiro devolve o que saiu do lugar.' },
        { id: 'cima', tab: 'Branco em cima', look: 'A quina está no mesmo lugar, com o branco apontando para o teto.', alg: ["FR BR' FR BR"], text: 'Quatro giros: a quina passeia por trás e chega ao lugar já virada.' },
      ],
    },
    {
      id: 'quinas-de-cima', title: 'As quinas de cima', kind: 'cases',
      goal: 'Deixe o amarelo das quatro quinas de cima virado para o teto.',
      tip: 'Esta é a única sequência que você precisa decorar. Ela sempre usa os dois cantos da frente, em cima.',
      focus: (p) => white(p) || corner(p), ready: white,
      cases: [
        { id: 'uma', tab: 'Uma vez', look: 'Olhe a direita: as duas quinas de lá mostram o amarelo para o lado. Na esquerda, uma mostra para a frente e a outra para trás.', alg: [ALG.skewb], text: 'Uma vez e os quatro amarelos sobem.' },
        { id: 'duas', tab: 'Duas vezes', look: 'O contrário: o par virado para o lado está à esquerda.', alg: repeat(ALG.skewb, 2), text: 'Duas vezes, sem virar o cubo no meio.' },
        { id: 'diagonal', tab: 'Duas já certas', look: 'Duas quinas opostas já mostram o amarelo em cima: a da frente à esquerda e a de trás à direita.', alg: [ALG.skewb, 'y', ALG.skewb], text: 'A primeira vez leva ao caso anterior. Vire o cubo com y e repita.' },
      ],
    },
    {
      id: 'centros', title: 'Os centros', kind: 'cases',
      goal: 'Só faltam os cinco centros. A mesma sequência, repetida, troca eles de lugar.',
      tip: 'Se nenhum dos dois casos servir, faça o primeiro de qualquer posição e olhe de novo.',
      ready: (p) => corner(p) || white(p),
      cases: [
        { id: 'tres', tab: 'Três centros', look: 'Os centros da esquerda e da direita estão certos. Faltam o de cima, o da frente e o de trás.', alg: [ALG.skewb, 'y2', ALG.skewb], text: 'Uma vez, meia-volta no cubo inteiro, outra vez.' },
        { id: 'pares', tab: 'Dois pares', look: 'Só o centro de trás está certo. O de cima trocou com o da frente, e o da esquerda com o da direita.', alg: repeat(ALG.skewb, 3), text: 'Três vezes seguidas. As quinas voltam ao lugar e os dois pares se desfazem.' },
      ],
    },
    { id: 'cubo-inteiro', title: 'Resolva um cubo inteiro', kind: 'final', goal: 'Hora de juntar tudo. O site embaralha um Skewb e resolve com você, usando só o que você aprendeu.' },
  ],
};
