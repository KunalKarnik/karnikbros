// Copies third-party browser assets (fonts, jsPDF) from node_modules into site/.
// Run after changing font choices:  npm run vendor
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const nm = path.join(root, "node_modules");
const fontsOut = path.join(root, "site/assets/fonts");
fs.rmSync(fontsOut, { recursive: true, force: true });
fs.mkdirSync(fontsOut, { recursive: true });

// [package, cssWeightFile, declaredWeight]
const SITE = [
  ["ibm-plex-sans", 400, 400], ["ibm-plex-sans", 600, 600],
  ["ibm-plex-sans-devanagari", 400, 400], ["ibm-plex-sans-devanagari", 600, 600],
];
const DESIGNER = [
  ["ibm-plex-sans", 700, 700], ["ibm-plex-sans-devanagari", 700, 700],
  ["mukta", 400, 400], ["mukta", 700, 700],
  ["rajdhani", 500, 400], ["rajdhani", 700, 700],
  ["teko", 400, 400], ["teko", 600, 700],
];

function faces(pkg, file, weight) {
  const css = fs.readFileSync(path.join(nm, "@fontsource", pkg, `${file}.css`), "utf8");
  const out = [];
  for (const block of css.match(/@font-face\s*{[^}]+}/g)) {
    if (/cyrillic|greek|vietnamese/.test(block)) continue;
    const fam = block.match(/font-family:\s*'([^']+)'/)[1];
    const woff2 = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/)[1];
    const range = (block.match(/unicode-range:\s*([^;]+);/) || [])[1];
    fs.copyFileSync(path.join(nm, "@fontsource", pkg, "files", woff2), path.join(fontsOut, woff2));
    out.push(`@font-face{font-family:'${fam}';font-style:normal;font-display:swap;font-weight:${weight};` +
      `src:url(./${woff2}) format('woff2');${range ? `unicode-range:${range};` : ""}}`);
  }
  return out;
}

const siteCss = SITE.flatMap(([p, f, w]) => faces(p, f, w)).join("\n");
const designerCss = DESIGNER.flatMap(([p, f, w]) => faces(p, f, w)).join("\n");
fs.writeFileSync(path.join(fontsOut, "site-fonts.css"), siteCss + "\n");
fs.writeFileSync(path.join(fontsOut, "designer-fonts.css"), designerCss + "\n");

const vendorOut = path.join(root, "site/assets/vendor");
fs.mkdirSync(vendorOut, { recursive: true });
fs.copyFileSync(path.join(nm, "jspdf/dist/jspdf.umd.min.js"), path.join(vendorOut, "jspdf.umd.min.js"));

console.log("fonts:", fs.readdirSync(fontsOut).length, "files; jsPDF copied");
