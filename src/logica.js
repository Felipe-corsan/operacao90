import {
  MEDICAO, CORTE, METAS, KCAL_MINIMO, KCAL_POR_KG, ALERTA_MEDICO, FASES_TREINO, KCAL_PADRAO,
} from './plano.js';

const DIA = 86400000;
const utc = (d) => Date.parse(d + 'T00:00:00Z');
export const hojeISO = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const somaDias = (d, n) => new Date(utc(d) + n * DIA).toISOString().slice(0, 10);
export const difDias = (a, b) => Math.round((utc(b) - utc(a)) / DIA);
export const faixa = (ini, fim) => {
  const r = [];
  for (let d = ini; d <= fim; d = somaDias(d, 1)) r.push(d);
  return r;
};
export const segundaDe = (d) => somaDias(d, -((new Date(utc(d)).getUTCDay() + 6) % 7));

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const dataLonga = (d) => `${Number(d.slice(8))} de ${MESES[Number(d.slice(5, 7)) - 1]}`;
export const dataCurta = (d) => `${Number(d.slice(8))} ${MESES[Number(d.slice(5, 7)) - 1].slice(0, 3)}`;
export const dataDia = (d) => `${SEMANA[new Date(utc(d)).getUTCDay()]}, ${dataLonga(d)}`;
export const num = (n, casas = 0) =>
  n == null || Number.isNaN(n) ? '–' : n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
// "112,4", "112.4" e "1.850" (milhar) viram número; vazio ou texto vira null.
export const lerNum = (s) => {
  const t = String(s ?? '').trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  return /^\d+(\.\d*)?$/.test(t) ? Number(t) : null;
};

const mediaDe = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const pesosEm = (pesos, ini, fim) => faixa(ini, fim).filter((d) => pesos[d] != null).map((d) => ({ d, kg: pesos[d] }));

/** Média dos 7 dias que terminam em `data`. Com menos de 3 pesagens, não há média. */
export function media7(pesos, data) {
  const v = pesosEm(pesos, somaDias(data, -6), data);
  return v.length >= 3 ? mediaDe(v.map((x) => x.kg)) : null;
}

/** Ponto de partida da linha da meta: média da medição de janeiro. */
export function pesoInicial(pesos) {
  const v = pesosEm(pesos, MEDICAO, somaDias(CORTE, -1));
  return v.length >= 3 ? mediaDe(v.map((x) => x.kg)) : null;
}

export function metaEm(data, inicial) {
  if (inicial == null || data < CORTE) return null;
  let a = { data: CORTE, kg: inicial };
  for (const b of METAS) {
    if (data <= b.data) return a.kg + ((b.kg - a.kg) * difDias(a.data, data)) / difDias(a.data, b.data);
    a = b;
  }
  return a.kg;
}

/** kg por dia pela reta que melhor passa pelos pesos (negativo = perdendo). */
export function inclinacao(pesos, ini, fim, minimo) {
  const v = pesosEm(pesos, ini, fim).map((x) => [difDias(ini, x.d), x.kg]);
  if (v.length < minimo) return null;
  const mx = mediaDe(v.map((p) => p[0]));
  const my = mediaDe(v.map((p) => p[1]));
  const den = v.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  return den ? v.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / den : null;
}

export const refeicoesDe = (s, data) => s.refeicoes.filter((r) => r.data === data);
export const totalItens = (itens) => itens.reduce((t, i) => ({ kcal: t.kcal + i.kcal, prot: t.prot + i.prot }), { kcal: 0, prot: 0 });
export const totalDia = (s, data) => totalItens(refeicoesDe(s, data).flatMap((r) => r.itens));

/** Só dias marcados como completos entram: um dia pela metade falsearia o gasto. */
export function comida(s, ini, fim) {
  const dias = faixa(ini, fim).filter((d) => s.completos[d] && refeicoesDe(s, d).length);
  const t = dias.map((d) => totalDia(s, d));
  return { dias: dias.length, kcal: mediaDe(t.map((x) => x.kcal)), prot: mediaDe(t.map((x) => x.prot)) };
}

/** Gasto diário = calorias comidas + peso perdido por dia x 7.700. */
export function gastoReal(s, ini, fim) {
  const n = difDias(ini, fim) + 1;
  const c = comida(s, ini, fim);
  const inc = inclinacao(s.pesos, ini, fim, Math.ceil(n * 0.6));
  if (inc == null || c.dias < Math.ceil(n * 0.7)) return null;
  return { gasto: c.kcal - inc * KCAL_POR_KG, comidas: c.kcal, perda: -inc * n, dias: n };
}

export const metaPeloGasto = (gasto) => Math.max(KCAL_MINIMO, Math.round((gasto - 650) / 50) * 50);

export const blocoDe = (data) => Math.max(0, Math.floor(difDias(MEDICAO, data) / 14));
export const periodo = (b) => ({ ini: somaDias(MEDICAO, b * 14), fim: somaDias(MEDICAO, b * 14 + 13) });

export const faseTreino = (data) => [...FASES_TREINO].reverse().find((f) => data >= f.desde) || null;
export const minutos = (s, ini, fim) => s.aerobico.filter((a) => a.data >= ini && a.data <= fim).reduce((t, a) => t + a.min, 0);

// Força estimada da melhor série (fórmula de Epley), para comparar carga com repetições diferentes.
const forca = (series) => Math.max(0, ...series.map((x) => x.kg * (1 + x.reps / 30)));

/** Mediana da variação por exercício contra o bloco anterior. */
export function tendenciaCargas(s, b) {
  const melhor = (p) => {
    const m = {};
    for (const t of s.treinos) {
      if (t.data < p.ini || t.data > p.fim) continue;
      for (const [id, e] of Object.entries(t.exercicios)) {
        const f = id === 'prancha' ? 0 : forca(e.series);
        if (f > 0) (m[id] ||= []).push(f);
      }
    }
    return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, mediaDe(v)]));
  };
  if (b < 1) return null;
  const antes = melhor(periodo(b - 1));
  const agora = melhor(periodo(b));
  const v = Object.keys(agora).filter((k) => antes[k]).map((k) => agora[k] / antes[k] - 1).sort((x, y) => x - y);
  if (!v.length) return null;
  const meio = (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2;
  return meio < -0.03 ? 'caindo' : meio > 0.03 ? 'subindo' : 'estáveis';
}

/** Aplica as regras de decisão do plano a um bloco de 2 semanas. */
export function revisar(s, b, hoje) {
  const { ini, fim } = periodo(b);
  const c = comida(s, ini, fim);
  const pesagens = pesosEm(s.pesos, ini, fim).length;
  const inc = inclinacao(s.pesos, ini, fim, 8);
  const inicial = pesoInicial(s.pesos);
  const media = media7(s.pesos, fim);
  const meta = metaEm(fim, inicial);
  const cargas = tendenciaCargas(s, b);
  const notas = s.notas[ini] || {};
  const ritmo = inc == null ? null : -inc * 7;
  const base = { ini, fim, comida: c, pesagens, media, meta, cargas, notas, ritmo, gasto: gastoReal(s, b > 1 ? somaDias(ini, -14) : ini, fim) };
  // Com 4 semanas a conta oscila menos; sem dados para isso, usa só as 2 do bloco.
  base.gasto ||= gastoReal(s, ini, fim);
  const r = (titulo, texto, extra = {}) => ({ ...base, titulo, texto, ...extra });

  if (hoje <= fim) {
    return r('Em andamento', `Este bloco fecha em ${dataLonga(fim)}. A decisão aparece no dia seguinte.`, { aberta: true });
  }
  if (b === 0) {
    if (!base.gasto) return r('Faltam dados', 'Para medir o gasto são precisos pelo menos 9 pesagens e 10 dias de comida completos. Até lá, use a meta provisória do plano.');
    const kcal = metaPeloGasto(base.gasto.gasto);
    return r(`Comece com ${num(kcal)} kcal`, 'É o seu gasto medido em janeiro, menos 650 kcal. Substitui a estimativa do plano.', { kcal });
  }
  if (b === 1) return r('Siga igual.', 'A queda das primeiras semanas inclui água. As regras de ajuste valem a partir do próximo bloco.');
  if (ritmo == null || media == null || meta == null) {
    return r('Faltam pesos', 'Com menos de 8 pesagens em 2 semanas não dá para decidir. Não mude nada e pese-se todo dia.');
  }

  const medico = ini <= ALERTA_MEDICO.data && fim >= ALERTA_MEDICO.data && (media7(s.pesos, ALERTA_MEDICO.data) ?? media) > ALERTA_MEDICO.kg;
  if (medico) return r('Converse com o médico', 'Você está acima de 108 kg no fim de março. Discuta medicação em vez de cortar mais comida.');
  if (cargas === 'caindo' && (notas.fome >= 8 || (notas.energia != null && notas.energia <= 2))) {
    return r('Faça uma pausa no corte', 'As cargas caíram e a fome ou o cansaço estão altos. Passe 1 ou 2 semanas comendo para manter o peso.');
  }
  const atual = s.config.kcal || KCAL_PADRAO;
  const inc21 = inclinacao(s.pesos, somaDias(fim, -20), fim, 12);
  if (inc21 != null && -inc21 * 7 > 1.1) {
    return r('Coma 200 kcal a mais', `Você perde ${num(-inc21 * 7, 1)} kg por semana há 3 semanas, mais rápido que o limite de 1,1 kg.`, { kcal: atual + 200 });
  }
  if (media <= meta + 0.3) return r('Não mude nada.', 'Você está dentro da meta.');
  const esperado = ((metaEm(ini, inicial) - meta) / 13) * 7;
  if (ritmo >= esperado) return r('Não mude nada.', 'Você ainda está acima da linha, mas no ritmo certo para alcançá-la.');
  if (c.dias < 12) return r('Anote todos os dias', `O peso caiu menos que o previsto, mas só ${c.dias} de 14 dias têm a comida completa. Acerte isso antes de cortar.`);
  const novo = Math.max(KCAL_MINIMO, atual - 150);
  if (novo === atual) return r('Some 60 min de bicicleta', 'Você já está no mínimo de 1.800 kcal. Aumente o movimento na semana, não o corte.');
  return r(`Corte ${num(atual - novo)} kcal`, 'O peso ficou abaixo do ritmo por 2 semanas com a comida bem anotada. Se preferir, some 60 min de bicicleta por semana e mantenha as calorias.', { kcal: novo });
}

const minutosDe = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
/** Horas de sono; passar da meia-noite conta certo. */
export function horasSono(x) {
  if (!x?.deitou || !x?.acordou) return null;
  return ((minutosDe(x.acordou) - minutosDe(x.deitou) + 1440) % 1440) / 60 || null;
}
export function mediaSono(s, ini, fim) {
  const v = faixa(ini, fim).map((d) => horasSono(s.sono[d])).filter((h) => h != null);
  return { dias: v.length, horas: v.length ? v.reduce((a, h) => a + h, 0) / v.length : null };
}
export const horaTexto = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };

/** Primeira e melhor carga de cada exercício. */
export function cargas(s, id) {
  const v = s.treinos.filter((t) => t.exercicios[id]?.series.length).sort((a, b) => (a.data < b.data ? -1 : 1))
    .map((t) => Math.max(...t.exercicios[id].series.map((x) => x.kg || 0)));
  return v.length ? { primeira: v[0], melhor: Math.max(...v), vezes: v.length } : null;
}

/** Texto para colar na conversa com o Claude. */
export function resumo(s, b, hoje) {
  const r = revisar(s, b, hoje);
  const sono = mediaSono(s, r.ini, r.fim);
  const l = [
    `Operação 90, ${dataLonga(r.ini)} a ${dataLonga(r.fim)}`,
    `Decisão do app: ${r.titulo} ${r.texto}`,
    `Média de 7 dias no fim: ${num(r.media, 1)} kg. Meta: ${num(r.meta, 1)} kg.`,
    `Comida (${r.comida.dias} dias completos): ${num(r.comida.kcal)} kcal e ${num(r.comida.prot)} g de proteína por dia.`,
    `Gasto medido: ${r.gasto ? `${num(r.gasto.gasto)} kcal por dia (${r.gasto.dias} dias)` : 'faltam dados'}.`,
    `Aeróbico: ${minutos(s, r.ini, r.fim)} min. Cargas: ${r.cargas || 'sem comparação'}.`,
    `Fome ${r.notas.fome ?? '–'}, energia ${r.notas.energia ?? '–'}, sono ${r.notas.sono ?? '–'} (0 a 10).`,
    `Horas de sono: ${sono.dias ? `${horaTexto(sono.horas)} por noite (${sono.dias} noites)` : 'sem registro'}.`,
    `Dias com dor no calcanhar: ${faixa(r.ini, r.fim).filter((d) => s.calcanhar[d] > 0).length}.`,
    '',
    'Dia; peso (kg); kcal; proteína (g); dia completo',
  ];
  for (const d of faixa(r.ini, r.fim)) {
    const t = totalDia(s, d);
    l.push(`${d}; ${s.pesos[d] != null ? num(s.pesos[d], 1) : ''}; ${Math.round(t.kcal)}; ${Math.round(t.prot)}; ${s.completos[d] ? 'sim' : 'não'}`);
  }
  return l.join('\n');
}
