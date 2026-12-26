const LIXO = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>`;
async function carregarCalculos() {
  if (!calculos) $("listaCalculos").innerHTML = $("iniCorpo").innerHTML = `<div class="panel loading"><span class="spin"></span>Carregando…</div>`;
  let falhou = false;
  try { const { d } = await api("/api/minha-loja"); if (d.success) calculos = d.calculos || []; else falhou = true; } catch (e) { if (e.message === "sessao") return; falhou = true; }
  if (falhou && !calculos) { $("listaCalculos").innerHTML = $("iniCorpo").innerHTML = `<div class="panel vazio"><h3>Não deu pra carregar seus produtos</h3><p>Confira a internet e atualize a página.</p></div>`; return; }
  pintarCalculos(); pintarInicio();
}
// Produto salvo refeito com as taxas de HOJE: lucro no preço salvo e o preço que atinge o objetivo dele
function regrasSalvas(c) {
  const p = prefs || {}, e = c.entradas || {}, g = c.regras;
  const base = g || { extras: PROMOS.reduce((s, [k]) => s + (p[k]?.on ? Number(p[k].v) || 0 : 0), 0), shopee: p.shopee, ml: p.ml, mlRep: p.mlRep, mlComissao: null, ttFrete: p.ttFrete, shein: (p.shein === 16 ? 18 : p.shein || 20) / 100, sheinFrete: p.sheinFrete ?? 4 };
  return { ...base, custo: e.custo || 0, emb: e.emb || 0, oper: e.oper || 0, imp: (e.imp || 0) / 100, peso: e.peso || 0.5, dims: e.dims };
}
function produtoHoje(c) {
  const R = regrasSalvas(c), e = c.entradas || {}, mps = {};
  for (const mp of mpsAtivos()) {
    const P = c.resultado?.[mp]?.P; if (!(P > 0)) continue;
    const t = taxas(mp, P, R);
    const obj = e.modo === "preco" ? { tipo: "rs", v: 0 } : e.modo === "receber" ? { tipo: "receber", v: e.receber || 0 } : e.metaTipo === "rs" ? { tipo: "rs", v: e.meta || 0 } : { tipo: "pct", v: (e.meta || 0) / 100 };
    const falta = (obj.tipo === "receber" ? obj.v - t.recebe : obj.tipo === "rs" ? obj.v - t.lucro : obj.v * P - t.lucro) > 0.01;
    let novo = falta ? precoPara(mp, R, obj) : null; if (novo != null) novo = ate99(novo);
    mps[mp] = { ...t, falta, novo };
  }
  return { c, mps };
}
const pct = (v) => `${(v * 100).toFixed(1).replace(".", ",")}%`;
function tabelaProdutos(lista) {
  const ms = mpsAtivos();
  return `<table class="tb"><thead><tr><th>Produto</th>${ms.map((m) => `<th>${LOGO[m](20)}${NOMES[m]}</th>`).join("")}<th><span class="hidden">Apagar</span></th></tr></thead><tbody>${lista.map(({ c, mps }) => `<tr data-abrir="${esc(c.id)}" tabindex="0"><td><b>${esc(c.nome)}</b><small>custo ${brl(c.entradas?.custo)}</small></td>${ms.map((m) => { const t = mps[m];
    return t ? `<td class="num">${brl(t.P)}<small class="${t.lucro < 0 ? "neg" : t.falta ? "aj" : ""}">${t.lucro < 0 ? "prejuízo" : "lucro"} ${brl(Math.abs(t.lucro))}</small></td>` : `<td style="color:var(--muted)">—</td>`; }).join("")}<td><button class="del" type="button" data-apagar="${esc(c.id)}" aria-label="Apagar ${esc(c.nome)}">${LIXO}</button></td></tr>`).join("")}</tbody></table>`;
}
function pintarCalculos() {
  const l = calculos || [];
  $("listaCalculos").innerHTML = l.length ? `<div class="q tb-w">${tabelaProdutos(l.map(produtoHoje))}</div>` : `<div class="panel vazio"><h3>Nenhum produto salvo</h3><p>Calcule um produto e clique em Salvar produto.</p></div>`;
}
function pintarInicio() {
  const box = $("iniCorpo"), l = (calculos || []).map(produtoHoje).filter((x) => Object.keys(x.mps).length);
  $("iniTit").textContent = prefs?.loja || "Início";
  if (!l.length) {
    box.innerHTML = `<div class="q comeco"><div><h2>Quanto custa o seu produto?</h2><p>Digite o custo e veja por quanto vender em cada marketplace, já com todas as taxas.</p><form id="iniForm"><div class="inp"><em>R$</em><input id="iniCusto" type="number" inputmode="decimal" min="0" step="0.01" placeholder="30,00" aria-label="Custo do produto" required></div><button class="btn gold lg">Ver preços</button></form></div>
      <div class="barras" id="iniEx"></div></div>`;
    const ex = (v) => { const R = { ...regras(), custo: v }, ms = mpsAtivos().map((m) => [m, precoPara(m, R, { tipo: "pct", v: .2 })]), mx = Math.max(...ms.map((x) => x[1] || 0));
      $("iniEx").innerHTML = ms.map(([m, P]) => `<div>${LOGO[m](24)}<span class="t"><i style="width:${P / mx * 100}%;background:var(--gold)"></i></span><span class="num"><b>${P ? brl(ate99(P)) : "—"}</b></span></div>`).join("") + `<p class="s">Com custo de ${brl(v)} e 20% de lucro.</p>`; };
    ex(30); $("iniCusto").oninput = (e) => { const v = Number(e.target.value); if (v > 0) ex(v); };
    $("iniForm").onsubmit = (e) => { e.preventDefault(); const v = $("iniCusto").value; novoProduto(); setV("cCusto", v); calcular(); $("cProduto").focus(); };
    return;
  }
  const ms = mpsAtivos(), med = ms.map((m) => { const ts = l.map((x) => x.mps[m]).filter(Boolean); return { m, n: ts.length, lucro: ts.reduce((s, t) => s + t.lucro, 0) / (ts.length || 1), margem: ts.reduce((s, t) => s + t.lucro, 0) / (ts.reduce((s, t) => s + t.P, 0) || 1) }; }).filter((x) => x.n);
  const top = [...med].sort((a, b) => b.margem - a.margem)[0], mx = Math.max(...med.map((x) => Math.abs(x.margem)), .01);
  const todos = l.flatMap((x) => Object.entries(x.mps).map(([m, t]) => ({ c: x.c, m, t }))), soma = (f) => todos.reduce((s, x) => s + Math.max(0, f(x.t)), 0), tot = soma((t) => t.P);
  const partes = [["taxa", "Taxas do marketplace", soma((t) => t.comissao + t.fixa)], ["frete", "Frete", soma((t) => t.frete)], ["promo", "Promoções e Ads", soma((t) => t.promo)], ["imp", "Imposto", soma((t) => t.imposto)], ["custo", "Produto e operação", soma((t) => t.custos)], ["lucro", "Seu lucro", soma((t) => t.lucro)]].filter((x) => x[2] > 0);
  const base = partes.reduce((s, x) => s + x[2], 0); let ac = 0; const C = 2 * Math.PI * 52;
  const rosca = partes.map(([k, , v]) => { const f = v / base, a = `<circle cx="66" cy="66" r="52" fill="none" stroke="var(--c-${k})" stroke-width="17" stroke-dasharray="${Math.max(0, f * C - 2)} ${C}" stroke-dashoffset="${-ac * C}" transform="rotate(-90 66 66)"/>`; ac += f; return a; }).join("");
  const aj = todos.filter((x) => x.t.falta).sort((a, b) => a.t.lucro - b.t.lucro), lucroPct = (partes.find((x) => x[0] === "lucro")?.[2] || 0) / base;
  box.innerHTML = `<div class="grade">
    <div class="q"><h2>Margem por marketplace</h2><p class="n">${NOMES[top.m]}</p><p class="s">sobra ${pct(top.margem)} do preço, a maior margem</p><div class="barras">${med.map((x) => `<div title="${NOMES[x.m]}: ${x.n} produto${x.n > 1 ? "s" : ""}">${LOGO[x.m](24)}<span class="t"><i class="${x.margem < 0 ? "neg" : ""}" style="width:${Math.abs(x.margem) / mx * 100}%"></i></span><span class="num"><b>${pct(x.margem)}</b> <small>${brl(x.lucro)}</small></span></div>`).join("")}</div></div>
    <div class="q"><h2>Pra onde vai cada R$ 100 vendidos</h2><p class="n num">${brl(lucroPct * 100)}</p><p class="s">ficam de lucro, em média</p><div class="comp"><svg viewBox="0 0 132 132" role="img" aria-label="Divisão do preço de venda">${rosca}</svg><ul>${partes.map(([k, n, v]) => `<li><i style="background:var(--c-${k})"></i>${n}<b class="num">${brl(v / base * 100)}</b></li>`).join("")}</ul></div></div>
    <div class="q"><h2>Preços pra ajustar</h2>${aj.length ? `<p class="n">${aj.length} ${aj.length > 1 ? "preços" : "preço"}</p><p class="s">não chegam mais no seu objetivo com as taxas de hoje</p><div class="ajl">${aj.slice(0, 4).map(({ c, m, t }) => `<button type="button" data-abrir="${esc(c.id)}">${LOGO[m](24)}<span><b>${esc(c.nome)}</b><small class="num">hoje ${brl(t.P)}, ${t.lucro < 0 ? "prejuízo" : "lucro"} ${brl(Math.abs(t.lucro))}</small></span><em class="num">${t.novo ? brl(t.novo) : "—"}</em></button>`).join("")}</div>` : `<p class="n">Tudo certo</p><p class="s">Todos os preços salvos chegam no seu objetivo com as taxas de ${TAXAS.CONFERIDO}.</p>`}</div>
  </div><div class="q tb-w"><div class="tb-c"><h2>Produtos</h2>${l.length > 8 ? `<button class="btn sm ghost" type="button" id="iniTodos">Ver os ${l.length}</button>` : ""}</div>${tabelaProdutos(l.slice(0, 8))}</div>`;
  if ($("iniTodos")) $("iniTodos").onclick = () => irAba("calculos");
}
function novoProduto() { irAba("calc"); aplicarPrefs(); for (const id of ["cProduto", "cCusto", "cReceber", "cPreco", "cC", "cL", "cA"]) setV(id, ""); buscarTaxaMl(); $("cCusto").focus(); }
document.querySelectorAll("[data-novo]").forEach((b) => b.onclick = novoProduto);
function abrirProduto(id) {
  const c = calculos.find((x) => x.id === id); if (!c) return; const en = c.entradas || {}, g = c.regras;
  irAba("calc"); $("calcModo").querySelector(`[data-m="${en.modo || "lucro"}"]`)?.click();
  setV("cProduto", en.produto || c.nome); setV("cCusto", en.custo || ""); setV("cMeta", en.meta); setV("cMetaTipo", en.metaTipo || "pct");
  setV("cReceber", en.receber || ""); setV("cPreco", en.preco || ""); setV("cEmb", en.emb || ""); setV("cOper", en.oper || ""); setV("cImp", en.imp || ""); setV("cPeso", en.peso || 0.5); ["cC", "cL", "cA"].forEach((x, i) => setV(x, en.dims?.[i] || ""));
  if (g) { setV("rShopee", g.shopee); setV("rMl", g.ml); setV("rMlRep", g.mlRep); setV("rTt", g.ttFrete ? "1" : "0"); setV("rShein", String(Math.round(g.shein * 100))); setV("rSheinFrete", g.sheinFrete); }
  buscarTaxaMl();
}
function pintarPlano() {
  const fim = perfil.acessoAte ? new Date(perfil.acessoAte).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "", m = precos?.mensal || { valor: 19.99, creditos: 30 };
  const txt = { equipe: ["Acesso da equipe LB", ""], vitalicio: ["Acesso vitalício", "Sua calculadora não vence."], mensal: [`Plano ativo até ${fim}`, `Renovando agora, os 30 dias entram depois dessa data.`], vencido: [`Seu plano venceu em ${fim}`, "Renove pra voltar a calcular."] }[perfil.acesso] || ["Sem plano ativo", "Assine pra liberar a calculadora."];
  const vende = !["equipe", "vitalicio"].includes(perfil.acesso);
  $("planoBox").innerHTML = `<div><h2>${txt[0]}</h2><p>${txt[1]}</p></div>${vende ? `<button class="btn gold" type="button" id="btnPlano">${perfil.acesso === "sem_acesso" ? "Assinar" : "Renovar"} por ${brl(m.valor)}</button>` : ""}`;
  if (vende) $("btnPlano").onclick = () => comprar("mensal", "", $("avisoCreditos"), $("btnPlano"));
}
// Topo: tema, busca e atalhos
$("btnTema").onclick = () => { const e = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro"; document.documentElement.dataset.tema = e; try { localStorage.setItem("lbp_tema", e); } catch {} };
$("mLoja").onclick = () => irAba("loja"); $("mPlano").onclick = () => irAba("creditos");
$("buscaTxt").oninput = $("buscaTxt").onfocus = async () => {
  const q = $("buscaTxt").value.trim().toLowerCase(), a = $("achados"); if (!q) return a.classList.add("hidden");
  const r = (calculos || []).filter((c) => c.nome.toLowerCase().includes(q)).slice(0, 6);
  a.innerHTML = r.length ? r.map((c) => `<button type="button" data-id="${esc(c.id)}">${esc(c.nome)}<small>custo ${brl(c.entradas?.custo)}</small></button>`).join("") : `<p>Nenhum produto com esse nome.</p>`; a.classList.remove("hidden");
};
$("achados").onclick = (e) => { const b = e.target.closest("[data-id]"); if (!b) return; $("buscaTxt").value = ""; $("achados").classList.add("hidden"); abrirProduto(b.dataset.id); };
document.addEventListener("click", (e) => { if (!e.target.closest("#busca")) $("achados").classList.add("hidden"); });
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches?.("tr[data-abrir]")) abrirProduto(e.target.dataset.abrir); });
