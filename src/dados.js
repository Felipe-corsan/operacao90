import { KCAL_PADRAO, PROT_PADRAO } from './plano.js';

export const CHAVE = 'op90-v2';
export const CHAVE_ANTIGA = 'operacao90-state';

export const vazio = () => ({
  v: 2,
  pesos: {}, // { '2027-01-04': 112.8 }
  refeicoes: [], // { id, data, tipo, texto, hora, itens: [{ nome, g, kcal, prot }] }
  completos: {}, // dias com toda a comida anotada
  calcanhar: {}, // 0 não doeu, 1 ao forçar, 2 doeu muito
  cinturas: {},
  treinos: [], // { id, data, exercicios: { legpress: { series: [{ kg, reps }], dor } } }
  aerobico: [], // { id, data, tipo, min }
  notas: {}, // por início do bloco: { fome, energia, sono }
  feitos: {}, // pendências médicas
  trocas: {}, // exercício trocado por causa do calcanhar
  sono: {}, // por dia em que acordou: { deitou: '23:10', acordou: '07:00' }
  vontades: [], // { id, data, hora, antes, depois } de 0 a 10
  planos: [], // { id, se, entao }
  praticas: [], // { id, data, tipo: 'respiracao' | 'soltar' }
  produtos: {}, // código de barras: { nome, kcal, prot, porcao } por 100 g
  vasilhas: [], // { id, nome, g } peso vazio do prato ou da marmita
  vasilha: null, // a última usada
  cardapio: {}, // opção escolhida em cada refeição: { almoco: 1 }
  config: { kcal: KCAL_PADRAO, prot: PROT_PADRAO },
  importado: null,
  backupEm: null,
});

const ehData = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const n = (x) => (Number.isFinite(x) ? x : 0);

/** Copia o histórico do app de 2026. Nunca altera nem apaga os dados antigos. */
export function trazerAntigo(s, antigo) {
  const novo = structuredClone(s);
  let pesos = 0;
  let refeicoes = 0;
  for (const e of antigo.entries || []) {
    if (ehData(e.date) && e.weight > 0 && novo.pesos[e.date] == null) {
      novo.pesos[e.date] = e.weight;
      pesos++;
    }
  }
  const ja = new Set(novo.refeicoes.map((r) => r.id));
  for (const m of antigo.meals || []) {
    const id = `antigo-${m.id}`;
    if (!ehData(m.date) || ja.has(id)) continue;
    novo.refeicoes.push({
      id, data: m.date, tipo: m.tipo || 'Outro', texto: m.description || '',
      itens: [{ nome: m.description || 'Refeição', g: null, kcal: n(m.calories), prot: n(m.protein) }],
    });
    refeicoes++;
  }
  for (const m of antigo.measurements || []) {
    if (ehData(m.date) && m.cintura > 0 && novo.cinturas[m.date] == null) novo.cinturas[m.date] = m.cintura;
  }
  novo.importado = { pesos, refeicoes, treinos: (antigo.workoutLogs || []).length, visto: false };
  return novo;
}

const ler = (chave) => {
  const bruto = localStorage.getItem(chave);
  return bruto ? JSON.parse(bruto) : null;
};

const ehEstado = (x) =>
  x && x.v === 2 && typeof x.pesos === 'object' && Array.isArray(x.refeicoes) && Array.isArray(x.treinos) && Array.isArray(x.aerobico);
const completar = (x) => {
  const base = vazio();
  return { ...base, ...x, config: { ...base.config, ...x.config } };
};

/** Se os dados salvos estiverem ilegíveis, guarda uma cópia antes de seguir. */
export function carregar() {
  let s = vazio();
  try {
    const salvo = ler(CHAVE);
    if (salvo) {
      if (!ehEstado(salvo)) throw new Error('formato desconhecido');
      s = completar(salvo);
    }
  } catch {
    localStorage.setItem(`${CHAVE}-ilegivel-${Date.now()}`, localStorage.getItem(CHAVE));
  }
  if (!s.importado) {
    try {
      const antigo = ler(CHAVE_ANTIGA);
      if (antigo) s = trazerAntigo(s, antigo);
    } catch { /* histórico antigo ilegível: continua guardado, sem importar */ }
  }
  return s;
}

export function salvar(s) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export const gerarBackup = (s) =>
  JSON.stringify({ app: 'operacao90', em: new Date().toISOString(), dados: s, antigo: localStorage.getItem(CHAVE_ANTIGA) });

export function lerBackup(texto) {
  const b = JSON.parse(texto);
  if (b.app !== 'operacao90' || !ehEstado(b.dados)) throw new Error('arquivo de outro app');
  return { dados: completar(b.dados), antigo: typeof b.antigo === 'string' ? b.antigo : null };
}
