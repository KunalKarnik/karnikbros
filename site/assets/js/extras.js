// Real product photos and products not yet in the Google Sheet.
//
// The Sheet (synced hourly into /data/catalogue.json) stays the source of truth for names, prices and
// tax. This file only fills gaps, so the site can show new products and real photos straight away:
//  - PHOTOS: real photos for a product. They replace the Sheet's pictures for that product.
//  - EXTRA: products shown until the Sheet has a row with the same product_id (then the Sheet wins).
//  - RENAME: a new name, used only while the Sheet still has the old name.
// Photos live in /img/products/ (1200 px) with a 560 px copy in /img/products/thumb/.

export const PHOTOS = {
  "metallic-label": ["photo-metallic-label.webp", "photo-metallic-label-stand.webp"],
  "metallic-foil": ["photo-metallic-foil.webp"],
  "aluminium-nameplate": ["photo-aluminium-dalal-panel.webp", "photo-aluminium-rating-plate.webp", "photo-aluminium-control-panel.webp"],
  "anodised-aluminium-label": ["photo-anodised-aluminium-plates.webp", "photo-anodised-aluminium-label.webp"],
  "ss-nameplate": ["photo-ss-nameplates.webp", "photo-ss-pull-sign.webp"],
  "polycarbonate-label": ["photo-polycarbonate-label.webp"],
  "vinyl-uv": ["photo-vinyl-uv-print.webp"],
  "glow-in-dark-label": ["photo-glow-refuge-on-off.webp", "photo-glow-arrow-dark.webp"],
  "outdoor-led-sign": ["photo-led-day-night.webp", "photo-led-legend.webp", "photo-led-runwal.webp", "photo-led-s-red.webp", "photo-led-t-halo.webp", "photo-led-b-white.webp", "photo-led-red-box.webp"],
  "clip-on-frame": ["photo-clip-on-frame-led.webp"],
  "acrylic-reverse-print": ["photo-acrylic-reverse-print.webp"],
  "vinyl-eco-solvent": ["photo-vinyl-eco-solvent.webp"],
  "zebra-tape": ["photo-zebra-tape.webp"],
  "sandwich-acrylic": ["photo-sandwich-acrylic-letter.webp"],
  "gold-mirror-acrylic": ["photo-gold-mirror-letter.webp"],
  "acrylic-stands": ["photo-acrylic-stands.webp"],
  "sky-sign": ["photo-sky-regenta-night.webp", "photo-sky-sandoz.webp", "photo-sky-ashar-edge-night.webp", "photo-sky-ashar-edge-day.webp",
    "photo-sky-siemens.webp", "photo-sky-ashar-sapphire.webp", "photo-sky-regenta-day.webp", "photo-sky-ashar-logo-tower.webp",
    "photo-sky-ashar-arize.webp", "photo-sky-ashar-sapphire-tower.webp"],
  "anti-skid-tape": ["photo-anti-skid-tape.webp"],
  "write-protect": ["photo-write-protect.webp"],
};

// A quoted product (no online designer, price on request).
const quoted = (id, family, hsn, name, note) => ({
  id, family, designer: false, images: [],
  name: { en: name[0], hi: name[1], mr: name[2] },
  variants: [{ id: "standard", name: "As per your need", designer: false, finish: "acrylic_sandwich", thickness: null, fixed: null,
    print: "As specified", hsn, gst: 18, rate: null, rateUnit: "quote", extraColourRate: 0, includedColours: 1, maxColours: 0,
    groups: [], fullColour: true, colours: [], note: { en: note[0], hi: note[1], mr: note[2] } }],
});

// Use a given drawing (art.js) until real photos arrive.
const withArt = (finish, p) => { p.variants[0].finish = finish; return p; };

export const EXTRA = [
  { ...quoted("anodised-aluminium-label", "nameplates", "8310",
    ["Anodised aluminium label", "एनोडाइज़्ड एल्युमिनियम लेबल", "ॲनोडाइज्ड ॲल्युमिनियम लेबल"],
    ["Aluminium label with the marking sealed into a hard anodised surface. For machine rating plates and equipment labels that must last.",
      "एल्युमिनियम लेबल जिसकी मार्किंग सख़्त एनोडाइज़्ड सतह में सील होती है। मशीन रेटिंग प्लेट और लंबे समय तक चलने वाले उपकरण लेबल के लिए।",
      "ॲल्युमिनियम लेबल ज्याची मार्किंग कठीण ॲनोडाइज्ड पृष्ठभागात सील असते. मशीन रेटिंग प्लेट व दीर्घकाळ टिकणाऱ्या उपकरण लेबलसाठी."]),
    finish: "aluminium_etched" },
  quoted("acrylic-reverse-print", "frames", "3926",
    ["Reverse-printed clear acrylic", "रिवर्स-प्रिंटेड क्लियर एक्रिलिक", "रिव्हर्स-प्रिंटेड क्लिअर ॲक्रेलिक"],
    ["Your design printed on transparency, backed with white vinyl and fixed behind clear acrylic. Glossy front, and the print stays protected.",
      "आपका डिज़ाइन ट्रांसपेरेंसी पर छपता है, पीछे सफ़ेद विनाइल लगता है और इसे पारदर्शी एक्रिलिक के पीछे लगाया जाता है। सामने चमकदार, और प्रिंट सुरक्षित रहता है।",
      "तुमचे डिझाइन ट्रान्सपरन्सीवर छापले जाते, मागे पांढरे व्हिनाइल लावले जाते आणि ते पारदर्शक ॲक्रेलिकच्या मागे बसवले जाते. समोर चकचकीत, आणि छपाई सुरक्षित राहते."]),
  quoted("acrylic-cut-letters", "frames", "3926",
    ["Acrylic cut letters", "एक्रिलिक कट अक्षर", "ॲक्रेलिक कट अक्षरे"],
    ["Letters and logos cut from coloured acrylic, for walls, reception areas and signboards.",
      "रंगीन एक्रिलिक से कटे अक्षर और लोगो, दीवारों, रिसेप्शन और साइनबोर्ड के लिए।",
      "रंगीत ॲक्रेलिकमधून कापलेली अक्षरे व लोगो, भिंती, रिसेप्शन व साइनबोर्डसाठी."]),
  quoted("gold-mirror-acrylic", "frames", "3926",
    ["Golden mirror acrylic letters", "गोल्डन मिरर एक्रिलिक अक्षर", "गोल्डन मिरर ॲक्रेलिक अक्षरे"],
    ["Letters cut from gold mirror acrylic, for a rich look on reception walls, name boards and doors.",
      "गोल्ड मिरर एक्रिलिक से कटे अक्षर, रिसेप्शन की दीवार, नाम बोर्ड और दरवाज़ों पर शानदार दिखने के लिए।",
      "गोल्ड मिरर ॲक्रेलिकमधून कापलेली अक्षरे, रिसेप्शनची भिंत, नावाचे फलक व दरवाज्यांवर आकर्षक दिसण्यासाठी."]),
  quoted("acrylic-stands", "frames", "3926",
    ["Acrylic stands", "एक्रिलिक स्टैंड", "ॲक्रेलिक स्टँड"],
    ["Table and desk stands in clear, black or white acrylic, made to the size of your label, sign or certificate.", "आपके लेबल, साइन या प्रमाणपत्र के आकार में बने पारदर्शी, काले या सफ़ेद एक्रिलिक के टेबल और डेस्क स्टैंड।", "तुमच्या लेबल, फलक किंवा प्रमाणपत्राच्या आकारात बनवलेले पारदर्शक, काळे किंवा पांढरे ॲक्रेलिकचे टेबल व डेस्क स्टँड."]),
  withArt("sky_sign", quoted("sky-sign", "frames", "9405",
    ["Sky signs", "स्काई साइन", "स्काय साइन"],
    ["Large lit signs on a steel frame on the roof or top of a building, readable from far away, day and night. Lit letters or light boxes, made to your size.",
      "इमारत की छत या ऊपरी हिस्से पर स्टील फ़्रेम पर लगे बड़े प्रकाशित साइन, जो दिन-रात दूर से पढ़े जा सकें। प्रकाशित अक्षर या लाइट बॉक्स, आपके आकार में।",
      "इमारतीच्या छतावर किंवा वरच्या भागावर स्टील फ्रेमवर लावलेले मोठे प्रकाशित फलक, जे दिवस-रात्र दुरून वाचता येतात. प्रकाशित अक्षरे किंवा लाइट बॉक्स, तुमच्या आकारात."])),
];

const RENAME = {
  "sandwich-acrylic": { from: "Sandwich acrylic sign",
    to: { en: "Sandwich acrylic letters", hi: "सैंडविच एक्रिलिक अक्षर", mr: "सँडविच ॲक्रेलिक अक्षरे" } },
};

// Apply the above to a freshly loaded catalogue (in place). Products with real photos get real: true.
export function enrich(cat) {
  if (!cat || cat._enriched) return cat;
  for (const x of EXTRA) if (!cat.products.some((p) => p.id === x.id)) cat.products.push(structuredClone(x));
  for (const p of cat.products) {
    if (PHOTOS[p.id]) { p.images = PHOTOS[p.id].slice(); p.real = true; }
    const r = RENAME[p.id];
    if (r && p.name.en === r.from) p.name = { ...r.to };
  }
  cat._enriched = true;
  return cat;
}

// A real photo shown whole (never cropped), over a soft blurred copy of itself.
export function photo(file, alt, { thumb = false, eager = false, cls = "" } = {}) {
  const src = `/img/products/${thumb ? "thumb/" : ""}${file}`;
  return `<span class="rphoto ${cls}"><img class="bg" src="/img/products/thumb/${file}" alt="" aria-hidden="true" loading="lazy" decoding="async">` +
    `<img class="fg" src="${src}" alt="${alt}" loading="${eager ? "eager" : "lazy"}" decoding="async"></span>`;
}
