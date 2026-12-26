import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const T = new Function(readFileSync(new URL("../src/parts/taxas.js", import.meta.url), "utf8") + ";return TAXAS")();
const R = (x = {}) => ({ custo: 0, emb: 0, oper: 0, imp: 0, extras: 0, peso: 0.5, shopee: "cnpj", ml: "classico", mlRep: "verde", shein: .2, sheinFrete: 4, ...x });
const perto = (a, b, m) => assert.ok(Math.abs(a - b) < 0.006, `${m || ""} ${a} ≠ ${b}`);
test("Mercado Livre: frete igual ao que a API devolveu", () => {
  for (const [kg, p, v] of [[.5, 60, 8.25], [.3, 30, 6.85], [.5, 90, 13.85], [1, 250, 24.45], [9.5, 60, 10.85], [10.5, 60, 11.05], [22, 90, 64.55], [45, 180, 103.45], [95, 250, 168.85]]) perto(T.freteMl(kg, p), v, `${kg}kg R$${p}`);
});
test("Mercado Livre: abaixo de R$ 19 paga no máximo metade do preço", () => {
  for (const [p, v] of [[6, 3], [8, 4], [10, 5]]) perto(T.freteMl(.3, p), v); perto(T.freteMl(.3, 12), 5.65);
  perto(T.freteMl(.3, 12, "vermelha"), 6); perto(T.freteMl(.3, 18.99, "vermelha"), 8.07);
});
test("Mercado Livre: reputação e volume", () => {
  perto(T.freteMl(.5, 90, "vermelha"), 27.7); perto(T.freteMl(.5, 90, "amarela"), 16.62);
  perto(T.pesoCobrado(.5, [40, 30, 20]), 4); perto(T.freteMl(.5, 90, "verde", [40, 30, 20]), 17.85); perto(T.pesoCobrado(.5, [40, 0, 20]), .5);
});
test("Shopee: faixas, item barato e CPF", () => {
  const s = (P, t = "cnpj") => { const x = T.calcular("shopee", P, R({ shopee: t })); return x.comissao + x.fixa; };
  perto(s(50), 14.5); perto(s(79.99), 20.498); perto(s(80), 27.2); perto(s(100), 34); perto(s(200), 54); perto(s(8), 1.6 + 4);
  perto(s(50, "cpf"), 14.5, "CPF pequeno não paga os R$ 3"); perto(s(50, "cpf450"), 17.5);
  perto(s(10, "cpf450"), 8.5); perto(s(8, "cpf450"), 7.6); perto(s(85, "cpf450"), 85 * .14 + 19);
});
test("TikTok e SHEIN", () => {
  const t = (P, x) => { const k = T.calcular("tiktok", P, R(x)); return P - k.recebe; };
  perto(t(49.99), 8.999); perto(t(50), 9); perto(t(100, { ttFrete: true }), 18); perto(t(2000, { ttFrete: true }), 176);
  perto(T.calcular("shein", 100, R()).recebe, 76); perto(T.calcular("shein", 100, R({ shein: .18, sheinFrete: 0 })).recebe, 82);
});
test("preço para o objetivo: atinge e é o menor", () => {
  for (const mp of ["shopee", "ml", "tiktok", "shein"]) for (const custo of [2, 15, 30, 45, 80, 300]) for (const obj of [{ tipo: "pct", v: .2 }, { tipo: "rs", v: 15 }, { tipo: "receber", v: custo + 10 }]) {
    const r = R({ custo, imp: .06, extras: 5 }), P = T.precoPara(mp, r, obj), f = (p) => { const t = T.calcular(mp, p, r); return obj.tipo === "receber" ? t.recebe >= obj.v - 1e-6 : obj.tipo === "rs" ? t.lucro >= obj.v - 1e-6 : t.margem >= obj.v - 1e-6; };
    assert.ok(f(P), `${mp} ${custo}`); assert.ok(P <= .01 || !f(P - .01), `${mp} ${custo} não é o menor`);
  }
  assert.equal(T.precoPara("shopee", R({ custo: 10, extras: 90 }), { tipo: "pct", v: .2 }), null);
});
test("armadilha de faixa", () => {
  const a = T.armadilha("shopee", 80, R()); perto(a.P, 79.99); perto(a.ganho, 6.692);
  assert.equal(T.armadilha("shopee", 89.99, R()), null); assert.equal(T.armadilha("shein", 80, R()), null); assert.equal(T.armadilha("ml", 79, R()).P, 78.99);
});
test("termina em ,99", () => { assert.equal(T.ate99(50), 50.99); assert.equal(T.ate99(50.99), 50.99); assert.equal(T.ate99(50.995), 51.99); });
