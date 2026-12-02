// Reads the Products workbook (an .xlsx buffer) and returns { catalogue, errors, warnings }.
// The site only ever sees the fields built here.
import ExcelJS from "exceljs";

export const FAMILIES = [
  { id: "nameplates", name: "Nameplates, labels & equipment tags" },
  { id: "faceplates", name: "Instrument faceplates & panel graphics" },
  { id: "signage", name: "Safety & facility signage" },
  { id: "vinyl", name: "Vinyl decals & transfers" },
];
export const FINISHES = ["anodized_silver", "stainless_brushed", "glow_photoluminescent", "metalphoto_satin",
  "polycarbonate_matte", "acrylic_white", "pvc_white", "vinyl_cut", "print_board"];
const DEFAULT_COLOURS = { black: "#111111", red: "#C62828", blue: "#1F4E9C", green: "#1E7A3C",
  "dark-green": "#1B4D2E", yellow: "#F2C200", white: "#FFFFFF" };

const cellText = (v) => {
  if (v == null) return "";
  if (typeof v === "object") {
    if (v.richText) return v.richText.map((r) => r.text).join("");
    if (v.text != null) return String(v.text);
    if (v.result != null) return String(v.result);
  }
  return String(v).trim();
};
const num = (v) => {
  const t = cellText(v).replace(/[₹,\s]/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};
const list = (v) => cellText(v).split(/[;,]/).map((s) => s.trim()).filter(Boolean);
const yes = (v) => /^(yes|y|true|1)$/i.test(cellText(v));

function sheetRows(ws) {
  if (!ws) return [];
  const header = [];
  ws.getRow(1).eachCell({ includeEmpty: true }, (c, i) => (header[i] = cellText(c.value).toLowerCase()));
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (row, n) => {
    if (n === 1) return;
    const o = { _row: n };
    header.forEach((h, i) => h && (o[h] = row.getCell(i).value));
    if (Object.entries(o).some(([k, v]) => k !== "_row" && cellText(v) !== "")) rows.push(o);
  });
  return rows;
}

export async function buildCatalogue(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const errors = [], warnings = [];
  const ws = wb.getWorksheet("Products");
  if (!ws) return { errors: ["No 'Products' tab found."], warnings };

  // Colours palette (Lists tab, columns 'colour' + 'hex'); falls back to defaults.
  const colours = { ...DEFAULT_COLOURS };
  for (const r of sheetRows(wb.getWorksheet("Lists"))) {
    const n = cellText(r.colour).toLowerCase(), h = cellText(r.hex);
    if (n && /^#[0-9a-f]{6}$/i.test(h)) colours[n] = h.toUpperCase();
  }

  // Settings
  const settings = { priceFixedShare: 0.35, priceQuantity: 1, maxLengthMm: 600, maxBreadthMm: 600, minSideMm: 10,
    gstNote: "Prices exclude GST." };
  const keyMap = { price_fixed_share: "priceFixedShare", price_quantity: "priceQuantity", max_length_mm: "maxLengthMm",
    max_breadth_mm: "maxBreadthMm", min_side_mm: "minSideMm", gst_note: "gstNote" };
  for (const r of sheetRows(wb.getWorksheet("Settings"))) {
    const k = keyMap[cellText(r.key)];
    if (!k) continue;
    if (k === "gstNote") settings.gstNote = cellText(r.value) || settings.gstNote;
    else {
      const n = num(r.value);
      if (n == null || Number.isNaN(n) || n < 0) errors.push(`Settings: '${cellText(r.key)}' must be a number.`);
      else settings[k] = n;
    }
  }
  if (settings.priceFixedShare > 1) errors.push("Settings: price_fixed_share must be between 0 and 1.");

  // Options (add-ons)
  const options = [];
  for (const r of sheetRows(wb.getWorksheet("Options"))) {
    if (!yes(r.active)) continue;
    const id = cellText(r.option_id), add = num(r.mock_add_inr_per_plate);
    if (!id) continue;
    if (add == null || Number.isNaN(add) || add < 0) { errors.push(`Options row ${r._row}: invalid price for '${id}'.`); continue; }
    options.push({ id, name: cellText(r.option_name), group: cellText(r.group), add });
  }

  // Products
  const famByName = Object.fromEntries(FAMILIES.map((f) => [f.name.toLowerCase(), f.id]));
  const products = new Map(), seen = new Set();
  for (const r of sheetRows(ws)) {
    const where = `Products row ${r._row}`;
    const pid = cellText(r.product_id), mid = cellText(r.material_id);
    if (!pid || !mid) { errors.push(`${where}: product_id and material_id are required.`); continue; }
    const key = `${pid}/${mid}`;
    if (seen.has(key)) { errors.push(`${where}: duplicate product/material '${key}'.`); continue; }
    seen.add(key);
    if (!yes(r.active)) continue;

    const family = famByName[cellText(r.family).toLowerCase()];
    if (!family) errors.push(`${where}: unknown family '${cellText(r.family)}'.`);
    const note = cellText(r.capability_note);
    if (!note) errors.push(`${where}: capability_note is missing.`);
    let finish = cellText(r.finish_key);
    if (!FINISHES.includes(finish)) { warnings.push(`${where}: unknown finish_key '${finish}', using print_board.`); finish = "print_board"; }

    const designer = yes(r.designer);
    const L = num(r.sample_l_mm), B = num(r.sample_b_mm), T = num(r.sample_t_mm), price = num(r.mock_unit_inr);
    if (Number.isNaN(price) || (price != null && price <= 0)) errors.push(`${where}: mock_unit_inr must be a number above 0, or blank.`);
    if (designer) {
      for (const [n, v] of [["sample_L_mm", L], ["sample_B_mm", B], ["sample_T_mm", T]])
        if (v == null || Number.isNaN(v) || v <= 0) errors.push(`${where}: ${n} must be a number above 0 for designer products.`);
    }
    const thicknesses = list(r.thickness_options_mm).map(Number);
    if (thicknesses.some((t) => !Number.isFinite(t) || t <= 0)) errors.push(`${where}: thickness_options_mm has an invalid value.`);
    const cols = list(r.colours).map((c) => c.toLowerCase());
    for (const c of cols) if (!colours[c]) errors.push(`${where}: colour '${c}' is not in the Lists tab.`);
    if (designer && !cols.length) warnings.push(`${where}: no colours listed, using black.`);

    if (!products.has(pid)) {
      products.set(pid, {
        id: pid, family, designer,
        name: { en: cellText(r.product_name) || pid, hi: cellText(r.product_name_hi), mr: cellText(r.product_name_mr) },
        images: list(r.images), materials: [],
      });
    } else {
      const p = products.get(pid);
      if (p.name.en !== cellText(r.product_name)) warnings.push(`${where}: product_name differs from earlier rows of '${pid}'.`);
      for (const img of list(r.images)) if (!p.images.includes(img)) p.images.push(img);
      p.designer = p.designer || designer;
    }
    const sample = designer ? { L, B, T } : null;
    if (designer && thicknesses.length && !thicknesses.includes(T)) thicknesses.push(T);
    products.get(pid).materials.push({
      id: mid, name: cellText(r.material_name) || mid, finish,
      note: { en: note, hi: cellText(r.capability_note_hi), mr: cellText(r.capability_note_mr) },
      sample, price: designer ? price : null,
      thicknesses: thicknesses.sort((a, b) => a - b), colours: cols.length ? cols : ["black"],
    });
  }
  if (!products.size) errors.push("No active products found.");

  // Drop empty translations to keep the file small.
  for (const p of products.values()) {
    for (const k of ["hi", "mr"]) if (!p.name[k]) delete p.name[k];
    for (const m of p.materials) for (const k of ["hi", "mr"]) if (!m.note[k]) delete m.note[k];
  }

  return {
    errors, warnings,
    catalogue: { families: FAMILIES, settings, options, colours, products: [...products.values()] },
  };
}
