// Vinsan Packers: reads the Products workbook (.xlsx buffer) -> { catalogue, errors, warnings }.
// Separate from the Karnik Brothers catalogue on purpose.
import ExcelJS from "exceljs";

export const FAMILIES = [
  { id: "boxes", name: "Wooden boxes & packing cases" },
  { id: "crates", name: "Wooden crates" },
  { id: "pallets", name: "Wooden pallets" },
];
export const FINISHES = ["rubber_wood", "silver_wood", "deodar", "heat_treated", "plywood"];
const SHAPES = ["box", "crate", "pallet"];
const BASES = ["item", "internal", "overall"];

const text = (v) => {
  if (v == null) return "";
  if (typeof v === "object") {
    if (v.richText) return v.richText.map((r) => r.text).join("");
    if (v.text != null) return String(v.text);
    if (v.result != null) return String(v.result);
  }
  return String(v).trim();
};
const num = (v) => {
  const t = text(v).replace(/[₹,\s]/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};
const list = (v) => text(v).split(/[;,]/).map((s) => s.trim()).filter(Boolean);
const yes = (v) => /^(yes|y|true|1)$/i.test(text(v));

function rowsOf(ws) {
  if (!ws) return [];
  const head = [];
  ws.getRow(1).eachCell({ includeEmpty: true }, (c, i) => (head[i] = text(c.value).toLowerCase()));
  const out = [];
  ws.eachRow({ includeEmpty: false }, (row, n) => {
    if (n === 1) return;
    const o = { _row: n };
    head.forEach((h, i) => h && (o[h] = row.getCell(i).value));
    if (Object.entries(o).some(([k, v]) => k !== "_row" && text(v) !== "")) out.push(o);
  });
  return out;
}

export async function buildCatalogue(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const errors = [], warnings = [];
  const ws = wb.getWorksheet("Products");
  if (!ws) return { errors: ["No 'Products' tab found."], warnings };

  const settings = { gstNote: "Prices exclude GST.", priceLabel: "Sample price", sinceYear: null };
  for (const r of rowsOf(wb.getWorksheet("Settings"))) {
    const k = text(r.key), v = text(r.value);
    if (k === "gst_note" && v) settings.gstNote = v;
    if (k === "price_label" && v) settings.priceLabel = v;
    if (k === "since_year") {
      const n = num(r.value);
      if (n == null) settings.sinceYear = null;
      else if (Number.isNaN(n) || n < 1900 || n > 2100) errors.push("Settings: since_year must be a year like 1991, or blank.");
      else settings.sinceYear = n;
    }
  }

  const options = [];
  for (const r of rowsOf(wb.getWorksheet("Options"))) {
    if (!yes(r.active)) continue;
    const id = text(r.option_id), add = num(r.mock_add_inr);
    if (!id) continue;
    if (Number.isNaN(add) || (add != null && add < 0)) { errors.push(`Options row ${r._row}: invalid mock_add_inr for '${id}'.`); continue; }
    options.push({ id, name: text(r.option_name), group: text(r.group), appliesTo: list(r.applies_to), add: add ?? 0 });
  }
  const optIds = new Set(options.map((o) => o.id));

  const famBy = Object.fromEntries(FAMILIES.map((f) => [f.name.toLowerCase(), f.id]));
  const products = new Map(), seen = new Set();
  for (const r of rowsOf(ws)) {
    const at = `Products row ${r._row}`;
    const pid = text(r.product_id), mid = text(r.material_id);
    if (!pid || !mid) { errors.push(`${at}: product_id and material_id are required.`); continue; }
    if (seen.has(`${pid}/${mid}`)) { errors.push(`${at}: duplicate product/material '${pid}/${mid}'.`); continue; }
    seen.add(`${pid}/${mid}`);
    if (!yes(r.active)) continue;

    const family = famBy[text(r.family).toLowerCase()];
    if (!family) errors.push(`${at}: unknown family '${text(r.family)}'.`);
    const note = text(r.capability_note);
    if (!note) errors.push(`${at}: capability_note is missing.`);
    let finish = text(r.finish_key);
    if (!FINISHES.includes(finish)) { warnings.push(`${at}: unknown finish_key '${finish}', using rubber_wood.`); finish = "rubber_wood"; }
    let shape = text(r.shape).toLowerCase() || (family === "pallets" ? "pallet" : family === "crates" ? "crate" : "box");
    if (!SHAPES.includes(shape)) { errors.push(`${at}: shape must be box, crate or pallet.`); shape = "box"; }
    let basis = text(r.dimension_basis).toLowerCase() || "overall";
    if (!BASES.includes(basis)) { errors.push(`${at}: dimension_basis must be item, internal or overall.`); basis = "overall"; }

    const L = num(r.sample_l_mm), B = num(r.sample_b_mm), H = num(r.sample_h_mm), qty = num(r.sample_qty), price = num(r.mock_unit_inr);
    for (const [n, v] of [["sample_L_mm", L], ["sample_B_mm", B], ["sample_H_mm", H]])
      if (v == null || Number.isNaN(v) || v <= 0) errors.push(`${at}: ${n} must be a number above 0.`);
    if (Number.isNaN(qty) || (qty != null && qty <= 0)) errors.push(`${at}: sample_qty must be a number above 0.`);
    if (Number.isNaN(price) || (price != null && price <= 0)) errors.push(`${at}: mock_unit_inr must be a number above 0, or blank.`);
    const opts = list(r.construction_options);
    for (const o of opts) if (!optIds.has(o)) warnings.push(`${at}: option '${o}' is not active in the Options tab - ignored.`);

    if (!products.has(pid)) {
      products.set(pid, { id: pid, family, shape,
        name: { en: text(r.product_name) || pid, hi: text(r.product_name_hi), mr: text(r.product_name_mr) },
        images: list(r.images ?? r.photo_url), materials: [] });
    }
    const p = products.get(pid);
    for (const img of list(r.images ?? r.photo_url)) if (!p.images.includes(img)) p.images.push(img);
    p.materials.push({
      id: mid, name: text(r.material_name) || mid, finish,
      note: { en: note, hi: text(r.capability_note_hi), mr: text(r.capability_note_mr) },
      sample: { L, B, H, basis, qty: qty ?? 1 }, price,
      options: opts.filter((o) => optIds.has(o)),
    });
  }
  if (!products.size) errors.push("No active products found.");
  for (const p of products.values()) {
    for (const k of ["hi", "mr"]) if (!p.name[k]) delete p.name[k];
    for (const m of p.materials) for (const k of ["hi", "mr"]) if (!m.note[k]) delete m.note[k];
  }
  return { errors, warnings, catalogue: { families: FAMILIES, settings, options, products: [...products.values()] } };
}
