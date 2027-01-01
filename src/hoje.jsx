import { useRef, useState } from 'preact/hooks';
import { MEDICAO, CORTE, PENDENCIAS } from './plano.js';
import { num, somaDias, difDias, dataDia, dataLonga, media7, pesoInicial, refeicoesDe, totalDia, totalItens, faseTreino, segundaDe } from './logica.js';
import { Icone, Numero, Barra, Regua } from './ui.jsx';

const TIPOS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Outro'];
const tipoDaHora = (h = new Date().getHours()) => (h < 11 ? TIPOS[0] : h < 15 ? TIPOS[1] : h < 18 ? TIPOS[2] : TIPOS[3]);
const novoId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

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

      <section class="cartao">
        <div class="entre base"><h2>Comida</h2><span class="apoio pequeno">{!corte ? 'sem meta até 18 de janeiro' : t.kcal <= s.config.kcal ? `faltam ${num(s.config.kcal - t.kcal)} kcal` : `${num(t.kcal - s.config.kcal)} kcal acima`}</span></div>
        <Barra nome="Calorias" valor={t.kcal} meta={corte ? s.config.kcal : 0} un="kcal" cor="var(--tinta)" />
        <Barra nome="Proteína" valor={t.prot} meta={corte ? s.config.prot : 0} un="g" cor="var(--meta)" />
        {lista.length > 0 && <div class="linhas">{lista.map((r) => <Refeicao key={r.id} r={r} apagar={() => mudar((n) => { n.refeicoes = n.refeicoes.filter((x) => x.id !== r.id); })} />)}</div>}
        <a class="bt forte" style="display:grid;place-items:center;text-decoration:none" href="#comida">Anotar refeição</a>
        {lista.length > 0 && <label class="caixa"><input type="checkbox" checked={!!s.completos[data]} onChange={(e) => { const v = e.currentTarget.checked; mudar((n) => { if (v) n.completos[data] = true; else delete n.completos[data]; }); }} />Anotei tudo que comi neste dia</label>}
      </section>

      {f && (
        <section class="cartao"><div class="entre"><div><h2>Musculação</h2><span class="apoio">{feitos} de {f.vezes} treinos na semana</span></div><a class="bt" style="display:grid;place-items:center;color:inherit;text-decoration:none" href="#treino">Abrir treino</a></div></section>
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

function Refeicao({ r, apagar }) {
  const [certeza, setCerteza] = useState(false);
  const t = totalItens(r.itens);
  return (
    <div class="entre">
      <div><div>{r.tipo}</div><div class="apoio pequeno">{r.itens.map((i) => i.nome).join(', ')}</div></div>
      {certeza
        ? <div style="display:flex;gap:8px"><button class="bt baixo" onClick={() => setCerteza(false)}>Manter</button><button class="bt baixo" onClick={apagar}>Apagar</button></div>
        : <div style="display:flex;align-items:center;gap:4px;flex:none"><span class="n" style="text-align:right">{num(t.kcal)} kcal<br />{num(t.prot)} g</span><button class="redondo apoio" aria-label={`Apagar ${r.tipo}`} onClick={() => setCerteza(true)}><Icone n="x" t={18} /></button></div>}
    </div>
  );
}

/** Reduz a foto antes de enviar: menos dados e nenhuma localização embutida. */
async function reduzirFoto(arquivo) {
  const img = await createImageBitmap(arquivo);
  const k = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8).split(',')[1];
}

export function Comida({ s, mudar, data }) {
  const [tipo, setTipo] = useState(tipoDaHora);
  const [texto, setTexto] = useState('');
  const [itens, setItens] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const camera = useRef();

  async function estimar(arquivo) {
    setOcupado(true);
    setErro('');
    try {
      const foto = arquivo ? await reduzirFoto(arquivo) : null;
      const r = await fetch('/api/refeicao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto, foto }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.erro || 'Não consegui estimar agora.');
      if (!j.itens.length) throw new Error('Não reconheci comida aí. Descreva de outro jeito.');
      setItens((a) => [...a, ...j.itens]);
    } catch (e) {
      setErro(`${e instanceof TypeError ? 'Sem conexão para estimar.' : e.message} Você pode digitar os valores abaixo.`);
    } finally {
      setOcupado(false);
    }
  }
  const mexer = (i, campo, v) => setItens((a) => a.map((x, k) => {
    if (k !== i) return x;
    // Mudar os gramas recalcula o alimento na mesma proporção.
    if (campo === 'g' && v > 0 && x.g > 0) return { ...x, g: v, kcal: (x.kcal * v) / x.g, prot: (x.prot * v) / x.g };
    return { ...x, [campo]: v ?? (campo === 'nome' ? '' : 0) };
  }));
  const guardar = (lista, t, txt) => {
    mudar((n) => { n.refeicoes.push({ id: novoId(), data, tipo: t, texto: txt, itens: lista.map(({ manual, ...i }) => ({ ...i, nome: i.nome.trim() || 'Alimento', kcal: Math.round(i.kcal), prot: Math.round(i.prot) })) }); });
    location.hash = 'hoje';
  };
  const vistos = new Set();
  const repetir = s.refeicoes.filter((r) => totalItens(r.itens).kcal > 0).reverse().filter((r) => {
    const k = r.itens.map((i) => `${i.nome}${Math.round(i.kcal)}`).join('|').toLowerCase();
    return !vistos.has(k) && vistos.add(k);
  }).slice(0, 6);
  const t = totalItens(itens);

  return (
    <>
      <a class="link" style="display:flex;align-items:center;text-decoration:none" href="#hoje"><Icone n="volta" t={20} />Voltar</a>
      <header><h1>Anotar refeição</h1><p class="apoio">{dataDia(data)}</p></header>
      <select class="campo" aria-label="Refeição" value={tipo} onChange={(e) => setTipo(e.currentTarget.value)}>{TIPOS.map((x) => <option key={x}>{x}</option>)}</select>
      <label class="rotulo">O que você comeu?<textarea class="campo" rows="3" maxLength={600} placeholder="Ex.: 4 colheres de arroz, 1 concha de feijão, 1 filé de frango" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></label>
      <div class="grade2">
        <button class={`bt ${itens.length ? '' : 'forte'}`} disabled={ocupado || !texto.trim()} onClick={() => estimar()}>{ocupado ? 'Calculando…' : 'Calcular'}</button>
        <button class="bt" disabled={ocupado} onClick={() => camera.current.click()}>Foto do prato</button>
        <input ref={camera} type="file" accept="image/*" hidden onChange={(e) => { const a = e.currentTarget.files[0]; e.currentTarget.value = ''; if (a) estimar(a); }} />
      </div>
      {erro && <p class="erro" role="alert">{erro}</p>}
      {itens.length > 0 && (
        <section class="cartao">
          <div class="entre base"><h2>Confira as porções</h2><span class="apoio pequeno">valores estimados</span></div>
          <div class="linhas">{itens.map((i, k) => i.manual ? (
            <div key={k} style="display:grid;gap:8px">
              <div class="entre"><input class="campo" aria-label="Nome do alimento" placeholder="Alimento" value={i.nome} onInput={(e) => mexer(k, 'nome', e.currentTarget.value)} /><button class="redondo apoio" aria-label="Tirar alimento" onClick={() => setItens(itens.filter((_, z) => z !== k))}><Icone n="x" t={18} /></button></div>
              <div class="grade2"><label class="rotulo pequeno">kcal<Numero valor={i.kcal || null} max={5000} aoMudar={(v) => mexer(k, 'kcal', v)} /></label><label class="rotulo pequeno">proteína (g)<Numero valor={i.prot || null} max={400} aoMudar={(v) => mexer(k, 'prot', v)} /></label></div>
            </div>
          ) : (
            <div class="item" key={k}>
              <span>{i.nome}</span>
              <label style="display:flex;align-items:center;gap:4px"><Numero aria-label={`Gramas de ${i.nome}`} valor={i.g} min={1} max={3000} aoMudar={(v) => v && mexer(k, 'g', v)} />g</label>
              <span class="n" style="text-align:right">{num(i.kcal)} kcal<br /><span class="apoio">{num(i.prot)} g</span></span>
              <button class="redondo apoio" aria-label={`Tirar ${i.nome}`} onClick={() => setItens(itens.filter((_, z) => z !== k))}><Icone n="x" t={18} /></button>
            </div>
          ))}</div>
          <div class="entre base" style="font-size:18px"><strong>Total</strong><span class="n">{num(t.kcal)} kcal, {num(t.prot)} g</span></div>
          <button class="bt forte" disabled={!(t.kcal > 0)} onClick={() => guardar(itens, tipo, texto)}>Salvar refeição</button>
        </section>
      )}
      <button class="link" onClick={() => setItens([...itens, { manual: true, nome: itens.length ? '' : texto, g: null, kcal: 0, prot: 0 }])}>Digitar calorias e proteína</button>
      {repetir.length > 0 && (
        <section class="cartao"><h2>Repetir</h2><div class="linhas">{repetir.map((r) => {
          const x = totalItens(r.itens);
          return <div class="entre" key={r.id}><div><div>{r.itens.map((i) => i.nome).join(', ')}</div><span class="apoio pequeno">{num(x.kcal)} kcal, {num(x.prot)} g</span></div><button class="bt baixo" style="flex:none;padding:0 14px" onClick={() => guardar(r.itens, tipo, r.texto)}>Usar</button></div>;
        })}</div></section>
      )}
    </>
  );
}
