import { useEffect, useRef, useState } from 'preact/hooks';
import { CORTE } from './plano.js';
import { num, somaDias, dataDia, comida, refeicoesDe, totalDia, totalItens } from './logica.js';
import { buscar, porcao, CARDAPIO, escolhida, diaDoCardapio, oQueCabe, compras, codigoValido, jaComeu, liquido, gramas, ajustarAoPeso } from './alimentos.js';
import { Icone, Numero, Barra, Completo, Voltar, compartilhar } from './ui.jsx';

const TIPOS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Outro'];
const tipoDaHora = (h = new Date().getHours()) => (h < 11 ? TIPOS[0] : h < 15 ? TIPOS[1] : h < 18 ? TIPOS[2] : TIPOS[3]);
const novoId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const arredondar = (lista) => lista.map(({ manual, ...i }) => ({ ...i, nome: i.nome.trim() || 'Alimento', kcal: Math.round(i.kcal), prot: Math.round(i.prot) }));
const agora = () => new Date().toTimeString().slice(0, 5);
const nova = (data, hoje, tipo, texto, itens) => ({ id: novoId(), data, tipo, texto, ...(data === hoje && { hora: agora() }), itens: arredondar(itens) });

export function Nutricao({ s, mudar, hoje, data, setData }) {
  const corte = data >= CORTE;
  const t = totalDia(s, data);
  const lista = refeicoesDe(s, data);
  const semana = comida(s, somaDias(hoje, -7), somaDias(hoje, -1));
  const livre = s.config.kcal - t.kcal;
  const falta = s.config.prot - t.prot;
  const cabe = corte && lista.length > 0 ? oQueCabe(livre, falta) : [];
  const dia = diaDoCardapio(s.cardapio);
  const [feito, setFeito] = useState('');
  const comi = (tipo, o) => { mudar((n) => { n.refeicoes.push(nova(data, hoje, tipo, o.nome, o.itens)); }); setFeito(`${o.nome} anotado.`); };
  return (
    <>
      <header class="entre" style="gap:0">
        <button class="seta" aria-label="Dia anterior" onClick={() => setData(somaDias(data, -1))}><Icone n="volta" /></button>
        <div style="flex:1;text-align:center"><h1 style="font-size:22px">Nutrição</h1><p class="apoio">{dataDia(data)}</p></div>
        <button class="seta" aria-label="Dia seguinte" disabled={data >= hoje} onClick={() => setData(somaDias(data, 1))}><Icone n="vai" /></button>
      </header>
      <section class="cartao">
        <Barra nome="Calorias" valor={t.kcal} meta={corte ? s.config.kcal : 0} un="kcal" cor="var(--tinta)" />
        <Barra nome="Proteína" valor={t.prot} meta={corte ? s.config.prot : 0} un="g" cor="var(--meta)" />
        {lista.length > 0 && <div class="linhas">{lista.map((r) => <Refeicao key={r.id} r={r} apagar={() => mudar((n) => { n.refeicoes = n.refeicoes.filter((x) => x.id !== r.id); })} />)}</div>}
        <a class="bt forte botao" href="#comida">Anotar refeição</a>
        {lista.length > 0 && <Completo s={s} mudar={mudar} data={data} />}
        {feito && <p role="status" class="apoio">{feito}</p>}
      </section>

      {corte && lista.length > 0 && livre < 100 && falta <= 10 && <section class="cartao"><h2>Dia fechado</h2><p>Você chegou à meta de hoje. Se ainda tiver fome, prefira verduras, legumes ou uma fruta.</p></section>}
      {cabe.length > 0 && falta > 10 && (
        <section class="cartao">
          <div class="entre base"><h2>O que cabe agora</h2><span class="apoio pequeno">faltam {num(falta)} g de proteína</span></div>
          <div class="linhas">{cabe.map((o) => { const x = totalItens(o.itens); return <div class="entre" key={o.nome}><div><div>{o.nome}</div><span class="apoio pequeno">{num(x.kcal)} kcal, {num(x.prot)} g. {o.medida}.</span></div><button class="bt baixo" style="flex:none;padding:0 14px" onClick={() => comi(tipoDaHora(), o)}>Comi</button></div>; })}</div>
        </section>
      )}

      <section class="cartao">
        <h2>Cardápio</h2>
        {!corte && <p>Começa em 18 de janeiro. Até lá, coma como sempre: a medição precisa do seu normal.</p>}
        <div class="linhas">{CARDAPIO.map((ref) => {
          const o = escolhida(ref, s.cardapio);
          const x = totalItens(o.itens);
          const k = ref.opcoes.indexOf(o);
          return (
            <div key={ref.id} style="display:grid;gap:6px">
              <div class="entre base"><span class="apoio pequeno">{ref.tipo}</span><span class="n">{num(x.kcal)} kcal, {num(x.prot)} g</span></div>
              <strong style="font-weight:600">{o.nome}</strong><p class="apoio">{o.medida}.</p>
              <div class="grade2"><button class="bt baixo" aria-label={`Trocar ${ref.tipo}`} onClick={() => mudar((n) => { n.cardapio[ref.id] = (k + 1) % ref.opcoes.length; })}>Trocar</button>
                {corte && <button class={`bt baixo ${jaComeu(s, data, ref.tipo) ? 'feito' : ''}`} disabled={jaComeu(s, data, ref.tipo)} onClick={() => comi(ref.tipo, o)}>{jaComeu(s, data, ref.tipo) ? 'Anotado' : 'Comi isto'}</button>}</div>
            </div>
          );
        })}</div>
        <div class="entre base" style="font-size:18px"><strong>Dia inteiro</strong><span class="n">{num(dia.kcal)} kcal, {num(dia.prot)} g</span></div>
        <p class="apoio">{Math.abs(s.config.kcal - dia.kcal) <= 75 ? 'Fecha com a sua meta.' : dia.kcal < s.config.kcal ? `Sobram ${num(s.config.kcal - dia.kcal)} kcal para fruta, café com leite ou porção maior.` : `Passa ${num(dia.kcal - s.config.kcal)} kcal da meta. Diminua o arroz, a batata ou o pão.`}</p>
        <a class="link botao-link" href="#compras">Lista de compras da semana</a>
      </section>

      <section class="cartao"><h2>Últimos 7 dias</h2>
        {semana.dias ? <p><span class="n" style="font-size:24px">{num(semana.kcal)}</span> kcal e <span class="n" style="font-size:24px">{num(semana.prot)}</span> g de proteína por dia, em {semana.dias} {semana.dias === 1 ? 'dia completo' : 'dias completos'}.</p>
          : <p class="apoio">A média aparece quando você marcar um dia como completo.</p>}
      </section>
    </>
  );
}

export function Compras({ s }) {
  const lista = compras(s.cardapio);
  const [aviso, setAviso] = useState('');
  const enviar = async () => setAviso(await compartilhar(`Compras da semana\n${lista.map((i) => `- ${i.nome}: ${i.qtd}`).join('\n')}`, 'Lista copiada.'));
  return (
    <>
      <Voltar para="nutricao" />
      <header><h1>Lista de compras</h1><p class="apoio">7 dias com as opções escolhidas no cardápio, para uma pessoa. Peso cru aproximado.</p></header>
      <section class="cartao"><div class="linhas">{lista.map((i) => <div class="entre" key={i.nome}><span>{i.nome}</span><span class="n">{i.qtd}</span></div>)}</div></section>
      <button class="bt forte" onClick={enviar}>Enviar lista</button>
      {aviso && <p role="status">{aviso}</p>}
    </>
  );
}

/** Peso da balança menos o da vasilha. As vasilhas ficam salvas. */
function Balanca({ s, mudar, total, setTotal, comida }) {
  const [nova, setNova] = useState(null);
  const atual = s.vasilhas.find((v) => v.id === s.vasilha);
  const guardar = () => {
    const id = novoId();
    mudar((n) => { n.vasilhas.push({ id, nome: nova.nome.trim(), g: nova.g }); n.vasilha = id; });
    setNova(null);
  };
  return (
    <section class="cartao">
      <h2>Pesar na balança</h2>
      {s.vasilhas.length > 0 && <>
        <div class="grade2">
          <label class="rotulo pequeno">Vasilha<select class="campo" value={atual?.id || ''} onChange={(e) => { const v = e.currentTarget.value || null; mudar((n) => { n.vasilha = v; }); }}><option value="">Nenhuma</option>{s.vasilhas.map((v) => <option key={v.id} value={v.id}>{v.nome} ({num(v.g)} g)</option>)}</select></label>
          <label class="rotulo pequeno">A balança mostra (g)<Numero valor={total} max={9999} aoMudar={setTotal} /></label>
        </div>
        {total > 0 && <p role="status">{comida ? <>Comida: <span class="n" style="font-size:24px">{num(comida)} g</span>{atual && `, já sem ${num(atual.g)} g da vasilha`}.</> : 'O peso é menor que o da vasilha. Confira a vasilha escolhida.'}</p>}
        <p class="apoio pequeno">Para pesar um alimento por vez, ponha na vasilha, digite o novo total e escolha o alimento. O app usa só o que foi acrescentado.</p>
      </>}
      {nova ? <>
        <div class="grade2"><label class="rotulo pequeno">Nome<input class="campo" maxLength={30} placeholder="Marmita" value={nova.nome} onInput={(e) => setNova({ ...nova, nome: e.currentTarget.value })} /></label><label class="rotulo pequeno">Peso vazia (g)<Numero valor={nova.g} min={1} max={5000} aoMudar={(g) => setNova({ ...nova, g })} /></label></div>
        <div class="grade2"><button class="bt" onClick={() => setNova(null)}>Cancelar</button><button class="bt marcado" disabled={!nova.nome.trim() || !nova.g} onClick={guardar}>Guardar</button></div>
      </> : <>
        {!s.vasilhas.length && <p class="apoio">Pese seu prato e sua marmita vazios uma vez. Depois o app desconta sozinho.</p>}
        <div class="entre"><button class="link" onClick={() => setNova({ nome: '', g: null })}>Guardar prato ou marmita</button>{atual && <button class="link" onClick={() => mudar((n) => { n.vasilhas = n.vasilhas.filter((v) => v.id !== atual.id); n.vasilha = null; })}>Apagar {atual.nome}</button>}</div>
      </>}
    </section>
  );
}

/** Câmera com o leitor de código de barras do próprio Chrome no Android. */
function Leitor({ aoLer, fechar }) {
  const video = useRef();
  const [codigo, setCodigo] = useState('');
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    let vivo = true;
    let fluxo;
    let relogio;
    (async () => {
      try {
        if (!('BarcodeDetector' in window)) throw new Error('sem leitor');
        const formatos = (await BarcodeDetector.getSupportedFormats()).filter((f) => ['ean_13', 'ean_8', 'upc_a'].includes(f));
        if (!formatos.length) throw new Error('sem leitor');
        const leitor = new BarcodeDetector({ formats: formatos });
        fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!vivo) { fluxo.getTracks().forEach((t) => t.stop()); return; }
        video.current.srcObject = fluxo;
        await video.current.play();
        const ler = async () => {
          const achados = await leitor.detect(video.current).catch(() => []);
          if (!vivo) return;
          const bom = achados.find((a) => codigoValido(a.rawValue));
          if (bom) { navigator.vibrate?.(60); aoLer(bom.rawValue); } else relogio = setTimeout(ler, 250);
        };
        ler();
      } catch (e) {
        if (vivo) setAviso(e.name === 'NotAllowedError' ? 'Sem permissão para a câmera. Digite os números do código.' : 'A leitura pela câmera não funciona neste navegador. Digite os números do código.');
      }
    })();
    return () => { vivo = false; clearTimeout(relogio); fluxo?.getTracks().forEach((t) => t.stop()); };
  }, []);
  return (
    <section class="cartao">
      <div class="entre"><h2>Código de barras</h2><button class="redondo apoio" aria-label="Fechar leitor" onClick={fechar}><Icone n="x" t={18} /></button></div>
      {aviso ? <p>{aviso}</p> : <video ref={video} class="camera" muted playsInline aria-label="Imagem da câmera" />}
      <form class="entre" onSubmit={(e) => { e.preventDefault(); aoLer(codigo); }}><input class="campo" inputMode="numeric" autocomplete="off" aria-label="Números do código" placeholder="Números do código" value={codigo} onInput={(e) => setCodigo(e.currentTarget.value.replace(/\D/g, ''))} /><button class="bt" disabled={!codigoValido(codigo)}>Buscar</button></form>
    </section>
  );
}

/** Quando a base não tem o produto, os valores vêm do rótulo e ficam salvos. */
function Rotulo({ codigo, inicial, salvar, fechar }) {
  const [p, setP] = useState({ nome: inicial?.nome || '', kcal: inicial?.kcal ?? null, prot: inicial?.prot ?? null, porcao: inicial?.porcao ?? null });
  return (
    <section class="cartao">
      <h2>{inicial ? 'Complete pelo rótulo' : 'Produto novo'}</h2>
      <p class="apoio">A base não tem {inicial ? 'todos os valores' : 'este código'}. Copie a coluna de 100 g ou 100 ml do rótulo e o app lembra na próxima vez.</p>
      <input class="campo" aria-label="Nome do produto" placeholder="Nome do produto" value={p.nome} onInput={(e) => setP({ ...p, nome: e.currentTarget.value })} />
      <div class="grade2"><label class="rotulo pequeno">kcal em 100 g<Numero valor={p.kcal} max={950} aoMudar={(v) => setP({ ...p, kcal: v })} /></label><label class="rotulo pequeno">proteína em 100 g<Numero valor={p.prot} casas={1} max={100} aoMudar={(v) => setP({ ...p, prot: v })} /></label></div>
      <div class="grade2"><button class="bt" onClick={fechar}>Cancelar</button><button class="bt marcado" disabled={p.kcal == null || p.prot == null || !p.nome.trim()} onClick={() => salvar(codigo, p)}>Usar</button></div>
    </section>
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

export function Comida({ s, mudar, hoje, data }) {
  const [tipo, setTipo] = useState(tipoDaHora);
  const [texto, setTexto] = useState('');
  const [itens, setItens] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const camera = useRef();
  const [busca, setBusca] = useState('');
  const [lendo, setLendo] = useState(false);
  const [rotulo, setRotulo] = useState(null); // { codigo, inicial }
  const achados = buscar(busca);

  const [total, setTotal] = useState(null);
  const comidaG = total ? liquido(total, s.vasilhas.find((v) => v.id === s.vasilha)?.g || 0) : null;
  // Com a balança em uso, o alimento novo recebe o que foi acrescentado desde o último.
  const somar = (p) => setItens((a) => { const resto = (comidaG || 0) - gramas(a); return [...a, porcao(p, resto > 0 ? resto : p.porcao || 100)]; });
  async function produto(codigo) {
    setLendo(false);
    setRotulo(null);
    setErro('');
    if (s.produtos[codigo]) return somar(s.produtos[codigo]);
    setOcupado(true);
    try {
      const r = await fetch(`/api/produto?codigo=${codigo}`);
      const j = await r.json().catch(() => ({}));
      if (r.status === 404) return setRotulo({ codigo });
      if (!r.ok) throw new Error();
      if (j.kcal == null || j.prot == null) return setRotulo({ codigo, inicial: j });
      guardarProduto(codigo, j);
    } catch {
      setErro('Não consegui consultar a base de produtos. Tente de novo ou use a busca.');
    } finally {
      setOcupado(false);
    }
  }
  const guardarProduto = (codigo, p) => {
    mudar((n) => { n.produtos[codigo] = { nome: p.nome.trim(), kcal: p.kcal, prot: p.prot, porcao: p.porcao }; });
    setRotulo(null);
    somar(p);
  };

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
    mudar((n) => { n.refeicoes.push(nova(data, hoje, t, txt, lista)); });
    location.hash = 'nutricao';
  };
  const vistos = new Set();
  const repetir = s.refeicoes.filter((r) => totalItens(r.itens).kcal > 0).reverse().filter((r) => {
    const k = r.itens.map((i) => `${i.nome}${Math.round(i.kcal)}`).join('|').toLowerCase();
    return !vistos.has(k) && vistos.add(k);
  }).slice(0, 6);
  const t = totalItens(itens);
  const somaG = gramas(itens);

  return (
    <>
      <Voltar para="nutricao" />
      <header><h1>Anotar refeição</h1><p class="apoio">{dataDia(data)}</p></header>
      <select class="campo" aria-label="Refeição" value={tipo} onChange={(e) => setTipo(e.currentTarget.value)}>{TIPOS.map((x) => <option key={x}>{x}</option>)}</select>
      <label class="rotulo">O que você comeu?<textarea class="campo" rows="3" maxLength={600} placeholder="Ex.: 4 colheres de arroz, 1 concha de feijão, 1 filé de frango" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></label>
      <div class="grade2">
        <button class={`bt ${itens.length ? '' : 'forte'}`} disabled={ocupado || !texto.trim()} onClick={() => estimar()}>{ocupado ? 'Calculando…' : 'Calcular'}</button>
        <button class="bt" disabled={ocupado} onClick={() => camera.current.click()}>Foto do prato</button>
        <input ref={camera} type="file" accept="image/*" hidden onChange={(e) => { const a = e.currentTarget.files[0]; e.currentTarget.value = ''; if (a) estimar(a); }} />
      </div>
      {erro && <p class="erro" role="alert">{erro}</p>}
      <Balanca s={s} mudar={mudar} total={total} setTotal={setTotal} comida={comidaG} />
      <div style="display:grid;gap:8px">
        <label class="rotulo">Ou procure na tabela brasileira<input class="campo" type="search" autocomplete="off" placeholder="Ex.: feijão cozido" value={busca} onInput={(e) => setBusca(e.currentTarget.value)} /></label>
        {achados.length > 0 && <div class="achados">{achados.map((a) => <button key={a.id} onClick={() => { somar(a); setBusca(''); }}><span>{a.nome}</span><span class="apoio pequeno">{num(a.kcal)} kcal, {num(a.prot, 1)} g em 100 g</span></button>)}</div>}
        {busca.trim().length > 2 && !achados.length && <p class="apoio">Nada com esse nome. Tente uma palavra só ou use Calcular.</p>}
        {!lendo && <button class="bt" disabled={ocupado} onClick={() => { setRotulo(null); setLendo(true); }}>Ler código de barras</button>}
      </div>
      {lendo && <Leitor aoLer={produto} fechar={() => setLendo(false)} />}
      {rotulo && <Rotulo key={rotulo.codigo} {...rotulo} salvar={guardarProduto} fechar={() => setRotulo(null)} />}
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
          {comidaG > 0 && somaG > 0 && Math.abs(comidaG - somaG) > 2 && <><p>As porções somam {num(somaG)} g e a balança deu {num(comidaG)} g de comida.</p><button class="bt" onClick={() => setItens(ajustarAoPeso(itens, comidaG))}>Ajustar para {num(comidaG)} g</button></>}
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
