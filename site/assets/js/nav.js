// Shared navigation bar: Products (with a drop-down of the product groups), Packs, Plate designer,
// Contact, and a menu button on phones.
import { t, esc, lang } from "./i18n.js";
import { U } from "./urls.js";
import { SIGNS, MORE } from "./signs.js";

const L = { en: 0, hi: 1, mr: 2 };
const tr = (arr) => arr[L[lang()]] || arr[0];

export function mountNav(active = "") {
  const nav = document.querySelector(".site-header .nav");
  if (!nav) return;
  const onHome = location.pathname === "/" || location.pathname === "/index.html";
  const draw = () => {
    nav.innerHTML = `
      <div class="dd">
        <button type="button" class="dd-btn" aria-expanded="false" aria-controls="dd-products"${active === "products" ? ' aria-current="page"' : ""}>${t("nav.products")} <span aria-hidden="true">▾</span></button>
        <div class="dd-panel" id="dd-products">
          <ul>${SIGNS.map((s, i) => `<li><a href="${U.section(lang(), s.id)}"><span class="n">${String(i + 1).padStart(2, "0")}</span>${esc(tr(s.name))}</a></li>`).join("")}
            <li><a href="${U.section(lang(), MORE.id)}"><span class="n">+</span>${esc(tr(MORE.name))}</a></li></ul>
          <a class="dd-all" href="${U.products(lang())}">${t("nav.allProducts")} →</a>
        </div>
      </div>
      <a href="${U.packs(lang())}"${active === "packs" ? ' aria-current="page"' : ""}>${t("nav.packs")}</a>
      <a href="${U.design(lang())}"${active === "design" ? ' aria-current="page"' : ""}>${t("nav.designer")}</a>
      <a href="${onHome || active === "products" ? "" : U.home(lang())}#contact">${t("nav.contact")}</a>`;
  };
  draw();
  document.addEventListener("langchange", draw);

  // Drop-down: click to open (hover also opens it on computers, in CSS).
  const dd = () => nav.querySelector(".dd");
  nav.addEventListener("click", (ev) => {
    const b = ev.target.closest(".dd-btn");
    if (b) { const open = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", open); dd().classList.toggle("open", open); }
  });
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest(".dd")) { dd()?.classList.remove("open"); dd()?.querySelector(".dd-btn")?.setAttribute("aria-expanded", "false"); }
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { dd()?.classList.remove("open"); document.body.classList.remove("menu-open"); } });

  // Phones: a menu button opens the whole navigation as a sheet under the header.
  const header = nav.closest(".site-header .wrap");
  const burger = document.createElement("button");
  burger.type = "button"; burger.className = "burger"; burger.setAttribute("aria-label", t("nav.menu")); burger.setAttribute("aria-expanded", "false");
  burger.innerHTML = `<span></span><span></span><span></span>`;
  header.appendChild(burger);
  burger.addEventListener("click", () => {
    const open = !document.body.classList.contains("menu-open");
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open);
  });
  nav.addEventListener("click", (ev) => { if (ev.target.closest("a")) document.body.classList.remove("menu-open"); });
}
