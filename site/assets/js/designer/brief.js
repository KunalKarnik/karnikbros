// Builds the one-file PDF brief in the browser.
// Pages are drawn on a canvas (so Hindi/Marathi wording shapes correctly) and placed into a PDF
// with jsPDF. The buyer's logo is embedded separately at its original resolution.
import { paintPlate, paintDims } from "./render.js";
import { FONTS, FINISHES, inksUsed, fmt } from "./model.js";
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

export async function buildBrief({ s, cat, product, material, priceInfo, kind, optLabel, issues }) {
  await document.fonts.ready;
  const { jsPDF } = await loadJsPDF();
  if (!LOGO) LOGO = await loadImg("/img/brand/karnik-brothers.png").catch(() => null);
  const d = new Date();
  const ref = `KB-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const logoEl = s.elements.find((e) => e.type === "logo");
  const logoImg = logoEl ? await loadImg(logoEl.src) : null;
  const texts = s.elements.filter((e) => e.type === "text" && !e.aux && e.text.trim());
  const pages = 2;

  // ---------- page 1: proof + specification
  const p1 = newPage(), x = p1.x;
  header(x, kind, ref, 1, pages);
  text(x, product.name.en, M, 38, { size: 17, weight: 600 });
  text(x, `${material.name} · ${fmt(s.L)} × ${fmt(s.B)} × ${fmt(s.T)} mm`, M, 44.5, { size: 10, color: MUTED });

  const box = { x: M, y: 50, w: PW - 2 * M, h: 112 };
  x.fillStyle = "#f4f4f2"; x.fillRect(box.x * K, box.y * K, box.w * K, box.h * K);
  const dimPad = 14;
  const scale = Math.min((box.w - 2 * dimPad) / s.L, (box.h - 2 * dimPad) / s.B);   // page-mm per plate-mm
  const k = scale * K;
  const ox = (box.x + dimPad + 3 + ((box.w - 2 * dimPad) - s.L * scale) / 2) * K;
  const oy = (box.y + dimPad + 3 + ((box.h - 2 * dimPad) - s.B * scale) / 2) * K;
  paintPlate(x, s, cat, k, ox, oy, logoImg);
  paintDims(x, s, k, ox, oy, pt(8));
  text(x, `Front view${Math.abs(scale - 1) > 0.01 ? ` · scale ${scale >= 1 ? `${fmt(+scale.toFixed(2))}:1` : `1:${fmt(+(1 / scale).toFixed(2))}`} on A4` : " · 1:1 on A4"}`, box.x + box.w - 3, box.y + box.h - 3, { size: 7, color: MUTED, align: "right" });

  const inks = inksUsed(s);
  const mountTxt = optLabel(s.mounting) + (s.mounting.startsWith("holes") ? ` · Ø${s.holeD} mm, centre ${fmt(s.holeInset)} mm from edge` : "");
  let priceTxt, basis = "";
  if (priceInfo.kind === "price") {
    priceTxt = `₹${priceInfo.total.toLocaleString("en-IN")} for 1 plate (indicative)`;
    basis = `Based on ₹${priceInfo.samplePrice} for ${priceInfo.sample.L} × ${priceInfo.sample.B} × ${priceInfo.sample.T} mm, adjusted for size and thickness (₹${priceInfo.base})` +
      priceInfo.lines.map((l) => ` + ₹${l.add} ${l.label === "colour-extra" ? `${l.n} extra colour(s)` : optLabel(l.label)}`).join("") + ". " + cat.settings.gstNote;
  } else if (priceInfo.kind === "bulk") priceTxt = `Request a quote for bulk orders (${s.qty} plates)`;
  else if (priceInfo.kind === "oversize") priceTxt = "Request a custom quote (larger than standard size)";
  else priceTxt = "Price on request";

  let y = rows(x, [
    ["Material", `${material.name} (${FINISHES[s.finish]?.label || s.finish})`],
    ["Size", `${fmt(s.L)} × ${fmt(s.B)} mm, ${fmt(s.T)} mm thick`],
    ["Corners", s.corner ? `Rounded, R${fmt(s.corner)} mm` : "Square"],
    ["Mounting", mountTxt],
    ["Colours", inks.length ? inks.join(", ") + (inks.length > 1 ? ` (${inks.length} colours)` : "") : "Plate finish only"],
    ["Plate language", LANGS[s.plateLang] ? `${LANGS[s.plateLang]}` : "English"],
    ["Quantity", String(s.qty)],
    ["Indicative price", priceTxt, { bold: true }],
    ["Price basis", basis, { color: MUTED }],
    ["Layout check", issues.length ? `${issues.length} item(s) need review (near an edge or hole, or overlapping)` : "All items inside the safe area", { color: issues.length ? ACCENT : INK }],
  ], 172);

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
  text(x2, "Wording and artwork", M, 38, { size: 13, weight: 600 });
  let y2 = 46;
  const col = [M, M + 8, M + 98, M + 128, M + 146, M + 162];
  [["#", 0], ["Text (as it appears on the plate)", 1], ["Font", 2], ["Size", 3], ["Weight", 4], ["Colour", 5]]
    .forEach(([h, i]) => text(x2, h, col[i], y2, { size: 7, weight: 600, color: MUTED }));
  y2 += 2; hr(x2, y2); y2 += 5;
  texts.forEach((e, i) => {
    if (y2 > 200) return;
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
  let logoBox = null;
  if (logoEl) {
    hr(x2, y2); y2 += 6;
    text(x2, "Logo artwork (original file, full resolution)", M, y2, { size: 7.5, weight: 600, color: MUTED }); y2 += 4.5;
    text(x2, `${logoEl.file.name} · ${logoEl.file.w} × ${logoEl.file.h} px · placed at ${fmt(logoEl.w)} × ${fmt(logoEl.h)} mm`, M, y2, { size: 8 });
    y2 += 4;
    const maxW = PW - 2 * M, maxH = PH - 30 - y2;
    const r = Math.min(maxW / logoEl.file.w, maxH / logoEl.file.h);
    logoBox = { x: M, y: y2, w: logoEl.file.w * r, h: logoEl.file.h * r };
  }

  // ---------- assemble PDF
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: `${ref} ${product.name.en}`, subject: "Plate design brief", author: "Karnik Brothers website", creator: "karnikbros.com" });
  pdf.addImage(p1.c.toDataURL("image/png"), "PNG", 0, 0, PW, PH, undefined, "FAST");
  pdf.addPage();
  pdf.addImage(p2.c.toDataURL("image/png"), "PNG", 0, 0, PW, PH, undefined, "FAST");
  if (logoEl && logoBox) {
    const fmtL = logoEl.file.type === "image/png" ? "PNG" : "JPEG";
    pdf.addImage(logoEl.src, fmtL, logoBox.x, logoBox.y, logoBox.w, logoBox.h, undefined, fmtL === "PNG" ? "FAST" : undefined);
  }
  const pdfFile = new File([pdf.output("blob")], `${ref}-${kind === "order" ? "order" : "preview"}.pdf`, { type: "application/pdf" });
  let logoFile = null;
  if (logoEl) {
    const ext = logoEl.file.type === "image/png" ? "png" : "jpg";
    logoFile = new File([await dataUrlToBlob(logoEl.src)], `${ref}-logo.${ext}`, { type: logoEl.file.type });
  }
  return { ref, pdf: pdfFile, logo: logoFile };
}
