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

// Técnica adaptada do free-exercise-db (domínio público).
export const EXERCICIOS = [
  { id: 'legpress', nome: 'Leg press', dica: 'Pé inteiro apoiado.', como: ['Encoste toda a coluna e o quadril no banco, com os pés na largura dos ombros.', 'Desça devagar até os joelhos chegarem perto de 90 graus, sem o quadril sair do banco.', 'Empurre com o pé inteiro e pare antes de travar os joelhos.'] },
  { id: 'flexora', nome: 'Cadeira flexora', como: ['Ajuste o rolo para ficar logo abaixo da panturrilha e prenda as coxas.', 'Dobre os joelhos até o fim, sem tirar as costas do encosto.', 'Segure 1 segundo e volte devagar.'] },
  { id: 'supino', nome: 'Supino na máquina', como: ['Ajuste o banco para as manoplas ficarem na altura do meio do peito.', 'Empurre soltando o ar, sem tirar as costas do encosto.', 'Volte devagar, até sentir o peito alongar.'] },
  { id: 'remada', nome: 'Remada sentada', como: ['Sente com os joelhos um pouco dobrados e a coluna reta.', 'Puxe até a barriga, com os cotovelos perto do corpo.', 'Segure 1 segundo e volte devagar, sem balançar o tronco.'] },
  { id: 'puxada', nome: 'Puxada na frente', como: ['Prenda as coxas no apoio e segure a barra um pouco além dos ombros.', 'Puxe até a parte de cima do peito, levando os cotovelos para baixo.', 'Suba devagar até esticar os braços.'] },
  { id: 'prancha', nome: 'Prancha de joelhos', tempo: true, dica: 'Joelhos no chão, para não forçar a ponta do pé.', como: ['Apoie os antebraços, com os cotovelos embaixo dos ombros, e os joelhos no chão.', 'Contraia barriga e glúteos e deixe o corpo reto dos joelhos à cabeça.', 'Respire normalmente. Pare quando o quadril começar a cair.'] },
];
export const EXTENSORA = { nome: 'Cadeira extensora', dica: 'No lugar do leg press, sem apoiar o pé.', como: ['Ajuste o rolo para ficar logo acima do pé e o joelho na linha do eixo da máquina.', 'Estique as pernas soltando o ar e segure 1 segundo.', 'Desça devagar até 90 graus.'] };
export const DESCANSO = 90; // segundos entre séries

// Movimentos no chão ou em pé parado, sem carga no calcanhar.
export const SOLTAR = [
  { nome: 'Gato e vaca', seg: 40, texto: 'De quatro, arredonde as costas soltando o ar. Depois afunde a coluna puxando o ar.' },
  { nome: 'Joelhos no peito', seg: 40, texto: 'De costas, abrace os joelhos e deixe a lombar pesar no chão.' },
  { nome: 'Torção deitada, direita', seg: 30, texto: 'De costas, leve os joelhos dobrados para a direita. Mantenha os ombros no chão.' },
  { nome: 'Torção deitada, esquerda', seg: 30, texto: 'Agora os joelhos para a esquerda, respirando fundo.' },
  { nome: 'Quadril, lado direito', seg: 30, texto: 'Joelho direito no chão e pé esquerdo inteiro à frente. Leve o quadril para a frente, sem arquear as costas.' },
  { nome: 'Quadril, lado esquerdo', seg: 30, texto: 'Troque: joelho esquerdo no chão e pé direito à frente.' },
  { nome: 'Peito na porta', seg: 40, texto: 'Apoie os antebraços no batente, pés inteiros no chão, e avance o peito devagar.' },
  { nome: 'Ombros e pescoço', seg: 40, texto: 'Suba os ombros até as orelhas por 3 segundos e solte de uma vez. Repita.' },
];
export const MODELOS_PLANO = [
  { se: 'eu chegar em casa com muita fome', entao: 'como primeiro o prato que já está no cardápio' },
  { se: 'der vontade de doce depois do jantar', entao: 'espero 3 minutos com o jogo de blocos e como uma fruta se a fome for real' },
  { se: 'eu for comer fora', entao: 'escolho uma carne, arroz e feijão, e anoto antes de comer' },
  { se: 'eu perder um treino', entao: 'faço no dia seguinte, sem dobrar o próximo' },
];

export const PENDENCIAS = [
  { id: 'consulta', nome: 'Consulta médica' },
  { id: 'exames', nome: 'Exames de sangue' },
  { id: 'ortopedista', nome: 'Ortopedista, para o calcanhar' },
];
