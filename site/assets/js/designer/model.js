// Shared plate geometry, finishes, text measurement, layout checks and pricing.
export const FONTS = {
  plex: { name: "IBM Plex Sans", css: "'IBM Plex Sans','IBM Plex Sans Devanagari',sans-serif" },
  mukta: { name: "Mukta", css: "'Mukta',sans-serif" },
  rajdhani: { name: "Rajdhani", css: "'Rajdhani',sans-serif" },
  teko: { name: "Teko", css: "'Teko',sans-serif" },
};

// Plate looks. `base` is the colour used when an item is set to "Plate (no ink)".
export const FINISHES = {
  anodized_silver: { label: "Anodized silver", stops: ["#eef0f2", "#d3d7dc", "#e9ecef", "#c9ced4"], base: "#dfe2e6", brushed: 0.06 },
  stainless_brushed: { label: "Brushed stainless", stops: ["#e3e5e7", "#b8bdc3", "#dcdfe2", "#aeb4ba"], base: "#cdd1d5", brushed: 0.12 },
  glow_photoluminescent: { label: "Photoluminescent", stops: ["#eef6d2", "#dcedb0", "#e6f2c2", "#d2e7a2"], base: "#e2f0b8", brushed: 0,
    dark: { stops: ["#2f4a1c", "#203a12", "#2a4518", "#1c3410"], glow: "#b9f36a" } },
  metalphoto_satin: { label: "Metalphoto satin", stops: ["#e6e8ea", "#cfd2d6", "#e1e3e6", "#c7cbcf"], base: "#dcdfe2", brushed: 0.04 },
  polycarbonate_matte: { label: "Matte polycarbonate", stops: ["#f6f6f4", "#efefec"], base: "#f3f3f1", brushed: 0 },
  acrylic_white: { label: "Acrylic", stops: ["#ffffff", "#f3f4f5", "#ffffff"], base: "#ffffff", brushed: 0 },
  pvc_white: { label: "PVC", stops: ["#ffffff", "#f7f7f7"], base: "#ffffff", brushed: 0 },
  vinyl_cut: { label: "Vinyl", stops: ["#ffffff", "#f7f7f7"], base: "#ffffff", brushed: 0 },
  print_board: { label: "Printed board", stops: ["#ffffff", "#f7f7f7"], base: "#ffffff", brushed: 0 },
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

export function holes(s) {
  const r = s.holeD / 2, i = s.holeInset;
  if (s.mounting === "holes-2") return [[i, s.B / 2], [s.L - i, s.B / 2]].map(([x, y]) => ({ x, y, r }));
  if (s.mounting === "holes-4") return [[i, i], [s.L - i, i], [i, s.B - i], [s.L - i, s.B - i]].map(([x, y]) => ({ x, y, r }));
  return [];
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
  if (el.type === "logo") return t("d.logo");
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
  // The logo should not sit on top of wording.
  const logo = s.elements.find((e) => e.type === "logo");
  if (logo && !out.some((o) => o.id === logo.id)) {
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

// Indicative price for ONE plate. Returns { kind: 'price'|'request'|'bulk'|'oversize', ... }
export function price(s, material, cat) {
  const st = cat.settings;
  const opt = (id) => cat.options.find((o) => o.id === id);
  if (s.L > st.maxLengthMm || s.B > st.maxBreadthMm) return { kind: "oversize" };
  if (s.qty > st.priceQuantity) return { kind: "bulk" };
  if (material.price == null || !material.sample) return { kind: "request" };
  const sm = material.sample, fs = st.priceFixedShare;
  const areaRatio = (s.L * s.B) / (sm.L * sm.B);
  const base = material.price * (fs + (1 - fs) * areaRatio) * (s.T / sm.T);
  const lines = [];
  const mount = opt(s.mounting);
  if (mount && mount.add) lines.push({ label: mount.id, add: mount.add });
  const extra = Math.max(0, inksUsed(s).length - 1);
  const ce = opt("colour-extra");
  if (extra && ce) lines.push({ label: "colour-extra", n: extra, add: ce.add * extra });
  const total = Math.round(base + lines.reduce((a, l) => a + l.add, 0));
  return { kind: "price", total, base: Math.round(base), lines, sample: sm, samplePrice: material.price };
}

export const uid = () => Math.random().toString(36).slice(2, 9);
export const fmt = (n) => String(+(+n).toFixed(2));
