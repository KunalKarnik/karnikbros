// Home page: real photos of our work in the hero, a scrolling client strip, and the "Under one roof"
// signpost that shows one sign at a time as you scroll.
import { CONTACT, mailto, whatsapp } from "./config.js";
import { U } from "./urls.js";
import { t, esc, lang } from "./i18n.js";
import { initChrome } from "./common.js";
import { SIGNS, MORE, CLIENTS, productsFor } from "./signs.js";
import { enrich, photo } from "./extras.js";
import { cover } from "./pack-art.js";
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

// ------------------------------------------------------------------ hero slideshow
// Real photos of our work, one slide drawn live by the designer, and (optional) short videos.
// Each photo links to its sign family. "wide" photos are landscape: shown whole over a blurred copy.
// A video slide: { video: "name", img: "name", sign, cap } with /img/work/name.mp4 (+ name.webm)
// and name.webp / name-640.webp as the still shown before it plays and for reduced motion.
const WORK = [
  { img: "led-letters", sign: "signboards", cap: ["Lit 3D letters on a building front", "बिल्डिंग पर रोशनी वाले 3D अक्षर", "इमारतीवर प्रकाशित 3D अक्षरे"] },
  { designer: true },
  { lit: ["lit-s-red", "lit-t-halo", "lit-b-white", "lit-runwal-box"], sign: "signboards",
    cap: ["Lit letters and light boxes, switched on", "रोशनी वाले अक्षर और लाइट बॉक्स, चालू", "प्रकाशित अक्षरे व लाइट बॉक्स, चालू"],
    caps: [["Face-lit red letter", "सामने से रोशन लाल अक्षर", "समोरून प्रकाशित लाल अक्षर"],
      ["Gold letter with a glowing edge", "चमकते किनारे वाला गोल्ड अक्षर", "चमकत्या कडेचे गोल्ड अक्षर"],
      ["White face-lit letter", "सामने से रोशन सफ़ेद अक्षर", "समोरून प्रकाशित पांढरे अक्षर"],
      ["Printed light box sign", "प्रिंटेड लाइट बॉक्स साइन", "प्रिंटेड लाइट बॉक्स साइन"]] },
  { img: "lit-day-night", sign: "signboards", wide: true, cap: ["One lit letter by day, and with warm or cool light at night", "एक ही अक्षर: दिन में, और रात में गर्म या ठंडी रोशनी के साथ", "एकच अक्षर: दिवसा, आणि रात्री उबदार किंवा थंड प्रकाशात"] },
  { img: "hvac-day-night", sign: "diagrams", wide: true, cap: ["HVAC layout board by day, and two ways it can glow at night", "HVAC लेआउट बोर्ड दिन में, और रात में चमकने के दो तरीके", "HVAC लेआउट फलक दिवसा, आणि रात्री चमकण्याचे दोन प्रकार"] },
  { img: "status-label-stand", sign: "metallic", cap: ["Instrument status label on an acrylic stand", "ऐक्रेलिक स्टैंड पर इंस्ट्रूमेंट स्टेटस लेबल", "ॲक्रेलिक स्टँडवर इन्स्ट्रुमेंट स्टेटस लेबल"] },
  { img: "glow-refuge-sign", sign: "glow", cap: ["Glow-in-the-dark refuge area sign, lights on and off", "अंधेरे में चमकने वाला रेफ्यूज एरिया साइन", "अंधारात चमकणारा रिफ्यूज एरिया साइन"] },
  { img: "meeting-room-slider", sign: "signboards", cap: ["Meeting room sign with a Vacant / Occupied slider", "खाली / व्यस्त स्लाइडर वाला मीटिंग रूम साइन", "रिकामी / व्यस्त स्लायडरसह मीटिंग रूम साइन"] },
  { img: "road-sign-stand", sign: "signboards", cap: ["Outdoor sign stand on a Thane road", "ठाणे की सड़क पर आउटडोर साइन स्टैंड", "ठाण्यातील रस्त्यावर आउटडोर साइन स्टँड"] },
  { img: "police-emblem-sticker", sign: "vinyl", cap: ["Maharashtra Police emblem, printed sticker", "महाराष्ट्र पुलिस चिह्न, प्रिंटेड स्टिकर", "महाराष्ट्र पोलीस बोधचिन्ह, प्रिंटेड स्टिकर"] },
  { img: "toilet-signs", sign: "signboards", wide: true, cap: ["Toilet signs: gold sticker, brass and acrylic cut-outs", "टॉयलेट साइन: गोल्ड स्टिकर, पीतल और ऐक्रेलिक कट-आउट", "टॉयलेट साइन: गोल्ड स्टिकर, पितळ व ॲक्रेलिक कट-आउट"] },
  { img: "acp-colours", sign: "signboards", wide: true, cap: ["Aluminium panel (ACP) colours for signboards", "साइनबोर्ड के लिए ऐल्युमिनियम पैनल (ACP) रंग", "साइनबोर्डसाठी ॲल्युमिनियम पॅनल (ACP) रंग"] },
];
const PLATES = [
  { tpl: "equipment-id", finish: "stainless_etched", product: "ss-nameplate" },
  { tpl: "calibration", finish: "metallic_bs", product: "metallic-label" },
  { tpl: "status-board", finish: "aluminium_etched", product: "aluminium-nameplate" },
  { tpl: "room", finish: "vinyl_print", product: "vinyl-uv" },
];
const PLATE_MS = 1800, LIT_MS = 1900, SLIDE_MS = 4500;
let workTimer = 0, plateTimer = 0;
const IMG_V = 3;

// Draws the designer plates into the designer slide (needs the catalogue for finishes and colours).
async function drawPlates(box) {
  const [{ TEMPLATES, label }, { svgMarkup }] = await Promise.all([import("./designer/templates.js"), import("./designer/render.js")]);
  await document.fonts.load("700 16px 'IBM Plex Sans'", "A").catch(() => {});
  const l = lang();
  box.innerHTML = PLATES.map((x, k) => {
    const tpl = TEMPLATES.find((tt) => tt.id === x.tpl);
    const st = {
      L: tpl.size.L, B: tpl.size.B, corner: tpl.corners, finish: x.finish, holeD: 4, holeInset: 5,
      _holes: /^holes-(\d)/.test(tpl.mounting) ? +tpl.mounting.slice(6) : 0,
      elements: tpl.build().map((e, m) => ({ ...e, id: "h" + k + m, text: e.key ? label(e.key, l) : e.text })),
    };
    return `<svg viewBox="0 0 ${st.L} ${st.B}" class="${k === 0 ? "on" : ""}" aria-hidden="true">${svgMarkup(st, cat, { face: true, prefix: "hp" + k })}</svg>`;
  }).join("");
}

function workPhotos() {
  const box = document.getElementById("work"), cap = document.getElementById("work-cap");
  // IMG_V: bump when photos change, so no browser keeps an old or missing copy.
  const u = (n) => `/img/work/${n}.webp?v=${IMG_V}`;
  const src = (n) => `src="${u(n + "-640")}" srcset="${u(n + "-640")} 480w, ${u(n)} 825w" sizes="(max-width: 860px) 92vw, 44vw"`;
  const capOf = (w) => w.designer ? t("h2.made") : tr(w.cap);
  let i = 0, plateI = 0;
  const slide = (w, j) => {
    const on = j === i, attrs = `role="group" aria-roledescription="slide" aria-label="${j + 1} / ${WORK.length}: ${esc(capOf(w))}"${on ? "" : ' tabindex="-1" aria-hidden="true"'}`;
    if (w.designer) return `<a class="shot designer${on ? " on" : ""}" href="${U.design(lang())}" ${attrs}><div class="plates" id="hero-plates"></div></a>`;
    // Lit signs: each photo "switches on" in turn.
    if (w.lit) return `<a class="shot lit${on ? " on" : ""}" href="${U.section(lang(), w.sign)}" ${attrs}>${w.lit.map((n, k) =>
      `<img class="ph${k === 0 ? " now" : ""}" ${src(n)} alt="${esc(tr(w.caps[k]))}" width="480" height="640" loading="lazy" decoding="async">`).join("")}</a>`;
    const still = `<img class="ph" ${src(w.img)} alt="${esc(tr(w.cap))}" width="480" height="640"${j === 0 ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
    const media = w.video && !reduce
      ? `<video class="ph" muted playsinline loop preload="none" poster="/img/work/${w.img}-640.webp?v=${IMG_V}" aria-label="${esc(tr(w.cap))}">
           <source src="/img/work/${w.video}.webm" type="video/webm"><source src="/img/work/${w.video}.mp4" type="video/mp4"></video>`
      : still;
    return `<a class="shot${w.wide ? " wide" : ""}${on ? " on" : ""}" href="${U.section(lang(), w.sign)}" ${attrs}>
        ${w.wide ? `<img class="blur" ${src(w.img)} alt="" aria-hidden="true" loading="lazy" decoding="async">` : ""}${media}</a>`;
  };
  const draw = () => {
    box.innerHTML = WORK.map(slide).join("") +
      `<div class="dots" role="tablist">${WORK.map((w, j) => `<button type="button" role="tab" aria-selected="${j === i}" aria-label="${esc(capOf(w))}" data-j="${j}"></button>`).join("")}</div>`;
    plateI = 0;
    const pb = document.getElementById("hero-plates");
    if (pb && cat) drawPlates(pb).catch((e) => console.warn("plates", e));
    setCap(); media();
  };
  const setCap = () => {
    const w = WORK[i];
    if (w.designer) { cap.innerHTML = `${esc(t("h2.made"))} · <a href="${U.design(lang())}">${esc(t("h2.designYours"))} →</a>`; return; }
    const sg = SIGNS.find((x) => x.id === w.sign);
    cap.innerHTML = `${esc(tr(w.cap))} · <a href="${U.section(lang(), w.sign)}">${esc(sg ? tr(sg.name) : t("h2.seeMore"))} →</a>`;
  };
  // Play the video on the current slide only; cycle the plates only while the designer slide shows.
  const media = () => {
    box.querySelectorAll("video").forEach((v) => {
      if (v.closest(".shot").classList.contains("on")) { v.preload = "auto"; v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
    });
    clearInterval(plateTimer);
    const lit = box.querySelector(".shot.lit");
    if (lit) {
      const imgs = lit.querySelectorAll("img"); let k = 0;
      imgs.forEach((im, m) => im.classList.toggle("now", m === 0));
      if (WORK[i].lit) {
        // Restart the switch-on animation on the first photo.
        imgs[0].classList.remove("now"); void imgs[0].offsetWidth; imgs[0].classList.add("now");
        if (!reduce) plateTimer = setInterval(() => {
          imgs[k].classList.remove("now"); k = (k + 1) % imgs.length; imgs[k].classList.add("now");
        }, LIT_MS);
      }
    }
    if (WORK[i].designer && !reduce) {
      plateTimer = setInterval(() => {
        const svgs = box.querySelectorAll("#hero-plates svg"); if (!svgs.length) return;
        svgs[plateI]?.classList.remove("on"); plateI = (plateI + 1) % svgs.length; svgs[plateI].classList.add("on");
      }, PLATE_MS);
    }
  };
  const go = (j) => {
    const shots = box.querySelectorAll(".shot"), dots = box.querySelectorAll(".dots button");
    shots[i].classList.remove("on"); shots[i].setAttribute("tabindex", "-1"); shots[i].setAttribute("aria-hidden", "true");
    dots[i].setAttribute("aria-selected", "false");
    i = (j + WORK.length) % WORK.length;
    shots[i].classList.add("on"); shots[i].removeAttribute("tabindex"); shots[i].removeAttribute("aria-hidden");
    dots[i].setAttribute("aria-selected", "true");
    setCap(); media();
  };
  draw();
  document.addEventListener("langchange", draw);
  // If a photo fails (e.g. opened during a deploy), try it once more after a moment, bypassing caches.
  box.addEventListener("error", (e) => {
    const im = e.target;
    if (im.tagName !== "IMG" || im.dataset.retry) return;
    im.dataset.retry = "1";
    setTimeout(() => {
      const bust = "&r=" + Date.now();
      im.srcset = im.srcset.replace(/\.webp\?v=\d+/g, (m) => m + bust);
      im.src = im.src + bust;
    }, 3000);
  }, true);
  catP.then(() => { const pb = document.getElementById("hero-plates"); if (pb) drawPlates(pb).catch((e) => console.warn("plates", e)); });
  box.addEventListener("click", (e) => { const b = e.target.closest(".dots button"); if (b) { e.preventDefault(); go(+b.dataset.j); restart(); } });
  // Swipe on phones.
  let x0 = null;
  box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); restart(); }
  });
  let paused = false;
  box.addEventListener("mouseenter", () => { paused = true; });
  box.addEventListener("mouseleave", () => { paused = false; });
  box.addEventListener("focusin", () => { paused = true; });
  box.addEventListener("focusout", () => { paused = false; });
  // The designer slide stays long enough to show every plate once.
  const dwell = () => WORK[i].designer ? PLATE_MS * PLATES.length : WORK[i].lit ? LIT_MS * WORK[i].lit.length : SLIDE_MS;
  const restart = () => {
    clearTimeout(workTimer);
    if (reduce) return;
    const tick = () => { if (!document.hidden && !paused) go(i + 1); workTimer = setTimeout(tick, dwell()); };
    workTimer = setTimeout(tick, dwell());
  };
  restart();
}

// ------------------------------------------------------------------ signpost
function signpost() {
  const ol = document.getElementById("signs"), rail = document.getElementById("rail");
  const imgFor = (sign) => {
    const prods = productsFor(sign, cat.products);
    if (sign.cover) return photo(esc(sign.cover), "", { thumb: true });
    const p = prods.find((x) => x.images.length);
    return p ? `<img src="/img/products/thumb/${esc(p.images[0])}" alt="" loading="lazy" decoding="async">` : art(prods[0]?.variants[0].finish || "print_board");
  };
  const draw = () => {
    ol.innerHTML = SIGNS.map((sg, i) => `
      <li class="sign-row ${i % 2 ? "left" : "right"}" id="sign-${sg.id}" data-i="${i}">
        <div class="hold"><a class="sign" href="${U.section(lang(), sg.id)}">
          <span class="num">${String(i + 1).padStart(2, "0")}</span>
          <span class="title">${esc(tr(sg.name))}</span>
          <span class="line">${esc(tr(sg.line))}</span>
          <span class="go">${t("sign.see")} →</span>
        </a></div>
        <a class="photo" href="${U.section(lang(), sg.id)}" tabindex="-1" aria-hidden="true">${imgFor(sg)}</a>
      </li>`).join("") + `
      <li class="sign-row base"><a class="more" href="${U.section(lang(), "more")}"><strong>${esc(tr(MORE.name))} →</strong><span>${esc(tr(MORE.line))}</span></a></li>`;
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
const catP = fetch("/data/catalogue.json").then((r) => r.json()).then(enrich);
catP.then((c) => { cat = c; });
workPhotos();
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
  
});

// ------------------------------------------------------------------ ready packs band
const packsP = fetch("/data/packs.json").then((r) => r.json()).catch(() => null);
function packsBand() {
  packsP.then((d) => {
    const ul = document.getElementById("home-packs"), all = document.getElementById("home-packs-all");
    if (!d || !ul) { document.querySelector(".packs-band")?.remove(); return; }
    const pk = (o) => (o && (o[lang()] || o.en)) || "";
    ul.innerHTML = d.packs.slice(0, 4).map((p) => `
      <li><a class="pk-card" href="${U.pack(lang(), p.id)}">${cover(p)}
        <span class="pk-for">${esc(pk(p.for))}</span><strong>${esc(pk(p.name))}</strong>
        <span class="pk-go">${t("pk.build")} →</span></a></li>`).join("");
    all.textContent = `${t("h2.packsAll", { n: d.packs.length })} →`;
  });
}
packsBand();
document.addEventListener("langchange", packsBand);
