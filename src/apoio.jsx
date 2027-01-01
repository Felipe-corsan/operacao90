import { useEffect, useState } from 'preact/hooks';
import { CORTE, MODELOS_PLANO, SOLTAR } from './plano.js';
import { num, somaDias, horasSono, mediaSono, horaTexto, refeicoesDe } from './logica.js';
import { Icone, Voltar, relogio, useContagem, useTelaAcesa } from './ui.jsx';
import { Blocos } from './blocos.jsx';

const novoId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function Sono({ s, mudar, data }) {
  const x = s.sono[data] || {};
  const h = horasSono(x);
  const por = (campo) => (e) => { const v = e.currentTarget.value; mudar((n) => { const y = (n.sono[data] ||= {}); if (v) y[campo] = v; else delete y[campo]; if (!y.deitou && !y.acordou) delete n.sono[data]; }); };
  return (
    <section class="cartao">
      <div class="entre base"><h2>Sono da última noite</h2><span class="apoio pequeno">{h ? horaTexto(h) : 'meta: 7 a 8 h'}</span></div>
      <div class="grade2">
        <label class="rotulo pequeno">Dormi às<input class="campo" type="time" value={x.deitou || ''} onChange={por('deitou')} /></label>
        <label class="rotulo pequeno">Acordei às<input class="campo" type="time" value={x.acordou || ''} onChange={por('acordou')} /></label>
      </div>
    </section>
  );
}

const Atalho = ({ titulo, texto, para }) => (
  <section class="cartao"><div class="entre"><div><h2>{titulo}</h2><span class="apoio">{texto}</span></div><a class="bt botao" aria-label={`Abrir ${titulo}`} href={`#${para}`}>Abrir</a></div></section>
);

export function Apoio({ s, mudar, hoje }) {
  const m = mediaSono(s, somaDias(hoje, -6), hoje);
  const semana = (tipo) => s.praticas.filter((p) => p.tipo === tipo && p.data > somaDias(hoje, -7)).length;
  const vezes = (n) => `${n} ${n === 1 ? 'vez' : 'vezes'} em 7 dias`;
  return (
    <>
      <header><h1>Apoio</h1><p class="apoio">O que ajuda além da dieta e do treino.</p></header>
      <section class="aviso"><h2>Bateu vontade de comer?</h2><p>{hoje < CORTE ? 'Até 17 de janeiro, coma como sempre e anote. Depois, jogue 3 minutos e veja se ela diminui.' : 'Jogue 3 minutos e veja se ela diminui.'}</p><a class="bt botao" style="color:var(--tinta)" href="#vontade">{hoje < CORTE ? 'Conhecer' : 'Começar'}</a></section>
      <section class="cartao">
        <h2>Sono</h2>
        {m.dias ? <div class="n" style="font-size:36px;line-height:1">{horaTexto(m.horas)} <span class="apoio" style="font-size:18px">por noite, em {m.dias} de 7</span></div> : <p class="apoio">Anote na tela Hoje, junto com o peso.</p>}
        <p>{m.dias >= 3 && m.horas < 7 ? 'Está abaixo de 7 h. Tente dormir 30 minutos mais cedo nesta semana.' : m.dias >= 3 ? 'Está na meta. Mantenha o horário de dormir.' : 'A meta do plano é dormir de 7 a 8 h.'}</p>
        <p class="apoio pequeno">Num estudo, pessoas com sobrepeso que dormiam pouco passaram a dormir 1,2 h a mais e comeram cerca de 270 kcal a menos por dia, sem dieta.</p>
      </section>
      <Atalho titulo="Respirar" texto={semana('respiracao') ? vezes(semana('respiracao')) : '5 min para baixar a tensão'} para="respirar" />
      <Atalho titulo="Soltar o corpo" texto={semana('soltar') ? vezes(semana('soltar')) : '5 min de mobilidade guiada'} para="soltar" />
      <Planos s={s} mudar={mudar} />
    </>
  );
}

function Planos({ s, mudar }) {
  const [novo, setNovo] = useState(null);
  const sobra = MODELOS_PLANO.filter((m) => !s.planos.some((p) => p.se === m.se));
  const somar = (p) => { mudar((n) => { n.planos.push({ id: novoId(), se: p.se.trim(), entao: p.entao.trim() }); }); setNovo(null); };
  return (
    <section class="cartao">
      <h2>Planos para a hora difícil</h2>
      <p class="apoio">Em estudos, combinar antes o que fazer ajudou as pessoas a comer melhor.</p>
      {s.planos.length > 0 && <div class="linhas">{s.planos.map((p) => <div class="entre" key={p.id}><p><strong>Se</strong> {p.se}, <strong>então</strong> {p.entao}.</p><button class="redondo apoio" aria-label={`Tirar plano: se ${p.se}`} onClick={() => mudar((n) => { n.planos = n.planos.filter((x) => x.id !== p.id); })}><Icone n="x" t={18} /></button></div>)}</div>}
      {!novo && sobra.length > 0 && <details open={!s.planos.length}><summary>Ideias prontas</summary><div class="linhas">{sobra.map((p) => <div class="entre" key={p.se}><p>Se {p.se}, então {p.entao}.</p><button class="bt baixo" style="flex:none;padding:0 14px" onClick={() => somar(p)}>Usar</button></div>)}</div></details>}
      {novo ? <>
        <label class="rotulo">Se<input class="campo" maxLength={120} placeholder="eu ficar trabalhando até tarde" value={novo.se} onInput={(e) => setNovo({ ...novo, se: e.currentTarget.value })} /></label>
        <label class="rotulo">então<input class="campo" maxLength={120} placeholder="janto antes das 20 h" value={novo.entao} onInput={(e) => setNovo({ ...novo, entao: e.currentTarget.value })} /></label>
        <div class="grade2"><button class="bt" onClick={() => setNovo(null)}>Cancelar</button><button class="bt marcado" disabled={!novo.se.trim() || !novo.entao.trim()} onClick={() => somar(novo)}>Salvar</button></div>
      </> : <button class="link" onClick={() => setNovo({ se: '', entao: '' })}>Escrever o meu</button>}
    </section>
  );
}

// Suspiro cíclico: puxa o ar, completa com um gole curto e solta devagar.
const FASES = [['Puxe o ar pelo nariz', 3, 0.85], ['Mais um pouco', 1.5, 1], ['Solte devagar pela boca', 6.5, 0.45]];
const CICLO = FASES.reduce((t, f) => t + f[1], 0);

export function Respirar({ mudar, hoje }) {
  const [fim, setFim] = useState(0);
  const [pronto, setPronto] = useState(false);
  const falta = useContagem(fim, () => { mudar((n) => { n.praticas.push({ id: novoId(), data: hoje, tipo: 'respiracao' }); }); setFim(0); setPronto(true); navigator.vibrate?.(200); });
  useTelaAcesa(fim > 0);
  let t = fim ? (Math.max(0, 300000 - (fim - Date.now())) / 1000) % CICLO : 0;
  let k = 0;
  while (k < 2 && t >= FASES[k][1]) t -= FASES[k++][1];
  return (
    <>
      <Voltar para="apoio" />
      <header><h1>Respirar</h1><p class="apoio">Duas puxadas pelo nariz e uma saída longa pela boca, por 5 minutos.</p></header>
      <section class="cartao" style="text-align:center">
        <div class="sopro"><i style={fim ? `transform:scale(${FASES[k][2]});transition-duration:${FASES[k][1]}s` : ''} /><span style="position:relative;max-width:150px" aria-live="off">{fim ? FASES[k][0] : pronto ? 'Feito' : 'Sente ou deite'}</span></div>
        {fim > 0 && <div class="n" style="font-size:28px">{relogio(falta)}</div>}
        {fim ? <button class="bt" onClick={() => setFim(0)}>Parar</button> : <button class="bt forte" onClick={() => { setPronto(false); setFim(Date.now() + 300000); }}>{pronto ? 'Fazer de novo' : 'Começar'}</button>}
      </section>
      <p class="apoio">Num estudo de 28 dias com 108 pessoas, 5 minutos por dia melhoraram o humor mais do que a meditação. A ansiedade caiu igual nos dois grupos. Se ficar com tontura, pare e respire normalmente.</p>
    </>
  );
}

export function Soltar({ mudar, hoje }) {
  const [k, setK] = useState(-1);
  const [fim, setFim] = useState(0);
  const ir = (i) => {
    navigator.vibrate?.(120);
    if (i >= SOLTAR.length) { mudar((n) => { n.praticas.push({ id: novoId(), data: hoje, tipo: 'soltar' }); }); setFim(0); setK(SOLTAR.length); return; }
    // 5 segundos a mais para trocar de posição.
    setK(i); setFim(Date.now() + (SOLTAR[i].seg + 5) * 1000);
  };
  const falta = useContagem(fim, () => ir(k + 1));
  const andando = k >= 0 && k < SOLTAR.length;
  useTelaAcesa(andando);
  return (
    <>
      <Voltar para="apoio" />
      <header><h1>Soltar o corpo</h1><p class="apoio">8 movimentos, 5 minutos, com um tapete ou colchonete.</p></header>
      {andando ? (
        <section class="aviso"><p>{k + 1} de {SOLTAR.length}</p><h2>{SOLTAR[k].nome}</h2><p style="font-size:18px">{SOLTAR[k].texto}</p><div class="n" style="font-size:54px;line-height:1">{relogio(falta)}</div>
          <div class="grade2"><button class="bt" style="color:var(--tinta)" onClick={() => { setFim(0); setK(-1); }}>Parar</button><button class="bt" style="color:var(--tinta)" onClick={() => ir(k + 1)}>Próximo</button></div></section>
      ) : <><button class="bt forte" onClick={() => ir(0)}>{k === SOLTAR.length ? 'Fazer de novo' : 'Começar'}</button>{k === SOLTAR.length && <p role="status">Feito e anotado.</p>}</>}
      <section class="cartao"><div class="linhas">{SOLTAR.map((m) => <div key={m.nome}><strong>{m.nome}</strong><p class="apoio">{m.texto}</p></div>)}</div></section>
      <p>Alongue até sentir puxar, nunca até doer. Serve para aliviar a tensão e não trata o calcanhar. Se der fisgada, pare o movimento.</p>
    </>
  );
}

const Nota = ({ rotulo, valor, aoMudar }) => (
  <label class="rotulo"><span class="entre base"><span>{rotulo}</span><span class="n" style="font-size:28px">{valor}</span></span><input type="range" min="0" max="10" value={valor} onInput={(e) => aoMudar(Number(e.currentTarget.value))} /></label>
);

export function Vontade({ s, mudar, hoje }) {
  const [passo, setPasso] = useState('antes');
  const [antes, setAntes] = useState(5);
  const [depois, setDepois] = useState(5);
  const [fim, setFim] = useState(0);
  const falta = useContagem(fim, () => { setFim(0); setDepois(antes); setPasso('depois'); navigator.vibrate?.(200); });
  useTelaAcesa(fim > 0);
  useEffect(() => { scrollTo(0, 0); }, [passo]);
  const ultima = refeicoesDe(s, hoje).map((r) => r.hora).filter(Boolean).sort().at(-1);
  const d = new Date();
  const horas = ultima ? (d.getHours() * 60 + d.getMinutes() - Number(ultima.slice(0, 2)) * 60 - Number(ultima.slice(3))) / 60 : null;
  const v = s.vontades;
  const media = (c) => v.reduce((t, x) => t + x[c], 0) / v.length;
  const salvar = () => { mudar((n) => { n.vontades.push({ id: novoId(), data: hoje, hora: d.toTimeString().slice(0, 5), antes, depois }); }); setPasso('fim'); };
  return (
    <>
      <Voltar para="apoio" />
      <h1>Vontade de comer</h1>
      {passo === 'antes' && <>
        <section class="cartao"><p>{horas >= 4 ? `Sua última refeição anotada foi às ${ultima}. Pode ser fome de verdade: se for, coma a próxima refeição do cardápio.` : 'Se for fome de verdade, daquela que aceita qualquer comida, coma a próxima refeição do cardápio. Se for vontade de algo específico, jogue.'}</p><a class="link botao-link" href="#nutricao">É fome, abrir nutrição</a></section>
        <section class="cartao"><Nota rotulo="Quanta vontade, de 0 a 10?" valor={antes} aoMudar={setAntes} /><button class="bt forte" onClick={() => { setFim(Date.now() + 180000); setPasso('jogo'); }}>Jogar 3 minutos</button></section>
        {s.planos.length > 0 && <section class="cartao"><h2>O que você combinou</h2><div class="linhas">{s.planos.map((p) => <p key={p.id}><strong>Se</strong> {p.se}, <strong>então</strong> {p.entao}.</p>)}</div></section>}
        {v.length > 0 && <section class="cartao"><h2>Funciona para você?</h2><p>Em {v.length} {v.length === 1 ? 'vez' : 'vezes'}, a vontade foi de <span class="n">{num(media('antes'), 1)}</span> para <span class="n">{num(media('depois'), 1)}</span>.</p>{v.length < 5 && <p class="apoio">Com 5 registros já dá para confiar um pouco mais.</p>}</section>}
        <p class="apoio">Jogos de encaixar blocos ocupam a parte da mente que imagina a comida. Num estudo pequeno, com 31 pessoas, 3 minutos baixaram a vontade de 70% para 56%.</p>
      </>}
      {passo === 'jogo' && <section class="cartao"><div class="entre base"><span>Encaixe os blocos</span><span class="n" style="font-size:24px">{relogio(falta)}</span></div><Blocos /><button class="link" style="text-align:center" onClick={() => { setFim(0); setDepois(antes); setPasso('depois'); }}>Terminar antes</button></section>}
      {passo === 'depois' && <section class="cartao"><Nota rotulo="E agora, quanta vontade?" valor={depois} aoMudar={setDepois} /><button class="bt forte" onClick={salvar}>Salvar</button></section>}
      {passo === 'fim' && <section class="cartao"><h2>{depois < antes ? `Caiu de ${antes} para ${depois}` : 'Anotado'}</h2><p>{depois < antes ? 'A vontade costuma vir em ondas. Se voltar, jogue de novo.' : 'Desta vez não baixou. Se a fome for real, coma uma refeição do cardápio e anote.'}</p><a class="bt botao" href="#nutricao">Abrir nutrição</a></section>}
    </>
  );
}
