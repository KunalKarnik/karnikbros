// Turns source photos in photos/ into web-ready images in site/img/products/.
//   photos/nameplate-1.jpg  ->  site/img/products/nameplate-1.webp        (large, for the gallery)
//                               site/img/products/thumb/nameplate-1.webp  (small, for catalogue cards)
// Reference them in the sheet's `images` column as "nameplate-1.webp".
// Run:  npm run images      (only new or changed photos are processed)
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
// Optional args: <photos dir> <output dir>  (used for Vinsan: photos/vinsan site/vinsan/img/products)
const src = path.join(root, process.argv[2] || "photos");
const out = path.join(root, process.argv[3] || "site/img/products");
if (!fs.existsSync(src)) { console.log(`images: no ${path.relative(root, src)} folder yet`); process.exit(0); }
const thumbs = path.join(out, "thumb");
fs.mkdirSync(thumbs, { recursive: true });

const exts = /\.(jpe?g|png|webp|tiff?)$/i;
let done = 0;
for (const file of fs.readdirSync(src).filter((f) => exts.test(f))) {
  const name = file.replace(exts, "") + ".webp";
  const input = path.join(src, file);
  const big = path.join(out, name);
  if (fs.existsSync(big) && fs.statSync(big).mtimeMs >= fs.statSync(input).mtimeMs) continue;
  await sharp(input).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 }).toFile(big);
  await sharp(input).rotate().resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 76 }).toFile(path.join(thumbs, name));
  done++;
}
console.log(`images: ${done} processed`);
