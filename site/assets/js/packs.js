// Packs: /packs lists every pack; /packs/<id> opens the builder for one pack (pages built ahead by
// scripts/build-pages.mjs; this script takes over the content once the data has loaded).
// Data: /data/packs.json (from the Sheet's pack tabs) and /data/catalogue.json (for prices of items
// that are existing products: rate x size from the Products tab, so no price is repeated).
// The builder keeps its state in localStorage per pack, and can be shared as a link (#s=...).
import { CONTACT, mailto, whatsapp } from "./config.js";
import { t, pick, esc, inr, lang } from "./i18n.js";
import { initChrome } from "./common.js";
import { mountNav } from "./nav.js";
import { enrich } from "./extras.js";
import { icon, cover } from "./pack-art.js";
import { U } from "./urls.js";

// Old addresses: /packs?p=<id>#s=… now live at /packs/<id>#s=…
const oldP = new URLSearchParams(location.search).get("p");
if (oldP) location.replace(U.pack(lang(), oldP) + location.hash);

initChrome();
mountNav("packs");

const main = document.getElementById("main");
const CATS = ["gifts", "stationery", "identity", "signs", "tapes", "events", "supplied"];
let data = null, cat = null, pack = null, st = null;
const item = (id) => data.items.find((i) => i.id === id);
const inputOf = (id) => pack.inputs.find((i) => i.id === id);
const en = (o) => (o && o.en) || "";

// ------------------------------------------------------------------ prices and quantities
const area = (o, unit) => (unit === "sqin" ? (o.L * o.B) / 645.16 : (o.L * o.B) / 100);

// Approximate price of one unit, or null when it is priced in the quotation.
function unitRate(it, optIdx) {
  const o = it.options[optIdx] || it.options[0] || null;
  if (!it.product) return it.rate == null ? null : it.rate + (o?.add || 0);
  const p = cat.products.find((x) => x.id === it.product);
  const v = p && ((it.variant && p.variants.find((x) => x.id === it.variant)) || p.variants[0]);
  if (!v || v.rate == null || !o || o.L == null) return null;
  let r = v.rate * area(o, v.rateUnit);
  if (it.addon) {
    const a = cat.options.find((x) => x.id === it.addon);
    if (a && a.method === "area" && a.rate != null) r += a.rate * area(o, a.unit) * (a.factor || 1);
  }
  return Math.round(r);
}

// HSN / GST: from the product for product items, else from the item row (blank = to confirm).
function tax(it) {
  if (it.product) {
    const p = cat.products.find((x) => x.id === it.product);
    const v = p && ((it.variant && p.variants.find((x) => x.id === it.variant)) || p.variants[0]);
    return { hsn: v?.hsn || null, gst: v?.gst ?? null };
  }
  return { hsn: it.hsn, gst: it.gst };
}

function ruleQty(rule) {
  const [kind, a, b] = rule.split(":");
  if (kind === "fixed") return +a;
  const val = (k) => Math.max(0, Math.floor(+st.in[k] || 0));
  if (kind === "every") return Math.ceil(val(a) / (+b || 1));
  return Math.round(a.split("*").reduce((m, k) => m * val(k), 1) * (b == null ? 1 : +b));
}
const qtyOf = (row) => (row.q == null ? ruleQty(row.r) : row.q);

function ruleText(rule) {
  const [kind, a, b] = rule.split(":");
  if (kind === "fixed") return t("pk.rule.fixed");
  const lab = (k) => pick(inputOf(k)?.label) || k;
  if (kind === "every") return t("pk.rule.every", { k: b, input: lab(a).toLowerCase() });
  return `${b == null ? 1 : b} × ${a.split("*").map(lab).join(" × ")}`;
}

// ------------------------------------------------------------------ state
const key = () => `kb-pack-${pack.id}`;
function fresh() {
  return {
    v: 1, in: Object.fromEntries(pack.inputs.map((i) => [i.id, i.default])), names: "", logo: null,
    rows: pack.contents.filter((c) => c.on && item(c.item)).map((c) => newRow(c.item, c.rule, c.option, c.print)),
  };
}
function newRow(id, rule, optLabel, print) {
  const it = item(id);
  const o = Math.max(0, it.options.findIndex((x) => x.label === optLabel));
  return { i: id, r: rule, o, p: print || it.print || "", q: null };
}
function save() { try { localStorage.setItem(key(), JSON.stringify(st)); } catch { /* full (big logo): keep going without saving */ } }
function load() {
  const h = location.hash.match(/#s=([\w-]+)/);
  if (h) {
    try {
      const s = JSON.parse(decodeURIComponent(escape(atob(h[1].replace(/-/g, "+").replace(/_/g, "/")))));
      if (s && s.rows) { history.replaceState(null, "", location.pathname); return { ...fresh(), ...s, logo: null }; }
    } catch { /* bad link: fall back */ }
  }
  try { const s = JSON.parse(localStorage.getItem(key())); if (s && s.v === 1 && s.rows) return s; } catch { /* ignore */ }
  return fresh();
}
function shareLink(withNames = true) {
  const s = { v: 1, in: st.in, rows: st.rows, names: withNames ? st.names : "" };
  const b = btoa(unescape(encodeURIComponent(JSON.stringify(s)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${location.origin}${U.pack(lang(), pack.id)}#s=${b}`;
}
const names = () => st.names.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

// ------------------------------------------------------------------ list page
function renderList() {
  document.title = `${t("pk.eyebrow")} · Karnik Brothers`;
  main.innerHTML = `
    <header class="phead"><p class="eyebrow">${t("pk.eyebrow")}</p><h1>${t("pk.title")}</h1><p>${t("pk.intro")}</p></header>
    <ul class="pk-grid">${data.packs.map((p) => `
      <li><a class="pk-card" href="${U.pack(lang(), p.id)}">
        ${cover(p)}
        <span class="pk-for">${esc(pick(p.for))}</span>
        <strong>${esc(pick(p.name))}</strong>
        <span class="pk-line">${esc(pick(p.line))}</span>
        <span class="pk-go">${t("pk.build")} →</span>
      </a></li>`).join("")}</ul>
    <p class="pk-note">${t("pk.picture")}</p>`;
}

// ------------------------------------------------------------------ builder
function renderBuilder() {
  document.title = `${pick(pack.name)} · Karnik Brothers`;
  const nm = pack.names;
  main.innerHTML = `
    <p class="pk-crumb"><a href="${U.packs(lang())}">← ${t("pk.back")}</a></p>
    <header class="pk-head">
      <div><p class="eyebrow">${esc(pick(pack.for))}</p><h1>${esc(pick(pack.name))}</h1><p>${esc(pick(pack.line))}</p></div>
      ${cover(pack)}
    </header>
    <div class="pk-layout">
      <aside class="pk-side">
        <section class="pk-box"><h2>${t("pk.numbers")}</h2><p class="help">${t("pk.numbersHelp")}</p>
          <div class="pk-inputs">${pack.inputs.map((i) => `
            <label><span>${esc(pick(i.label))}</span><input type="number" inputmode="numeric" min="0" step="1" data-in="${i.id}" value="${+st.in[i.id] || 0}"></label>`).join("")}</div>
        </section>
        <section class="pk-box"><h2>${t("pk.branding")}</h2>
          <div class="pk-logo">
            <span class="pk-logo-img">${st.logo ? `<img src="${st.logo}" alt="">` : icon("box")}</span>
            <div><strong>${t("pk.logo")}</strong><p class="help">${t("pk.logoHelp")}</p>
              <label class="btn small">${st.logo ? t("pk.logoChange") : t("pk.logoUp")}<input type="file" accept="image/*" id="pk-logo" hidden></label></div>
          </div>
          ${nm ? `<label class="pk-names"><strong>${esc(pick(nm))}</strong><span class="help">${t("pk.namesHelp")}</span>
            <textarea id="pk-names" rows="5" spellcheck="false">${esc(st.names)}</textarea></label>
            <p class="pk-ncount" id="pk-ncount"></p>` : ""}
        </section>
      </aside>
      <section class="pk-sheet" aria-labelledby="pk-list-h">
        <div class="pk-sheet-head"><h2 id="pk-list-h">${t("pk.list")}</h2><button type="button" class="linkish" id="pk-reset">${t("pk.startAgain")}</button></div>
        <div class="pk-table" role="table" aria-labelledby="pk-list-h">
          <div class="pk-tr pk-th" role="row">
            <span role="columnheader">${t("pk.col.item")}</span><span role="columnheader">${t("pk.col.option")}</span>
            <span role="columnheader">${t("pk.col.print")}</span><span role="columnheader" class="num">${t("pk.col.qty")}</span>
            <span role="columnheader" class="num">${t("pk.col.rate")}</span><span role="columnheader" class="num">${t("pk.col.amount")}</span><span></span>
          </div>
          <div id="pk-rows" role="rowgroup"></div>
        </div>
        <label class="pk-add"><span class="sr-only">${t("pk.add")}</span><select id="pk-add"></select></label>
        <div class="pk-total" id="pk-total" aria-live="polite"></div>
        <div class="pk-actions">
          <button type="button" class="btn primary" id="pk-wa">${t("pk.wa")}</button>
          <button type="button" class="btn" id="pk-mail">${t("pk.mail")}</button>
          <button type="button" class="btn" id="pk-xlsx">${t("pk.excel")}</button>
          <button type="button" class="btn" id="pk-pdf">${t("pk.pdf")}</button>
          <button type="button" class="btn ghost" id="pk-link">${t("pk.link")}</button>
        </div>
        <p class="help" id="pk-msg" role="status">${t("pk.sendHelp")}</p>
      </section>
    </div>`;
  drawRows(); drawAdd(); drawTotal(); drawNames();
}

function printCell(row, it) {
  if (!it.print) return `<span class="muted">${t("pk.print.plain")}</span>`;
  if (it.print === "name") return `<span>${t("pk.print.name")}</span>`;
  if (it.print === "logo") return `<label class="pk-chk"><input type="checkbox" data-print ${row.p ? "checked" : ""}> ${t("pk.print.logo")}</label>`;
  const v = row.p || "both";
  return `<select data-print aria-label="${t("pk.col.print")}">${["both", "name", "logo"].map((k) => `<option value="${k}"${k === v ? " selected" : ""}>${t("pk.print." + k)}</option>`).join("")}</select>`;
}

function rowHTML(row, k) {
  const it = item(row.i); if (!it) return "";
  const q = qtyOf(row), rate = unitRate(it, row.o), auto = ruleQty(row.r);
  return `<div class="pk-tr" role="row" data-k="${k}">
    <span class="pk-item" role="cell">${icon(it.icon)}<span><strong>${esc(pick(it.name))}</strong>
      <small>${esc(ruleText(row.r))}${it.supplied ? ` · <span class="pk-tag" title="${t("pk.supplied")}">${t("pk.suppliedShort")}</span>` : ""}</small></span></span>
    <span role="cell" data-label="${t("pk.col.option")}">${it.options.length > 1
      ? `<select data-opt aria-label="${t("pk.col.option")}">${it.options.map((o, j) => `<option value="${j}"${j === row.o ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`
      : `<span class="muted">${esc(it.options[0]?.label || "—")}</span>`}</span>
    <span role="cell" data-label="${t("pk.col.print")}">${printCell(row, it)}</span>
    <span role="cell" class="num" data-label="${t("pk.col.qty")}"><input type="number" inputmode="numeric" min="0" step="1" data-qty value="${q}" aria-label="${t("pk.col.qty")}" class="${row.q != null ? "edited" : ""}">
      ${row.q != null ? `<button type="button" class="pk-undo" data-undo title="${t("pk.reset", { n: auto })}">↺ ${auto}</button>` : ""}</span>
    <span role="cell" class="num" data-label="${t("pk.col.rate")}">${rate == null ? `<span class="muted">${t("pk.onRequest")}</span>` : inr(rate)}</span>
    <span role="cell" class="num pk-amt" data-label="${t("pk.col.amount")}">${rate == null ? "—" : inr(rate * q)}</span>
    <span role="cell"><button type="button" class="pk-x" data-del aria-label="${t("pk.remove")}: ${esc(pick(it.name))}">×</button></span>
  </div>`;
}

function drawRows() {
  const el = document.getElementById("pk-rows");
  el.innerHTML = st.rows.length ? st.rows.map(rowHTML).join("") : `<p class="pk-empty">${t("pk.empty")}</p>`;
}
function drawRow(k) {
  const el = main.querySelector(`.pk-tr[data-k="${k}"]`);
  if (!el) return;
  const tmp = document.createElement("div"); tmp.innerHTML = rowHTML(st.rows[k], k);
  el.replaceWith(tmp.firstElementChild);
}

function drawAdd() {
  const inList = new Set(st.rows.map((r) => r.i));
  const sug = pack.contents.filter((c) => !inList.has(c.item) && item(c.item));
  const groups = CATS.map((c) => [c, data.items.filter((i) => i.cat === c && !inList.has(i.id) && !sug.some((s) => s.item === i.id))]).filter(([, l]) => l.length);
  document.getElementById("pk-add").innerHTML = `<option value="">${t("pk.add")}</option>` +
    (sug.length ? `<optgroup label="${t("pk.suggested")}">${sug.map((c) => `<option value="${c.item}">${esc(pick(item(c.item).name))}</option>`).join("")}</optgroup>` : "") +
    groups.map(([c, l]) => `<optgroup label="${t("pk.cat." + c)}">${l.map((i) => `<option value="${i.id}">${esc(pick(i.name))}</option>`).join("")}</optgroup>`).join("");
}

function totals() {
  let sum = 0, req = 0;
  for (const r of st.rows) { const q = qtyOf(r); if (!q) continue; const rate = unitRate(item(r.i), r.o); if (rate == null) req++; else sum += rate * q; }
  return { sum, req };
}
function drawTotal() {
  const { sum, req } = totals();
  document.getElementById("pk-total").innerHTML = `
    <div class="pk-sum"><span>${t("pk.total")}</span><strong>${inr(sum)}</strong></div>
    ${req ? `<p>${t(req === 1 ? "pk.reqCount1" : "pk.reqCount", { n: req })}</p>` : ""}
    <p class="help">${t("pk.noGst")} ${t("pk.discount")}</p>`;
}

function drawNames() {
  const el = document.getElementById("pk-ncount"); if (!el) return;
  const n = names().length, first = pack.inputs[0];
  el.innerHTML = n ? `${t("pk.namesCount", { n })}${n !== +st.in[first.id]
    ? ` · <button type="button" class="linkish" id="pk-usen">${t("pk.useNames", { n, input: pick(first.label).toLowerCase() })}</button>` : ""}` : "";
}

// ------------------------------------------------------------------ events
main.addEventListener("input", (e) => {
  if (!pack) return;
  const x = e.target;
  if (x.dataset.in != null) {
    st.in[x.dataset.in] = Math.max(0, Math.floor(+x.value || 0));
    st.rows.forEach((r, k) => { if (r.q == null) refreshRow(k); });
    drawTotal(); drawNames(); save();
  } else if (x.matches("[data-qty]")) {
    const k = +x.closest(".pk-tr").dataset.k, row = st.rows[k];
    const v = Math.max(0, Math.floor(+x.value || 0));
    row.q = v === ruleQty(row.r) ? null : v;
    x.classList.toggle("edited", row.q != null);
    refreshRow(k, true); drawTotal(); save();
  } else if (x.id === "pk-names") {
    st.names = x.value; drawNames(); save();
  }
});
// Update a row's numbers in place (keeps focus while typing); rebuild it only when the undo button must change.
function refreshRow(k, typing = false) {
  const el = main.querySelector(`.pk-tr[data-k="${k}"]`); if (!el) return;
  const row = st.rows[k], it = item(row.i), q = qtyOf(row), rate = unitRate(it, row.o);
  if (!typing) el.querySelector("[data-qty]").value = q;
  el.querySelector(".pk-amt").textContent = rate == null ? "—" : inr(rate * q);
  const undo = el.querySelector("[data-undo]");
  if (row.q != null && !undo) {
    const b = document.createElement("button"); b.type = "button"; b.className = "pk-undo"; b.dataset.undo = "";
    el.querySelector("[data-qty]").after(b);
  }
  if (row.q == null && undo) undo.remove();
  const u = el.querySelector("[data-undo]");
  if (u) { const a = ruleQty(row.r); u.textContent = `↺ ${a}`; u.title = t("pk.reset", { n: a }); }
}

main.addEventListener("change", (e) => {
  if (!pack) return;
  const x = e.target, tr = x.closest(".pk-tr"), k = tr ? +tr.dataset.k : -1;
  if (x.matches("[data-opt]")) { st.rows[k].o = +x.value; drawRow(k); drawTotal(); save(); }
  else if (x.matches("[data-print]")) { st.rows[k].p = x.type === "checkbox" ? (x.checked ? "logo" : "") : x.value; save(); }
  else if (x.id === "pk-add" && x.value) {
    const c = pack.contents.find((c) => c.item === x.value), it = item(x.value), first = pack.inputs[0].id;
    const rule = c ? c.rule : (["gifts", "stationery", "identity"].includes(it.cat) ? `per:${first}:1` : "fixed:1");
    st.rows.push(newRow(x.value, rule, c?.option, c?.print));
    drawRows(); drawAdd(); drawTotal(); save();
    main.querySelector(`.pk-tr[data-k="${st.rows.length - 1}"] [data-qty]`)?.focus();
  } else if (x.id === "pk-logo" && x.files[0]) {
    const f = x.files[0], rd = new FileReader();
    rd.onload = () => { st.logo = rd.result; save(); renderBuilder(); };
    rd.readAsDataURL(f);
  }
});

main.addEventListener("click", async (e) => {
  if (!pack) return;
  const b = e.target.closest("button"); if (!b) return;
  const tr = b.closest(".pk-tr"), k = tr ? +tr.dataset.k : -1;
  if (b.matches("[data-del]")) { st.rows.splice(k, 1); drawRows(); drawAdd(); drawTotal(); save(); }
  else if (b.matches("[data-undo]")) { st.rows[k].q = null; drawRow(k); drawTotal(); save(); }
  else if (b.id === "pk-usen") {
    const first = pack.inputs[0].id; st.in[first] = names().length;
    main.querySelector(`[data-in="${first}"]`).value = st.in[first];
    st.rows.forEach((r, j) => { if (r.q == null) refreshRow(j); }); drawTotal(); drawNames(); save();
  } else if (b.id === "pk-reset") {
    if (!confirm(t("pk.startAgain") + "?")) return;
    const logo = st.logo; st = fresh(); st.logo = logo; save(); renderBuilder();
  } else if (b.id === "pk-wa") { open(whatsapp(message()), "_blank", "noopener"); }
  else if (b.id === "pk-mail") { location.href = mailto(`Quotation request: ${en(pack.name)}`, message(1800)); }
  else if (b.id === "pk-link") {
    try { await navigator.clipboard.writeText(shareLink()); } catch { prompt("", shareLink()); }
    msg(t("pk.copied"));
  } else if (b.id === "pk-xlsx") { busy(b, () => excel()); }
  else if (b.id === "pk-pdf") { busy(b, () => pdf()); }
});
async function busy(b, fn) { b.disabled = true; try { await fn(); } catch (err) { console.error(err); alert(String(err.message || err)); } finally { b.disabled = false; } }
function msg(s) { const m = document.getElementById("pk-msg"); if (m) m.textContent = s; }

// ------------------------------------------------------------------ outputs (always in English, for our office)
function lines() {
  return st.rows.map((r) => {
    const it = item(r.i), q = qtyOf(r), rate = unitRate(it, r.o), o = it.options[r.o] || it.options[0];
    const print = !it.print ? "" : it.print === "name" ? "Name" : it.print === "logo" ? (r.p ? "Logo" : "Plain") : { both: "Name + logo", name: "Name", logo: "Logo" }[r.p || "both"];
    return { it, q, rate, opt: o?.label || "", print, ...tax(it) };
  }).filter((l) => l.q > 0);
}
function message(limit = 3500) {
  const L = lines(), { sum, req } = totals();
  const head = `Hello Karnik Brothers, I'd like a quotation for the ${en(pack.name)}.\n` +
    pack.inputs.map((i) => `${en(i.label)}: ${st.in[i.id]}`).join(", ") + "\n\n";
  const body = L.map((l) => `${l.q} x ${en(l.it.name)}${l.opt ? ` (${l.opt})` : ""}${l.print && l.print !== "Plain" ? ` [${l.print}]` : ""}`).join("\n");
  const n = names().length;
  const tail = `\n\nApprox. total Rs ${sum.toLocaleString("en-IN")} without GST${req ? ` + ${req} item${req === 1 ? "" : "s"} priced in the quotation` : ""}.` +
    (n ? `\n${n} names in the list.` : "") + (st.logo ? "\nI'll send our logo here." : "");
  let link = shareLink(true);
  if ((head + body + tail + link).length > limit) link = shareLink(false);
  const text = head + body + tail + `\n\nFull list: ${link}`;
  return text.length > limit ? head + body.slice(0, Math.max(200, limit - head.length - tail.length - 80)) + "\n…" + tail + `\n\nFull list: ${shareLink(false)}` : text;
}
const fileBase = () => `Karnik-Brothers-${pack.id}-${new Date().toISOString().slice(0, 10)}`;
function download(blob, name) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function loadScript(src, globalName) {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  return new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = src; s.onload = () => res(window[globalName]); s.onerror = () => rej(new Error("Could not load " + src));
    document.head.append(s);
  });
}

async function excel() {
  const ExcelJS = await loadScript("/assets/vendor/exceljs.min.js", "ExcelJS");
  const wb = new ExcelJS.Workbook(); wb.creator = "Karnik Brothers website";
  const ws = wb.addWorksheet("Pack", { views: [{ state: "frozen", ySplit: 6 }] });
  ws.columns = [{ width: 5 }, { width: 40 }, { width: 26 }, { width: 13 }, { width: 9 }, { width: 7 }, { width: 14 }, { width: 16 }, { width: 8 }, { width: 7 }, { width: 24 }];
  const bold = { bold: true };
  ws.getCell("A1").value = `Karnik Brothers · ${en(pack.name)}`; ws.getCell("A1").font = { bold: true, size: 14 };
  ws.getCell("A2").value = `Date: ${new Date().toLocaleDateString("en-IN")}`;
  ws.getCell("A3").value = pack.inputs.map((i) => `${en(i.label)}: ${st.in[i.id]}`).join("   ·   ");
  ws.getCell("A4").value = "Approximate prices without GST. Larger quantities get discounts; final prices in our quotation.";
  ws.getCell("A4").font = { italic: true, color: { argb: "FF5F6368" } };
  const head = ["Sr", "Item", "Type", "Print", "Quantity", "Unit", "Approx. rate (₹)", "Approx. amount (₹)", "HSN", "GST %", "Note"];
  const hr = ws.getRow(6); hr.values = head; hr.font = { bold: true, color: { argb: "FFFFFFFF" } };
  hr.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1A1A1A" } }; c.alignment = { vertical: "middle", wrapText: true }; });
  const L = lines(); let r = 7;
  L.forEach((l, i) => {
    const row = ws.getRow(r);
    row.values = [i + 1, en(l.it.name), l.opt, l.print, l.q, l.it.unit, l.rate ?? "On request", null, l.hsn || "", l.gst ?? "",
      [l.it.supplied ? "Supplied (authorised reseller)" : "", l.rate == null ? "Priced in quotation" : ""].filter(Boolean).join("; ")];
    row.getCell(8).value = l.rate == null ? "" : { formula: `E${r}*G${r}`, result: l.rate * l.q };
    [7, 8].forEach((c) => (row.getCell(c).numFmt = "#,##0"));
    r++;
  });
  const tot = ws.getRow(r + 1);
  tot.getCell(7).value = "Approx. total"; tot.getCell(7).font = bold;
  tot.getCell(8).value = { formula: `SUM(H7:H${r - 1})`, result: totals().sum }; tot.getCell(8).font = bold; tot.getCell(8).numFmt = "#,##0";
  const n = names();
  if (n.length) {
    const ns = wb.addWorksheet("Names"); ns.columns = [{ width: 6 }, { width: 40 }];
    ns.getRow(1).values = ["Sr", en(pack.names) || "Names"]; ns.getRow(1).font = bold;
    n.forEach((x, i) => (ns.getRow(i + 2).values = [i + 1, x]));
  }
  if (st.logo) {
    const m = st.logo.match(/^data:image\/(png|jpe?g|gif);base64,(.*)$/);
    if (m) { const id = wb.addImage({ base64: m[2], extension: m[1] === "jpg" ? "jpeg" : m[1] }); ws.addImage(id, { tl: { col: 9, row: 0 }, ext: { width: 120, height: 60 } }); }
  }
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileBase() + ".xlsx");
}

async function pdf() {
  const { jsPDF } = await loadScript("/assets/vendor/jspdf.umd.min.js", "jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, M = 14; let y = 18;
  doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.text(`Karnik Brothers · ${en(pack.name)}`, M, y);
  if (st.logo && /^data:image\/(png|jpe?g)/.test(st.logo)) { try { doc.addImage(st.logo, W - M - 30, 8, 30, 15, undefined, "FAST"); } catch { /* skip */ } }
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); y += 6;
  doc.text(`Date: ${new Date().toLocaleDateString("en-IN")}   ·   ${pack.inputs.map((i) => `${en(i.label)}: ${st.in[i.id]}`).join("   ·   ")}`, M, y);
  y += 5; doc.setTextColor(95); doc.text("Approximate prices in Rs, without GST. Larger quantities get discounts; final prices in our quotation.", M, y); doc.setTextColor(0);
  y += 8;
  const cols = [[M, "Sr"], [M + 8, "Item"], [M + 86, "Type / print"], [M + 134, "Qty"], [M + 150, "Rate"], [M + 170, "Amount"]];
  const header = () => { doc.setFont("helvetica", "bold"); cols.forEach(([x, h]) => doc.text(h, x, y)); doc.setDrawColor(30); doc.line(M, y + 1.5, W - M, y + 1.5); doc.setFont("helvetica", "normal"); y += 6; };
  header();
  const clean = (s) => String(s).replace(/[^\x20-\x7E]/g, (c) => ({ "×": "x", "₂": "2", "—": "-", "–": "-" }[c] || ""));
  lines().forEach((l, i) => {
    const a = doc.splitTextToSize(clean(en(l.it.name) + (l.it.supplied ? " (supplied)" : "")), 76), b = doc.splitTextToSize(clean([l.opt, l.print].filter(Boolean).join(" · ")), 46);
    const h = Math.max(a.length, b.length) * 4 + 2;
    if (y + h > 280) { doc.addPage(); y = 18; header(); }
    doc.text(String(i + 1), M, y); doc.text(a, M + 8, y); doc.text(b, M + 86, y); doc.text(String(l.q), M + 134, y);
    doc.text(l.rate == null ? "On request" : l.rate.toLocaleString("en-IN"), M + 150, y);
    doc.text(l.rate == null ? "-" : (l.rate * l.q).toLocaleString("en-IN"), M + 170, y);
    doc.setDrawColor(225); doc.line(M, y + h - 3.5, W - M, y + h - 3.5); y += h;
  });
  const { sum, req } = totals();
  if (y > 265) { doc.addPage(); y = 18; }
  y += 4; doc.setFont("helvetica", "bold"); doc.text(`Approx. total: Rs ${sum.toLocaleString("en-IN")}`, M + 118, y);
  doc.setFont("helvetica", "normal");
  if (req) { y += 5; doc.text(`+ ${req} item${req === 1 ? "" : "s"} priced in the quotation`, M + 118, y); }
  const n = names();
  if (n.length) {
    doc.addPage(); y = 18; doc.setFont("helvetica", "bold"); doc.text(clean(en(pack.names) || "Names"), M, y); doc.setFont("helvetica", "normal"); y += 7;
    n.forEach((x, i) => { if (y > 285) { doc.addPage(); y = 18; } doc.text(`${i + 1}. ${clean(x) || "(name in Hindi/Marathi - see Excel)"}`, M, y); y += 5; });
  }
  doc.setFontSize(8); doc.setTextColor(95);
  doc.text(`Karnik Brothers · ${CONTACT.mobile} · ${CONTACT.email}`, M, 290);
  download(doc.output("blob"), fileBase() + ".pdf");
}

// ------------------------------------------------------------------ start
function route() {
  const id = document.body.dataset.pack || "";
  pack = id ? data.packs.find((p) => p.id === id) || null : null;
  if (pack) { st = load(); renderBuilder(); } else renderList();
}
Promise.all([fetch("/data/packs.json").then((r) => r.json()), fetch("/data/catalogue.json").then((r) => r.json())])
  .then(([p, c]) => { data = p; cat = enrich(c); route(); })
  .catch(() => { main.innerHTML = `<p class="loading">${t("pk.eyebrow")}: …</p>`; });
