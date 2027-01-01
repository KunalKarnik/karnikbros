// Reads the pack tabs (Pack items, Packs, Pack inputs, Pack contents) into packs.json.
// Returns { packs, errors, warnings }. Errors here only stop packs.json from updating.
import { cellText, num, list, yes, tr, sheetRows } from "./catalogue.mjs";

const CATEGORIES = ["gifts", "stationery", "identity", "signs", "tapes", "events", "supplied"];
const PRINTS = ["", "logo", "name", "both"];
const RULE = /^(per:[a-z0-9_-]+(\*[a-z0-9_-]+)*(:\d+(\.\d+)?)?|every:[a-z0-9_-]+:\d+|fixed:\d+)$/;

// "White=0; Magic=100" (extra rupees) or "A4@210x297; A3@297x420" (sizes in mm)
function parseOptions(text, where, errors) {
  return cellText(text).split(";").map((s) => s.trim()).filter(Boolean).map((s) => {
    let m = s.match(/^(.*?)@\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)$/i);
    if (m) return { label: m[1].trim(), L: +m[2], B: +m[3] };
    m = s.match(/^(.*?)=\s*\+?(-?\d+(?:\.\d+)?)$/);
    if (m) return { label: m[1].trim(), add: +m[2] };
    errors.push(`${where}: option '${s}' should look like 'Label=100' or 'Label@210x297'.`);
    return null;
  }).filter(Boolean);
}

export function buildPacks(wb, catalogue) {
  const errors = [], warnings = [];
  const prods = new Map(catalogue.products.map((p) => [p.id, p]));
  const opts = new Map(catalogue.options.map((o) => [o.id, o]));

  const items = [];
  for (const r of sheetRows(wb.getWorksheet("Pack items"))) {
    if (!yes(r.active)) continue;
    const id = cellText(r.item_id), where = `Pack items row ${r._row}`;
    if (!id) continue;
    if (items.some((x) => x.id === id)) { errors.push(`${where}: item_id '${id}' is used twice.`); continue; }
    const cat = cellText(r.category).toLowerCase();
    if (!CATEGORIES.includes(cat)) errors.push(`${where}: category must be one of ${CATEGORIES.join(", ")}.`);
    const print = cellText(r.print).toLowerCase();
    if (!PRINTS.includes(print)) errors.push(`${where}: print must be logo, name, both or empty.`);
    const product = cellText(r.product_id) || null, variant = cellText(r.variant_id) || null, addon = cellText(r.addon_option) || null;
    const rate = num(r.approx_rate_inr);
    if (Number.isNaN(rate)) errors.push(`${where}: approx_rate_inr is not a number.`);
    if (product) {
      const p = prods.get(product);
      if (!p) errors.push(`${where}: product_id '${product}' is not an active product.`);
      else if (variant && !p.variants.some((v) => v.id === variant)) errors.push(`${where}: variant_id '${variant}' is not a variant of '${product}'.`);
      if (addon && !opts.has(addon)) errors.push(`${where}: addon_option '${addon}' is not in the Options tab.`);
      if (rate != null) warnings.push(`${where}: '${id}' is a product, so its price comes from the Products tab; approx_rate_inr is ignored.`);
    }
    const options = parseOptions(r.options, where, errors);
    const gst = num(r.gst_pct);
    items.push({
      id, cat, name: tr(r, "item_name"), unit: cellText(r.unit) || "pc",
      rate: product ? null : (rate ?? null), supplied: yes(r.supplied), print, options,
      product, variant, addon, hsn: cellText(r.hsn) || null, gst: gst == null || Number.isNaN(gst) ? null : gst,
      icon: cellText(r.icon) || "box", photo: cellText(r.photo) || null,
    });
  }
  const itemIds = new Set(items.map((i) => i.id));

  const inputs = new Map();
  for (const r of sheetRows(wb.getWorksheet("Pack inputs"))) {
    const pid = cellText(r.pack_id), id = cellText(r.input_id), where = `Pack inputs row ${r._row}`;
    if (!pid || !id) continue;
    const d = num(r.default);
    if (d == null || Number.isNaN(d) || d < 0) errors.push(`${where}: default must be a number.`);
    if (!inputs.has(pid)) inputs.set(pid, []);
    inputs.get(pid).push({ id, label: tr(r, "label"), default: d || 0 });
  }

  const contents = new Map();
  for (const r of sheetRows(wb.getWorksheet("Pack contents"))) {
    const pid = cellText(r.pack_id), item = cellText(r.item_id), where = `Pack contents row ${r._row}`;
    if (!pid || !item) continue;
    if (!itemIds.has(item)) { errors.push(`${where}: item '${item}' is not in Pack items.`); continue; }
    const rule = cellText(r.quantity_rule).replace(/\s+/g, "").toLowerCase();
    if (!RULE.test(rule)) { errors.push(`${where}: quantity_rule '${rule}' should look like per:people:1, every:racks:10 or fixed:2.`); continue; }
    const ins = (inputs.get(pid) || []).map((i) => i.id);
    if (!rule.startsWith("fixed")) for (const k of rule.split(":")[1].split("*"))
      if (!ins.includes(k)) errors.push(`${where}: '${k}' in the rule is not an input of pack '${pid}' (Pack inputs tab).`);
    const print = cellText(r.print).toLowerCase();
    if (!PRINTS.includes(print)) errors.push(`${where}: print must be logo, name, both or empty.`);
    if (!contents.has(pid)) contents.set(pid, []);
    contents.get(pid).push({ item, rule, on: yes(r.included), option: cellText(r.default_option) || null, print });
  }

  const packs = [];
  for (const r of sheetRows(wb.getWorksheet("Packs"))) {
    if (!yes(r.active)) continue;
    const id = cellText(r.pack_id), where = `Packs row ${r._row}`;
    if (!id) continue;
    if (!inputs.get(id)?.length) errors.push(`${where}: pack '${id}' has no rows in Pack inputs.`);
    if (!contents.get(id)?.length) errors.push(`${where}: pack '${id}' has no rows in Pack contents.`);
    const names = tr(r, "names_label");
    packs.push({
      id, order: num(r.order) || 0, name: tr(r, "pack_name"), for: tr(r, "for_whom"), line: tr(r, "description"),
      names: names.en ? names : null, icons: list(r.cover_icons), colour: cellText(r.colour) || "#1f4e9c",
      photo: cellText(r.photo) || null, inputs: inputs.get(id) || [], contents: contents.get(id) || [],
    });
  }
  packs.sort((a, b) => a.order - b.order);
  return { errors, warnings, packs: { version: 1, items, packs } };
}
