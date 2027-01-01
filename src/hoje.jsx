import { useState } from 'preact/hooks';
import { MEDICAO, CORTE, PENDENCIAS } from './plano.js';
import { num, somaDias, difDias, dataDia, dataLonga, media7, pesoInicial, refeicoesDe, totalDia, faseTreino, segundaDe } from './logica.js';
import { Icone, Numero, Barra, Regua, Completo } from './ui.jsx';
import { Sono } from './apoio.jsx';

function fase(data) {
  if (data < MEDICAO) return `A medição começa em ${dataLonga(MEDICAO)}.`;
  if (data < CORTE) return `Medição, dia ${difDias(MEDICAO, data) + 1} de 14. Coma como sempre.`;
  return `Corte, semana ${Math.floor(difDias(CORTE, data) / 7) + 1}`;
}

export function Hoje({ s, mudar, hoje, data, setData }) {
  // Sugere o peso mais recente, desde que seja do último mês.
  const ontem = Object.keys(s.pesos).filter((d) => d < data && d >= somaDias(data, -30)).sort().at(-1);
  const salvoHoje = s.pesos[data];
  const [rascunho, setRascunho] = useState(null); // { data, kg }
  const kg = rascunho?.data === data ? rascunho.kg : salvoHoje ?? s.pesos[ontem] ?? 113;
  const setKg = (v) => setRascunho({ data, kg: v });
  const media = media7(s.pesos, data);
  const t = totalDia(s, data);
  const lista = refeicoesDe(s, data);
  const corte = data >= CORTE;
  const f = faseTreino(data);
  const seg = segundaDe(data);
  const feitos = s.treinos.filter((x) => x.data >= seg && x.data <= somaDias(seg, 6)).length;
  const pendentes = PENDENCIAS.filter((p) => !s.feitos[p.id]);
  const mudou = salvoHoje == null || kg !== salvoHoje;

  return (
    <>
      <header class="entre" style="gap:0">
        <button class="seta" aria-label="Dia anterior" onClick={() => setData(somaDias(data, -1))}><Icone n="volta" /></button>
        <div style="flex:1;text-align:center"><h1 style="font-size:22px">{dataDia(data)}</h1><p class="apoio">{fase(data)}</p></div>
        <button class="seta" aria-label="Dia seguinte" disabled={data >= hoje} onClick={() => setData(somaDias(data, 1))}><Icone n="vai" /></button>
      </header>
      {Object.keys(s.pesos).length >= 5 && (!s.backupEm || difDias(s.backupEm, hoje) >= 14) && (
        <section class="cartao"><div class="entre"><div><h2>Hora do backup</h2><span class="apoio">Seus dados só existem neste celular.</span></div><a class="bt" style="display:grid;place-items:center;color:inherit;text-decoration:none" href="#ajustes">Abrir</a></div></section>
      )}
      <Regua kg={media ?? salvoHoje ?? null} inicial={pesoInicial(s.pesos)} />

      {s.importado && !s.importado.visto && (s.importado.pesos > 0 || s.importado.refeicoes > 0) && (
        <section class="cartao">
          <h2>Seu histórico de 2026 veio junto</h2>
          <p>Trouxe {s.importado.pesos} pesagens e {s.importado.refeicoes} refeições do app antigo. Os dados antigos continuam guardados neste aparelho.</p>
          <div class="grade2"><a class="bt" style="display:grid;place-items:center;color:inherit;text-decoration:none" href="#ajustes">Baixar cópia</a><button class="bt" onClick={() => mudar((n) => { n.importado.visto = true; })}>Entendi</button></div>
        </section>
      )}

      <section class="cartao">
        <div class="entre base"><h2>Peso ao acordar</h2>{media != null && <span class="apoio pequeno">média de 7 dias: {num(media, 1)}</span>}</div>
        <div class="entre">
          <button class="passo" aria-label="Menos 0,1 kg" onClick={() => setKg(Math.round(((kg ?? 113) - 0.1) * 10) / 10)}>−</button>
          <div style="display:flex;align-items:baseline;gap:6px"><Numero key={data} classe="peso n" aria-label="Peso em kg" valor={kg} casas={1} min={40} max={250} aoMudar={setKg} /><span class="apoio">kg</span></div>
          <button class="passo" aria-label="Mais 0,1 kg" onClick={() => setKg(Math.round(((kg ?? 113) + 0.1) * 10) / 10)}>+</button>
        </div>
        <button class={`bt ${mudou ? 'forte' : 'feito'}`} disabled={kg == null} onClick={() => mudar((n) => { n.pesos[data] = Math.round(kg * 10) / 10; })}>{mudou ? 'Salvar peso' : 'Peso salvo'}</button>
      </section>

      <Sono s={s} mudar={mudar} data={data} />

      <section class="cartao">
        <div class="entre base"><h2>Comida</h2><span class="apoio pequeno">{!corte ? 'sem meta até 18 de janeiro' : t.kcal <= s.config.kcal ? `faltam ${num(s.config.kcal - t.kcal)} kcal` : `${num(t.kcal - s.config.kcal)} kcal acima`}</span></div>
        <Barra nome="Calorias" valor={t.kcal} meta={corte ? s.config.kcal : 0} un="kcal" cor="var(--tinta)" />
        <Barra nome="Proteína" valor={t.prot} meta={corte ? s.config.prot : 0} un="g" cor="var(--meta)" />
        <a class="bt forte" style="display:grid;place-items:center;text-decoration:none" href="#comida">Anotar refeição</a>
        {lista.length > 0 && <Completo s={s} mudar={mudar} data={data} />}
        <a class="link botao-link" href="#nutricao">{lista.length ? `Ver ${lista.length === 1 ? 'a refeição' : `as ${lista.length} refeições`} e o cardápio` : 'Abrir nutrição'}</a>
      </section>

      {f && (
        <section class="cartao"><div class="entre"><div><h2>Musculação</h2><span class="apoio">{feitos} de {f.vezes} treinos na semana</span></div><a class="bt" style="display:grid;place-items:center;color:inherit;text-decoration:none" href="#exercicio">Abrir treino</a></div></section>
      )}

      <section class="cartao">
        <h2>Calcanhar</h2>
        <div class="grade3">{['Não doeu', 'Ao forçar', 'Doeu muito'].map((nome, i) => <button key={nome} class={`bt baixo ${s.calcanhar[data] === i ? 'marcado' : ''}`} aria-pressed={s.calcanhar[data] === i} onClick={() => mudar((n) => { if (n.calcanhar[data] === i) delete n.calcanhar[data]; else n.calcanhar[data] = i; })}>{nome}</button>)}</div>
      </section>

      {pendentes.length > 0 && (
        <section class="cartao">
          <h2>{data < CORTE ? 'Antes de 18 de janeiro' : 'Ainda falta'}</h2>
          <div>{PENDENCIAS.map((p) => <label class="caixa" key={p.id}><input type="checkbox" checked={!!s.feitos[p.id]} onChange={(e) => { const v = e.currentTarget.checked; mudar((n) => { n.feitos[p.id] = v; }); }} />{p.nome}</label>)}</div>
        </section>
      )}
      <a class="link" style="display:flex;align-items:center;gap:8px;text-decoration:none" href="#ajustes"><Icone n="ajustes" t={20} />Ajustes e backup</a>
    </>
  );
}
