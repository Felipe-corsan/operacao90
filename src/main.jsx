import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import './estilo.css';
import { carregar, salvar } from './dados.js';
import { hojeISO } from './logica.js';
import { Icone } from './ui.jsx';
import { Hoje, Comida } from './hoje.jsx';
import { Peso, Treino } from './corpo.jsx';
import { Revisao, Ajustes } from './revisao.jsx';

const TELAS = { hoje: Hoje, comida: Comida, peso: Peso, treino: Treino, revisao: Revisao, ajustes: Ajustes };
const ABAS = [['hoje', 'Hoje'], ['peso', 'Peso'], ['treino', 'Treino'], ['revisao', 'Revisão']];
const telaAtual = () => (TELAS[location.hash.slice(1)] ? location.hash.slice(1) : 'hoje');

function App() {
  const [s, setS] = useState(carregar);
  const [salvo, setSalvo] = useState(true);
  const [tela, setTela] = useState(telaAtual);
  const [hoje, setHoje] = useState(hojeISO);
  const [data, setData] = useState(hoje);

  // Grava antes da próxima pintura: fechar o app logo depois do toque não perde nada.
  useLayoutEffect(() => setSalvo(salvar(s)), [s]);
  useEffect(() => {
    const ir = () => { setTela(telaAtual()); scrollTo(0, 0); };
    // O app fica aberto de um dia para o outro: ao voltar, confere a data.
    const acordar = () => {
      const h = hojeISO();
      if (document.visibilityState === 'visible' && h !== hoje) { setHoje(h); setData(h); }
    };
    addEventListener('hashchange', ir);
    document.addEventListener('visibilitychange', acordar);
    return () => { removeEventListener('hashchange', ir); document.removeEventListener('visibilitychange', acordar); };
  }, [hoje]);

  const mudar = (f) => setS((a) => { const b = structuredClone(a); f(b); return b; });
  const Tela = TELAS[tela];
  return (
    <>
      <main>
        {!salvo && <p class="erro" role="alert">Não consegui salvar neste aparelho. Baixe um backup em Ajustes.</p>}
        <Tela s={s} mudar={mudar} trocar={setS} hoje={hoje} data={data} setData={setData} />
      </main>
      <nav aria-label="Principal"><div>
        {ABAS.map(([id, nome]) => (
          <a key={id} href={`#${id}`} aria-current={tela === id || (id === 'hoje' && tela === 'comida') ? 'page' : undefined}><Icone n={id} />{nome}</a>
        ))}
      </div></nav>
    </>
  );
}

render(<App />, document.getElementById('app'));
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
// Pede ao navegador para não apagar os dados quando faltar espaço.
navigator.storage?.persist?.().catch(() => {});
