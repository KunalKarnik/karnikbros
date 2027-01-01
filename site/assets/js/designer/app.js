import { t, tIn, pick, esc, inr, lang, LANGS } from "../i18n.js";
import { initChrome } from "../common.js";
import { mountNav } from "../nav.js";
import { CONTACT, mailto, whatsapp } from "../config.js";
import { U } from "../urls.js";
import { TEMPLATES, DEFAULT_TEMPLATE, label } from "./templates.js";
import { FONTS, loadFonts, FINISHES, checkLayout, price, itemName, uid, fmt, fmtArea, inksUsed, optionGroups, chosen, optionCost, areaIn, standCut } from "./model.js";
import { svgMarkup, padFor, unitLabel } from "./render.js";
import { icon, views } from "./mounting.js";

initChrome();
mountNav("design");

const $ = (sel, el = document) => el.querySelector(sel);
const panel = $("#panel"), svg = $("#svg"), stage = $("#stage");
const STORE = "kb-design-v2";
let cat, s, selectedId = null, step = 1, dark = false;

// ---------------------------------------------------------------- state
const designProducts = () => cat.products.filter((p) => p.designer && p.variants.some((v) => v.designer));
const product = () => cat.products.find((p) => p.id === s.productId);
const variants = () => product().variants.filter((v) => v.designer);
const variant = () => variants().find((v) => v.id === s.variantId) || variants()[0];
const sel = () => s.elements.find((e) => e.id === selectedId);
const palette = () => [...variant().colours, "plate"];
const groups = () => optionGroups(product(), variant(), cat);
const picked = () => chosen(s, product(), variant(), cat);
const sizeUnits = () => cat.units.filter((u) => u.use === "size");
const chainUnit = () => cat.units.find((u) => u.use === "chain") || { id: "ft", label: { en: "feet (ft)" }, mm: 304.8 };
const unitMm = () => sizeUnits().find((u) => u.id === s.unit)?.mm || 1;
const toUnit = (mm) => +(mm / unitMm()).toFixed(s.unit === "mm" ? 1 : 2);
const L10N = { en: 0, hi: 1, mr: 2 };

function applyTemplate(id, keepSize = false) {
  const tpl = TEMPLATES.find((x) => x.id === id);
  s.templateId = id;
  if (!tpl) { s.elements = []; return; }
  if (!keepSize) { s.L = tpl.size.L; s.B = tpl.size.B; }
  s.corner = tpl.corners;
  if (/^holes-(\d)/.test(tpl.mounting)) s.holeCount = +tpl.mounting.slice(6);
  s.elements = tpl.build().map((e) => ({ ...e, id: uid(), ...(e.type === "text" ? { lang: s.plateLang, text: e.key ? label(e.key, s.plateLang) : e.text } : {}) }));
  fitSize(); fitColours();
  selectedId = null;
}

function newDesign(productId, variantId) {
  const p = designProducts().find((x) => x.id === productId) || designProducts()[0];
  const vs = p.variants.filter((v) => v.designer);
  const v = vs.find((x) => x.id === variantId) || vs.find((x) => x.rate != null) || vs[0];
  const unit = sizeUnits().find((u) => u.default)?.id || "mm";
  s = {
    v: 2, productId: p.id, variantId: v.id, finish: v.finish, L: 100, B: 50, unit, corner: 3,
    choices: {}, chain: { on: false, length: 2 }, holeCount: 4, holeD: 4, holeInset: 5,
    plateLang: s?.plateLang || lang(), elements: [], qty: 1, templateId: null,
    details: { name: "", company: "", phone: "", email: "", notes: "" },
  };
  applyTemplate(DEFAULT_TEMPLATE[p.id] || "nameplate");
}

// Keep colours inside the variant's palette, and size inside fixed sizes.
function fitColours() {
  const pal = palette(), first = pal[0];
  const fix = (c) => (c == null ? c : pal.includes(c) ? c : first);
  for (const e of s.elements) {
    if (e.type === "text" || e.type === "line") e.colour = fix(e.colour);
    if (e.type === "rect") { e.fill = fix(e.fill); e.stroke = fix(e.stroke); }
  }
}
function fitSize() {
  const fx = variant().fixed;
  if (fx && (s.L !== fx.L || s.B !== fx.B)) { const oL = s.L, oB = s.B; s.L = fx.L; s.B = fx.B; scaleElements(oL, oB); }
}
// Resize the wording and graphics with the plate, so a layout never spills off a smaller plate.
// Scaling always starts from the layout as it was before the current run of size edits,
// so typing a length then a breadth (or shrinking and growing back) gives the same result.
let sizeBase = null, resizing = false;
function scaleElements(oL, oB) {
  if (!sizeBase) sizeBase = { L: oL, B: oB, els: structuredClone(s.elements) };
  const sx = s.L / sizeBase.L, sy = s.B / sizeBase.B, k = Math.min(sx, sy);
  if (!Number.isFinite(k)) return;
  const r = (n) => +n.toFixed(4);
  s.elements = sizeBase.els.map((b) => {
    const e = { ...b };
    if (e.type === "line") { e.x1 = r(b.x1 * sx); e.x2 = r(b.x2 * sx); e.y1 = r(b.y1 * sy); e.y2 = r(b.y2 * sy); e.sw = r(b.sw * k); return e; }
    e.x = r(b.x * sx); e.y = r(b.y * sy);
    if (e.type === "text") e.size = r(b.size * k);
    if (e.type === "rect") { e.w = r(b.w * sx); e.h = r(b.h * sy); e.sw = r(b.sw * k); }
    if (e.type === "logo") { e.w = r(b.w * k); e.h = r(b.h * k); }
    return e;
  });
  resizing = true;
}
// Derived flags used by the drawing code.
function derive() {
  const v = variant(), ch = picked();
  s.finish = v.finish;
  s._holes = ch.some((o) => o.visual === "holes") ? s.holeCount : 0;
  s._chain = ch.some((o) => o.visual === "chain");
  s._finishSel = ch.find((o) => o.visual === "gloss" || o.visual === "matt")?.visual || null;
  return ch;
}

let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE, JSON.stringify(s)); }
    catch { try { localStorage.setItem(STORE, JSON.stringify({ ...s, elements: s.elements.filter((e) => e.type !== "logo") })); } catch {} }
  }, 300);
}

// ---------------------------------------------------------------- stage
function renderStage() {
  if (!resizing) sizeBase = null;   // any other edit starts a new base
  resizing = false;
  derive();
  const issues = checkLayout(s);
  const pad = padFor(s);
  svg.setAttribute("viewBox", `${-pad} ${-pad} ${s.L + 2 * pad} ${s.B + 2 * pad}`);
  const glow = dark && !!FINISHES[s.finish]?.dark;
  svg.innerHTML = svgMarkup(s, cat, { selectedId, issues, dark: glow });
  stage.classList.toggle("dark", glow);
  $("#glow-toggle").hidden = !FINISHES[s.finish]?.dark;
  const v = variant();
  $("#stage-info").textContent = `${unitLabel(s.L, s.unit).replace(/ \w+$/, "")} × ${unitLabel(s.B, s.unit)}${v.thickness ? ` · ${+v.thickness.toFixed(2)} mm` : ""} · ${t("d.area")} ${fmtArea(areaIn(s, "sqcm"))} ${t("u.sqcm")} / ${fmtArea(areaIn(s, "sqin"))} ${t("u.sqin")}`;
  renderChecks(issues);
  renderPrice();
  syncItemList(issues);
  scheduleViews();
  save();
}

let viewsFrame = 0;
function scheduleViews() {
  cancelAnimationFrame(viewsFrame);
  viewsFrame = requestAnimationFrame(renderViews);
}
function renderViews() {
  const v = views(s, cat, product(), variant(), picked());
  const html = `<figure><div class="vbox">${v.side}</div><figcaption>${t("v.side")} <span>${t("v.notToScale")}</span></figcaption></figure>
    <figure><div class="vbox">${v.installed}</div><figcaption>${t("v.installed")}</figcaption></figure>`;
  for (const id of ["views", "views-m"]) { const el = document.getElementById(id); if (el) el.innerHTML = html; }
}

function colourIssue() {
  const v = variant(), n = inksUsed(s).length;
  return v.maxColours && !v.fullColour && n > v.maxColours ? t("d.warnColours", { n: v.maxColours, m: n }) : null;
}
function renderChecks(issues) {
  const box = $("#checks");
  if (!box) return;
  const ci = colourIssue();
  if (!issues.length && !ci) { box.innerHTML = `<li>${t("d.ok")}</li>`; return; }
  box.innerHTML = (ci ? `<li class="bad">${esc(ci)}</li>` : "") + issues.map((i) => {
    const el = s.elements.find((e) => e.id === i.id);
    return `<li class="bad" data-select="${i.id}">${esc(t({ hole: "d.warnHole", overlap: "d.warnOverlap" }[i.kind] || "d.warnEdge", { n: itemName(el, t) }))}</li>`;
  }).join("");
}

const optName = (o) => pick(o.name);
const unitName = (u) => t("u." + u);
const taxLine = (v = variant()) => [v.hsn ? t("tax.hsn", { c: v.hsn }) : null, v.gst != null ? t("tax.gst", { r: v.gst }) : t("tax.gstTbc")].filter(Boolean).join(" · ");

function priceHint(o) {
  if (o.method === "free") return t("d.noCharge");
  if (o.method === "quote") return t("d.quoted");
  if (o.method === "length") return t("d.perUnit", { p: inr2(o.rate), u: unitName(o.unit) });
  return "+" + inr(optionCost(o, s, cat.settings));
}
const inr2 = (n) => "₹" + (Number.isInteger(n) ? n.toLocaleString("en-IN") : n.toFixed(2));

// Stand material is the label's length stretched by the option's factor, at the label's breadth.
const isStand = (o) => o.method === "stand";
const standSize = (o, u = s.unit) => {
  if (!isStand(o)) return "";
  const c = standCut(s, cat.settings);
  return `${unitLabel(c.w, u).replace(/ \w+$/, "")} × ${unitLabel(c.h, u)}`;
};

function renderPrice() {
  const box = $("#price");
  if (!box) return;
  const v = variant(), r = price(s, product(), v, cat);
  // Always-visible bar at the bottom of the panel: the price and the send button.
  const bar = $("#pricebar");
  if (bar) bar.innerHTML = `<a href="#price" class="pb-price">${r.kind === "price"
      ? `<strong>${inr(r.total)}</strong><span>${t("d.perPlate")}${r.hasQuote ? " " + t("d.plusQuoted") : ""} · ${t("d.noGst")}</span>`
      : `<strong class="small">${r.kind === "bulk" ? t("d.pbBulk") : t("d.onRequest")}</strong><span>${t("d.pbDetails")}</span>`}</a>
    <button class="btn primary" id="order2">${t("d.pbSend")}</button>`;
  const gst = (cat.settings.gstNote === "Prices exclude GST." ? t("d.gst") : esc(cat.settings.gstNote)) + ` <span class="tax">${esc(taxLine(v))}</span>`;
  if (r.kind === "price") {
    const lines = [`<span>${t("d.baseLine", { a: fmtArea(r.area), u: unitName(r.unit), r: inr2(r.rate), p: inr(r.base) })}</span>`];
    for (const l of r.lines) {
      if (l.kind === "colours") lines.push(`<span>+ ${inr(l.add)} · ${t("d.extraColoursRate", { n: l.n, r: inr2(l.rate), u: unitName(l.unit) })}</span>`);
      else if (l.kind === "quote") lines.push(`<span>+ ${esc(optName(l.option))}: ${t("d.quoted").toLowerCase()}</span>`);
      else lines.push(`<span>+ ${inr(l.add)} · ${esc(optName(l.option))}${l.option.method === "length" ? ` (${fmt(s.chain.length)} ${unitName(l.option.unit)})` : ""}${standSize(l.option) ? ` (${t("d.cut")} ${standSize(l.option)})` : ""}</span>`);
    }
    if (r.minApplied) lines.push(`<span>${t("d.minCharge")}</span>`);
    box.innerHTML = `<div><span class="amount">${inr(r.total)}</span><span class="per">${t("d.perPlate")}${r.hasQuote ? " " + t("d.plusQuoted") : ""}</span></div>
      <p class="basis">${lines.join("")}</p>
      <p class="fine">${gst} ${t("d.disclaimer")}</p>`;
  } else {
    const msg = r.kind === "bulk" ? t("d.bulk") : r.kind === "oversize" ? t("d.oversize", { max: unitLabel(cat.settings.maxLengthMm, s.unit) }) : t("d.onRequest");
    box.innerHTML = `<p class="msg">${msg}</p><p class="fine">${gst}</p>`;
  }
}

function syncItemList(issues = checkLayout(s)) {
  const ul = $("#items");
  if (!ul) return;
  const bad = new Set(issues.map((i) => i.id));
  const kind = { text: "T", rect: "▭", line: "—", logo: "◩" };
  if (dragging) return;   // don't rebuild the list under the pointer
  ul.innerHTML = visibleLayers().reverse().map((e) => `<li data-id="${e.id}"><button data-select="${e.id}" aria-current="${e.id === selectedId}">
    <span class="kind">${kind[e.type]}</span><span class="nm">${esc(itemName(e, t))}</span>${bad.has(e.id) ? `<span class="warn">!</span>` : ""}</button>
    <span class="grip" aria-hidden="true" title="${esc(t("d.dragLayer"))}"></span></li>`).join("");
}
// Layers shown in the list (helper colons and rules stay hidden unless selected or flagged), back to front.
function visibleLayers() {
  const bad = new Set(checkLayout(s).map((i) => i.id));
  return s.elements.filter((e) => !e.aux || e.id === selectedId || bad.has(e.id));
}
// Move element `id` so it sits just in front of `behindId` (or at the very back when null).
function placeLayer(id, behindId) {
  const el = s.elements.find((e) => e.id === id);
  if (!el || id === behindId) return;
  const rest = s.elements.filter((e) => e !== el);
  const at = behindId == null ? 0 : rest.findIndex((e) => e.id === behindId) + 1;
  rest.splice(at, 0, el);
  s.elements = rest;
}
// One step forward/back among the layers in the list.
function stepLayer(id, dir) {
  const vis = visibleLayers(), i = vis.findIndex((e) => e.id === id);
  if (i < 0) return;
  if (dir > 0 && i < vis.length - 1) placeLayer(id, vis[i + 1].id);
  if (dir < 0 && i > 0) placeLayer(id, i - 2 >= 0 ? vis[i - 2].id : null);
}

// Drag to reorder: rows follow the pointer; on release the layer order is rewritten.
let dragging = null;
panel.addEventListener("pointerdown", (ev) => {
  const li = ev.target.closest("#items li[data-id]");
  if (!li || ev.button > 0) return;
  const onGrip = !!ev.target.closest(".grip");
  if (!onGrip && ev.pointerType !== "mouse") return;      // touch: drag by the grip, so the list can still scroll
  const ul = li.parentElement;
  dragging = { li, ul, id: li.dataset.id, y0: ev.clientY, started: false, pid: ev.pointerId, grip: onGrip };
  if (onGrip) ev.preventDefault();
});
addEventListener("pointermove", (ev) => {
  const d = dragging;
  if (!d || ev.pointerId !== d.pid) return;
  if (!d.started) {
    if (Math.abs(ev.clientY - d.y0) < 5) return;
    d.started = true;
    d.li.classList.add("dragging"); d.ul.classList.add("sorting");
    try { d.li.setPointerCapture?.(ev.pointerId); } catch {}
  }
  ev.preventDefault();
  const r = d.ul.getBoundingClientRect();
  if (ev.clientY < r.top + 24) d.ul.scrollTop -= 8; else if (ev.clientY > r.bottom - 24) d.ul.scrollTop += 8;
  for (const other of d.ul.children) {
    if (other === d.li) continue;
    const b = other.getBoundingClientRect();
    if (ev.clientY > b.top && ev.clientY < b.bottom) {
      const after = ev.clientY > b.top + b.height / 2;
      d.ul.insertBefore(d.li, after ? other.nextSibling : other);
      break;
    }
  }
}, { passive: false });
function endLayerDrag(ev) {
  const d = dragging;
  if (!d || (ev && ev.pointerId !== d.pid)) return;
  dragging = null;
  d.li.classList.remove("dragging"); d.ul.classList.remove("sorting");
  if (!d.started) return;
  suppressClick = true; setTimeout(() => (suppressClick = false), 0);
  // The list is front-first: the row below the dragged one is the layer it now sits in front of.
  const below = d.li.nextElementSibling?.dataset.id ?? null;
  placeLayer(d.id, below);
  selectedId = d.id;
  refreshEditor(); renderStage();
}
let suppressClick = false;
addEventListener("pointerup", endLayerDrag);
addEventListener("pointercancel", endLayerDrag);

// ---------------------------------------------------------------- panel
const num = (id, v, attrs = "") => `<input type="number" inputmode="decimal" id="${id}" value="${fmt(v)}" ${attrs}>`;
const swatches = (name, current, withNone = false) => {
  const opts = (withNone ? [null] : []).concat(palette());
  return `<div class="swatches" data-swatch="${name}">${opts.map((c) => {
    const cls = c == null ? "none" : c === "plate" ? "plate" : "";
    const title = c == null ? t("d.none") : c === "plate" ? t("d.plateInk") : c;
    const bg = c && c !== "plate" ? `style="background:${cat.colours[c]}"` : "";
    return `<button type="button" class="sw ${cls}" ${bg} data-v="${c ?? ""}" title="${esc(title)}" aria-label="${esc(title)}" aria-pressed="${(current ?? null) === c}"></button>`;
  }).join("")}</div>`;
};

function editorHTML() {
  const e = sel();
  if (!e) return `<p class="hint">${t("d.select")}</p>`;
  const nudge = `<div class="move-row">
      <div><div class="field" style="margin:0"><span>${t("d.nudge")}</span></div>
      <div class="nudge"><button class="up" data-nudge="0,-1" aria-label="up">↑</button><button class="left" data-nudge="-1,0" aria-label="left">←</button><button class="down" data-nudge="0,1" aria-label="down">↓</button><button class="right" data-nudge="1,0" aria-label="right">→</button></div></div>
      <label class="field" style="margin:0;flex:1"><span>${t("d.step")}</span><select id="e-step">${[0.5, 1, 5].map((v) => `<option ${v === step ? "selected" : ""} value="${v}">${v} mm</option>`).join("")}</select></label>
    </div>`;
  const pos = (a, b) => `<div class="row"><label class="field"><span>X (mm)</span>${num("e-" + a, e[a], 'step="0.5"')}</label><label class="field"><span>Y (mm)</span>${num("e-" + b, e[b], 'step="0.5"')}</label></div>`;
  const layerBtns = `<button class="btn small ghost" id="e-fwd" title="${esc(t("d.forward"))}">${t("d.forward")}</button><button class="btn small ghost" id="e-back" title="${esc(t("d.backward"))}">${t("d.backward")}</button>`;
  const tail = `<div class="btn-row">${layerBtns}<button class="btn small ghost" id="e-dup">${t("d.duplicate")}</button><button class="btn small ghost" id="e-del">${t("d.delete")}</button></div>`;

  if (e.type === "text") {
    return `<div class="editor">
      <label class="field"><span>${t("d.text")}</span><input type="text" id="e-text" value="${esc(e.text)}" lang="${e.lang || s.plateLang}"></label>
      <div class="row">
        <label class="field"><span>${t("d.font")}</span><select id="e-font">${Object.entries(FONTS).map(([k, f]) => `<option value="${k}" ${k === e.font ? "selected" : ""}>${f.name}</option>`).join("")}</select></label>
        <label class="field"><span>${t("d.textLang")}</span><select id="e-lang">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === (e.lang || s.plateLang) ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      </div>
      <div class="row">
        <label class="field"><span>${t("d.textSize")}</span>${num("e-size", e.size, 'step="0.5" min="1"')}</label>
        <div class="field"><span>${t("d.weight")}</span><div class="seg"><button data-bold="0" aria-pressed="${!e.bold}">${t("d.regular")}</button><button data-bold="1" aria-pressed="${!!e.bold}"><b>${t("d.bold")}</b></button></div></div>
      </div>
      <div class="field"><span>${t("d.align")}</span><div class="seg" id="e-align">${[["start", "d.left"], ["middle", "d.centre"], ["end", "d.right"]].map(([v, k]) =>
        `<button data-v="${v}" aria-pressed="${e.align === v}">${t(k)}</button>`).join("")}</div></div>
      <div class="field"><span>${t("d.colour")}</span>${swatches("colour", e.colour)}</div>
      ${pos("x", "y")}${nudge}${tail}</div>`;
  }
  if (e.type === "rect") {
    return `<div class="editor">
      ${pos("x", "y")}
      <div class="row"><label class="field"><span>${t("d.width")}</span>${num("e-w", e.w, 'step="0.5" min="0.5"')}</label><label class="field"><span>${t("d.height")}</span>${num("e-h", e.h, 'step="0.5" min="0.5"')}</label></div>
      <div class="field"><span>${t("d.fill")}</span>${swatches("fill", e.fill, true)}</div>
      <div class="field"><span>${t("d.outline")}</span>${swatches("stroke", e.stroke, true)}</div>
      <label class="field"><span>${t("d.lineW")}</span>${num("e-sw", e.sw, 'step="0.1" min="0.1"')}</label>
      ${nudge}${tail}</div>`;
  }
  if (e.type === "line") {
    return `<div class="editor">
      <div class="row"><label class="field"><span>X1</span>${num("e-x1", e.x1, 'step="0.5"')}</label><label class="field"><span>Y1</span>${num("e-y1", e.y1, 'step="0.5"')}</label></div>
      <div class="row"><label class="field"><span>X2</span>${num("e-x2", e.x2, 'step="0.5"')}</label><label class="field"><span>Y2</span>${num("e-y2", e.y2, 'step="0.5"')}</label></div>
      <label class="field"><span>${t("d.lineW")}</span>${num("e-sw", e.sw, 'step="0.1" min="0.1"')}</label>
      <div class="field"><span>${t("d.colour")}</span>${swatches("colour", e.colour)}</div>
      ${nudge}${tail}</div>`;
  }
  if (e.type === "logo") {
    return `<div class="editor">${pos("x", "y")}
      <label class="field"><span>${t("d.width")}</span>${num("e-lw", e.w, 'step="0.5" min="2"')}</label>
      <p class="hint">${esc(e.file.name)} · ${e.file.w} × ${e.file.h} px</p>
      <label class="btn small ghost" style="cursor:pointer;margin-bottom:12px">${t("d.replaceLogo")}<input type="file" id="e-logo-file" accept="image/png,image/jpeg" hidden></label>
      ${nudge}<div class="btn-row">${layerBtns}<button class="btn small ghost" id="e-del">${t("d.delete")}</button></div></div>`;
  }
  return "";
}

function optionSection(g, chainG = null) {
  const o0 = g.options[0];
  if (o0.selection === "optional") {
    const on = !!s.chain.on;
    return `<section class="sec">
      <h2>${t("g." + g.id)}</h2>
      ${g.options.map((o) => `<button class="opt-tile wide" data-chain="1" aria-pressed="${on}">${icon(o.visual)}<span class="nm">${esc(optName(o))}<small>${priceHint(o)}</small></span><span class="tick" aria-hidden="true"></span></button>`).join("")}
      ${on ? `<div class="row" style="margin-top:12px"><label class="field"><span>${t("d.chainLen", { u: chainUnit().id })}</span>${num("chainLen", s.chain.length, 'min="0.5" step="0.5"')}</label>
        <p class="hint" style="margin:0 0 12px">${t("d.chainNote")}</p></div>` : ""}
    </section>`;
  }
  const cur = picked().find((o) => o.group === g.id);
  const holes = cur?.visual === "holes";
  return `<section class="sec">
    <h2>${t("g." + g.id)}</h2>
    <div class="opt-tiles" data-group="${g.id}">${g.options.map((o) => `<button class="opt-tile" data-opt="${o.id}" aria-pressed="${cur?.id === o.id}">${icon(o.visual)}<span class="nm">${esc(optName(o))}<small>${priceHint(o)}</small></span></button>`).join("")}
      ${chainG ? chainG.options.map((o) => `<button class="opt-tile add-on" data-chain="1" aria-pressed="${!!s.chain.on}">${icon(o.visual)}<span class="nm">${esc(optName(o))}<small>${t("d.addOn")} · ${priceHint(o)}</small></span><span class="tick" aria-hidden="true"></span></button>`).join("") : ""}</div>
    ${chainG && s.chain.on ? `<div class="row" style="margin-top:12px"><label class="field"><span>${t("d.chainLen", { u: chainUnit().id })}</span>${num("chainLen", s.chain.length, 'min="0.5" step="0.5"')}</label>
      <p class="hint" style="margin:0 0 12px">${t("d.chainNote")}</p></div>` : ""}
    ${holes ? `<div class="field" style="margin-top:12px"><span>${t("d.holeCount")}</span><div class="seg" id="hole-count">
        <button data-v="2" aria-pressed="${s.holeCount === 2}">${t("d.holes2")}</button><button data-v="4" aria-pressed="${s.holeCount === 4}">${t("d.holes4")}</button></div></div>
      <div class="row">
      <label class="field"><span>${t("d.holeD")}</span><select id="holeD">${[3, 4, 5, 6].map((v) => `<option ${v === +s.holeD ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="field"><span>${t("d.holeInset")}</span>${num("holeInset", s.holeInset, 'min="2" step="0.5"')}</label></div>` : ""}
  </section>`;
}

// The hanging chain is an add-on: it sits inside the first installation / fixing / backing group.
function optionSections() {
  const gs = groups();
  const chainG = gs.find((g) => g.options[0].selection === "optional");
  const host = gs.find((g) => g !== chainG && ["installation", "mounting", "backup"].includes(g.id));
  return gs.filter((g) => !(chainG && host && g === chainG)).map((g) => optionSection(g, g === host ? chainG : null)).join("");
}

function renderPanel() {
  const p = product(), v = variant(), vs = variants();
  const logo = s.elements.find((e) => e.type === "logo");
  const fixed = !!v.fixed, u = s.unit;
  derive();
  panel.innerHTML = `
  <section class="sec">
    <a href="${U.products(lang())}" class="hint" style="text-decoration:none">${t("d.back")}</a>
    <label class="field" style="margin-top:14px"><span>${t("d.product")}</span>
      <select id="product">${designProducts().map((x) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(pick(x.name))}</option>`).join("")}</select></label>
    ${vs.length > 1 ? `<label class="field"><span>${t("d.variant")}</span>
      <select id="variant">${vs.map((x) => `<option value="${x.id}" ${x.id === v.id ? "selected" : ""}>${esc(x.name)}${x.rate == null ? ` · ${t("d.onRequest")}` : ""}</option>`).join("")}</select></label>` : ""}
    <p class="hint">${esc(pick(v.note))}</p>
    <p class="tax-chip">${esc(taxLine(v))}${v.print ? ` · ${esc(v.print)}` : ""}</p>
  </section>

  <section class="sec">
    <h2>${t("d.template")}</h2>
    <div class="row tpl-row">
      <label class="field"><span class="sr-only">${t("d.template")}</span><select id="template">
        ${s.templateId == null ? `<option value="" disabled selected>${t("d.choose")}</option>` : ""}
        ${TEMPLATES.map((x) => `<option value="${x.id}" ${s.templateId === x.id ? "selected" : ""}>${esc(x.name[L10N[lang()]])}</option>`).join("")}
        <option value="__blank" ${s.templateId === "" ? "selected" : ""}>${t("d.blank")}</option></select></label>
      <label class="field"><span class="sr-only">${t("d.tplLang")}</span><select id="plate-lang" aria-label="${t("d.tplLang")}">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === s.plateLang ? "selected" : ""}>${v}</option>`).join("")}</select></label>
    </div>
    <p class="hint" style="margin:0">${t("d.tplLangHint")}</p>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>${t("d.size")}</h2>
      <label class="unit"><span class="sr-only">${t("d.unit")}</span><select id="unit" aria-label="${t("d.unit")}">${sizeUnits().map((x) => `<option value="${x.id}" ${x.id === u ? "selected" : ""}>${esc(pick(x.label))}</option>`).join("")}</select></label></div>
    <div class="${v.thickness ? "row3" : "row"}">
      <label class="field"><span>${t("d.length")} (${u})</span>${num("L", toUnit(s.L), `min="${toUnit(cat.settings.minSideMm)}" step="${u === "mm" ? 1 : u === "cm" ? 0.1 : 0.05}" ${fixed ? "disabled" : ""}`)}</label>
      <label class="field"><span>${t("d.breadth")} (${u})</span>${num("B", toUnit(s.B), `min="${toUnit(cat.settings.minSideMm)}" step="${u === "mm" ? 1 : u === "cm" ? 0.1 : 0.05}" ${fixed ? "disabled" : ""}`)}</label>
      ${v.thickness ? `<div class="field"><span>${t("d.thickness")}</span><output class="ro">${+v.thickness.toFixed(3)} mm</output></div>` : ""}
    </div>
    ${fixed ? "" : `<div class="field"><span>${t("d.orientation")}</span><div class="seg" id="orient">
        <button data-v="landscape" aria-pressed="${s.L >= s.B}">${t("d.landscape")}</button><button data-v="portrait" aria-pressed="${s.B > s.L}">${t("d.portrait")}</button></div></div>`}
    ${fixed ? `<p class="hint" style="margin:-4px 0 12px">${t("d.fixedSize")}</p>` : `<label class="check"><input type="checkbox" id="scale-content" ${s.scaleContent !== false ? "checked" : ""}> ${t("d.scaleContent")}</label>`}
    <div class="${s.corner ? "row" : ""}">
      <div class="field"><span>${t("d.corners")}</span><div class="seg" id="corners">
        <button data-v="0" aria-pressed="${!s.corner}">${t("d.square")}</button><button data-v="1" aria-pressed="${!!s.corner}">${t("d.rounded")}</button></div></div>
      ${s.corner ? `<label class="field"><span>${t("d.radius")}</span>${num("corner", s.corner, 'min="0.5" step="0.5"')}</label>` : ""}
    </div>
  </section>


  <section class="sec">
    <h2>${t("d.content")}</h2>
    <div class="btn-row" style="margin-bottom:12px">
      <button class="btn small ghost" data-add="text">${t("d.addText")}</button><button class="btn small ghost" data-add="bar">${t("d.addBar")}</button>
      <button class="btn small ghost" data-add="box">${t("d.addBox")}</button><button class="btn small ghost" data-add="line">${t("d.addLine")}</button>
    </div>
    <p class="hint" style="margin:0 0 6px">${t("d.layersHint")}</p>
    <ul class="items" id="items" aria-label="${t("d.items")}"></ul>
    <div id="editor">${editorHTML()}</div>
  </section>

  <section class="sec">
    <h2>${t("d.logo")}</h2>
    <label class="btn small ghost" style="cursor:pointer">${logo ? t("d.addAnotherLogo") : t("d.addLogo")}<input type="file" id="logo-file" accept="image/png,image/jpeg" multiple hidden></label>
    <p class="hint">${t("d.logoNote")}</p>
  </section>

  <section class="sec">
    <h2>${t("d.check")}</h2>
    <ul class="checks" id="checks"></ul>
  </section>
  ${optionSections()}
  ${groups().length ? `<div class="views m" id="views-m" aria-label="${t("v.side")}"></div>` : ""}

  <section class="sec price-box">
    <h2>${t("d.price")}</h2>
    <div id="price"></div>
  </section>

  <section class="sec">
    <h2>${t("d.sendHead")}</h2>
    <label class="field"><span>${t("d.qty")}</span>${num("qty", s.qty, 'min="1" step="1" inputmode="numeric"')}</label>
    <details ${Object.values(s.details).some(Boolean) ? "open" : ""}>
      <summary>${t("d.details")}</summary>
      <div class="row"><label class="field"><span>${t("d.name")}</span><input type="text" data-detail="name" value="${esc(s.details.name)}" autocomplete="name"></label>
      <label class="field"><span>${t("d.company")}</span><input type="text" data-detail="company" value="${esc(s.details.company)}" autocomplete="organization"></label></div>
      <div class="row"><label class="field"><span>${t("d.phone")}</span><input type="tel" data-detail="phone" value="${esc(s.details.phone)}" autocomplete="tel"></label>
      <label class="field"><span>${t("d.emailF")}</span><input type="email" data-detail="email" value="${esc(s.details.email)}" autocomplete="email"></label></div>
      <label class="field"><span>${t("d.notes")}</span><textarea data-detail="notes">${esc(s.details.notes)}</textarea></label>
    </details>
    <div class="actions">
      <button class="btn primary" id="order">${t("d.order")}</button>
      <button class="btn" id="preview">${t("d.preview")}</button>
      <button class="btn ghost small" id="reset">${t("d.reset")}</button>
    </div>
  </section>
  <div class="pricebar" id="pricebar" aria-live="polite"></div>`;
  renderStage();
}

function refreshOptionHints() {
  for (const g of groups()) for (const o of g.options) {
    const b = panel.querySelector(`[data-opt="${o.id}"] small`);
    if (b) b.textContent = priceHint(o);
  }
}
function refreshEditor() {
  const ed = $("#editor");
  if (ed) ed.innerHTML = editorHTML();
}
function select(id) {
  selectedId = id;
  refreshEditor();
  renderStage();
}
function syncPositionInputs() {
  const e = sel();
  if (!e) return;
  for (const k of ["x", "y", "x1", "y1", "x2", "y2"]) {
    const inp = $("#e-" + k);
    if (inp && document.activeElement !== inp) inp.value = fmt(e[k]);
  }
}

// ---------------------------------------------------------------- edits
const snap = (v) => Math.round(v * 2) / 2;
function moveBy(e, dx, dy) {
  if (e.type === "line") { e.x1 += dx; e.x2 += dx; e.y1 += dy; e.y2 += dy; }
  else { e.x += dx; e.y += dy; }
  for (const k of ["x", "y", "x1", "y1", "x2", "y2"]) if (k in e) e[k] = +e[k].toFixed(2);
}

function addItem(kind) {
  const ink = palette()[0];
  const cx = s.L / 2, cy = s.B / 2;
  let e;
  if (kind === "text") e = { type: "text", lang: s.plateLang, text: tIn(s.plateLang, "d.newText"), x: cx, y: cy, size: Math.max(3, +(s.B * 0.1).toFixed(1)), font: "plex", bold: false, align: "middle", colour: ink };
  if (kind === "bar") e = { type: "rect", x: 3, y: 3, w: s.L - 6, h: +(s.B * 0.18).toFixed(1), fill: ink, stroke: null, sw: 0.5 };
  if (kind === "box") e = { type: "rect", x: 3, y: 3, w: s.L - 6, h: s.B - 6, fill: null, stroke: ink, sw: 0.5 };
  if (kind === "line") e = { type: "line", x1: 6, y1: cy, x2: s.L - 6, y2: cy, sw: 0.4, colour: ink };
  e.id = uid();
  s.elements.push(e);
  s.templateId = s.templateId ?? "";
  selectedId = e.id;
  refreshEditor(); renderStage();
}

// Template language: re-labels every untouched template label (and sets the language for new text).
function setPlateLang(l) {
  s.plateLang = l;
  for (const e of s.elements) if (e.type === "text" && e.key && !e.edited) { e.lang = l; e.text = label(e.key, l); }
  refreshEditor(); renderStage();
}
// One text's language: translates it if it is an untouched template label, otherwise just tags it.
function setTextLang(e, l) {
  e.lang = l;
  if (e.key && !e.edited) e.text = label(e.key, l);
  refreshEditor(); renderStage();
}

panel.addEventListener("input", (ev) => {
  const el = ev.target, id = el.id, e = sel(), v = parseFloat(el.value);
  if (el.dataset.detail) { s.details[el.dataset.detail] = el.value; return save(); }
  if (id === "e-text" && e) { e.text = el.value; e.edited = true; return renderStage(); }
  if (!Number.isFinite(v)) return;
  const min = cat.settings.minSideMm;
  if (id === "L" || id === "B") {
    const oL = s.L, oB = s.B;
    s[id] = +Math.max(min, Math.min(100000, v * unitMm())).toFixed(2);
    if (s.scaleContent !== false) scaleElements(oL, oB);
    if (s.corner) s.corner = Math.min(s.corner, Math.min(s.L, s.B) / 2);
    refreshOptionHints(); refreshEditor();
    panel.querySelectorAll("#orient button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === "portrait" ? s.B > s.L : s.L >= s.B));
  }
  else if (id === "chainLen") { s.chain.length = Math.max(0, Math.min(100, v)); }
  else if (id === "corner") s.corner = Math.max(0.5, Math.min(v, Math.min(s.L, s.B) / 2));
  else if (id === "holeInset") s.holeInset = Math.max(1, v);
  else if (id === "qty") s.qty = Math.max(1, Math.round(v));
  else if (e && id.startsWith("e-")) {
    const k = id.slice(2);
    if (k === "size") e.size = Math.max(0.5, v);
    else if (k === "lw") { const r = e.h / e.w; e.w = Math.max(2, v); e.h = +(e.w * r).toFixed(2); }
    else if (["x", "y", "x1", "y1", "x2", "y2", "w", "h", "sw"].includes(k)) e[k] = k === "sw" ? Math.max(0.1, v) : k === "w" || k === "h" ? Math.max(0.5, v) : v;
    else return;
  } else return;
  renderStage();
});

panel.addEventListener("change", async (ev) => {
  const el = ev.target, id = el.id, e = sel();
  if (id === "product") { const old = s.details, unit = s.unit; newDesign(el.value); s.details = old; s.unit = unit; history.replaceState(null, "", `?product=${encodeURIComponent(s.productId)}`); return renderPanel(); }
  if (id === "variant") { s.variantId = el.value; fitSize(); fitColours(); return renderPanel(); }
  if (id === "unit") { s.unit = el.value; return renderPanel(); }
  if (id === "scale-content") { s.scaleContent = el.checked; return save(); }
  if (id === "holeD") { s.holeD = +el.value; return renderStage(); }
  if (id === "e-font" && e) { e.font = el.value; return renderStage(); }
  if (id === "plate-lang") return setPlateLang(el.value);
  if (id === "template") {
    const v = el.value === "__blank" ? "" : el.value;
    if (s.elements.length && !confirm(t("d.resetConfirm"))) { el.value = s.templateId === "" ? "__blank" : s.templateId || ""; return; }
    applyTemplate(v);
    if (v === "") s.templateId = "";
    return renderPanel();
  }
  if (id === "e-lang" && e) return setTextLang(e, el.value);
  if (id === "e-step") { step = +el.value; return; }
  if (id === "logo-file" && el.files.length) { [...el.files].forEach((f) => addLogo(f)); return; }
  if (id === "e-logo-file" && el.files[0] && e) return addLogo(el.files[0], e.id);
});

panel.addEventListener("click", (ev) => {
  if (suppressClick) return;
  const b = ev.target.closest("button, li[data-select]");
  if (!b) return;
  const e = sel();
  if (b.dataset.select) return select(b.dataset.select);
  if ("template" in b.dataset) {
    if (s.elements.length && !confirm(t("d.resetConfirm"))) return;
    applyTemplate(b.dataset.template);
    if (b.dataset.template === "") s.templateId = "";
    return renderPanel();
  }
  if (b.dataset.add) return addItem(b.dataset.add);
  if (b.dataset.opt) { s.choices[b.closest("[data-group]").dataset.group] = b.dataset.opt; return renderPanel(); }
  if (b.dataset.chain) { s.chain.on = !s.chain.on; return renderPanel(); }
  if (b.closest("#orient")) {
    const want = b.dataset.v, isPortrait = s.B > s.L;
    if ((want === "portrait") !== isPortrait && s.L !== s.B) {
      const oL = s.L, oB = s.B;
      s.L = oB; s.B = oL;
      if (s.scaleContent !== false) scaleElements(oL, oB);
    }
    return renderPanel();
  }
  if (b.closest("#hole-count")) { s.holeCount = +b.dataset.v; return renderPanel(); }
  if (b.closest("#corners")) { s.corner = b.dataset.v === "1" ? Math.min(3, Math.min(s.L, s.B) / 2) : 0; return renderPanel(); }
  if (b.dataset.nudge && e) {
    const [dx, dy] = b.dataset.nudge.split(",").map(Number);
    moveBy(e, dx * step, dy * step); syncPositionInputs(); return renderStage();
  }
  if (b.closest("[data-swatch]") && e) {
    const key = b.closest("[data-swatch]").dataset.swatch, v = b.dataset.v || null;
    if (key === "colour") e.colour = v || palette()[0];
    else {
      e[key] = v;
      if (!e.fill && !e.stroke) e[key === "fill" ? "stroke" : "fill"] = palette()[0];
    }
    refreshEditor(); return renderStage();
  }
  if (b.dataset.bold && e) { e.bold = b.dataset.bold === "1"; refreshEditor(); return renderStage(); }
  if (b.closest("#e-align") && e) { e.align = b.dataset.v; refreshEditor(); return renderStage(); }
  if (b.id === "e-del" && e) {
    s.elements = s.elements.filter((x) => x !== e); selectedId = null;
    if (e.type === "logo") return renderPanel();
    refreshEditor(); return renderStage();
  }
  if ((b.id === "e-fwd" || b.id === "e-back") && e) { stepLayer(e.id, b.id === "e-fwd" ? 1 : -1); return renderStage(); }
  if (b.id === "e-dup" && e) {
    const c = { ...structuredClone(e), id: uid() }; moveBy(c, 2, 2); s.elements.push(c); selectedId = c.id; refreshEditor(); return renderStage();
  }
  if (b.id === "reset") {
    if (!confirm(t("d.resetConfirm"))) return;
    newDesign(s.productId, s.variantId); return renderPanel();
  }
  if (b.id === "preview") return makeBrief("preview", b);
  if (b.id === "order" || b.id === "order2") return makeBrief("order", b);
});

function addLogo(file, replaceId = null) {
  if (!/^image\/(png|jpeg)$/.test(file.type)) return alert("PNG or JPEG only.");
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const fileInfo = { name: file.name, type: file.type, w: img.naturalWidth, h: img.naturalHeight };
      if (replaceId) {
        // Replace the picture of one logo, keeping its place and width.
        const e = s.elements.find((x) => x.id === replaceId);
        if (e) { e.src = r.result; e.file = fileInfo; e.h = +(e.w * img.naturalHeight / img.naturalWidth).toFixed(2); selectedId = e.id; }
        return renderPanel();
      }
      const n = s.elements.filter((e) => e.type === "logo").length;
      const w = +Math.min(s.L * 0.25, s.B * 0.6 * img.naturalWidth / img.naturalHeight).toFixed(1);
      const h = +(w * img.naturalHeight / img.naturalWidth).toFixed(2);
      // first logo on the left, second on the right, further ones stepped in from the left
      const x = n === 1 ? +(s.L - w - 4).toFixed(1) : +(4 + Math.max(0, n - 1) * 3).toFixed(1);
      const e = { id: uid(), type: "logo", x, y: +((s.B - h) / 2 + Math.max(0, n - 1) * 3).toFixed(1), w, h, src: r.result, file: fileInfo };
      s.elements.push(e); selectedId = e.id;
      renderPanel();
    };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}

// ---------------------------------------------------------------- dragging
let drag = null;
const toMM = (ev) => {
  const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
};
svg.addEventListener("pointerdown", (ev) => {
  const target = ev.target.closest("[data-id]");
  if (!target) { if (selectedId) select(null); return; }
  const id = target.dataset.id;
  if (id !== selectedId) select(id);
  const p = toMM(ev);
  drag = { id, x: p.x, y: p.y, moved: false };
  svg.setPointerCapture(ev.pointerId);
  ev.preventDefault();
});
svg.addEventListener("pointermove", (ev) => {
  if (!drag) return;
  const p = toMM(ev), e = s.elements.find((x) => x.id === drag.id);
  const dx = snap(p.x - drag.x), dy = snap(p.y - drag.y);
  if (!dx && !dy) return;
  moveBy(e, dx, dy); drag.x += dx; drag.y += dy; drag.moved = true;
  renderStage(); syncPositionInputs();
});
const endDrag = () => { drag = null; };
svg.addEventListener("pointerup", endDrag);
svg.addEventListener("pointercancel", endDrag);

stage.addEventListener("keydown", (ev) => {
  const e = sel();
  if (!e) return;
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key];
  if (d) { ev.preventDefault(); const k = ev.shiftKey ? 5 : step; moveBy(e, d[0] * k, d[1] * k); syncPositionInputs(); renderStage(); }
  if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); s.elements = s.elements.filter((x) => x !== e); select(null); }
});
// Size the drawing in pixels from the room the stage really has (some browsers
// don't resolve a percentage height inside a flex column, which let the plate run under the views).
function fitSvg() {
  const r = stage.getBoundingClientRect(), padX = r.width < 600 ? 12 : 24, padY = r.width < 600 ? 12 : 20;
  svg.style.width = Math.max(50, r.width - 2 * padX) + "px";
  svg.style.height = Math.max(50, r.height - 2 * padY) + "px";
}
new ResizeObserver(fitSvg).observe(stage);
addEventListener("resize", fitSvg);
$("#glow-dark").addEventListener("change", (ev) => { dark = ev.target.checked; renderStage(); });

// ---------------------------------------------------------------- brief + order
// English specification lines, shared by the PDF brief and the order message.
function spec() {
  const p = product(), v = variant(), ch = derive();
  const mm = `${fmt(s.L)} × ${fmt(s.B)} mm`;
  const rows = [
    ["Product", p.name.en], ["Type", v.name + (v.print ? ` · ${v.print}` : "")],
    ["HSN / GST", `${v.hsn ? `HSN ${v.hsn}` : "HSN to be confirmed"} · ${v.gst != null ? `GST ${v.gst}%` : "GST as applicable"}`],
    ["Size", (s.unit === "mm" ? mm : `${unitLabel(s.L, s.unit)} × ${unitLabel(s.B, s.unit)} (${mm})`) + (v.thickness ? `, ${+v.thickness.toFixed(3)} mm thick` : "") + (v.fixed ? " (standard size)" : "")],
    ["Area", `${fmtArea(areaIn(s, "sqcm"))} sq cm / ${fmtArea(areaIn(s, "sqin"))} sq in`],
    ["Corners", s.corner ? `Rounded, R${fmt(s.corner)} mm` : "Square"],
  ];
  for (const g of groups()) {
    const sel = ch.filter((o) => o.group === g.id);
    const head = { installation: "Installation", mounting: "Mounting", backup: "Back-up", finish: "Finish", chain: "Chain" }[g.id] || g.id;
    if (g.options[0].selection === "optional") { rows.push([head, s.chain.on ? `${sel.map((o) => o.name.en).join(", ")}, ${fmt(s.chain.length)} ${chainUnit().id} (two holes at the top)` : "None"]); continue; }
    for (const o of sel) rows.push([head, o.name.en + (isStand(o) ? (() => { const c = standCut(s, cat.settings); return ` (cut ${standSize(o, "mm")}: label height ${fmt(s.B)} + ${fmt(c.bend)} mm bend + ${fmt(c.base)} mm base; stands on the ${fmt(s.L)} mm edge)`; })() : "") + (o.visual === "holes" ? ` · ${s.holeCount} holes, Ø${s.holeD} mm, centre ${fmt(s.holeInset)} mm from edge` : "") + (o.method === "quote" ? " (priced in quotation)" : "")]);
  }
  const inks = inksUsed(s);
  rows.push(["Colours", v.fullColour ? `Full colour print${inks.length ? ` (${inks.join(", ")} used in the layout)` : ""}` : inks.length ? inks.join(", ") + (inks.length > 1 ? ` (${inks.length} colours)` : "") : "Plate finish only"]);
  return rows;
}
function priceText(r) {
  if (r.kind === "price") return `₹${r.total.toLocaleString("en-IN")} for 1 plate (indicative${r.hasQuote ? ", plus items priced in quotation" : ""}, excl. GST)`;
  if (r.kind === "bulk") return `Request a quote for bulk orders (${s.qty} plates)`;
  if (r.kind === "oversize") return "Request a custom quote (larger than standard size)";
  return "Price on request";
}
function priceBasis(r) {
  if (r.kind !== "price") return "";
  const u = (x) => (x === "sqcm" ? "sq cm" : x === "sqin" ? "sq in" : x);
  return [`${fmtArea(r.area)} ${u(r.unit)} × ₹${r.rate} per ${u(r.unit)} = ₹${(+r.base.toFixed(2)).toLocaleString("en-IN")}`,
    ...r.lines.map((l) => l.kind === "colours" ? `+ ₹${(+l.add.toFixed(2)).toLocaleString("en-IN")} for ${l.n} extra colour(s) at ₹${l.rate} per ${u(l.unit)}`
      : l.kind === "quote" ? `+ ${l.option.name.en}: priced in quotation`
      : `+ ₹${(+l.add.toFixed(2)).toLocaleString("en-IN")} ${l.option.name.en}${isStand(l.option) ? ` (cut ${standSize(l.option, "mm")} at ₹${l.option.rate} per ${u(l.option.unit)})` : ""}`),
    r.minApplied ? `Minimum charge applied` : ""].filter(Boolean).join("; ") + `. Rounded to the nearest rupee. ${cat.settings.gstNote}`;
}

async function makeBrief(kind, btn) {
  const label0 = btn.textContent;
  btn.disabled = true; btn.textContent = t("d.preparing");
  try {
    const { buildBrief } = await import("./brief.js");
    await loadFonts(s.elements);
    const r = price(s, product(), variant(), cat);
    const v = views(s, cat, product(), variant(), picked());
    const out = await buildBrief({ s, cat, product: product(), variant: variant(), spec: spec(), priceText: priceText(r), priceBasis: priceBasis(r),
      views: groups().length ? v : null, kind, issues: checkLayout(s), colourIssue: colourIssue() });
    if (kind === "preview") download(out.pdf);
    else openOrder(out, r);
  } catch (err) {
    console.error(err);
    alert("Sorry, the PDF could not be created on this device. Please try another browser.");
  } finally {
    btn.disabled = false; btn.textContent = label0;
  }
}

function download(file) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

function orderMessage(ref, r, files) {
  const d = s.details;
  return [
    "Hello Karnik Brothers,", "", "Please quote for this plate design.", "",
    `Ref: ${ref}`, ...spec().map(([k, v]) => `${k}: ${v}`), `Quantity: ${s.qty}`, `Price: ${priceText(r)}`, "",
    `Attached: ${files.map((f) => f.name).join(", ")}`,
    ...(files.some((f) => f.name.endsWith(".svg")) ? ["(Page 3 of the PDF and the .svg are the 1:1 production artwork for CorelDRAW.)"] : []), "",
    ...[d.name, d.company, d.phone, d.email].filter(Boolean), ...(d.notes ? ["", d.notes] : []),
  ].join("\n");
}

function openOrder(out, r) {
  const dlg = $("#order-dialog");
  const files = [out.pdf, out.svg, ...(out.logos || [])].filter(Boolean);
  const msg = orderMessage(out.ref, r, files);
  const subject = `Order request ${out.ref} · ${product().name.en}`;
  const canShare = !!(navigator.canShare && navigator.canShare({ files }));
  dlg.innerHTML = `<div class="od">
    <h2>${t("o.title")}</h2>
    <p class="hint">${t("o.files")}</p>
    <ul class="files">${files.map((f) => `<li><span>${esc(f.name)}</span><span>${Math.max(1, Math.round(f.size / 1024))} KB</span></li>`).join("")}</ul>
    ${canShare ? `<div class="opt"><button class="btn primary" id="o-share">${t("o.share")}</button>
      <p>${t("o.shareHint", { email: CONTACT.email, phone: CONTACT.mobile })}</p></div>` : ""}
    <div class="opt"><a class="btn ${canShare ? "" : "primary"}" id="o-mail" href="${mailto(subject, msg)}">${t("o.email")}</a>
      <p>${t("o.emailHint")}</p></div>
    <div class="opt"><a class="btn" href="${whatsapp(msg)}" target="_blank" rel="noopener">${t("o.whatsapp")}</a></div>
    <div class="opt btn-row"><button class="btn ghost small" id="o-dl">${t("o.download")}</button>
      <button class="btn ghost small" id="o-copy">${t("o.copy")}</button>
      <button class="btn ghost small" id="o-close">${t("o.close")}</button></div>
    <p class="hint" id="o-status"></p>
  </div>`;
  const status = $("#o-status", dlg);
  const dlAll = () => { files.forEach((f, i) => setTimeout(() => download(f), i * 400)); status.textContent = t("o.downloaded"); };
  if (!canShare) dlAll();
  dlg.onclick = async (ev) => {
    const b = ev.target.closest("button, a");
    if (ev.target === dlg || b?.id === "o-close") return dlg.close();
    if (!b) return;
    if (b.id === "o-share") {
      try { await navigator.share({ files, title: subject, text: msg }); } catch (e) { if (e.name !== "AbortError") dlAll(); }
    }
    if (b.id === "o-dl") dlAll();
    if (b.id === "o-copy") { try { await navigator.clipboard.writeText(CONTACT.email); b.textContent = t("o.copied"); } catch {} }
  };
  dlg.showModal();
}

// ---------------------------------------------------------------- boot
// The website language only changes the interface; the plate's wording keeps its own languages.
document.addEventListener("langchange", () => { if (cat) renderPanel(); });

async function boot() {
  cat = await (await fetch("/data/catalogue.json")).json();
  const fontLoads = Object.values(FONTS).filter((f) => !f.extra).flatMap((f) => [400, 700].map((w) => document.fonts.load(`${w} 16px ${f.css}`, "Aaक")));
  await Promise.race([Promise.allSettled(fontLoads), new Promise((r) => setTimeout(r, 2500))]);

  const q = new URLSearchParams(location.search);
  const want = q.get("product");
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE)); } catch {}
  const valid = (d) => d && d.v === 2 && designProducts().some((p) => p.id === d.productId && p.variants.some((v) => v.id === d.variantId && v.designer));
  // ?template=<id> (from search): start that ready design, after checking before replacing a saved one.
  const tplWanted = TEMPLATES.some((x) => x.id === q.get("template")) ? q.get("template") : null;
  const useTpl = tplWanted && (!valid(saved) || confirm(t("d.resetConfirm")));
  if (useTpl) {
    newDesign(want || saved?.productId, q.get("variant"));
    applyTemplate(tplWanted);
    history.replaceState(null, "", `?product=${encodeURIComponent(s.productId)}`);
  } else if (valid(saved) && (tplWanted || !want || want === saved.productId)) {
    s = saved;
    for (const e of s.elements) if (e.type === "text" && !e.lang) e.lang = s.plateLang;   // designs saved before per-text languages
  }
  else newDesign(want, q.get("variant"));
  fitSize();
  renderPanel();
  document.fonts.ready.then(() => renderStage());
  // Fonts that load later (look-alikes picked by the user) change text widths: redraw when they arrive.
  document.fonts.addEventListener("loadingdone", () => renderStage());
  loadFonts(s.elements);
}
boot().catch((e) => { console.error(e); panel.innerHTML = `<p class="loading">The designer could not load. Please refresh.</p>`; });
