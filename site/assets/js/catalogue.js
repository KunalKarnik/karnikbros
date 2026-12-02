import { CONTACT, mailto, whatsapp } from "./config.js";
import { t, pick, material, esc, inr } from "./i18n.js";
import { initChrome } from "./common.js";

initChrome();

const root = document.getElementById("catalogue");
const dlg = document.getElementById("product");
const IMG = "/img/products/";
let data;

const minPrice = (p) => {
  const priced = p.materials.filter((m) => m.price != null);
  return priced.length ? priced.reduce((a, m) => (m.price < a.price ? m : a)) : null;
};
const sizeOf = (s) => `${s.L} × ${s.B} × ${s.T} mm`;

function enquiryText(p) {
  return `Hello Karnik Brothers,\n\nI'd like a quotation for: ${p.name.en}\nMaterial:\nSize:\nQuantity:\n\n(I'll attach my drawing if I have one.)\n`;
}

function card(p) {
  const img = p.images[0];
  const cheapest = p.designer ? minPrice(p) : null;
  const price = cheapest ? t("card.from", { p: inr(cheapest.price).slice(1) }) : t("card.onRequest");
  return `<button class="card" data-id="${esc(p.id)}">
    <div class="ph">${img ? `<img src="${IMG}thumb/${esc(img)}" alt="" loading="lazy" decoding="async">` : ""}</div>
    <h3>${esc(pick(p.name))}</h3>
    <p class="note">${esc(pick(p.materials[0].note))}</p>
    <div class="meta"><span class="price">${price}</span><span class="go">${p.designer ? t("card.design") : t("card.view")} →</span></div>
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
        <div class="main">${imgs[0] ? `<img id="pd-main" src="${IMG}${esc(imgs[0])}" alt="${esc(pick(p.name))}">` : ""}</div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((im, i) =>
          `<button data-img="${esc(im)}" aria-current="${i === 0}"><img src="${IMG}thumb/${esc(im)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
      </div>
      <div class="info">
        <h2>${esc(pick(p.name))}</h2>
        <p class="fam">${esc(t("fam." + fam.id))}</p>
        ${p.materials.map((m) => `<div class="mat">
          <strong><span>${esc(material(m.name))}</span>${p.designer ? `<span>${m.price != null ? inr(m.price) : t("card.onRequest")}</span>` : ""}</strong>
          <p>${esc(pick(m.note))}</p>
          ${p.designer && m.price != null ? `<p>${t("card.sample", { size: sizeOf(m.sample) })}. ${t("d.gst")}</p>` : ""}
        </div>`).join("")}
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
