// Shared plate geometry, finishes, text measurement, layout checks and pricing.
export const FONTS = {
  plex: { name: "IBM Plex Sans", css: "'IBM Plex Sans','IBM Plex Sans Devanagari',sans-serif" },
  mukta: { name: "Mukta", css: "'Mukta',sans-serif" },
  rajdhani: { name: "Rajdhani", css: "'Rajdhani',sans-serif" },
  teko: { name: "Teko", css: "'Teko',sans-serif" },
  // Commercial fonts: drawn on screen with free look-alikes that have the same letter widths;
  // the production SVG names the real font, which is installed on the CorelDRAW PC.
  calibri: { name: "Calibri", css: "'Carlito','Mukta',sans-serif", extra: true },
  times: { name: "Times New Roman", css: "'Tinos','Mukta',serif", extra: true },
  arialn: { name: "Arial Narrow", css: "'Liberation Sans Narrow','Mukta',sans-serif", extra: true },
  swiss: { name: "Switzerland", css: "'Arimo','Mukta',sans-serif", extra: true },
  zurich: { name: "Zurich Cn BT", css: "'Archivo Narrow','Mukta',sans-serif", extra: true },
};
// Make sure the fonts a design uses are loaded (the extra fonts load on demand).
export function loadFonts(elements) {
  const want = new Set();
  for (const e of elements) if (e.type === "text") want.add(`${e.bold ? 700 : 400} 16px ${(FONTS[e.font] || FONTS.plex).css}`);
  return Promise.allSettled([...want].map((f) => document.fonts.load(f, "Aaक")));
}

// Plate looks. `base` is the colour used when an item is set to "Plate (no ink)".
// `gloss` adds a sheen; `edge` is the colour of the plate's cut edge in the side views.
export const FINISHES = {
  metallic_bs: { label: "Satin silver metallic", stops: ["#eceef0", "#cdd1d5", "#e6e8eb", "#c4c9ce"], base: "#dcdfe2", brushed: 0.04, edge: "#9aa0a6" },
  sublimation_aluminium: { label: "White-coated aluminium", stops: ["#ffffff", "#f1f2f3", "#fbfbfb"], base: "#ffffff", brushed: 0, gloss: 0.35, edge: "#b9bec4" },
  polycarbonate_reverse: { label: "Clear polycarbonate, reverse printed", stops: ["#fdfdfd", "#f2f3f4"], base: "#fafafa", brushed: 0, gloss: 0.5, edge: "#c9d6dd" },
  metallic_foil: { label: "Metallic foil", stops: ["#f5f6f7", "#bfc5cb", "#eef0f2", "#b5bbc1"], base: "#e3e6e9", brushed: 0.02, edge: "#a7adb3" },
  vinyl_print: { label: "Printed vinyl", stops: ["#ffffff", "#f6f6f6"], base: "#ffffff", brushed: 0, edge: "#d6d6d6" },
  glow_photoluminescent: { label: "Photoluminescent", stops: ["#eef6d2", "#dcedb0", "#e6f2c2", "#d2e7a2"], base: "#e2f0b8", brushed: 0, edge: "#bcd38a",
    dark: { stops: ["#2f4a1c", "#203a12", "#2a4518", "#1c3410"], glow: "#b9f36a" } },
  transparency_film: { label: "Transparency film", stops: ["#f3f7f9", "#e3ecf1", "#f0f5f8"], base: "#eef3f6", brushed: 0, gloss: 0.4, edge: "#c3d3dc" },
  polycarbonate_print: { label: "Matt polycarbonate", stops: ["#f7f7f5", "#efefec"], base: "#f3f3f1", brushed: 0, edge: "#cfcfca" },
  stainless_etched: { label: "Brushed stainless steel", stops: ["#e3e5e7", "#b8bdc3", "#dcdfe2", "#aeb4ba"], base: "#cdd1d5", brushed: 0.12, edge: "#8d949b" },
  aluminium_etched: { label: "Aluminium", stops: ["#eef0f2", "#d3d7dc", "#e9ecef", "#c9ced4"], base: "#dfe2e6", brushed: 0.06, edge: "#9ca3aa" },
  reflective_print: { label: "Reflective sheeting", stops: ["#ffffff", "#eef1f4", "#ffffff", "#e9edf1"], base: "#ffffff", brushed: 0, gloss: 0.25, edge: "#d0d5da" },
  print_board: { label: "Printed board", stops: ["#ffffff", "#f7f7f7"], base: "#ffffff", brushed: 0, edge: "#d6d6d6" },
};

export const SAFE_MARGIN = 1.5;   // mm from the plate edge
export const HOLE_CLEAR = 1.5;    // mm clearance around a hole

let _ctx;
const ctx = () => (_ctx ||= document.createElement("canvas").getContext("2d"));

export function measureText(el) {
  const c = ctx();
  c.font = `${el.bold ? 700 : 400} 100px ${FONTS[el.font]?.css || FONTS.plex.css}`;
  c.textAlign = el.align === "middle" ? "center" : el.align === "end" ? "right" : "left";
  c.textBaseline = "alphabetic";
  const m = c.measureText(el.text || " ");
  const k = el.size / 100;
  return {
    x0: el.x - m.actualBoundingBoxLeft * k, x1: el.x + m.actualBoundingBoxRight * k,
    y0: el.y - m.actualBoundingBoxAscent * k, y1: el.y + m.actualBoundingBoxDescent * k,
  };
}

export function bbox(el) {
  switch (el.type) {
    case "text": return measureText(el);
    case "rect": case "logo": return { x0: el.x, y0: el.y, x1: el.x + el.w, y1: el.y + el.h };
    case "line": {
      const h = el.sw / 2;
      return { x0: Math.min(el.x1, el.x2) - h, x1: Math.max(el.x1, el.x2) + h, y0: Math.min(el.y1, el.y2) - h, y1: Math.max(el.y1, el.y2) + h };
    }
  }
}

// Hole positions. s._holes (2 or 4) comes from the chosen mounting option; s._chain adds two top holes.
export function holes(s) {
  const r = s.holeD / 2, i = s.holeInset, out = [];
  if (s._holes === 2) out.push([i, s.B / 2], [s.L - i, s.B / 2]);
  if (s._holes === 4) out.push([i, i], [s.L - i, i], [i, s.B - i], [s.L - i, s.B - i]);
  if (s._chain && s._holes !== 4) out.push([i, i], [s.L - i, i]);
  return out.map(([x, y]) => ({ x, y, r }));
}

// Is point inside the (possibly rounded) plate shrunk by margin m?
function insidePlate(x, y, s, m) {
  if (x < m || y < m || x > s.L - m || y > s.B - m) return false;
  const r = Math.max(0, s.corner - m);
  if (!r) return true;
  const cx = x < m + r ? m + r : x > s.L - m - r ? s.L - m - r : x;
  const cy = y < m + r ? m + r : y > s.B - m - r ? s.B - m - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

export function itemName(el, t) {
  if (el.type === "text") return (el.text || "").slice(0, 28) || t("d.text");
  if (el.type === "logo") return `${t("d.logo")} · ${(el.file?.name || "").replace(/\.[a-z]+$/i, "").slice(0, 18)}`;
  if (el.type === "line") return t("d.addLine").replace("+ ", "");
  return el.fill ? t("d.addBar").replace("+ ", "") : t("d.addBox").replace("+ ", "");
}

// Returns [{ id, kind: 'edge' | 'hole' }]
export function checkLayout(s) {
  const out = [], hs = holes(s);
  for (const el of s.elements) {
    const b = bbox(el);
    if (!b) continue;
    const corners = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]];
    if (corners.some(([x, y]) => !insidePlate(x, y, s, SAFE_MARGIN))) out.push({ id: el.id, kind: "edge" });
    else if (hs.some((h) => {
      const nx = Math.max(b.x0, Math.min(h.x, b.x1)), ny = Math.max(b.y0, Math.min(h.y, b.y1));
      if (el.type === "rect" && !el.fill) {
        // Outline boxes only clash if their outline passes near the hole.
        const inside = h.x > b.x0 + el.sw && h.x < b.x1 - el.sw && h.y > b.y0 + el.sw && h.y < b.y1 - el.sw;
        const d = Math.min(Math.abs(h.x - b.x0), Math.abs(h.x - b.x1), Math.abs(h.y - b.y0), Math.abs(h.y - b.y1));
        if (inside) return d < h.r + HOLE_CLEAR;
      }
      return (h.x - nx) ** 2 + (h.y - ny) ** 2 < (h.r + HOLE_CLEAR) ** 2;
    })) out.push({ id: el.id, kind: "hole" });
  }
  // A logo should not sit on top of wording.
  for (const logo of s.elements.filter((e) => e.type === "logo")) {
    if (out.some((o) => o.id === logo.id)) continue;
    const a = bbox(logo);
    const hit = s.elements.some((e) => e.type === "text" && (() => {
      const b = bbox(e);
      return b.x0 < a.x1 && b.x1 > a.x0 && b.y0 < a.y1 && b.y1 > a.y0;
    })());
    if (hit) out.push({ id: logo.id, kind: "overlap" });
  }
  return out;
}

export function inksUsed(s) {
  const set = new Set();
  for (const el of s.elements) {
    if (el.type === "text" && el.colour !== "plate") set.add(el.colour);
    if (el.type === "line" && el.colour !== "plate") set.add(el.colour);
    if (el.type === "rect") {
      if (el.fill && el.fill !== "plate") set.add(el.fill);
      if (el.stroke && el.stroke !== "plate") set.add(el.stroke);
    }
  }
  return [...set];
}

export const SQMM = { sqcm: 100, sqin: 645.16 };
export const areaIn = (s, unit) => (s.L * s.B) / SQMM[unit];

// The options a variant offers, grouped in the order the sheet lists the groups.
export function optionGroups(product, variant, cat) {
  return variant.groups.map((g) => ({
    id: g, options: cat.options.filter((o) => o.group === g && o.appliesTo.includes(product.id)),
  })).filter((g) => g.options.length);
}
// Chosen options as objects. s.choices maps group -> option id; s.chain = { on, length }.
export function chosen(s, product, variant, cat) {
  const out = [];
  for (const g of optionGroups(product, variant, cat)) {
    if (g.options[0].selection === "optional") { if (s.chain?.on) out.push(...g.options); continue; }
    const o = g.options.find((x) => x.id === s.choices?.[g.id]) || g.options.find((x) => x.default) || g.options[0];
    out.push(o);
  }
  return out;
}
// Stand cut size: as wide as the label, and as deep as the label's height + the moulded bend + the base.
// The label sits on its bottom edge, so in portrait the height is the longer side.
export function standCut(s, st = {}) {
  const bend = st.standBendMm ?? 5, min = st.standBaseMinMm ?? 40, pct = st.standBasePct ?? 35;
  const base = Math.max(min, (pct / 100) * s.B);
  return { w: s.L, h: s.B + bend + base, base, bend };
}
export function optionCost(o, s, st) {
  if (o.method === "stand") { const c = standCut(s, st); return o.rate * (c.w * c.h) / SQMM[o.unit]; }
  if (o.method === "area") return o.rate * areaIn(s, o.unit) * o.factor;
  if (o.method === "length") return o.rate * Math.max(0, +s.chain?.length || 0);
  return 0;
}

// Indicative price for ONE plate. Returns { kind: 'price'|'request'|'bulk'|'oversize', ... }
export function price(s, product, variant, cat) {
  const st = cat.settings;
  if ((st.maxLengthMm && s.L > st.maxLengthMm) || (st.maxBreadthMm && s.B > st.maxBreadthMm)) return { kind: "oversize" };
  if (s.qty > st.priceQuantity) return { kind: "bulk" };
  if (variant.rateUnit === "quote" || variant.rate == null) return { kind: "request" };
  const u = variant.rateUnit, area = areaIn(s, u);
  const base = variant.rate * area;
  const lines = [];
  if (variant.extraColourRate && !variant.fullColour) {
    const n = Math.max(0, inksUsed(s).length - variant.includedColours);
    if (n) lines.push({ kind: "colours", n, rate: variant.extraColourRate, unit: u, area, add: variant.extraColourRate * n * area });
  }
  for (const o of chosen(s, product, variant, cat)) {
    if (o.method === "quote") lines.push({ kind: "quote", option: o, add: 0 });
    else if (o.method !== "free") lines.push({ kind: "option", option: o, area: o.unit && SQMM[o.unit] ? areaIn(s, o.unit) * o.factor : null, add: optionCost(o, s, st), cut: o.method === "stand" ? standCut(s, st) : null });
  }
  let total = Math.round(base + lines.reduce((a, l) => a + l.add, 0));
  const min = st.minChargeInr;
  const minApplied = min != null && total < min;
  if (minApplied) total = min;
  return { kind: "price", total, base, rate: variant.rate, unit: u, area, lines, minApplied, hasQuote: lines.some((l) => l.kind === "quote") };
}

export const uid = () => Math.random().toString(36).slice(2, 9);
export const fmt = (n) => String(+(+n).toFixed(2));
export const fmtArea = (n) => (n >= 100 ? Math.round(n).toLocaleString("en-IN") : String(+n.toFixed(2)));
