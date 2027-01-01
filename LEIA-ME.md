# Operação 90

App de celular para acompanhar nutrição, exercício, apoio (sono, respiração, vontade de comer) e peso, com revisões a cada 2 semanas.

- `src/plano.js`: datas, metas, exercícios e limites. Mudou o plano, mude aqui.
- `src/logica.js`: médias, gasto real e regras de decisão (testadas em `test/`).
- `src/dados.js`: armazenamento, importação do app antigo e backup.
- `api/refeicao.js`: estima calorias e proteína por texto ou foto. Usa `ANTHROPIC_API_KEY`, já configurada no Vercel.
- `api/produto.js`: consulta um código de barras na Open Food Facts.
- `src/alimentos.js`: busca na tabela TACO, cardápio, sugestões e lista de compras.

## Fontes abertas

- [Open Food Facts](https://world.openfoodfacts.org): produtos, licença ODbL.
- Tabela TACO, 4ª edição, NEPA/Unicamp, a partir de [raulfdm/taco-api](https://github.com/raulfdm/taco-api) (MIT, © 2022 Raul de Melo). Em `src/taco.json`: `[id, nome, kcal, proteína]` por 100 g.
- [free-exercise-db](https://github.com/yuhonas/free-exercise-db): textos em domínio público. As fotos de lá **não** têm licença clara e não foram usadas.

## Dados

Ficam no navegador do aparelho, na chave `op90-v2`. A versão anterior usava `operacao90-state`: o app lê essa chave uma vez para importar o histórico e **nunca a altera nem apaga**. A importação só funciona no mesmo endereço do app antigo.

## Rodar

```
npm install
npm run dev
npm test
```

`npm run dev` não serve a pasta `api/`; a estimativa de comida funciona na versão publicada no Vercel.
