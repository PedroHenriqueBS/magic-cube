import type { Piece } from '../engine/puzzle';
import { ALG } from '../engine/solver';
import type { Course } from './types';

const corner = (p: Piece) => p.kind === 'quina';
const outside = (p: Piece) => p.kind !== 'miolo';

export const courseSquare1: Course = {
  id: 'square-1',
  summary: 'O que muda de forma. Primeiro você recupera o cubo, depois arruma as cores.',
  hold: 'Segure com o amarelo em cima e o verde na frente.',
  stages: [
    { id: 'pecas', title: 'Conheça as peças', kind: 'pieces', goal: 'Uma quina ocupa 60 graus e um meio ocupa 30. Dois meios cabem no lugar de uma quina, e é por isso que ele perde a forma.' },
    { id: 'giros', title: 'Leia os giros', kind: 'notation', goal: 'Dois números entre parênteses giram o topo e a base, em passos de 30 graus. A barra vira a metade da direita.' },
    {
      id: 'forma-de-cubo', title: 'Volte à forma de cubo', kind: 'cases',
      goal: 'Esqueça as cores e olhe só o formato. O objetivo é intercalar quina e meio nas duas camadas.',
      tip: 'Existem 170 formas, e ninguém decora todas. O melhor caminho é chegar à estrela, juntando seis quinas em uma camada só. Se travar, embaralhe em "Resolver com ajuda" e observe o caminho.',
      cases: [
        { id: 'uma-barra', tab: 'A uma barra', look: 'As duas camadas têm o mesmo desenho: em um ponto há duas quinas juntas e, em outro, dois meios juntos.', alg: ['/', '(5,4)'], text: 'Uma barra e o cubo aparece. O último giro só alinha as camadas com o meio.' },
        { id: 'duas-barras', tab: 'A duas barras', look: 'Nas duas camadas, as peças andam em pares: duas quinas, dois meios, duas quinas, dois meios.', alg: ['/', '(3,3) /', '(5,4)'], text: 'A primeira barra leva ao caso anterior. Memorize a cara dele, porque quase todo caminho passa por ali.' },
        { id: 'estrela', tab: 'A estrela', look: 'O topo tem seis quinas e nenhum meio. A base tem duas quinas opostas, com quatro meios de cada lado.', alg: ['/', '(4,4) /', '(5,4) /', '(3,3) /', '(5,4)'], text: 'Quatro barras, sempre passando pelos desenhos anteriores. A estrela é um bom ponto de encontro: de qualquer forma dá para chegar nela.' },
      ],
    },
    {
      id: 'quinas-por-camada', title: 'Quinas na camada certa', kind: 'cases',
      goal: 'Leve as quatro quinas amarelas para o topo e as quatro brancas para a base, em qualquer ordem.',
      tip: 'A barra só mantém a forma de cubo se as camadas estiverem desencontradas. Por isso quase tudo começa com (1,0) ou (0,-1).',
      focus: corner,
      cases: [
        { id: 'direita', tab: 'Duas à direita', look: 'As duas quinas da direita estão trocadas, em cima e embaixo.', alg: ['(1,0) /', '(-1,0)'], text: 'A barra troca a metade direita inteira. É só alinhar, virar e voltar.' },
        { id: 'uma', tab: 'Uma de cada', look: 'Só uma quina está errada em cima, atrás à esquerda, e uma embaixo, atrás à direita.', alg: ['(1,0) /', '(3,0) /', '(-1,0)'], text: 'A primeira barra junta as erradas do mesmo lado. A segunda troca as duas metades.' },
        { id: 'opostas', tab: 'Duas opostas', look: 'Duas quinas opostas estão erradas em cima, e duas embaixo.', alg: ['(1,0) /', '(3,3) /', '(-1,0)'], text: 'A mesma ideia, girando as duas camadas entre uma barra e outra.' },
      ],
    },
    {
      id: 'meios-por-camada', title: 'Meios na camada certa', kind: 'cases',
      goal: 'Agora os meios: os que têm amarelo em cima, os que têm branco embaixo. As quinas continuam nas camadas delas.',
      tip: 'Entre uma vez e outra, gire o topo e a base de 90 em 90 graus para trazer os meios errados.',
      cases: [
        { id: 'opostos', tab: 'Dois opostos', look: 'Em cada camada, o meio da frente e o de trás estão errados.', alg: [ALG.sqLayers], text: 'Duas barras. É o algoritmo mais curto do Square-1, e ele nem mexe nas quinas.' },
        { id: 'vizinhos', tab: 'Dois vizinhos', look: 'Em cima, os errados são o da frente e o da direita. Embaixo, o da frente e o da esquerda.', alg: [ALG.sqLayersNear], text: 'Quatro barras. Com este e o anterior dá para resolver qualquer combinação.' },
      ],
    },
    {
      id: 'posicionar-quinas', title: 'Quinas em ordem', kind: 'cases',
      goal: 'Com cada camada de uma cor só, coloque as quinas na ordem certa.',
      tip: 'Para mexer só no topo, faça duas vezes e gire apenas o topo entre elas. As trocas da base se anulam.',
      cases: [
        { id: 'frente', tab: 'As duas da frente', look: 'As duas quinas da frente estão trocadas, em cima e embaixo.', alg: [ALG.sqCorners], text: 'O algoritmo faz as duas trocas ao mesmo tempo. Gire as camadas para escolher quais quinas ficam na frente.' },
      ],
    },
    {
      id: 'posicionar-meios', title: 'Meios em ordem', kind: 'cases',
      goal: 'As quinas estão prontas. Faltam os meios de cada camada.',
      tip: 'Gire as camadas antes, para trazer os meios trocados, e desfaça esses giros no final.',
      ready: corner,
      cases: [
        { id: 'troca', tab: 'Troca dupla', look: 'Em cima, o meio da frente trocou com o da esquerda. Embaixo, o da frente trocou com o da direita.', alg: [ALG.sqEdges], text: 'Também são duas trocas de uma vez. Repetindo com a base parada, os meios do topo giram de três em três.' },
      ],
    },
    {
      id: 'paridade', title: 'A paridade', kind: 'cases',
      goal: 'Às vezes sobra uma única troca, e nenhum algoritmo curto resolve. Não é erro seu: acontece com frequência.',
      tip: 'Faça com calma e sem olhar as cores. Se errar no meio, volte à forma de cubo e recomece.',
      ready: corner,
      cases: [
        { id: 'opostos', tab: 'Só dois trocados', look: 'O cubo inteiro está pronto, menos dois meios do topo: o da frente e o de trás.', alg: ALG.sqParity.split(' / ').map((part, k) => (k ? `/ ${part}` : part)), text: 'É a sequência mais longa do site: 14 barras. Ela sai da forma de cubo de propósito, porque só assim uma troca sozinha é possível.' },
      ],
    },
    {
      id: 'camada-do-meio', title: 'A camada do meio', kind: 'cases',
      goal: 'Topo e base prontos, mas a camada do meio pode ter ficado torta.',
      ready: outside,
      cases: [
        { id: 'torta', tab: 'Metade virada', look: 'A metade da direita da camada do meio está virada.', alg: [ALG.sqMiddle], text: 'Três barras, com meia-volta no topo entre elas. O topo e a base voltam ao que eram.' },
      ],
    },
    { id: 'cubo-inteiro', title: 'Resolva um Square-1 inteiro', kind: 'final', goal: 'Hora de juntar tudo. O site embaralha o Square-1, acha o caminho até a forma de cubo e resolve com você.' },
  ],
};
