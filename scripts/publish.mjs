// Publishes the Products sheet to site/data/catalogue.json.
//
//   From Google Drive (used by the hourly GitHub Action):
//     GOOGLE_SERVICE_ACCOUNT_JSON='{...}' PRODUCTS_FILE_ID='1AbC...' node scripts/publish.mjs
//   From a local file (for testing):
//     node scripts/publish.mjs --xlsx data/Products.xlsx
//
// If the sheet has a mistake, nothing is written and the last good catalogue stays live.
import fs from "node:fs";
import path from "node:path";
import { GoogleAuth } from "google-auth-library";
import { buildCatalogue } from "./lib/catalogue.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outFile = path.join(root, "site/data/catalogue.json");
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function fromDrive() {
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_JSON, fileId = process.env.PRODUCTS_FILE_ID;
  if (!key || !fileId) throw new Error("Set GOOGLE_SERVICE_ACCOUNT_JSON and PRODUCTS_FILE_ID, or use --xlsx <file>.");
  const auth = new GoogleAuth({ credentials: JSON.parse(key), scopes: ["https://www.googleapis.com/auth/drive.readonly"] });
  const client = await auth.getClient();
  const base = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`;
  const meta = await client.request({ url: `${base}?fields=name,mimeType,modifiedTime&supportsAllDrives=true` });
  console.log(`Drive file: ${meta.data.name} (${meta.data.mimeType}), modified ${meta.data.modifiedTime}`);
  const url = meta.data.mimeType === "application/vnd.google-apps.spreadsheet"
    ? `${base}/export?mimeType=${encodeURIComponent(XLSX_MIME)}`
    : `${base}?alt=media&supportsAllDrives=true`;
  const res = await client.request({ url, responseType: "arraybuffer" });
  return Buffer.from(res.data);
}

// packs.json: only when the workbook has the pack tabs and they have no errors; otherwise the last one stays live.
function writePacks(res) {
  if (!res) { console.log("No pack tabs in the workbook - packs.json left as it is."); return; }
  for (const w of res.warnings) console.warn("pack warning:", w);
  if (res.errors.length) {
    for (const e of res.errors) console.error("pack error:", e);
    console.error(`Packs not updated: ${res.errors.length} problem(s). The previous packs stay live.`);
    return;
  }
  const out = path.join(root, "site/data/packs.json"), json = JSON.stringify(res.packs, null, 1) + "\n";
  if (fs.existsSync(out) && fs.readFileSync(out, "utf8") === json) { console.log("Packs unchanged."); return; }
  fs.writeFileSync(out + ".tmp", json); fs.renameSync(out + ".tmp", out);
  console.log(`Published ${res.packs.packs.length} packs (${res.packs.items.length} items) to site/data/packs.json`);
}

async function main() {
  const i = process.argv.indexOf("--xlsx");
  const buffer = i > -1 ? fs.readFileSync(path.resolve(process.argv[i + 1])) : await fromDrive();
  const { catalogue, errors, warnings, packs } = await buildCatalogue(buffer);
  for (const w of warnings) console.warn("warning:", w);
  if (errors.length) {
    for (const e of errors) console.error("error:", e);
    console.error(`\nNot published: ${errors.length} problem(s). The previous catalogue stays live.`);
    process.exit(1);
  }

  // Warn about images named in the sheet that are not in the site yet.
  const imgDir = path.join(root, "site/img/products");
  for (const p of catalogue.products)
    for (const img of p.images)
      if (!fs.existsSync(path.join(imgDir, img))) console.warn(`warning: image '${img}' for '${p.id}' not found in site/img/products.`);

  writePacks(packs);

  const json = JSON.stringify(catalogue, null, 1) + "\n";
  const before = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8") : "";
  if (before === json) { console.log("Catalogue unchanged."); return; }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile + ".tmp", json);
  fs.renameSync(outFile + ".tmp", outFile);
  console.log(`Published ${catalogue.products.length} products to site/data/catalogue.json`);
}

main().catch((e) => {
  console.error("Publish failed:", e.message || e);
  console.error("The previous catalogue stays live.");
  process.exit(1);
});
