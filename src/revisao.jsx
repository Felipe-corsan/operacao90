import { useRef, useState } from 'preact/hooks';
import { KCAL_MINIMO, MEDICAO } from './plano.js';
import { num, blocoDe, revisar, resumo, dataLonga, difDias, minutos, mediaSono, horaTexto } from './logica.js';
import { gerarBackup, lerBackup, CHAVE_ANTIGA } from './dados.js';
import { Icone, Numero, Voltar, compartilhar } from './ui.jsx';

const Linha = ({ nome, children }) => <div class="entre base"><span>{nome}</span><span class="n" style="text-align:right">{children}</span></div>;

export function Revisao({ s, mudar, hoje }) {
  const atual = blocoDe(hoje);
  // Nos 3 primeiros dias de um bloco, o que interessa é a decisão do anterior.
  const [b, setB] = useState(atual > 0 && revisar(s, atual, hoje).pesagens < 4 ? atual - 1 : atual);
  const [aviso, setAviso] = useState('');
  if (hoje < MEDICAO) return <><Voltar para="peso" /><header><h1>Revisão</h1></header><p>A cada 2 semanas, esta tela compara seu peso com a meta e diz o que mudar. A primeira fecha em 17 de janeiro e mede quanto você gasta por dia.</p></>;
  const r = revisar(s, b, hoje);
  const enviar = async () => setAviso(await compartilhar(resumo(s, b, hoje), 'Resumo copiado. Cole na conversa com o Claude.'));
  const sono = mediaSono(s, r.ini, r.fim);
  return (
    <>
      <Voltar para="peso" />
      <header class="entre" style="gap:0">
        <button class="seta" aria-label="Revisão anterior" disabled={b === 0} onClick={() => setB(b - 1)}><Icone n="volta" /></button>
        <div style="flex:1;text-align:center"><h1 style="font-size:22px">{b === 0 ? 'Medição' : 'Revisão de 2 semanas'}</h1><p class="apoio">{dataLonga(r.ini)} a {dataLonga(r.fim)}</p></div>
        <button class="seta" aria-label="Revisão seguinte" disabled={b >= atual} onClick={() => setB(b + 1)}><Icone n="vai" /></button>
      </header>
      <section class="aviso">
        <h2>{r.titulo}</h2><p>{r.texto}</p>
        {r.kcal && r.kcal !== s.config.kcal && b >= atual - 1 && <button class="bt" style="color:var(--tinta)" onClick={() => mudar((n) => { n.config.kcal = r.kcal; })}>Usar {num(r.kcal)} kcal como meta</button>}
        {r.kcal && r.kcal === s.config.kcal && <p>Esta já é a sua meta no app.</p>}
      </section>
      <section class="cartao"><h2>O que entrou na conta</h2><div class="linhas">
        <Linha nome="Pesagens">{r.pesagens} de 14</Linha>
        <Linha nome="Média de 7 dias">{num(r.media, 1)} kg</Linha>
        {r.meta != null && <Linha nome="Meta no fim">{num(r.meta, 1)} kg</Linha>}
        <Linha nome="Ritmo">{r.ritmo == null ? 'faltam pesos' : `${r.ritmo >= 0 ? '−' : '+'}${num(Math.abs(r.ritmo), 1)} kg por semana`}</Linha>
        <Linha nome="Dias de comida completos">{r.comida.dias} de 14</Linha>
        <Linha nome="Comida por dia">{r.comida.dias ? `${num(r.comida.kcal)} kcal, ${num(r.comida.prot)} g` : '–'}</Linha>
        <Linha nome="Sono por noite">{sono.dias ? `${horaTexto(sono.horas)} (${sono.dias} de 14)` : 'sem registro'}</Linha>
        {b > 0 && <Linha nome="Cargas">{r.cargas || 'sem comparação ainda'}</Linha>}
        {b > 0 && <Linha nome="Aeróbico">{minutos(s, r.ini, r.fim)} min</Linha>}
      </div></section>
      <section class="cartao">
        <h2>Seu gasto real</h2>
        {r.gasto ? <><div class="n" style="font-size:36px;line-height:1">{num(r.gasto.gasto)} <span class="apoio" style="font-size:18px">kcal por dia</span></div>
          <p class="apoio">{num(r.gasto.comidas)} comidas {r.gasto.perda >= 0 ? '+' : '−'} {num(Math.abs(r.gasto.perda), 1)} kg {r.gasto.perda >= 0 ? 'perdidos' : 'ganhos'} × 7.700 ÷ {r.gasto.dias} dias{r.gasto.dias === 14 && '. Com 2 semanas a água ainda pesa na conta'}</p></>
          : <p class="apoio">Precisa de pelo menos 9 pesagens e 10 dias de comida completos no bloco.</p>}
      </section>
      <section class="cartao">
        <div class="entre base"><h2>Como foram as semanas?</h2><span class="apoio pequeno">de 0 a 10</span></div>
        <div class="grade3">{[['fome', 'Fome'], ['energia', 'Energia'], ['sono', 'Sono']].map(([id, nome]) => <label class="rotulo pequeno" key={id + b}>{nome}<Numero valor={r.notas[id]} max={10} aoMudar={(v) => mudar((n) => { const x = (n.notas[r.ini] ||= {}); if (v == null) delete x[id]; else x[id] = v; })} /></label>)}</div>
      </section>
      <button class="bt forte" onClick={enviar}>Enviar resumo para o Claude</button>
      {aviso && <p role="status">{aviso}</p>}
      <section class="cartao"><h2>Pare e procure atendimento</h2><p>Dor no peito, desmaio, falta de ar fora do normal ou dor forte do lado direito da barriga. Procure ajuda também se surgirem compulsão, vômito provocado ou medo de comer.</p></section>
    </>
  );
}

export function Ajustes({ s, mudar, trocar, hoje }) {
  const arquivo = useRef();
  const [msg, setMsg] = useState('');
  const [novo, setNovo] = useState(null);
  const baixar = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([gerarBackup(s)], { type: 'application/json' }));
    a.download = `operacao90-${hoje}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    mudar((n) => { n.backupEm = hoje; });
  };
  const abrir = async (f) => {
    try { setNovo(lerBackup(await f.text())); setMsg(''); } catch { setMsg('Este arquivo não é um backup do Operação 90.'); }
  };
  const restaurar = () => {
    if (novo.antigo && !localStorage.getItem(CHAVE_ANTIGA)) localStorage.setItem(CHAVE_ANTIGA, novo.antigo);
    trocar(novo.dados);
    setNovo(null);
    setMsg('Backup restaurado.');
  };
  const idade = s.backupEm ? difDias(s.backupEm, hoje) : null;
  return (
    <>
      <Voltar para="hoje" />
      <h1>Ajustes</h1>
      <section class="cartao">
        <h2>Backup</h2>
        <p>Seus dados ficam só neste celular. Se você limpar o navegador ou trocar de aparelho, só o backup traz tudo de volta.</p>
        <p class="apoio">{idade == null ? 'Nenhum backup ainda.' : idade === 0 ? 'Último backup: hoje.' : `Último backup há ${idade} ${idade === 1 ? 'dia' : 'dias'}.`}</p>
        <button class="bt forte" onClick={baixar}>Baixar backup</button>
        <button class="bt" onClick={() => arquivo.current.click()}>Restaurar de um arquivo</button>
        <input ref={arquivo} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (f) abrir(f); }} />
        {novo && <div style="display:grid;gap:8px"><p>O backup tem {Object.keys(novo.dados.pesos).length} pesagens e {novo.dados.refeicoes.length} refeições. Ele substitui os {Object.keys(s.pesos).length} pesos e {s.refeicoes.length} refeições que estão aqui.</p><div class="grade2"><button class="bt" onClick={() => setNovo(null)}>Cancelar</button><button class="bt marcado" onClick={restaurar}>Substituir</button></div></div>}
        {msg && <p role="status">{msg}</p>}
      </section>
      <section class="cartao">
        <h2>Metas por dia</h2>
        <div class="grade2"><label class="rotulo pequeno">Calorias (kcal)<Numero valor={s.config.kcal} min={KCAL_MINIMO} max={5000} aoMudar={(v) => v && mudar((n) => { n.config.kcal = v; })} /></label><label class="rotulo pequeno">Proteína (g)<Numero valor={s.config.prot} min={50} max={300} aoMudar={(v) => v && mudar((n) => { n.config.prot = v; })} /></label></div>
        <p class="apoio pequeno">Valem a partir de 18 de janeiro. O mínimo é {num(KCAL_MINIMO)} kcal.</p>
      </section>
      <section class="cartao"><h2>O que sai do celular</h2><p>O texto ou a foto da refeição vai para a IA do Claude, e o número do código de barras vai para a Open Food Facts. Peso, treinos, sono e o resto ficam aqui.</p></section>
      <section class="cartao fontes"><h2>De onde vieram as ferramentas</h2><div class="linhas">
        <p>Produtos por código de barras: <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>, base aberta feita por voluntários (licença ODbL). Confira com o rótulo.</p>
        <p>Alimentos: tabela TACO, 4ª edição, NEPA/Unicamp, na versão aberta de <a href="https://github.com/raulfdm/taco-api" target="_blank" rel="noreferrer">raulfdm/taco-api</a>.</p>
        <p>Técnica dos exercícios: adaptada do <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">free-exercise-db</a>, domínio público.</p>
        <p>Respiração: <a href="https://pubmed.ncbi.nlm.nih.gov/36630953/" target="_blank" rel="noreferrer">estudo com 108 pessoas, 2023</a>. Sono: <a href="https://pubmed.ncbi.nlm.nih.gov/35129580/" target="_blank" rel="noreferrer">estudo com 80 pessoas, 2022</a>.</p>
        <p>Jogo contra vontade: <a href="https://www.sciencedaily.com/releases/2015/08/150813101535.htm" target="_blank" rel="noreferrer">estudo com 31 pessoas, 2015</a>. Planos se/então: <a href="https://www.crd.york.ac.uk/CRDWeb/ShowRecord.asp?ID=12011000294" target="_blank" rel="noreferrer">revisão de 23 estudos</a>.</p>
      </div></section>
    </>
  );
}
