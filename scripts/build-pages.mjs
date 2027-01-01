// Builds the site's pages ahead of time, in English, Hindi and Marathi, so search engines and link
// previews see real content: home, all products, every section, every product, packs, every pack,
// and the designer. Also writes sitemap.xml and share images (1200 x 630 JPG) for link previews.
//
//   node scripts/build-pages.mjs        (run after the catalogue/packs sync, and after editing templates/)
//
// Inputs: templates/*.html, site/data/catalogue.json, site/data/packs.json, scripts/seo/copy.mjs.
// The browser scripts still run on top (language menu, search, galleries, pack builder, designer).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { useLang, t, pick, esc } from "../site/assets/js/i18n.js";
import { SIGNS, MORE, productsFor, CLIENTS } from "../site/assets/js/signs.js";
import { enrich, photo } from "../site/assets/js/extras.js";
import { card, gallery, cheapest, rupees, tax, SQCM } from "../site/assets/js/cards.js";
import { art } from "../site/assets/js/art.js";
import { cover, icon } from "../site/assets/js/pack-art.js";
import { U, GROUPS, SITE_LANGS, signOf, inLang } from "../site/assets/js/urls.js";
import * as C from "./seo/copy.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "site");
const ABS = C.SITE.url;
const L3 = { en: 0, hi: 1, mr: 2 };
const tr = (arr, l) => arr[L3[l]] || arr[0];
const cat = enrich(JSON.parse(fs.readFileSync(path.join(site, "data/catalogue.json"), "utf8")));
const packs = fs.existsSync(path.join(site, "data/packs.json")) ? JSON.parse(fs.readFileSync(path.join(site, "data/packs.json"), "utf8")) : null;
const tpl = (n) => fs.readFileSync(path.join(root, "templates", n), "utf8");
const written = [];   // [{ path (en), langs, images }]
const today = new Date().toISOString().slice(0, 10);

// ------------------------------------------------------------------ share images
const OG = path.join(site, "img/og");
fs.mkdirSync(OG, { recursive: true });
async function ogImage(srcRel, name) {
  const src = path.join(site, srcRel);
  if (!fs.existsSync(src)) return `${ABS}/img/og/karnik-brothers.jpg`;
  const out = path.join(OG, `${name}.jpg`);
  if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs) {
    const bg = await sharp(src).resize(1200, 630, { fit: "cover" }).blur(30).modulate({ brightness: 0.95 }).toBuffer();
    const fg = await sharp(src).resize(1200, 630, { fit: "inside" }).toBuffer();
    await sharp(bg).composite([{ input: fg, gravity: "center" }]).jpeg({ quality: 80, mozjpeg: true }).toFile(out);
  }
  return `${ABS}/img/og/${name}.jpg`;
}

// ------------------------------------------------------------------ page shell
const altLinks = (p) => SITE_LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${ABS}${inLang(l, p)}">`).join("\n") +
  `\n<link rel="alternate" hreflang="x-default" href="${ABS}${inLang("en", p)}">`;

function navStatic(l) {
  return `<a href="${U.products(l)}">${t("nav.products")}</a> <a href="${U.packs(l)}">${t("nav.packs")}</a> <a href="${U.design(l)}">${t("nav.designer")}</a>`;
}
function footerStatic(l, p) {
  return `<div class="wrap"><p>Karnik Brothers · ${esc(C.SITE.street)}, ${C.SITE.city} ${C.SITE.postcode} · ${C.SITE.phone} · ${C.SITE.email}</p>
    <nav class="foot-langs" aria-label="Language">${SITE_LANGS.map((x) => `<a href="${inLang(x, p)}" hreflang="${x}" lang="${x}">${C.UI[x].langName}</a>`).join(" · ")}</nav></div>`;
}

function shell(file, { l, p, title, desc, image, jsonld = [], body = "", main = null, tabs = null, fill = {} }) {
  let s = tpl(file);
  const canonical = ABS + p;
  s = s.replace(/<html lang="[^"]*">/, `<html lang="${l}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<meta property="og:[^>]*>\n?/g, "").replace(/<link rel="canonical"[^>]*>\n?/g, "");
  const head = `<link rel="canonical" href="${canonical}">
${altLinks(p)}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Karnik Brothers">
<meta property="og:locale" content="${{ en: "en_IN", hi: "hi_IN", mr: "mr_IN" }[l]}">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>`;
  s = s.replace("</head>", head);
  // Internal links in this language.
  s = s.replace(/href="\/(products|packs|design)(?=["?#/])/g, (m, a) => `href="${l === "en" ? "" : "/" + l}/${a}`)
    .replace(/href="\/"/g, `href="${U.home(l)}"`).replace(/href="\/#contact"/g, `href="${U.home(l)}#contact"`);
  // Static wording in this language.
  s = s.replace(/(<([a-z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, _txt, close) => `${open}${esc(t(key))}${close}`);
  s = s.replace(/<nav class="nav" aria-label="Main">[\s\S]*?<\/nav>/, `<nav class="nav" aria-label="Main">${navStatic(l)}</nav>`);
  s = s.replace(/<footer class="site-footer" id="footer"><\/footer>/, `<footer class="site-footer" id="footer">${footerStatic(l, p)}</footer>`);
  if (body) s = s.replace(/<body class="([^"]*)">/, `<body class="$1" ${body}>`);
  if (tabs != null) s = s.replace(/<nav class="tabs" id="tabs"([^>]*)><\/nav>/, `<nav class="tabs" id="tabs"$1>${tabs}</nav>`);
  if (main != null) s = s.replace(/(<main id="main" class="wrap"[^>]*>)[\s\S]*?(<\/main>)/, `$1${main}$2`);
  for (const [k, v] of Object.entries(fill)) s = s.replace(new RegExp(`(<([a-z0-9]+)[^>]*data-build="${k}"[^>]*>)[\\s\\S]*?(</\\2>)`), `$1${v}$3`);
  return s;
}

function write(p, html) {
  const rel = p === "/" ? "index.html" : p.endsWith("/") ? p.slice(1) + "index.html" : p.slice(1) + ".html";
  const out = path.join(site, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}
function emit(enPath, images, make) {
  for (const l of SITE_LANGS) { useLang(l); const p = inLang(l, enPath); write(p, make(l, p)); }
  written.push({ path: enPath, images });
}

// ------------------------------------------------------------------ structured data
const BUSINESS = {
  "@context": "https://schema.org", "@type": "LocalBusiness", "@id": `${ABS}/#business`,
  name: C.SITE.name, url: ABS + "/", logo: `${ABS}/img/brand/karnik-brothers.webp`, image: `${ABS}/img/og/karnik-brothers.jpg`,
  telephone: C.SITE.phone, email: C.SITE.email, foundingDate: C.SITE.founded,
  address: { "@type": "PostalAddress", streetAddress: C.SITE.street, addressLocality: C.SITE.city, addressRegion: C.SITE.region, postalCode: C.SITE.postcode, addressCountry: C.SITE.country },
  areaServed: "Worldwide", priceRange: "₹₹",
  description: C.ABOUT.en,
  makesOffer: GROUPS.map((g) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: g.name[0] } })),
};
const crumbs = (l, items) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: ABS + url })),
});
const crumbHTML = (items) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([n, u], i) =>
  i === items.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${u}">${esc(n)}</a></li>`).join("")}</ol></nav>`;
const faqLD = (pairs) => ({ "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: pairs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
const faqHTML = (l, pairs) => `<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">${C.UI[l].faq}</h2>${pairs.map(([q, a]) =>
  `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>`;
const factsHTML = (l) => `<ul class="facts">${C.FACTS[l].map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`;
const tabsHTML = (l, current) => `<div class="wrap">${GROUPS.map((g) => `<a href="${U.section(l, g.id)}"${g.id === current ? ' aria-current="page"' : ""}>${esc(tr(g.name, l))}</a>`).join("")}</div>`;
const rate = (v, l) => v.rate == null ? C.PRODUCT_TEXT[l].quote : C.PRODUCT_TEXT[l][v.rateUnit === "sqin" ? "perSqin" : "perSqcm"].replace("{p}", rupees(v.rate));

// ------------------------------------------------------------------ pages
async function build() {
  const defaultImg = await ogImage("img/brand/designer-shot.webp", "karnik-brothers");

  // Home
  const homeImg = await ogImage("img/work/led-letters.webp", "home");
  emit("/", [], (l, p) => shell("index.html", {
    l, p, title: C.HOME.title[l], desc: C.HOME.desc[l], image: homeImg,
    jsonld: [BUSINESS, { "@context": "https://schema.org", "@type": "WebSite", name: "Karnik Brothers", url: ABS + "/", inLanguage: ["en", "hi", "mr"] }],
    fill: {
      facts: C.FACTS[l].map((f) => `<li>${esc(f)}</li>`).join(""),
      about: esc(C.ABOUT[l]),
    },
  }).replace('<ol class="signs" id="signs"></ol>', `<ol class="signs" id="signs">${SIGNS.map((sg, i) =>
      `<li class="sign-row"><a class="sign" href="${U.section(l, sg.id)}"><span class="num">${String(i + 1).padStart(2, "0")}</span><span class="title">${esc(tr(sg.name, l))}</span><span class="line">${esc(tr(sg.line, l))}</span></a></li>`).join("")}</ol>`)
    .replace('<div class="track" id="clients"></div>', `<div class="track" id="clients">${CLIENTS.map((c) => `<span>${esc(c)}</span>`).join("")}</div>`)
    .replace('<ul class="pk-grid" id="home-packs"></ul>', `<ul class="pk-grid" id="home-packs">${(packs?.packs || []).slice(0, 4).map((pk) =>
      `<li><a class="pk-card" href="${U.pack(l, pk.id)}">${cover(pk)}<span class="pk-for">${esc(pk.for[l] || pk.for.en)}</span><strong>${esc(pk.name[l] || pk.name.en)}</strong></a></li>`).join("")}</ul>`));

  // All products
  emit("/products", [], (l, p) => shell("products.html", {
    l, p, title: C.PRODUCTS_HUB.title[l], desc: C.PRODUCTS_HUB.desc[l], image: defaultImg, body: 'data-page="hub"',
    jsonld: [crumbs(l, [[C.UI[l].home, U.home(l)], [C.UI[l].products, U.products(l)]]),
      { "@context": "https://schema.org", "@type": "ItemList", itemListElement: GROUPS.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: ABS + U.section(l, g.id), name: tr(g.name, l) })) }],
    tabs: tabsHTML(l, ""),
    main: `${crumbHTML([[C.UI[l].home, U.home(l)], [C.UI[l].products, U.products(l)]])}
      <header class="phead"><p class="eyebrow">${t("prod.title")}</p><h1>${C.PRODUCTS_HUB.h1[l]}</h1><p>${esc(C.PRODUCTS_HUB.lead[l])}</p></header>
      <div class="hub">${GROUPS.map((g, i) => {
        const list = productsFor(g, cat.products);
        const img = g.cover || list.find((x) => x.images.length)?.images[0];
        return `<section class="hub-sec"><a class="hub-img" href="${U.section(l, g.id)}" tabindex="-1" aria-hidden="true">${img ? photo(esc(img), "", { thumb: true }) : art(list[0]?.variants[0].finish || "print_board")}</a>
          <div><h2><a href="${U.section(l, g.id)}">${i < SIGNS.length ? `<span class="n">${String(i + 1).padStart(2, "0")}</span>` : ""}${esc(tr(g.name, l))}</a></h2>
          <p>${esc(tr(g.line, l))}</p>
          <ul>${list.map((x) => `<li><a href="${U.product(l, x.id)}">${esc(pick(x.name))}</a></li>`).join("")}</ul></div></section>`;
      }).join("")}</div>
      ${factsHTML(l)}`,
  }));

  // Sections
  for (const [i, g] of GROUPS.entries()) {
    const copy = C.SECTIONS[g.id];
    const list = productsFor(g, cat.products);
    const next = GROUPS[(i + 1) % GROUPS.length];
    const img = await ogImage(`img/products/${g.cover || list.find((x) => x.images.length)?.images[0] || "none"}`, `section-${g.id}`);
    emit(U.section("en", g.id), [], (l, p) => {
      const faqs = [...copy.faq[l], ...C.COMMON_FAQ[l]];
      const trail = [[C.UI[l].home, U.home(l)], [C.UI[l].products, U.products(l)], [tr(g.name, l), U.section(l, g.id)]];
      return shell("products.html", {
        l, p, title: copy.title[l], desc: copy.desc[l], image: img, body: `data-page="section" data-section="${g.id}"`,
        jsonld: [crumbs(l, trail), faqLD(faqs),
          { "@context": "https://schema.org", "@type": "ItemList", name: tr(g.name, l), itemListElement: list.map((x, k) => ({ "@type": "ListItem", position: k + 1, url: ABS + U.product(l, x.id), name: pick(x.name) })) }],
        tabs: tabsHTML(l, g.id),
        main: `${crumbHTML(trail)}
          <header class="phead"><p class="eyebrow">${i < SIGNS.length ? String(i + 1).padStart(2, "0") + " · " : ""}${t("prod.title")}</p>
            <h1>${esc(tr(g.name, l))}</h1><p>${esc(tr(g.line, l))}</p></header>
          <div class="seo-intro">${copy.intro[l].map((x) => `<p>${esc(x)}</p>`).join("")}</div>
          ${list.map(card).join("")}
          ${faqHTML(l, faqs)}
          ${factsHTML(l)}
          <a class="pnext" href="${U.section(l, next.id)}"><span>${t("prod.next")}</span><strong>${esc(tr(next.name, l))} →</strong></a>`,
      });
    });

    // Products in this section
    for (const x of list) {
      const pimg = x.images[0] ? await ogImage(`img/products/${x.images[0]}`, `product-${x.id}`) : img;
      const images = x.real ? x.images.map((f) => `${ABS}/img/products/${f}`) : [];
      const sib = list.filter((y) => y.id !== x.id);
      emit(U.product("en", x.id), images, (l, p) => {
        const T = C.PRODUCT_TEXT[l], name = pick(x.name), note = pick(x.variants[0].note), c = cheapest(x);
        const trail = [[C.UI[l].home, U.home(l)], [C.UI[l].products, U.products(l)], [tr(g.name, l), U.section(l, g.id)], [name, U.product(l, x.id)]];
        const opts = cat.options.filter((o) => o.appliesTo.includes(x.id));
        const ld = { "@context": "https://schema.org", "@type": "Product", name, description: note, sku: x.id, category: tr(g.name, l),
          url: ABS + p, image: images.length ? images : [pimg], brand: { "@type": "Brand", name: "Karnik Brothers" },
          manufacturer: { "@id": `${ABS}/#business` } };
        if (c) ld.offers = { "@type": "Offer", priceCurrency: "INR", price: c.rate, availability: "https://schema.org/MadeToOrder", url: ABS + p,
          seller: { "@id": `${ABS}/#business` },
          priceSpecification: { "@type": "UnitPriceSpecification", price: c.rate, priceCurrency: "INR", valueAddedTaxIncluded: false,
            referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: c.rateUnit === "sqin" ? "INK" : "CMK" } } };
        const alt = esc(name);
        const media = x.real ? gallery(x, alt, 0) : `<div class="pmedia"><div class="pimg">${x.images[0] ? `<img src="/img/products/${esc(x.images[0])}" alt="${alt}" decoding="async">` : art(x.variants[0].finish)}</div></div>`;
        const enquiry = `Hello Karnik Brothers,\n\nI'd like a quotation for: ${x.name.en}\nSize:\nQuantity:\n`;
        return shell("products.html", {
          l, p, title: `${name} · ${tr(g.name, l)} · Karnik Brothers`, desc: `${note} ${T.made}`.slice(0, 300), image: pimg,
          body: `data-page="product" data-product="${x.id}"`, jsonld: [crumbs(l, trail), ld], tabs: tabsHTML(l, g.id),
          main: `${crumbHTML(trail)}
            <article class="pdetail">
              <div class="pd-top">${media}
                <div class="ptext"><p class="eyebrow">${esc(tr(g.name, l))}</p><h1>${esc(name)}</h1><p class="pnote">${esc(note)}</p>
                  ${c ? `<p class="pprice">${t("card.fromRate", { p: rupees(c.rate), u: t("u." + c.rateUnit) })} <span>${t("d.gst")}</span></p>` : `<p class="pprice">${t("card.onRequest")}</p>`}
                  <div class="btn-row">
                    ${x.designer ? `<a class="btn primary" href="${U.design(l, `?product=${encodeURIComponent(x.id)}`)}">${C.UI[l].designOnline} →</a>` : ""}
                    <a class="btn${x.designer ? "" : " primary"}" href="mailto:${C.SITE.email}?subject=${encodeURIComponent(`Quotation: ${x.name.en}`)}&body=${encodeURIComponent(enquiry)}">${C.UI[l].enquire}</a>
                    <a class="btn ghost" href="https://wa.me/919820056461?text=${encodeURIComponent(`Hello Karnik Brothers, I'd like a quotation for: ${x.name.en}`)}" target="_blank" rel="noopener">${C.UI[l].whatsapp}</a>
                  </div>
                  <p class="pmade">${esc(T.made)}</p></div>
              </div>
              <section class="pd-sec"><h2>${T.types}</h2>
                <table class="pd-table"><thead><tr><th>${T.type}</th><th>${T.rate}</th><th>${T.tax}</th></tr></thead>
                <tbody>${x.variants.map((v) => `<tr><td>${esc(v.name)}${v.note && pick(v.note) !== note ? `<small>${esc(pick(v.note))}</small>` : ""}</td><td>${esc(rate(v, l))}</td><td>${esc(tax(v))}</td></tr>`).join("")}</tbody></table>
                <p class="help">${esc(T.ask)}</p></section>
              ${opts.length ? `<section class="pd-sec"><h2>${T.fixing}</h2><ul class="pd-opts">${opts.map((o) => `<li>${esc(pick(o.name))}</li>`).join("")}</ul></section>` : ""}
              ${faqHTML(l, [...copy.faq[l].slice(0, 2), ...C.COMMON_FAQ[l]])}
              ${sib.length ? `<section class="pd-sec"><h2>${T.related.replace("{s}", esc(tr(g.name, l)))}</h2><ul class="pd-rel">${sib.map((y) =>
                `<li><a href="${U.product(l, y.id)}">${y.images[0] ? `<img src="/img/products/thumb/${esc(y.images[0])}" alt="" loading="lazy" decoding="async">` : art(y.variants[0].finish)}<span>${esc(pick(y.name))}</span></a></li>`).join("")}</ul></section>` : ""}
            </article>`,
        });
      });
    }
  }

  // Packs
  if (packs) {
    emit("/packs", [], (l, p) => shell("packs.html", {
      l, p, title: C.PACKS_HUB.title[l], desc: C.PACKS_HUB.desc[l], image: defaultImg, body: 'data-page="packs"',
      jsonld: [crumbs(l, [[C.UI[l].home, U.home(l)], [C.UI[l].packs, U.packs(l)]]),
        { "@context": "https://schema.org", "@type": "ItemList", itemListElement: packs.packs.map((pk, i) => ({ "@type": "ListItem", position: i + 1, url: ABS + U.pack(l, pk.id), name: pk.name[l] || pk.name.en })) }],
      main: `<header class="phead"><p class="eyebrow">${t("pk.eyebrow")}</p><h1>${t("pk.title")}</h1><p>${t("pk.intro")}</p></header>
        <ul class="pk-grid">${packs.packs.map((pk) => `<li><a class="pk-card" href="${U.pack(l, pk.id)}">${cover(pk)}
          <span class="pk-for">${esc(pk.for[l] || pk.for.en)}</span><strong>${esc(pk.name[l] || pk.name.en)}</strong>
          <span class="pk-line">${esc(pk.line[l] || pk.line.en)}</span><span class="pk-go">${t("pk.build")} →</span></a></li>`).join("")}</ul>
        ${factsHTML(l)}`,
    }));
    const itemOf = (id) => packs.items.find((x) => x.id === id);
    for (const pk of packs.packs) {
      emit(U.pack("en", pk.id), [], (l, p) => {
        const name = pk.name[l] || pk.name.en, line = pk.line[l] || pk.line.en;
        const trail = [[C.UI[l].home, U.home(l)], [C.UI[l].packs, U.packs(l)], [name, U.pack(l, pk.id)]];
        const items = pk.contents.filter((c) => c.on && itemOf(c.item));
        return shell("packs.html", {
          l, p, title: `${name} · Karnik Brothers`, desc: `${line} ${C.FACTS[l].slice(1).join(", ")}.`, image: defaultImg,
          body: `data-page="pack" data-pack="${pk.id}"`,
          jsonld: [crumbs(l, trail), { "@context": "https://schema.org", "@type": "ItemList", name,
            itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: (itemOf(c.item).name[l] || itemOf(c.item).name.en) })) }],
          main: `${crumbHTML(trail)}
            <header class="pk-head"><div><p class="eyebrow">${esc(pk.for[l] || pk.for.en)}</p><h1>${esc(name)}</h1><p>${esc(line)}</p></div>${cover(pk)}</header>
            <ul class="pk-static">${items.map((c) => { const it = itemOf(c.item); return `<li>${icon(it.icon)}<span>${esc(it.name[l] || it.name.en)}</span></li>`; }).join("")}</ul>
            ${factsHTML(l)}`,
        });
      });
    }
  }

  // Designer
  emit("/design", [], (l, p) => shell("design.html", {
    l, p, title: C.DESIGN.title[l], desc: C.DESIGN.desc[l], image: defaultImg, body: 'data-page="design"',
    jsonld: [{ "@context": "https://schema.org", "@type": "WebApplication", name: C.DESIGN.title[l], url: ABS + p, applicationCategory: "DesignApplication",
      operatingSystem: "Any", offers: { "@type": "Offer", price: 0, priceCurrency: "INR" }, provider: { "@id": `${ABS}/#business` } }],
  }));

  // Sitemap (with language alternates and product photos), keeping the Vinsan pages.
  const alts = (en) => SITE_LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${ABS}${inLang(l, en)}"/>`).join("") +
    `<xhtml:link rel="alternate" hreflang="x-default" href="${ABS}${inLang("en", en)}"/>`;
  const urls = written.flatMap((w) => SITE_LANGS.map((l) => `  <url><loc>${ABS}${inLang(l, w.path)}</loc><lastmod>${today}</lastmod>${alts(w.path)}${
    w.images.map((im) => `<image:image><image:loc>${im}</image:loc></image:image>`).join("")}</url>`));
  urls.push(`  <url><loc>${ABS}/vinsan/</loc></url>`, `  <url><loc>${ABS}/vinsan/plan</loc></url>`);
  fs.writeFileSync(path.join(site, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`);
  console.log(`Built ${written.length} pages x ${SITE_LANGS.length} languages = ${written.length * SITE_LANGS.length} files, and sitemap.xml`);
}

build().catch((e) => { console.error(e); process.exit(1); });
