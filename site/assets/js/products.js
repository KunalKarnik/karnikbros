// Products page: one sign (product group) at a time, one product per card.
// /products?s=<sign id>   (no s = the first sign)
import { CONTACT, mailto, whatsapp } from "./config.js";
import { t, pick, esc, lang } from "./i18n.js";
import { initChrome } from "./common.js";
import { SIGNS, MORE, productsFor } from "./signs.js";
import { art } from "./art.js";
import { mountNav } from "./nav.js";
import { buildIndex, search, mountSearch, searchBox } from "./search.js";

initChrome();
mountNav("products");
const L = { en: 0, hi: 1, mr: 2 };
const tr = (arr) => arr[L[lang()]] || arr[0];
const GROUPS = [...SIGNS, MORE];
const SQCM = { sqcm: 1, sqin: 6.4516 };
const rupees = (n) => (Number.isInteger(n) ? n.toLocaleString("en-IN") : n.toFixed(2));
const tax = (v) => [v.hsn ? t("tax.hsn", { c: v.hsn }) : null, v.gst != null ? t("tax.gst", { r: v.gst }) : t("tax.gstTbc")].filter(Boolean).join(" · ");
const cheapest = (p) => p.variants.filter((v) => v.rate != null && SQCM[v.rateUnit])
  .reduce((a, v) => (!a || v.rate / SQCM[v.rateUnit] < a.rate / SQCM[a.rateUnit] ? v : a), null);
let cat = null;

const params = () => new URLSearchParams(location.search);
const current = () => GROUPS.find((g) => g.id === params().get("s")) || GROUPS[0];
let indexReady;
const ready = () => (indexReady ??= buildIndex(cat));

function card(p, i) {
  const img = p.images[0], c = p.designer ? cheapest(p) : null;
  const enquiry = `Hello Karnik Brothers,\n\nI'd like a quotation for: ${p.name.en}\nSize:\nQuantity:\n\n(I'll attach my drawing if I have one.)\n`;
  const variants = p.variants.length > 1 || p.variants[0].rate != null;
  return `<article class="pcard${i % 2 ? " flip" : ""}" id="p-${esc(p.id)}">
    <div class="pimg">${img ? `<img src="/img/products/${esc(img)}" alt="${esc(pick(p.name))}" loading="${i ? "lazy" : "eager"}" decoding="async">` : art(p.variants[0].finish)}</div>
    <div class="ptext">
      <h2>${esc(pick(p.name))}</h2>
      <p class="pnote">${esc(pick(p.variants[0].note))}</p>
      ${c ? `<p class="pprice">${t("card.fromRate", { p: rupees(c.rate), u: t("u." + c.rateUnit) })} <span>${t("d.gst")}</span></p>` : `<p class="pprice">${t("card.onRequest")}</p>`}
      ${variants ? `<details class="pvars"><summary>${t("prod.types")}</summary><ul>${p.variants.map((v) => `<li><span>${esc(v.name)}<small>${esc(tax(v))}</small></span><b>${v.rate != null ? t("card.rate", { p: rupees(v.rate), u: t("u." + v.rateUnit) }) : t("card.onRequest")}</b></li>`).join("")}</ul></details>` : `<p class="ptax">${esc(tax(p.variants[0]))}</p>`}
      <div class="btn-row">
        ${p.designer ? `<a class="btn primary" href="/design?product=${encodeURIComponent(p.id)}">${t("prod.design")} →</a>` : ""}
        <a class="btn${p.designer ? "" : " primary"}" href="${mailto(t("enq.subject", { p: p.name.en }), enquiry)}">${t("card.enquire")}</a>
        <a class="btn ghost" href="${whatsapp(`Hello Karnik Brothers, I'd like a quotation for: ${p.name.en}`)}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a>
      </div>
    </div>
  </article>`;
}

async function render() {
  if (!cat) return;
  const q = params().get("q")?.trim() || "";
  const g = current(), i = GROUPS.indexOf(g), next = GROUPS[(i + 1) % GROUPS.length];
  document.getElementById("tabs").innerHTML = `<div class="wrap">${GROUPS.map((x) => `<a href="/products?s=${x.id}"${x === g && !q ? ' aria-current="page"' : ""}>${esc(tr(x.name))}</a>`).join("")}</div>`;
  if (q) return renderResults(q);
  const list = productsFor(g, cat.products);
  document.getElementById("main").innerHTML = `
    <header class="phead"><p class="eyebrow">${i < SIGNS.length ? String(i + 1).padStart(2, "0") + " · " : ""}${t("prod.title")}</p>
      <h1>${esc(tr(g.name))}</h1><p>${esc(tr(g.line))}</p></header>
    ${list.map(card).join("")}
    <a class="pnext" href="/products?s=${next.id}"><span>${t("prod.next")}</span><strong>${esc(tr(next.name))} →</strong></a>`;
  document.title = `${tr(g.name)} · Karnik Brothers`;
  document.querySelector("#tabs [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  mountPageSearch("");
  // Opened from search: bring that product's card into view.
  if (location.hash.startsWith("#p-")) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
}

async function renderResults(q) {
  await ready();
  const hits = search(q, 40);
  const prods = hits.filter((h) => h.type === "product").map((h) => cat.products.find((p) => p.id === h.id)).filter(Boolean);
  const readyDesigns = hits.filter((h) => h.type === "ready");
  const groups = hits.filter((h) => h.type === "group");
  document.getElementById("main").innerHTML = `
    <header class="phead"><p class="eyebrow">${t("prod.title")}</p><h1>${t("prod.results", { q: esc(q) })}</h1></header>
    ${readyDesigns.length || groups.length ? `<div class="chips-row">${readyDesigns.map((h) => `<a class="chip-link" href="${h.href}">${esc(h.title())} <small>${t("prod.readyDesigns")}</small></a>`).join("")}${groups.map((h) => `<a class="chip-link" href="${h.href}">${esc(h.title())} <small>${t("search.group")}</small></a>`).join("")}</div>` : ""}
    ${prods.length ? prods.map(card).join("") : `<p class="pempty">${t("prod.noResults")}</p>`}`;
  document.title = `${q} · Karnik Brothers`;
  mountPageSearch(q);
}

// The search box sits at the top of the page content.
function mountPageSearch(q) {
  const main = document.getElementById("main");
  const holder = document.createElement("div");
  holder.className = "page-search";
  holder.innerHTML = searchBox("ps", q);
  main.prepend(holder);
  mountSearch(holder.querySelector("form"), ready);
}

function contact() {
  document.getElementById("contact-btns").innerHTML = `
    <a class="btn primary" href="${mailto("Quotation request", "Hello Karnik Brothers,\n\nPlease find my drawing attached.\nMaterial:\nSize:\nQuantity:\n")}">${t("btn.email")} · ${CONTACT.email}</a>
    <a class="btn" href="${whatsapp("Hello Karnik Brothers, I'd like a quotation. I'll share my drawing here.")}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a>
    <a class="btn" href="tel:${CONTACT.mobile.replace(/\s/g, "")}">${t("btn.call")} · ${CONTACT.mobile}</a>`;
}

// Tabs switch groups without a full reload.
document.addEventListener("click", (ev) => {
  const a = ev.target.closest('a[href^="/products?s="]:not([href*="#"])');
  if (!a || ev.metaKey || ev.ctrlKey) return;
  ev.preventDefault();
  history.pushState(null, "", a.getAttribute("href"));
  render(); scrollTo({ top: 0 });
});
addEventListener("popstate", render);
document.addEventListener("langchange", () => { render(); contact(); });
contact();
fetch("/data/catalogue.json").then((r) => r.json()).then((c) => { cat = c; render(); });
