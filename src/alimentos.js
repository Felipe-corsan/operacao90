// Busca na tabela TACO, cardápio, sugestões e lista de compras.
import TACO from './taco.json';
import { totalItens, refeicoesDe } from './logica.js';

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// O leite líquido está sem calorias na TACO; estes dois usam valores comuns de rótulo.
const EXTRAS = [[9001, 'Leite integral', 60, 3.1], [9002, 'Leite desnatado', 35, 3.2]];
const LISTA = [...EXTRAS, ...TACO].map(([id, nome, kcal, prot]) => ({ id, nome, kcal, prot, chave: semAcento(nome) }));
const POR_ID = new Map(LISTA.map((a) => [a.id, a]));

/** Todas as palavras precisam aparecer. Comida pronta vem antes da crua. */
export function buscar(texto, max = 12) {
  const palavras = semAcento(texto).split(/[^a-z0-9]+/).filter((p) => p.length > 1);
  if (!palavras.length) return [];
  const nota = (a) => (a.chave.startsWith(palavras[0]) ? 0 : 2) + (/\bcr[ua]s?\b/.test(a.chave) ? 1 : 0);
  return LISTA.filter((a) => palavras.every((p) => a.chave.includes(p))).sort((a, b) => nota(a) - nota(b)).slice(0, max);
}

export const porcao = (a, g, nome = a.nome) => ({ nome, g, kcal: (a.kcal * g) / 100, prot: (a.prot * g) / 100 });
/** Gramas de comida na balança, sem a vasilha. */
export const liquido = (total, tara) => (total > tara ? Math.round(total - tara) : null);
export const gramas = (itens) => itens.reduce((t, i) => t + (i.g || 0), 0);
/** Muda as porções na mesma proporção até somarem o peso da balança. */
export function ajustarAoPeso(itens, alvo) {
  const k = alvo / gramas(itens);
  if (!Number.isFinite(k)) return itens;
  return itens.map((i) => (i.g > 0 ? { ...i, g: Math.round(i.g * k), kcal: i.kcal * k, prot: i.prot * k } : i));
}
const item = ([id, g, nome]) => porcao(POR_ID.get(id), g, nome);

// Quanto comprar para cada grama pronta, pela proteína do cru e do cozido na TACO.
const COMPRA = {
  3: ['Arroz', 2.5 / 7.2], 561: ['Feijão carioca', 4.8 / 20], 410: ['Peito de frango sem pele', 32 / 21.5], 377: ['Patinho', 35.9 / 21.7],
  413: ['Sobrecoxa sem pele', 29.2 / 17.6], 301: ['Filé de merluza', 26.6 / 16.6], 91: ['Batata inglesa', 1], 100: ['Brócolis', 1.2],
  116: ['Couve', 1.2], 78: ['Alface', 1.2], 157: ['Tomate', 1], 260: ['Azeite', 1], 488: ['Ovos', 1, 'ovo'], 52: ['Pão de forma integral', 1],
  182: ['Banana', 1.5], 222: ['Maçã', 1.1], 448: ['Iogurte natural', 1], 7: ['Aveia em flocos', 1], 9001: ['Leite integral', 1, 'leite'],
};

const ARROZ = [3, 150, 'Arroz'];
const FEIJAO = [561, 140, 'Feijão'];
const SALADA = [[78, 40, 'Alface'], [157, 100, 'Tomate'], [260, 8, 'Azeite']];
const opcao = (nome, medida, lista) => ({ nome, medida, lista, itens: lista.map(item) });
export const CARDAPIO = [
  { id: 'cafe', tipo: 'Café da manhã', opcoes: [
    opcao('Ovos com pão integral', '3 ovos cozidos, 2 fatias de pão, 1 banana e 1 copo de leite', [[488, 150, 'Ovos cozidos'], [52, 50, 'Pão integral'], [182, 80, 'Banana'], [9001, 200, 'Leite']]),
    opcao('Iogurte com aveia', '300 g de iogurte, 4 colheres de aveia, 1 banana e 2 ovos cozidos', [[448, 300, 'Iogurte natural'], [7, 40, 'Aveia'], [182, 80, 'Banana'], [488, 100, 'Ovos cozidos']]),
  ] },
  { id: 'almoco', tipo: 'Almoço', opcoes: [
    opcao('Frango grelhado', '1 filé grande (150 g), 6 colheres de arroz, 1 concha cheia de feijão e salada com azeite', [ARROZ, FEIJAO, [410, 150, 'Frango grelhado'], ...SALADA]),
    opcao('Patinho grelhado', '1 bife médio (130 g), 6 colheres de arroz, 1 concha cheia de feijão e brócolis com azeite', [ARROZ, FEIJAO, [377, 130, 'Patinho'], [100, 100, 'Brócolis'], [260, 8, 'Azeite']]),
  ] },
  { id: 'lanche', tipo: 'Lanche', opcoes: [
    opcao('Iogurte com maçã', '200 g de iogurte, 1 maçã e 2 colheres de aveia', [[448, 200, 'Iogurte natural'], [222, 130, 'Maçã'], [7, 20, 'Aveia']]),
    opcao('Vitamina de banana', '300 ml de leite e 1 banana', [[9001, 300, 'Leite'], [182, 80, 'Banana']]),
  ] },
  { id: 'jantar', tipo: 'Jantar', opcoes: [
    opcao('Sobrecoxa com batata', '2 sobrecoxas sem pele (150 g), 2 batatas médias e couve refogada', [[413, 150, 'Sobrecoxa assada'], [91, 250, 'Batata cozida'], [116, 80, 'Couve refogada']]),
    opcao('Peixe com arroz', '2 filés de merluza (200 g), 6 colheres de arroz e brócolis com azeite', [[301, 200, 'Merluza assada'], ARROZ, [100, 100, 'Brócolis'], [260, 8, 'Azeite']]),
    opcao('Arroz, feijão e ovos', '3 ovos cozidos, 6 colheres de arroz, 1 concha cheia de feijão e salada com azeite', [[488, 150, 'Ovos cozidos'], ARROZ, FEIJAO, ...SALADA]),
  ] },
];
export const escolhida = (ref, cardapio) => ref.opcoes[cardapio[ref.id]] || ref.opcoes[0];
export const diaDoCardapio = (cardapio) => totalItens(CARDAPIO.flatMap((r) => escolhida(r, cardapio).itens));

const LANCHES = [
  opcao('Frango grelhado', '1 filé pequeno (100 g)', [[410, 100, 'Frango grelhado']]),
  opcao('2 ovos cozidos', '100 g', [[488, 100, 'Ovos cozidos']]),
  opcao('Iogurte natural', '1 pote (200 g)', [[448, 200, 'Iogurte natural']]),
  opcao('Atum', '1 lata escorrida (120 g)', [[277, 120, 'Atum em lata']]),
  opcao('Leite', '1 copo (200 ml)', [[9001, 200, 'Leite']]),
  opcao('Queijo minas', '1 fatia média (40 g)', [[461, 40, 'Queijo minas']]),
  opcao('Banana', '1 unidade (80 g)', [[182, 80, 'Banana']]),
];

/** O que ainda cabe no dia: primeiro o que mais ajuda na proteína que falta. */
export function oQueCabe(kcalLivre, protFalta, max = 3) {
  const nota = (o) => { const t = totalItens(o.itens); return Math.min(t.prot, Math.max(0, protFalta)) - t.kcal / 50; };
  const todas = [...CARDAPIO.flatMap((r) => r.opcoes), ...LANCHES];
  return todas.filter((o) => totalItens(o.itens).kcal <= kcalLivre).sort((a, b) => nota(b) - nota(a)).slice(0, max);
}

/** Compras de 7 dias repetindo o cardápio escolhido, já convertidas para o peso cru. */
export function compras(cardapio, dias = 7) {
  const soma = new Map();
  for (const r of CARDAPIO) for (const [id, g] of escolhida(r, cardapio).lista) soma.set(id, (soma.get(id) || 0) + g * dias);
  return [...soma].map(([id, g]) => {
    const [nome, fator, un] = COMPRA[id];
    const total = g * fator;
    const qtd = un === 'ovo' ? `${Math.ceil(total / 50)} unidades`
      : un === 'leite' ? `${(Math.ceil(total / 500) / 2).toLocaleString('pt-BR')} L`
        : total >= 1000 ? `${(Math.ceil(total / 100) / 10).toLocaleString('pt-BR')} kg` : `${Math.ceil(total / 10) * 10} g`;
    return { nome, qtd };
  }).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** EAN-8, UPC-A, EAN-13 e GTIN-14 com o dígito verificador certo. */
export function codigoValido(c) {
  if (!/^(\d{8}|\d{12,14})$/.test(c)) return false;
  const d = [...c].map(Number);
  const dv = d.pop();
  const soma = d.reverse().reduce((t, x, i) => t + x * (i % 2 ? 1 : 3), 0);
  return (10 - (soma % 10)) % 10 === dv;
}

export const jaComeu = (s, data, tipo) => refeicoesDe(s, data).some((r) => r.tipo === tipo);
