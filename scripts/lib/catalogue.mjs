// Reads the Products workbook (an .xlsx buffer) and returns { catalogue, errors, warnings }.
// Workbook v2: Products (one row per variant), Options, Units, Settings, HSN & GST, Lists.
// The site only ever sees the fields built here.
import ExcelJS from "exceljs";
import { buildPacks } from "./packs.mjs";

export const FAMILIES = [
  { id: "nameplates", name: "Nameplates, labels & equipment tags" },
  { id: "faceplates", name: "Instrument faceplates & panel graphics" },
  { id: "signage", name: "Safety & facility signage" },
  { id: "vinyl", name: "Vinyl decals & transfers" },
  { id: "frames", name: "Display frames & illuminated signs" },
  { id: "tapes", name: "Floor & safety tapes" },
  { id: "banners", name: "Banners, flags & fabric printing" },
];
export const FINISHES = ["metallic_bs", "sublimation_aluminium", "polycarbonate_reverse", "metallic_foil", "vinyl_print",
  "glow_photoluminescent", "transparency_film", "polycarbonate_print", "stainless_etched", "aluminium_etched",
  "reflective_print", "display_frame", "led_sign", "acrylic_sandwich", "floor_tape", "fabric_print", "print_board"];
export const VISUALS = ["adhesive", "stand-acrylic", "stand-aluminium", "magnet-back", "magnet-double", "none", "sunboard",
  "acp", "gloss", "matt", "holes", "studs", "chain"];
const RATE_UNITS = ["sqcm", "sqin", "quote"];
const METHODS = ["free", "area", "length", "stand", "quote"];
const FULL = "full-colour";
const DEFAULT_COLOURS = { black: "#111111", red: "#C62828", blue: "#1F4E9C", green: "#1E7A3C",
  "dark-green": "#1B4D2E", yellow: "#F2C200", white: "#FFFFFF" };

export const cellText = (v) => {
  if (v == null) return "";
  if (typeof v === "object") {
    if (v.richText) return v.richText.map((r) => r.text).join("").trim();
    if (v.text != null) return String(v.text).trim();
    if (v.result != null) return String(v.result).trim();
    if (v.formula != null) return "";
  }
  return String(v).trim();
};
export const num = (v) => {
  const t = cellText(v).replace(/[₹,\s%]/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};
export const list = (v) => cellText(v).split(/[;,]/).map((s) => s.trim()).filter(Boolean);
export const yes = (v) => /^(yes|y|true|1)$/i.test(cellText(v));
export const tr = (r, base) => {
  const o = { en: cellText(r[base]) };
  for (const l of ["hi", "mr"]) { const s = cellText(r[`${base}_${l}`]); if (s) o[l] = s; }
  return o;
};

export function sheetRows(ws) {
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

  // Colours (Lists tab: colour + hex).
  const colours = { ...DEFAULT_COLOURS }, cmyk = {};
  for (const r of sheetRows(wb.getWorksheet("Lists"))) {
    const n = cellText(r.colour).toLowerCase(), h = cellText(r.hex);
    if (n && /^#[0-9a-f]{6}$/i.test(h)) colours[n] = h.toUpperCase();
    const k = cellText(r.cmyk);
    if (n && k) {
      const v = k.split(/[,/ ]+/).map(Number);
      if (v.length === 4 && v.every((x) => x >= 0 && x <= 100)) cmyk[n] = v;
      else warnings.push(`Lists: cmyk for '${n}' should be four numbers 0-100, like 0,100,100,0.`);
    }
  }

  // Settings
  const settings = { priceQuantity: 1, maxLengthMm: 600, maxBreadthMm: 600, minSideMm: 10, minChargeInr: null,
    gstNote: "Prices exclude GST.", sqcmPerSqin: 6.4516, standBaseMinMm: 40, standBendMm: 5, standBasePct: 35 };
  const keyMap = { price_quantity: "priceQuantity", max_length_mm: "maxLengthMm", max_breadth_mm: "maxBreadthMm",
    min_side_mm: "minSideMm", stand_base_min_mm: "standBaseMinMm", stand_bend_mm: "standBendMm", stand_base_pct: "standBasePct", min_charge_inr: "minChargeInr", gst_note: "gstNote", sqcm_per_sqin: "sqcmPerSqin" };
  for (const r of sheetRows(wb.getWorksheet("Settings"))) {
    const key = cellText(r.key), k = keyMap[key];
    if (!k) continue;
    if (k === "gstNote") { settings.gstNote = cellText(r.value) || settings.gstNote; continue; }
    const n = num(r.value);
    if (n == null) { if (["minChargeInr", "maxLengthMm", "maxBreadthMm"].includes(k)) settings[k] = null; continue; }
    if (Number.isNaN(n) || n < 0) errors.push(`Settings: '${key}' must be a number.`);
    else settings[k] = n;
  }
  if (Math.abs(settings.sqcmPerSqin - 6.4516) > 1e-6) errors.push("Settings: sqcm_per_sqin must stay 6.4516.");

  // Units
  const units = [];
  for (const r of sheetRows(wb.getWorksheet("Units"))) {
    const id = cellText(r.unit_id), mm = num(r.mm_per_unit);
    if (!id) continue;
    if (!mm || Number.isNaN(mm)) { errors.push(`Units row ${r._row}: mm_per_unit must be a number.`); continue; }
    units.push({ id, label: tr(r, "label"), mm, use: /chain/i.test(cellText(r.use)) ? "chain" : "size", default: yes(r.is_default) });
  }
  if (!units.some((u) => u.use === "size")) units.push({ id: "mm", label: { en: "millimetres (mm)" }, mm: 1, use: "size", default: true });

  // HSN & GST reference
  const hsn = {};
  for (const r of sheetRows(wb.getWorksheet("HSN & GST"))) {
    const code = cellText(r.hsn_code);
    if (!/^\d{4,8}$/.test(code) || hsn[code]) continue;
    const rate = num(r.gst_rate_pct);
    hsn[code] = { description: cellText(r.description), rate: rate == null || Number.isNaN(rate) ? null : rate };
  }

  // Products (one row per variant). Rows without a product_id (section headings) are skipped.
  const famByName = Object.fromEntries(FAMILIES.map((f) => [f.name.toLowerCase(), f.id]));
  const products = new Map(), seen = new Set();
  for (const r of sheetRows(ws)) {
    const where = `Products row ${r._row}`;
    const pid = cellText(r.product_id), vid = cellText(r.variant_id) || "standard";
    if (!pid) continue;
    if (!/^[a-z0-9-]+$/.test(pid)) { if (cellText(r.product_name) || cellText(r.family)) errors.push(`${where}: product_id '${pid}' should be lowercase letters, numbers and dashes.`); continue; }
    const key = `${pid}/${vid}`;
    if (seen.has(key)) { errors.push(`${where}: duplicate product/variant '${key}'.`); continue; }
    seen.add(key);
    if (!yes(r.active)) continue;

    const family = famByName[cellText(r.family).toLowerCase()];
    if (!family) errors.push(`${where}: unknown family '${cellText(r.family)}'.`);
    const note = cellText(r.capability_note);
    if (!note) errors.push(`${where}: capability_note is missing.`);
    let finish = cellText(r.finish_key);
    if (!FINISHES.includes(finish)) { warnings.push(`${where}: unknown finish_key '${finish}', using print_board.`); finish = "print_board"; }

    const designer = yes(r.designer);
    let rateUnit = cellText(r.rate_unit).toLowerCase() || "quote";
    if (!RATE_UNITS.includes(rateUnit)) { errors.push(`${where}: rate_unit must be sqcm, sqin or quote.`); rateUnit = "quote"; }
    const rate = num(r.rate_inr);
    if (rateUnit !== "quote" && (rate == null || Number.isNaN(rate) || rate <= 0)) errors.push(`${where}: rate_inr must be a number above 0 when rate_unit is ${rateUnit}.`);
    const T = num(r.thickness_mm), fL = num(r.fixed_l_mm), fB = num(r.fixed_b_mm);
    for (const [n, v] of [["thickness_mm", T], ["fixed_L_mm", fL], ["fixed_B_mm", fB]])
      if (Number.isNaN(v) || (v != null && v <= 0)) errors.push(`${where}: ${n} must be a number above 0, or blank.`);
    if ((fL == null) !== (fB == null)) errors.push(`${where}: fill both fixed_L_mm and fixed_B_mm, or neither.`);

    const hsnCode = cellText(r.hsn_code).replace(/\.0+$/, "");
    if (hsnCode && !/^\d{4,8}$/.test(hsnCode)) errors.push(`${where}: hsn_code '${hsnCode}' should be 4 to 8 digits.`);
    let gst = num(r.gst_rate_pct);
    if (Number.isNaN(gst) || (gst != null && (gst < 0 || gst > 40))) { errors.push(`${where}: gst_rate_pct must be a percentage between 0 and 40.`); gst = null; }
    if (gst == null && hsn[hsnCode]?.rate != null) gst = hsn[hsnCode].rate;

    const extra = num(r.extra_colour_rate_inr), inc = num(r.included_colours), maxC = num(r.max_colours);
    for (const [n, v] of [["extra_colour_rate_inr", extra], ["included_colours", inc], ["max_colours", maxC]])
      if (Number.isNaN(v) || (v != null && v < 0)) errors.push(`${where}: ${n} must be a number, or blank.`);

    const cols = list(r.colours).map((c) => c.toLowerCase());
    const fullColour = cols.includes(FULL);
    for (const c of cols) if (c !== FULL && !colours[c]) errors.push(`${where}: colour '${c}' is not in the Lists tab.`);
    if (designer && !cols.length) warnings.push(`${where}: no colours listed, using black.`);

    const groups = list(r.option_groups);
    if (!products.has(pid)) {
      products.set(pid, { id: pid, family, designer, name: tr(r, "product_name"), images: list(r.images), variants: [] });
    } else {
      const p = products.get(pid);
      if (p.name.en !== cellText(r.product_name)) warnings.push(`${where}: product_name differs from earlier rows of '${pid}'.`);
      for (const img of list(r.images)) if (!p.images.includes(img)) p.images.push(img);
      p.designer = p.designer || designer;
    }
    products.get(pid).variants.push({
      id: vid, name: cellText(r.variant_name) || vid, designer, finish,
      thickness: T ?? null, fixed: fL && fB ? { L: fL, B: fB } : null, print: cellText(r.print_type),
      hsn: hsnCode || null, gst: gst ?? null,
      rate: rateUnit === "quote" ? null : rate, rateUnit,
      extraColourRate: extra || 0, includedColours: inc ?? 1, maxColours: maxC ?? null,
      groups, fullColour,
      colours: fullColour ? Object.keys(colours) : cols.length ? cols : ["black"],
      note: tr(r, "capability_note"),
    });
  }
  if (!products.size) errors.push("No active products found.");

  // Options (installation, mounting, backup, finish, chain)
  const options = [];
  const productIds = new Set(products.keys());
  for (const r of sheetRows(wb.getWorksheet("Options"))) {
    if (!yes(r.active)) continue;
    const id = cellText(r.option_id), where = `Options row ${r._row}`;
    if (!id) continue;
    const method = cellText(r.pricing_method).toLowerCase() || "free";
    if (!METHODS.includes(method)) { errors.push(`${where}: pricing_method must be free, area, length or quote.`); continue; }
    const rate = num(r.rate_inr), unit = cellText(r.rate_unit).toLowerCase() || null;
    if (["area", "length", "stand"].includes(method) && (rate == null || Number.isNaN(rate) || rate < 0)) { errors.push(`${where}: rate_inr is needed for '${id}'.`); continue; }
    if ((method === "area" || method === "stand") && !["sqcm", "sqin"].includes(unit)) { errors.push(`${where}: rate_unit must be sqcm or sqin for area pricing.`); continue; }
    if (method === "length" && !units.some((u) => u.id === unit)) { errors.push(`${where}: rate_unit '${unit}' is not in the Units tab.`); continue; }
    const factor = num(r.area_factor);
    const appliesTo = list(r.applies_to);
    for (const p of appliesTo) if (!productIds.has(p) && !seen.has(`${p}/standard`)) warnings.push(`${where}: '${p}' in applies_to is not an active product.`);
    let visual = cellText(r.visual_key);
    if (!VISUALS.includes(visual)) { warnings.push(`${where}: unknown visual_key '${visual}'.`); visual = "none"; }
    options.push({
      id, name: tr(r, "option_name"), group: cellText(r.group), selection: /optional/i.test(cellText(r.selection)) ? "optional" : "single",
      appliesTo, method, rate: ["area", "length", "stand"].includes(method) ? rate : null, unit: method === "free" || method === "quote" ? null : unit,
      factor: factor && !Number.isNaN(factor) ? factor : 1, default: yes(r.is_default), visual,
    });
  }
  // Every option group a priced variant asks for needs at least one option.
  for (const p of products.values()) for (const v of p.variants) for (const g of v.groups)
    if (!options.some((o) => o.group === g && o.appliesTo.includes(p.id))) warnings.push(`'${p.id}/${v.id}' lists option group '${g}' but no active option applies to it.`);

  const catalogue = { version: 2, families: FAMILIES, settings, units, hsn, colours, cmyk, options, products: [...products.values()] };
  // Packs are optional: only when the workbook has the pack tabs. Their problems never block the catalogue.
  const packs = wb.getWorksheet("Packs") ? buildPacks(wb, catalogue) : null;
  return { errors, warnings, catalogue, packs };
}
