// ---------- Landing: faixas, menu e animações ----------
const MQ1 = [["shopee","Vestido midi tule","Vendedor CNPJ",97.99],["ml","Tênis casual","Clássico · 1 kg",189.99,{peso:1}],["tiktok","Conjunto fitness","Sem programa de frete",79.99],["shein","Bolsa transversal","Comissão 18%",69.99,{shein:.18}],["shopee","Kit 3 camisetas","Vendedor CNPJ",119.99],["ml","Fone bluetooth","Premium",149.99,{ml:"premium",peso:.3}]];
const MQ2 = [["tiktok","Body canelado","Com frete (+6%)",59.99,{ttFrete:true}],["shopee","Luminária LED","Vendedor CPF",64.99,{shopee:"cpf"}],["ml","Pijama americano","Clássico",89.99],["shein","Vestido estampado","Comissão 20%",74.99],["tiktok","Shorts linho","Sem programa de frete",54.99],["shopee","Capinha de celular","Vendedor CNPJ",29.99]];
const mqCard = ([mp, nome, sub, p, x]) => { const t = TAXAS.calcular(mp, p, { custo: 0, peso: .5, shopee: "cnpj", ml: "classico", shein: .2, extras: 8, ...x }), w = (v) => (v / p * 100).toFixed(1); return `<div class="mc"><div class="mc-top">${LOGO[mp](34)}<div><b>${nome}</b><small>${NOMES[mp]} · ${sub}</small></div></div><div class="mc-p num">${brl(p)}<s>${brl(ate99(p * 1.3))}</s></div><div class="mc-bar"><i style="width:${w(t.comissao + t.fixa + t.frete)}%;background:#8d8576"></i><i style="width:${w(t.promo)}%;background:#e8a948"></i><i style="width:${w(t.recebe)}%;background:#3fbf7a"></i></div><div class="mc-f"><span>Recebe c/ cupom+oferta</span><b class="num">${brl(t.recebe)}</b></div></div>`; };
function montarLanding() {
  $("marq1").innerHTML = [...MQ1, ...MQ1].map(mqCard).join(""); $("marq2").innerHTML = [...MQ2, ...MQ2].map(mqCard).join("");
  const nav = $("nav"); addEventListener("scroll", () => nav.classList.toggle("sc", scrollY > 20), { passive: true });
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 }) : null;
  document.querySelectorAll(".reveal").forEach((el) => io ? io.observe(el) : el.classList.add("in"));
}

/* vídeo "Como funciona": só baixa/toca quando aparece na tela (11/11/2026) */
(() => { const v = document.getElementById("cfVideo"); if (!v) return;
  if (!("IntersectionObserver" in window)) { v.preload = "auto"; v.play().catch(() => {}); return; }
  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }), { threshold: .3 }).observe(v); })();
(() => { const v = document.getElementById("cfVideo"), b = document.getElementById("cfSom"); if (!v || !b) return;
  b.addEventListener("click", () => { v.muted = !v.muted; if (!v.muted) { v.currentTime = 0; v.play().catch(() => {}); }
    b.querySelector("span").textContent = v.muted ? "Ligar som" : "Desligar som"; b.setAttribute("aria-label", v.muted ? "Ligar o som" : "Desligar o som");
    document.getElementById("cfSomX").style.display = v.muted ? "" : "none"; }); })();
