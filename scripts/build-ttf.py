#!/usr/bin/env python3
"""Builds the TrueType fonts used by the CorelDRAW production artwork (PDF + SVG export).

Run once (or when fonts change):  python3 scripts/build-ttf.py
Needs: pip install fonttools  (and network access to raw.githubusercontent.com)

Output: site/assets/ttf/
  <face>-latin.ttf  Latin subset, embedded in the PDF so English wording stays editable text
  <face>-deva.ttf   Latin + Devanagari with all OpenType features, used in the browser
                    (HarfBuzz) to turn Hindi/Marathi wording into curves
  fonts.json        manifest: file names, PostScript names and Windows family names
The faces match the weights the designer draws with (see site/assets/fonts/designer-fonts.css).
"""
import io, json, os, urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

GF = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
OUT = os.path.join(os.path.dirname(__file__), "..", "site", "assets", "ttf")
os.makedirs(OUT, exist_ok=True)
_cache = {}

def fetch(path):
    if path not in _cache:
        with urllib.request.urlopen(GF + path) as r:
            _cache[path] = r.read()
    return TTFont(io.BytesIO(_cache[path]))

def instance(path, wght, family, style):
    f = fetch(path)
    axes = {"wght": wght}
    if "wdth" in f["fvar"].axes[0].axisTag or any(a.axisTag == "wdth" for a in f["fvar"].axes):
        axes["wdth"] = 100
    f = instancer.instantiateVariableFont(f, axes)
    set_names(f, family, style)
    return f

def set_names(f, family, style):
    """Static-font naming, as the separate files from Google Fonts / IBM install on Windows."""
    ribbi = style in ("Regular", "Bold")
    win_family = family if ribbi else f"{family} {style}"
    ps = f"{family.replace(' ', '')}-{style.replace(' ', '')}"
    n = f["name"]
    for rec in list(n.names):
        if rec.nameID in (1, 2, 3, 4, 6, 16, 17, 25):
            n.removeNames(nameID=rec.nameID)
    n.setName(win_family, 1, 3, 1, 0x409); n.setName("Bold" if style == "Bold" else "Regular", 2, 3, 1, 0x409)
    n.setName(f"{ps};Karnik", 3, 3, 1, 0x409); n.setName(f"{family} {style}", 4, 3, 1, 0x409)
    n.setName(ps, 6, 3, 1, 0x409)
    if not ribbi:
        n.setName(family, 16, 3, 1, 0x409); n.setName(style, 17, 3, 1, 0x409)

LATIN = "U+0020-024F,U+0259,U+02C6-02DD,U+0300-036F,U+1E00-1EFF,U+2000-206F,U+20A0-20CF,U+2100-215F,U+2190-21FF,U+2212,U+2215,U+25CC,U+FEFF,U+FFFD"
DEVA = LATIN + ",U+0900-097F,U+1CD0-1CFF,U+A8E0-A8FF,U+200C-200D"

def save_subset(f, unicodes, path, all_features):
    opts = subset.Options()
    opts.layout_features = ["*"] if all_features else ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk"]
    opts.name_IDs = ["*"]; opts.name_languages = ["*"]; opts.notdef_outline = True
    opts.glyph_names = False; opts.hinting = False; opts.drop_tables += ["DSIG", "STAT", "MVAR", "HVAR"]
    s = subset.Subsetter(opts)
    s.populate(unicodes=subset.parse_unicodes(unicodes))
    f = TTFont(io.BytesIO(_save(f)))
    s.subset(f)
    f.save(path)

def _save(f):
    b = io.BytesIO(); f.save(b); return b.getvalue()

# key -> weights the designer uses (400 = Regular, 700 = Bold button)
FACES = {
    "plex": {
        400: (lambda: instance("ibmplexsans/IBMPlexSans[wdth,wght].ttf", 400, "IBM Plex Sans", "Regular"),
              lambda: fetch("ibmplexsansdevanagari/IBMPlexSansDevanagari-Regular.ttf"), "IBM Plex Sans", "Regular"),
        700: (lambda: instance("ibmplexsans/IBMPlexSans[wdth,wght].ttf", 700, "IBM Plex Sans", "Bold"),
              lambda: fetch("ibmplexsansdevanagari/IBMPlexSansDevanagari-Bold.ttf"), "IBM Plex Sans", "Bold"),
    },
    "mukta": {
        400: (lambda: fetch("mukta/Mukta-Regular.ttf"), None, "Mukta", "Regular"),
        700: (lambda: fetch("mukta/Mukta-Bold.ttf"), None, "Mukta", "Bold"),
    },
    "rajdhani": {
        400: (lambda: fetch("rajdhani/Rajdhani-Medium.ttf"), None, "Rajdhani", "Medium"),
        700: (lambda: fetch("rajdhani/Rajdhani-Bold.ttf"), None, "Rajdhani", "Bold"),
    },
    "teko": {
        400: (lambda: instance("teko/Teko[wght].ttf", 400, "Teko", "Regular"), None, "Teko", "Regular"),
        700: (lambda: instance("teko/Teko[wght].ttf", 600, "Teko", "SemiBold"), None, "Teko", "SemiBold"),
    },
}

manifest = {}
for key, weights in FACES.items():
    for w, (latin_src, deva_src, family, style) in weights.items():
        base = f"{key}-{w}"
        lf = latin_src()
        set_names(lf, family, style)
        save_subset(lf, LATIN, os.path.join(OUT, f"{base}-latin.ttf"), False)
        df = deva_src() if deva_src else latin_src()
        save_subset(df, DEVA, os.path.join(OUT, f"{base}-deva.ttf"), True)
        ribbi = style in ("Regular", "Bold")
        manifest.setdefault(key, {})[str(w)] = {
            "latin": f"{base}-latin.ttf", "deva": f"{base}-deva.ttf",
            "ps": f"{family.replace(' ', '')}-{style}", "family": family, "style": style,
            # how the font is named on Windows (what CorelDRAW lists)
            "winFamily": family if ribbi else f"{family} {style}", "winBold": style == "Bold",
        }
        print(base, os.path.getsize(os.path.join(OUT, f"{base}-latin.ttf")) // 1024, "KB latin,",
              os.path.getsize(os.path.join(OUT, f"{base}-deva.ttf")) // 1024, "KB deva")

# ------------------------------------------------------------------ look-alikes for commercial fonts
# The website draws these free fonts (same letter widths as the real ones); the SVG names the real
# font so CorelDRAW uses the copy installed on the production PC. They have no Devanagari: Hindi/Marathi
# in these fonts falls back to Mukta (and becomes curves in the artwork).
LSN = "/usr/share/fonts/truetype/liberation/"   # Liberation Sans Narrow (GPLv2 + font exception), Debian fonts-liberation

def local(path):
    return TTFont(path)

EXTRA = {
    # key: (real Windows family, look-alike family, {weight: (loader, look-alike style)})
    "calibri": ("Calibri", "Carlito", {400: (lambda: fetch("carlito/Carlito-Regular.ttf"), "Regular"), 700: (lambda: fetch("carlito/Carlito-Bold.ttf"), "Bold")}),
    "times": ("Times New Roman", "Tinos", {400: (lambda: fetch("tinos/Tinos-Regular.ttf"), "Regular"), 700: (lambda: fetch("tinos/Tinos-Bold.ttf"), "Bold")}),
    "arialn": ("Arial Narrow", "Liberation Sans Narrow", {400: (lambda: local(LSN + "LiberationSansNarrow-Regular.ttf"), "Regular"), 700: (lambda: local(LSN + "LiberationSansNarrow-Bold.ttf"), "Bold")}),
    "swiss": ("Switzerland", "Arimo", {400: (lambda: instance("arimo/Arimo[wght].ttf", 400, "Arimo", "Regular"), "Regular"), 700: (lambda: instance("arimo/Arimo[wght].ttf", 700, "Arimo", "Bold"), "Bold")}),
    "zurich": ("Zurich Cn BT", "Archivo Narrow", {400: (lambda: instance("archivonarrow/ArchivoNarrow[wght].ttf", 400, "Archivo Narrow", "Regular"), "Regular"), 700: (lambda: instance("archivonarrow/ArchivoNarrow[wght].ttf", 700, "Archivo Narrow", "Bold"), "Bold")}),
}
css = []
for key, (real, alike, weights) in EXTRA.items():
    for w, (load, style) in weights.items():
        base = f"{key}-{w}"
        f = load()
        if key in ("calibri", "times", "arialn"):
            set_names(f, alike, style)
        save_subset(f, LATIN, os.path.join(OUT, f"{base}-latin.ttf"), False)
        woff = TTFont(os.path.join(OUT, f"{base}-latin.ttf")); woff.flavor = "woff2"; woff.save(os.path.join(OUT, f"{base}.woff2"))
        manifest.setdefault(key, {})[str(w)] = {
            "latin": f"{base}-latin.ttf", "deva": None, "devaFallback": f"mukta-{w}-deva.ttf",
            "ps": f"{alike.replace(' ', '')}-{style}", "family": alike, "style": style,
            "winFamily": real, "winBold": w == 700, "real": real,
        }
        css.append(f"@font-face{{font-family:'{alike}';font-style:normal;font-weight:{w};font-display:swap;src:url(./{base}.woff2) format('woff2')}}")
        print(base, "->", real, os.path.getsize(os.path.join(OUT, f"{base}.woff2")) // 1024, "KB woff2")
with open(os.path.join(OUT, "extra-fonts.css"), "w") as fh:
    fh.write("/* Free look-alikes for commercial fonts (built by scripts/build-ttf.py). Licences: OFL (Carlito, Tinos, Arimo, Archivo Narrow), GPLv2 + font exception (Liberation Sans Narrow). */\n" + "\n".join(css) + "\n")

with open(os.path.join(OUT, "fonts.json"), "w") as fh:
    json.dump(manifest, fh, indent=1)
