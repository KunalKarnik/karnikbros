// Builds the one-file PDF brief in the browser.
// Pages are drawn on a canvas (so Hindi/Marathi wording shapes correctly) and placed into a PDF
// with jsPDF. The buyer's logo is embedded separately at its original resolution.
import { paintPlate, paintDims } from "./render.js";
import { FONTS, fmt } from "./model.js";
import { CONTACT } from "../config.js";
import { LANGS } from "../i18n.js";

const DPI = 200, K = DPI / 25.4;            // px per mm
const PW = 210, PH = 297, M = 15;           // A4, margin (mm)
const UI = "'IBM Plex Sans','IBM Plex Sans Devanagari',sans-serif";
const MUTED = "#5d6066", INK = "#111111", ACCENT = "#c4161c", LINE = "#e4e4e0";

let jspdfLoading;
function loadJsPDF() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  return (jspdfLoading ||= new Promise((res, rej) => {
    const sc = document.createElement("script");
    sc.src = "/assets/vendor/jspdf.umd.min.js";
    sc.onload = () => res(window.jspdf); sc.onerror = rej;
    document.head.appendChild(sc);
  }));
}

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const dataUrlToBlob = async (u) => (await fetch(u)).blob();

function newPage() {
  const c = document.createElement("canvas");
  c.width = Math.round(PW * K); c.height = Math.round(PH * K);
  const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  return { c, x };
}
const pt = (n) => n * 0.3528 * K;   // points -> px
function text(x, str, mmX, mmY, { size = 9, weight = 400, color = INK, align = "left", font = UI } = {}) {
  x.font = `${weight} ${pt(size)}px ${font}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = "alphabetic";
  x.fillText(str, mmX * K, mmY * K);
}
function wrap(x, str, maxMm, { size = 9, weight = 400, font = UI } = {}) {
  x.font = `${weight} ${pt(size)}px ${font}`;
  const out = [];
  for (const para of String(str).split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      const test = line ? line + " " + w : w;
      if (x.measureText(test).width / K > maxMm && line) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  return out;
}
function hr(x, y, color = LINE, w = 0.25) { x.fillStyle = color; x.fillRect(M * K, y * K, (PW - 2 * M) * K, w * K); }

let LOGO = null;
function header(x, kind, ref, page, pages) {
  if (LOGO) x.drawImage(LOGO, M * K, 13 * K, 64 * K, 64 * (LOGO.naturalHeight / LOGO.naturalWidth) * K);
  else text(x, "Karnik Brothers", M, 18.6, { size: 15, weight: 600, color: ACCENT });
  text(x, kind === "order" ? "ORDER REQUEST" : "DESIGN PREVIEW", PW - M, 14.5, { size: 7.5, weight: 600, color: kind === "order" ? ACCENT : MUTED, align: "right" });
  text(x, ref, PW - M, 20, { size: 11, weight: 600, align: "right" });
  text(x, new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }), PW - M, 24.5, { size: 7.5, color: MUTED, align: "right" });
  hr(x, 28, INK, 0.35);
  hr(x, PH - 17, LINE);
  text(x, `Karnik Brothers · ${CONTACT.address}`, M, PH - 12, { size: 6.5, color: MUTED });
  text(x, `${CONTACT.email} · ${CONTACT.mobile} · ${CONTACT.landlines.join(" / ")}`, M, PH - 8.5, { size: 6.5, color: MUTED });
  text(x, `Page ${page} of ${pages}`, PW - M, PH - 8.5, { size: 6.5, color: MUTED, align: "right" });
}

function rows(x, list, y, { labelW = 40, size = 9 } = {}) {
  for (const [k, v, opt] of list) {
    if (v == null || v === "") continue;
    text(x, k, M, y, { size: 7.5, color: MUTED });
    const lines = wrap(x, v, PW - 2 * M - labelW, { size, weight: opt?.bold ? 600 : 400 });
    lines.forEach((ln, i) => text(x, ln, M + labelW, y + i * size * 0.47, { size, weight: opt?.bold ? 600 : 400, color: opt?.color || INK }));
    y += Math.max(1, lines.length) * size * 0.47 + 2.6;
  }
  return y;
}

// An SVG string drawn onto the page canvas (used for the mounting views).
async function drawSvg(x, svgStr, mmX, mmY, mmW, mmH) {
  const src = svgStr.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" style="font-family:'IBM Plex Sans',Arial,sans-serif" width="${Math.round(mmW * K)}" height="${Math.round(mmH * K)}" `);
  const url = URL.createObjectURL(new Blob([src], { type: "image/svg+xml" }));
  try { const img = await loadImg(url); x.drawImage(img, mmX * K, mmY * K, mmW * K, mmH * K); }
  catch (e) { console.warn("view not drawn", e); }
  finally { URL.revokeObjectURL(url); }
}

export async function buildBrief({ s, cat, product, variant, spec, priceText, priceBasis, views, kind, issues, colourIssue }) {
  await document.fonts.ready;
  const { jsPDF } = await loadJsPDF();
  if (!LOGO) LOGO = await loadImg("/img/brand/karnik-brothers.png").catch(() => null);
  const d = new Date();
  const ref = `KB-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const logoEls = s.elements.filter((e) => e.type === "logo");
  const logoImg = new Map();
  for (const e of logoEls) logoImg.set(e.id, await loadImg(e.src));
  const texts = s.elements.filter((e) => e.type === "text" && !e.aux && e.text.trim());
  const pages = 2;

  // ---------- page 1: proof + specification
  const p1 = newPage(), x = p1.x;
  header(x, kind, ref, 1, pages);
  text(x, product.name.en, M, 38, { size: 17, weight: 600 });
  text(x, `${variant.name} · ${fmt(s.L)} × ${fmt(s.B)} mm`, M, 44.5, { size: 10, color: MUTED });

  const box = { x: M, y: 50, w: PW - 2 * M, h: 96 };
  x.fillStyle = "#f4f4f2"; x.fillRect(box.x * K, box.y * K, box.w * K, box.h * K);
  const dimPad = 14;
  const scale = Math.min((box.w - 2 * dimPad) / s.L, (box.h - 2 * dimPad) / s.B);   // page-mm per plate-mm
  const k = scale * K;
  const ox = (box.x + dimPad + 3 + ((box.w - 2 * dimPad) - s.L * scale) / 2) * K;
  const oy = (box.y + dimPad + 3 + ((box.h - 2 * dimPad) - s.B * scale) / 2) * K;
  paintPlate(x, s, cat, k, ox, oy, logoImg);
  paintDims(x, s, k, ox, oy, pt(8));
  text(x, `Front view${Math.abs(scale - 1) > 0.01 ? ` · scale ${scale >= 1 ? `${fmt(+scale.toFixed(2))}:1` : `1:${fmt(+(1 / scale).toFixed(2))}`} on A4` : " · 1:1 on A4"}`, box.x + box.w - 3, box.y + box.h - 3, { size: 7, color: MUTED, align: "right" });

  const nIssues = issues.length + (colourIssue ? 1 : 0);
  let y = rows(x, [
    ...spec,
    ["Plate language", [...new Set(s.elements.filter((e) => e.type === "text" && e.text?.trim()).map((e) => ({ en: "English", hi: "Hindi", mr: "Marathi" })[e.lang || s.plateLang] || "English"))].join(", ") || "English"],
    ["Quantity", String(s.qty)],
    ["Indicative price", priceText, { bold: true }],
    ["Price basis", priceBasis, { color: MUTED }],
    ["Layout check", nIssues ? [colourIssue, issues.length ? `${issues.length} item(s) need review (near an edge or hole, or overlapping)` : ""].filter(Boolean).join(". ") : "All items inside the safe area", { color: nIssues ? ACCENT : INK }],
  ], 154, { size: 8.6 });

  const dd = s.details;
  if (Object.values(dd).some(Boolean)) {
    y += 2; hr(x, y - 3.5);
    y = rows(x, [["Buyer", [dd.name, dd.company].filter(Boolean).join(", ")], ["Phone", dd.phone], ["Email", dd.email]], y + 2);
  }
  const disc = "Indicative figure for the configuration shown. Material guidance, stock and the final price are confirmed by Karnik Brothers. " +
    "Proof colours on screen and in print are approximate.";
  wrap(x, disc, PW - 2 * M, { size: 6.8 }).forEach((ln, i) => text(x, ln, M, PH - 25 + i * 3.2, { size: 6.8, color: MUTED }));

  // ---------- page 2: wording, notes, logo
  const p2 = newPage(), x2 = p2.x;
  header(x2, kind, ref, 2, pages);
  let y2 = 38;
  if (views) {
    text(x2, "Mounting and installation", M, y2, { size: 13, weight: 600 });
    const vw = (PW - 2 * M - 6) / 2, vh = vw * 170 / 260;
    await drawSvg(x2, views.side, M, y2 + 4, vw, vh);
    await drawSvg(x2, views.installed, M + vw + 6, y2 + 4, vw, vh);
    text(x2, "Side section (not to scale; thicknesses enlarged)", M, y2 + vh + 8, { size: 7, color: MUTED });
    text(x2, "As installed (illustration)", M + vw + 6, y2 + vh + 8, { size: 7, color: MUTED });
    y2 += vh + 18;
  }
  text(x2, "Wording and artwork", M, y2, { size: 13, weight: 600 });
  y2 += 8;
  const col = [M, M + 8, M + 98, M + 128, M + 146, M + 162];
  [["#", 0], ["Text (as it appears on the plate)", 1], ["Font", 2], ["Size", 3], ["Weight", 4], ["Colour", 5]]
    .forEach(([h, i]) => text(x2, h, col[i], y2, { size: 7, weight: 600, color: MUTED }));
  y2 += 2; hr(x2, y2); y2 += 5;
  texts.forEach((e, i) => {
    if (y2 > 250) return;
    text(x2, String(i + 1), col[0], y2, { size: 8, color: MUTED });
    const font = FONTS[e.font] || FONTS.plex;
    // Show the wording in its own font so the shop sees the intended letterforms.
    const shown = wrap(x2, e.text, 86, { size: 9, weight: e.bold ? 700 : 400, font: font.css });
    shown.forEach((ln, j) => text(x2, ln, col[1], y2 + j * 4.2, { size: 9, weight: e.bold ? 700 : 400, font: font.css }));
    text(x2, font.name, col[2], y2, { size: 7.5 });
    text(x2, `${fmt(e.size)} mm`, col[3], y2, { size: 7.5 });
    text(x2, e.bold ? "Bold" : "Regular", col[4], y2, { size: 7.5 });
    text(x2, e.colour === "plate" ? "plate" : e.colour, col[5], y2, { size: 7.5 });
    y2 += shown.length * 4.2 + 2.2;
  });
  if (!texts.length) { text(x2, "No wording on this plate.", col[1], y2, { size: 8.5, color: MUTED }); y2 += 6; }
  y2 += 2;
  if (dd.notes) {
    hr(x2, y2); y2 += 6;
    text(x2, "Notes from the buyer", M, y2, { size: 7.5, weight: 600, color: MUTED }); y2 += 5;
    wrap(x2, dd.notes, PW - 2 * M, { size: 9 }).slice(0, 10).forEach((ln) => { text(x2, ln, M, y2, { size: 9 }); y2 += 4.4; });
    y2 += 2;
  }
  // Each logo: its file details and the original image, sharing the space left on the page.
  const logoBoxes = [];
  if (logoEls.length) {
    hr(x2, y2); y2 += 6;
    text(x2, logoEls.length > 1 ? `Logo artwork: ${logoEls.length} files (originals, full resolution)` : "Logo artwork (original file, full resolution)", M, y2, { size: 7.5, weight: 600, color: MUTED }); y2 += 4.5;
    const each = Math.max(18, (PH - 30 - y2) / logoEls.length - 7);
    for (const e of logoEls) {
      if (y2 > PH - 40) break;
      text(x2, `${e.file.name} · ${e.file.w} × ${e.file.h} px · placed at ${fmt(e.w)} × ${fmt(e.h)} mm`, M, y2, { size: 8 });
      y2 += 3;
      const maxW = PW - 2 * M, maxH = Math.min(each, PH - 30 - y2);
      const r = Math.min(maxW / e.file.w, maxH / e.file.h);
      logoBoxes.push({ e, x: M, y: y2, w: e.file.w * r, h: e.file.h * r });
      y2 += e.file.h * r + 6;
    }
  }

  // ---------- assemble PDF
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: `${ref} ${product.name.en}`, subject: "Plate design brief", author: "Karnik Brothers website", creator: "karnikbros.com" });
  pdf.addImage(p1.c.toDataURL("image/png"), "PNG", 0, 0, PW, PH, undefined, "FAST");
  pdf.addPage();
  pdf.addImage(p2.c.toDataURL("image/png"), "PNG", 0, 0, PW, PH, undefined, "FAST");
  for (const bx of logoBoxes) {
    const fmtL = bx.e.file.type === "image/png" ? "PNG" : "JPEG";
    pdf.addImage(bx.e.src, fmtL, bx.x, bx.y, bx.w, bx.h, undefined, fmtL === "PNG" ? "FAST" : undefined);
  }
  // Page 3: production artwork at 1:1 for CorelDRAW, and the same artwork as an SVG file.
  let svgFile = null;
  try {
    const { buildArtwork, addArtworkPage, toSVG } = await import("./artwork.js");
    const art = await buildArtwork(s, cat, ref);
    await addArtworkPage(pdf, art);
    svgFile = new File([toSVG(art)], `${ref}-artwork.svg`, { type: "image/svg+xml" });
  } catch (err) {
    console.warn("Production artwork not added:", err);
  }
  const pdfFile = new File([pdf.output("blob")], `${ref}-${kind === "order" ? "order" : "preview"}.pdf`, { type: "application/pdf" });
  const logoFiles = [];
  for (const [i, e] of logoEls.entries()) {
    const ext = e.file.type === "image/png" ? "png" : "jpg";
    logoFiles.push(new File([await dataUrlToBlob(e.src)], `${ref}-logo${logoEls.length > 1 ? "-" + (i + 1) : ""}.${ext}`, { type: e.file.type }));
  }
  return { ref, pdf: pdfFile, svg: svgFile, logos: logoFiles };
}
