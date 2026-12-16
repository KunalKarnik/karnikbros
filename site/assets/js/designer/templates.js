// Starting layouts taken from Karnik Brothers' own label PDFs. All units are millimetres.
// Text y is the baseline. Labels with a `key` switch language with the plate language
// until the buyer edits them.

export const LABELS = {
  statusBoardTitle: ["• EQUIPMENT STATUS BOARD •", "• उपकरण स्थिति बोर्ड •", "• उपकरण स्थिती फलक •"],
  equipNo: ["EQUIP. NO.", "उपकरण नं.", "उपकरण क्र."],
  date: ["DATE", "दिनांक", "दिनांक"],
  product: ["PRODUCT", "उत्पाद", "उत्पादन"],
  batchNo: ["BATCH NO.", "बैच नं.", "बॅच क्र."],
  stage: ["STAGE", "चरण", "टप्पा"],
  status: ["STATUS", "स्थिति", "स्थिती"],
  sign: ["SIGN", "हस्ताक्षर", "सही"],
  calibration: ["CALIBRATION", "कैलिब्रेशन", "कॅलिब्रेशन"],
  equipName: ["EQUIPMENT NAME", "उपकरण का नाम", "उपकरणाचे नाव"],
  equipNoLong: ["EQUIPMENT NO.", "उपकरण नं.", "उपकरण क्र."],
  sopNo: ["SOP NO.", "SOP नं.", "SOP क्र."],
  calibratedOn: ["CALIBRATED ON", "कैलिब्रेशन तिथि", "कॅलिब्रेशन दिनांक"],
  calibratedBy: ["CALIBRATED BY", "कैलिब्रेशनकर्ता", "कॅलिब्रेशन करणारे"],
  approvedBy: ["APPROVED BY", "अनुमोदनकर्ता", "मंजूर करणारे"],
  nextDue: ["NEXT CALIBRATION DUE ON", "अगला कैलिब्रेशन देय", "पुढील कॅलिब्रेशन देय"],
  preventive: ["PREVENTIVE MAINTENANCE", "निवारक रखरखाव", "प्रतिबंधात्मक देखभाल"],
  instName: ["INST. / EQUIPMENT NAME", "उपकरण / यंत्र का नाम", "उपकरण / यंत्राचे नाव"],
  instNo: ["INST. / EQUIPMENT NO.", "उपकरण / यंत्र नं.", "उपकरण / यंत्र क्र."],
  doneOn: ["DONE ON", "किए जाने की तिथि", "केल्याचा दिनांक"],
  dueOn: ["DUE ON", "देय तिथि", "देय दिनांक"],
  tagNo: ["TAG NO.", "टैग नं.", "टॅग क्र."],
  description: ["DESCRIPTION", "विवरण", "वर्णन"],
  mocShell: ["MOC – SHELL", "MOC – शेल", "MOC – शेल"],
  mocJacket: ["MOC – JACKET", "MOC – जैकेट", "MOC – जॅकेट"],
  capacity: ["CAPACITY", "क्षमता", "क्षमता"],
  formatRef: ["Format Ref", "फ़ॉर्मेट संदर्भ", "फॉरमॅट संदर्भ"],
  companyName: ["Company Name", "कंपनी का नाम", "कंपनीचे नाव"],
  granulation: ["GRANULATION", "ग्रेन्युलेशन", "ग्रॅन्युलेशन"],
  statusLabel: ["STATUS LABEL", "स्थिति लेबल", "स्थिती लेबल"],
  batchSize: ["BATCH SIZE", "बैच आकार", "बॅच आकार"],
  mfgDate: ["MFG. DATE", "निर्माण तिथि", "उत्पादन दिनांक"],
  expDate: ["EXP. DATE", "समाप्ति तिथि", "अंतिम मुदत"],
  signDate: ["SIGN / DATE", "हस्ताक्षर / दिनांक", "सही / दिनांक"],
  pump: ["PUMP P-104", "पंप P-104", "पंप P-104"],
  feedWater: ["FEED WATER / LINE 02", "फ़ीड वॉटर / लाइन 02", "फीड वॉटर / लाइन 02"],
};
const L = { en: 0, hi: 1, mr: 2 };
export const label = (key, lang) => LABELS[key]?.[L[lang] ?? 0] ?? LABELS[key]?.[0] ?? "";

// helpers ---------------------------------------------------------------
const txt = (key, x, y, size, o = {}) => ({ type: "text", key, x, y, size, font: "plex", bold: true, align: "start", colour: "black", ...o });
const val = (text, x, y, size, o = {}) => ({ type: "text", text, x, y, size, font: "plex", bold: false, align: "start", colour: "black", ...o });
const rect = (x, y, w, h, o = {}) => ({ type: "rect", x, y, w, h, fill: null, stroke: "black", sw: 0.5, ...o });
const line = (x1, y1, x2, y2, sw = 0.3) => ({ type: "line", x1, y1, x2, y2, sw, colour: "black" });

function fields(keys, { x, colonX, lineTo, y0, step, size, lineSw = 0.3, lineDy = 0.8 }) {
  return keys.flatMap((k, i) => {
    const y = +(y0 + i * step).toFixed(2);
    return [txt(k, x, y, size), val(":", colonX, y, size, { bold: true, aux: true }),
      { ...line(colonX + size * 0.8, y + lineDy, lineTo, y + lineDy, lineSw), aux: true }];
  });
}

export const TEMPLATES = [
  {
    id: "nameplate", name: ["Simple nameplate", "साधारण नेमप्लेट", "साधी नेमप्लेट"],
    size: { L: 100, B: 50 }, corners: 3, mounting: "holes-4",
    build: () => [
      txt("pump", 50, 24, 9, { align: "middle" }),
      txt("feedWater", 50, 36, 5, { align: "middle", bold: false }),
    ],
  },
  {
    id: "status-board", name: ["Equipment status board", "उपकरण स्थिति बोर्ड", "उपकरण स्थिती फलक"],
    size: { L: 300, B: 200 }, corners: 0, mounting: "holes-4",
    build: () => [
      rect(12, 12, 276, 176, { sw: 1 }),
      rect(12, 12, 276, 28, { fill: "black", stroke: null }),
      txt("statusBoardTitle", 150, 31, 13, { align: "middle", colour: "plate" }),
      ...fields(["equipNo", "date", "product", "batchNo", "stage", "status", "sign"],
        { x: 22, colonX: 98, lineTo: 278, y0: 61, step: 19.5, size: 8.5, lineSw: 0.5, lineDy: 1.5 }),
    ],
  },
  {
    id: "calibration", name: ["Calibration label", "कैलिब्रेशन लेबल", "कॅलिब्रेशन लेबल"],
    size: { L: 100, B: 55 }, corners: 2, mounting: "adhesive-standard",
    build: () => [
      rect(2, 2, 96, 51, { sw: 0.4 }),
      rect(2, 2, 96, 8.5, { fill: "black", stroke: null }),
      txt("calibration", 50, 8, 4.6, { align: "middle", colour: "plate" }),
      ...fields(["equipName", "equipNoLong", "sopNo", "calibratedOn", "calibratedBy", "approvedBy", "nextDue"],
        { x: 4.5, colonX: 45, lineTo: 95.5, y0: 15.5, step: 4.6, size: 2.6, lineSw: 0.2, lineDy: 0.5 }),
      val("FRM/M/QC/085,V1", 4.5, 50.5, 2),
    ],
  },
  {
    id: "maintenance", name: ["Preventive / under maintenance label", "निवारक / अंडर मेंटेनेंस लेबल", "प्रतिबंधात्मक / देखभालीखाली लेबल"],
    size: { L: 100, B: 55 }, corners: 2, mounting: "adhesive-standard",
    build: () => [
      rect(2, 2, 96, 51, { sw: 0.4 }),
      rect(2, 2, 96, 8.5, { fill: "black", stroke: null }),
      txt("preventive", 50, 8, 4.4, { align: "middle", colour: "plate" }),
      ...fields(["instName", "instNo", "doneOn", "dueOn", "sign"],
        { x: 4.5, colonX: 45, lineTo: 95.5, y0: 17.5, step: 6.2, size: 3, lineSw: 0.2, lineDy: 0.6 }),
      val("FRM/M/QC/084,V1", 4.5, 50.5, 2),
    ],
  },
  {
    id: "equipment-id", name: ["Process equipment ID label", "प्रोसेस उपकरण पहचान लेबल", "प्रक्रिया उपकरण ओळख लेबल"],
    size: { L: 150, B: 75 }, corners: 3, mounting: "holes-4",
    build: () => [
      rect(9, 3, 132, 69, { sw: 0.5 }),
      ...[["tagNo", "BL-92178"], ["description", "BLOWER FOR ALKALI SCRUBBER"], ["mocShell", "PP/FRP"],
        ["mocJacket", "PP/FRP"], ["capacity", "5000 Nm³/Hr"]].flatMap(([k, v], i) => {
        const y = 14 + i * 9.5;
        return [txt(k, 14, y, 3.8), val(":", 50, y, 3.8, { bold: true, aux: true }), val(v, 54, y, 3.8)];
      }),
      line(9, 61, 141, 61, 0.4),
      txt("formatRef", 14, 68, 2.8, { bold: false }),
      txt("companyName", 136, 68, 2.8, { bold: false, align: "end" }),
    ],
  },
  {
    id: "room", name: ["Room label", "कक्ष लेबल", "खोली लेबल"],
    size: { L: 290, B: 150 }, corners: 4, mounting: "holes-2",
    build: () => [
      rect(20, 20, 250, 110, { sw: 1.2 }),
      rect(30, 33, 58, 84, { sw: 1.2 }),
      val("G", 59, 80, 34, { align: "middle", bold: true }),
      val("15W", 59, 106, 13, { align: "middle", bold: true }),
      txt("granulation", 178, 84, 22, { align: "middle" }),
    ],
  },
  {
    id: "batch-status", name: ["Batch status label", "बैच स्थिति लेबल", "बॅच स्थिती लेबल"],
    size: { L: 200, B: 100 }, corners: 2, mounting: "none",
    build: () => [
      rect(3, 3, 194, 94, { sw: 0.6 }),
      rect(3, 3, 194, 14, { fill: "black", stroke: null }),
      txt("statusLabel", 100, 13, 7, { align: "middle", colour: "plate" }),
      ...fields(["product", "batchNo", "batchSize", "mfgDate", "expDate", "status", "signDate"],
        { x: 9, colonX: 58, lineTo: 191, y0: 27, step: 9.8, size: 4.2, lineSw: 0.3, lineDy: 1 }),
    ],
  },
];

// Which template a product opens with.
export const DEFAULT_TEMPLATE = {
  "metallic-label": "nameplate", "aluminium-sublimation-label": "equipment-id", "polycarbonate-reverse-print": "nameplate",
  "metallic-foil": "equipment-id", "vinyl-eco-solvent": "room", "vinyl-uv": "room", "glow-in-dark-label": "room",
  "radium-print": "room", "transparency-film": "status-board", "polycarbonate-label": "calibration",
  "ss-nameplate": "nameplate", "aluminium-nameplate": "nameplate",
};
