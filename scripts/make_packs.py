"""Adds the pack tabs to Karnik_Products_v2.xlsx (run after make_products.py).

Pack items    - everything a pack can hold. New items carry an approximate price (blue, owner edits).
                Items that ARE existing products (product_id filled) take their price from the Products
                tab (rate x size), so no existing price is repeated or changed here.
Packs         - the packs, with who they are for.
Pack inputs   - the numbers each pack asks for (people, floors, flats...).
Pack contents - which items each pack holds and how the quantity is worked out.
"""
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

OUT = "/home/claude/sandoz/Karnik_Products_v2.xlsx"
A = "Arial"
H = Font(name=A, bold=True, color="FFFFFF", size=10)
REQ = PatternFill("solid", fgColor="1A1A1A"); OPT = PatternFill("solid", fgColor="5F6368")
INPUT = Font(name=A, size=10, color="0000FF"); BODY = Font(name=A, size=10)
YEL = PatternFill("solid", fgColor="FFF2CC")
B = Border(bottom=Side(style="thin", color="DDDDDD"))
TOP = Alignment(vertical="top"); WRAP = Alignment(vertical="top", wrap_text=True)

def sheet(wb, title, cols):
    if title in wb.sheetnames: del wb[title]
    ws = wb.create_sheet(title)
    for c, (h, w, req) in enumerate(cols, 1):
        x = ws.cell(row=1, column=c, value=h); x.font = H; x.fill = REQ if req else OPT
        x.alignment = Alignment(vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(c)].width = w
    ws.row_dimensions[1].height = 30; ws.freeze_panes = "B2"
    return ws

def put(ws, r, vals, wrap=(), blue=()):
    for c, v in enumerate(vals, 1):
        x = ws.cell(row=r, column=c, value=v)
        x.font = INPUT if (c in blue and v not in (None, "")) else BODY
        x.border = B; x.alignment = WRAP if c in wrap else TOP

# ------------------------------------------------------------------ items
# (id, category, en, hi, mr, unit, approx_rate, supplied, print, options, icon, product_id, variant_id, addon)
# print: logo / name / both / "" ; options: "Label=+delta; ..." (new items) or "Label@LxB; ..." (sizes for linked products)
# Linked items leave approx_rate empty: the price comes from the product's rate in the Products tab.
I = [
 # gifts & sublimation
 ("mug", "gifts", "Printed mug (11 oz)", "प्रिंटेड मग (11 oz)", "प्रिंटेड मग (11 oz)", "pc", 180, "", "both", "White=0; Magic mug (shows print when hot)=100; Colour inside=40", "mug"),
 ("bottle", "gifts", "Steel bottle (750 ml)", "स्टील बोतल (750 ml)", "स्टील बाटली (750 ml)", "pc", 350, "", "both", "Silver=0; Colour=50; Hot & cold (insulated)=250", "bottle"),
 ("tshirt-round", "gifts", "Round-neck T-shirt", "राउंड-नेक टी-शर्ट", "राउंड-नेक टी-शर्ट", "pc", 280, "", "both", "Polyester, full print=0; Cotton, logo print=70", "shirt"),
 ("tshirt-polo", "gifts", "Polo T-shirt", "पोलो टी-शर्ट", "पोलो टी-शर्ट", "pc", 450, "", "logo", "Logo print=0; Logo embroidery=80", "shirt"),
 ("cap", "gifts", "Cap", "टोपी", "टोपी", "pc", 180, "", "logo", "", "cap"),
 ("backpack", "gifts", "Laptop backpack", "लैपटॉप बैग", "लॅपटॉप बॅग", "pc", 850, "", "logo", "Standard=0; Premium=600", "bag"),
 ("tote", "gifts", "Tote bag", "टोट बैग", "टोट बॅग", "pc", 180, "", "both", "Canvas=0; Jute=60", "tote"),
 ("keychain", "gifts", "Keychain", "चाबी का छल्ला", "किचेन", "pc", 80, "", "both", "Acrylic=0; Metal=60; Printed wood=10", "key"),
 ("mousepad", "gifts", "Mouse pad", "माउस पैड", "माउस पॅड", "pc", 150, "", "both", "", "mousepad"),
 ("coasters", "gifts", "Coaster set (4)", "कोस्टर सेट (4)", "कोस्टर सेट (4)", "set", 240, "", "both", "", "coaster"),
 ("cushion", "gifts", "Photo cushion", "फोटो कुशन", "फोटो उशी", "pc", 350, "", "name", "", "cushion"),
 ("photo-frame", "gifts", "Printed photo frame", "प्रिंटेड फोटो फ़्रेम", "छापील फोटो फ्रेम", "pc", 350, "", "name", "", "frame"),
 ("welcome-card", "gifts", "Welcome / greeting card", "स्वागत / शुभकामना कार्ड", "स्वागत / शुभेच्छा कार्ड", "pc", 40, "", "both", "", "card"),
 ("calendar", "gifts", "Desk calendar", "डेस्क कैलेंडर", "डेस्क कॅलेंडर", "pc", 180, "", "logo", "", "calendar"),
 ("hamper", "gifts", "Gift box packing", "गिफ़्ट बॉक्स पैकिंग", "गिफ्ट बॉक्स पॅकिंग", "pc", 250, "", "logo", "Kraft box=0; Premium box=200", "gift"),
 ("dryfruit", "gifts", "Dry fruit box", "ड्राई फ्रूट बॉक्स", "सुका मेवा बॉक्स", "pc", 650, "yes", "logo", "250 g=0; 500 g=550", "gift"),
 # stationery
 ("diary", "stationery", "Diary (A5)", "डायरी (A5)", "डायरी (A5)", "pc", 250, "", "both", "Standard=0; Leather finish=200", "diary"),
 ("folder", "stationery", "Folder", "फ़ोल्डर", "फोल्डर", "pc", 60, "", "logo", "", "folder"),
 ("pen", "stationery", "Pen", "पेन", "पेन", "pc", 40, "", "logo", "Plastic=0; Metal=80", "pen"),
 ("visiting-cards", "stationery", "Visiting cards (box of 100)", "विज़िटिंग कार्ड (100 का बॉक्स)", "व्हिजिटिंग कार्ड (100 चा बॉक्स)", "box", 400, "", "both", "Standard=0; Premium textured=300", "card"),
 ("letterhead", "stationery", "Letterheads (pack of 100)", "लेटरहेड (100 का पैक)", "लेटरहेड (100 चा पॅक)", "pack", 600, "", "logo", "", "folder"),
 # identity & name plates
 ("id-card", "identity", "ID card", "पहचान पत्र (ID कार्ड)", "ओळखपत्र (ID कार्ड)", "pc", 60, "", "both", "PVC=0; With RFID chip=90", "idcard"),
 ("lanyard", "identity", "Lanyard with card holder", "कार्ड होल्डर के साथ लैनयार्ड", "कार्ड होल्डरसह लॅनयार्ड", "pc", 70, "", "logo", "", "lanyard"),
 ("badge", "identity", "Name badge", "नाम बैज", "नाव बॅज", "pc", 90, "", "both", "Pin=0; Magnet=40", "badge"),
 ("desk-plate", "identity", "Desk name plate (acrylic)", "डेस्क नेम प्लेट (एक्रिलिक)", "डेस्क नेम प्लेट (ॲक्रेलिक)", "pc", 450, "", "name", "", "deskplate"),
 ("upi-stand", "identity", "UPI QR stand (vinyl on acrylic)", "UPI QR स्टैंड (एक्रिलिक पर विनाइल)", "UPI QR स्टँड (ॲक्रेलिकवर व्हिनाइल)", "pc", 250, "", "logo", "", "qr"),
 ("cabin-plate", "identity", "Cabin name plate (stainless steel)", "केबिन नेम प्लेट (स्टेनलेस स्टील)", "केबिन नेम प्लेट (स्टेनलेस स्टील)", "pc", None, "", "name", "250 × 75 mm@250x75; 300 × 100 mm@300x100", "nameplate", "ss-nameplate", "21-swg"),
 ("door-plate", "identity", "Room name plate (aluminium)", "रूम नेम प्लेट (एल्युमिनियम)", "खोली नेम प्लेट (ॲल्युमिनियम)", "pc", None, "", "name", "200 × 75 mm@200x75; 250 × 100 mm@250x100", "nameplate", "aluminium-nameplate", "21-swg"),
 ("flat-plate", "identity", "Flat door name plate (stainless steel)", "फ़्लैट दरवाज़ा नेम प्लेट (स्टेनलेस स्टील)", "सदनिका दरवाजा नेम प्लेट (स्टेनलेस स्टील)", "pc", None, "", "name", "250 × 100 mm@250x100; 300 × 125 mm@300x125", "nameplate", "ss-nameplate", "21-swg"),
 # signs & boards (made by Karnik Brothers)
 ("safety-sign", "signs", "Safety sign (printed, on sunboard)", "सुरक्षा साइन (सनबोर्ड पर प्रिंट)", "सुरक्षा फलक (सनबोर्डवर छपाई)", "pc", None, "", "", "A4@210x297; A3@297x420; 300 × 150 mm@300x150", "sign", "vinyl-uv", "standard", "sunboard-3mm"),
 ("glow-sign", "signs", "Glow-in-the-dark sign (exit, fire, arrows)", "अंधेरे में चमकने वाला साइन (निकास, आग, तीर)", "अंधारात चमकणारा फलक (बाहेर पडा, आग, बाण)", "pc", None, "", "", "300 × 150 mm@300x150; 200 × 100 mm@200x100; A4@210x297", "glow", "glow-in-dark-label", "standard"),
 ("evac-plan", "signs", "Evacuation plan (glow, on ACP)", "निकासी योजना (चमकने वाली, ACP पर)", "सुटका आराखडा (चमकणारा, ACP वर)", "pc", None, "", "", "A3@297x420; A2@420x594", "plan", "glow-in-dark-label", "standard", "acp-3mm"),
 ("fire-numbers", "signs", "Emergency numbers board (on ACP)", "आपातकालीन नंबर बोर्ड (ACP पर)", "आपत्कालीन क्रमांक फलक (ACP वर)", "pc", None, "", "logo", "A3@297x420; A2@420x594", "board", "vinyl-uv", "standard", "acp-3mm"),
 ("parking-sign", "signs", "Parking sign (reflective, on ACP)", "पार्किंग साइन (रिफ़्लेक्टिव, ACP पर)", "पार्किंग फलक (रिफ्लेक्टिव्ह, ACP वर)", "pc", None, "", "", "300 × 450 mm@300x450; 450 × 600 mm@450x600", "sign", "radium-print", "standard", "acp-3mm"),
 ("lift-sign", "signs", "Lift safety sticker", "लिफ़्ट सुरक्षा स्टिकर", "लिफ्ट सुरक्षा स्टिकर", "pc", None, "", "", "150 × 100 mm@150x100; 200 × 150 mm@200x150", "sign", "vinyl-uv", "standard"),
 ("forklift-sign", "signs", "Forklift route / speed sign (reflective)", "फ़ोर्कलिफ़्ट रूट / स्पीड साइन (रिफ़्लेक्टिव)", "फोर्कलिफ्ट मार्ग / वेग फलक (रिफ्लेक्टिव्ह)", "pc", None, "", "", "300 × 450 mm@300x450", "sign", "radium-print", "standard", "acp-3mm"),
 ("dock-board", "signs", "Dock number board (on ACP)", "डॉक नंबर बोर्ड (ACP पर)", "डॉक क्रमांक फलक (ACP वर)", "pc", None, "", "", "600 × 450 mm@600x450", "board", "vinyl-uv", "standard", "acp-3mm"),
 ("status-label", "signs", "Status label (metallic)", "स्टेटस लेबल (मेटैलिक)", "स्टेटस लेबल (मेटॅलिक)", "pc", None, "", "", "100 × 50 mm@100x50; 150 × 100 mm@150x100", "label", "metallic-label", "0.3-bs"),
 ("calibration-label", "signs", "Calibration label (metallic)", "कैलिब्रेशन लेबल (मेटैलिक)", "कॅलिब्रेशन लेबल (मेटॅलिक)", "pc", None, "", "", "75 × 50 mm@75x50; 100 × 50 mm@100x50", "label", "metallic-label", "0.3-bs"),
 ("equipment-plate", "signs", "Equipment nameplate (stainless steel)", "उपकरण नेमप्लेट (स्टेनलेस स्टील)", "उपकरण नेमप्लेट (स्टेनलेस स्टील)", "pc", None, "", "", "150 × 75 mm@150x75; 200 × 100 mm@200x100", "nameplate", "ss-nameplate", "21-swg"),
 ("rack-label", "signs", "Rack / bin label", "रैक / बिन लेबल", "रॅक / बिन लेबल", "pc", 25, "", "", "Printed=0; With barcode=10; Magnetic=30", "label"),
 ("directory", "signs", "Floor directory board", "फ़्लोर डायरेक्टरी बोर्ड", "मजला माहिती फलक", "pc", 3500, "", "logo", "Acrylic=0; With aluminium frame=1500", "board"),
 ("notice-board", "signs", "Notice board (glass door, lockable)", "नोटिस बोर्ड (काँच का दरवाज़ा, ताले वाला)", "सूचना फलक (काचेचा दरवाजा, कुलूपबंद)", "pc", 6500, "", "logo", "3 × 2 ft=0; 4 × 3 ft=2500", "board"),
 ("direction-board", "signs", "Direction board (departments)", "दिशा बोर्ड (विभाग)", "दिशादर्शक फलक (विभाग)", "pc", 900, "", "logo", "2 ft=0; 3 ft=400", "sign"),
 ("patient-board", "signs", "Patient information board", "मरीज़ सूचना बोर्ड", "रुग्ण माहिती फलक", "pc", 1200, "", "logo", "", "board"),
 ("timings-board", "signs", "Shop timings board", "दुकान समय बोर्ड", "दुकानाच्या वेळांचा फलक", "pc", 650, "", "logo", "", "board"),
 ("open-closed", "signs", "Open / Closed sign", "खुला / बंद साइन", "उघडे / बंद फलक", "pc", 350, "", "logo", "", "sign"),
 ("window-vinyl", "signs", "Window / glass graphics (vinyl)", "खिड़की / काँच ग्राफ़िक्स (विनाइल)", "खिडकी / काच ग्राफिक्स (व्हिनाइल)", "pc", None, "", "logo", "2 × 3 ft@610x914; 3 × 4 ft@914x1219", "window", "vinyl-eco-solvent", "standard"),
 # existing quoted products (price on request, from the Products tab)
 ("society-board", "signs", "Society name board (lit)", "सोसायटी नाम बोर्ड (रोशनी वाला)", "सोसायटी नाव फलक (प्रकाशित)", "pc", None, "", "logo", "", "led", "outdoor-led-sign", "standard"),
 ("led-sign", "signs", "Outdoor LED sign", "आउटडोर LED साइन", "आउटडोअर LED फलक", "pc", None, "", "logo", "", "led", "outdoor-led-sign", "standard"),
 ("reception-letters", "signs", "Reception logo (acrylic letters)", "रिसेप्शन लोगो (एक्रिलिक अक्षर)", "रिसेप्शन लोगो (ॲक्रेलिक अक्षरे)", "pc", None, "", "logo", "", "letters", "acrylic-cut-letters", "standard"),
 ("clip-frame", "signs", "Clip-on poster frame (A3)", "क्लिप-ऑन पोस्टर फ़्रेम (A3)", "क्लिप-ऑन पोस्टर फ्रेम (A3)", "pc", None, "", "", "", "frame", "clip-on-frame", "a3-non-led"),
 ("ppe-signs", "signs", "Danger & PPE signs", "खतरा व PPE साइन", "धोका व PPE फलक", "pc", None, "", "", "", "sign", "hazard-ppe-signs", "standard"),
 ("chemical-board", "signs", "Chemical handling board", "रसायन हैंडलिंग बोर्ड", "रसायन हाताळणी फलक", "pc", None, "", "", "", "board", "chemical-boards", "standard"),
 ("pipeline-codes", "signs", "Pipeline colour-code markers", "पाइपलाइन कलर-कोड मार्कर", "पाइपलाइन रंग-संकेत मार्कर", "pc", None, "", "", "", "pipe", "utility-color-codes", "standard"),
 ("mimic", "signs", "Process flow / mimic diagram board", "प्रोसेस फ़्लो / मिमिक डायग्राम बोर्ड", "प्रोसेस फ्लो / मिमिक आकृती फलक", "pc", None, "", "logo", "", "plan", "mimic-diagram", "standard"),
 ("safety-poster", "signs", "Safety poster", "सुरक्षा पोस्टर", "सुरक्षा पोस्टर", "pc", None, "", "", "", "sign", "safety-posters", "standard"),
 ("floor-tape", "tapes", "Floor marking tape (roll)", "फ़्लोर मार्किंग टेप (रोल)", "फ्लोअर मार्किंग टेप (रोल)", "roll", None, "", "", "", "tape", "floor-marking-tape", "standard"),
 ("zebra", "tapes", "Zebra warning tape (roll)", "ज़ेब्रा चेतावनी टेप (रोल)", "झेब्रा इशारा टेप (रोल)", "roll", None, "", "", "", "tape", "zebra-tape", "standard"),
 ("anti-skid", "tapes", "Anti-skid tape (roll)", "एंटी-स्किड टेप (रोल)", "अँटी-स्किड टेप (रोल)", "roll", None, "", "", "", "tape", "anti-skid-tape", "standard"),
 # events & awards
 ("standee", "events", "Roll-up standee (6 × 3 ft)", "रोल-अप स्टैंडी (6 × 3 ft)", "रोल-अप स्टँडी (6 × 3 ft)", "pc", 2200, "", "logo", "", "standee"),
 ("backdrop", "events", "Stage backdrop (satin print)", "स्टेज बैकड्रॉप (सैटिन प्रिंट)", "स्टेज बॅकड्रॉप (सॅटिन प्रिंट)", "pc", None, "", "logo", "", "backdrop", "satin-printing", "custom"),
 ("banner", "events", "Flex banner", "फ़्लेक्स बैनर", "फ्लेक्स बॅनर", "pc", None, "", "logo", "", "banner", "flags-banners", "flex-banner"),
 ("table-tent", "events", "Table tent card", "टेबल टेंट कार्ड", "टेबल टेंट कार्ड", "pc", 40, "", "both", "", "card"),
 ("wristband", "events", "Event wristband", "इवेंट रिस्टबैंड", "इव्हेंट रिस्टबँड", "pc", 15, "", "logo", "", "badge"),
 ("trophy", "events", "Acrylic trophy", "एक्रिलिक ट्रॉफ़ी", "ॲक्रेलिक ट्रॉफी", "pc", 650, "", "both", "Clear=0; With gold mirror=250", "trophy"),
 ("memento", "events", "Gold mirror memento plaque", "गोल्ड मिरर स्मृति चिह्न", "गोल्ड मिरर स्मृतिचिन्ह", "pc", 900, "", "both", "", "trophy"),
 ("medal", "events", "Medal with ribbon", "रिबन सहित पदक", "रिबनसह पदक", "pc", 120, "", "logo", "", "medal"),
 ("certificate", "events", "Certificate (printed)", "प्रमाणपत्र (प्रिंटेड)", "प्रमाणपत्र (छापील)", "pc", 30, "", "name", "", "certificate"),
 ("cert-frame", "events", "Certificate frame (gold)", "प्रमाणपत्र फ़्रेम (गोल्ड)", "प्रमाणपत्र फ्रेम (गोल्ड)", "pc", 350, "", "", "", "frame"),
 # safety equipment (supplied: authorised reseller)
 ("extinguisher", "supplied", "Fire extinguisher (ISI)", "अग्निशामक यंत्र (ISI)", "अग्निशामक यंत्र (ISI)", "pc", 2600, "yes", "", "ABC powder 4 kg=0; ABC powder 6 kg=700; CO₂ 4.5 kg=3900", "extinguisher"),
 ("fire-ball", "supplied", "Fire extinguisher ball", "फ़ायर एक्सटिंग्विशर बॉल", "फायर एक्स्टिंग्विशर बॉल", "pc", 2400, "yes", "", "", "fireball"),
 ("fire-blanket", "supplied", "Fire blanket", "फ़ायर ब्लैंकेट", "फायर ब्लँकेट", "pc", 1200, "yes", "", "", "blanket"),
 ("fire-bucket", "supplied", "Fire bucket set with stand (4)", "फ़ायर बकेट सेट, स्टैंड सहित (4)", "फायर बकेट संच, स्टँडसह (4)", "set", 4500, "yes", "", "", "bucket"),
 ("hooter", "supplied", "Fire alarm hooter", "फ़ायर अलार्म हूटर", "फायर अलार्म हूटर", "pc", 1800, "yes", "", "", "hooter"),
 ("emergency-light", "supplied", "Emergency light", "इमरजेंसी लाइट", "इमर्जन्सी लाइट", "pc", 1200, "yes", "", "", "light"),
 ("torch", "supplied", "Rechargeable torch", "रिचार्जेबल टॉर्च", "रिचार्जेबल टॉर्च", "pc", 650, "yes", "", "", "torch"),
 ("megaphone", "supplied", "Megaphone", "मेगाफ़ोन", "मेगाफोन", "pc", 2200, "yes", "", "", "megaphone"),
 ("walkie", "supplied", "Walkie-talkie (pair)", "वॉकी-टॉकी (जोड़ी)", "वॉकी-टॉकी (जोडी)", "pair", 6000, "yes", "", "", "radio"),
 ("cone", "supplied", "Safety cone (750 mm)", "सेफ़्टी कोन (750 mm)", "सेफ्टी कोन (750 mm)", "pc", 450, "yes", "", "", "cone"),
 ("barricade-tape", "supplied", "Barricade tape (roll)", "बैरिकेड टेप (रोल)", "बॅरिकेड टेप (रोल)", "roll", 350, "yes", "", "", "tape"),
 ("barricade", "supplied", "Portable barricade", "पोर्टेबल बैरिकेड", "पोर्टेबल बॅरिकेड", "pc", 2800, "yes", "", "Plastic=0; Steel, folding=1700", "barricade"),
 ("wheel-lock", "supplied", "Wheel lock (jammer)", "व्हील लॉक (जैमर)", "व्हील लॉक (जॅमर)", "pc", 3500, "yes", "", "", "jammer"),
 ("mirror", "supplied", "Convex blind-spot mirror", "कन्वेक्स ब्लाइंड-स्पॉट मिरर", "कॉन्व्हेक्स ब्लाइंड-स्पॉट आरसा", "pc", 3200, "yes", "", "24 inch=0; 32 inch=1800", "mirror"),
 ("stretcher", "supplied", "Folding stretcher", "फ़ोल्डिंग स्ट्रेचर", "फोल्डिंग स्ट्रेचर", "pc", 4500, "yes", "", "", "stretcher"),
 ("wheelchair", "supplied", "Folding wheelchair", "फ़ोल्डिंग व्हीलचेयर", "फोल्डिंग व्हीलचेअर", "pc", 7500, "yes", "", "", "wheelchair"),
 ("first-aid", "supplied", "First-aid kit", "प्राथमिक चिकित्सा किट", "प्रथमोपचार पेटी", "pc", 1500, "yes", "", "Small=0; Large wall box=1500", "firstaid"),
 ("spill-kit", "supplied", "Chemical spill kit", "केमिकल स्पिल किट", "रासायनिक गळती किट", "pc", 6500, "yes", "", "", "firstaid"),
 ("key-box", "supplied", "Key box (wall, lockable)", "चाबी बॉक्स (दीवार पर, ताले वाला)", "चावी पेटी (भिंतीवर, कुलूपबंद)", "pc", 1800, "yes", "", "", "box"),
 ("letter-box", "supplied", "Letter box (per flat)", "लेटर बॉक्स (प्रति फ़्लैट)", "पत्रपेटी (प्रति सदनिका)", "pc", 900, "yes", "name", "", "box"),
 ("cabinet", "supplied", "Steel storage cabinet", "स्टील स्टोरेज कैबिनेट", "स्टील साठवण कपाट", "pc", 14000, "yes", "", "", "cabinet"),
 ("drum", "supplied", "Plastic drum (200 L)", "प्लास्टिक ड्रम (200 L)", "प्लास्टिक ड्रम (200 L)", "pc", 2500, "yes", "", "", "drum"),
 ("helmet", "supplied", "Safety helmet", "सेफ़्टी हेलमेट", "सेफ्टी हेल्मेट", "pc", 350, "yes", "logo", "", "helmet"),
 ("vest", "supplied", "Reflective safety jacket", "रिफ़्लेक्टिव सेफ़्टी जैकेट", "रिफ्लेक्टिव्ह सेफ्टी जॅकेट", "pc", 250, "yes", "logo", "", "vest"),
 ("whiteboard", "supplied", "Whiteboard (4 × 3 ft)", "व्हाइटबोर्ड (4 × 3 ft)", "व्हाइटबोर्ड (4 × 3 ft)", "pc", 2500, "yes", "", "", "board"),
]

# ------------------------------------------------------------------ packs
# (id, en, hi, mr, for_en, for_hi, for_mr, line_en, line_hi, line_mr, names_en, names_hi, names_mr, icons, colour)
P = [
 ("company-starter", "Company starter pack", "कंपनी स्टार्टर पैक", "कंपनी स्टार्टर पॅक",
  "New companies and new teams", "नई कंपनियों और नई टीमों के लिए", "नवीन कंपन्या व नवीन टीमसाठी",
  "Everything each person needs on day one: branded mug, bottle, shirt, bag, diary, ID card, visiting cards and cabin name plates.",
  "हर व्यक्ति के लिए पहले दिन की हर चीज़: ब्रांडेड मग, बोतल, शर्ट, बैग, डायरी, ID कार्ड, विज़िटिंग कार्ड और केबिन नेम प्लेट।",
  "प्रत्येक व्यक्तीसाठी पहिल्या दिवसाचे सर्व: ब्रँडेड मग, बाटली, शर्ट, बॅग, डायरी, ID कार्ड, व्हिजिटिंग कार्ड व केबिन नेम प्लेट.",
  "Employee names", "कर्मचारियों के नाम", "कर्मचाऱ्यांची नावे", "mug;idcard;bag", "#1f4e9c"),
 ("office-relocation", "Office relocation pack", "ऑफ़िस शिफ़्टिंग पैक", "ऑफिस स्थलांतर पॅक",
  "Moving into a new office building", "नई ऑफ़िस बिल्डिंग में जाने पर", "नवीन ऑफिस इमारतीत जाताना",
  "Safety signs, evacuation plans, room name plates, ID cards, and branded mugs and shirts for the new office.",
  "नए ऑफ़िस के लिए सुरक्षा साइन, निकासी योजना, रूम नेम प्लेट, ID कार्ड और ब्रांडेड मग व शर्ट।",
  "नवीन ऑफिससाठी सुरक्षा फलक, सुटका आराखडा, खोली नेम प्लेट, ID कार्ड आणि ब्रँडेड मग व शर्ट.",
  "Employee names", "कर्मचारियों के नाम", "कर्मचाऱ्यांची नावे", "plan;nameplate;extinguisher", "#c4161c"),
 ("society-starter", "Society starter pack", "सोसायटी स्टार्टर पैक", "सोसायटी स्टार्टर पॅक",
  "Builders: a welcome basket for every family", "बिल्डर: हर परिवार के लिए स्वागत टोकरी", "बिल्डर: प्रत्येक कुटुंबासाठी स्वागत भेट",
  "For every flat: family-name mugs, keychains with your logo and door name plates. For the society: name board, notice boards and safety signs.",
  "हर फ़्लैट के लिए: परिवार के नाम वाले मग, आपके लोगो वाले की-चेन और दरवाज़े की नेम प्लेट। सोसायटी के लिए: नाम बोर्ड, नोटिस बोर्ड और सुरक्षा साइन।",
  "प्रत्येक सदनिकेसाठी: कुटुंबाच्या नावाचे मग, तुमच्या लोगोचे किचेन व दरवाजाची नेम प्लेट. सोसायटीसाठी: नाव फलक, सूचना फलक व सुरक्षा फलक.",
  "Family names", "परिवारों के नाम", "कुटुंबांची नावे", "mug;key;nameplate", "#1e7a3c"),
 ("society-safety", "Society safety essentials", "सोसायटी सुरक्षा ज़रूरी सामान", "सोसायटी सुरक्षा आवश्यक साहित्य",
  "Builders and housing societies", "बिल्डर और हाउसिंग सोसायटी", "बिल्डर व गृहनिर्माण सोसायटी",
  "Fire extinguishers, emergency lights, stretcher and wheelchair, cones, barricades, mirrors, evacuation plans and safety signs, worked out for your wings and floors.",
  "आपकी विंग और मंज़िलों के हिसाब से अग्निशामक, इमरजेंसी लाइट, स्ट्रेचर व व्हीलचेयर, कोन, बैरिकेड, मिरर, निकासी योजना और सुरक्षा साइन।",
  "तुमच्या विंग व मजल्यांनुसार अग्निशामक, इमर्जन्सी लाइट, स्ट्रेचर व व्हीलचेअर, कोन, बॅरिकेड, आरसे, सुटका आराखडा व सुरक्षा फलक.",
  "", "", "", "extinguisher;cone;wheelchair", "#d35400"),
 ("new-employee", "New employee welcome kit", "नए कर्मचारी का स्वागत किट", "नवीन कर्मचारी स्वागत किट",
  "HR teams, for every new joiner", "HR टीम, हर नए कर्मचारी के लिए", "HR टीम, प्रत्येक नवीन कर्मचाऱ्यासाठी",
  "A smaller kit for each new joiner: mug, bottle, T-shirt, diary, ID card and visiting cards. Easy to reorder every month.",
  "हर नए कर्मचारी के लिए छोटा किट: मग, बोतल, टी-शर्ट, डायरी, ID कार्ड और विज़िटिंग कार्ड। हर महीने आसानी से दोबारा मँगाएँ।",
  "प्रत्येक नवीन कर्मचाऱ्यासाठी छोटा किट: मग, बाटली, टी-शर्ट, डायरी, ID कार्ड व व्हिजिटिंग कार्ड. दर महिन्याला सहज पुन्हा मागवा.",
  "Employee names", "कर्मचारियों के नाम", "कर्मचाऱ्यांची नावे", "idcard;shirt;diary", "#6a3fa0"),
 ("plant-gmp", "Plant & GMP compliance pack", "प्लांट व GMP अनुपालन पैक", "प्लांट व GMP अनुपालन पॅक",
  "Pharma and manufacturing plants", "फ़ार्मा और मैन्युफ़ैक्चरिंग प्लांट", "फार्मा व उत्पादन प्लांट",
  "Equipment nameplates, status and calibration labels, pipeline colour codes, floor marking, PPE and chemical boards, and safety equipment.",
  "उपकरण नेमप्लेट, स्टेटस व कैलिब्रेशन लेबल, पाइपलाइन कलर कोड, फ़्लोर मार्किंग, PPE व रसायन बोर्ड और सुरक्षा उपकरण।",
  "उपकरण नेमप्लेट, स्टेटस व कॅलिब्रेशन लेबल, पाइपलाइन रंग संकेत, फ्लोअर मार्किंग, PPE व रसायन फलक आणि सुरक्षा साधने.",
  "", "", "", "label;pipe;tape", "#0b7285"),
 ("warehouse", "Warehouse pack", "वेयरहाउस पैक", "वेअरहाउस पॅक",
  "Warehouses and stores", "वेयरहाउस और स्टोर", "वेअरहाउस व स्टोअर",
  "Floor and zebra tape, rack and bin labels, forklift and dock signs, blind-spot mirrors and safety wear.",
  "फ़्लोर व ज़ेब्रा टेप, रैक व बिन लेबल, फ़ोर्कलिफ़्ट व डॉक साइन, ब्लाइंड-स्पॉट मिरर और सुरक्षा पोशाक।",
  "फ्लोअर व झेब्रा टेप, रॅक व बिन लेबल, फोर्कलिफ्ट व डॉक फलक, ब्लाइंड-स्पॉट आरसे आणि सुरक्षा पोशाख.",
  "", "", "", "tape;mirror;helmet", "#b8860b"),
 ("shop-opening", "Shop & showroom opening pack", "दुकान व शोरूम उद्घाटन पैक", "दुकान व शोरूम उद्घाटन पॅक",
  "New shops, showrooms and offices", "नए दुकान, शोरूम और ऑफ़िस", "नवीन दुकाने, शोरूम व ऑफिस",
  "Lit sign, timings board, UPI stand, window graphics, staff ID cards and shirts.",
  "रोशनी वाला साइन, समय बोर्ड, UPI स्टैंड, खिड़की ग्राफ़िक्स, स्टाफ़ ID कार्ड और शर्ट।",
  "प्रकाशित फलक, वेळांचा फलक, UPI स्टँड, खिडकी ग्राफिक्स, कर्मचारी ID कार्ड व शर्ट.",
  "Staff names", "स्टाफ़ के नाम", "कर्मचाऱ्यांची नावे", "led;qr;window", "#c2185b"),
 ("clinic", "Hospital & clinic pack", "अस्पताल व क्लिनिक पैक", "रुग्णालय व क्लिनिक पॅक",
  "Hospitals, clinics and labs", "अस्पताल, क्लिनिक और लैब", "रुग्णालये, क्लिनिक व लॅब",
  "Room and department signs, direction boards, patient information, evacuation plans and glow exit signs.",
  "कमरे व विभाग के साइन, दिशा बोर्ड, मरीज़ सूचना, निकासी योजना और चमकने वाले निकास साइन।",
  "खोली व विभाग फलक, दिशादर्शक फलक, रुग्ण माहिती, सुटका आराखडा व चमकणारे बाहेर पडण्याचे फलक.",
  "Staff names", "स्टाफ़ के नाम", "कर्मचाऱ्यांची नावे", "nameplate;wheelchair;firstaid", "#00897b"),
 ("event", "Event & conference pack", "इवेंट व कॉन्फ़्रेंस पैक", "इव्हेंट व कॉन्फरन्स पॅक",
  "Conferences, launches and annual days", "कॉन्फ़्रेंस, लॉन्च और वार्षिक दिवस", "कॉन्फरन्स, लाँच व वार्षिक दिवस",
  "Badges with lanyards, delegate bags and diaries, standees, stage backdrop, banners and mementos.",
  "लैनयार्ड सहित बैज, डेलीगेट बैग व डायरी, स्टैंडी, स्टेज बैकड्रॉप, बैनर और स्मृति चिह्न।",
  "लॅनयार्डसह बॅज, प्रतिनिधी बॅग व डायरी, स्टँडी, स्टेज बॅकड्रॉप, बॅनर व स्मृतिचिन्हे.",
  "Guest names", "मेहमानों के नाम", "पाहुण्यांची नावे", "badge;standee;tote", "#283593"),
 ("festival", "Festival gifting pack", "त्योहार उपहार पैक", "सण भेटवस्तू पॅक",
  "Diwali, New Year and other festivals", "दिवाली, नया साल और अन्य त्योहार", "दिवाळी, नवीन वर्ष व इतर सण",
  "Branded gift boxes for staff and clients: dry fruits, mugs, calendars and greeting cards.",
  "स्टाफ़ और ग्राहकों के लिए ब्रांडेड गिफ़्ट बॉक्स: ड्राई फ्रूट, मग, कैलेंडर और शुभकामना कार्ड।",
  "कर्मचारी व ग्राहकांसाठी ब्रँडेड गिफ्ट बॉक्स: सुका मेवा, मग, कॅलेंडर व शुभेच्छा कार्ड.",
  "Names", "नाम", "नावे", "gift;mug;calendar", "#e65100"),
 ("awards", "Awards & recognition pack", "पुरस्कार व सम्मान पैक", "पुरस्कार व सन्मान पॅक",
  "Annual awards and long-service days", "वार्षिक पुरस्कार और लंबी सेवा सम्मान", "वार्षिक पुरस्कार व दीर्घ सेवा सन्मान",
  "Acrylic trophies, gold mirror plaques, medals, certificates and frames.",
  "एक्रिलिक ट्रॉफ़ी, गोल्ड मिरर प्लाक, पदक, प्रमाणपत्र और फ़्रेम।",
  "ॲक्रेलिक ट्रॉफी, गोल्ड मिरर प्लाक, पदके, प्रमाणपत्रे व फ्रेम.",
  "Award winner names", "पुरस्कार विजेताओं के नाम", "पुरस्कार विजेत्यांची नावे", "trophy;medal;certificate", "#8d6e00"),
]

INPUTS = {
 "people": ("People", "लोग", "व्यक्ती"), "cabins": ("Cabins", "केबिन", "केबिन"), "floors": ("Floors", "मंज़िलें", "मजले"),
 "rooms": ("Rooms", "कमरे", "खोल्या"), "exits": ("Exits", "निकास", "बाहेर पडण्याचे मार्ग"),
 "flats": ("Flats (families)", "फ़्लैट (परिवार)", "सदनिका (कुटुंबे)"), "wings": ("Wings", "विंग", "विंग"),
 "wingfloors": ("Floors in each wing", "हर विंग में मंज़िलें", "प्रत्येक विंगमधील मजले"),
 "parking": ("Parking levels", "पार्किंग लेवल", "पार्किंग स्तर"), "lifts": ("Lifts", "लिफ़्ट", "लिफ्ट"),
 "joiners": ("New employees", "नए कर्मचारी", "नवीन कर्मचारी"), "equipment": ("Machines / equipment", "मशीनें / उपकरण", "मशीन / उपकरणे"),
 "pipelines": ("Pipelines", "पाइपलाइन", "पाइपलाइन"), "racks": ("Racks", "रैक", "रॅक"), "aisles": ("Aisles", "गलियारे", "मार्गिका"),
 "docks": ("Loading docks", "लोडिंग डॉक", "लोडिंग डॉक"), "forklifts": ("Forklifts", "फ़ोर्कलिफ़्ट", "फोर्कलिफ्ट"),
 "staff": ("Staff", "स्टाफ़", "कर्मचारी"), "counters": ("Billing counters", "बिलिंग काउंटर", "बिलिंग काउंटर"),
 "guests": ("Guests", "मेहमान", "पाहुणे"), "speakers": ("Speakers & VIPs", "वक्ता व VIP", "वक्ते व VIP"),
 "awardees": ("Award winners", "पुरस्कार विजेता", "पुरस्कार विजेते"), "participants": ("Participants", "प्रतिभागी", "सहभागी"),
}
PIN = {  # pack -> [(input, default)]; the first input is the one the names list fills
 "company-starter": [("people", 25), ("cabins", 5)],
 "office-relocation": [("people", 50), ("floors", 2), ("rooms", 10), ("exits", 4)],
 "society-starter": [("flats", 100), ("wings", 2)],
 "society-safety": [("wings", 2), ("wingfloors", 12), ("parking", 2), ("lifts", 2)],
 "new-employee": [("joiners", 5)],
 "plant-gmp": [("equipment", 40), ("rooms", 15), ("pipelines", 20), ("floors", 2)],
 "warehouse": [("racks", 50), ("aisles", 10), ("docks", 4), ("forklifts", 2)],
 "shop-opening": [("staff", 5), ("counters", 1)],
 "clinic": [("staff", 10), ("rooms", 10), ("floors", 1)],
 "event": [("guests", 200), ("speakers", 5)],
 "festival": [("people", 50)],
 "awards": [("awardees", 20), ("participants", 100)],
}

# Contents: (item, rule, on, default option (blank = first), print)
# rule: per:<input>[*<input>]:<n>  = n x input(s);  every:<input>:<k> = 1 for every k (rounded up);  fixed:<n>
C = {
 "company-starter": [("mug", "per:people:1", 1, "", "both"), ("bottle", "per:people:1", 1, "", "logo"), ("tshirt-polo", "per:people:1", 1, "", "logo"),
   ("backpack", "per:people:1", 1, "", "logo"), ("diary", "per:people:1", 1, "", "both"), ("pen", "per:people:1", 1, "", "logo"),
   ("folder", "per:people:1", 0, "", "logo"), ("visiting-cards", "per:people:1", 1, "", "both"), ("id-card", "per:people:1", 1, "", "both"),
   ("lanyard", "per:people:1", 1, "", "logo"), ("keychain", "per:people:1", 0, "", "logo"), ("cabin-plate", "per:cabins:1", 1, "", "name"),
   ("desk-plate", "per:people:1", 0, "", "name"), ("upi-stand", "fixed:1", 1, "", "logo"), ("mousepad", "per:people:1", 0, "", "logo"),
   ("welcome-card", "per:people:1", 1, "", "both"), ("hamper", "per:people:1", 0, "", "logo"), ("calendar", "per:people:1", 0, "", "logo")],
 "office-relocation": [("glow-sign", "per:exits:2", 1, "", ""), ("safety-sign", "per:floors:6", 1, "", ""), ("evac-plan", "per:floors:2", 1, "", ""),
   ("fire-numbers", "per:floors:1", 1, "", "logo"), ("door-plate", "per:rooms:1", 1, "", "name"), ("directory", "fixed:1", 1, "", "logo"),
   ("reception-letters", "fixed:1", 1, "", "logo"), ("id-card", "per:people:1", 1, "", "both"), ("lanyard", "per:people:1", 1, "", "logo"),
   ("mug", "per:people:1", 1, "", "logo"), ("tshirt-round", "per:people:1", 1, "", "logo"), ("extinguisher", "per:floors:2", 1, "", ""),
   ("emergency-light", "per:exits:1", 1, "", ""), ("first-aid", "per:floors:1", 1, "", ""), ("clip-frame", "per:floors:1", 0, "", ""),
   ("window-vinyl", "fixed:2", 0, "", "logo"), ("whiteboard", "per:floors:1", 0, "", "")],
 "society-starter": [("mug", "per:flats:2", 1, "", "name"), ("keychain", "per:flats:2", 1, "", "logo"), ("flat-plate", "per:flats:1", 1, "", "name"),
   ("welcome-card", "per:flats:1", 1, "", "both"), ("hamper", "per:flats:1", 1, "", "logo"), ("photo-frame", "per:flats:1", 0, "", "name"),
   ("cushion", "per:flats:1", 0, "", "name"), ("tote", "per:flats:1", 0, "", "logo"), ("calendar", "per:flats:1", 0, "", "logo"),
   ("letter-box", "per:flats:1", 0, "", "name"), ("society-board", "fixed:1", 1, "", "logo"), ("notice-board", "per:wings:1", 1, "", "logo"),
   ("safety-sign", "per:wings:4", 1, "", ""), ("glow-sign", "per:wings:4", 0, "", ""), ("parking-sign", "per:wings:2", 0, "", "")],
 "society-safety": [("extinguisher", "per:wings*wingfloors:1", 1, "", ""), ("fire-ball", "per:wings:2", 1, "", ""), ("fire-blanket", "per:wings:1", 1, "", ""),
   ("fire-bucket", "per:parking:1", 1, "", ""), ("hooter", "per:wings:1", 1, "", ""), ("emergency-light", "per:wings*wingfloors:1", 1, "", ""),
   ("torch", "per:wings:2", 1, "", ""), ("megaphone", "fixed:1", 1, "", ""), ("walkie", "per:wings:1", 1, "", ""),
   ("stretcher", "per:wings:1", 1, "", ""), ("wheelchair", "per:wings:1", 1, "", ""), ("first-aid", "per:wings:1", 1, "", ""),
   ("cone", "per:parking:6", 1, "", ""), ("barricade-tape", "per:wings:2", 1, "", ""), ("barricade", "per:parking:4", 1, "", ""),
   ("wheel-lock", "per:parking:2", 1, "", ""), ("mirror", "per:parking:2", 1, "", ""), ("evac-plan", "per:wings*wingfloors:1", 1, "", ""),
   ("glow-sign", "per:wings*wingfloors:2", 1, "", ""), ("safety-sign", "per:wings:6", 1, "", ""), ("lift-sign", "per:lifts:2", 1, "", ""),
   ("parking-sign", "per:parking:6", 1, "", ""), ("fire-numbers", "per:wings:1", 1, "", "logo"), ("notice-board", "per:wings:1", 1, "", "logo"),
   ("key-box", "fixed:1", 1, "", ""), ("cabinet", "fixed:1", 1, "", ""), ("drum", "fixed:2", 0, "", "")],
 "new-employee": [("mug", "per:joiners:1", 1, "", "both"), ("bottle", "per:joiners:1", 1, "", "logo"), ("tshirt-polo", "per:joiners:1", 1, "", "logo"),
   ("diary", "per:joiners:1", 1, "", "both"), ("pen", "per:joiners:1", 1, "", "logo"), ("id-card", "per:joiners:1", 1, "", "both"),
   ("lanyard", "per:joiners:1", 1, "", "logo"), ("visiting-cards", "per:joiners:1", 1, "", "both"), ("keychain", "per:joiners:1", 0, "", "logo"),
   ("welcome-card", "per:joiners:1", 1, "", "both"), ("hamper", "per:joiners:1", 1, "", "logo"), ("backpack", "per:joiners:1", 0, "", "logo"),
   ("desk-plate", "per:joiners:1", 0, "", "name")],
 "plant-gmp": [("equipment-plate", "per:equipment:1", 1, "", ""), ("status-label", "per:equipment:2", 1, "", ""), ("calibration-label", "per:equipment:1", 1, "", ""),
   ("pipeline-codes", "per:pipelines:2", 1, "", ""), ("door-plate", "per:rooms:1", 1, "", "name"), ("ppe-signs", "per:rooms:1", 1, "", ""),
   ("chemical-board", "per:floors:2", 1, "", ""), ("safety-sign", "per:floors:6", 1, "", ""), ("floor-tape", "per:floors:4", 1, "", ""),
   ("zebra", "per:floors:2", 1, "", ""), ("anti-skid", "per:floors:1", 0, "", ""), ("evac-plan", "per:floors:2", 1, "", ""),
   ("glow-sign", "per:floors:6", 1, "", ""), ("mimic", "fixed:1", 0, "", "logo"), ("spill-kit", "per:floors:1", 1, "", ""),
   ("first-aid", "per:floors:1", 1, "", ""), ("extinguisher", "per:floors:4", 1, "", ""), ("safety-poster", "per:floors:4", 0, "", ""),
   ("helmet", "per:floors:10", 0, "", "logo")],
 "warehouse": [("rack-label", "per:racks:6", 1, "", ""), ("floor-tape", "per:aisles:2", 1, "", ""), ("zebra", "per:aisles:1", 1, "", ""),
   ("anti-skid", "per:docks:1", 1, "", ""), ("forklift-sign", "per:aisles:1", 1, "", ""), ("dock-board", "per:docks:1", 1, "", ""),
   ("mirror", "every:aisles:3", 1, "", ""), ("cone", "per:docks:2", 1, "", ""), ("vest", "per:forklifts:2", 1, "", "logo"),
   ("helmet", "per:forklifts:2", 1, "", "logo"), ("safety-sign", "per:aisles:1", 1, "", ""), ("glow-sign", "per:aisles:1", 1, "", ""),
   ("extinguisher", "every:racks:10", 1, "", ""), ("emergency-light", "per:docks:1", 1, "", ""), ("first-aid", "fixed:1", 1, "", ""),
   ("barricade", "per:docks:1", 0, "", "")],
 "shop-opening": [("led-sign", "fixed:1", 1, "", "logo"), ("timings-board", "fixed:1", 1, "", "logo"), ("open-closed", "fixed:1", 1, "", "logo"),
   ("upi-stand", "per:counters:1", 1, "", "logo"), ("window-vinyl", "fixed:2", 1, "", "logo"), ("id-card", "per:staff:1", 1, "", "both"),
   ("tshirt-polo", "per:staff:1", 1, "", "logo"), ("cap", "per:staff:1", 0, "", "logo"), ("visiting-cards", "per:staff:1", 1, "", "both"),
   ("reception-letters", "fixed:1", 0, "", "logo"), ("clip-frame", "fixed:2", 1, "", ""), ("standee", "fixed:1", 1, "", "logo"),
   ("tote", "fixed:100", 0, "", "logo"), ("keychain", "fixed:100", 0, "", "logo"), ("extinguisher", "fixed:1", 1, "", "")],
 "clinic": [("door-plate", "per:rooms:1", 1, "", "name"), ("direction-board", "per:floors:2", 1, "", "logo"), ("patient-board", "per:floors:1", 1, "", "logo"),
   ("directory", "fixed:1", 1, "", "logo"), ("glow-sign", "per:floors:4", 1, "", ""), ("evac-plan", "per:floors:1", 1, "", ""),
   ("fire-numbers", "per:floors:1", 1, "", "logo"), ("safety-sign", "per:floors:4", 1, "", ""), ("id-card", "per:staff:1", 1, "", "both"),
   ("lanyard", "per:staff:1", 1, "", "logo"), ("desk-plate", "per:staff:1", 0, "", "name"), ("extinguisher", "per:floors:2", 1, "", ""),
   ("wheelchair", "fixed:1", 1, "", ""), ("stretcher", "fixed:1", 1, "", ""), ("first-aid", "per:floors:1", 1, "", ""),
   ("emergency-light", "per:floors:2", 1, "", ""), ("upi-stand", "fixed:1", 1, "", "logo")],
 "event": [("id-card", "per:guests:1", 1, "", "both"), ("lanyard", "per:guests:1", 1, "", "logo"), ("wristband", "per:guests:1", 0, "", "logo"),
   ("tote", "per:guests:1", 1, "", "logo"), ("diary", "per:guests:1", 1, "", "logo"), ("pen", "per:guests:1", 1, "", "logo"),
   ("bottle", "per:guests:1", 0, "", "logo"), ("standee", "fixed:4", 1, "", "logo"), ("backdrop", "fixed:1", 1, "", "logo"),
   ("banner", "fixed:2", 1, "", "logo"), ("table-tent", "per:speakers:1", 1, "", "name"), ("memento", "per:speakers:1", 1, "", "both"),
   ("certificate", "per:guests:1", 0, "", "name"), ("mug", "per:guests:1", 0, "", "logo"), ("tshirt-round", "per:guests:1", 0, "", "logo")],
 "festival": [("hamper", "per:people:1", 1, "", "logo"), ("dryfruit", "per:people:1", 1, "", "logo"), ("mug", "per:people:1", 1, "", "both"),
   ("calendar", "per:people:1", 1, "", "logo"), ("welcome-card", "per:people:1", 1, "", "both"), ("bottle", "per:people:1", 0, "", "logo"),
   ("diary", "per:people:1", 0, "", "logo"), ("keychain", "per:people:1", 0, "", "logo"), ("coasters", "per:people:1", 0, "", "logo"),
   ("cushion", "per:people:1", 0, "", "name")],
 "awards": [("trophy", "per:awardees:1", 1, "", "both"), ("memento", "per:awardees:1", 0, "", "both"), ("medal", "per:awardees:1", 0, "", "logo"),
   ("certificate", "per:participants:1", 1, "", "name"), ("cert-frame", "per:awardees:1", 1, "", ""), ("backdrop", "fixed:1", 0, "", "logo"),
   ("standee", "fixed:2", 0, "", "logo")],
}

# ------------------------------------------------------------------ checks
ids = {i[0] for i in I}
for pid, rows in C.items():
    for it, rule, *_ in rows: assert it in ids, (pid, it)
    names = [k for k, _ in PIN[pid]]
    for it, rule, *_ in rows:
        kind = rule.split(":")
        if kind[0] in ("per", "every"):
            for k in kind[1].split("*"): assert k in names, (pid, it, rule)

# ------------------------------------------------------------------ write
wb = openpyxl.load_workbook(OUT)
ws = sheet(wb, "Pack items", [("item_id", 18, 1), ("category", 11, 1), ("item_name", 38, 1), ("unit", 7, 1), ("approx_rate_inr", 11, 0),
    ("supplied", 9, 0), ("print", 8, 0), ("options", 52, 0), ("product_id", 20, 0), ("variant_id", 11, 0), ("addon_option", 13, 0),
    ("hsn", 8, 0), ("gst_pct", 8, 0), ("icon", 11, 0), ("photo", 16, 0), ("active", 7, 1), ("item_name_hi", 34, 0), ("item_name_mr", 34, 0)])
for r, row in enumerate(I, 2):
    iid, cat, en, hi, mr, unit, rate, sup, pr, opts, icon, *link = row + ("",) * (14 - len(row))
    pid, vid, addon = (list(link) + ["", "", ""])[:3]
    put(ws, r, [iid, cat, en, unit, rate, sup, pr, opts, pid or None, vid or None, addon or None, None, None, icon, None, "yes", hi, mr],
        wrap=(8,), blue=(5, 8))
    if not pid:  # new items: HSN / GST to confirm with the CA
        for c in (12, 13): ws.cell(row=r, column=c).fill = YEL
dv = DataValidation(type="list", formula1='"gifts,stationery,identity,signs,tapes,events,supplied"', allow_blank=False); ws.add_data_validation(dv); dv.add("B2:B500")
dv = DataValidation(type="list", formula1='"logo,name,both"', allow_blank=True); ws.add_data_validation(dv); dv.add("G2:G500")
dv = DataValidation(type="list", formula1='"yes,no"', allow_blank=True); ws.add_data_validation(dv); dv.add("F2:F500"); dv.add("P2:P500")

ws = sheet(wb, "Packs", [("pack_id", 18, 1), ("order", 6, 1), ("pack_name", 30, 1), ("for_whom", 34, 0), ("description", 60, 0),
    ("names_label", 20, 0), ("cover_icons", 24, 0), ("colour", 9, 0), ("photo", 16, 0), ("active", 7, 1),
    ("pack_name_hi", 28, 0), ("pack_name_mr", 28, 0), ("for_whom_hi", 30, 0), ("for_whom_mr", 30, 0),
    ("description_hi", 60, 0), ("description_mr", 60, 0), ("names_label_hi", 20, 0), ("names_label_mr", 20, 0)])
for r, (pid, en, hi, mr, fen, fhi, fmr, len_, lhi, lmr, nen, nhi, nmr, icons, col) in enumerate(P, 2):
    put(ws, r, [pid, r - 1, en, fen, len_, nen or None, icons, col, None, "yes", hi, mr, fhi, fmr, lhi, lmr, nhi or None, nmr or None], wrap=(5, 15, 16))

ws = sheet(wb, "Pack inputs", [("pack_id", 18, 1), ("input_id", 13, 1), ("label", 24, 1), ("default", 8, 1), ("label_hi", 24, 0), ("label_mr", 24, 0)])
r = 2
for pid, lst in PIN.items():
    for k, d in lst:
        put(ws, r, [pid, k, INPUTS[k][0], d, INPUTS[k][1], INPUTS[k][2]], blue=(4,)); r += 1

ws = sheet(wb, "Pack contents", [("pack_id", 18, 1), ("item_id", 18, 1), ("quantity_rule", 24, 1), ("included", 9, 1), ("default_option", 24, 0), ("print", 8, 0)])
r = 2
for pid, rows in C.items():
    for it, rule, on, opt, pr in rows:
        put(ws, r, [pid, it, rule, "yes" if on else "no", opt or None, pr or None], blue=(3, 4)); r += 1
dv = DataValidation(type="list", formula1='"yes,no"', allow_blank=False); ws.add_data_validation(dv); dv.add("D2:D1000")

# ------------------------------------------------------------------ notes in "How to edit"
hw = wb["How to edit"]
start = hw.max_row + 2
notes = [
 ("Packs (Pack items, Packs, Pack inputs, Pack contents tabs)", True),
 ("- Pack items: everything a pack can hold. approx_rate_inr (blue) is an approximate price per unit; edit freely.", False),
 ("- Items with a product_id are your existing products: their price comes from the Products tab (rate x size from options), plus addon_option (e.g. sunboard, ACP) from the Options tab. Leave approx_rate_inr empty for these.", False),
 ("- options: 'Label=extra rupees; Label=extra rupees' for new items, or 'Label@LxB' (size in mm) for product items. The first option is the default.", False),
 ("- supplied = yes: bought-in items we resell as authorised resellers. print = logo / name / both: what can be printed on it.", False),
 ("- Yellow HSN / GST cells on new items: to confirm with the CA. Until filled, the website shows 'GST extra, as applicable'.", False),
 ("- Pack inputs: the numbers each pack asks for, with the starting value. The first input is what the names list counts.", False),
 ("- Pack contents quantity_rule: per:people:1 = 1 for each person; per:wings*wingfloors:1 = 1 for each floor of each wing; every:racks:10 = 1 for every 10 racks (rounded up); fixed:2 = always 2.", False),
 ("- included = no: listed in the pack but switched off until the buyer adds it. Larger quantities get discounts on quoted prices (shown on the website).", False),
]
for i, (t, bold) in enumerate(notes):
    c = hw.cell(row=start + i, column=1, value=t); c.font = Font(name=A, size=10, bold=bold); c.alignment = Alignment(wrap_text=True)

wb.save(OUT)
print("packs", len(P), "items", len(I), "contents", sum(len(v) for v in C.values()))
