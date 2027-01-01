import { afterEach, describe, expect, it, vi } from 'vitest';
import { buscar, porcao, CARDAPIO, diaDoCardapio, oQueCabe, compras, codigoValido, liquido, gramas, ajustarAoPeso } from '../src/alimentos.js';
import { totalItens, horasSono, mediaSono, cargas } from '../src/logica.js';
import { vazio } from '../src/dados.js';
import { novoCampo, cabe, fixar } from '../src/blocos.jsx';
import produto from '../api/produto.js';

describe('alimentos', () => {
  it('busca sem acento e mostra a comida pronta antes da crua', () => {
    expect(buscar('feijao carioca')[0].nome).toBe('Feijão, carioca, cozido');
    expect(buscar('arroz')[0].nome).not.toMatch(/cru/);
    expect(buscar('a')).toEqual([]);
  });
  it('calcula a porção a partir de 100 g', () => {
    expect(porcao({ nome: 'x', kcal: 128, prot: 2.5 }, 150)).toEqual({ nome: 'x', g: 150, kcal: 192, prot: 3.75 });
  });
  it('toda combinação do cardápio fica perto da meta e acima do mínimo seguro', () => {
    const testar = (i, c) => {
      if (i < CARDAPIO.length) return CARDAPIO[i].opcoes.forEach((_, k) => testar(i + 1, { ...c, [CARDAPIO[i].id]: k }));
      const t = diaDoCardapio(c);
      expect(t.kcal).toBeGreaterThan(1850);
      expect(t.kcal).toBeLessThan(2250);
      expect(t.prot).toBeGreaterThan(125);
    };
    testar(0, {});
    expect(diaDoCardapio({}).prot).toBeGreaterThan(145);
  });
  it('só sugere o que cabe nas calorias que sobram', () => {
    for (const o of oQueCabe(300, 60)) expect(totalItens(o.itens).kcal).toBeLessThanOrEqual(300);
    expect(oQueCabe(20, 60)).toEqual([]);
  });
  it('lista de compras cobre todas as combinações', () => {
    for (let k = 0; k < 3; k++) expect(compras({ cafe: k, almoco: k, lanche: k, jantar: k }).every((i) => i.nome && !/NaN/.test(i.qtd))).toBe(true);
  });
  it('desconta a vasilha e ajusta as porções ao peso', () => {
    expect([liquido(820, 320), liquido(300, 320), liquido(450, 0)]).toEqual([500, null, 450]);
    const r = ajustarAoPeso([{ g: 100, kcal: 100, prot: 10 }, { g: 300, kcal: 200, prot: 20 }, { g: null, kcal: 50, prot: 1 }], 200);
    expect(r).toEqual([{ g: 50, kcal: 50, prot: 5 }, { g: 150, kcal: 100, prot: 10 }, { g: null, kcal: 50, prot: 1 }]);
    expect(gramas(r)).toBe(200);
    expect(ajustarAoPeso([{ g: null, kcal: 50, prot: 1 }], 200)).toHaveLength(1);
  });
  it('confere o dígito do código de barras', () => {
    expect([codigoValido('7891000100103'), codigoValido('7891000100104'), codigoValido('96385074'), codigoValido('12')]).toEqual([true, false, true, false]);
  });
});

describe('apoio e cargas', () => {
  it('sono atravessa a meia-noite', () => {
    expect(horasSono({ deitou: '23:30', acordou: '07:00' })).toBe(7.5);
    expect(horasSono({ deitou: '00:30', acordou: '07:00' })).toBe(6.5);
    expect(horasSono({ deitou: '23:30' })).toBeNull();
    const s = vazio();
    s.sono = { '2027-01-04': { deitou: '23:00', acordou: '07:00' }, '2027-01-05': { deitou: '23:00', acordou: '05:00' } };
    expect(mediaSono(s, '2027-01-01', '2027-01-07')).toEqual({ dias: 2, horas: 7 });
  });
  it('primeira e melhor carga', () => {
    const s = vazio();
    s.treinos = [{ data: '2027-02-01', exercicios: { remada: { series: [{ kg: 30, reps: 10 }] } } }, { data: '2027-01-20', exercicios: { remada: { series: [{ kg: 25, reps: 10 }] } } }];
    expect(cargas(s, 'remada')).toEqual({ primeira: 25, melhor: 30, vezes: 2 });
  });
  it('blocos tiram a linha cheia', () => {
    const c = novoCampo();
    c[15].fill(1, 0, 8);
    expect(cabe(c, [[1, 1]], 7, 15)).toBe(false);
    const r = fixar(c, [[1, 1]], 8, 15, 2);
    expect(r.linhas).toBe(1);
    expect(r.campo.flat().every((v) => !v)).toBe(true);
  });
});

describe('api/produto', () => {
  afterEach(() => vi.unstubAllGlobals());
  const chamar = async (codigo, resposta) => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta));
    const res = { setHeader() {}, status(c) { this.codigo = c; return this; }, json(j) { this.corpo = j; return this; } };
    await produto({ method: 'GET', query: { codigo } }, res);
    return [res.codigo, res.corpo];
  };
  const ok = (product) => ({ ok: true, status: 200, json: async () => ({ product }) });
  it('devolve valores por 100 g e converte kJ', async () => {
    expect(await chamar('7891000100103', ok({ product_name: 'Aveia', brands: 'Marca, Outra', serving_quantity: '30', nutriments: { energy_100g: 1569, proteins_100g: 14.02 } })))
      .toEqual([200, { nome: 'Aveia, Marca', kcal: 375, prot: 14, porcao: 30 }]);
  });
  it('não inventa o que falta nem aceita valor impossível', async () => {
    expect((await chamar('7891000100103', ok({ product_name: 'X', nutriments: { 'energy-kcal_100g': 4000 } })))[1]).toMatchObject({ kcal: null, prot: null, porcao: null });
  });
  it('separa não achado, código ruim e base fora', async () => {
    expect((await chamar('7891000100103', { ok: false, status: 404, json: async () => ({ status: 0 }) }))[0]).toBe(404);
    expect((await chamar('../x', ok({})))[0]).toBe(400);
    expect((await chamar('7891000100103', { ok: false, status: 503 }))[0]).toBe(502);
  });
});
