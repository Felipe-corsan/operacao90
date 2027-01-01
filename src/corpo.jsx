import { useState } from 'preact/hooks';
import { CORTE, EXERCICIOS, EXTENSORA, METAS, FASES_TREINO, DESCANSO } from './plano.js';
import { num, somaDias, dataLonga, dataCurta, dataDia, media7, metaEm, pesoInicial, faseTreino, segundaDe, minutos, cargas } from './logica.js';
import { Icone, Numero, Barra, Grafico } from './ui.jsx';

export function Peso({ s, mudar, hoje }) {
  const media = media7(s.pesos, hoje);
  const meta = metaEm(hoje, pesoInicial(s.pesos));
  const dif = media != null && meta != null ? media - meta : null;
  const dias = Object.keys(s.pesos).sort().reverse();
  const [quantos, setQuantos] = useState(7);
  const [apagar, setApagar] = useState(null);
  const [cm, setCm] = useState(null);
  const cinturas = Object.keys(s.cinturas).sort().reverse();
  const medir = !cinturas.length || somaDias(cinturas[0], 14) <= hoje;
  return (
    <>
      <header><h1>Peso</h1><p class="apoio">O que vale é a média de 7 dias.</p></header>
      <div class="entre" style="align-items:flex-end">
        <div class="n" style="font-size:68px;line-height:.95">{num(media, 1)} <span class="apoio" style="font-size:22px">kg</span></div>
        <div class="apoio" style="text-align:right">{media == null ? 'precisa de 3 pesagens nos últimos 7 dias' : meta == null ? 'a linha da meta começa em 18 de janeiro' : <>meta de hoje: {num(meta, 1)}<br /><strong style={`color:${dif <= 0.3 ? 'var(--bom)' : 'var(--tinta)'}`}>{Math.abs(dif) < 0.05 ? 'na meta' : `${num(Math.abs(dif), 1)} kg ${dif < 0 ? 'à frente' : 'acima'}`}</strong></>}</div>
      </div>
      <Grafico pesos={s.pesos} hoje={hoje} />
      <section class="cartao"><div class="entre"><div><h2>Revisão de 2 semanas</h2><span class="apoio">Seu gasto real e o que mudar</span></div><a class="bt botao" href="#revisao">Abrir</a></div></section>
      <section class="cartao"><h2>Metas</h2><div class="linhas">{METAS.map((m) => {
        const r = m.data <= hoje ? media7(s.pesos, m.data) : null;
        return <div class="entre" key={m.data}><span>{dataLonga(m.data)}</span><span><span class="n">{m.kg} kg</span>{r != null && <span class="apoio"> (foi {num(r, 1)})</span>}</span></div>;
      })}</div></section>
      <section class="cartao">
        <div class="entre base"><h2>Cintura</h2><span class="apoio pequeno">{medir ? 'medir hoje, na altura do umbigo' : `próxima em ${dataLonga(somaDias(cinturas[0], 14))}`}</span></div>
        <div class="entre"><Numero aria-label="Cintura em cm" placeholder="cm" valor={cm} casas={1} min={50} max={200} aoMudar={setCm} /><button class="bt" disabled={cm == null} onClick={() => { mudar((n) => { n.cinturas[hoje] = cm; }); setCm(null); }}>Salvar</button></div>
        {cinturas.length > 0 && <div class="linhas">{cinturas.slice(0, 6).map((d) => <div class="entre" key={d}><span>{dataCurta(d)} {d.slice(0, 4)}</span><span class="n">{num(s.cinturas[d], 1)} cm</span></div>)}</div>}
      </section>
      <section class="cartao">
        <h2>Pesagens</h2>
        {!dias.length && <p class="apoio">Nenhuma ainda. Registre a primeira na tela Hoje.</p>}
        <div class="linhas">{dias.slice(0, quantos).map((d) => <div class="entre" key={d}><span>{dataCurta(d)} {d.slice(0, 4)}</span><div style="display:flex;align-items:center;gap:8px"><span class="n">{num(s.pesos[d], 1)} kg</span>{apagar === d ? <><button class="bt baixo" onClick={() => setApagar(null)}>Manter</button><button class="bt baixo" onClick={() => mudar((n) => { delete n.pesos[d]; })}>Apagar</button></> : <button class="redondo apoio" aria-label={`Apagar peso de ${dataLonga(d)}`} onClick={() => setApagar(d)}><Icone n="x" t={18} /></button>}</div></div>)}</div>
        {dias.length > quantos && <button class="link" onClick={() => setQuantos(quantos + 30)}>Ver mais</button>}
      </section>
    </>
  );
}

const TROCA = { legpress: EXTENSORA };

function Tecnica({ e }) {
  return (
    <details><summary>Como fazer</summary><ol>{e.como.map((x) => <li key={x}>{x}</li>)}</ol>
      <a class="link botao-link" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.nome} execução correta`)}`}>Procurar vídeo no YouTube</a></details>
  );
}

function Exercicio({ e, s, mudar, data, series, descansar }) {
  const treino = s.treinos.find((t) => t.data === data);
  const feito = treino?.exercicios[e.id];
  const troca = s.trocas[e.id] ? TROCA[e.id] : null;
  const ultima = s.treinos.filter((t) => t.data < data && t.exercicios[e.id]?.series.length).sort((a, b) => (a.data < b.data ? 1 : -1))[0]?.exercicios[e.id];
  const completou = ultima && !e.tempo && ultima.series.length >= series && ultima.series.every((x) => x.reps >= 12);
  const [rasc, setRasc] = useState({});
  const valor = (i) => feito?.series[i] ?? { kg: ultima?.series[i]?.kg ?? ultima?.series[0]?.kg ?? null, reps: ultima?.series[i]?.reps ?? (e.tempo ? 30 : 10), ...rasc[i] };
  const gravar = (i, v) => mudar((n) => {
    let t = n.treinos.find((x) => x.data === data);
    if (!t) n.treinos.push(t = { id: data, data, exercicios: {} });
    const x = (t.exercicios[e.id] ||= { series: [], dor: false });
    if (v) x.series[i] = v; else x.series.splice(i, 1);
    if (!x.series.length && !x.dor) delete t.exercicios[e.id];
    if (!Object.keys(t.exercicios).length) n.treinos = n.treinos.filter((y) => y !== t);
  });
  const qtd = feito?.series.length || 0;
  const doeu = () => mudar((n) => {
    if (TROCA[e.id] && !troca) { n.trocas[e.id] = true; return; }
    let t = n.treinos.find((x) => x.data === data);
    if (!t) n.treinos.push(t = { id: data, data, exercicios: {} });
    (t.exercicios[e.id] ||= { series: [], dor: false }).dor = true;
  });
  return (
    <section class="cartao">
      <div class="entre base"><h2>{troca?.nome || e.nome}</h2><span class="apoio pequeno">{ultima ? `última: ${ultima.series.map((x) => (e.tempo ? `${x.reps} s` : `${num(x.kg, x.kg % 1 ? 1 : 0)}×${x.reps}`)).join(', ')}` : e.tempo ? `${series} séries` : `${series} séries de 8 a 12`}</span></div>
      {(completou || troca || e.dica) && <p class="apoio">{troca?.dica || e.dica} {completou && 'Você completou tudo, então suba a carga.'}</p>}
      <Tecnica e={troca || e} />
      {ultima?.dor && !feito && <p>Da última vez deu fisgada. Troque por outro exercício.</p>}
      <div class="serie pequeno apoio" style="text-align:center"><span /><span>{e.tempo ? '' : 'kg'}</span><span>{e.tempo ? 'segundos' : 'repetições'}</span><span /></div>
      {Array.from({ length: Math.max(series, qtd) }, (_, i) => {
        const v = valor(i);
        const ok = i < qtd;
        const editar = (campo, x) => (ok ? x != null && gravar(i, { ...v, [campo]: x }) : setRasc({ ...rasc, [i]: { ...rasc[i], [campo]: x } }));
        return (
          <div class="serie" key={i}>
            <span>Série {i + 1}</span>
            {e.tempo ? <span /> : <Numero aria-label={`Carga em kg, série ${i + 1}, ${e.nome}`} valor={v.kg} casas={v.kg % 1 ? 1 : 0} max={500} aoMudar={(x) => editar('kg', x)} />}
            <Numero aria-label={`${e.tempo ? 'Segundos' : 'Repetições'}, série ${i + 1}, ${e.nome}`} valor={v.reps} min={1} max={600} aoMudar={(x) => editar('reps', x)} />
            <button class={`bt ${ok ? 'feito' : ''}`} style="padding:0;display:grid;place-items:center" aria-pressed={ok} aria-label={`Concluir série ${i + 1}, ${e.nome}`} disabled={ok ? i !== qtd - 1 : i !== qtd || !v.reps || (!e.tempo && v.kg == null)} onClick={() => { gravar(i, ok ? null : { kg: v.kg ?? 0, reps: v.reps }); descansar(ok ? 0 : DESCANSO); }}><Icone n="ok" t={22} /></button>
          </div>
        );
      })}
      {feito?.dor ? <p class="apoio">Fisgada anotada. Pare este exercício por hoje.</p>
        : troca ? <div class="grade2"><button class="bt baixo" onClick={doeu}>Deu fisgada</button><button class="bt baixo" onClick={() => mudar((n) => { delete n.trocas[e.id]; })}>Voltar ao leg press</button></div>
          : <button class="link" onClick={doeu}>Deu fisgada no calcanhar</button>}
    </section>
  );
}

export function Exercicios({ s, mudar, data, descansar }) {
  const f = faseTreino(data);
  const seg = segundaDe(data);
  const semana = s.treinos.filter((t) => t.data >= seg && t.data <= somaDias(seg, 6));
  const evolucao = EXERCICIOS.filter((e) => !e.tempo).map((e) => [e, cargas(s, e.id)]).filter((x) => x[1]);
  const [tipo, setTipo] = useState('Bicicleta');
  const [min, setMin] = useState(null);
  const cardio = s.aerobico.filter((a) => a.data >= seg && a.data <= somaDias(seg, 6));
  return (
    <>
      <header><h1>Exercício</h1><p class="apoio">{f ? `${dataDia(data)}. ${semana.length} de ${f.vezes} na semana.` : `Começa em ${dataLonga(CORTE)}.`}</p></header>
      {!f && (
        <section class="cartao"><h2>O que vem pela frente</h2><div class="linhas">{FASES_TREINO.map((x) => <div key={x.desde}><strong>A partir de {dataLonga(x.desde)}</strong><p class="apoio">Musculação {x.vezes} vezes por semana, {x.series} séries. Bicicleta ou natação: {x.texto} por semana.</p></div>)}</div></section>
      )}
      {!f && <section class="cartao"><h2>Conheça os exercícios</h2><div class="linhas">{EXERCICIOS.map((e) => <div key={e.id}><strong>{e.nome}</strong><Tecnica e={e} /></div>)}</div></section>}
      {f && <p>Sem corrida, saltos ou ponta do pé até a avaliação do calcanhar. Pare 2 ou 3 repetições antes da falha.</p>}
      {f && EXERCICIOS.map((e) => <Exercicio key={`${e.id}${data}`} e={e} s={s} mudar={mudar} data={data} series={f.series} descansar={descansar} />)}
      <section class="cartao">
        <h2>Aeróbico sem impacto</h2>
        <Barra nome="Nesta semana" valor={minutos(s, seg, somaDias(seg, 6))} meta={f?.aerobico} un="min" cor="var(--meta)" />
        <div class="grade2"><select class="campo" aria-label="Atividade" value={tipo} onChange={(e) => setTipo(e.currentTarget.value)}><option>Bicicleta</option><option>Natação</option><option>Caminhada sem dor</option></select><Numero aria-label="Minutos" placeholder="min" valor={min} min={1} max={600} aoMudar={setMin} /></div>
        <button class="bt" disabled={min == null} onClick={() => { mudar((n) => { n.aerobico.push({ id: `${Date.now()}`, data, tipo, min }); }); setMin(null); }}>Salvar minutos</button>
        {cardio.length > 0 && <div class="linhas">{cardio.map((a) => <div class="entre" key={a.id}><span>{dataCurta(a.data)}, {a.tipo.toLowerCase()}</span><div style="display:flex;align-items:center"><span class="n">{a.min} min</span><button class="redondo apoio" aria-label={`Apagar ${a.tipo} de ${dataLonga(a.data)}`} onClick={() => mudar((n) => { n.aerobico = n.aerobico.filter((x) => x.id !== a.id); })}><Icone n="x" t={18} /></button></div></div>)}</div>}
      </section>
      {evolucao.length > 0 && <section class="cartao"><h2>Suas cargas</h2><div class="linhas">{evolucao.map(([e, c]) => <div class="entre" key={e.id}><span>{e.nome}<br /><span class="apoio pequeno">{c.vezes} {c.vezes === 1 ? 'treino' : 'treinos'}</span></span><span class="n">{num(c.primeira)} kg{c.melhor > c.primeira && ` → ${num(c.melhor)} kg`}</span></div>)}</div></section>}
      <section class="cartao"><div class="entre"><div><h2>Soltar o corpo</h2><span class="apoio">5 min de mobilidade, sem forçar o calcanhar</span></div><a class="bt botao" href="#soltar">Abrir</a></div></section>
    </>
  );
}
