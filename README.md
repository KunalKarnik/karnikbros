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

- One row per **product + material**. Rows with the same `product_id` form one catalogue item.
- `active` = `no` hides a row without deleting it.
- `designer` = `yes` shows **Design this plate**. `no` shows **Enquire**.
- `mock_unit_inr` is the example price for **one plate** at the sample size. Leave it blank for "Price on request".
- `colours` lists the allowed text/fill colours for that material (names from the **Lists** tab).
- `thickness_options_mm` lists the stock thicknesses, for example `0.5;0.8;1;1.5;2`.
- The **Options** tab holds the add-on prices (2 or 4 holes, adhesive, each extra colour).
- The **Settings** tab holds the pricing factor (0.35), the price quantity (1), the custom-quote size limit (600 mm) and the GST note.
- The Hindi/Marathi columns are **drafts for owner review**. A blank cell shows English.

**Pricing rule (indicative):** sample price × (0.35 + 0.65 × area ÷ sample area) × thickness ÷ sample thickness, plus the hole/adhesive add-on and ₹ per extra colour. A quantity above 1, or a plate over 600 × 600 mm, shows "Request a quote for bulk orders" or "custom quote".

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
