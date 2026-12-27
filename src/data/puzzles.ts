import type { PuzzleId } from '../engine/puzzle';

export interface PuzzleInfo {
  id: PuzzleId;
  name: string;
  tagline: string;
  /** Cor de fundo das telas deste cubo. */
  field: string;
  dark?: boolean;
  year: string;
  maker: string;
  /** Maior número de giros necessário para resolver qualquer posição. */
  god: string;
  /** De 1 a 5. */
  level: number;
  story: string;
  kinds: Record<string, string>;
  how: string[];
  facts: string[];
}

const nxnKinds = {
  quina: 'Três cores. São sempre oito, em qualquer cubo.',
  meio: 'Duas cores. Ficam nas arestas, entre as quinas.',
  centro: 'Uma cor. Ficam no miolo de cada lado.',
};

export const PUZZLES: PuzzleInfo[] = [
  {
    id: '2x2', name: '2x2', field: '#ffd23f', level: 1, year: '1970', maker: 'Larry D. Nichols', god: '11',
    tagline: 'Oito quinas e mais nada. O melhor primeiro cubo.',
    story: 'O americano Larry Nichols criou em 1970 um cubo 2x2 cujas peças se seguravam com ímãs, antes de Ernő Rubik montar o seu 3x3. O 2x2 de bolso que ficou famoso veio depois, com a marca Rubik, e a semelhança foi parar na Justiça americana.',
    kinds: { quina: 'As únicas peças do 2x2. São iguais às quinas do 3x3, só que maiores.' },
    how: ['Monte uma camada com o branco embaixo', 'Leve as quinas amarelas para os cantos certos', 'Vire as quinas amarelas para cima'],
    facts: ['Quem sabe resolver o 3x3 já sabe resolver o 2x2: é só pular os meios.', 'Qualquer posição se resolve em até 11 giros.', 'Não tem centro fixo. A cor de cada lado depende da primeira quina que você escolher.'],
  },
  {
    id: '3x3', name: '3x3', field: '#62b6ff', level: 2, year: '1974', maker: 'Ernő Rubik', god: '20',
    tagline: 'O clássico. Todo mundo já segurou um, pouca gente terminou.',
    story: 'O húngaro Ernő Rubik dava aulas de arquitetura em Budapeste quando montou o primeiro protótipo, de madeira. Ele embaralhou o cubo e só então percebeu que não sabia voltar: levou cerca de um mês para resolver a própria criação.',
    kinds: {
      quina: 'Três cores. Ficam nas pontas do cubo e só trocam de lugar com outras quinas.',
      meio: 'Duas cores. Ficam entre duas quinas e só trocam de lugar com outros meios.',
      centro: 'Uma cor. Não mudam de lugar entre si, por isso dizem qual é a cor de cada lado.',
    },
    how: ['Margarida e cruz branca', 'Quinas brancas e segunda camada', 'Cruz amarela, alinhada com os centros', 'Quinas amarelas no lugar e viradas para cima'],
    facts: ['O nome original em húngaro, Bűvös kocka, significa justamente cubo mágico.', 'Em 2010 ficou provado que qualquer posição se resolve em até 20 giros.', 'O primeiro campeonato mundial foi em Budapeste, em 1982. O tempo vencedor foi 22,95 segundos.'],
  },
  {
    id: '4x4', name: '4x4', field: '#ff7a68', level: 3, year: '1981', maker: 'Péter Sebestény', god: 'Desconhecido',
    tagline: 'Sem centros fixos. As cores de cada lado, quem monta é você.',
    story: 'Péter Sebestény criou o 4x4 no auge da febre do cubo. Ele chegou às lojas como Rubik\'s Revenge, a vingança de Rubik, para quem achava que o 3x3 tinha ficado fácil.',
    kinds: { ...nxnKinds, meio: 'Duas cores. Cada aresta tem dois meios, que você precisa juntar em pares.', centro: 'Uma cor. São quatro por lado e nenhum é fixo.' },
    how: ['Junte os quatro centros de cada lado', 'Pareie os meios de mesma cor', 'Resolva como um 3x3', 'Corrija as paridades, se aparecerem'],
    facts: ['Paridade é uma situação que não existe no 3x3, como um único par de meios virado.', 'Tem mais posições do que o 3x3 na proporção de 1 seguido de 26 zeros.', 'As oito quinas funcionam exatamente como no 3x3.'],
  },
  {
    id: '5x5', name: '5x5', field: '#7ddc6f', level: 4, year: '1981', maker: 'Udo Krell', god: 'Desconhecido',
    tagline: 'O cubo do professor: 98 peças e centros fixos de novo.',
    story: 'O alemão Udo Krell desenhou o 5x5, que ficou conhecido como Professor\'s Cube, o cubo do professor. Como todo cubo ímpar, ele volta a ter um centro fixo em cada lado.',
    kinds: { ...nxnKinds, meio: 'Duas cores. Cada aresta tem três, e o do meio serve de guia.', centro: 'Uma cor. São nove por lado, com o do miolo fixo.' },
    how: ['Monte os centros 3x3 de cada lado', 'Junte os trios de meios', 'Corrija a última aresta, se sobrar uma só', 'Resolva como um 3x3'],
    facts: ['O centro do miolo é fixo e já diz a cor de cada lado.', 'O método é o mesmo do 4x4, só que com mais peças para juntar.'],
  },
  {
    id: '6x6', name: '6x6', field: '#ffa24d', level: 5, year: '2008', maker: 'Panagiotis Verdes', god: 'Desconhecido',
    tagline: 'Paciência pura: 152 peças e nenhuma referência fixa.',
    story: 'O grego Panagiotis Verdes desenhou um mecanismo novo para cubos grandes. Com ele, o 6x6 e o 7x7 foram os primeiros desses tamanhos a ser produzidos em massa.',
    kinds: { ...nxnKinds, meio: 'Duas cores. São quatro por aresta.', centro: 'Uma cor. São dezesseis por lado, nenhum fixo.' },
    how: ['Monte os centros 4x4', 'Junte os quatro meios de cada aresta', 'Resolva como um 3x3', 'Corrija as paridades, como no 4x4'],
    facts: ['São 152 peças à vista e outras 66 escondidas no mecanismo original.', 'Por ser par, tem as mesmas paridades do 4x4.'],
  },
  {
    id: '7x7', name: '7x7', field: '#b9a1ff', level: 5, year: '2008', maker: 'Panagiotis Verdes', god: 'Desconhecido',
    tagline: 'O maior das competições oficiais, com 218 peças.',
    story: 'O V-Cube 7 original tinha as faces levemente curvas. Não era enfeite: a curvatura dava mais corpo às quinas, que de outro jeito ficariam finas demais para se prender ao mecanismo.',
    kinds: { ...nxnKinds, meio: 'Duas cores. São cinco por aresta, com o do meio como guia.', centro: 'Uma cor. São vinte e cinco por lado, com o do miolo fixo.' },
    how: ['Monte os centros 5x5', 'Junte os cinco meios de cada aresta', 'Corrija a última aresta, se sobrar uma só', 'Resolva como um 3x3'],
    facts: ['A maior parte do tempo vai para os centros, não para a etapa final.', 'O número de posições tem 161 algarismos.'],
  },
  {
    id: 'pyraminx', name: 'Pyraminx', field: '#45dcc3', level: 2, year: '1981', maker: 'Uwe Mèffert', god: '11, sem contar as pontas',
    tagline: 'Uma pirâmide de quatro lados que gira pelos vértices.',
    story: 'Uwe Mèffert imaginou a pirâmide no começo dos anos 1970, mas ela só chegou às lojas em 1981, pela japonesa Tomy, depois do sucesso do cubo de Rubik.',
    kinds: { ponta: 'Três cores. Giram sozinhas e se resolvem com um movimento.', centro: 'Três cores. Giram no próprio vértice, sem sair dele.', meio: 'Duas cores. São as únicas peças que mudam de lugar.' },
    how: ['Alinhe pontas e centros', 'Encaixe os três meios da base', 'Resolva os três meios do topo'],
    facts: ['Só seis peças trocam de lugar: os meios.', 'Sem contar as pontas, são 933.120 posições.'],
  },
  {
    id: 'skewb', name: 'Skewb', field: '#ff95cb', level: 2, year: '1982', maker: 'Tony Durham', god: '11',
    tagline: 'Parece um cubo comum, mas os cortes passam na diagonal.',
    story: 'Inventado por Tony Durham, foi vendido primeiro como Pyraminx Cube. O nome Skewb veio do escritor Douglas Hofstadter, em sua coluna na Scientific American de julho de 1982.',
    kinds: { quina: 'Três cores. Cada giro acontece em volta de uma quina.', centro: 'Uma cor, em forma de losango. Aqui os centros mudam de lugar.' },
    how: ['Monte um lado, com as laterais combinando', 'Acerte as quinas do lado oposto', 'Leve os centros para o lugar'],
    facts: ['Cada giro move metade do quebra-cabeça: 7 das 14 peças.', 'Os cortes passam pelo centro exato do cubo.'],
  },
  {
    id: 'megaminx', name: 'Megaminx', field: '#d8ec45', level: 4, year: '1982', maker: 'Vários inventores', god: 'Desconhecido',
    tagline: 'Doze lados, doze cores e a mesma lógica do 3x3.',
    story: 'A ideia do dodecaedro mágico surgiu com várias pessoas ao mesmo tempo, e mais de um fabricante lançou a sua versão. O nome que ficou foi o da versão vendida por Uwe Mèffert.',
    kinds: { quina: 'Três cores. Cada uma toca três lados.', meio: 'Duas cores. Ficam entre dois lados vizinhos.', centro: 'Uma cor. Todos fixos, um para cada lado.' },
    how: ['Faça uma estrela no primeiro lado', 'Encaixe quinas e meios, subindo camada por camada', 'Resolva o último lado em quatro etapas, como no 3x3'],
    facts: ['Quem faz o 3x3 já conhece quase todas as ideias. Só o último lado pede algoritmos novos.', 'São 132 adesivos, contra 54 do 3x3.'],
  },
  {
    id: 'square-1', name: 'Square-1', field: '#cbd5e6', level: 4, year: '1990', maker: 'Karel Hršel e Vojtěch Kopský', god: '13, contando só a barra',
    tagline: 'Muda de forma enquanto gira. E às vezes trava.',
    story: 'Criado por dois inventores da antiga Tchecoslováquia, o Square-1 mistura peças de tamanhos diferentes. Por isso ele perde o formato de cubo logo nos primeiros giros.',
    kinds: { quina: 'Três cores e 60 graus de largura.', meio: 'Duas cores e 30 graus de largura: metade de uma quina.', miolo: 'As duas metades da camada do meio.' },
    how: ['Volte ao formato de cubo', 'Separe as peças de cada camada', 'Acerte as quinas', 'Acerte os meios'],
    facts: ['A barra só gira quando nenhuma peça atravessa o corte. Experimente aqui: ele trava de verdade.', 'Duas peças do tipo meio ocupam o lugar de uma quina.'],
  },
  {
    id: 'mirror', name: 'Mirror', field: '#2c2933', dark: true, level: 3, year: '2006', maker: 'Hidetoshi Takeji', god: '20',
    tagline: 'Um 3x3 de uma cor só. O que muda é o tamanho das peças.',
    story: 'O japonês Hidetoshi Takeji chamou a invenção de Bump Cube, pela superfície cheia de degraus quando embaralhada. Por dentro, é um 3x3 comum.',
    kinds: { quina: 'As mesmas oito do 3x3, cada uma com um tamanho.', meio: 'Doze meios, reconhecidos pela altura.', centro: 'Seis centros. A altura de cada um diz qual é o lado.' },
    how: ['Use a altura dos centros como se fosse a cor', 'Siga o mesmo método do 3x3', 'Confira passando o dedo: lado pronto é lado liso'],
    facts: ['Dá para resolver de olhos fechados, só pelo tato.', 'Tem o mesmo número de posições do 3x3.'],
  },
];

/** Quantos giros embaralham bem cada um. */
export const LENGTH: Record<PuzzleId, number> = { '2x2': 11, '3x3': 22, '4x4': 40, '5x5': 50, '6x6': 60, '7x7': 70, pyraminx: 12, skewb: 11, megaminx: 60, 'square-1': 24, mirror: 22 };

export const getInfo = (id: PuzzleId) => PUZZLES.find((p) => p.id === id)!;
export const LEVELS = ['', 'Muito fácil', 'Fácil', 'Médio', 'Difícil', 'Muito difícil'];
