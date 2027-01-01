// Home page: real photos of our work in the hero, a scrolling client strip, and the "Under one roof"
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

// ------------------------------------------------------------------ real photos of our work
// Each photo links to its sign family. "wide" photos are landscape: shown whole over a blurred copy.
const WORK = [
  { img: "led-letters", sign: "signboards", cap: ["Lit 3D letters on a building front", "बिल्डिंग पर रोशनी वाले 3D अक्षर", "इमारतीवर प्रकाशित 3D अक्षरे"] },
  { img: "status-label-stand", sign: "metallic", cap: ["Instrument status label on an acrylic stand", "ऐक्रेलिक स्टैंड पर इंस्ट्रूमेंट स्टेटस लेबल", "ॲक्रेलिक स्टँडवर इन्स्ट्रुमेंट स्टेटस लेबल"] },
  { img: "glow-refuge-sign", sign: "glow", cap: ["Glow-in-the-dark refuge area sign, lights on and off", "अंधेरे में चमकने वाला रेफ्यूज एरिया साइन", "अंधारात चमकणारा रिफ्यूज एरिया साइन"] },
  { img: "meeting-room-slider", sign: "signboards", cap: ["Meeting room sign with a Vacant / Occupied slider", "खाली / व्यस्त स्लाइडर वाला मीटिंग रूम साइन", "रिकामी / व्यस्त स्लायडरसह मीटिंग रूम साइन"] },
  { img: "road-sign-stand", sign: "signboards", cap: ["Outdoor sign stand on a Thane road", "ठाणे की सड़क पर आउटडोर साइन स्टैंड", "ठाण्यातील रस्त्यावर आउटडोर साइन स्टँड"] },
  { img: "police-emblem-sticker", sign: "vinyl", cap: ["Maharashtra Police emblem, printed sticker", "महाराष्ट्र पुलिस चिह्न, प्रिंटेड स्टिकर", "महाराष्ट्र पोलीस बोधचिन्ह, प्रिंटेड स्टिकर"] },
  { img: "toilet-signs", sign: "signboards", wide: true, cap: ["Toilet signs: gold sticker, brass and acrylic cut-outs", "टॉयलेट साइन: गोल्ड स्टिकर, पीतल और ऐक्रेलिक कट-आउट", "टॉयलेट साइन: गोल्ड स्टिकर, पितळ व ॲक्रेलिक कट-आउट"] },
  { img: "acp-colours", sign: "signboards", wide: true, cap: ["Aluminium panel (ACP) colours for signboards", "साइनबोर्ड के लिए ऐल्युमिनियम पैनल (ACP) रंग", "साइनबोर्डसाठी ॲल्युमिनियम पॅनल (ACP) रंग"] },
];
let workTimer = 0;

function workPhotos() {
  const box = document.getElementById("work"), cap = document.getElementById("work-cap");
  const src = (n) => `src="/img/work/${n}-640.webp" srcset="/img/work/${n}-640.webp 480w, /img/work/${n}.webp 825w" sizes="(max-width: 860px) 92vw, 44vw"`;
  let i = 0;
  const draw = () => {
    box.innerHTML = WORK.map((w, j) => `
      <a class="shot${w.wide ? " wide" : ""}${j === i ? " on" : ""}" href="/products?s=${w.sign}" role="group" aria-roledescription="slide" aria-label="${j + 1} / ${WORK.length}: ${esc(tr(w.cap))}"${j === i ? "" : ' tabindex="-1" aria-hidden="true"'}>
        ${w.wide ? `<img class="blur" ${src(w.img)} alt="" aria-hidden="true" loading="lazy" decoding="async">` : ""}
        <img class="ph" ${src(w.img)} alt="${esc(tr(w.cap))}" width="480" height="640"${j === 0 ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">
      </a>`).join("") + `<div class="dots" role="tablist">${WORK.map((w, j) => `<button type="button" role="tab" aria-selected="${j === i}" aria-label="${esc(tr(w.cap))}" data-j="${j}"></button>`).join("")}</div>`;
    setCap();
  };
  const setCap = () => {
    const w = WORK[i], sg = SIGNS.find((x) => x.id === w.sign);
    cap.innerHTML = `${esc(tr(w.cap))} · <a href="/products?s=${w.sign}">${esc(sg ? tr(sg.name) : t("h2.seeMore"))} →</a>`;
  };
  const go = (j) => {
    const shots = box.querySelectorAll(".shot"), dots = box.querySelectorAll(".dots button");
    shots[i].classList.remove("on"); shots[i].setAttribute("tabindex", "-1"); shots[i].setAttribute("aria-hidden", "true");
    dots[i].setAttribute("aria-selected", "false");
    i = (j + WORK.length) % WORK.length;
    shots[i].classList.add("on"); shots[i].removeAttribute("tabindex"); shots[i].removeAttribute("aria-hidden");
    dots[i].setAttribute("aria-selected", "true");
    setCap();
  };
  draw();
  document.addEventListener("langchange", draw);
  box.addEventListener("click", (e) => { const b = e.target.closest(".dots button"); if (b) { go(+b.dataset.j); restart(); } });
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
  const restart = () => {
    clearInterval(workTimer);
    if (reduce) return;
    workTimer = setInterval(() => { if (!document.hidden && !paused) go(i + 1); }, 4500);
  };
  restart();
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
workPhotos();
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
  
});
