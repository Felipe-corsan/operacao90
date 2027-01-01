import { useEffect, useRef, useState } from 'preact/hooks';
import { num, lerNum, metaEm, media7, pesoInicial, somaDias, difDias, dataCurta, faixa } from './logica.js';
import { MEDICAO, CORTE, METAS } from './plano.js';

const TRACOS = {
  hoje: 'M4 11l8-7 8 7v9H4z', peso: 'M4 6l5 6 4-3 7 9', exercicio: 'M3 12h18M6 7v10M18 7v10',
  nutricao: 'M7 3v6a2.5 2.5 0 005 0V3M9.5 11.5V21M17 21V3c-2.5 1-3.5 4-3.5 8H17', apoio: 'M12 20C5 15.5 3 12 3 8.8A4.6 4.6 0 0112 7a4.6 4.6 0 019 1.8C21 12 19 15.5 12 20z', revisao: 'M5 12l5 5 9-10',
  ok: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6L6 18', volta: 'M15 5l-7 7 7 7', vai: 'M9 5l7 7-7 7',
  ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 104 0 2 2 0 10-4 0M6 17a2 2 0 104 0 2 2 0 10-4 0',
};
export const Icone = ({ n, t = 24 }) => (
  <svg aria-hidden="true" width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={TRACOS[n]} /></svg>
);

/** Campo numérico que aceita vírgula e só entrega valores dentro da faixa. */
export function Numero({ valor, casas = 0, min = 0, max = 99999, aoMudar, classe = 'campo num', ...resto }) {
  const [texto, setTexto] = useState(null);
  return (
    <input
      type="text" inputMode="decimal" autocomplete="off" class={classe} {...resto}
      value={texto ?? (valor == null ? '' : num(valor, casas).replace(/\./g, ''))}
      onFocus={(e) => e.currentTarget.select()}
      onInput={(e) => {
        const t = e.currentTarget.value;
        setTexto(t);
        const v = lerNum(t);
        if (v != null && v >= min && v <= max) aoMudar(v);
        else if (!t.trim()) aoMudar(null);
      }}
      onBlur={() => setTexto(null)}
    />
  );
}

export function Barra({ nome, valor, meta, un, cor }) {
  return (
    <div style="display:grid;gap:6px">
      <div class="entre base"><span>{nome}</span><span class="apoio"><span class="n" style="font-size:24px;color:var(--tinta)">{num(valor)}</span>{meta ? ` de ${num(meta)}` : ''} {un}</span></div>
      {meta ? <div class="barra"><i style={`width:${Math.min(100, (valor / meta) * 100)}%;background:${cor}`} /></div> : null}
    </div>
  );
}

export function Regua({ kg, inicial }) {
  const topo = Math.max(113, Math.ceil(inicial ?? 0), Math.ceil(kg ?? 0));
  const x = (k) => 14 + ((topo - k) * 322) / (topo - 90);
  const marcos = new Set([topo, ...METAS.map((m) => m.kg)]);
  const px = kg == null ? null : x(Math.max(90, kg));
  return (
    <svg role="img" aria-label={kg == null ? `Régua de ${topo} a 90 kg` : `Régua de ${topo} a 90 kg, marcador em ${num(kg, 1)} kg`} viewBox="0 0 350 60">
      {Array.from({ length: topo - 89 }, (_, i) => 90 + i).map((k) => (
        <g key={k}>
          <line x1={x(k)} x2={x(k)} y1={marcos.has(k) ? 18 : 26} y2="38" stroke={marcos.has(k) ? 'var(--tinta)' : 'var(--borda)'} stroke-width={marcos.has(k) ? 2 : 1} />
          {marcos.has(k) && <text x={x(k)} y="56" text-anchor="middle" font-weight="600" style="fill:var(--tinta)">{k}</text>}
        </g>
      ))}
      {px != null && <><line x1="14" x2={px} y1="38" y2="38" stroke="var(--acao)" stroke-width="5" /><path d={`M${px - 8} 2h16l-8 13z`} fill="var(--acao)" /></>}
    </svg>
  );
}

export function Grafico({ pesos, hoje }) {
  const inicial = pesoInicial(pesos);
  const fim = (METAS.find((m) => m.data >= hoje) || METAS.at(-1)).data;
  const ini = hoje > '2027-04-30' ? somaDias(hoje, -84) : MEDICAO;
  const dias = faixa(ini, hoje);
  const medias = dias.map((d) => [d, media7(pesos, d)]).filter((p) => p[1] != null);
  const pontos = dias.filter((d) => pesos[d] != null).map((d) => [d, pesos[d]]);
  const linha = inicial == null ? [] : [ini > CORTE ? ini : CORTE, ...METAS.map((m) => m.data).filter((d) => d > ini && d <= fim)].map((d) => [d, metaEm(d, inicial)]);
  const todos = [...medias, ...pontos, ...linha].map((p) => p[1]);
  if (!pontos.length) return <p class="apoio">O gráfico começa na primeira pesagem de janeiro.</p>;
  const alto = Math.ceil(Math.max(...todos) + 0.5);
  const baixo = Math.floor(Math.min(...todos) - 0.5);
  const x = (d) => 34 + (difDias(ini, d) * 308) / difDias(ini, fim);
  const y = (k) => 10 + ((alto - k) * 170) / (alto - baixo);
  const pts = (v) => v.map(([d, k]) => `${x(d).toFixed(1)},${y(k).toFixed(1)}`).join(' ');
  const passo = Math.max(1, Math.ceil((alto - baixo) / 4));
  const marcas = [];
  for (let k = alto; k >= baixo; k -= passo) marcas.push(k);
  return (
    <svg role="img" aria-label="Peso de cada dia, média de 7 dias e linha da meta" viewBox="0 0 350 212">
      {marcas.map((k) => <g key={k}><line x1="34" x2="342" y1={y(k)} y2={y(k)} stroke="var(--linha)" /><text x="0" y={y(k) + 5}>{k}</text></g>)}
      <text x="34" y="206">{dataCurta(ini)}</text><text x="342" y="206" text-anchor="end">{dataCurta(fim)}</text>
      {linha.length > 1 && <polyline points={pts(linha)} fill="none" stroke="var(--meta)" stroke-width="2" stroke-dasharray="6 5" />}
      {pontos.map(([d, k]) => <circle key={d} cx={x(d)} cy={y(k)} r="2.2" fill="var(--borda)" />)}
      {medias.length > 1 && <polyline points={pts(medias)} fill="none" stroke="var(--acao)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />}
    </svg>
  );
}

export const Voltar = ({ para }) => <a class="link botao-link" href={`#${para}`}><Icone n="volta" t={20} />Voltar</a>;

export const Completo = ({ s, mudar, data }) => (
  <label class="caixa"><input type="checkbox" checked={!!s.completos[data]} onChange={(e) => { const v = e.currentTarget.checked; mudar((n) => { if (v) n.completos[data] = true; else delete n.completos[data]; }); }} />Anotei tudo que comi neste dia</label>
);

/** Abre o menu de compartilhar ou copia. Devolve o aviso para mostrar. */
export async function compartilhar(text, copiado) {
  try {
    if (navigator.share) { await navigator.share({ text }); return ''; }
    await navigator.clipboard.writeText(text);
    return copiado;
  } catch (e) { return e.name === 'AbortError' ? '' : 'Não consegui enviar. Tente pelo Chrome.'; }
}

/** Segundos que faltam até `fim`; usa o relógio, então não atrasa com a tela apagada. */
export function useContagem(fim, aoAcabar) {
  const [, bater] = useState(0);
  const fn = useRef();
  fn.current = aoAcabar;
  useEffect(() => {
    if (!fim) return undefined;
    const passo = () => { bater((x) => x + 1); if (Date.now() >= fim) { clearInterval(t); fn.current?.(); } };
    const t = setInterval(passo, 200);
    return () => clearInterval(t);
  }, [fim]);
  return fim ? Math.max(0, Math.ceil((fim - Date.now()) / 1000)) : 0;
}
export const relogio = (seg) => `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;

/** Mantém a tela acesa enquanto `ligado`. */
export function useTelaAcesa(ligado) {
  useEffect(() => {
    if (!ligado || !navigator.wakeLock) return undefined;
    let trava;
    let vivo = true;
    navigator.wakeLock.request('screen').then((t) => { if (vivo) trava = t; else t.release(); }).catch(() => {});
    return () => { vivo = false; trava?.release().catch(() => {}); };
  }, [ligado]);
}
