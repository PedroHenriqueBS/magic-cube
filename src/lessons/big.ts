import type { Piece, PuzzleId } from '../engine/puzzle';
import { FACE } from '../engine/puzzles';
import { ALG } from '../engine/solver';
import { FLIP_RIGHT, flipAlg, inner, swapAlg } from '../engine/solver/big';
import { has, repeat } from './types';
import type { Case, Course, Stage } from './types';

const center = (p: Piece) => p.kind === 'centro';
const edge = (p: Piece) => p.kind === 'meio';
const lid = (p: Piece) => center(p) && (has(p, FACE.U) || has(p, FACE.D));
const between = (a: number, b: number) => (p: Piece) => center(p) || (edge(p) && has(p, a) && has(p, b));

interface Size {
  n: 4 | 5 | 6 | 7;
  summary: string;
  pieces: string;
  notation: string;
}

/** 4x4 a 7x7 usam o mesmo método. Muda quantas fatias existem e se há centro fixo. */
function big({ n, summary, pieces, notation }: Size): Course {
  const id = `${n}x${n}` as PuzzleId;
  const oddSize = n % 2 === 1;
  const wide = n > 5;
  const row = n - 2;
  const total = row * row;
  const words = ['', '', 'duas', 'três', 'quatro', 'cinco'];
  const group = { 4: 'dupla', 5: 'trio', 6: 'quarteto', 7: 'quinteto' }[n];

  const rows: Case[] = [
    {
      id: 'fileira', tab: 'Uma fileira', base: 'x2', alg: ["Rw U2 Rw'"],
      look: `Uma fileira de ${words[row]} peças brancas está pronta na frente, à direita. Em cima falta a da esquerda.`,
      text: 'Abre, gira, fecha. A fatia sobe com a fileira, a meia-volta passa ela para o outro lado e a fatia volta.',
    },
  ];
  if (wide) rows.push({
    id: 'fileira-de-dentro', tab: 'Fileira de dentro', base: 'x2', alg: ["3R U2 3R'"],
    look: 'A fileira que falta em cima não é a da ponta, e sim uma mais para dentro.',
    text: 'O mesmo movimento com 3R, que é só a terceira camada. Cada fileira tem a sua fatia.',
  });
  rows.push(n === 4
    ? { id: 'solta', tab: 'Uma peça só', base: 'x2', alg: ["Rw U Rw'"], look: 'Em cima falta uma peça, atrás à esquerda. Ela está na frente, embaixo à direita.', text: 'O mesmo abre, gira, fecha, com um quarto de volta no lugar da meia-volta.' }
    : { id: 'solta', tab: 'Uma peça só', base: 'x2', alg: ["Rw U Lw' U'", "Rw' U Lw U'"], look: 'Em cima falta uma peça, em um canto do centro. Ela está na frente.', text: 'Oito giros que trocam só três peças. Use quando já não dá para mexer em uma fileira inteira.' });

  const sides: Case[] = [
    {
      id: 'fileira', tab: 'Uma fileira', alg: ["Uw F2 Uw'"],
      look: `Falta a fileira de baixo no centro da frente. As ${words[row]} peças verdes estão no lado direito, na fileira de cima.`,
      text: 'O mesmo abre, gira, fecha, agora deitado: a fatia traz a fileira, a meia-volta leva ela para baixo e a fatia volta. Fatias deitadas não tocam no branco nem no amarelo.',
    },
  ];
  if (wide) sides.push({
    id: 'fileira-de-dentro', tab: 'Fileira de dentro', alg: ["3U F2 3U'"],
    look: 'Falta uma fileira mais para dentro no centro da frente. Ela está no lado direito, na altura da terceira camada.',
    text: 'Troque Uw por 3U, que move só a terceira camada.',
  });

  const lasts: Case[] = [
    {
      id: 'canto', tab: n === 4 ? 'Peça da direita' : 'Peça do canto', alg: ["Uw F Dw' F'", "Uw' F Dw F'"],
      look: 'Uma peça da frente e uma da direita estão trocadas. As duas ficam na fileira de cima, perto da aresta entre os dois lados.',
      text: 'Traz a peça certa, esconde ela com um giro da frente, desfaz a fatia e mostra de novo. Só essas peças mudam.',
    },
  ];
  if (n === 4) lasts.push({ id: 'esquerda', tab: 'Peça da esquerda', alg: ["Uw F' Dw' F", "Uw' F' Dw F"], look: 'O mesmo problema, mas a peça errada da frente está na esquerda.', text: 'Só muda o sentido do giro da frente.' });
  if (oddSize) lasts.push({ id: 'meio', tab: 'Peça do meio', alg: ["Uw F E' F'", "Uw' F E F'"], look: 'As peças trocadas ficam no meio da fileira de cima.', text: 'A segunda fatia passa a ser a do meio, E. O resto é igual.' });
  if (wide) lasts.push({ id: 'entre', tab: 'Peça entre as duas', alg: ["Uw F 3U F'", "Uw' F 3U' F'"], look: 'As peças trocadas não estão no canto nem no meio.', text: 'A segunda fatia é a 3U. A regra: a primeira fatia escolhe a altura da peça e a segunda escolhe a coluna.' });

  const joins: Case[] = [
    {
      id: 'esquerda', tab: 'Guardar pela esquerda', alg: ['Uw', "L' U L", "Uw'"], focus: between(FACE.L, FACE.U),
      look: `${n === 4 ? 'As duas peças vermelhas e amarelas estão na frente, uma em cada lado.' : 'O grupo vermelho e amarelo está à esquerda e falta a peça de cima, que está à direita.'} A da direita está em cima, onde a fatia Uw passa.`,
      text: 'A fatia encosta as peças. Os três giros seguintes guardam o grupo no topo e põem outra aresta no lugar. Aí a fatia pode voltar sem desmanchar nada.',
    },
    {
      id: 'direita', tab: 'Guardar pela direita', alg: ["Uw'", "R U' R'", 'Uw'], focus: between(FACE.R, FACE.U),
      look: `O espelho: ${n === 4 ? 'as duas peças são laranja e amarelas' : 'o grupo laranja e amarelo está à direita'}, e a fatia traz a da esquerda.`,
      text: 'A regra é sempre a mesma: encosta, guarda, volta.',
    },
  ];
  if (wide) joins.push({
    id: 'dentro', tab: 'Peça de dentro', alg: ['3U', "L' U L", "3U'"], focus: between(FACE.U, FACE.B),
    look: 'Falta uma peça mais para dentro do grupo amarelo e azul. Ela está à direita, na altura da terceira camada.',
    text: 'Use a fatia que passa pela altura da peça: Uw para a segunda camada, 3U para a terceira.',
  });

  const lastEdges: Case[] = [
    {
      id: 'duas', tab: 'As duas últimas', alg: ["Uw'", FLIP_RIGHT, 'Uw'], focus: (p) => center(p) || (edge(p) && has(p, FACE.F) && (has(p, FACE.L) || has(p, FACE.R))),
      look: 'Só faltam duas arestas, e não há outra para pôr no lugar. As peças que combinam estão uma em cada lado, na mesma altura.',
      text: 'A fatia abre, sete giros viram a aresta da direita e a fatia fecha. Se as peças que combinam estiverem em alturas diferentes, vire uma das arestas antes, com esses mesmos sete giros.',
    },
  ];
  if (n > 4) lastEdges.push({
    id: 'paridade', tab: 'Paridade', alg: flipAlg('2R', '2L').split(/(?<=U2 F2) /), focus: between(FACE.U, FACE.F),
    look: 'As onze outras arestas estão prontas. Nesta, as duas peças das pontas estão trocadas entre si.',
    text: `Deixe a aresta em cima, na frente, e faça a sequência inteira. 2R é só a segunda camada, sem a face.${wide ? ' Se as trocadas forem as de dentro, use 3R e 3L.' : ''}`,
  });

  const same: Case[] = [
    { id: 'quina', tab: 'Quina branca', look: 'Cruz branca pronta e a quina em cima do lugar dela, com o branco à direita.', alg: [ALG.corner], text: 'As quinas são iguais às do 3x3, e o algoritmo também.' },
    { id: 'segunda', tab: 'Segunda camada', look: `A aresta inteira, com ${n === 4 ? 'as duas peças juntas' : `as ${words[row]} peças juntas`}, vale por um meio do 3x3.`, alg: [ALG.right], text: 'O grupo viaja junto e entra no lugar. Tudo o que fica entre a base e o topo conta como camada do meio.' },
    { id: 'cruz', tab: 'Cruz amarela', look: 'As arestas amarelas formam uma linha em cima.', alg: [ALG.cross], text: 'Mesma sequência, mesmos casos: linha, L e ponto.' },
    { id: 'final', tab: 'Giro final', look: 'Só faltam duas quinas torcidas.', alg: [...repeat(ALG.twist, 2), 'U', ...repeat(ALG.twist, 4), "U'"], text: 'O mesmo final do 3x3.' },
  ];

  const { r, l, u } = inner(n);
  const parity: Stage = {
    id: 'paridade', title: 'As duas paridades', kind: 'cases',
    goal: 'Metade das vezes aparece um caso que não existe no 3x3. Cada um tem a sua sequência.',
    tip: `${wide ? '2-3R é a segunda e a terceira camadas da direita, juntas. ' : '2R é só a segunda camada, sem a face. '}No cubo de verdade, gire ${u.replace('U', 'R')} e desfaça a face com R'.`,
    cases: [
      { id: 'virar', tab: 'Uma aresta virada', look: 'Na hora da cruz amarela, aparece uma única aresta virada. Deixe-a na frente.', alg: flipAlg(r, l).split(/(?<=U2 F2) /), focus: (p) => center(p) || edge(p), text: 'Ela vira só essa aresta e não mexe em mais nada. Depois a cruz segue normal.' },
      { id: 'trocar', tab: 'Uma troca sobrando', look: 'A aresta da direita e a da esquerda estão trocadas, e só elas. No 3x3 isso nunca acontece.', alg: [swapAlg(r, u)], text: 'Também pode aparecer mais tarde, com só duas quinas fora do lugar. Nos dois casos, faça a sequência, alinhe a cruz de novo e siga.' },
    ],
  };

  const stages: Stage[] = [
    { id: 'pecas', title: 'Conheça as peças', kind: 'pieces', goal: pieces },
    { id: 'giros', title: 'Leia os giros', kind: 'notation', goal: notation },
    {
      id: 'primeiro-centro', title: 'O centro branco', kind: 'cases',
      goal: `Junte as ${total} peças brancas em um bloco ${row}x${row}, em cima, fileira por fileira.`,
      tip: oddSize ? 'A peça do miolo não sai do lugar: é ela que diz a cor de cada lado. Comece pela fileira que passa por ela.' : 'Depois vire o cubo e faça o amarelo do lado oposto. Nada aqui é fixo, então quem decide onde fica o branco é você.',
      focus: (p) => center(p) && has(p, FACE.D), cases: rows,
    },
    {
      id: 'centros-dos-lados', title: 'Os centros dos lados', kind: 'cases',
      goal: 'Com o branco embaixo e o amarelo em cima, monte os lados girando só fatias deitadas.',
      tip: `${oddSize ? '' : 'Siga a ordem das cores: com o amarelo em cima, à direita do verde vem o laranja, depois o azul e o vermelho. '}Os dois primeiros lados são livres. Os dois últimos ficam para a próxima etapa.`,
      focus: center, ready: lid, cases: sides,
    },
    {
      id: 'ultimos-centros', title: 'Os dois últimos centros', kind: 'cases',
      goal: 'Quando só restam dois lados, as peças que faltam em um estão no outro. Deixe um na frente e outro à direita.',
      tip: 'Gire a face da direita antes, para a peça certa ficar na mesma altura da que está errada. Ela não estraga nada.',
      focus: center, ready: lid, cases: lasts,
    },
    {
      id: 'juntar-meios', title: 'Junte os meios', kind: 'cases',
      goal: `Cada aresta tem ${words[row]} peças com as mesmas cores. Forme ${n === 4 ? 'as doze duplas' : `os doze ${group}s`}, e cada ${group === 'dupla' ? 'uma' : 'um'} vai valer por um meio do 3x3.`,
      tip: 'Entre uma aresta e outra, gire só as faces. Elas nunca separam peças que já estão juntas.',
      focus: (p) => center(p) || edge(p), ready: center, cases: joins,
    },
    {
      id: 'ultimas-arestas', title: 'As últimas arestas', kind: 'cases',
      goal: 'No fim sobram duas arestas, ou uma só, e o jeito de antes não serve mais.',
      focus: (p) => center(p) || edge(p), ready: center, cases: lastEdges,
    },
    {
      id: 'como-3x3', title: 'Agora é um 3x3', kind: 'cases',
      goal: 'Centros prontos e arestas juntas: gire só as faces e resolva como um 3x3 comum.',
      tip: 'Nada de fatias daqui em diante. Uma fatia fora de hora desmancha os centros.',
      cases: same, link: { to: '/aprender/3x3', label: 'Rever a aula do 3x3' },
    },
    ...(oddSize ? [] : [parity]),
    { id: 'cubo-inteiro', title: 'Resolva um cubo inteiro', kind: 'final', goal: `Hora de juntar tudo. São uns ${{ 4: 280, 5: 430, 6: 610, 7: 830 }[n]} giros. O site embaralha um ${n}x${n} e resolve com você, etapa por etapa.` },
  ];
  return { id, summary, hold: 'Segure com o amarelo em cima e o verde na frente.', stages };
}

export const course4 = big({
  n: 4,
  summary: 'Monte os centros, junte os meios em duplas e termine como um 3x3. Faça a aula do 3x3 antes.',
  pieces: 'As quinas são as do 3x3. A novidade são os centros soltos, quatro por lado, e as arestas partidas em duas peças.',
  notation: 'As letras do 3x3 continuam. O w vem de wide, largo: Rw gira as duas camadas da direita juntas.',
});
export const course5 = big({
  n: 5,
  summary: 'O método do 4x4 com um centro fixo para guiar. Mais peças e uma paridade só.',
  pieces: 'O centro do miolo é fixo, como no 3x3. Em volta dele há oito peças soltas por lado, e cada aresta tem três.',
  notation: 'Rw gira as duas camadas da direita juntas. M, E e S são as fatias que passam pelo miolo.',
});
export const course6 = big({
  n: 6,
  summary: 'O 4x4 em tamanho maior. A novidade são as fatias mais para dentro.',
  pieces: 'São 16 centros por lado, todos soltos, e quatro peças em cada aresta. O método é o do 4x4, com mais fileiras.',
  notation: 'Rw gira duas camadas juntas e 3Rw gira três. Sem o w, 3R é só a terceira camada.',
});
export const course7 = big({
  n: 7,
  summary: 'O maior de todos. Nada de novo para decorar, só mais fileiras para montar.',
  pieces: 'São 25 centros por lado, com o do miolo fixo, e cinco peças em cada aresta. É o 5x5 com uma volta a mais.',
  notation: 'Rw gira duas camadas juntas e 3Rw gira três. Sem o w, 3R é só a terceira. M, E e S passam pelo miolo.',
});
