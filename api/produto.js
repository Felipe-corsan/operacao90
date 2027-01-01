// Procura um produto pelo código de barras na base aberta Open Food Facts.
// Passa por aqui para identificar o app na consulta, como a base pede.
const numero = (x) => (x !== '' && x != null && Number.isFinite(Number(x)) && Number(x) >= 0 ? Number(x) : null);

export default async function handler(req, res) {
  const erro = (status, mensagem) => res.status(status).json({ erro: mensagem });
  if (req.method !== 'GET') return erro(405, 'Use GET.');
  const codigo = String(req.query.codigo || '');
  if (!/^\d{8,14}$/.test(codigo)) return erro(400, 'Código inválido.');
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${codigo}.json?fields=product_name,product_name_pt,brands,nutriments,serving_quantity`, {
      headers: { 'User-Agent': 'DiarioAlimentar/1.0' }, signal: AbortSignal.timeout(9000),
    });
    if (r.status !== 404 && !r.ok) throw new Error(`status ${r.status}`);
    const j = await r.json().catch(() => ({}));
    const p = j.product;
    if (!p) return erro(404, 'Produto não encontrado.');
    const n = p.nutriments || {};
    const kj = numero(n.energy_100g);
    const kcal = numero(n['energy-kcal_100g']) ?? (kj == null ? null : kj / 4.184);
    const prot = numero(n.proteins_100g);
    const nome = [p.product_name_pt || p.product_name, String(p.brands || '').split(',')[0]].filter(Boolean).join(', ').slice(0, 60);
    const porcao = numero(p.serving_quantity);
    res.setHeader('Cache-Control', 's-maxage=86400');
    return res.status(200).json({
      nome: nome || 'Produto',
      // Valor impossível por 100 g é erro de cadastro: melhor pedir o rótulo.
      kcal: kcal != null && kcal <= 950 ? Math.round(kcal) : null,
      prot: prot != null && prot <= 100 ? Math.round(prot * 10) / 10 : null,
      porcao: porcao > 0 && porcao <= 1000 ? porcao : null,
    });
  } catch (e) {
    console.error('produto', e.message);
    return erro(502, 'A base de produtos não respondeu.');
  }
}
