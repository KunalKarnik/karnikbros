# Karnik Brothers website

Catalogue and plate designer for **karnikbros.com**. A static site served by Cloudflare Pages, with no server and no database.

- `site/` is the website that Cloudflare Pages publishes, exactly as it is (no build step).
- `site/data/catalogue.json` is written from the **Products** Google Sheet every hour by a GitHub Action.
- `photos/` holds the original product photos. The Action turns them into web images in `site/img/products/`.
- `data/Products.xlsx` is the starter workbook. The live copy is the Google Sheet in karnikbros@gmail.com's Drive.

| Page | What it does |
|---|---|
| `/` | Catalogue by family, with product photos and Enquire by email or WhatsApp |
| `/design` | Plate designer: size, material, templates, wording, colours, holes or adhesive, logo, indicative price, PDF brief, order handoff |

---

## 1. Put the Products sheet on Google Drive

1. Sign in to Google Drive as **karnikbros@gmail.com**.
2. Upload `data/Products.xlsx` (you were also sent this file).
3. Open it, then choose **File → Save as Google Sheets**. Keep the Google Sheet and delete the uploaded .xlsx to avoid confusion.
4. Copy the sheet's **file ID** from its address bar:
   `https://docs.google.com/spreadsheets/d/`**`1AbCdEf...xyz`**`/edit` (the long part between `/d/` and `/edit`).

## 2. Let the website read the sheet (Google service account, free)

This is a one-time setup, about 10 minutes, done as karnikbros@gmail.com.

1. Go to <https://console.cloud.google.com/> and accept the terms if asked. **No billing account is needed.**
2. Open the project picker at the top, choose **New project**, name it `karnikbros-website`, then **Create**, and select it.
3. Go to **APIs & Services → Library**, search **Google Drive API**, then **Enable**.
4. Go to **IAM & Admin → Service Accounts → Create service account**.
   - Name: `catalogue-reader`. Click **Create and continue**, then **Done**. Leave the roles empty.
5. Click the new service account, open the **Keys** tab, then **Add key → Create new key → JSON → Create**.
   A `.json` file downloads. **Treat it like a password**: never email it or commit it.
6. Copy the service account's email address. It looks like
   `catalogue-reader@karnikbros-website.iam.gserviceaccount.com`.
7. In Google Drive, open the Products sheet, click **Share**, paste that email, set it to **Viewer**, untick "Notify", then **Share**.

> If Google shows "Service account key creation is disabled", the account is under an organisation policy. A personal @gmail.com account does not normally have this restriction.

## 3. Add the two secrets to GitHub

In `github.com/KunalKarnik/karnikbros`, go to **Settings → Secrets and variables → Actions → New repository secret**:

| Name | Value |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Paste the **entire contents** of the downloaded `.json` key file |
| `PRODUCTS_FILE_ID` | The file ID from step 1.4 |

Then open **Actions → Publish catalogue from Google Sheet → Run workflow** to test it.

- A green run means the sheet was read. If anything changed, the run makes a commit called *"Update catalogue from Products sheet"*, and Cloudflare redeploys within about a minute.
- A red run means the sheet has a mistake. Open the run log to see the exact row and problem (duplicate product/material, missing capability note, non-number price…). **The website keeps the last good catalogue** until the sheet is fixed.

After that, it runs by itself **every hour**. Free-tier use: about 720 Actions minutes a month, within the 2,000 free minutes for a private repo.

## 4. Cloudflare Pages and karnikbros.com

1. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git**, and authorise GitHub for `KunalKarnik/karnikbros`.
2. Build settings:
   - Production branch: `main`
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: `site`
3. Click **Save and Deploy**. You'll get a `karnikbros.pages.dev` address.
4. In the Pages project, go to **Custom domains → Set up a custom domain**, enter `karnikbros.com`, and confirm. Because the domain is registered with Cloudflare, the DNS record is added automatically. Repeat for `www.karnikbros.com`.
5. Optional: under **Rules → Redirect Rules**, redirect `www.karnikbros.com/*` to `https://karnikbros.com/${1}` (status 301).

`site/_headers` already sets caching and security headers.

## 5. Turn on Web Analytics (free, when ready)

1. Go to the Pages project → **Metrics** → **Web Analytics** → **Enable**.
   Cloudflare adds the tracking snippet automatically when the site is served. No code change is needed.
2. View traffic under **Analytics & Logs → Web Analytics** for `karnikbros.com`.

There are no cookies and no consent banner is needed for Cloudflare Web Analytics.

---

## Editing products (for staff)

Everything is in the **Products** Google Sheet. The **How to edit** tab explains each column. In short:

- One row per **product + variant** (for example each SWG thickness, or each frame size). Rows with the same `product_id` form one catalogue item.
- `active` = `no` hides a row without deleting it. Rows with an empty `product_id` (section headings) are ignored.
- `designer` = `yes` shows **Design this plate**. `no` shows **Enquire**.
- `rate_inr` + `rate_unit` (`sqcm`, `sqin` or `quote`) set the online price. `quote` (or a blank rate) shows "Price on request".
- `extra_colour_rate_inr` is added per sq unit for each colour above `included_colours`; `max_colours` caps the colours in the designer.
- `hsn_code` and `gst_rate_pct` are shown in the catalogue, the designer and the PDF. A blank GST rate shows "GST as applicable".
- `fixed_L_mm` / `fixed_B_mm` lock the size (clip-on frames). `thickness_mm` is shown read-only.
- `option_groups` (for example `installation;chain`) says which **Options** groups the variant offers.
- **Options** tab: each option has a `group`, the products it `applies_to`, a `pricing_method` (`free`, `area`, `length` or `quote`), a rate and unit, an `area_factor` (1 for most options). Stands use `pricing_method` = `stand`: cut size = label length × (label height + bend + base), base = the larger of `stand_base_min_mm` and `stand_base_pct` % of the label height (Settings tab), `is_default`, and a `visual_key` that picks the drawing in the designer (adhesive, stand-acrylic, stand-aluminium, magnet-back, magnet-double, none, sunboard, acp, gloss, matt, holes, studs, chain).
- **Units** tab: the size units in the designer's dropdown (mm, cm, in) and the chain unit (ft).
- **Settings** tab: price quantity (1), optional custom-quote size limit (blank = no limit), smallest side, optional minimum charge, GST note.
- **HSN & GST** tab: reference list; a product with a blank GST rate takes the rate from here if one is given.
- The Hindi/Marathi columns are **drafts for owner review**. A blank cell shows English.

**Pricing rule (indicative, 1 plate):** rate × area (sq cm or sq in, 1 sq in = 6.4516 sq cm) + extra colours × rate × area + each option (area options: rate × area × area_factor; chain: rate × feet). Rounded to the nearest rupee, excluding GST. A quantity above 1, or a plate over the size limit (if one is set), shows "Request a quote".

## Adding or replacing product photos

1. Put the photo (JPG/PNG) in `photos/` on GitHub (**Add file → Upload files**), for example `nameplate-3.jpg`.
2. In the sheet's `images` column, add `nameplate-3.webp` (same name, `.webp`), separated by `;`.

The Action optimises new photos automatically on the next run.

The current photos are crops from the brochure and the label/sign PDFs, plus the 11 posters (two of the 12 posters sent were identical files). Replace them as real photos arrive by uploading a file with the **same name**.

## How ordering works (no server)

- **Download preview (PDF)**: a two-page A4 brief with the front-view proof and dimensions, specs, indicative price and basis, layout check, wording table, notes and the buyer's logo at full resolution. Reference numbers look like `KB-261202-0417`.
- **Ready to order**: makes the same PDF (plus the original logo file), then offers:
  - **Share files**, on phones and supported browsers: the share sheet opens with the files attached. The buyer picks Gmail, Outlook or WhatsApp and sends to karnikbros@gmail.com or 98200 56461. *The share sheet cannot pre-fill the recipient.*
  - **Email Karnik Brothers**: opens a pre-filled email (to, subject, full spec). Browsers cannot attach files to a mailto link, so the files are downloaded and the buyer attaches them.
  - **WhatsApp Karnik Brothers**: opens a chat with the spec pre-filled.

Designs stay in the buyer's browser (saved locally) until they choose to send them.

## Developer notes

```bash
npm install
npm run publish:local      # build site/data/catalogue.json from data/Products.xlsx
npm run images             # optimise photos/ -> site/img/products/
npm run vendor             # re-copy fonts + jsPDF from node_modules into site/assets
npm run serve              # http://localhost:8788
```

- Fonts (self-hosted, Latin + Devanagari): IBM Plex Sans (+ Devanagari), Mukta, Rajdhani, Teko.
- The PDF pages are drawn on a canvas so that Hindi and Marathi letters join correctly. The PDF libraries available today can't shape Devanagari, so the text in the PDF is an image rather than selectable text.
- Contact details live in `site/assets/js/config.js`. Website text and translations live in `site/assets/js/i18n.js`. Template layouts and their field-label translations live in `site/assets/js/designer/templates.js`.
- The angled 3D preview is planned for after this release.

Built by Katalytic Konsulting.

---

# Vinsan Packers (karnikbros.com/vinsan)

A separate site for Vinsan Packers, MIDC Ambad, Nashik, served from the same Cloudflare Pages project. **It is fully independent of the Karnik Brothers pages.** No Karnik page loads any Vinsan file, and the Vinsan pages load nothing from Karnik.

| Path | What it does |
|---|---|
| `/vinsan/` | Homepage: hero, three families (boxes & packing cases, crates, pallets), experience section, enquiry band |
| `/vinsan/plan` | Packaging planner: type (or "Recommend packaging for me"), item sizes, item details, material (or "Recommend a material"), construction options, rotating 3D preview with dimensions, sample price card, PDF brief and email handoff |

Files:
- `site/vinsan/` is the site: its own CSS, JS, Mukta font (Latin + Devanagari) and jsPDF copy.
- `site/vinsan/data/catalogue.json` is built from the Vinsan sheet.
- `data/vinsan/Products.xlsx` is the starter workbook (Products, Options, Settings, Lists, How to edit).
- `photos/vinsan/` is where real product photos go. Until photos exist, cards show a drawn wood-tone 3D model.
- `scripts/vinsan/` holds the publisher. `.github/workflows/publish-vinsan.yml` runs it hourly, at minute 37.

## Vinsan setup (uses the same Google service account)

1. Upload `data/vinsan/Products.xlsx` to karnikbros@gmail.com's Drive, open it, then choose **File → Save as Google Sheets**. Copy its file ID.
2. **Share** the sheet with the same service-account email used for Karnik (Viewer).
3. On GitHub, add one more secret: `VINSAN_PRODUCTS_FILE_ID`, set to that file ID. `GOOGLE_SERVICE_ACCOUNT_JSON` is already there.
4. Go to **Actions → Publish Vinsan catalogue → Run workflow** to test it.

**Nothing changes in Cloudflare.** The `/vinsan` pages are published by the same Pages project. Web Analytics covers both sites; filter by path `/vinsan` to see Vinsan traffic alone.

## Editing (for staff)

- One row per product + material. `shape` (box, crate or pallet) picks the 3D model, and `construction_options` lists which options the planner offers.
- `mock_unit_inr` is the **sample** price per unit for `sample_qty` units at the sample size (`dimension_basis` says whether that size is the item, internal or overall). Leave it blank for "Price on request".
- Buyers' own sizes always show **"Request a quotation for your size"**. The sample price is shown only as a reference card.
- **Options** holds the construction add-ons (lids, skid base, 2-way or 4-way entry, heat treatment, VCI lining, stencilled marks) with demo prices.
- **Settings** holds the GST note, the price label and `since_year` (1991 shows "Serving industry since 1991"; blank hides it).
- **All prices, notes and options are demo placeholders until Vinsan approves them.** The Hindi/Marathi text is a draft.

## Contact details

`site/vinsan/assets/js/config.js` holds the contact details: email karnikbros@gmail.com, G-75 MIDC Ambad.
- Phone and WhatsApp are **blank on purpose**. The number found online (080 4385 1005, ext. 6128) is an IndiaMART call-forwarding line and can't take WhatsApp.
- When Vinsan confirms a real mobile, set `phone` and `whatsapp` there. The footer number and a WhatsApp button then appear automatically.

## Production artwork for CorelDRAW (X7 and later)

Every PDF from the designer has a **page 3**: the plate at true size (1:1, millimetres) for production. Orders also attach the same artwork as **`<ref>-artwork.svg`**.

- **Colours are CMYK** (from the `cmyk` column in the Lists tab; standard values are used if it is blank). White objects mean "no ink" (for example, wording cut out of a black bar).
- **Cut line:** magenta hairline (0.1 mm, C0 M100 Y0 K0) around the plate and around each hole. It is not printed.
- **English wording is editable text.** The fonts are embedded in the PDF. For the text to stay editable and match exactly, install these fonts on the CorelDRAW PC (free, from fonts.google.com, use the "static" files): **IBM Plex Sans** (Regular, Bold), **Mukta** (Regular, Bold), **Rajdhani** (Medium, Bold), **Teko** (Regular, SemiBold).
- **Calibri, Times New Roman, Arial Narrow, Switzerland and Zurich Cn BT** are offered too. They are commercial fonts, so the website draws them with free look-alikes: Carlito, Tinos, Liberation Sans Narrow and Arimo have the same letter widths as the real fonts; Archivo Narrow stands in for Zurich Cn BT, which has no free twin, so its widths differ slightly. The **SVG names the real font**, so CorelDRAW uses the installed Calibri etc. directly. **PDF page 3 embeds the look-alike** (e.g. "Carlito"): on the first import CorelDRAW asks for a substitute; map Carlito → Calibri, Tinos → Times New Roman, Liberation Sans Narrow → Arial Narrow, Arimo → Switzerland, Archivo Narrow → Zurich Cn BT, and tick "permanent". None of these five has Devanagari: Hindi/Marathi in them is drawn with Mukta.
- **Hindi/Marathi wording is converted to curves**, because CorelDRAW X7 cannot import Devanagari text correctly. Any line that contains Devanagari becomes curves; retype it in CorelDRAW if it needs changing (the wording is listed on page 2).
- **Importing:** File → Import → choose the PDF → pick **page 3** → "Import text as: Text". For the SVG: File → Import, then check the size reads in mm.

The fonts for this are built by `python3 scripts/build-ttf.py` into `site/assets/ttf/` (already in the repo). HarfBuzz (`site/assets/vendor/harfbuzz/`) shapes the Devanagari; it only loads when a PDF is made.

## Home page photos

The hero shows real photos of our work, one at a time. Photos live in `site/img/work/` as two WebP sizes
(`name.webp`, 1100 px long side, and `name-640.webp`). The list, captions (EN/HI/MR) and the sign family each
photo links to are in `WORK` at the top of `site/assets/js/home.js`. Mark landscape photos `wide: true` so they
show whole over a blurred copy instead of being cropped. When you replace a photo under the same name, raise `IMG_V` in home.js so browsers fetch the new one.

## Product photos and products not yet in the Sheet

`site/assets/js/extras.js` fills gaps in the catalogue the Sheet sends:

- `PHOTOS` — real photos per product (files in `site/img/products/`, 1200 px, with a 560 px copy in `thumb/`).
  They replace the Sheet's pictures for that product and show as a gallery with thumbnails.
- `EXTRA` — products shown until the Sheet has a row with the same `product_id`; then the Sheet's row wins.
- `RENAME` — a new name, used only while the Sheet still has the old one.

Sections (the signs on the home page) and which products sit under each are in `site/assets/js/signs.js`;
`cover` there is the photo shown beside the sign.

## Ready packs (/packs)

Packs come from four tabs in the same Products workbook, synced hourly into `site/data/packs.json`:

- **Pack items**: everything a pack can hold. `approx_rate_inr` is an approximate price per unit (owner edits).
  Items with a `product_id` are existing products: their price is worked out from the Products tab
  (rate × size from the option, plus `addon_option` such as sunboard/ACP), so no existing price is repeated.
  `options`: `Label=extra ₹; …` for new items, or `Label@LxB; …` (mm) for product items. `supplied = yes`
  marks items we resell as authorised resellers. `print`: logo / name / both.
- **Packs**: name, who it is for, description, the names-list label, cover icons and colour.
- **Pack inputs**: the numbers each pack asks for, with defaults. The first input is what the names list counts.
- **Pack contents**: items per pack, `quantity_rule` (`per:people:1`, `per:wings*wingfloors:1`, `every:racks:10`,
  `fixed:2`), `included` (no = suggested, off until the buyer adds it), default option and print.

If the workbook has no pack tabs, or they have errors, `packs.json` is left as it is (the catalogue still publishes).
The builder saves per pack in the browser, shares as a link (`/packs?p=<id>#s=…`, includes the names list),
and downloads Excel (ExcelJS, loaded only on click) and PDF (jsPDF). Outputs are always in English for the office.
Pack and item pictures are drawn placeholders (`site/assets/js/pack-art.js`) until real photos are added.
`scripts/make_packs.py` is the generator used to create the first version of these tabs.

## Search engines (SEO): pages built ahead

`npm run build:pages` (scripts/build-pages.mjs) writes every page as real HTML, in English, Hindi (`/hi/…`) and
Marathi (`/mr/…`): home, `/products`, each section (`/products/<section>`), each product
(`/products/<section>/<product>`), `/packs`, each pack (`/packs/<id>`) and `/design`. Each page has its own title,
description, canonical address, hreflang links to the other languages, share-preview tags with a 1200×630 image
(`site/img/og/`), and structured data (LocalBusiness, Product with price per sq in/cm, BreadcrumbList, FAQPage,
ItemList). It also writes `sitemap.xml` with language alternates and product photos.

- Page templates live in `templates/` (index, products, packs, design). **Edit templates there, not in `site/`**,
  then run `npm run build:pages`. The hourly workflow runs it after the Sheet sync, so price and product changes
  reach the pages automatically.
- Wording for search (section text, questions, titles, descriptions) is in `scripts/seo/copy.mjs`.
  Addresses (section and product slugs) are in `site/assets/js/urls.js`.
- The language is taken from the address (`/hi`, `/mr`); the language menu opens the same page in the other language.
  Old addresses (`/products?s=…`, `/packs?p=…`) forward to the new ones in the browser.
- Search results (`/products?q=…`) are kept out of Google (robots.txt and `noindex`).
