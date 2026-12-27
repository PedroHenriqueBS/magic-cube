import type { Piece } from '../engine/puzzle';
import { getPuzzle } from '../engine/puzzles';
import { ALG } from '../engine/solver';
import { has, repeat } from './types';
import type { Case, Course } from './types';

const face = (name: string) => getPuzzle('megaminx').spec.named[name].axis;
const LOW = ['DR', 'DBR', 'B', 'DBL', 'DL'];
const on = (p: Piece, name: string) => has(p, face(name));
const lows = (p: Piece) => LOW.filter((n) => on(p, n)).length;

const center = (p: Piece) => p.kind === 'centro';
const edge = (p: Piece) => p.kind === 'meio';
const star = (p: Piece) => (center(p) && lows(p) + Number(on(p, 'D')) > 0) || (edge(p) && on(p, 'D'));
const base = (p: Piece) => star(p) || on(p, 'D');
const walls = (p: Piece) => base(p) || (edge(p) && lows(p) === 2);
/** Tudo o que toca um lado de baixo, menos as quinas entre dois lados de cima. */
const vee = (p: Piece) => walls(p) || center(p) || (lows(p) > 0 && !(p.kind === 'quina' && lows(p) === 1));
const belt = (p: Piece) => vee(p) || !on(p, 'U');
const topEdge = (p: Piece) => edge(p) && on(p, 'U');
const front = (p: Piece) => on(p, 'F');

const twist: Case[] = [
  { id: 'primeira', tab: 'Duas quinas torcidas', look: 'Tudo no lugar, mas duas quinas do topo não mostram o cinza em cima.', alg: [...repeat(ALG.megaTwist, 2), 'U', ...repeat(ALG.megaTwist, 4), "U'"], text: 'Repita até o cinza da quina da frente à direita ficar em cima. Gire só o topo para trazer a próxima e repita. É o giro final do 3x3, com DR no papel de D.' },
  { id: 'segunda', tab: 'O caso contrário', look: 'As mesmas duas quinas, torcidas para o outro lado.', alg: [...repeat(ALG.megaTwist, 4), 'U', ...repeat(ALG.megaTwist, 2), "U'"], text: 'Agora são quatro repetições na primeira e duas na segunda. Sempre 2 ou 4, nunca um número ímpar.' },
];

export const courseMegaminx: Course = {
  id: 'megaminx',
  summary: 'O 3x3 com doze lados. Você sobe camada por camada e reaproveita quase todos os algoritmos.',
  hold: 'Segure com o branco embaixo e o laranja na frente.',
  stages: [
    { id: 'pecas', title: 'Conheça as peças', kind: 'pieces', goal: 'São 62 peças, mas dos mesmos três tipos do 3x3: quinas, meios e centros. Cada lado tem cinco quinas e cinco meios.' },
    { id: 'giros', title: 'Leia os giros', kind: 'notation', goal: 'Cada lado tem um nome. Os de cima são F, R, L, BR e BL, em volta do U. Os de baixo começam com D, e o B fica atrás, embaixo.' },
    {
      id: 'estrela-branca', title: 'A estrela branca', kind: 'cases',
      goal: 'Encaixe os cinco meios brancos em volta do centro branco, no chão, cada um no lado da sua outra cor.',
      tip: 'Nesta etapa quase tudo está livre. Tente levar a peça sozinho antes de assistir.',
      focus: star,
      cases: [
        { id: 'descer', tab: 'Só descer', look: 'O meio branco e roxo está entre o lado laranja e o roxo. O roxo já está no lado certo.', alg: ["DR2'"], text: 'Gire o lado da cor certa até o branco chegar ao chão.' },
        { id: 'aproximar', tab: 'Aproximar e descer', look: 'O meio está mais acima, entre a frente e a direita, com o branco na frente.', alg: ["F DR2'"], text: 'Primeiro leve o meio para o lado da outra cor. Aí o caso vira o anterior.' },
        { id: 'virado', tab: 'Branco em cima', look: 'O meio está no topo, com o branco virado para o teto.', alg: ["F R' DR2"], text: 'Dois giros aproximam a peça pelo outro lado, já virada. O terceiro desce.' },
      ],
    },
    {
      id: 'quinas-brancas', title: 'As quinas brancas', kind: 'cases',
      goal: 'Encaixe as cinco quinas brancas entre os lados de baixo.',
      tip: 'O lado F faz o papel do topo. É a mesma sequência das quinas do 3x3, com outros nomes.',
      focus: base, ready: star,
      cases: [
        { id: 'direita', tab: 'Branco à direita', look: 'A quina está logo acima do lugar dela, na ponta de baixo do lado F. O branco aponta para a direita.', alg: ["DR F DR' F'"], text: 'Abre o lado, passa a quina, fecha e volta. Como no 3x3.' },
        { id: 'frente', tab: 'Branco na frente', look: 'A quina está no mesmo lugar, com o branco no lado F.', alg: repeat("DR F DR' F'", 3), text: 'Três vezes. A quina entra e sai, sempre virando um pouco.' },
        { id: 'esquerda', tab: 'Branco à esquerda', look: 'A quina está no mesmo lugar, com o branco apontando para a esquerda.', alg: repeat("DR F DR' F'", 5), text: 'Cinco vezes. Se preferir, faça uma vez a sequência espelhada: DL\' F\' DL F.' },
      ],
    },
    {
      id: 'meios-de-baixo', title: 'Os meios de baixo', kind: 'cases',
      goal: 'Encaixe os cinco meios que ficam entre dois lados de baixo.',
      tip: 'Continue pensando no lado F como topo. O encaixe é o da segunda camada do 3x3.',
      focus: walls, ready: base,
      cases: [
        { id: 'direita', tab: 'Vai para a direita', look: 'O meio está entre F e DL e já combina com o DL. A cor que está no F é a do DR.', alg: ["F DR F' DR' F' DL' F DL"], text: 'O topo se afasta do destino, o par se forma e entra junto.' },
        { id: 'esquerda', tab: 'Vai para a esquerda', look: 'O meio está entre F e DR e já combina com o DR. A cor que está no F é a do DL.', alg: ["F' DL' F DL F DR F' DR'"], text: 'O espelho do anterior.' },
      ],
    },
    {
      id: 'subir', title: 'Subir pelo meio', kind: 'cases',
      goal: 'Em cada lado de cima, monte um V: a quina da ponta de baixo e os dois meios ao lado dela.',
      tip: 'Faça um lado por vez e vire o Megaminx com y para o próximo. São cinco lados iguais.',
      focus: vee, ready: (p) => vee(p) && !front(p),
      cases: [
        { id: 'quina', tab: 'A quina', look: 'A quina certa já está neste lado, com a cor dele virada para você.', alg: ['F2'], text: 'Gire o lado até a quina descer para a ponta. Se ela estiver no topo ou em outro lado, traga-a para cá primeiro.' },
        { id: 'meio-direita', tab: 'Meio da direita', look: 'A quina está pronta. O meio que vai entre F e DR está no topo, à esquerda.', alg: ["F2' R' U' R F2"], text: 'F2\' tira a quina do caminho sem perdê-la. O R abre, o topo traz o meio, o R fecha, e F2 devolve tudo junto.' },
        { id: 'meio-esquerda', tab: 'Meio da esquerda', look: 'A quina está pronta. O meio que vai entre F e DL está no topo, à direita.', alg: ["F2 L U L' F2'"], text: 'O espelho do anterior, agora com o L.' },
      ],
    },
    {
      id: 'ultima-faixa', title: 'A última faixa', kind: 'cases',
      goal: 'Faltam cinco quinas e cinco meios, um de cada entre os lados de cima. Agora o topo é o topo de verdade.',
      tip: 'Primeiro as cinco quinas, depois os cinco meios. Vire o Megaminx com y entre um e outro.',
      focus: belt, ready: vee,
      cases: [
        { id: 'quina', tab: 'A quina', look: 'A quina está no topo, à esquerda, com a cor da frente virada para cima.', alg: ["R U' R'"], text: 'Abre, passa a quina e fecha. Se ela estiver virada de outro jeito, use R U R\' U\' até acertar, como no 3x3.' },
        { id: 'direita', tab: 'Meio para a direita', look: 'O meio está no topo, combina com o lado da frente e vai para a direita.', alg: [ALG.right], text: 'O algoritmo da segunda camada do 3x3, sem mudar nada.' },
        { id: 'esquerda', tab: 'Meio para a esquerda', look: 'O meio está no topo, combina com o lado da direita e vai para a frente.', alg: ["U' F' U F U R U' R'"], text: 'O mesmo encaixe, visto do outro lado.' },
      ],
    },
    {
      id: 'estrela-cinza', title: 'A estrela cinza', kind: 'cases',
      goal: 'Vire os cinco meios do topo com o cinza para cima. Por enquanto, ignore as cores dos lados.',
      tip: 'Sempre sobra um número par de meios virados: zero, dois ou quatro.',
      focus: (p) => belt(p) || topEdge(p) || center(p), ready: belt,
      cases: [
        { id: 'afastados', tab: 'Dois separados', look: 'Dois meios estão virados e há um certo entre eles. Deixe um na frente e o outro atrás, à direita.', alg: [ALG.cross], text: 'É a sequência da cruz do 3x3. Uma vez basta.' },
        { id: 'vizinhos', tab: 'Dois vizinhos', look: 'Os dois meios virados estão lado a lado. Deixe um na frente e o outro à direita.', alg: repeat(ALG.cross, 2), text: 'A primeira vez separa os dois. A segunda resolve.' },
        { id: 'quatro', tab: 'Quatro virados', look: 'Só um meio mostra o cinza em cima. Deixe-o atrás, à esquerda.', alg: [ALG.cross, 'U2', ALG.cross], text: 'A primeira vez conserta dois. U2 traz os outros para o lugar e a segunda termina.' },
      ],
    },
    {
      id: 'alinhar-estrela', title: 'Alinhe a estrela', kind: 'cases',
      goal: 'Faça as pontas da estrela combinarem com os lados.',
      tip: 'Gire o topo até o maior número de pontas combinar. Se sobrarem três erradas em outra posição, vire o Megaminx com y.',
      focus: (p) => belt(p) || topEdge(p) || center(p), ready: belt,
      cases: [
        { id: 'tres', tab: 'Três trocadas', look: 'Os lados da frente e da esquerda já combinam. Os outros três precisam trocar entre si.', alg: [ALG.megaEdges], text: 'Quase o algoritmo do 3x3: só o último giro do topo muda de lado, porque aqui uma volta tem cinco partes.' },
        { id: 'tres-contrario', tab: 'Para o outro lado', look: 'Os mesmos três, trocados no sentido contrário.', alg: repeat(ALG.megaEdges, 2), text: 'Duas vezes seguidas fazem a roda no outro sentido.' },
      ],
    },
    {
      id: 'posicionar-quinas', title: 'Quinas no lugar', kind: 'cases',
      goal: 'Leve cada quina do topo para o canto das suas três cores. Ela pode ficar torcida.',
      tip: 'Se nenhuma quina estiver certa, faça de qualquer posição e procure de novo.',
      ready: (p) => belt(p) || topEdge(p),
      cases: [
        { id: 'tres', tab: 'Três fora do lugar', look: 'As duas quinas certas estão atrás, à direita. As outras três precisam trocar entre si.', alg: [ALG.megaPlace], text: 'O algoritmo troca só três quinas: as duas da frente e a da esquerda.' },
        { id: 'tres-contrario', tab: 'Para o outro lado', look: 'As mesmas três quinas, trocadas no sentido contrário.', alg: repeat(ALG.megaPlace, 2), text: 'Duas vezes seguidas, sem virar nada no meio.' },
      ],
    },
    {
      id: 'girar-quinas', title: 'O giro final', kind: 'cases',
      goal: 'Vire as quinas do topo com o cinza para cima, uma de cada vez.',
      tip: 'Não vire o Megaminx inteiro nesta etapa. Entre uma quina e outra, gire só o topo.',
      ready: (p) => belt(p) || topEdge(p), cases: twist,
    },
    { id: 'cubo-inteiro', title: 'Resolva o Megaminx inteiro', kind: 'final', goal: 'Hora de juntar tudo. São uns 300 giros, então vá com calma: o site guia cada peça.' },
  ],
};
