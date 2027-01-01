// New home page: a live plate in the hero, a scrolling client strip, and the "Under one roof"
// signpost that shows one sign at a time as you scroll.
import { CONTACT, mailto, whatsapp } from "./config.js";
import { t, esc, lang } from "./i18n.js";
import { initChrome } from "./common.js";
import { SIGNS, MORE, CLIENTS, productsFor } from "./signs.js";
import { art } from "./art.js";
import { mountNav } from "./nav.js";
import { buildIndex, mountSearch, searchBox } from "./search.js";

initChrome();
mountNav("home");
const L = { en: 0, hi: 1, mr: 2 };
const tr = (arr) => arr[L[lang()]] || arr[0];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let cat = null;

// ------------------------------------------------------------------ contact buttons
function contact() {
  document.getElementById("contact-btns").innerHTML = `
    <a class="btn primary" href="${mailto("Quotation request", "Hello Karnik Brothers,\n\nPlease find my drawing attached.\nMaterial:\nSize:\nQuantity:\n")}">${t("btn.email")} · ${CONTACT.email}</a>
    <a class="btn" href="${whatsapp("Hello Karnik Brothers, I'd like a quotation. I'll share my drawing here.")}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a>
    <a class="btn" href="tel:${CONTACT.mobile.replace(/\s/g, "")}">${t("btn.call")} · ${CONTACT.mobile}</a>`;
}

// ------------------------------------------------------------------ clients strip
function clients() {
  const items = CLIENTS.map((c) => `<span>${esc(c)}</span>`).join("");
  // Two copies so the strip can loop without a gap.
  document.getElementById("clients").innerHTML = items + CLIENTS.map((c) => `<span aria-hidden="true">${esc(c)}</span>`).join("");
}

// ------------------------------------------------------------------ live plate (drawn by the designer's own code)
const SHOW = [
  { tpl: "calibration", finish: "metallic_bs", product: "metallic-label" },
  { tpl: "equipment-id", finish: "stainless_etched", product: "ss-nameplate" },
  { tpl: "status-board", finish: "aluminium_etched", product: "aluminium-nameplate" },
  { tpl: "room", finish: "vinyl_print", product: "vinyl-uv" },
];
let plateTimer = 0;
async function livePlate() {
  const box = document.getElementById("plates");
  const [{ TEMPLATES, label }, { svgMarkup }] = await Promise.all([import("./designer/templates.js"), import("./designer/render.js")]);
  await document.fonts.load("700 16px 'IBM Plex Sans'", "A").catch(() => {});
  const draw = () => {
    const l = lang();
    box.innerHTML = SHOW.map((x, i) => {
      const tpl = TEMPLATES.find((tt) => tt.id === x.tpl);
      const s = {
        L: tpl.size.L, B: tpl.size.B, corner: tpl.corners, finish: x.finish, holeD: 4, holeInset: 5,
        _holes: /^holes-(\d)/.test(tpl.mounting) ? +tpl.mounting.slice(6) : 0,
        elements: tpl.build().map((e, j) => ({ ...e, id: "h" + i + j, text: e.key ? label(e.key, l) : e.text })),
      };
      return `<svg viewBox="0 0 ${s.L} ${s.B}" data-i="${i}" class="${i === 0 ? "on" : ""}" role="img" aria-label="">${svgMarkup(s, cat, { face: true, prefix: "hp" + i })}</svg>`;
    }).join("");
    setName(0);
  };
  const setName = (i) => {
    const p = cat.products.find((pp) => pp.id === SHOW[i].product), tpl = TEMPLATES.find((tt) => tt.id === SHOW[i].tpl);
    document.getElementById("plate-name").textContent = `${p ? tr([p.name.en, p.name.hi || p.name.en, p.name.mr || p.name.en]) : ""} · ${tpl.size.L} × ${tpl.size.B} mm`;
  };
  draw();
  document.addEventListener("langchange", draw);
  if (reduce) return;
  let i = 0;
  clearInterval(plateTimer);
  plateTimer = setInterval(() => {
    if (document.hidden) return;
    const svgs = box.querySelectorAll("svg");
    svgs[i]?.classList.remove("on");
    i = (i + 1) % SHOW.length;
    svgs[i]?.classList.add("on");
    setName(i);
  }, 3600);
}

// ------------------------------------------------------------------ signpost
function signpost() {
  const ol = document.getElementById("signs"), rail = document.getElementById("rail");
  const imgFor = (sign) => {
    const prods = productsFor(sign, cat.products);
    const p = prods.find((x) => x.images.length);
    return p ? `<img src="/img/products/thumb/${esc(p.images[0])}" alt="" loading="lazy" decoding="async">` : art(prods[0]?.variants[0].finish || "print_board");
  };
  const draw = () => {
    ol.innerHTML = SIGNS.map((sg, i) => `
      <li class="sign-row ${i % 2 ? "left" : "right"}" id="sign-${sg.id}" data-i="${i}">
        <div class="hold"><a class="sign" href="/products?s=${sg.id}">
          <span class="num">${String(i + 1).padStart(2, "0")}</span>
          <span class="title">${esc(tr(sg.name))}</span>
          <span class="line">${esc(tr(sg.line))}</span>
          <span class="go">${t("sign.see")} →</span>
        </a></div>
        <a class="photo" href="/products?s=${sg.id}" tabindex="-1" aria-hidden="true">${imgFor(sg)}</a>
      </li>`).join("") + `
      <li class="sign-row base"><a class="more" href="/products?s=more"><strong>${esc(tr(MORE.name))} →</strong><span>${esc(tr(MORE.line))}</span></a></li>`;
    rail.innerHTML = SIGNS.map((sg, i) => `<a href="#sign-${sg.id}" data-i="${i}"><span>${esc(tr(sg.name))}</span></a>`).join("");
    observe();
  };
  let io;
  const observe = () => {
    io?.disconnect();
    const rows = [...ol.querySelectorAll(".sign-row[data-i]")];
    if (reduce) { rows.forEach((r) => r.classList.add("on")); return; }
    io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        rows.forEach((r) => r.classList.toggle("on", r === e.target));
        rail.querySelectorAll("a").forEach((a) => a.classList.toggle("on", a.dataset.i === e.target.dataset.i));
      }
    }, { rootMargin: "-42% 0px -42% 0px" });
    rows.forEach((r) => io.observe(r));
  };
  draw();
  document.addEventListener("langchange", draw);

  // The pole fills as you scroll through the section; the side rail shows while it is on screen.
  const post = document.getElementById("post"), fill = post.querySelector(".pole-fill"), body = post.querySelector(".post-body");
  let raf = 0;
  const onScroll = () => {
    raf = 0;
    const r = body.getBoundingClientRect(), vh = innerHeight;
    const p = Math.max(0, Math.min(1, (vh * 0.5 - r.top) / r.height));
    fill.style.transform = `scaleY(${p})`;
    post.classList.toggle("in-view", r.top < vh * 0.4 && r.bottom > vh * 0.6);
  };
  addEventListener("scroll", () => { raf ||= requestAnimationFrame(onScroll); }, { passive: true });
  onScroll();
  rail.addEventListener("click", (ev) => {
    const a = ev.target.closest("a"); if (!a) return;
    ev.preventDefault();
    document.querySelector(a.getAttribute("href"))?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  });
}

// ------------------------------------------------------------------ boot
contact();
document.addEventListener("langchange", contact);
clients();
let ready;
const catP = fetch("/data/catalogue.json").then((r) => r.json());
function heroSearch() {
  const box = document.getElementById("hero-search");
  box.innerHTML = searchBox("hs");
  mountSearch(box.querySelector("form"), () => (ready ??= catP.then(buildIndex)));
}
heroSearch();
document.addEventListener("langchange", heroSearch);
catP.then((c) => {
  cat = c;
  signpost();
  livePlate().catch((e) => console.warn("live plate", e));
});
