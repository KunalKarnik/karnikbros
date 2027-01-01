// A product card (used on section pages, in search results, and by the page builder in Node).
import { t, pick, esc, lang } from "./i18n.js";
import { mailto, whatsapp } from "./config.js";
import { photo } from "./extras.js";
import { art } from "./art.js";
import { U } from "./urls.js";

export const SQCM = { sqcm: 1, sqin: 6.4516 };
export const rupees = (n) => (Number.isInteger(n) ? n.toLocaleString("en-IN") : n.toFixed(2));
export const tax = (v) => [v.hsn ? t("tax.hsn", { c: v.hsn }) : null, v.gst != null ? t("tax.gst", { r: v.gst }) : t("tax.gstTbc")].filter(Boolean).join(" · ");
export const cheapest = (p) => p.variants.filter((v) => v.rate != null && SQCM[v.rateUnit])
  .reduce((a, v) => (!a || v.rate / SQCM[v.rateUnit] < a.rate / SQCM[a.rateUnit] ? v : a), null);

// Real photos: shown whole, one at a time; small thumbnails below switch between them.
export function gallery(p, alt, i) {
  const n = p.images.length;
  return `<div class="pmedia"><div class="pimg gal">${p.images.map((f, k) =>
      photo(esc(f), n > 1 ? `${alt} (${k + 1}/${n})` : alt, { eager: !i && !k, cls: k ? "" : "on" })).join("")}</div>
    ${n > 1 ? `<div class="pthumbs" role="group" aria-label="${alt}">${p.images.map((f, k) =>
      `<button type="button" data-k="${k}" aria-pressed="${!k}" aria-label="${alt} ${k + 1}/${n}"><img src="/img/products/thumb/${esc(f)}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>` : ""}</div>`;
}

export function card(p, i) {
  const img = p.images[0], c = p.designer ? cheapest(p) : null, alt = esc(pick(p.name));
  const enquiry = `Hello Karnik Brothers,\n\nI'd like a quotation for: ${p.name.en}\nSize:\nQuantity:\n\n(I'll attach my drawing if I have one.)\n`;
  const variants = p.variants.length > 1 || p.variants[0].rate != null;
  return `<article class="pcard${i % 2 ? " flip" : ""}" id="p-${esc(p.id)}">
    ${p.real ? gallery(p, alt, i) : `<div class="pmedia"><div class="pimg">${img ? `<img src="/img/products/${esc(img)}" alt="${alt}" loading="${i ? "lazy" : "eager"}" decoding="async">` : art(p.variants[0].finish)}</div></div>`}
    <div class="ptext">
      <h2><a class="plink" href="${U.product(lang(), p.id)}">${esc(pick(p.name))}</a></h2>
      <p class="pnote">${esc(pick(p.variants[0].note))}</p>
      ${c ? `<p class="pprice">${t("card.fromRate", { p: rupees(c.rate), u: t("u." + c.rateUnit) })} <span>${t("d.gst")}</span></p>` : `<p class="pprice">${t("card.onRequest")}</p>`}
      ${variants ? `<details class="pvars"><summary>${t("prod.types")}</summary><ul>${p.variants.map((v) => `<li><span>${esc(v.name)}<small>${esc(tax(v))}</small></span><b>${v.rate != null ? t("card.rate", { p: rupees(v.rate), u: t("u." + v.rateUnit) }) : t("card.onRequest")}</b></li>`).join("")}</ul></details>` : `<p class="ptax">${esc(tax(p.variants[0]))}</p>`}
      <div class="btn-row">
        ${p.designer ? `<a class="btn primary" href="${U.design(lang(), `?product=${encodeURIComponent(p.id)}`)}">${t("prod.design")} →</a>` : ""}
        <a class="btn${p.designer ? "" : " primary"}" href="${mailto(t("enq.subject", { p: p.name.en }), enquiry)}">${t("card.enquire")}</a>
        <a class="btn ghost" href="${whatsapp(`Hello Karnik Brothers, I'd like a quotation for: ${p.name.en}`)}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a>
      </div>
    </div>
  </article>`;
}

