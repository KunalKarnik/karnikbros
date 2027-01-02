// The nine signs on the home page signpost ("Under one roof"), and which products sit under each.
// Products are listed by their product_id from the Products sheet (or extras.js). A product not
// listed here appears under "More products". "cover" is the photo shown beside the sign on the home page.
export const SIGNS = [
  { id: "metallic", products: ["metallic-label", "metallic-foil"], cover: "photo-metallic-label-stand.webp",
    name: ["Metallic labels", "मेटैलिक लेबल", "मेटॅलिक लेबल"],
    line: ["Strong labels with sharp black marking on silver, with or without adhesive. Small quantities possible.",
      "चांदी जैसी सतह पर साफ़ काली मार्किंग वाले मज़बूत लेबल, चिपकने वाले या बिना। कम संख्या में भी।",
      "चांदीसारख्या पृष्ठभागावर स्पष्ट काळ्या मार्किंगचे मजबूत लेबल, चिकट किंवा विना. कमी संख्येतही."] },
  { id: "aluminium", products: ["aluminium-nameplate", "anodised-aluminium-label", "aluminium-sublimation-label"], cover: "photo-anodised-aluminium-plates.webp",
    name: ["Anodised & aluminium labels", "एनोडाइज़्ड व एल्युमिनियम लेबल", "ॲनोडाइज्ड व ॲल्युमिनियम लेबल"],
    line: ["Anodised, etched and colour-printed aluminium labels and nameplates.",
      "एनोडाइज़्ड, एच्ड और रंगीन प्रिंट वाले एल्युमिनियम लेबल और नेमप्लेट।",
      "ॲनोडाइज्ड, एच्ड आणि रंगीत छपाईचे ॲल्युमिनियम लेबल व नेमप्लेट."] },
  { id: "steel", products: ["ss-nameplate"], cover: "photo-ss-nameplates.webp",
    name: ["Stainless steel etched nameplates", "स्टेनलेस स्टील एच्ड नेमप्लेट", "स्टेनलेस स्टील एच्ड नेमप्लेट"],
    line: ["Stainless steel nameplates with etched marking and colour fill, for a long life.",
      "एच्ड मार्किंग और रंग भराई वाली स्टेनलेस स्टील नेमप्लेट, लंबे समय तक चलने वाली।",
      "एच्ड मार्किंग व रंग भरलेल्या स्टेनलेस स्टील नेमप्लेट, दीर्घकाळ टिकणाऱ्या."] },
  { id: "polycarbonate", products: ["polycarbonate-reverse-print", "polycarbonate-label", "transparency-film"], cover: "photo-polycarbonate-label.webp",
    name: ["Polycarbonate overlays & labels", "पॉलीकार्बोनेट ओवरले व लेबल", "पॉलीकार्बोनेट ओव्हरले व लेबल"],
    line: ["Labels and instrument front panels, printed on the back so the print stays protected.",
      "लेबल और इंस्ट्रूमेंट फ़्रंट पैनल, पीछे से प्रिंट किए हुए ताकि प्रिंट सुरक्षित रहे।",
      "लेबल व इन्स्ट्रुमेंट फ्रंट पॅनल, मागून छापलेले जेणेकरून छपाई सुरक्षित राहते."] },
  { id: "vinyl", products: ["vinyl-eco-solvent", "vinyl-uv", "cut-vinyl", "reflective-transfers"], cover: "photo-vinyl-uv-print.webp",
    name: ["Vinyl transfers & stickers", "विनाइल ट्रांसफ़र व स्टिकर", "विनाइल ट्रान्सफर व स्टिकर"],
    line: ["Computer-cut vinyl, printed stickers and reflective transfers, stuck directly or on a board.",
      "कंप्यूटर से कटे विनाइल, प्रिंटेड स्टिकर और रिफ़्लेक्टिव ट्रांसफ़र, सीधे या बोर्ड पर लगाने के लिए।",
      "संगणकाने कापलेले विनाइल, छापील स्टिकर व रिफ्लेक्टिव्ह ट्रान्सफर, थेट किंवा बोर्डवर लावण्यासाठी."] },
  { id: "glow", products: ["glow-in-dark-label", "radium-print", "hazard-ppe-signs", "safety-posters"], cover: "photo-glow-refuge-on-off.webp",
    name: ["Glow & reflective signs", "चमकने वाले व रिफ़्लेक्टिव साइन", "चमकणारे व रिफ्लेक्टिव्ह फलक"],
    line: ["Glow-in-the-dark and radium signs for emergencies, exits, roads and safety.",
      "आपातकाल, निकास, सड़क और सुरक्षा के लिए अंधेरे में चमकने वाले और रेडियम साइन।",
      "आपत्काल, बाहेर पडण्याचे मार्ग, रस्ते व सुरक्षेसाठी अंधारात चमकणारे व रेडियम फलक."] },
  { id: "diagrams", products: ["mimic-diagram", "utility-color-codes", "chemical-boards", "facility-boards"],
    name: ["Process diagrams & mimics", "प्रोसेस डायग्राम व मिमिक", "प्रोसेस डायग्राम व मिमिक"],
    line: ["Plant layouts, process flow diagrams, mimic panels and information boards.",
      "प्लांट लेआउट, प्रोसेस फ़्लो डायग्राम, मिमिक पैनल और सूचना बोर्ड।",
      "प्लांट लेआउट, प्रोसेस फ्लो डायग्राम, मिमिक पॅनल व माहिती फलक."] },
  { id: "signboards", products: ["outdoor-led-sign", "sky-sign", "clip-on-frame"], cover: "photo-led-legend.webp",
    name: ["Signboards & LED displays", "साइनबोर्ड व LED डिस्प्ले", "साइनबोर्ड व LED डिस्प्ले"],
    line: ["Display boards, backlit signs, poster frames, outdoor LED signs and rooftop sky signs.",
      "डिस्प्ले बोर्ड, बैकलिट साइन, पोस्टर फ़्रेम, आउटडोर LED साइन और छत पर लगने वाले स्काई साइन।",
      "डिस्प्ले बोर्ड, बॅकलिट फलक, पोस्टर फ्रेम, आउटडोअर LED फलक व छतावरील स्काय साइन."] },
  { id: "acrylics", products: ["acrylic-reverse-print", "acrylic-cut-letters", "sandwich-acrylic", "gold-mirror-acrylic", "acrylic-stands"], cover: "photo-gold-mirror-letter.webp",
    name: ["Acrylics", "एक्रिलिक", "ॲक्रेलिक"],
    line: ["Clear printed acrylic, cut letters, sandwich letters, golden mirror letters and stands.",
      "छपा हुआ क्लियर एक्रिलिक, कट अक्षर, सैंडविच अक्षर, गोल्डन मिरर अक्षर और स्टैंड।",
      "छापलेले क्लिअर ॲक्रेलिक, कट अक्षरे, सँडविच अक्षरे, गोल्डन मिरर अक्षरे व स्टँड."] },
];
export const MORE = { id: "more", name: ["More products", "और प्रोडक्ट", "आणखी प्रॉडक्ट"],
  line: ["Floor and safety tapes, banners, flags, tamper-proof stickers and more.", "फ़्लोर व सुरक्षा टेप, बैनर, झंडे, टैम्पर-प्रूफ़ स्टिकर और भी।", "फ्लोअर व सुरक्षा टेप, बॅनर, झेंडे, टॅम्पर-प्रूफ स्टिकर व इतर."] };

// Products for a sign, in the sign's order; "more" collects everything not on a sign.
export function productsFor(sign, products) {
  if (sign.id === "more") {
    const used = new Set(SIGNS.flatMap((s) => s.products));
    return products.filter((p) => !used.has(p.id));
  }
  return sign.products.map((id) => products.find((p) => p.id === id)).filter(Boolean);
}

// Clients, as shown in the scrolling strip. Edit freely.
export const CLIENTS = ["Abbott Healthcare", "Ashar Group", "Air Force", "Africure", "Bharat Petroleum", "Centaur",
  "Chavare Engineering", "Colgate Palmolive", "Control Print", "Decbec", "Dalal", "Emcure Pharmaceuticals", "Environnment",
  "Enzene", "Fati General Instruments", "Ferring Pharmaceuticals", "Gennova", "Glenmark", "Hitech", "Hydropure Systems",
  "IMA PG", "Inventia", "Janssen Cilag", "Johnson & Johnson", "Karl Dungs", "Kion India", "L&T", "Lupin", "Leben",
  "Perrigo", "Propack", "Reliance", "Runwal Group", "Sandoz", "Siemens", "Tapasya Engg. Works", "Tata Power", "Vinsak",
  "Voltas", "Zenzi Pharma"];
