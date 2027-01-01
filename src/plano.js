// O protocolo em números. Se o plano mudar, mude aqui.
export const MEDICAO = '2027-01-04';
export const CORTE = '2027-01-18';
export const METAS = [
  { data: '2027-03-31', kg: 106 },
  { data: '2027-06-30', kg: 100 },
  { data: '2027-09-30', kg: 95 },
  { data: '2027-12-31', kg: 90 },
];
export const KCAL_PADRAO = 2150;
export const PROT_PADRAO = 150;
export const KCAL_MINIMO = 1800;
export const KCAL_POR_KG = 7700;
export const ALERTA_MEDICO = { data: '2027-03-31', kg: 108 };

export const FASES_TREINO = [
  { desde: '2027-01-18', vezes: 2, series: 2, aerobico: 45, texto: '3 vezes de 10 a 15 min' },
  { desde: '2027-02-15', vezes: 3, series: 2, aerobico: 90, texto: 'subir aos poucos até 90 min' },
  { desde: '2027-04-01', vezes: 3, series: 3, aerobico: 150, texto: '150 min, até 300 se estiver bem' },
];

export const EXERCICIOS = [
  { id: 'legpress', nome: 'Leg press', dica: 'Pé inteiro apoiado.' },
  { id: 'flexora', nome: 'Cadeira flexora' },
  { id: 'supino', nome: 'Supino na máquina' },
  { id: 'remada', nome: 'Remada sentada' },
  { id: 'puxada', nome: 'Puxada na frente' },
  { id: 'prancha', nome: 'Prancha', tempo: true },
];

export const PENDENCIAS = [
  { id: 'consulta', nome: 'Consulta médica' },
  { id: 'exames', nome: 'Exames de sangue' },
  { id: 'ortopedista', nome: 'Ortopedista, para o calcanhar' },
];
