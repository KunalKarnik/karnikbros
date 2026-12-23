// Production artwork for CorelDRAW X7: the plate at 1:1 in millimetres, CMYK colours,
// a magenta hairline cut line, English wording as editable text (font embedded in the PDF),
// and any line containing Devanagari converted to curves with HarfBuzz (so conjuncts are exact).
// Loaded only when a PDF is made. Fonts: /assets/ttf (built by scripts/build-ttf.py).
import { holes, FONTS } from "./model.js";

const TTF = "/assets/ttf/";
const MARGIN = 10, FOOT = 8;                       // mm around the plate; extra space below for the note
const CUT = { cmyk: [0, 100, 0, 0], hex: "#FF00FF", w: 0.1 };
const NOTE = { cmyk: [0, 0, 0, 60], hex: "#666666" };
// Standard ink values; the Lists tab can override them with a "cmyk" column (e.g. 0,100,100,0).
const CMYK = {
  black: [0, 0, 0, 100], red: [0, 95, 90, 5], blue: [100, 70, 0, 10], green: [90, 10, 100, 20],
  "dark-green": [85, 30, 90, 55], yellow: [0, 15, 100, 0], white: [0, 0, 0, 0],
};
const DEVA = /[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF]/;

let manifestP = null, hbP = null;
const bins = new Map();
const manifest = () => (manifestP ??= fetch(TTF + "fonts.json").then((r) => { if (!r.ok) throw new Error("fonts.json " + r.status); return r.json(); }));
const loadBin = (f) => {
  if (!bins.has(f)) bins.set(f, fetch(TTF + f).then((r) => { if (!r.ok) throw new Error(f + " " + r.status); return r.arrayBuffer(); }));
  return bins.get(f);
};
const harfbuzz = () => (hbP ??= import("/assets/vendor/harfbuzz/index.mjs"));

function inkOf(name, cat) {
  if (!name || name === "plate") return { cmyk: [0, 0, 0, 0], hex: "#FFFFFF", knockout: true };
  const cmyk = cat.cmyk?.[name] || CMYK[name] || hexToCmyk(cat.colours?.[name] || "#000000");
  return { cmyk, hex: cat.colours?.[name] || "#000000" };
}
function hexToCmyk(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return [0, 0, 0, 100];
  return [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map((v) => Math.round(v * 100));
}

// Advance width of a Latin run, measured with the same web font the designer draws with.
let mctx;
function advance(el) {
  mctx ??= document.createElement("canvas").getContext("2d");
  const css = (FONTS[el.font] || FONTS.plex).css;
  mctx.font = `${el.bold ? 700 : 400} 100px ${css}`;
  return (mctx.measureText(el.text).width * el.size) / 100;
}
const startX = (el, w) => (el.align === "middle" ? el.x - w / 2 : el.align === "end" ? el.x - w : el.x);

// Shape text with HarfBuzz and return its outline as path commands in mm (y down).
// Fonts without Devanagari (the look-alikes) shape their Devanagari runs with Mukta instead.
const DEVA_RUN = /([\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF\u200C\u200D]+(?:[\s\u0964\u0965]+[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF\u200C\u200D]+)*)/;
async function hbFont(file) {
  const hb = await harfbuzz();
  hbFont.cache ??= new Map();
  if (!hbFont.cache.has(file)) {
    const face = new hb.Face(new hb.Blob(await loadBin(file)));
    hbFont.cache.set(file, { hb, face, font: new hb.Font(face) });
  }
  return hbFont.cache.get(file);
}
async function shapeRun(text, file, size) {
  const { hb, face, font } = await hbFont(file);
  const b = new hb.Buffer();
  b.addText(text);
  b.guessSegmentProperties();
  hb.shape(font, b);
  const k = size / face.upem, infos = b.getGlyphInfos(), pos = b.getGlyphPositions();
  const glyphs = [];
  let pen = 0;
  infos.forEach((g, i) => {
    const p = pos[i];
    glyphs.push({ x: (pen + p.xOffset) * k, y: p.yOffset * k, cmds: font.glyphToJson(g.codepoint), k });
    pen += p.xAdvance;
  });
  return { glyphs, width: pen * k };
}
async function outline(el, face) {
  const runs = face.deva
    ? [{ text: el.text, file: face.deva }]
    : el.text.split(DEVA_RUN).filter(Boolean).map((t) => ({ text: t, file: DEVA.test(t) ? face.devaFallback : face.latin }));
  const shaped = [];
  for (const r of runs) shaped.push(await shapeRun(r.text, r.file, el.size));
  const total = shaped.reduce((a, r) => a + r.width, 0);
  let x = startX(el, total);
  const cmds = [];
  for (const r of shaped) {
    for (const g of r.glyphs) for (const c of g.cmds) {
      const v = c.values, pts = [];
      for (let j = 0; j < v.length; j += 2) pts.push(x + g.x + v[j] * g.k, el.y - (g.y + v[j + 1] * g.k));
      cmds.push({ type: c.type, pts });
    }
    x += r.width;
  }
  return cmds;
}

// Build the artwork as a list of drawing steps, in mm on a page of W × H.
export async function buildArtwork(s, cat, ref) {
  const fonts = await manifest();
  const W = s.L + 2 * MARGIN, H = s.B + 2 * MARGIN + FOOT, ox = MARGIN, oy = MARGIN;
  const steps = [];
  const faceOf = (el) => fonts[el.font]?.[el.bold ? "700" : "400"] || fonts.plex["400"];
  for (const el of s.elements) {
    if (el.type === "text") {
      if (!el.text?.trim()) continue;
      const ink = inkOf(el.colour, cat), face = faceOf(el);
      const moved = { ...el, x: el.x + ox, y: el.y + oy };
      if (DEVA.test(el.text)) steps.push({ t: "curves", ink, cmds: await outline(moved, face), text: el.text });
      else steps.push({ t: "text", ink, face, size: el.size, text: el.text, x: startX(moved, advance(el)), y: moved.y });
    } else if (el.type === "rect") {
      const sw = el.stroke ? el.sw : 0;
      steps.push({ t: "rect", x: el.x + sw / 2 + ox, y: el.y + sw / 2 + oy, w: Math.max(0.1, el.w - sw), h: Math.max(0.1, el.h - sw),
        fill: el.fill ? inkOf(el.fill, cat) : null, stroke: el.stroke ? inkOf(el.stroke, cat) : null, sw });
    } else if (el.type === "line") {
      steps.push({ t: "line", x1: el.x1 + ox, y1: el.y1 + oy, x2: el.x2 + ox, y2: el.y2 + oy, ink: inkOf(el.colour, cat), sw: el.sw });
    } else if (el.type === "logo") {
      steps.push({ t: "image", src: el.src, type: el.file?.type === "image/png" ? "PNG" : "JPEG", x: el.x + ox, y: el.y + oy, w: el.w, h: el.h });
    }
  }
  const cut = { t: "cut", x: ox, y: oy, w: s.L, h: s.B, r: s.corner || 0, holes: holes(s).map((h) => ({ cx: h.x + ox, cy: h.y + oy, r: h.r })) };
  const note = `${ref} · ${+s.L.toFixed(2)} × ${+s.B.toFixed(2)} mm · scale 1:1 · magenta hairline = cut line (not printed) · white = no ink`;
  return { W, H, steps, cut, note, noteFace: fonts.plex["400"], ref, usesDeva: steps.some((x) => x.t === "curves") };
}

// ------------------------------------------------------------------ PDF page (jsPDF, mm units)
const f01 = (cmyk) => cmyk.map((v) => Math.max(0, Math.min(100, v)) / 100);
export async function addArtworkPage(pdf, art) {
  // Register only the Latin faces this page uses; jsPDF embeds them, so the wording imports as text.
  const faces = new Map();
  for (const st of art.steps) if (st.t === "text") faces.set(st.face.ps, st.face);
  faces.set(art.noteFace.ps, art.noteFace);
  for (const face of faces.values()) {
    if (pdf.getFontList()[face.ps]) continue;
    const b64 = toBase64(await loadBin(face.latin));
    pdf.addFileToVFS(face.latin, b64);
    pdf.addFont(face.latin, face.ps, "normal");
  }
  pdf.addPage([art.W, art.H], art.W > art.H ? "l" : "p");
  for (const st of art.steps) {
    if (st.t === "text") {
      pdf.setFont(st.face.ps, "normal");
      pdf.setFontSize((st.size / 25.4) * 72);
      pdf.setTextColor(...f01(st.ink.cmyk));
      pdf.text(st.text, st.x, st.y, { baseline: "alphabetic" });
    } else if (st.t === "curves") {
      pdf.setFillColor(...f01(st.ink.cmyk));
      pdf.path(toPdfPath(st.cmds));
      pdf.fill();
    } else if (st.t === "rect") {
      if (st.fill) pdf.setFillColor(...f01(st.fill.cmyk));
      if (st.stroke) { pdf.setDrawColor(...f01(st.stroke.cmyk)); pdf.setLineWidth(st.sw); }
      pdf.rect(st.x, st.y, st.w, st.h, st.fill && st.stroke ? "FD" : st.fill ? "F" : "S");
    } else if (st.t === "line") {
      pdf.setDrawColor(...f01(st.ink.cmyk)); pdf.setLineWidth(st.sw); pdf.setLineCap("butt");
      pdf.line(st.x1, st.y1, st.x2, st.y2);
    } else if (st.t === "image") {
      pdf.addImage(st.src, st.type, st.x, st.y, st.w, st.h, undefined, st.type === "PNG" ? "FAST" : undefined);
    }
  }
  // Cut line last, so it sits on top in CorelDRAW.
  const c = art.cut;
  pdf.setDrawColor(...f01(CUT.cmyk)); pdf.setLineWidth(CUT.w);
  if (c.r > 0) pdf.roundedRect(c.x, c.y, c.w, c.h, c.r, c.r, "S"); else pdf.rect(c.x, c.y, c.w, c.h, "S");
  for (const h of c.holes) pdf.circle(h.cx, h.cy, h.r, "S");
  pdf.setFont(art.noteFace.ps, "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(...f01(NOTE.cmyk));
  pdf.text(art.note, MARGIN, art.H - MARGIN / 2 - 1, { baseline: "alphabetic", maxWidth: art.W - 2 * MARGIN });
}

function toPdfPath(cmds) {
  const out = [];
  let cx = 0, cy = 0, sx = 0, sy = 0;
  for (const { type, pts } of cmds) {
    if (type === "M") { out.push({ op: "m", c: pts }); [cx, cy] = pts; [sx, sy] = pts; }
    else if (type === "L") { out.push({ op: "l", c: pts }); [cx, cy] = pts; }
    else if (type === "Q") {
      const [qx, qy, x, y] = pts;
      out.push({ op: "c", c: [cx + (2 / 3) * (qx - cx), cy + (2 / 3) * (qy - cy), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y] });
      cx = x; cy = y;
    } else if (type === "C") { out.push({ op: "c", c: pts }); cx = pts[4]; cy = pts[5]; }
    else if (type === "Z") { out.push({ op: "h", c: [] }); cx = sx; cy = sy; }
  }
  return out;
}
function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// ------------------------------------------------------------------ SVG (RGB; CorelDRAW X7 reads mm sizes)
const n = (v) => +v.toFixed(3);
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export function toSVG(art) {
  const body = art.steps.map((st) => {
    if (st.t === "text") {
      const f = st.face;
      return `<text x="${n(st.x)}" y="${n(st.y)}" font-family="${xml(f.winFamily)}" font-weight="${f.winBold ? "bold" : "normal"}" font-size="${n(st.size)}" fill="${st.ink.hex}" xml:space="preserve">${xml(st.text)}</text>`;
    }
    if (st.t === "curves") {
      const d = st.cmds.map(({ type, pts }) => type + pts.map(n).join(" ")).join("");
      return `<path d="${d}" fill="${st.ink.hex}"><title>${xml(st.text)}</title></path>`;
    }
    if (st.t === "rect") return `<rect x="${n(st.x)}" y="${n(st.y)}" width="${n(st.w)}" height="${n(st.h)}" fill="${st.fill ? st.fill.hex : "none"}" stroke="${st.stroke ? st.stroke.hex : "none"}" stroke-width="${n(st.sw || 0)}"/>`;
    if (st.t === "line") return `<line x1="${n(st.x1)}" y1="${n(st.y1)}" x2="${n(st.x2)}" y2="${n(st.y2)}" stroke="${st.ink.hex}" stroke-width="${n(st.sw)}"/>`;
    if (st.t === "image") return `<image x="${n(st.x)}" y="${n(st.y)}" width="${n(st.w)}" height="${n(st.h)}" preserveAspectRatio="none" xlink:href="${st.src}"/>`;
    return "";
  }).join("\n    ");
  const c = art.cut;
  const cut = [`<rect x="${n(c.x)}" y="${n(c.y)}" width="${n(c.w)}" height="${n(c.h)}"${c.r > 0 ? ` rx="${n(c.r)}" ry="${n(c.r)}"` : ""}/>`,
    ...c.holes.map((h) => `<circle cx="${n(h.cx)}" cy="${n(h.cy)}" r="${n(h.r)}"/>`)].join("\n    ");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1"
  width="${n(art.W)}mm" height="${n(art.H)}mm" viewBox="0 0 ${n(art.W)} ${n(art.H)}">
  <title>${xml(art.ref)} production artwork (1:1, mm)</title>
  <g id="artwork">
    ${body}
  </g>
  <g id="cut-line" fill="none" stroke="${CUT.hex}" stroke-width="${CUT.w}">
    ${cut}
  </g>
  <g id="note"><text x="${MARGIN}" y="${n(art.H - MARGIN / 2 - 1)}" font-family="IBM Plex Sans" font-size="2.47" fill="${NOTE.hex}">${xml(art.note)}</text></g>
</svg>
`;
}
