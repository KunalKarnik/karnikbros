// Product pages. The content of /products, each section page and each product page is built ahead
// of time (scripts/build-pages.mjs), so search engines read it. This script adds what needs a browser:
// the search box and search results (/products?q=…), photo galleries, the contact buttons, and
// forwarding of old addresses (/products?s=<section>#p-<product>).
import { CONTACT, mailto, whatsapp } from "./config.js";
import { t, esc, lang } from "./i18n.js";
import { initChrome } from "./common.js";
import { enrich } from "./extras.js";
import { mountNav } from "./nav.js";
import { buildIndex, search, mountSearch, searchBox } from "./search.js";
import { card } from "./cards.js";
import { U, GROUPS } from "./urls.js";
import { cover } from "./pack-art.js";

// Old addresses: /products?s=steel (and #p-ss-nameplate) now have their own pages.
const params = new URLSearchParams(location.search);
const old = params.get("s");
if (old && GROUPS.some((g) => g.id === old)) {
  const pid = location.hash.startsWith("#p-") ? location.hash.slice(3) : "";
  location.replace(pid ? U.product(lang(), pid) : U.section(lang(), old));
}

initChrome();
mountNav("products");
let cat = null, indexReady;
const ready = () => (indexReady ??= buildIndex(cat));
const main = document.getElementById("main");

function showPhoto(media, k) {
  const shots = media.querySelectorAll(".rphoto"), btns = media.querySelectorAll(".pthumbs button");
  k = (k + shots.length) % shots.length;
  shots.forEach((x, m) => x.classList.toggle("on", m === k));
  btns.forEach((b, m) => b.setAttribute("aria-pressed", String(m === k)));
  media.dataset.k = k;
}

async function renderResults(q) {
  await ready();
  const hits = search(q, 40);
  const prods = hits.filter((h) => h.type === "product").map((h) => cat.products.find((p) => p.id === h.id)).filter(Boolean);
  const readyDesigns = hits.filter((h) => h.type === "ready");
  const groups = hits.filter((h) => h.type === "group");
  const packs = hits.filter((h) => h.type === "pack");
  // Packs go first when a pack is the best match (e.g. "corporate gifts"), otherwise after the products.
  const packsFirst = hits[0]?.type === "pack";
  const packsHTML = packs.length ? `<section class="res-packs"><h2>${t("pk.eyebrow")}</h2><ul class="pk-grid">${packs.slice(0, 8).map((h) => `<li><a class="pk-card" href="${h.href}">${cover(h.pack)}
      <span class="pk-for">${esc(h.pack.for[lang()] || h.pack.for.en)}</span><strong>${esc(h.title())}</strong><span class="pk-go">${t("pk.build")} →</span></a></li>`).join("")}</ul></section>` : "";
  main.innerHTML = `
    <header class="phead"><p class="eyebrow">${t("prod.title")}</p><h1>${t("prod.results", { q: esc(q) })}</h1></header>
    ${readyDesigns.length || groups.length ? `<div class="chips-row">${readyDesigns.map((h) => `<a class="chip-link" href="${h.href}">${esc(h.title())} <small>${t("prod.readyDesigns")}</small></a>`).join("")}${groups.map((h) => `<a class="chip-link" href="${h.href}">${esc(h.title())} <small>${t("search.group")}</small></a>`).join("")}</div>` : ""}
    ${packsFirst ? packsHTML : ""}
    ${prods.length ? prods.map(card).join("") : packs.length ? "" : `<p class="pempty">${t("prod.noResults")}</p>`}
    ${packsFirst ? "" : packsHTML}`;
  document.title = `${q} · Karnik Brothers`;
  document.querySelector('meta[name="robots"]')?.remove();
  const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex"; document.head.append(m);
  mountPageSearch(q);
}

// The search box sits at the top of the page content.
function mountPageSearch(q) {
  main.querySelector(".page-search")?.remove();
  const holder = document.createElement("div");
  holder.className = "page-search";
  holder.innerHTML = searchBox("ps", q);
  main.prepend(holder);
  mountSearch(holder.querySelector("form"), ready);
}

function contact() {
  const el = document.getElementById("contact-btns"); if (!el) return;
  el.innerHTML = `
    <a class="btn primary" href="${mailto("Quotation request", "Hello Karnik Brothers,\n\nPlease find my drawing attached.\nMaterial:\nSize:\nQuantity:\n")}">${t("btn.email")} · ${CONTACT.email}</a>
    <a class="btn" href="${whatsapp("Hello Karnik Brothers, I'd like a quotation. I'll share my drawing here.")}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a>
    <a class="btn" href="tel:${CONTACT.mobile.replace(/\s/g, "")}">${t("btn.call")} · ${CONTACT.mobile}</a>`;
}
contact();
document.querySelector("#tabs [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });

const q = params.get("q")?.trim() || "";
fetch("/data/catalogue.json").then((r) => r.json()).then((c) => {
  cat = enrich(c);
  if (q) renderResults(q); else mountPageSearch("");
});

// Gallery: thumbnails, and swipe on phones.
main.addEventListener("click", (e) => {
  const b = e.target.closest(".pthumbs button"); if (!b) return;
  showPhoto(b.closest(".pmedia"), +b.dataset.k);
});
let sx = null;
main.addEventListener("touchstart", (e) => { sx = e.target.closest(".gal") ? e.touches[0].clientX : null; }, { passive: true });
main.addEventListener("touchend", (e) => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, media = e.target.closest(".pmedia"); sx = null;
  if (media && Math.abs(dx) > 40 && media.querySelector(".pthumbs")) showPhoto(media, (+media.dataset.k || 0) + (dx < 0 ? 1 : -1));
});
