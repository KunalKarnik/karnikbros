import { t, pick, matName, optName, optNameEn, esc, inr, lang } from "./i18n.js";
import { initChrome, defaultChoices, specFor, BASE } from "./common.js";
import { CONTACT, mailto, whatsapp } from "./config.js";
import { build, draw } from "./model3d.js";

initChrome();
const $ = (s, el = document) => el.querySelector(s);
const panel = $("#panel"), canvas = $("#view");
const STORE = "vinsan-plan-v1";
let cat, s, view = { yaw: -35, pitch: 24 };

const products = () => cat.products;
const product = () => (s.productId ? cat.products.find((p) => p.id === s.productId) : null);
const material = () => { const p = product(); return p && s.materialId !== "recommend" ? p.materials.find((m) => m.id === s.materialId) : null; };
const famShape = { boxes: "box", crates: "crate", pallets: "pallet" };

function fresh(pid, family) {
  const p = cat.products.find((x) => x.id === pid) || cat.products.find((x) => x.family === (family || "boxes")) || cat.products[0];
  const m = p.materials[0];
  s = {
    family: p.family, productId: p.id, materialId: m.id, basis: "item",
    L: m.sample.L, B: m.sample.B, H: p.shape === "pallet" ? 1000 : m.sample.H,
    choices: defaultChoices(p, m), stencil: "",
    item: { desc: "", weight: "", qty: 1, fragility: "standard", handling: [], dest: "", date: "" },
    details: { name: "", company: "", phone: "", email: "", notes: "" },
  };
}
function chooseProduct(pid) {
  const keep = { item: s.item, details: s.details, basis: s.basis, stencil: s.stencil };
  fresh(pid); Object.assign(s, keep);
}
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch {} }, 300); };

// ------------------------------------------------------------------ preview
function modelSpec() {
  const p = product();
  if (!p) return specFor({ product: { shape: "box" }, material: null, choices: { lid: "lid-nailed", flags: [] }, L: s.L, B: s.B, H: s.H });
  const m = material() || { ...p.materials[0], finish: "neutral" };
  return specFor({ product: p, material: m, choices: s.choices, L: s.L, B: s.B, H: s.H, loadH: s.H, stencil: s.stencil });
}
function dimText(spec) {
  if (spec.shape === "pallet") return { L: `${s.L} mm`, B: `${s.B} mm`, H: `${spec.palletH} + ${s.H} mm` };
  return null;
}
function renderView() {
  const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  if (!r.width) return;
  canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  const ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
  const spec = modelSpec();
  draw(ctx, r.width, r.height, build(spec), view, { pad: Math.min(80, r.width * 0.14), fontPx: r.width < 500 ? 12 : 14, stencil: spec.stencil, ht: spec.ht, dimText: dimText(spec) });
  $("#stage-bar").textContent = `${t("p.sizesAre", { basis: t("basis." + s.basis) })} ${t("p.previewNote")}`;
}

// ------------------------------------------------------------------ price
function priceHTML() {
  const p = product(), m = material();
  const gst = cat.settings.gstNote === "Prices exclude GST." ? t("p.gst") : esc(cat.settings.gstNote);
  if (!p || !m || m.price == null) return `<p class="amount">${t("p.onRequest")}</p><p class="quote">${t("p.quote")}</p><p class="fine">${gst}</p>`;
  const sm = m.sample;
  const adds = selectedOptions().map((id) => cat.options.find((o) => o.id === id)).filter((o) => o && o.add > 0);
  return `<p class="line">${t("p.sampleLine", { size: `${sm.L} × ${sm.B} × ${sm.H} mm`, basis: t("basis." + sm.basis), qty: sm.qty })}</p>
    <p><span class="amount">${inr(m.price)}</span> ${t("p.perUnit")}*</p>
    ${adds.length ? `<p class="adds">${adds.map((o) => `+ ${inr(o.add)} ${esc(optName(o.id, o.name))}`).join("<br>")}</p>` : ""}
    <p class="quote">${t("p.quote")}</p>
    <p class="fine">${gst} ${t("p.demo")}</p>`;
}
function selectedOptions() {
  const c = s.choices || {};
  return [c.lid, c.entry, ...(c.flags || [])].filter(Boolean);
}

// ------------------------------------------------------------------ panel
const num = (id, v) => `<input type="number" inputmode="numeric" min="1" step="1" id="${id}" value="${v ?? ""}">`;
function renderPanel() {
  const p = product(), m = material(), shape = p?.shape;
  const fams = cat.families.map((f) => `<button class="chip" data-family="${f.id}" aria-pressed="${!!p && s.family === f.id}">${t("p." + famShape[f.id])}</button>`).join("");
  const famProducts = p ? products().filter((x) => x.family === s.family) : [];
  const opts = (m || p?.materials[0])?.options || [];
  const optRow = (id) => cat.options.find((o) => o.id === id);
  const lidOpts = opts.filter((id) => optRow(id)?.group === "lid");
  const entryOpts = opts.filter((id) => optRow(id)?.group === "entry");
  const flagOpts = opts.filter((id) => !["lid", "entry"].includes(optRow(id)?.group));
  const addTxt = (id) => (optRow(id)?.add ? `<span class="add">+${inr(optRow(id).add)}</span>` : "");

  panel.innerHTML = `
  <section class="sec">
    <h2>${t("p.type")}</h2>
    <div class="chips tiles3">${fams}<button class="chip wide" data-family="" aria-pressed="${!p}">${t("p.unsure")}</button></div>
    ${p ? `<label class="field" style="margin-top:14px"><span>${t("p.product")}</span>
      <select id="product">${famProducts.map((x) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(pick(x.name))}</option>`).join("")}</select></label>` : `<p class="hint">${t("p.unsureNote")}</p>`}
  </section>

  <section class="sec">
    <h2>${t("p.sizes")}</h2>
    ${shape === "pallet" ? `<p class="hint" style="margin:0 0 10px">${t("p.footprint")}</p>` : `
    <label class="field"><span>${t("p.basis")}</span><select id="basis">
      <option value="item" ${s.basis === "item" ? "selected" : ""}>${t("p.basisItem")}</option>
      <option value="internal" ${s.basis === "internal" ? "selected" : ""}>${t("p.basisInternal")}</option>
      <option value="overall" ${s.basis === "overall" ? "selected" : ""}>${t("p.basisOverall")}</option></select></label>`}
    <div class="row3">
      <label class="field"><span>${t("p.L")}</span>${num("L", s.L)}</label>
      <label class="field"><span>${t("p.B")}</span>${num("B", s.B)}</label>
      <label class="field"><span>${shape === "pallet" ? t("p.loadH") : t("p.H")}</span>${num("H", s.H)}</label>
    </div>
    ${s.basis === "item" && shape !== "pallet" ? `<p class="hint">${t("p.basisNoteItem")}</p>` : ""}
  </section>

  <section class="sec">
    <h2>${t("p.item")}</h2>
    <label class="field"><span>${t("p.desc")}</span><input type="text" data-item="desc" value="${esc(s.item.desc)}" placeholder="${esc(t("p.descPh"))}"></label>
    <div class="row3">
      <label class="field"><span>${t("p.weight")}</span><input type="number" inputmode="decimal" min="0" data-item="weight" value="${esc(s.item.weight)}"></label>
      <label class="field"><span>${t("p.qty")}</span><input type="number" inputmode="numeric" min="1" data-item="qty" value="${esc(s.item.qty)}"></label>
      <label class="field"><span>${t("p.fragility")}</span><select data-item="fragility">${["standard", "fragile", "very"].map((k) =>
        `<option value="${k}" ${s.item.fragility === k ? "selected" : ""}>${t("frag." + k)}</option>`).join("")}</select></label>
    </div>
    <div class="field"><span>${t("p.handling")}</span><div class="chips tiles3" id="handling">${["forklift", "crane", "manual"].map((k) =>
      `<button class="chip" data-v="${k}" aria-pressed="${s.item.handling.includes(k)}">${t("hand." + k)}</button>`).join("")}</div></div>
    <div class="row">
      <label class="field"><span>${t("p.dest")}</span><input type="text" data-item="dest" value="${esc(s.item.dest)}"></label>
      <label class="field"><span>${t("p.date")}</span><input type="date" data-item="date" value="${esc(s.item.date)}"></label>
    </div>
  </section>

  ${p ? `<section class="sec">
    <h2>${t("p.material")}</h2>
    <select id="material" class="field">${p.materials.map((x) => `<option value="${x.id}" ${x.id === s.materialId ? "selected" : ""}>${esc(matName(x.name))}</option>`).join("")}
      <option value="recommend" ${s.materialId === "recommend" ? "selected" : ""}>${t("p.recMat")}</option></select>
    <p class="hint">${m ? esc(pick(m.note)) : t("p.recMatNote")}</p>
  </section>

  <section class="sec">
    <h2>${t("p.construction")}</h2>
    ${lidOpts.length ? `<div class="field"><span>${t("p.lid")}</span><div class="chips tiles" id="lid">${lidOpts.map((id) =>
      `<button class="chip" data-v="${id}" aria-pressed="${s.choices.lid === id}"><span>${esc(optName(id, optRow(id).name))}</span>${optRow(id).add ? `<span class="add">+${inr(optRow(id).add)}</span>` : ""}</button>`).join("")}</div></div>` : ""}
    ${entryOpts.length ? `<div class="field"><span>${t("p.entry")}</span><div class="chips tiles" id="entry">${entryOpts.map((id) =>
      `<button class="chip" data-v="${id}" aria-pressed="${s.choices.entry === id}"><span>${esc(optName(id, optRow(id).name))}</span>${optRow(id).add ? `<span class="add">+${inr(optRow(id).add)}</span>` : ""}</button>`).join("")}</div></div>` : ""}
    ${flagOpts.length ? `<div class="field"><span>${t("p.extras")}</span><div class="checks">${flagOpts.map((id) =>
      `<label class="check"><input type="checkbox" data-flag="${id}" ${s.choices.flags.includes(id) ? "checked" : ""}><span>${esc(optName(id, optRow(id).name))}</span>${addTxt(id)}</label>`).join("")}</div></div>` : ""}
    ${s.choices.flags.includes("stencil") ? `<label class="field"><span>${t("p.stencilText")}</span><input type="text" id="stencil" maxlength="40" value="${esc(s.stencil)}"></label>` : ""}
  </section>` : ""}

  <section class="sec price-box">
    <h2>${t("p.price")}</h2>
    <div id="price">${priceHTML()}</div>
  </section>

  <section class="sec">
    <details ${Object.values(s.details).some(Boolean) ? "open" : ""}><summary>${t("p.details")}</summary>
      <div class="row"><label class="field"><span>${t("p.name")}</span><input type="text" data-detail="name" value="${esc(s.details.name)}" autocomplete="name"></label>
        <label class="field"><span>${t("p.company")}</span><input type="text" data-detail="company" value="${esc(s.details.company)}" autocomplete="organization"></label></div>
      <div class="row"><label class="field"><span>${t("p.phone")}</span><input type="tel" data-detail="phone" value="${esc(s.details.phone)}" autocomplete="tel"></label>
        <label class="field"><span>${t("p.emailF")}</span><input type="email" data-detail="email" value="${esc(s.details.email)}" autocomplete="email"></label></div>
      <label class="field"><span>${t("p.notes")}</span><textarea data-detail="notes">${esc(s.details.notes)}</textarea></label>
    </details>
    <div class="actions">
      <button class="btn primary" id="order">${t("p.order")}</button>
      <button class="btn" id="preview">${t("p.preview")}</button>
      <button class="btn ghost small" id="reset">${t("p.reset")}</button>
    </div>
  </section>`;
  update();
}
function update() { renderView(); const pr = $("#price"); if (pr) pr.innerHTML = priceHTML(); save(); }

panel.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.item) { s.item[el.dataset.item] = el.value; return save(); }
  if (el.dataset.detail) { s.details[el.dataset.detail] = el.value; return save(); }
  if (["L", "B", "H"].includes(el.id)) { const v = parseFloat(el.value); if (v > 0) { s[el.id] = Math.min(20000, v); update(); } return; }
  if (el.id === "stencil") { s.stencil = el.value; update(); }
});
panel.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "product") { chooseProduct(el.value); return renderPanel(); }
  if (el.id === "material") {
    s.materialId = el.value;
    const m = material();
    if (m) { const allowed = new Set(m.options); s.choices.flags = s.choices.flags.filter((f) => allowed.has(f)); if (s.choices.lid && !allowed.has(s.choices.lid)) s.choices.lid = defaultChoices(product(), m).lid; }
    return renderPanel();
  }
  if (el.id === "basis") { s.basis = el.value; return renderPanel(); }
  if (el.dataset.flag) {
    const f = el.dataset.flag;
    s.choices.flags = el.checked ? [...new Set([...s.choices.flags, f])] : s.choices.flags.filter((x) => x !== f);
    return f === "stencil" ? renderPanel() : update();
  }
});
panel.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if ("family" in b.dataset) {
    if (!b.dataset.family) { s.productId = null; s.materialId = "recommend"; s.family = ""; s.basis = "item"; return renderPanel(); }
    const pid = cat.products.find((p) => p.family === b.dataset.family)?.id;
    chooseProduct(pid); return renderPanel();
  }
  if (b.closest("#handling")) {
    const v = b.dataset.v, h = s.item.handling;
    s.item.handling = h.includes(v) ? h.filter((x) => x !== v) : [...h, v];
    b.setAttribute("aria-pressed", s.item.handling.includes(v)); return save();
  }
  if (b.closest("#lid")) { s.choices.lid = b.dataset.v; return renderPanel(); }
  if (b.closest("#entry")) { s.choices.entry = b.dataset.v; return renderPanel(); }
  if (b.id === "reset") { if (confirm(t("p.resetConfirm"))) { fresh(); renderPanel(); } return; }
  if (b.id === "preview") return makeBrief("preview", b);
  if (b.id === "order") return makeBrief("order", b);
});

// rotate by dragging
let drag = null;
canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  view.yaw = drag.yaw + (e.clientX - drag.x) * 0.5;
  view.pitch = Math.max(5, Math.min(70, drag.pitch + (e.clientY - drag.y) * 0.3));
  renderView();
});
canvas.addEventListener("pointerup", () => (drag = null));
canvas.addEventListener("pointercancel", () => (drag = null));
$("#rot-l").addEventListener("click", () => { view.yaw -= 30; renderView(); });
$("#rot-r").addEventListener("click", () => { view.yaw += 30; renderView(); });
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(renderView, 100); });
document.addEventListener("langchange", () => cat && renderPanel());

// ------------------------------------------------------------------ brief + order
async function makeBrief(kind, btn) {
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = t("p.preparing");
  try {
    const { buildBrief } = await import("./brief.js");
    const out = await buildBrief({ s, cat, product: product(), material: material(), spec: modelSpec(), view, kind, selected: selectedOptions() });
    if (kind === "preview") download(out.pdf); else openOrder(out);
  } catch (err) {
    console.error(err); alert("Sorry, the PDF could not be created on this device. Please try another browser.");
  } finally { btn.disabled = false; btn.textContent = label; }
}
function download(f) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function message(ref) {
  const p = product(), m = material(), i = s.item, d = s.details;
  const sizeWord = p?.shape === "pallet" ? `Footprint ${s.L} × ${s.B} mm, load height ${s.H} mm` : `${s.L} × ${s.B} × ${s.H} mm (${s.basis} dimensions)`;
  return [
    "Hello Vinsan Packers,", "", "Please quote for this packaging requirement.", "",
    `Ref: ${ref}`, `Packaging: ${p ? p.name.en : "Please recommend"}`, `Material: ${m ? m.name : "Please recommend"}`, `Sizes: ${sizeWord}`,
    selectedOptions().length ? `Construction: ${selectedOptions().map((id) => optNameEn(id)).join(", ")}` : "",
    i.desc ? `Item: ${i.desc}` : "", i.weight ? `Weight: ${i.weight} kg each` : "", `Quantity: ${i.qty || 1}`,
    i.dest ? `Destination: ${i.dest}` : "", i.date ? `Required by: ${i.date}` : "", "",
    `Attached: ${ref}.pdf (plus any drawings or photos)`, "",
    ...[d.name, d.company, d.phone, d.email].filter(Boolean), ...(d.notes ? ["", d.notes] : []),
  ].filter((x, k, a) => x !== "" || a[k - 1] !== "").join("\n");
}
function openOrder(out) {
  const dlg = $("#order-dialog"), files = [out.pdf];
  const msg = message(out.ref), subject = `Packaging enquiry ${out.ref} · ${product()?.name.en || "Recommendation"}`;
  const canShare = !!(navigator.canShare && navigator.canShare({ files }));
  const wa = whatsapp(msg);
  dlg.innerHTML = `<div class="od">
    <h2>${t("o.title")}</h2><p class="hint">${t("o.files")}</p>
    <ul class="files">${files.map((f) => `<li><span>${esc(f.name)}</span><span>${Math.max(1, Math.round(f.size / 1024))} KB</span></li>`).join("")}</ul>
    ${canShare ? `<div class="opt"><button class="btn primary" id="o-share">${t("o.share")}</button><p>${t("o.shareHint", { email: CONTACT.email })}</p></div>` : ""}
    <div class="opt"><a class="btn ${canShare ? "" : "primary"}" href="${mailto(subject, msg)}">${t("o.email")}</a><p>${t("o.emailHint")}</p></div>
    ${wa ? `<div class="opt"><a class="btn" href="${wa}" target="_blank" rel="noopener">WhatsApp</a></div>` : ""}
    <div class="opt btn-row"><button class="btn ghost small" id="o-dl">${t("o.download")}</button>
      <button class="btn ghost small" id="o-copy">${t("o.copy")}</button><button class="btn ghost small" id="o-close">${t("close")}</button></div>
    <p class="hint" id="o-status"></p></div>`;
  const st = $("#o-status", dlg);
  const dl = () => { download(out.pdf); st.textContent = t("o.downloaded"); };
  if (!canShare) dl();
  dlg.onclick = async (e) => {
    const b = e.target.closest("button, a");
    if (e.target === dlg || b?.id === "o-close") return dlg.close();
    if (b?.id === "o-share") { try { await navigator.share({ files, title: subject, text: msg }); } catch (er) { if (er.name !== "AbortError") dl(); } }
    if (b?.id === "o-dl") dl();
    if (b?.id === "o-copy") { try { await navigator.clipboard.writeText(CONTACT.email); b.textContent = t("o.copied"); } catch {} }
  };
  dlg.showModal();
}

// ------------------------------------------------------------------ boot
(async () => {
  cat = await (await fetch(`${BASE}/data/catalogue.json`)).json();
  await document.fonts.load("600 14px Mukta").catch(() => {});
  const want = new URLSearchParams(location.search).get("product");
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE)); } catch {}
  const valid = saved && (saved.productId === null || cat.products.some((p) => p.id === saved.productId));
  if (valid && (!want || want === saved.productId)) s = saved; else fresh(want);
  renderPanel();
})().catch((e) => { console.error(e); panel.innerHTML = `<p class="loading">The planner could not load. Please refresh.</p>`; });
