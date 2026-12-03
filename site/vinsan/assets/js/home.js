import { CONTACT, mailto } from "./config.js";
import { t, pick, matName, esc, inr } from "./i18n.js";
import { initChrome, defaultChoices, specFor, BASE } from "./common.js";
import { build, draw } from "./model3d.js";

initChrome();
const root = document.getElementById("products");
const dlg = document.getElementById("product");
let data;

function paint(canvas, product, material, view = { yaw: -35, pitch: 24 }, opts = {}) {
  const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  if (!r.width) return;
  canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  const ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
  const s = material.sample;
  const spec = specFor({ product, material, choices: defaultChoices(product, material), L: s.L, B: s.B, H: s.H, loadH: product.shape === "pallet" ? 0 : 0 });
  draw(ctx, r.width, r.height, build(spec), view, { labels: opts.labels ?? false, pad: opts.pad ?? 18, fontPx: 12 });
}

function card(p) {
  const m = p.materials[0];
  const cheapest = p.materials.filter((x) => x.price != null).sort((a, b) => a.price - b.price)[0];
  return `<button class="card" data-id="${esc(p.id)}">
    <div class="ph">${p.images[0] ? `<img src="${BASE}/img/products/thumb/${esc(p.images[0])}" alt="" loading="lazy">` : `<canvas data-art="${esc(p.id)}" aria-hidden="true"></canvas>`}</div>
    <h3>${esc(pick(p.name))}</h3>
    <p class="note">${esc(pick(m.note))}</p>
    <div class="meta"><span>${cheapest ? t("card.sample", { p: inr(cheapest.price).slice(1) }) : t("card.onRequest")}</span><span class="go">${t("card.plan")} →</span></div>
  </button>`;
}

function render() {
  if (!data) return;
  const y = data.settings.sinceYear;
  document.getElementById("eyebrow").textContent = y ? t("hero.eyebrow", { year: y }) : t("hero.eyebrowNoYear");
  document.getElementById("since").textContent = y ? t("exp.since", { year: y }) : "";
  root.innerHTML = data.families.map((f, i) => {
    const items = data.products.filter((p) => p.family === f.id);
    if (!items.length) return "";
    return `<section class="family"><div class="family-head"><span class="idx">0${i + 1}</span><h2>${esc(t("fam." + f.id))}</h2></div>
      <div class="grid">${items.map(card).join("")}</div></section>`;
  }).join("");
  root.querySelectorAll("canvas[data-art]").forEach((c) => {
    const p = data.products.find((x) => x.id === c.dataset.art);
    paint(c, p, p.materials[0]);
  });
  document.getElementById("band-btns").innerHTML = `
    <a class="btn primary" href="${BASE}/plan">${t("cta.request")}</a>
    <a class="btn" href="${mailto("Packaging enquiry", "Hello Vinsan Packers,\n\nItem to pack:\nSize (L × B × H mm):\nWeight:\nQuantity:\nDestination:\n")}">${t("btn.email")} · ${CONTACT.email}</a>`;
  const hero = data.products.find((p) => p.shape === "crate") || data.products[0];
  if (hero) {
    const c = document.getElementById("hero-art");
    const m = hero.materials[0];
    const r = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    const ctx = c.getContext("2d"); ctx.scale(dpr, dpr);
    draw(ctx, r.width, r.height, build(specFor({ product: hero, material: m, choices: { ...defaultChoices(hero, m), flags: ["skid-base"] }, L: m.sample.L, B: m.sample.B, H: m.sample.H })),
      { yaw: -38, pitch: 22 }, { labels: true, pad: 64, fontPx: 13 });
  }
}

function openProduct(id) {
  const p = data.products.find((x) => x.id === id);
  if (!p) return;
  const m0 = p.materials[0];
  dlg.innerHTML = `<div class="pd">
      <div class="art">${p.images[0] ? `<img src="${BASE}/img/products/${esc(p.images[0])}" alt="">` : `<canvas id="pd-art" aria-hidden="true"></canvas>`}</div>
      <div class="info">
        <h2>${esc(pick(p.name))}</h2>
        <p class="fam">${esc(t("fam." + p.family))}</p>
        ${p.materials.map((m) => `<div class="mat"><strong><span>${esc(matName(m.name))}</span><span>${m.price != null ? `${inr(m.price)} <small style="font-weight:400;color:var(--muted)">/ ${t("p.perUnit")}</small>` : t("card.onRequest")}</span></strong>
          <p>${esc(pick(m.note))}</p>
          ${m.price != null ? `<p>${t("p.sampleLine", { size: `${m.sample.L} × ${m.sample.B} × ${m.sample.H} mm`, basis: t("basis." + m.sample.basis), qty: m.sample.qty })}. ${t("p.gst")}</p>` : ""}</div>`).join("")}
        <div class="btn-row">
          <a class="btn primary" href="${BASE}/plan?product=${encodeURIComponent(p.id)}">${t("card.planFull")}</a>
          <a class="btn" href="${mailto(`Enquiry: ${p.name.en}`, `Hello Vinsan Packers,\n\nI'd like a quotation for: ${p.name.en}\nItem to pack:\nSize (L × B × H mm):\nWeight:\nQuantity:\n`)}">${t("btn.email")}</a>
        </div>
      </div>
    </div>
    <button class="close" aria-label="${t("close")}">×</button>`;
  dlg.showModal();
  const c = document.getElementById("pd-art");
  if (c) paint(c, p, m0, { yaw: -35, pitch: 24 }, { labels: true, pad: 60 });
}

root.addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) openProduct(c.dataset.id); });
dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".close")) dlg.close(); });
document.addEventListener("langchange", render);
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 150); });

fetch(`${BASE}/data/catalogue.json`).then((r) => r.json()).then(async (d) => {
  data = d;
  await document.fonts.load("600 13px Mukta").catch(() => {});
  render();
}).catch(() => { root.innerHTML = `<p class="loading">Catalogue could not be loaded. Please refresh.</p>`; });
