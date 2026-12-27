# Cubos

Site para aprender a resolver cubos mágicos passo a passo, em 3D, girando as peças com o dedo ou o mouse.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5190
npm test         # motor, resolvedor, leitura de cores, aulas e médias
npm run build    # gera dist/
```

É um site estático, sem servidor. O progresso das aulas, os tempos do cronômetro, as cores do cubo real e as opções ficam no navegador (`localStorage`).
Na hospedagem, todas as rotas precisam devolver o `index.html`.

## Como está organizado

| Pasta | O que faz |
|---|---|
| `src/engine` | Geometria, giros e resolvedor. Não depende de tela. |
| `src/three` | Cena 3D: malhas, animação, gestos, seta de dica e confete. |
| `src/lessons` | Texto e algoritmos das aulas. |
| `src/data` | Informações e número de posições de cada cubo, tempos e médias do cronômetro. |
| `src/components`, `src/pages` | Interface. |

- **Peças:** cada quebra-cabeça é um sólido fatiado por planos (`puzzles.ts`). Para criar outro, basta descrever as faces, os cortes e os eixos.
- **Estado:** a orientação de cada peça é um índice em um grupo finito de rotações, então não há erro acumulado.
- **Resolvedor:** resolve por etapas, só com os algoritmos ensinados nas aulas. Existe para 2x2, 3x3 e Pyraminx.
- **Cubo real:** `colors.ts` transforma as cores informadas em um estado do cubo e explica o erro quando ele não tem solução (peça repetida, quina torcida, meio virado, peças trocadas).
- **Cronômetro:** as médias de 5 e de 12 tiram o melhor e o pior tempo. Os embaralhamentos usam a notação das competições, menos no Skewb, no Megaminx e no Square-1, em que se embaralha à mão.
- **Aulas:** os testes conferem que cada algoritmo termina a etapa, preserva o que já estava pronto e começa no padrão que o texto descreve.

- **Visual:** as cores da interface ficam em `src/index.css`, neutras e com tema claro e escuro (`light-dark()`). O rosa é reservado para o próximo giro.

O amarelo fica em cima e o verde na frente em todas as aulas.
