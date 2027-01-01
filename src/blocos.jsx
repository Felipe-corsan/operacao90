import { useEffect, useRef, useState } from 'preact/hooks';

const L = 10;
const A = 16;
const PECAS = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 0]]];
const CORES = ['#f2a65a', '#f4d35e', '#9ad1d4', '#7fb7e6', '#e88873', '#8fd694', '#c6a8e8'];
const girar = (p) => p[0].map((_, x) => p.map((l) => l[x]).reverse());

export const novoCampo = () => Array.from({ length: A }, () => Array(L).fill(0));
export const cabe = (campo, p, x, y) => p.every((l, j) => l.every((c, i) => !c || (x + i >= 0 && x + i < L && y + j < A && !campo[y + j]?.[x + i])));
/** Fixa a peça e tira as linhas cheias. */
export function fixar(campo, p, x, y, cor) {
  const c = campo.map((l) => [...l]);
  p.forEach((l, j) => l.forEach((v, i) => { if (v && y + j >= 0) c[y + j][x + i] = cor; }));
  const resto = c.filter((l) => l.some((v) => !v));
  const linhas = A - resto.length;
  return { campo: [...Array.from({ length: linhas }, () => Array(L).fill(0)), ...resto], linhas };
}

export function Blocos() {
  const tela = useRef();
  const jogo = useRef();
  const [linhas, setLinhas] = useState(0);
  const sortear = () => { const k = Math.floor(Math.random() * PECAS.length); return { p: PECAS[k], cor: k + 1, x: 3, y: 0 }; };
  jogo.current ||= { campo: novoCampo(), ...sortear() };

  const pintar = () => {
    const c = tela.current?.getContext('2d');
    if (!c) return;
    const t = tela.current.width / L;
    const g = jogo.current;
    c.clearRect(0, 0, tela.current.width, tela.current.height);
    const quadro = (x, y, cor) => { c.fillStyle = CORES[cor - 1]; c.fillRect(x * t + 1, y * t + 1, t - 2, t - 2); };
    g.campo.forEach((l, y) => l.forEach((v, x) => v && quadro(x, y, v)));
    g.p.forEach((l, j) => l.forEach((v, i) => v && quadro(g.x + i, g.y + j, g.cor)));
  };
  const mover = (dx, dy) => {
    const g = jogo.current;
    if (cabe(g.campo, g.p, g.x + dx, g.y + dy)) { g.x += dx; g.y += dy; } else if (dy) {
      const r = fixar(g.campo, g.p, g.x, g.y, g.cor);
      Object.assign(g, { campo: r.campo }, sortear());
      // Encheu: limpa e segue, porque aqui o que conta é o tempo, não o placar.
      if (!cabe(g.campo, g.p, g.x, g.y)) g.campo = novoCampo();
      if (r.linhas) setLinhas((n) => n + r.linhas);
    }
    pintar();
  };
  const virar = () => {
    const g = jogo.current;
    const p = girar(g.p);
    const dx = [0, -1, 1, -2].find((d) => cabe(g.campo, p, g.x + d, g.y));
    if (dx != null) { g.p = p; g.x += dx; }
    pintar();
  };
  const teclas = { ArrowLeft: () => mover(-1, 0), ArrowRight: () => mover(1, 0), ArrowDown: () => mover(0, 1), ArrowUp: virar };
  useEffect(() => {
    pintar();
    const t = setInterval(() => document.visibilityState === 'visible' && mover(0, 1), 650);
    const tecla = (e) => { if (teclas[e.key]) { e.preventDefault(); teclas[e.key](); } };
    addEventListener('keydown', tecla);
    return () => { clearInterval(t); removeEventListener('keydown', tecla); };
  }, []);
  return (
    <div style="display:grid;gap:10px">
      <canvas ref={tela} class="jogo" width={L * 44} height={A * 44} style="width:min(100%, 250px)" role="img" aria-label={`Jogo de blocos, ${linhas} linhas`} />
      <div class="grade4">
        <button class="bt" aria-label="Esquerda" onClick={() => mover(-1, 0)}>←</button>
        <button class="bt" aria-label="Girar" onClick={virar}>↻</button>
        <button class="bt" aria-label="Descer" onClick={() => mover(0, 1)}>↓</button>
        <button class="bt" aria-label="Direita" onClick={() => mover(1, 0)}>→</button>
      </div>
    </div>
  );
}
