import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import './estilo.css';
import { carregar, salvar } from './dados.js';
import { hojeISO } from './logica.js';
import { Icone, relogio, useContagem, useTelaAcesa } from './ui.jsx';
import { Hoje } from './hoje.jsx';
import { Nutricao, Comida, Compras } from './nutricao.jsx';
import { Peso, Exercicios } from './corpo.jsx';
import { Apoio, Respirar, Soltar, Vontade } from './apoio.jsx';
import { Revisao, Ajustes } from './revisao.jsx';

// Cada tela e a aba que fica acesa. `treino` é o endereço antigo de `exercicio`.
const TELAS = {
  hoje: [Hoje, 'hoje'], ajustes: [Ajustes, 'hoje'], nutricao: [Nutricao, 'nutricao'], comida: [Comida, 'nutricao'], compras: [Compras, 'nutricao'],
  exercicio: [Exercicios, 'exercicio'], treino: [Exercicios, 'exercicio'], apoio: [Apoio, 'apoio'], respirar: [Respirar, 'apoio'], soltar: [Soltar, 'apoio'], vontade: [Vontade, 'apoio'],
  peso: [Peso, 'peso'], revisao: [Revisao, 'peso'],
};
const ABAS = [['hoje', 'Hoje'], ['nutricao', 'Nutrição'], ['exercicio', 'Exercício'], ['apoio', 'Apoio'], ['peso', 'Peso']];
const telaAtual = () => (Object.hasOwn(TELAS, location.hash.slice(1)) ? location.hash.slice(1) : 'hoje');

/** Descanso entre séries. Continua contando ao trocar de tela. */
function Descanso({ fim, mudar }) {
  const falta = useContagem(fim, () => navigator.vibrate?.([300, 150, 300]));
  useTelaAcesa(fim > 0 && falta > 0);
  return (
    <div class="descanso" role="timer"><div>
      <span>{falta ? 'Descanso' : 'Pode começar'}</span><span class="n" style="font-size:30px;line-height:1">{relogio(falta)}</span>
      <button class="bt baixo" onClick={() => mudar(Math.max(fim, Date.now()) + 30000)}>+30 s</button>
      <button class="bt baixo" onClick={() => mudar(0)}>{falta ? 'Pular' : 'Fechar'}</button>
    </div></div>
  );
}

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
  const [descanso, setDescanso] = useState(0);
  const [Tela, aba] = TELAS[tela];
  return (
    <>
      <main>
        {!salvo && <p class="erro" role="alert">Não consegui salvar neste aparelho. Baixe um backup em Ajustes.</p>}
        <Tela s={s} mudar={mudar} trocar={setS} hoje={hoje} data={data} setData={setData} descansar={(seg) => setDescanso(seg && Date.now() + seg * 1000)} />
      </main>
      {descanso > 0 && <Descanso fim={descanso} mudar={setDescanso} />}
      <nav aria-label="Principal"><div>
        {ABAS.map(([id, nome]) => (
          <a key={id} href={`#${id}`} aria-current={aba === id ? 'page' : undefined}><Icone n={id} />{nome}</a>
        ))}
      </div></nav>
    </>
  );
}

render(<App />, document.getElementById('app'));
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
// Pede ao navegador para não apagar os dados quando faltar espaço.
navigator.storage?.persist?.().catch(() => {});
