// Vinsan Packers enquiry brief: A4 pages drawn on canvas (so Hindi/Marathi wording shapes
// correctly) and wrapped in a PDF with jsPDF, which is loaded only when needed.
import { build, draw } from "./model3d.js";
import { CONTACT } from "./config.js";
import { optNameEn } from "./i18n.js";

const DPI = 200, K = DPI / 25.4, PW = 210, PH = 297, M = 15;
const FONT = "Mukta, sans-serif", INK = "#1f1a15", MUTED = "#6b6258", WOOD = "#9a5b2a", LINE = "#e6ddcf";

let loading;
const loadJsPDF = () => window.jspdf ? Promise.resolve(window.jspdf) : (loading ||= new Promise((res, rej) => {
  const sc = document.createElement("script"); sc.src = "/vinsan/assets/vendor/jspdf.umd.min.js";
  sc.onload = () => res(window.jspdf); sc.onerror = rej; document.head.appendChild(sc);
}));
const pt = (n) => n * 0.3528 * K;
function page() {
  const c = document.createElement("canvas"); c.width = Math.round(PW * K); c.height = Math.round(PH * K);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); return { c, x };
}
function text(x, s, mx, my, { size = 9.5, weight = 400, color = INK, align = "left" } = {}) {
  x.font = `${weight} ${pt(size)}px ${FONT}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = "alphabetic"; x.fillText(s, mx * K, my * K);
}
function wrap(x, s, maxMm, { size = 9.5, weight = 400 } = {}) {
  x.font = `${weight} ${pt(size)}px ${FONT}`;
  const out = [];
  for (const para of String(s).split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      const tst = line ? line + " " + w : w;
      if (x.measureText(tst).width / K > maxMm && line) { out.push(line); line = w; } else line = tst;
    }
    out.push(line);
  }
  return out;
}
const hr = (x, y, c = LINE, w = 0.25) => { x.fillStyle = c; x.fillRect(M * K, y * K, (PW - 2 * M) * K, w * K); };

function chrome(x, kind, ref, n, total) {
  x.fillStyle = WOOD; x.fillRect(M * K, 15.2 * K, 3.4 * K, 3.4 * K);
  text(x, "Vinsan Packers", M + 5.8, 18.6, { size: 15, weight: 700 });
  text(x, kind === "order" ? "PACKAGING ENQUIRY" : "PACKAGING BRIEF · PREVIEW", PW - M, 14.5, { size: 7.5, weight: 700, color: kind === "order" ? WOOD : MUTED, align: "right" });
  text(x, ref, PW - M, 20, { size: 11, weight: 700, align: "right" });
  text(x, new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }), PW - M, 24.5, { size: 7.5, color: MUTED, align: "right" });
  hr(x, 28, INK, 0.35);
  hr(x, PH - 15);
  text(x, `${CONTACT.name} · ${CONTACT.address} · ${CONTACT.email}`, M, PH - 9.5, { size: 7, color: MUTED });
  text(x, `Page ${n} of ${total}`, PW - M, PH - 9.5, { size: 7, color: MUTED, align: "right" });
}

function viewImage(spec, view, wMm, hMm, opts) {
  const c = document.createElement("canvas"); c.width = Math.round(wMm * K); c.height = Math.round(hMm * K);
  const ctx = c.getContext("2d"); ctx.fillStyle = "#f3ece2"; ctx.fillRect(0, 0, c.width, c.height);
  draw(ctx, c.width, c.height, build(spec), view, { pad: c.width * (opts.labels === false ? 0.08 : 0.12), fontPx: pt(8), stencil: spec.stencil, ht: spec.ht, dimText: opts.dimText, labels: opts.labels });
  return c;
}

export async function buildBrief({ s, cat, product, material, spec, view, kind, selected }) {
  await document.fonts.ready;
  const { jsPDF } = await loadJsPDF();
  const d = new Date();
  const ref = `VP-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${Math.floor(Math.random() * 9000) + 1000}`;
  const isPallet = spec.shape === "pallet";
  const dimText = isPallet ? { L: `${s.L} mm`, B: `${s.B} mm`, H: `${spec.palletH} + ${s.H} mm` } : null;

  const rows = [];
  const R = (k, v, o) => v != null && v !== "" && rows.push([k, String(v), o]);
  R("Packaging", product ? product.name.en : "Please recommend the packaging type", { bold: true });
  R("Material", material ? material.name : "Please recommend a material");
  R(isPallet ? "Pallet footprint" : "Sizes", isPallet ? `${s.L} × ${s.B} mm, load height ${s.H} mm` : `${s.L} × ${s.B} × ${s.H} mm`, { bold: true });
  if (!isPallet) R("Sizes describe", { item: "The ITEM to be packed. Vinsan sets the final packaging size and construction.", internal: "The INSIDE of the packaging", overall: "The OUTSIDE of the packaging" }[s.basis]);
  R("Construction", selected.length ? selected.map((id) => optNameEn(id, cat.options.find((o) => o.id === id)?.name)).join(", ") : "");
  if (selected.includes("stencil")) R("Marking on the side", s.stencil || "(to be confirmed)");
  const i = s.item;
  R("Item", i.desc); R("Weight", i.weight ? `${i.weight} kg each` : ""); R("Quantity", i.qty || 1);
  R("Fragility", { standard: "Standard", fragile: "Fragile", very: "Very fragile" }[i.fragility]);
  R("Handling", i.handling.map((h) => ({ forklift: "Forklift", crane: "Crane", manual: "By hand" }[h])).join(", "));
  R("Destination", i.dest); R("Required by", i.date);
  if (material?.price != null) {
    const sm = material.sample;
    const adds = selected.map((id) => cat.options.find((o) => o.id === id)).filter((o) => o && o.add > 0);
    R("Sample price", `₹${material.price.toLocaleString("en-IN")} per unit (sample: ${sm.L} × ${sm.B} × ${sm.H} mm ${sm.basis}, ${sm.qty} units)` +
      (adds.length ? `; options: ${adds.map((o) => `+₹${o.add} ${optNameEn(o.id, o.name)}`).join(", ")}` : "") + `. ${cat.settings.gstNote}`);
  }
  R("Quotation", "Please quote for the sizes above.", { bold: true, color: WOOD });
  const dd = s.details;
  R("Buyer", [dd.name, dd.company].filter(Boolean).join(", ")); R("Phone", dd.phone); R("Email", dd.email); R("Notes", dd.notes);

  // Lay out pages.
  const pages = [];
  let pg = page(), x = pg.x, y;
  pages.push(pg);
  text(x, product ? product.name.en : "Packaging recommendation request", M, 38, { size: 16, weight: 700 });
  const v1 = viewImage(spec, view, 118, 88, { dimText });
  const v2 = viewImage(spec, { yaw: view.yaw + 180, pitch: 30 }, 58, 88, { labels: false });
  x.drawImage(v1, M * K, 44 * K); x.drawImage(v2, (M + 122) * K, 44 * K);
  text(x, "Preview of the requested form and sizes. Vinsan confirms structural design, clearance and load suitability.", M, 137, { size: 7.5, color: MUTED });
  y = 147;
  const labelW = 40;
  for (const [k, v, o] of rows) {
    const lines = wrap(x, v, PW - 2 * M - labelW, { size: 9.5, weight: o?.bold ? 700 : 400 });
    const h = lines.length * 4.6 + 2.6;
    if (y + h > PH - 22) { pg = page(); x = pg.x; pages.push(pg); y = 40; }
    text(x, k, M, y, { size: 7.8, color: MUTED });
    lines.forEach((ln, j) => text(x, ln, M + labelW, y + j * 4.6, { size: 9.5, weight: o?.bold ? 700 : 400, color: o?.color || INK }));
    y += h;
  }
  if (y + 14 > PH - 20) { pg = page(); x = pg.x; pages.push(pg); y = 40; }
  wrap(x, "Demo sample figures for illustration only. Vinsan Packers confirms the design, size, load suitability and final price in its quotation.", PW - 2 * M, { size: 7 })
    .forEach((ln, j) => text(x, ln, M, Math.max(y + 4, PH - 24) + j * 3.3, { size: 7, color: MUTED }));
  pages.forEach((p, n) => chrome(p.x, kind, ref, n + 1, pages.length));

  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: `${ref} Vinsan Packers enquiry`, subject: "Packaging brief", creator: "karnikbros.com/vinsan" });
  pages.forEach((p, n) => { if (n) pdf.addPage(); pdf.addImage(p.c.toDataURL("image/png"), "PNG", 0, 0, PW, PH, undefined, "FAST"); });
  const file = new File([pdf.output("blob")], `${ref}-${kind === "order" ? "enquiry" : "brief"}.pdf`, { type: "application/pdf" });
  return { ref, pdf: file };
}
