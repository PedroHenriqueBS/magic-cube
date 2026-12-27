import { course3 } from './cubes';
import type { Course } from './types';

interface Words {
  title?: string;
  goal: string;
  tip?: string;
  cases?: Record<string, { tab?: string; look: string; text?: string }>;
}

/** O Mirror usa os algoritmos do 3x3. O que muda é a explicação: tamanho no lugar de cor. */
const WORDS: Record<string, Words> = {
  pecas: { goal: 'Por dentro é um 3x3. Só que aqui todas as peças têm a mesma cor, e o que diz o lugar de cada uma é o tamanho.' },
  giros: { goal: 'As letras são as do 3x3. Observe como o cubo muda de forma quando você gira: as camadas têm espessuras diferentes.' },
  margarida: {
    title: 'Meios da base, em cima',
    goal: 'Ache os quatro meios que têm a espessura da camada de baixo e leve-os para o topo, em volta do centro.',
    tip: 'Compare cada meio com o centro de baixo: se a altura é a mesma, ele é da base. Na dúvida, ligue as cores do 3x3 aqui embaixo.',
    cases: {
      lado: { look: 'O meio está na camada do meio, com a parte da base virada para você.' },
      baixo: { look: 'O meio está embaixo, com a parte da base virada para o chão.' },
      virado: { look: 'O meio já está no topo, mas deitado: a parte da base aponta para você.' },
    },
  },
  'cruz-branca': {
    title: 'A cruz da base',
    goal: 'Desça cada meio para a base, no lado em que ele fica no mesmo nível do centro.',
    tip: 'Passe o dedo do centro para o meio. Se não houver degrau, o lado é aquele.',
    cases: {
      uma: { tab: 'Um meio', look: 'Gire o topo até o meio e o centro da frente ficarem no mesmo nível.', text: 'Sem degrau entre os dois, dê meia-volta na frente. O meio desce para a base.' },
      todas: { look: 'Aqui os quatro meios já estão nivelados com os centros.' },
    },
  },
  'quinas-brancas': {
    title: 'As quinas da base',
    goal: 'Complete a camada de baixo com o mesmo algoritmo de quatro giros do 3x3.',
    tip: 'Quina certa não deixa degrau em nenhum dos três lados. Se ficou um degrau, ela é de outro canto.',
    cases: {
      direita: { tab: 'Base à direita', look: 'A quina está em cima do lugar dela, com a parte da base virada para a direita.' },
      cima: { tab: 'Base em cima', look: 'A parte da base aponta para o teto.' },
      frente: { tab: 'Base na frente', look: 'A parte da base aponta para você.' },
    },
  },
  'segunda-camada': {
    goal: 'Encaixe os quatro meios da camada central.',
    tip: 'O meio certo fica nivelado com o centro da frente. O que sobra em cima mostra a espessura do outro lado.',
    cases: {
      direita: { look: 'O meio está nivelado com o centro da frente e cabe no vão da direita.' },
      esquerda: { look: 'O meio está nivelado com o centro da frente e cabe no vão da esquerda.' },
    },
  },
  'cruz-amarela': {
    title: 'A cruz do topo',
    goal: 'Deixe os quatro meios de cima na altura do centro. Por enquanto, ignore as laterais.',
    tip: 'Olhe de lado: meio certo fica no nível do centro de cima. Meio virado fica mais alto ou mais baixo.',
    cases: {
      linha: { look: 'Dois meios opostos estão na altura do centro. Deixe a linha deitada, da esquerda para a direita.' },
      l: { look: 'Dois meios vizinhos estão na altura do centro. Deixe um atrás e o outro à esquerda.' },
      ponto: { tab: 'Nenhum', look: 'Nenhum meio de cima está na altura do centro.' },
    },
  },
  'alinhar-cruz': {
    goal: 'Faça as pontas da cruz ficarem niveladas com os centros dos lados.',
    tip: 'Gire o topo e conte os lados sem degrau. Sempre dá para nivelar pelo menos dois.',
    cases: {
      vizinhos: { look: 'Dois lados vizinhos já estão nivelados. Deixe um atrás e o outro à direita.' },
      opostos: { look: 'Os lados nivelados estão frente a frente: esquerda e direita.' },
    },
  },
  'posicionar-quinas': {
    goal: 'Leve cada quina de cima para o canto em que ela cabe. Ela pode ficar torcida.',
    tip: 'Cada quina tem três medidas. Ela está no canto certo quando as três existem ali, em qualquer ordem.',
    cases: {
      'uma-certa': { look: 'Uma quina já está no canto dela, mesmo que torcida. Deixe-a na frente à direita.' },
      nenhuma: { look: 'Você conferiu os quatro cantos e nenhuma quina é dali.' },
    },
  },
  'girar-quinas': {
    goal: 'Gire as quinas de cima até o cubo ficar liso, uma de cada vez.',
    tip: 'Não vire o cubo inteiro nesta etapa. Entre uma quina e outra, gire só o topo.',
    cases: {
      'direita-frente': { look: 'Tudo no lugar, mas duas quinas do topo formam degrau.', text: 'Repita até a quina da frente à direita ficar no nível do topo. Depois gire só o topo para trazer a próxima. No meio do caminho o cubo perde a forma. Confie: ele volta.' },
      'frente-direita': { look: 'As mesmas duas quinas, torcidas para o outro lado.' },
    },
  },
  'cubo-inteiro': { goal: 'Hora de juntar tudo. O site embaralha um Mirror e resolve com você, usando só o que você aprendeu.' },
};

export const courseMirror: Course = {
  id: 'mirror',
  summary: 'O método do 3x3, lendo tamanhos em vez de cores. Faça a aula do 3x3 antes.',
  hold: 'Segure com a camada mais fina na frente e a segunda mais fina embaixo.',
  stages: course3.stages.map((stage) => {
    const { cases, ...rest } = WORDS[stage.id];
    return { ...stage, ...rest, cases: stage.cases?.map((c) => ({ ...c, ...cases?.[c.id] })) };
  }),
};
