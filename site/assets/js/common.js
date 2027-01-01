import { CONTACT, whatsapp } from "./config.js";
import { t, esc, lang, LANGS, mountLangSelect, applyStatic } from "./i18n.js";
import { inLang, SITE_LANGS } from "./urls.js";

export function renderFooter(el) {
  const draw = () => {
    el.innerHTML = `
    <div class="wrap">
      <div class="cols">
        <div><strong>${t("foot.visit")}</strong>Karnik Brothers<br>${esc(CONTACT.address)}</div>
        <div><strong>${t("foot.talk")}</strong>
          <a href="tel:${CONTACT.mobile.replace(/\s/g, "")}">${CONTACT.mobile}</a> · <a href="${whatsapp("Hello Karnik Brothers")}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a></div>
        <div><strong>${t("foot.write")}</strong><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></div>
      </div>
      <div class="credit">
        <figure class="founder">
          <img src="/img/brand/founder-160.webp" srcset="/img/brand/founder-160.webp 1x, /img/brand/founder.webp 2x" width="64" height="88" alt="${esc(t("foot.founderAlt"))}" loading="lazy" decoding="async">
          <figcaption>${t("foot.founder")}<br><span>© ${new Date().getFullYear()} Karnik Brothers</span></figcaption>
        </figure><span>${t("foot.built")}</span></div>
      <nav class="foot-langs" aria-label="${t("lang.label")}">${SITE_LANGS.map((l) => `<a href="${inLang(l)}" hreflang="${l}" lang="${l}"${l === lang() ? ' aria-current="true"' : ""}>${LANGS[l]}</a>`).join(" · ")}</nav>
    </div>`;
  };
  draw();
  document.addEventListener("langchange", draw);
}

export function initChrome() {
  const sel = document.getElementById("lang");
  if (sel) mountLangSelect(sel);
  applyStatic();
  const f = document.getElementById("footer");
  if (f) renderFooter(f);
}
