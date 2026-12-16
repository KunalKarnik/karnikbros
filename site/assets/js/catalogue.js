import { CONTACT, mailto, whatsapp } from "./config.js";
import { t, pick, esc } from "./i18n.js";
import { art } from "./art.js";
import { initChrome } from "./common.js";

initChrome();

const root = document.getElementById("catalogue");
const dlg = document.getElementById("product");
const IMG = "/img/products/";
let data;

const SQCM = { sqcm: 1, sqin: 6.4516 };
const rupees = (n) => (Number.isInteger(n) ? n.toLocaleString("en-IN") : n.toFixed(2));
// Cheapest priced variant, comparing rates per sq cm.
const cheapest = (p) => p.variants.filter((v) => v.rate != null && SQCM[v.rateUnit])
  .reduce((a, v) => (!a || v.rate / SQCM[v.rateUnit] < a.rate / SQCM[a.rateUnit] ? v : a), null);
const tax = (v) => [v.hsn ? t("tax.hsn", { c: v.hsn }) : null, v.gst != null ? t("tax.gst", { r: v.gst }) : t("tax.gstTbc")].filter(Boolean).join(" · ");

function enquiryText(p, v) {
  return `Hello Karnik Brothers,\n\nI'd like a quotation for: ${p.name.en}${v ? ` (${v.name})` : ""}\nSize:\nQuantity:\n\n(I'll attach my drawing if I have one.)\n`;
}

function card(p) {
  const img = p.images[0];
  const c = p.designer ? cheapest(p) : null;
  const price = c ? t("card.fromRate", { p: rupees(c.rate), u: t("u." + c.rateUnit) }) : t("card.onRequest");
  return `<button class="card" data-id="${esc(p.id)}">
    <div class="ph">${img ? `<img src="${IMG}thumb/${esc(img)}" alt="" loading="lazy" decoding="async">` : art(p.variants[0].finish)}</div>
    <h3>${esc(pick(p.name))}</h3>
    <p class="note">${esc(pick(p.variants[0].note))}</p>
    <div class="meta"><span class="price">${price}</span><span class="go">${p.designer ? t("card.design") : t("card.enquire")} →</span></div>
  </button>`;
}

function render() {
  if (!data) return;
  root.innerHTML = data.families.map((f, i) => {
    const items = data.products.filter((p) => p.family === f.id);
    if (!items.length) return "";
    return `<section class="family" id="${f.id}">
      <div class="family-head"><span class="idx">0${i + 1}</span><h2>${esc(t("fam." + f.id))}</h2></div>
      <div class="grid">${items.map(card).join("")}</div>
    </section>`;
  }).join("");

  document.getElementById("contact-btns").innerHTML = `
    <a class="btn primary" href="${mailto("Quotation request", "Hello Karnik Brothers,\n\nPlease find my drawing attached.\nMaterial:\nSize:\nQuantity:\n")}">${t("btn.email")} · ${CONTACT.email}</a>
    <a class="btn" href="${whatsapp("Hello Karnik Brothers, I'd like a quotation. I'll share my drawing here.")}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a>
    <a class="btn" href="tel:${CONTACT.mobile.replace(/\s/g, "")}">${t("btn.call")} · ${CONTACT.mobile}</a>`;
}

function openProduct(id) {
  const p = data.products.find((x) => x.id === id);
  if (!p) return;
  const imgs = p.images.length ? p.images : [];
  const fam = data.families.find((f) => f.id === p.family);
  dlg.innerHTML = `
    <div class="pd">
      <div class="gallery">
        <div class="main">${imgs[0] ? `<img id="pd-main" src="${IMG}${esc(imgs[0])}" alt="${esc(pick(p.name))}">` : art(p.variants[0].finish)}</div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((im, i) =>
          `<button data-img="${esc(im)}" aria-current="${i === 0}"><img src="${IMG}thumb/${esc(im)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
      </div>
      <div class="info">
        <h2>${esc(pick(p.name))}</h2>
        <p class="fam">${esc(t("fam." + fam.id))}</p>
        <p class="pnote">${esc(pick(p.variants[0].note))}</p>
        <ul class="variants">${p.variants.map((v) => `<li>
          <div><strong>${esc(v.name)}</strong>${v.fixed && !v.name.includes(String(v.fixed.L)) ? `<span>${v.fixed.L} × ${v.fixed.B} mm</span>` : ""}${v.print && v.print !== "As specified" ? `<span>${esc(v.print)}</span>` : ""}<span class="tax">${esc(tax(v))}</span></div>
          <b>${v.rate != null ? t("card.rate", { p: rupees(v.rate), u: t("u." + v.rateUnit) }) : t("card.onRequest")}</b>
        </li>`).join("")}</ul>
        ${p.variants.some((v) => v.rate != null) ? `<p class="fine">${t("d.gst")}</p>` : ""}
        <div class="btn-row">
          ${p.designer ? `<a class="btn primary" href="/design?product=${encodeURIComponent(p.id)}">${t("card.design")}</a>` : ""}
          <a class="btn ${p.designer ? "" : "primary"}" href="${mailto(t("enq.subject", { p: p.name.en }), enquiryText(p))}">${t("btn.email")}</a>
          <a class="btn" href="${whatsapp(enquiryText(p))}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a>
        </div>
      </div>
    </div>
    <button class="close" aria-label="${t("o.close")}">×</button>`;
  dlg.showModal();
  history.replaceState(null, "", `#p=${encodeURIComponent(id)}`);
}

root.addEventListener("click", (e) => {
  const c = e.target.closest(".card");
  if (c) openProduct(c.dataset.id);
});
dlg.addEventListener("click", (e) => {
  if (e.target === dlg || e.target.closest(".close")) return dlg.close();
  const b = e.target.closest("[data-img]");
  if (b) {
    document.getElementById("pd-main").src = IMG + b.dataset.img;
    dlg.querySelectorAll("[data-img]").forEach((x) => x.setAttribute("aria-current", x === b));
  }
});
dlg.addEventListener("close", () => history.replaceState(null, "", location.pathname));

document.addEventListener("langchange", () => {
  render();
  if (dlg.open) openProduct(decodeURIComponent(location.hash.slice(3)));
});

fetch("/data/catalogue.json").then((r) => r.json()).then((d) => {
  data = d;
  render();
  const m = location.hash.match(/^#p=(.+)$/);
  if (m) openProduct(decodeURIComponent(m[1]));
}).catch(() => { root.innerHTML = `<p class="loading">Catalogue could not be loaded. Please refresh.</p>`; });
