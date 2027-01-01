# Operação 90

App de celular para acompanhar peso, comida, treino e revisões a cada 2 semanas.

- `src/plano.js`: datas, metas, exercícios e limites. Mudou o plano, mude aqui.
- `src/logica.js`: médias, gasto real e regras de decisão (testadas em `test/`).
- `src/dados.js`: armazenamento, importação do app antigo e backup.
- `api/refeicao.js`: estima calorias e proteína por texto ou foto. Usa `ANTHROPIC_API_KEY`, já configurada no Vercel.

## Dados

Ficam no navegador do aparelho, na chave `op90-v2`. A versão anterior usava `operacao90-state`: o app lê essa chave uma vez para importar o histórico e **nunca a altera nem apaga**. A importação só funciona no mesmo endereço do app antigo.

## Rodar

```
npm install
npm run dev
npm test
```

`npm run dev` não serve a pasta `api/`; a estimativa de comida funciona na versão publicada no Vercel.
