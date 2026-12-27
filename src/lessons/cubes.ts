import type { Piece } from '../engine/puzzle';
import { FACE } from '../engine/puzzles';
import { ALG } from '../engine/solver';
import { has, repeat } from './types';
import type { Case, Course } from './types';

const center = (p: Piece) => p.kind === 'centro';
const cross = (p: Piece) => p.kind === 'meio' && has(p, FACE.D);
const whiteCorner = (p: Piece) => p.kind === 'quina' && has(p, FACE.D);
const middle = (p: Piece) => p.kind === 'meio' && !has(p, FACE.D) && !has(p, FACE.U);
const topEdge = (p: Piece) => p.kind === 'meio' && has(p, FACE.U);
const crossDone = (p: Piece) => center(p) || cross(p);
const firstLayer = (p: Piece) => crossDone(p) || whiteCorner(p);
const twoLayers = (p: Piece) => firstLayer(p) || middle(p);

const cornerCases: Case[] = [
  {
    id: 'direita',
    tab: 'Branco à direita',
    look: 'A quina está em cima do lugar dela e o branco aponta para a direita.',
    alg: repeat(ALG.corner, 1),
    text: 'Uma única vez já encaixa. Repare no movimento: a coluna sobe, o topo traz a quina e a coluna desce com ela.',
  },
  {
    id: 'cima',
    tab: 'Branco em cima',
    look: 'O branco da quina aponta para o teto.',
    alg: repeat(ALG.corner, 3),
    text: 'A mesma sequência, três vezes. A cada repetição a quina entra e sai, sempre virando um pouco.',
  },
  {
    id: 'frente',
    tab: 'Branco na frente',
    look: 'O branco da quina aponta para você.',
    alg: repeat(ALG.corner, 5),
    text: 'Cinco vezes. Parece muito, mas você só precisa saber quatro giros e observar quando o branco chega embaixo.',
  },
];

const twistCases: Case[] = [
  {
    id: 'direita-frente',
    tab: 'Duas quinas torcidas',
    look: 'Tudo no lugar, mas duas quinas do topo não mostram o amarelo em cima.',
    alg: [...repeat(ALG.twist, 2), 'U', ...repeat(ALG.twist, 4), "U'"],
    text: 'Repita até o amarelo da quina da frente à direita ficar em cima. Depois gire só o topo para trazer a próxima e repita. No meio do caminho o cubo parece estragado. Confie: ele volta.',
  },
  {
    id: 'frente-direita',
    tab: 'O caso contrário',
    look: 'As mesmas duas quinas, torcidas para o outro lado.',
    alg: [...repeat(ALG.twist, 4), 'U', ...repeat(ALG.twist, 2), "U'"],
    text: 'Agora a primeira pede quatro repetições e a segunda, duas. Cada quina leva sempre 2 ou 4 vezes, nunca um número ímpar.',
  },
];

const placeAlone: Case = {
  id: 'uma-certa',
  tab: 'Uma no lugar',
  look: 'Uma quina do topo já está no canto certo, mesmo que torcida. Deixe-a na frente à direita.',
  alg: [ALG.place],
  text: 'As outras três trocam de lugar entre si. Se não der certo de primeira, faça de novo com o cubo na mesma posição.',
};

export const course3: Course = {
  id: '3x3',
  summary: 'O método de camadas: você monta o cubo de baixo para cima, com poucos algoritmos.',
  hold: 'Segure com o amarelo em cima e o verde na frente.',
  stages: [
    { id: 'pecas', title: 'Conheça as peças', kind: 'pieces', goal: 'O cubo não é feito de 54 quadradinhos soltos. São 26 peças de três tipos, e cada uma só cabe em lugares do seu tipo.' },
    { id: 'giros', title: 'Leia os giros', kind: 'notation', goal: 'Cada letra é um lado do cubo. A letra sozinha gira no sentido horário, como se você olhasse para aquele lado de frente.' },
    {
      id: 'margarida', title: 'A margarida', kind: 'cases',
      goal: 'Junte os quatro meios brancos em volta do centro amarelo, como pétalas.',
      tip: 'Antes de subir uma peça, veja se já existe uma pétala naquele lugar. Se existir, gire o topo para tirá-la do caminho.',
      focus: (p) => cross(p) || (center(p) && has(p, FACE.U)),
      cases: [
        { id: 'lado', tab: 'Na camada do meio', look: 'O meio branco está na camada do meio, com o branco virado para você.', alg: ['R'], base: 'F2 R2 B2 L2', text: 'Um giro do lado leva a peça para cima. Se ela estivesse à esquerda, seria a mesma ideia com L\'.' },
        { id: 'baixo', tab: 'Embaixo', look: 'O branco está virado para o chão.', alg: ['F2'], base: 'F2 R2 B2 L2', text: 'Meia-volta na face em que a peça está: ela sai de baixo e chega ao topo já com o branco para cima.' },
        { id: 'virado', tab: 'Virado de lado', look: 'A peça está no topo, mas o branco aponta para você.', alg: ['F', 'R'], base: 'F2 R2 B2 L2', text: 'O primeiro giro leva a peça para a camada do meio. O segundo sobe com o branco virado para cima.' },
      ],
    },
    {
      id: 'cruz-branca', title: 'A cruz branca', kind: 'cases',
      goal: 'Desça cada pétala para a base, casando a cor do lado com o centro.',
      tip: 'O centro nunca muda de lugar. É ele que diz qual é a cor de cada lado.',
      focus: crossDone,
      cases: [
        { id: 'uma', tab: 'Uma pétala', look: 'Olhe a cor lateral da pétala e gire o topo até ela encontrar o centro igual.', alg: ["U'", 'F2'], text: 'Cores casadas, meia-volta na frente. O branco desce para a base.' },
        { id: 'todas', tab: 'As quatro seguidas', look: 'Aqui as quatro pétalas já estão casadas com os centros.', alg: ['F2', 'y F2', 'y F2', 'y F2'], text: 'O giro y vira o cubo inteiro na sua mão, para você trabalhar sempre de frente.' },
      ],
    },
    {
      id: 'quinas-brancas', title: 'As quinas brancas', kind: 'cases',
      goal: 'Complete a primeira camada com um único algoritmo de quatro giros.',
      tip: 'Uma quina branca ficou presa embaixo no lugar errado? Faça a sequência uma vez com ela na frente à direita: ela sobe, e aí você a encaixa.',
      focus: firstLayer, ready: crossDone, cases: cornerCases,
    },
    {
      id: 'segunda-camada', title: 'A segunda camada', kind: 'cases',
      goal: 'Encaixe os quatro meios que não têm amarelo.',
      tip: 'Se todos os meios do topo têm amarelo e ainda falta algum lugar, faça um encaixe qualquer ali para expulsar a peça errada.',
      focus: twoLayers, ready: firstLayer,
      cases: [
        { id: 'direita', tab: 'Vai para a direita', look: 'O meio casou com o centro da frente e a cor de cima é a do lado direito.', alg: [ALG.right], text: 'O topo se afasta do destino, a coluna abre, o par se forma e entra junto.' },
        { id: 'esquerda', tab: 'Vai para a esquerda', look: 'O meio casou com o centro da frente e a cor de cima é a do lado esquerdo.', alg: [ALG.left], text: 'É o espelho do caso anterior. Quem aprende um aprende o outro.' },
      ],
    },
    {
      id: 'cruz-amarela', title: 'A cruz amarela', kind: 'cases',
      goal: 'Forme uma cruz no topo. Por enquanto, ignore as cores dos lados.',
      tip: 'Só o que está virado para cima importa. Olhe o cubo de cima e procure ponto, L ou linha.',
      focus: (p) => twoLayers(p) || topEdge(p), ready: twoLayers,
      cases: [
        { id: 'linha', tab: 'Linha', look: 'O amarelo forma uma linha. Deixe-a deitada, da esquerda para a direita.', alg: [ALG.cross], text: 'Uma vez e a cruz aparece.' },
        { id: 'l', tab: 'L', look: 'O amarelo forma um L. Deixe-o apontando para trás e para a esquerda, como 9 horas no relógio.', alg: repeat(ALG.cross, 2), text: 'A primeira vez transforma o L em linha. A segunda transforma a linha em cruz.' },
        { id: 'ponto', tab: 'Só o ponto', look: 'Nenhum meio do topo mostra amarelo em cima.', alg: [ALG.cross, 'U2', ...repeat(ALG.cross, 2)], text: 'O ponto vira L. Depois de U2, o L fica na posição certa e você continua como no caso anterior.' },
      ],
    },
    {
      id: 'alinhar-cruz', title: 'Alinhe a cruz', kind: 'cases',
      goal: 'Faça as pontas da cruz amarela combinarem com os centros dos lados.',
      tip: 'Gire o topo e conte: sempre dá para fazer pelo menos dois lados combinarem ao mesmo tempo.',
      focus: (p) => twoLayers(p) || topEdge(p), ready: twoLayers,
      cases: [
        { id: 'vizinhos', tab: 'Dois vizinhos', look: 'Dois lados vizinhos já combinam. Deixe um atrás e o outro à direita.', alg: [ALG.edges], text: 'Os dois que faltam trocam de lugar. O último U acerta o topo.' },
        { id: 'opostos', tab: 'Dois opostos', look: 'Os lados que combinam estão frente a frente: esquerda e direita.', alg: [ALG.edges, 'U', 'y', ALG.edges], text: 'Faça uma vez para sair desse caso. Ajuste o topo, vire o cubo e pronto: agora são dois vizinhos.' },
      ],
    },
    {
      id: 'posicionar-quinas', title: 'Quinas no lugar', kind: 'cases',
      goal: 'Leve cada quina amarela para o canto das suas três cores. Ela pode ficar torcida.',
      tip: 'Uma quina está no canto certo quando tem as mesmas três cores dos lados que ela toca, em qualquer ordem.',
      ready: (p) => twoLayers(p) || topEdge(p),
      cases: [
        placeAlone,
        { id: 'nenhuma', tab: 'Nenhuma no lugar', look: 'Você procurou nos quatro cantos e nenhuma quina está certa.', alg: [ALG.place, 'y', ALG.place], text: 'Faça uma vez de qualquer posição. Agora uma quina está certa: traga-a para a frente à direita e repita.' },
      ],
    },
    {
      id: 'girar-quinas', title: 'O giro final', kind: 'cases',
      goal: 'Vire as quinas amarelas para cima, uma de cada vez.',
      tip: 'Não vire o cubo inteiro nesta etapa. Entre uma quina e outra, gire só o topo.',
      ready: (p) => twoLayers(p) || topEdge(p), cases: twistCases,
    },
    { id: 'cubo-inteiro', title: 'Resolva um cubo inteiro', kind: 'final', goal: 'Hora de juntar tudo. O site embaralha um cubo e resolve com você, usando só o que você aprendeu.' },
  ],
};

export const course2: Course = {
  id: '2x2',
  summary: 'Só quinas. É o melhor lugar para começar e usa três algoritmos do 3x3.',
  hold: 'Segure com o amarelo em cima e o verde na frente.',
  stages: [
    { id: 'pecas', title: 'Conheça as peças', kind: 'pieces', goal: 'O 2x2 tem só oito peças, todas quinas. Sem centros, quem define a cor de cada lado é a primeira quina que você escolher.' },
    { id: 'giros', title: 'Leia os giros', kind: 'notation', goal: 'Cada letra é um lado do cubo. A letra sozinha gira no sentido horário, como se você olhasse para aquele lado de frente.' },
    {
      id: 'primeira-camada', title: 'A primeira camada', kind: 'cases',
      goal: 'Escolha uma quina branca, deixe o branco para baixo e encaixe as outras três ao lado dela.',
      tip: 'As cores laterais de duas quinas vizinhas precisam combinar. Branco embaixo sozinho não basta.',
      focus: whiteCorner, cases: cornerCases,
    },
    {
      id: 'posicionar-quinas', title: 'Quinas no lugar', kind: 'cases',
      goal: 'Leve cada quina amarela para o canto das suas três cores. Ela pode ficar torcida.',
      tip: 'Gire o topo e conte quantas quinas ficam no canto certo. Pare quando for só uma ou quando forem todas.',
      ready: whiteCorner, cases: [placeAlone],
    },
    {
      id: 'girar-quinas', title: 'O giro final', kind: 'cases',
      goal: 'Vire as quinas amarelas para cima, uma de cada vez.',
      tip: 'Não vire o cubo inteiro nesta etapa. Entre uma quina e outra, gire só o topo.',
      ready: whiteCorner, cases: twistCases,
    },
    { id: 'cubo-inteiro', title: 'Resolva um cubo inteiro', kind: 'final', goal: 'Hora de juntar tudo. O site embaralha um 2x2 e resolve com você, usando só o que você aprendeu.' },
  ],
};
