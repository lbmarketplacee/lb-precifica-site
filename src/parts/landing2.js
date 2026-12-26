// ---------- Página de venda: arrastar o preço e comparar ----------
const LP_R = { custo: 0, emb: 0, oper: 0, imp: 0, extras: 0, peso: 0.5, shopee: "cnpj", ml: "classico", mlRep: "verde", shein: 0.2, sheinFrete: 4 };
function montarLanding() {
  let mp = "shopee"; const MIN = 50, MAX = 120, W = 520, H = 170, rec = (P) => TAXAS.calcular(mp, P, LP_R).recebe;
  const x = (P) => (P - MIN) / (MAX - MIN) * W, y = (v) => H - 14 - (v - rec(MIN)) / (rec(MAX) - rec(MIN)) * (H - 30);
  const nomes = { shopee: "Shopee", ml: "Mercado Livre", tiktok: "TikTok Shop", shein: "Shein" };
  $("simMp").innerHTML = MP4.map((m) => `<button type="button" data-mp="${m}" aria-pressed="${m === mp}" aria-label="${nomes[m]}">${LOGO[m](24)}<span>${nomes[m]}</span></button>`).join("");
  const pintar = () => {
    const P = Number($("simV").value) / 100, r = rec(P); let linha = "";
    for (let c = MIN * 100; c <= MAX * 100; c += 25) { for (const k of c % 100 === 0 ? [c - 1, c] : [c]) if (k >= MIN * 100) linha += `${linha ? "L" : "M"}${x(k / 100).toFixed(1)} ${y(rec(k / 100)).toFixed(1)}`; }
    $("simP").textContent = brl(P); $("simR").textContent = brl(r);
    $("simG").innerHTML = `<path d="${linha}" fill="none" stroke="#171613" stroke-width="2.5" vector-effect="non-scaling-stroke"/><path d="M${x(P)} ${H}V${y(r)}" stroke="${TAXAS.armadilha(mp, P, LP_R) ? "#b83427" : "#1f6b3f"}" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M${x(P)} ${y(r)}h.01" stroke="${TAXAS.armadilha(mp, P, LP_R) ? "#b83427" : "#1f6b3f"}" stroke-width="16" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    const a = TAXAS.armadilha(mp, P, LP_R), d = $("simD"); d.classList.toggle("cai", !!a); $("sim").classList.toggle("cai", !!a);
    d.innerHTML = a ? `<span>A <button type="button" data-p="${Math.round(a.P * 100)}">${brl(a.P)}</button> você receberia ${brl(a.ganho)} a mais. Esse preço passou de uma faixa de taxa.</span>` : `<span>${nomes[mp]}: taxas${mp === "ml" || mp === "shein" ? " e frete" : ""} levam ${brl(P - r)}, ${Math.round((P - r) / P * 100)}% da venda.</span>`;
  };
  $("simV").oninput = pintar;
  $("simMp").onclick = (e) => { const b = e.target.closest("[data-mp]"); if (!b) return; mp = b.dataset.mp; [...$("simMp").children].forEach((k) => k.setAttribute("aria-pressed", k === b)); pintar(); };
  $("simD").onclick = (e) => { const b = e.target.closest("[data-p]"); if (b) { $("simV").value = b.dataset.p; pintar(); $("simV").focus(); } };
  const g = $("simG"), ir = (e) => { const q = g.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - q.left) / q.width)); $("simV").value = Math.round((MIN + f * (MAX - MIN)) * 100); pintar(); };
  g.onpointerdown = (e) => { g.setPointerCapture(e.pointerId); ir(e); }; g.onpointermove = (e) => { if (g.hasPointerCapture(e.pointerId)) ir(e); };
  pintar();
  const comparar = () => {
    const custo = Number($("cmpC").value), l = Number($("cmpL").value); $("cmpCt").textContent = brl(custo); $("cmpLt").textContent = `${l}%`;
    const R = { ...LP_R, custo }, rs = MP4.map((m) => { const P = TAXAS.precoPara(m, R, { tipo: "pct", v: l / 100 }); return P == null ? null : { m, ...TAXAS.calcular(m, TAXAS.ate99(P), R) }; }).filter(Boolean).sort((a, b) => a.P - b.P);
    $("cmp").innerHTML = rs.map((t) => `<div>${LOGO[t.m](44)}<span><b>${nomes[t.m]}</b><small>lucro de ${brl(t.lucro)}</small></span><strong>${brl(t.P)}</strong></div>`).join("");
  };
  $("cmpC").oninput = $("cmpL").oninput = comparar; comparar();
}

