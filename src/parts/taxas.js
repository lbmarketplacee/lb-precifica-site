// ---------- Motor de taxas (26/12/2026) ----------
// Puro (sem tela), testado em tests/taxas.test.mjs. Toda taxa sai DO PREÇO de venda, nunca somada no custo.
// Fontes: Shopee seller.shopee.com.br/edu/article/26839 e 18484 · TikTok seller.tiktok.com/br (14/08/2026) ·
// SHEIN br.shein.com/SHEIN-Commission-Policy-a-1420.html · Mercado Livre: API oficial de custo de envio (26/12/2026).
const TAXAS = (() => {
  const CONFERIDO = "26/12/2026";
  // Mercado Livre: frete que o vendedor paga POR UNIDADE. [até kg, [<19, 19–48,99, 49–78,99, 79–99,99, 100–119,99, 120–149,99, 150–199,99, 200+]]
  const ML_FRETE = [
    [0.3, [5.65, 6.85, 8.15, 12.95, 14.95, 16.95, 19.05, 21.65]], [0.5, [5.95, 6.95, 8.25, 13.85, 16.15, 18.15, 20.45, 23.25]],
    [1, [6.05, 7.15, 8.45, 14.45, 16.85, 19.05, 21.35, 24.45]], [1.5, [6.15, 7.35, 8.65, 14.75, 17.15, 19.45, 21.75, 25.45]],
    [2, [6.25, 7.45, 8.75, 15.05, 17.65, 19.85, 22.25, 25.55]], [3, [6.35, 8.65, 9.15, 16.45, 19.15, 21.65, 24.35, 27.05]],
    [4, [6.45, 8.75, 9.75, 17.85, 20.75, 23.35, 26.35, 29.25]], [5, [6.55, 8.85, 10.25, 19.75, 22.85, 26.05, 29.25, 32.45]],
    [6, [6.65, 8.95, 10.35, 25.95, 29.15, 33.35, 36.45, 40.85]], [7, [6.75, 9.05, 10.45, 27.55, 31.65, 36.75, 40.85, 45.25]],
    [8, [6.85, 9.25, 10.55, 29.45, 34.35, 39.25, 44.15, 49.35]], [9, [6.95, 9.35, 10.65, 30.25, 35.25, 40.35, 45.35, 50.75]],
    [10, [7.05, 9.45, 10.85, 38.25, 45.05, 51.95, 58.75, 65.85]], [11, [7.05, 9.65, 11.05, 41.65, 48.55, 55.45, 62.35, 69.35]],
    [13, [7.15, 10.05, 11.45, 42.55, 49.75, 56.85, 63.85, 70.95]], [15, [7.25, 10.25, 11.65, 45.55, 52.95, 60.55, 68.15, 75.65]],
    [17, [7.35, 10.45, 11.85, 48.95, 56.55, 64.05, 71.35, 79.35]], [20, [7.45, 10.65, 12.05, 55.15, 64.35, 73.55, 82.75, 91.95]],
    [25, [7.65, 11.05, 12.25, 64.55, 75.75, 85.45, 96.25, 106.85]], [30, [7.75, 11.25, 12.45, 66.45, 76.05, 86.25, 97.15, 107.85]],
    [40, [7.85, 11.45, 12.65, 68.35, 79.65, 89.75, 100.05, 107.95]], [50, [7.95, 11.65, 12.85, 70.95, 81.85, 92.85, 103.45, 111.65]],
    [60, [8.05, 11.85, 13.05, 75.55, 87.25, 99.05, 110.25, 119.05]], [70, [8.15, 12.05, 13.25, 80.95, 93.75, 105.95, 118.05, 127.45]],
    [80, [8.25, 12.25, 13.45, 84.65, 97.95, 110.75, 123.35, 133.15]], [Infinity, [8.45, 12.65, 13.85, 107.45, 124.85, 140.45, 156.45, 168.85]],
  ];
  const ML_CORTES = [19, 49, 79, 100, 120, 150, 200];
  // A tabela já vem com o desconto da reputação verde (ou loja nova): 30% abaixo de R$ 79 e 50% a partir daí. Amarela tem 20%/40%; vermelha, nada.
  const ML_REP = { verde: [1, 1], amarela: [0.8 / 0.7, 0.6 / 0.5], vermelha: [1 / 0.7, 1 / 0.5] };
  const r2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
  const pesoCobrado = (peso, dims) => { const [c, l, a] = dims || []; return Math.max(Number(peso) || 0.5, c > 0 && l > 0 && a > 0 ? (c * l * a) / 6000 : 0); };
  function freteMl(peso, P, rep = "verde", dims = null) {
    const kg = pesoCobrado(peso, dims), linha = ML_FRETE.find((x) => kg <= x[0]);
    const i = ML_CORTES.filter((c) => P >= c).length, f = ML_REP[rep] || ML_REP.verde;
    const v = r2(linha[1][i] * f[P >= 79 ? 1 : 0]);
    return P < 19 ? Math.min(v, r2(P / 2)) : v; // abaixo de R$ 19 nunca passa da metade do preço
  }
  function shopee(P, tipo) {
    const f = P < 80 ? [0.20, 4.5] : P < 100 ? [0.14, 16] : P < 200 ? [0.14, 20] : [0.14, 26];
    let fixa = f[1];
    if (tipo === "cpf450") { fixa += 3; if (P < 12) fixa = Math.min(fixa, 4 + P / 4); } // exemplos oficiais: R$ 10 paga 6,50 e R$ 8 paga 6
    else if (P < 9) fixa = P / 2;
    return { pct: f[0], fixa };
  }
  const tiktok = (P) => (P < 50 ? { pct: 0.10, fixa: 4 } : { pct: 0.06, fixa: 6 });
  // R = { custo, emb, oper, imp (0–1), extras (%), peso, dims, shopee, ml, mlRep, mlComissao, ttFrete, shein (0–1), sheinFrete }
  function calcular(mp, P, R) {
    let pct = 0, fixa = 0, frete = 0;
    if (mp === "shopee") ({ pct, fixa } = shopee(P, R.shopee));
    if (mp === "ml") { pct = (R.mlComissao ?? (R.ml === "premium" ? 19 : 14)) / 100; frete = freteMl(R.peso, P, R.mlRep, R.dims); }
    if (mp === "tiktok") { ({ pct, fixa } = tiktok(P)); if (R.ttFrete) frete = Math.min(P * 0.06, 50); }
    if (mp === "shein") { pct = R.shein; frete = R.sheinFrete ?? 4; }
    const comissao = P * pct, promo = (P * (R.extras || 0)) / 100, imposto = P * (R.imp || 0);
    const custos = (R.custo || 0) + (R.emb || 0) + (R.oper || 0);
    const recebe = P - comissao - fixa - frete - promo - imposto;
    return { P, pct, comissao, fixa, frete, promo, imposto, custos, recebe, lucro: recebe - custos, margem: P > 0 ? (recebe - custos) / P : 0 };
  }
  // Menor preço que atinge o objetivo. As faixas fazem a conta "pular": procura centavo a centavo até R$ 3 mil.
  function precoPara(mp, R, obj) {
    const ok = (P) => { const t = calcular(mp, P, R); return (obj.tipo === "receber" ? t.recebe - obj.v : obj.tipo === "rs" ? t.lucro - obj.v : t.lucro - obj.v * P) >= -1e-9; };
    for (let c = 1; c <= 300000; c++) if (ok(c / 100)) return c / 100;
    let lo = 3000, hi = 1e6; if (!ok(hi)) return null;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; ok(m) ? hi = m : lo = m; }
    return hi;
  }
  // Existe um preço MENOR que deixa mais dinheiro no bolso? (as faixas de taxa criam essas armadilhas)
  const DEGRAUS = { shopee: [79.99, 99.99, 199.99], ml: [18.99, 48.99, 78.99, 99.99, 119.99, 149.99, 199.99], tiktok: [49.99], shein: [] };
  function armadilha(mp, P, R) {
    const aqui = calcular(mp, P, R); let melhor = null;
    for (const d of DEGRAUS[mp] || []) { if (d >= P) continue; const t = calcular(mp, d, R); if (t.recebe > aqui.recebe + 0.05 && (!melhor || t.recebe > melhor.recebe)) melhor = t; }
    return melhor && { P: melhor.P, ganho: melhor.recebe - aqui.recebe };
  }
  const ate99 = (p) => { const r = Math.floor(p) + 0.99; return r >= p - 1e-9 ? r : r + 1; };
  return { CONFERIDO, ML_FRETE, pesoCobrado, freteMl, calcular, precoPara, armadilha, ate99 };
})();
