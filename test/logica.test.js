import { describe, expect, it } from 'vitest';
import { vazio, trazerAntigo } from '../src/dados.js';
import { faixa, somaDias, media7, metaEm, lerNum, gastoReal, metaPeloGasto, periodo, blocoDe, revisar, resumo, segundaDe, tendenciaCargas } from '../src/logica.js';

/** Peso linear a partir de 4/jan: 113 até 18/jan, depois `porSemana` a menos. */
function cenario({ fim, porSemana = 0.7, kcal = 2150, completos = true }) {
  const s = vazio();
  for (const d of faixa('2027-01-04', fim)) {
    const dias = Math.max(0, (Date.parse(d) - Date.parse('2027-01-18')) / 86400000);
    s.pesos[d] = 113 - (porSemana / 7) * dias;
    s.refeicoes.push({ id: d, data: d, tipo: 'Almoço', texto: '', itens: [{ nome: 'x', g: 1, kcal, prot: 150 }] });
    if (completos) s.completos[d] = true;
  }
  return s;
}

describe('contas', () => {
  it('lê números com vírgula, ponto e milhar', () => {
    expect([lerNum('112,4'), lerNum('112.4'), lerNum('1.850'), lerNum(''), lerNum('abc')]).toEqual([112.4, 112.4, 1850, null, null]);
  });
  it('semana começa na segunda', () => {
    expect(segundaDe('2027-01-10')).toBe('2027-01-04');
    expect(segundaDe('2027-01-04')).toBe('2027-01-04');
  });
  it('média exige 3 pesagens', () => {
    expect(media7({ '2027-01-04': 113, '2027-01-05': 112 }, '2027-01-05')).toBeNull();
    expect(media7({ '2027-01-04': 113, '2027-01-05': 112, '2027-01-06': 111 }, '2027-01-06')).toBe(112);
  });
  it('linha da meta passa pelos marcos do plano', () => {
    expect(metaEm('2027-01-17', 113)).toBeNull();
    expect(metaEm('2027-01-18', 113)).toBe(113);
    expect(metaEm('2027-03-31', 113)).toBe(106);
    expect(metaEm('2027-12-31', 113)).toBe(90);
  });
  it('blocos de 14 dias', () => {
    expect(periodo(0)).toEqual({ ini: '2027-01-04', fim: '2027-01-17' });
    expect(periodo(2)).toEqual({ ini: '2027-02-01', fim: '2027-02-14' });
    expect(blocoDe('2027-01-18')).toBe(1);
  });
});

describe('gasto', () => {
  it('soma o peso perdido às calorias', () => {
    const s = cenario({ fim: '2027-02-14' });
    // 0,7 kg por semana = 0,1 kg por dia = 770 kcal
    expect(gastoReal(s, '2027-02-01', '2027-02-14').gasto).toBeCloseTo(2920, 0);
  });
  it('ignora dias incompletos e não calcula com poucos', () => {
    const s = cenario({ fim: '2027-01-17', kcal: 2800 });
    s.refeicoes.find((r) => r.data === '2027-01-06').itens[0].kcal = 300;
    delete s.completos['2027-01-06'];
    expect(gastoReal(s, '2027-01-04', '2027-01-17').gasto).toBeCloseTo(2800, 0);
    for (const d of faixa('2027-01-07', '2027-01-12')) delete s.completos[d];
    expect(gastoReal(s, '2027-01-04', '2027-01-17')).toBeNull();
  });
  it('meta nunca fica abaixo de 1.800', () => {
    expect(metaPeloGasto(2850)).toBe(2200);
    expect(metaPeloGasto(2000)).toBe(1800);
  });
});

describe('regras de decisão', () => {
  const r = (s, b) => revisar(s, b, somaDias(periodo(b).fim, 1));
  it('medição vira meta de calorias', () => expect(r(cenario({ fim: '2027-01-17', kcal: 2800 }), 0).kcal).toBe(2150));
  it('não decide com o bloco aberto', () => expect(revisar(cenario({ fim: '2027-02-10' }), 2, '2027-02-10').aberta).toBe(true));
  it('não ajusta no primeiro bloco do corte', () => expect(r(cenario({ fim: '2027-01-31', porSemana: 0 }), 1).titulo).toBe('Siga igual.'));
  it('dentro da meta, não muda', () => expect(r(cenario({ fim: '2027-02-14' }), 2).titulo).toBe('Não mude nada.'));
  it('lento e bem anotado, corta 150', () => expect(r(cenario({ fim: '2027-02-14', porSemana: 0.3 }), 2).kcal).toBe(2000));
  it('lento e mal anotado, pede anotação', () => {
    const x = r(cenario({ fim: '2027-02-14', porSemana: 0.3, completos: false }), 2);
    expect(x.titulo).toBe('Anote todos os dias');
    expect(x.kcal).toBeUndefined();
  });
  it('não corta abaixo do mínimo', () => {
    const s = cenario({ fim: '2027-02-14', porSemana: 0.3 });
    s.config.kcal = 1800;
    expect(r(s, 2).titulo).toBe('Some 60 min de bicicleta');
  });
  it('rápido demais, soma 200', () => expect(r(cenario({ fim: '2027-02-14', porSemana: 1.3 }), 2).kcal).toBe(2350));
  it('poucas pesagens, não decide', () => {
    const s = cenario({ fim: '2027-02-14' });
    for (const d of faixa('2027-02-01', '2027-02-08')) delete s.pesos[d];
    expect(r(s, 2).titulo).toBe('Faltam pesos');
  });
  it('acima de 108 no fim de março, médico', () => expect(r(cenario({ fim: '2027-04-11', porSemana: 0.3 }), 6).titulo).toBe('Converse com o médico'));
  it('cargas caindo com fome alta, pausa', () => {
    const s = cenario({ fim: '2027-02-14' });
    const t = (data, kg) => s.treinos.push({ id: data, data, exercicios: { supino: { series: [{ kg, reps: 10 }] } } });
    t('2027-01-20', 40); t('2027-02-03', 35);
    expect(tendenciaCargas(s, 2)).toBe('caindo');
    expect(r(s, 2).titulo).toBe('Não mude nada.');
    s.notas['2027-02-01'] = { fome: 9 };
    expect(r(s, 2).titulo).toBe('Faça uma pausa no corte');
  });
  it('resumo traz os 14 dias', () => expect(resumo(cenario({ fim: '2027-01-17' }), 0, '2027-01-18').split('\n').filter((l) => /^2027/.test(l))).toHaveLength(14));
});

describe('histórico de 2026', () => {
  const antigo = {
    entries: [{ id: 'a', date: '2026-07-01', weight: 107 }, { id: 'b', date: 'lixo', weight: 1 }],
    meals: [{ id: 'm', date: '2026-07-01', tipo: 'Almoço', description: 'arroz', calories: 200, protein: 4 }],
    measurements: [{ date: '2026-07-02', cintura: 110 }], workoutLogs: [{}],
  };
  it('importa sem mexer no original e sem duplicar', () => {
    const copia = structuredClone(antigo);
    const s = trazerAntigo(trazerAntigo(vazio(), antigo), antigo);
    expect(antigo).toEqual(copia);
    expect(s.pesos).toEqual({ '2026-07-01': 107 });
    expect(s.refeicoes).toHaveLength(1);
    expect(s.cinturas['2026-07-02']).toBe(110);
  });
});
