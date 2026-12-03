import { t, pick, material as matName, esc, inr, lang, LANGS } from "../i18n.js";
import { initChrome } from "../common.js";
import { CONTACT, mailto, whatsapp } from "../config.js";
import { TEMPLATES, DEFAULT_TEMPLATE, label } from "./templates.js";
import { FONTS, FINISHES, checkLayout, price, itemName, uid, fmt, inksUsed } from "./model.js";
import { svgMarkup, padFor } from "./render.js";

initChrome();

const $ = (sel, el = document) => el.querySelector(sel);
const panel = $("#panel"), svg = $("#svg"), stage = $("#stage");
const STORE = "kb-design-v1";
let cat, s, selectedId = null, step = 1, dark = false;

// ---------------------------------------------------------------- state
const designProducts = () => cat.products.filter((p) => p.designer);
const product = () => cat.products.find((p) => p.id === s.productId);
const mat = () => product().materials.find((m) => m.id === s.materialId) || product().materials[0];
const sel = () => s.elements.find((e) => e.id === selectedId);
const palette = () => [...mat().colours, "plate"];

function applyTemplate(id, keepSize = false) {
  const tpl = TEMPLATES.find((x) => x.id === id);
  s.templateId = id;
  if (!tpl) { s.elements = []; return; }
  if (!keepSize) { s.L = tpl.size.L; s.B = tpl.size.B; }
  s.corner = tpl.corners; s.mounting = tpl.mounting;
  s.elements = tpl.build().map((e) => ({ ...e, id: uid(), text: e.key ? label(e.key, s.plateLang) : e.text }));
  fitColours();
  selectedId = null;
}

function newDesign(productId, materialId) {
  const p = cat.products.find((x) => x.id === productId && x.designer) || designProducts()[0];
  const m = p.materials.find((x) => x.id === materialId) || p.materials[0];
  s = {
    productId: p.id, materialId: m.id, finish: m.finish, L: 100, B: 50, T: m.sample.T, corner: 3,
    mounting: "holes-4", holeD: 4, holeInset: 5, plateLang: lang(), elements: [], qty: 1, templateId: null,
    details: { name: "", company: "", phone: "", email: "", notes: "" },
  };
  const tplId = DEFAULT_TEMPLATE[p.id] || "nameplate";
  applyTemplate(tplId);
  if (!TEMPLATES.find((x) => x.id === tplId)?.size || p.id === "equipment-nameplate") { s.L = m.sample.L; s.B = m.sample.B; }
  fitThickness();
}

// Keep colours inside the material's palette.
function fitColours() {
  const pal = palette(), first = pal[0];
  const fix = (c) => (c == null ? c : pal.includes(c) ? c : first);
  for (const e of s.elements) {
    if (e.type === "text" || e.type === "line") e.colour = fix(e.colour);
    if (e.type === "rect") { e.fill = fix(e.fill); e.stroke = fix(e.stroke); }
  }
}
function fitThickness() {
  const list = mat().thicknesses;
  if (list.length && !list.includes(+s.T)) s.T = list.includes(mat().sample.T) ? mat().sample.T : list[Math.floor(list.length / 2)];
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
  s.finish = mat().finish;
  const issues = checkLayout(s);
  const pad = padFor(s);
  svg.setAttribute("viewBox", `${-pad} ${-pad} ${s.L + 2 * pad} ${s.B + 2 * pad}`);
  svg.innerHTML = svgMarkup(s, cat, { selectedId, issues, dark: dark && !!FINISHES[s.finish]?.dark });
  stage.classList.toggle("dark", dark && !!FINISHES[s.finish]?.dark);
  $("#glow-toggle").hidden = !FINISHES[s.finish]?.dark;
  $("#stage-info").textContent = `${fmt(s.L)} × ${fmt(s.B)} × ${fmt(s.T)} mm · ${matName(mat().name)}`;
  renderChecks(issues);
  renderPrice();
  syncItemList(issues);
  save();
}

function renderChecks(issues) {
  const box = $("#checks");
  if (!box) return;
  if (!issues.length) { box.innerHTML = `<li>${t("d.ok")}</li>`; return; }
  box.innerHTML = issues.map((i) => {
    const el = s.elements.find((e) => e.id === i.id);
    return `<li class="bad" data-select="${i.id}">${esc(t({ hole: "d.warnHole", overlap: "d.warnOverlap" }[i.kind] || "d.warnEdge", { n: itemName(el, t) }))}</li>`;
  }).join("");
}

const OPT_LABEL = {
  "none": ["No mounting", "कोई नहीं", "काहीही नाही"], "holes-2": ["2 holes", "2 छेद", "2 छिद्रे"], "holes-4": ["4 holes", "4 छेद", "4 छिद्रे"],
  "adhesive-standard": ["Adhesive (standard)", "चिपकने वाली परत (मानक)", "चिकट थर (मानक)"],
  "adhesive-high-bond": ["Adhesive (high-bond)", "चिपकने वाली परत (हाई-बॉन्ड)", "चिकट थर (हाय-बॉन्ड)"],
};
const optLabel = (id) => OPT_LABEL[id]?.[{ en: 0, hi: 1, mr: 2 }[lang()]] || cat.options.find((o) => o.id === id)?.name || id;

function renderPrice() {
  const box = $("#price");
  if (!box) return;
  const r = price(s, mat(), cat);
  const gst = cat.settings.gstNote === "Prices exclude GST." ? t("d.gst") : esc(cat.settings.gstNote);
  if (r.kind === "price") {
    const sm = r.sample;
    box.innerHTML = `<div><span class="amount">${inr(r.total)}</span><span class="per">${t("d.perPlate")}</span></div>
      <p class="basis"><span>${t("d.basis", { p: inr(r.samplePrice).slice(1), size: `${sm.L} × ${sm.B} × ${sm.T} mm` })}</span>
      ${r.lines.map((l) => `<span>+ ${inr(l.add)} · ${l.label === "colour-extra" ? t("d.extraColours", { n: l.n }) : optLabel(l.label)}</span>`).join("")}</p>
      <p class="fine">${gst} ${t("d.disclaimer")}</p>`;
  } else {
    const msg = r.kind === "bulk" ? t("d.bulk") : r.kind === "oversize" ? t("d.oversize", { max: cat.settings.maxLengthMm }) : t("d.onRequest");
    box.innerHTML = `<p class="msg">${msg}</p><p class="fine">${gst}</p>`;
  }
}

function syncItemList(issues = checkLayout(s)) {
  const ul = $("#items");
  if (!ul) return;
  const bad = new Set(issues.map((i) => i.id));
  const kind = { text: "T", rect: "▭", line: "—", logo: "◩" };
  ul.innerHTML = s.elements.filter((e) => !e.aux || e.id === selectedId || bad.has(e.id)).map((e) => `<li><button data-select="${e.id}" aria-current="${e.id === selectedId}">
    <span class="kind">${kind[e.type]}</span><span>${esc(itemName(e, t))}</span>${bad.has(e.id) ? `<span class="warn">!</span>` : ""}</button></li>`).join("");
}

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
  const tail = `<div class="btn-row"><button class="btn small ghost" id="e-dup">${t("d.duplicate")}</button><button class="btn small ghost" id="e-del">${t("d.delete")}</button></div>`;

  if (e.type === "text") {
    return `<div class="editor">
      <label class="field"><span>${t("d.text")}</span><input type="text" id="e-text" value="${esc(e.text)}" lang="${s.plateLang}"></label>
      <div class="row">
        <label class="field"><span>${t("d.font")}</span><select id="e-font">${Object.entries(FONTS).map(([k, f]) => `<option value="${k}" ${k === e.font ? "selected" : ""}>${f.name}</option>`).join("")}</select></label>
        <label class="field"><span>${t("d.plateLang")}</span><select id="plate-lang">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === s.plateLang ? "selected" : ""}>${v}</option>`).join("")}</select></label>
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
      ${nudge}<div class="btn-row"><button class="btn small ghost" id="e-del">${t("d.delete")}</button></div></div>`;
  }
  return "";
}

function renderPanel() {
  const p = product(), m = mat();
  const logo = s.elements.find((e) => e.type === "logo");
  const holesOn = s.mounting.startsWith("holes");
  const mountOpts = cat.options.filter((o) => o.group === "mounting");
  panel.innerHTML = `
  <section class="sec">
    <a href="/" class="hint" style="text-decoration:none">${t("d.back")}</a>
    <label class="field" style="margin-top:14px"><span>${t("d.product")}</span>
      <select id="product">${designProducts().map((x) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(pick(x.name))}</option>`).join("")}</select></label>
    <label class="field"><span>${t("d.material")}</span>
      <select id="material">${p.materials.map((x) => `<option value="${x.id}" ${x.id === m.id ? "selected" : ""}>${esc(matName(x.name))}</option>`).join("")}</select></label>
    <p class="hint">${esc(pick(m.note))}</p>
  </section>

  <section class="sec">
    <h2>${t("d.template")}</h2>
    <div class="chips tiles">${TEMPLATES.map((x) => `<button class="chip" data-template="${x.id}" aria-pressed="${s.templateId === x.id}">${esc(x.name[{ en: 0, hi: 1, mr: 2 }[lang()]])}</button>`).join("")}
      <button class="chip" data-template="" aria-pressed="${s.templateId === ""}">${t("d.blank")}</button></div>
  </section>

  <section class="sec">
    <h2>${t("d.size")}</h2>
    <div class="row3">
      <label class="field"><span>${t("d.length")}</span>${num("L", s.L, `min="${cat.settings.minSideMm}" step="1"`)}</label>
      <label class="field"><span>${t("d.breadth")}</span>${num("B", s.B, `min="${cat.settings.minSideMm}" step="1"`)}</label>
      <label class="field"><span>${t("d.thickness")}</span><select id="T">${(m.thicknesses.length ? m.thicknesses : [s.T]).map((v) => `<option ${+v === +s.T ? "selected" : ""}>${v}</option>`).join("")}</select></label>
    </div>
    <div class="${s.corner ? "row" : ""}">
      <div class="field"><span>${t("d.corners")}</span><div class="seg" id="corners">
        <button data-v="0" aria-pressed="${!s.corner}">${t("d.square")}</button><button data-v="1" aria-pressed="${!!s.corner}">${t("d.rounded")}</button></div></div>
      ${s.corner ? `<label class="field"><span>${t("d.radius")}</span>${num("corner", s.corner, 'min="0.5" step="0.5"')}</label>` : ""}
    </div>
  </section>

  <section class="sec">
    <h2>${t("d.mounting")}</h2>
    <div class="chips tiles" id="mounting">${mountOpts.map((o) => `<button class="chip" data-v="${o.id}" aria-pressed="${s.mounting === o.id}"><span>${esc(optLabel(o.id))}</span>${o.add ? `<span class="add">+${inr(o.add)}</span>` : ""}</button>`).join("")}</div>
    ${holesOn ? `<div class="row" style="margin-top:12px">
      <label class="field"><span>${t("d.holeD")}</span><select id="holeD">${[3, 4, 5, 6].map((v) => `<option ${v === +s.holeD ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="field"><span>${t("d.holeInset")}</span>${num("holeInset", s.holeInset, 'min="2" step="0.5"')}</label></div>`
      : s.mounting.startsWith("adhesive") ? `<p class="hint">${t("d.adhesiveNote")}</p>` : ""}
  </section>

  <section class="sec">
    <h2>${t("d.content")}</h2>
    <div class="btn-row" style="margin-bottom:12px">
      <button class="btn small ghost" data-add="text">${t("d.addText")}</button><button class="btn small ghost" data-add="bar">${t("d.addBar")}</button>
      <button class="btn small ghost" data-add="box">${t("d.addBox")}</button><button class="btn small ghost" data-add="line">${t("d.addLine")}</button>
    </div>
    <ul class="items" id="items" aria-label="${t("d.items")}"></ul>
    <div id="editor">${editorHTML()}</div>
  </section>

  <section class="sec">
    <h2>${t("d.logo")}</h2>
    <label class="btn small ghost" style="cursor:pointer">${logo ? t("d.replaceLogo") : t("d.addLogo")}<input type="file" id="logo-file" accept="image/png,image/jpeg" hidden></label>
    <p class="hint">${t("d.logoNote")}</p>
  </section>

  <section class="sec">
    <h2>${t("d.check")}</h2>
    <ul class="checks" id="checks"></ul>
  </section>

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
  </section>`;
  renderStage();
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
  if (kind === "text") e = { type: "text", text: t("d.newText"), x: cx, y: cy, size: Math.max(3, +(s.B * 0.1).toFixed(1)), font: "plex", bold: false, align: "middle", colour: ink };
  if (kind === "bar") e = { type: "rect", x: 3, y: 3, w: s.L - 6, h: +(s.B * 0.18).toFixed(1), fill: ink, stroke: null, sw: 0.5 };
  if (kind === "box") e = { type: "rect", x: 3, y: 3, w: s.L - 6, h: s.B - 6, fill: null, stroke: ink, sw: 0.5 };
  if (kind === "line") e = { type: "line", x1: 6, y1: cy, x2: s.L - 6, y2: cy, sw: 0.4, colour: ink };
  e.id = uid();
  s.elements.push(e);
  s.templateId = s.templateId ?? "";
  selectedId = e.id;
  refreshEditor(); renderStage();
}

function setPlateLang(l) {
  s.plateLang = l;
  for (const e of s.elements) if (e.type === "text" && e.key && !e.edited) e.text = label(e.key, l);
  refreshEditor(); renderStage();
}

panel.addEventListener("input", (ev) => {
  const el = ev.target, id = el.id, e = sel(), v = parseFloat(el.value);
  if (el.dataset.detail) { s.details[el.dataset.detail] = el.value; return save(); }
  if (id === "e-text" && e) { e.text = el.value; e.edited = true; return renderStage(); }
  if (!Number.isFinite(v)) return;
  const min = cat.settings.minSideMm;
  if (id === "L" || id === "B") { s[id] = Math.max(min, Math.min(3000, v)); if (s.corner) s.corner = Math.min(s.corner, Math.min(s.L, s.B) / 2); }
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
  if (id === "product") { const old = s.details; newDesign(el.value); s.details = old; history.replaceState(null, "", `?product=${encodeURIComponent(s.productId)}`); return renderPanel(); }
  if (id === "material") { s.materialId = el.value; s.finish = mat().finish; fitThickness(); fitColours(); return renderPanel(); }
  if (id === "T") { s.T = +el.value; return renderStage(); }
  if (id === "holeD") { s.holeD = +el.value; return renderStage(); }
  if (id === "e-font" && e) { e.font = el.value; return renderStage(); }
  if (id === "plate-lang") return setPlateLang(el.value);
  if (id === "e-step") { step = +el.value; return; }
  if (id === "logo-file" && el.files[0]) return addLogo(el.files[0]);
});

panel.addEventListener("click", (ev) => {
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
  if (b.closest("#mounting")) { s.mounting = b.dataset.v; return renderPanel(); }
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
  if (b.id === "e-dup" && e) {
    const c = { ...structuredClone(e), id: uid() }; moveBy(c, 2, 2); s.elements.push(c); selectedId = c.id; refreshEditor(); return renderStage();
  }
  if (b.id === "reset") {
    if (!confirm(t("d.resetConfirm"))) return;
    newDesign(s.productId, s.materialId); return renderPanel();
  }
  if (b.id === "preview") return makeBrief("preview", b);
  if (b.id === "order") return makeBrief("order", b);
});

function addLogo(file) {
  if (!/^image\/(png|jpeg)$/.test(file.type)) return alert("PNG or JPEG only.");
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      s.elements = s.elements.filter((e) => e.type !== "logo");
      const w = +Math.min(s.L * 0.25, s.B * 0.6 * img.naturalWidth / img.naturalHeight).toFixed(1);
      const h = +(w * img.naturalHeight / img.naturalWidth).toFixed(2);
      const e = { id: uid(), type: "logo", x: 4, y: +((s.B - h) / 2).toFixed(1), w, h, src: r.result,
        file: { name: file.name, type: file.type, w: img.naturalWidth, h: img.naturalHeight } };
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
$("#glow-dark").addEventListener("change", (ev) => { dark = ev.target.checked; renderStage(); });

// ---------------------------------------------------------------- brief + order
async function makeBrief(kind, btn) {
  const label0 = btn.textContent;
  btn.disabled = true; btn.textContent = t("d.preparing");
  try {
    const { buildBrief } = await import("./brief.js");
    const r = price(s, mat(), cat);
    const out = await buildBrief({ s, cat, product: product(), material: mat(), priceInfo: r, kind, optLabel: (id) => OPT_LABEL[id]?.[0] || id, issues: checkLayout(s) });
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
  const m = mat(), d = s.details;
  const priceLine = r.kind === "price" ? `${inr(r.total)} for 1 plate (indicative, excl. GST)` : r.kind === "bulk" ? `Bulk order: please quote for ${s.qty} plates` : "Please quote";
  return [
    "Hello Karnik Brothers,", "", "Please quote for this plate design.", "",
    `Ref: ${ref}`, `Product: ${product().name.en}`, `Material: ${m.name}`,
    `Size: ${fmt(s.L)} × ${fmt(s.B)} × ${fmt(s.T)} mm${s.corner ? `, R${fmt(s.corner)} corners` : ""}`,
    `Mounting: ${OPT_LABEL[s.mounting]?.[0] || s.mounting}${s.mounting.startsWith("holes") ? ` (Ø${s.holeD} mm, ${fmt(s.holeInset)} mm from edge)` : ""}`,
    `Colours: ${inksUsed(s).join(", ") || "plate only"}`, `Quantity: ${s.qty}`, `Price: ${priceLine}`, "",
    `Attached: ${files.map((f) => f.name).join(", ")}`, "",
    ...[d.name, d.company, d.phone, d.email].filter(Boolean), ...(d.notes ? ["", d.notes] : []),
  ].join("\n");
}

function openOrder(out, r) {
  const dlg = $("#order-dialog");
  const files = [out.pdf, out.logo].filter(Boolean);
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
document.addEventListener("langchange", () => { if (cat) { setPlateLang(lang()); renderPanel(); } });

async function boot() {
  cat = await (await fetch("/data/catalogue.json")).json();
  const fontLoads = Object.values(FONTS).flatMap((f) => [400, 700].map((w) => document.fonts.load(`${w} 16px ${f.css}`, "Aaक")));
  await Promise.race([Promise.allSettled(fontLoads), new Promise((r) => setTimeout(r, 2500))]);

  const q = new URLSearchParams(location.search);
  const want = q.get("product");
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE)); } catch {}
  const valid = (d) => d && cat.products.some((p) => p.id === d.productId && p.designer && p.materials.some((m) => m.id === d.materialId));
  if (valid(saved) && (!want || want === saved.productId)) s = saved;
  else newDesign(want, q.get("material"));
  fitThickness();
  renderPanel();
  document.fonts.ready.then(() => renderStage());
}
boot().catch((e) => { console.error(e); panel.innerHTML = `<p class="loading">The designer could not load. Please refresh.</p>`; });
