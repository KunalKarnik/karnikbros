// Product search: products, product groups (signs) and ready designs, in English, Hindi and Marathi.
// Used by the search box on the home page and on the Products page.
import { t, pick, esc, lang } from "./i18n.js";
import { U } from "./urls.js";
import { SIGNS, MORE } from "./signs.js";

const L = { en: 0, hi: 1, mr: 2 };
const tr = (arr) => arr[L[lang()]] || arr[0];
const norm = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();

// Everyday words people type, mapped to words in the catalogue.
const SYNONYMS = {
  ss: "stainless steel", steel: "stainless", sticker: "vinyl sticker", stickers: "vinyl sticker", radium: "radium reflective",
  reflective: "radium reflective", glow: "glow dark photoluminescent", dark: "glow", tag: "label nameplate tag", tags: "label nameplate tag",
  plate: "nameplate label", board: "sign board", boards: "sign board", signboard: "sign board", aluminum: "aluminium",
  anodized: "anodised aluminium", anodised: "aluminium", alu: "aluminium", pc: "polycarbonate", overlay: "polycarbonate overlay",
  membrane: "polycarbonate overlay", facia: "polycarbonate", fascia: "polycarbonate", led: "led light", frame: "frame clip",
  flex: "banner flex", flag: "flag banner", tape: "tape floor", qr: "label", barcode: "label", engraved: "etched", etching: "etched",
  mimic: "mimic diagram", ppe: "ppe safety", danger: "danger hazard", exit: "exit glow", fire: "fire glow safety",
  metal: "metallic aluminium stainless", silver: "metallic silver", magnet: "magnet", stand: "stand",
};
// Ready designs in the designer (template id -> product it opens with).
const READY = [
  { id: "calibration", product: "metallic-label", words: "calibration calibrated label status" },
  { id: "maintenance", product: "metallic-label", words: "maintenance preventive under maintenance status label" },
  { id: "equipment-id", product: "ss-nameplate", words: "equipment machine id identification tag nameplate process" },
  { id: "status-board", product: "aluminium-nameplate", words: "status board equipment cleaned in use" },
  { id: "batch-status", product: "metallic-label", words: "batch status label product" },
  { id: "room", product: "vinyl-uv", words: "room name label door sign" },
  { id: "nameplate", product: "metallic-label", words: "simple nameplate name plate" },
];

let index = null, templates = null;
export async function buildIndex(cat) {
  if (!templates) templates = (await import("./designer/templates.js")).TEMPLATES;
  const signOf = (pid) => SIGNS.find((s) => s.products.includes(pid)) || MORE;
  index = [];
  for (const p of cat.products) {
    const sg = signOf(p.id);
    const v = p.variants;
    index.push({
      type: "product", id: p.id, sign: sg, designer: p.designer,
      title: () => pick(p.name), sub: () => tr(sg.name),
      href: U.product(lang(), p.id),
      name: norm([p.name.en, p.name.hi, p.name.mr].join(" ")),
      text: norm([v.map((x) => [x.name, x.print, x.hsn, x.note?.en, x.note?.hi, x.note?.mr].join(" ")).join(" "), sg.name.join(" "), p.family,
        // fixing and finishing options offered for this product (magnet, stand, chain, ACP…)
        cat.options.filter((o) => o.appliesTo.includes(p.id)).map((o) => [o.name.en, o.name.hi, o.name.mr].join(" ")).join(" ")].join(" ")),
    });
  }
  for (const sg of [...SIGNS, MORE]) {
    index.push({ type: "group", id: sg.id, title: () => tr(sg.name), sub: () => t("search.group"), href: U.section(lang(), sg.id),
      name: norm(sg.name.join(" ")), text: norm(sg.line.join(" ")) });
  }
  for (const r of READY) {
    const tpl = templates.find((x) => x.id === r.id);
    if (!tpl || !cat.products.some((p) => p.id === r.product)) continue;
    index.push({ type: "ready", id: r.id, designer: true, title: () => tpl.name[L[lang()]] || tpl.name[0], sub: () => t("search.ready"),
      href: U.design(lang(), `?product=${r.product}&template=${r.id}`), name: norm(tpl.name.join(" ")), text: norm(r.words) });
  }
  return index;
}

export function search(q, limit = 8) {
  if (!index) return [];
  const raw = norm(q);
  if (!raw) return [];
  const words = raw.split(" ").filter(Boolean);
  // each typed word may match itself or one of its everyday meanings
  const alts = words.map((w) => [w, ...(SYNONYMS[w] ? norm(SYNONYMS[w]).split(" ") : [])]);
  const out = [];
  for (const it of index) {
    let score = 0, all = true;
    for (const opts of alts) {
      let best = 0;
      for (const w of opts) {
        const isSelf = w === opts[0], k = isSelf ? 1 : 0.6;
        if (it.name.split(" ").some((x) => x.startsWith(w))) best = Math.max(best, 6 * k);
        else if (it.name.includes(w)) best = Math.max(best, 4 * k);
        else if (w.length > 2 && it.text.includes(w)) best = Math.max(best, 2 * k);
      }
      if (!best) all = false;
      score += best;
    }
    if (!score) continue;
    if (all) score += 5;
    if (it.type === "group") score -= 1;
    out.push({ it, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.it);
}

// A search box with a drop-down list of results. Enter with nothing picked opens the full results page.
export function mountSearch(form, getReady) {
  const input = form.querySelector("input"), list = form.querySelector(".results");
  let items = [], active = -1;
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); active = -1; };
  const draw = async () => {
    await getReady();
    const q = input.value.trim();
    items = search(q, 7);
    if (!q) return close();
    list.innerHTML = (items.length ? items.map((it, i) => `<li role="option" id="sr-${i}" aria-selected="${i === active}">
        <a href="${it.href}"><span class="ico ico-${it.type}" aria-hidden="true"></span><span class="t">${esc(it.title())}<small>${esc(it.sub())}</small></span>${it.designer ? `<span class="tag">${t("search.designable")}</span>` : ""}</a></li>`).join("")
      : `<li class="none">${t("search.none")}</li>`) +
      `<li class="all"><a href="${U.products(lang())}?q=${encodeURIComponent(q)}">${t("search.all", { q: esc(q) })} →</a></li>`;
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };
  input.addEventListener("input", () => { active = -1; draw(); });
  input.addEventListener("focus", () => { if (input.value.trim()) draw(); });
  input.addEventListener("keydown", (ev) => {
    if (list.hidden) return;
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      active = Math.max(-1, Math.min(items.length - 1, active + (ev.key === "ArrowDown" ? 1 : -1)));
      list.querySelectorAll('[role="option"]').forEach((li, i) => li.setAttribute("aria-selected", i === active));
      input.setAttribute("aria-activedescendant", active >= 0 ? `sr-${active}` : "");
    } else if (ev.key === "Escape") close();
  });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const q = input.value.trim();
    if (active >= 0 && items[active]) location.href = items[active].href;
    else if (q) location.href = `${U.products(lang())}?q=${encodeURIComponent(q)}`;
  });
  document.addEventListener("click", (ev) => { if (!form.contains(ev.target)) close(); });
  document.addEventListener("langchange", () => { if (!list.hidden) draw(); });
}

// Search box markup (the same on the home page and the Products page).
export const searchBox = (id, value = "") => `
  <form class="search" role="search" id="${id}" autocomplete="off">
    <label class="sr-only" for="${id}-q">${t("search.label")}</label>
    <svg class="mag" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
    <input id="${id}-q" type="search" value="${esc(value)}" placeholder="${esc(t("search.placeholder"))}" role="combobox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list" enterkeyhint="search">
    <button type="submit" class="go">${t("search.go")}</button>
    <ul class="results" id="${id}-list" role="listbox" hidden></ul>
  </form>`;
