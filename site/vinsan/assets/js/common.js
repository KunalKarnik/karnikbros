import { CONTACT } from "./config.js";
import { t, esc, mountLangSelect, applyStatic } from "./i18n.js";

export const BASE = "/vinsan";

export function initChrome() {
  const sel = document.getElementById("lang");
  if (sel) mountLangSelect(sel);
  applyStatic();
  const f = document.getElementById("footer");
  if (f) {
    const draw = () => (f.innerHTML = `<div class="wrap">
      <div class="cols">
        <div><strong>${t("foot.visit")}</strong>${CONTACT.name}<br>${esc(CONTACT.address)}</div>
        <div><strong>${t("foot.write")}</strong><a href="mailto:${CONTACT.email}">${CONTACT.email}</a>
          ${CONTACT.phone ? `<br><a href="tel:${CONTACT.phone.replace(/[^\d+]/g, "")}">${esc(CONTACT.phone)}</a>` : ""}</div>
      </div>
      <div class="credit"><span>© ${new Date().getFullYear()} ${CONTACT.name}</span><span>${t("foot.built")}</span></div>
    </div>`);
    draw();
    document.addEventListener("langchange", draw);
  }
}

// Default construction choices for a material's option list.
export function defaultChoices(product, material) {
  const ids = material?.options || [];
  return {
    lid: ids.includes("lid-nailed") ? "lid-nailed" : ids.find((o) => o === "lid-screwed" || o === "open-top") || null,
    entry: ids.includes("entry-2way") ? "entry-2way" : ids.includes("entry-4way") ? "entry-4way" : null,
    flags: ids.includes("skid-base") && /skid|heavy/i.test(product?.name?.en || "") ? ["skid-base"] : [],
  };
}

// Turns a product/material/choices + sizes into a 3D model spec.
export function specFor({ product, material, choices, L, B, H, loadH, stencil }) {
  const shape = product?.shape || "box";
  const flags = new Set(choices?.flags || []);
  const lid = choices?.lid === "lid-screwed" ? "screwed" : choices?.lid === "open-top" ? "open" : "nailed";
  const spec = {
    shape, L: +L, B: +B, H: +H, wood: material?.finish || "neutral",
    lid: shape === "crate" ? (flags.has("open-top") || choices?.lid === "open-top" ? "open" : "slats") : lid,
    skid: flags.has("skid-base"),
    entry: choices?.entry ? (choices.entry === "entry-4way" ? "4way" : "2way") : null,
    ht: flags.has("heat-treated"),
    stencil: flags.has("stencil") ? (stencil || "").trim() : "",
  };
  if (shape === "pallet") { spec.palletH = material?.sample?.H || 150; spec.loadH = +loadH || 0; spec.H = spec.palletH; }
  return spec;
}
