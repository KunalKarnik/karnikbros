import { CONTACT, whatsapp } from "./config.js";
import { t, esc, mountLangSelect, applyStatic } from "./i18n.js";

export function renderFooter(el) {
  const draw = () => {
    el.innerHTML = `
    <div class="wrap">
      <div class="cols">
        <div><strong>${t("foot.visit")}</strong>Karnik Brothers<br>${esc(CONTACT.address)}</div>
        <div><strong>${t("foot.talk")}</strong>
          <a href="tel:${CONTACT.mobile.replace(/\s/g, "")}">${CONTACT.mobile}</a> · <a href="${whatsapp("Hello Karnik Brothers")}" target="_blank" rel="noopener">${t("btn.whatsapp")}</a><br>
          ${CONTACT.landlines.map((n) => `<a href="tel:${n.replace(/-/g, "")}">${n}</a>`).join(" · ")}</div>
        <div><strong>${t("foot.write")}</strong><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></div>
      </div>
      <div class="credit"><span>© ${new Date().getFullYear()} Karnik Brothers</span><span>${t("foot.built")}</span></div>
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
