// Page addresses, shared by the browser scripts and the page builder (scripts/build-pages.mjs).
// English has no prefix; Hindi and Marathi live under /hi and /mr.
import { SIGNS, MORE } from "./signs.js";

export const SITE_LANGS = ["en", "hi", "mr"];
export const SECTION_SLUG = {
  metallic: "metallic-labels", aluminium: "aluminium-nameplates-labels", steel: "stainless-steel-nameplates",
  polycarbonate: "polycarbonate-labels-overlays", vinyl: "vinyl-stickers-printing", glow: "glow-in-the-dark-safety-signage",
  diagrams: "evacuation-plans-mimic-diagrams", signboards: "led-signage-display-boards", acrylics: "acrylic-signs-letters-stands",
  more: "safety-tapes-flags-more",
};
export const PRODUCT_SLUG = {
  "ss-nameplate": "stainless-steel-nameplate", "polycarbonate-reverse-print": "reverse-printed-polycarbonate-overlay",
  "vinyl-uv": "uv-vinyl-printing", "vinyl-eco-solvent": "eco-solvent-vinyl-printing", "glow-in-dark-label": "glow-in-the-dark-signs",
  "radium-print": "radium-reflective-signs", "mimic-diagram": "process-flow-mimic-diagrams", "utility-color-codes": "pipeline-colour-code-charts",
  "facility-boards": "visitor-emergency-boards", "hazard-ppe-signs": "danger-ppe-safety-signs", "outdoor-led-sign": "outdoor-led-signage", "sky-sign": "sky-signs-rooftop-signage",
  "write-protect": "tamper-proof-stickers",
};
export const GROUPS = [...SIGNS, MORE];
export const signOf = (pid) => SIGNS.find((s) => s.products.includes(pid)) || MORE;
export const sectionBySlug = (slug) => GROUPS.find((g) => SECTION_SLUG[g.id] === slug) || null;
const pre = (l) => (l === "en" ? "" : "/" + l);
export const U = {
  home: (l) => (l === "en" ? "/" : `/${l}/`),
  products: (l) => pre(l) + "/products",
  section: (l, sid) => `${pre(l)}/products/${SECTION_SLUG[sid] || sid}`,
  product: (l, pid) => `${U.section(l, signOf(pid).id)}/${PRODUCT_SLUG[pid] || pid}`,
  packs: (l) => pre(l) + "/packs",
  pack: (l, id) => `${pre(l)}/packs/${id}`,
  design: (l, q = "") => `${pre(l)}/design${q}`,
};
// The same page in another language (swaps the /hi or /mr prefix).
export function inLang(l, path = location.pathname + location.search + location.hash) {
  const rest = path.replace(/^\/(hi|mr)(?=\/|$|\?|#)/, "") || "/";
  return l === "en" ? rest : `/${l}${rest === "/" ? "/" : rest}`;
}
