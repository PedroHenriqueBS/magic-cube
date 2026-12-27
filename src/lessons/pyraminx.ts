import type { Piece } from '../engine/puzzle';
import { ALG } from '../engine/solver';
import { has } from './types';
import type { Course } from './types';

const center = (p: Piece) => p.kind === 'centro';
const isTip = (p: Piece) => p.kind === 'ponta';
const baseEdge = (p: Piece) => p.kind === 'meio' && has(p, 0);
const lowCenter = (p: Piece) => p.kind === 'centro' && has(p, 0);

export const coursePyra: Course = {
  id: 'pyraminx',
  summary: 'Uma pirâmide com seis peças que importam de verdade. Rápida de aprender e muito divertida.',
  hold: 'Segure com o amarelo na base e o verde na frente.',
  stages: [
    { id: 'pecas', title: 'Conheça as peças', kind: 'pieces', goal: 'As pontas giram sozinhas e os centros nunca saem do vértice deles. O desafio de verdade são os seis meios.' },
    { id: 'giros', title: 'Leia os giros', kind: 'notation', goal: 'Cada letra é um vértice. Letra maiúscula gira duas camadas, minúscula gira só a ponta. Sempre no sentido horário, olhando para o vértice.' },
    {
      id: 'pontas-e-centros', title: 'Pontas e centros', kind: 'cases',
      goal: 'Faça cada lado mostrar uma cor só nas pontas e nos centros.',
      tip: 'Três centros da mesma cor em volta de um lado: é essa a cor daquele lado.',
      focus: (p) => isTip(p) || center(p),
      cases: [
        { id: 'pontas', tab: 'Pontas', look: 'As pontas não combinam com a peça logo abaixo delas.', alg: ['u', "l'", 'r', 'b'], text: 'Cada ponta se resolve com um giro. Elas não mexem em mais nada.' },
        { id: 'centros', tab: 'Centros', look: 'Pontas certas, mas os centros de cada lado têm cores diferentes.', alg: ["U'", 'L', "R'", 'B'], text: 'Gire cada vértice até os três centros do lado ficarem iguais. São no máximo quatro giros.' },
      ],
    },
    {
      id: 'base', title: 'A base', kind: 'cases',
      goal: 'Encaixe os três meios que têm amarelo.',
      tip: 'Gire o topo até a cor do meio que não é amarela ficar na frente certa. Ele vai parar à esquerda ou à direita.',
      focus: (p) => baseEdge(p) || lowCenter(p) || (isTip(p) && has(p, 0)), ready: (p) => lowCenter(p) || (isTip(p) && has(p, 0)),
      cases: [
        { id: 'esquerda', tab: 'Meio à esquerda', look: 'O verde está na frente e a peça está à esquerda do topo.', alg: ["R U' R'"], text: 'Abra com R, passe o topo e feche.' },
        { id: 'direita', tab: 'Meio à direita', look: 'O verde está na frente e a peça está à direita do topo.', alg: ["L' U L"], text: 'O espelho do anterior: abra com L\', passe o topo e feche.' },
      ],
    },
    {
      id: 'topo', title: 'O topo', kind: 'cases',
      goal: 'Só faltam três meios. Eles trocam de lugar em roda ou viram em pares.',
      tip: 'Depois da roda, dois meios podem continuar virados. Vire a pirâmide até os dois tocarem a frente e use o terceiro caso.',
      ready: (p) => lowCenter(p) || baseEdge(p),
      cases: [
        { id: 'roda', tab: 'Roda para um lado', look: 'Nenhum dos três meios está no lugar.', alg: [ALG.pyraCycle], text: 'O topo sempre gira para o mesmo lado: três vezes U\', com a direita abrindo e fechando.' },
        { id: 'roda-contraria', tab: 'Roda para o outro', look: 'Também estão todos fora do lugar, mas no sentido contrário.', alg: [ALG.pyraCycle2], text: 'O mesmo desenho com U no lugar de U\'. Na dúvida, faça um deles duas vezes.' },
        { id: 'virados', tab: 'Dois virados', look: 'Dois meios estão no lugar certo com as cores invertidas. Deixe os dois tocando a frente.', alg: [ALG.pyraFlip], text: 'Direita e esquerda abrem e fecham em volta de dois giros do topo.' },
      ],
    },
    { id: 'cubo-inteiro', title: 'Resolva a pirâmide inteira', kind: 'final', goal: 'Hora de juntar tudo. O site embaralha a pirâmide e resolve com você, usando só o que você aprendeu.' },
  ],
};
