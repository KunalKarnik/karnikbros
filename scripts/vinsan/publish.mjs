// Publishes the Vinsan Packers sheet to site/vinsan/data/catalogue.json.
//   From Google Drive:  GOOGLE_SERVICE_ACCOUNT_JSON='{...}' VINSAN_PRODUCTS_FILE_ID='1AbC...' node scripts/vinsan/publish.mjs
//   From a local file:  node scripts/vinsan/publish.mjs --xlsx data/vinsan/Products.xlsx
// On any mistake nothing is written and the last good catalogue stays live.
import fs from "node:fs";
import path from "node:path";
import { GoogleAuth } from "google-auth-library";
import { buildCatalogue } from "./catalogue.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const outFile = path.join(root, "site/vinsan/data/catalogue.json");
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function fromDrive() {
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_JSON, id = process.env.VINSAN_PRODUCTS_FILE_ID;
  if (!key || !id) throw new Error("Set GOOGLE_SERVICE_ACCOUNT_JSON and VINSAN_PRODUCTS_FILE_ID, or use --xlsx <file>.");
  const auth = new GoogleAuth({ credentials: JSON.parse(key), scopes: ["https://www.googleapis.com/auth/drive.readonly"] });
  const client = await auth.getClient();
  const base = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}`;
  const meta = await client.request({ url: `${base}?fields=name,mimeType,modifiedTime&supportsAllDrives=true` });
  console.log(`Drive file: ${meta.data.name} (${meta.data.mimeType}), modified ${meta.data.modifiedTime}`);
  const url = meta.data.mimeType === "application/vnd.google-apps.spreadsheet"
    ? `${base}/export?mimeType=${encodeURIComponent(XLSX)}` : `${base}?alt=media&supportsAllDrives=true`;
  return Buffer.from((await client.request({ url, responseType: "arraybuffer" })).data);
}

async function main() {
  const i = process.argv.indexOf("--xlsx");
  const buf = i > -1 ? fs.readFileSync(path.resolve(process.argv[i + 1])) : await fromDrive();
  const { catalogue, errors, warnings } = await buildCatalogue(buf);
  for (const w of warnings) console.warn("warning:", w);
  if (errors.length) {
    for (const e of errors) console.error("error:", e);
    console.error(`\nNot published: ${errors.length} problem(s). The previous Vinsan catalogue stays live.`);
    process.exit(1);
  }
  // Only keep photo names that exist; cards fall back to a drawn wood-tone model.
  const imgDir = path.join(root, "site/vinsan/img/products");
  for (const p of catalogue.products) {
    const missing = p.images.filter((f) => !fs.existsSync(path.join(imgDir, f)));
    if (missing.length) console.warn(`note: ${p.id}: photos not uploaded yet (${missing.join(", ")}) - showing drawn placeholder.`);
    p.images = p.images.filter((f) => fs.existsSync(path.join(imgDir, f)));
  }
  const json = JSON.stringify(catalogue, null, 1) + "\n";
  if (fs.existsSync(outFile) && fs.readFileSync(outFile, "utf8") === json) return console.log("Vinsan catalogue unchanged.");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile + ".tmp", json);
  fs.renameSync(outFile + ".tmp", outFile);
  console.log(`Published ${catalogue.products.length} Vinsan products.`);
}
main().catch((e) => { console.error("Publish failed:", e.message || e); console.error("The previous Vinsan catalogue stays live."); process.exit(1); });
