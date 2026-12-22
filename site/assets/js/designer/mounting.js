// Drawn illustrations of how a plate is fixed: a side section (layers, thickness enlarged)
// and an "as installed" scene that uses the buyer's own plate face. Plus small option icons.
// Everything is plain SVG built from the current design, so it redraws instantly.
import { svgMarkup } from "./render.js";
import { FINISHES, standCut } from "./model.js";
import { t, pick, esc } from "../i18n.js";

const W = 260, H = 170;
const INK = "#3c4046", MUTE = "#7b8087", LEAD = "#9aa0a6";

// ------------------------------------------------------------------ icons for option tiles
const ICONS = {
  adhesive: `<rect x="6" y="5" width="24" height="16" rx="1.5" fill="#d9dde1" stroke="${INK}"/><path d="M22 21 30 13v8z" fill="#f3d36b" stroke="${INK}" stroke-linejoin="round"/>`,
  none: `<rect x="6" y="5" width="24" height="16" rx="1.5" fill="#fff" stroke="${INK}" stroke-dasharray="2 1.5"/><path d="M23 21 30 14v7z" fill="#fff" stroke="${INK}" stroke-linejoin="round"/>`,
  "stand-acrylic": `<path d="M10 24h20" stroke="${INK}" stroke-width="1.6"/><path d="M13 23 17 5h12l-4 18z" fill="#cfe5f0" stroke="#5f8fa6"/><path d="M15 23 19 7h8" fill="none" stroke="${INK}" stroke-width=".8"/>`,
  "stand-aluminium": `<path d="M10 24h20" stroke="${INK}" stroke-width="1.6"/><path d="M13 23 17 5h12l-4 18z" fill="#c9ced3" stroke="${INK}"/><path d="M15 23 19 7h8" fill="none" stroke="#fff" stroke-width=".8"/>`,
  "magnet-back": `<rect x="4" y="4" width="5" height="20" fill="#8b98a6"/><rect x="11" y="6" width="4" height="16" fill="#4a4f55"/><rect x="15" y="6" width="3" height="16" fill="#d9dde1" stroke="${INK}" stroke-width=".7"/><path d="M22 11h9M22 17h9" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 1.5"/>`,
  "magnet-double": `<rect x="4" y="4" width="5" height="20" fill="#8b98a6"/><rect x="11" y="6" width="3.5" height="16" fill="#4a4f55"/><rect x="14.5" y="6" width="3.5" height="16" fill="#2f3337"/><rect x="18" y="6" width="3" height="16" fill="#d9dde1" stroke="${INK}" stroke-width=".7"/><path d="M24 11h7M24 17h7" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 1.5"/>`,
  sunboard: `<rect x="5" y="10" width="26" height="12" fill="#fff" stroke="${INK}"/><circle cx="10" cy="16" r=".9" fill="${MUTE}"/><circle cx="16" cy="18" r=".9" fill="${MUTE}"/><circle cx="22" cy="15" r=".9" fill="${MUTE}"/><circle cx="27" cy="18" r=".9" fill="${MUTE}"/><rect x="5" y="6" width="26" height="4" fill="#e8504a" stroke="${INK}" stroke-width=".7"/>`,
  acp: `<rect x="5" y="10" width="26" height="2" fill="#c9ced3" stroke="${INK}" stroke-width=".5"/><rect x="5" y="12" width="26" height="7" fill="#3d4146"/><rect x="5" y="19" width="26" height="2" fill="#c9ced3" stroke="${INK}" stroke-width=".5"/><rect x="5" y="6" width="26" height="4" fill="#e8504a" stroke="${INK}" stroke-width=".7"/>`,
  gloss: `<rect x="5" y="5" width="26" height="18" rx="1.5" fill="#e9eef2" stroke="${INK}"/><path d="M14 5 8 23h5l6-18z" fill="#fff" opacity=".95"/>`,
  matt: `<rect x="5" y="5" width="26" height="18" rx="1.5" fill="#e6e6e3" stroke="${INK}"/><g fill="${MUTE}" opacity=".5"><circle cx="10" cy="10" r=".6"/><circle cx="16" cy="14" r=".6"/><circle cx="23" cy="9" r=".6"/><circle cx="27" cy="17" r=".6"/><circle cx="12" cy="19" r=".6"/><circle cx="20" cy="19" r=".6"/></g>`,
  holes: `<rect x="4" y="5" width="28" height="18" rx="1.5" fill="#d9dde1" stroke="${INK}"/><g fill="#fff" stroke="${INK}" stroke-width=".8"><circle cx="8" cy="9" r="1.6"/><circle cx="28" cy="9" r="1.6"/><circle cx="8" cy="19" r="1.6"/><circle cx="28" cy="19" r="1.6"/></g>`,
  studs: `<rect x="17" y="3" width="4" height="22" fill="#d9dde1" stroke="${INK}"/><rect x="11" y="3" width="3" height="22" fill="#8b98a6"/><path d="M17 9H5M17 19H5" stroke="${INK}" stroke-width="1.6"/><rect x="7" y="6.5" width="3" height="5" fill="${INK}"/><rect x="7" y="16.5" width="3" height="5" fill="${INK}"/>`,
  chain: `<path d="M18 2v5" stroke="${INK}" stroke-width="1.4"/><g fill="none" stroke="${INK}" stroke-width="1.1"><ellipse cx="14" cy="9" rx="1.6" ry="2.4" transform="rotate(35 14 9)"/><ellipse cx="22" cy="9" rx="1.6" ry="2.4" transform="rotate(-35 22 9)"/></g><rect x="7" y="12" width="22" height="13" rx="1.5" fill="#d9dde1" stroke="${INK}"/>`,
};
export const icon = (visual) => `<svg class="ico" viewBox="0 0 36 28" aria-hidden="true">${ICONS[visual] || ICONS.holes}</svg>`;

// ------------------------------------------------------------------ helpers
const label = (x, y, str, anchor = "start") =>
  `<text x="${x}" y="${y}" font-size="9.6" fill="${INK}" text-anchor="${anchor}">${esc(str)}</text>`;
function callouts(items, x0 = 140, y0, step) {
  // items: [{ y, x, text }] - leader from (x, y) to a label in the right-hand column.
  const n = items.length;
  step ??= Math.min(34, Math.max(24, (H - 50) / Math.max(1, n - 1)));
  y0 ??= Math.max(24, (H - (n - 1) * step) / 2 - 4);
  return items.map((it, i) => {
    const ly = Math.min(H - 8, y0 + i * step), y = it.y ?? ly - 3;
    return `<path d="M${it.x} ${y} L${x0 - 18} ${ly - 3} H${x0 - 4}" fill="none" stroke="${LEAD}" stroke-width=".7"/>
      <circle cx="${it.x}" cy="${y}" r="1.4" fill="${LEAD}"/>${wrapLabel(x0, ly, it.text)}`;
  }).join("");
}
function wrapLabel(x, y, str, max = 21) {
  const words = String(str).split(/ +/), lines = [];
  let line = "";
  for (const w of words) { const tst = line ? `${line} ${w}` : w; if (tst.length > max && line) { lines.push(line); line = w; } else line = tst; }
  lines.push(line);
  return lines.slice(0, 2).map((ln, i) => label(x, y + i * 10.4, ln)).join("");
}
const fitBox = (L, B, maxW, maxH) => { const k = Math.min(maxW / L, maxH / B); return { w: L * k, h: B * k, k }; };
const face = (s, cat, prefix, x, y, w, h) =>
  `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${s.L} ${s.B}" preserveAspectRatio="none" overflow="visible">${svgMarkup(s, cat, { face: true, prefix })}</svg>`;
function chainPath(x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(3, Math.round(len / 5.2)), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  let out = "";
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, cx = x1 + (x2 - x1) * f, cy = y1 + (y2 - y1) * f;
    out += i % 2
      ? `<ellipse cx="${cx}" cy="${cy}" rx="3" ry="0.9" transform="rotate(${ang} ${cx} ${cy})" fill="#6c7279"/>`
      : `<ellipse cx="${cx}" cy="${cy}" rx="3.1" ry="1.9" transform="rotate(${ang} ${cx} ${cy})" fill="none" stroke="#6c7279" stroke-width="1.1"/>`;
  }
  return out;
}

// What the chosen options add up to.
function analyse(s, product, variant, chosenOpts) {
  const v = new Map(chosenOpts.map((o) => [o.visual, o]));
  const mount = ["stand-acrylic", "stand-aluminium", "magnet-back", "magnet-double", "studs", "holes", "adhesive", "none"].find((k) => v.has(k)) || "plain";
  const backing = ["sunboard", "acp"].find((k) => v.has(k)) || null;
  const finish = ["gloss", "matt"].find((k) => v.has(k)) || null;
  const metal = /metallic|aluminium|stainless|sublimation|foil/.test(variant.finish);
  const surface = mount.startsWith("stand") ? "desk" : mount.startsWith("magnet") ? "steel"
    : mount === "none" || backing || !metal ? "wall" : "panel";
  return { v, mount, backing, finish, chain: v.has("chain"), surface, metal };
}

const plateLabel = (product, variant) => {
  const n = pick(product.name);
  return variant.thickness ? `${n}, ${+variant.thickness.toFixed(2)}\u00a0mm` : n;
};
const optName = (a, k) => pick(a.v.get(k)?.name);

// ------------------------------------------------------------------ installed scene
function background(surface, id) {
  if (surface === "panel") return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe3e7"/><stop offset="1" stop-color="#c7ccd2"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${id})"/><path d="M0 ${H - 26}H${W}" stroke="#b3b9c0"/>
    ${[[10, 10], [W - 10, 10], [10, H - 36], [W - 10, H - 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#b9bfc6" stroke="#9ba2aa" stroke-width=".6"/>`).join("")}`;
  if (surface === "steel") return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7f97ad"/><stop offset="1" stop-color="#647d94"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${id})"/><rect x="${W - 22}" y="60" width="7" height="44" rx="3" fill="#cdd5dc" stroke="#55697c"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="30" y="${H - 30 + i * 6}" width="${W - 80}" height="2.4" rx="1" fill="#566e84"/>`).join("")}`;
  if (surface === "desk") return `<rect width="${W}" height="${H}" fill="#f1efea"/>
    <path d="M0 ${H - 34}H${W}V${H}H0Z" fill="#cfb38b"/><path d="M0 ${H - 34}H${W}" stroke="#b6976c" stroke-width="1.2"/>`;
  return `<rect width="${W}" height="${H}" fill="#f0ede7"/><path d="M0 ${H - 14}H${W}V${H}H0Z" fill="#e3ded5"/>`;
}

function installed(s, cat, product, variant, a) {
  const pid = "vi";
  if (a.chain) {
    const { w, h, k } = fitBox(s.L, s.B, 150, 82);
    const x = (W - w) / 2, y = 62;
    const hs = [[s.holeInset, s.holeInset], [s.L - s.holeInset, s.holeInset]].map(([hx, hy]) => [x + hx * k, y + hy * k]);
    return `${background("wall", "bgc")}
      <defs><linearGradient id="pipe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aab1b8"/><stop offset=".45" stop-color="#eef1f3"/><stop offset="1" stop-color="#868e96"/></linearGradient></defs>
      <rect x="0" y="14" width="${W}" height="16" fill="url(#pipe)"/><rect x="40" y="10" width="7" height="24" fill="#9aa1a8"/><rect x="${W - 47}" y="10" width="7" height="24" fill="#9aa1a8"/>
      <ellipse cx="${W / 2}" cy="31" rx="5" ry="3.2" fill="none" stroke="#6c7279" stroke-width="1.6"/>
      ${hs.map(([hx, hy]) => chainPath(W / 2, 33, hx, hy)).join("")}
      <g filter="drop-shadow(0 2px 2px rgba(0,0,0,.18))">${face(s, cat, pid, x, y, w, h)}</g>
      ${hs.map(([hx, hy]) => `<circle cx="${hx}" cy="${hy}" r="2.2" fill="none" stroke="#6c7279" stroke-width="1.3"/>`).join("")}`;
  }
  if (a.mount.startsWith("stand")) {
    // L-shaped stand: the label is stuck on the front of the back panel; the base runs behind it, out of sight.
    const acrylic = a.mount === "stand-acrylic";
    const { w, h } = fitBox(s.L, s.B, 170, 96);
    const x = (W - w) / 2, base = H - 38, y = base - 3 - h * 0.95;
    const fill = acrylic ? "rgba(190,220,235,.7)" : "#c7ccd1", edge = acrylic ? "#86b4c9" : "#8d949b";
    return `${background("desk", "bgd")}
      <ellipse cx="${W / 2}" cy="${base + 1}" rx="${w / 2 + 6}" ry="3" fill="rgba(0,0,0,.16)"/>
      <rect x="${x}" y="${base - 4}" width="${w}" height="4.5" rx="2" fill="${fill}" stroke="${edge}" stroke-width=".7"/>
      <g transform="translate(0 ${y}) scale(1 .95)" filter="drop-shadow(0 1px 1.5px rgba(0,0,0,.18))">${face(s, cat, pid, x, 0, w, h)}</g>`;
  }
  const { w, h, k } = fitBox(s.L, s.B, 176, a.surface === "steel" ? 96 : 104);
  const x = (W - w) / 2 - (a.surface === "steel" ? 10 : 0), y = (a.surface === "panel" ? (H - 26 - h) / 2 : (H - 14 - h) / 2);
  let thick = "";
  if (a.backing) {
    const d = a.backing === "acp" ? 3 : 3.6;
    thick = a.backing === "acp"
      ? `<path d="M${x + w} ${y}l${d} ${d}v${h}h${-w}l${-d} ${-d}" fill="#3d4146"/><path d="M${x + w} ${y}l${d} ${d}v${h}h${-w}" fill="none" stroke="#c9ced3" stroke-width=".8"/>`
      : `<path d="M${x + w} ${y}l${d} ${d}v${h}h${-w}l${-d} ${-d}" fill="#fafafa" stroke="#c4c4c4" stroke-width=".7"/>`;
  }
  const screws = a.mount === "holes" ? (s._holes === 2
    ? [[s.holeInset, s.B / 2], [s.L - s.holeInset, s.B / 2]]
    : [[s.holeInset, s.holeInset], [s.L - s.holeInset, s.holeInset], [s.holeInset, s.B - s.holeInset], [s.L - s.holeInset, s.B - s.holeInset]])
    .map(([hx, hy]) => {
      const cx = x + hx * k, cy = y + hy * k, r = Math.max(2.2, s.holeD * k * 0.75);
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#d3d7db" stroke="#7d838a" stroke-width=".7"/><path d="M${cx - r * 0.6} ${cy}H${cx + r * 0.6}M${cx} ${cy - r * 0.6}V${cy + r * 0.6}" stroke="#6b7178" stroke-width=".8"/>`;
    }).join("") : "";
  const curl = a.mount === "none" && !a.backing
    ? `<path d="M${x + w} ${y + h - 14}L${x + w - 14} ${y + h}L${x + w} ${y + h}Z" fill="#f0ede7"/><path d="M${x + w} ${y + h - 14}Q${x + w - 9} ${y + h - 9} ${x + w - 14} ${y + h}L${x + w - 4} ${y + h - 6}Z" fill="#f6f6f6" stroke="#bdbdbd" stroke-width=".6"/>` : "";
  return `${background(a.surface, "bg" + a.surface)}
    ${thick}<g filter="drop-shadow(0 ${a.mount === "studs" ? 2.5 : 1.2}px ${a.mount === "studs" ? 2.5 : 1.2}px rgba(0,0,0,.2))">${face(s, cat, pid, x, y, w, h)}</g>${screws}${curl}`;
}

// ------------------------------------------------------------------ side section
function layerStack(s, product, variant, a, { withMount = true } = {}) {
  // Returns layers from the surface outwards: { w, svg(x, y0, y1), text }
  const f = FINISHES[variant.finish] || FINISHES.print_board;
  const L = [];
  if (withMount) {
    if (a.mount === "adhesive" || a.mount === "none") L.push({ w: 4, kind: "adhesive", fill: "#f3d36b", text: a.mount === "adhesive" ? optName(a, "adhesive") : t("l.selfAdhesive") });
    if (a.mount === "magnet-back") L.push({ w: 7, fill: "#4a4f55", text: optName(a, "magnet-back") });
    if (a.mount === "magnet-double") { L.push({ w: 6, fill: "#3b4045", text: optName(a, "magnet-double") }); L.push({ w: 6, fill: "#555b61", text: null }); }
    if (a.backing && a.mount !== "none") L.push({ w: 3, fill: "#e9e2c9", text: t("l.tape") });
  }
  if (a.backing === "sunboard") L.push({ w: 16, kind: "foam", fill: "#fff", text: optName(a, "sunboard") });
  if (a.backing === "acp") L.push({ w: 14, kind: "acp", text: optName(a, "acp") });
  const printOnly = !a.metal && !variant.thickness;
  if (printOnly) L.push({ w: 3, kind: variant.fullColour ? "print" : "plate", fill: f.base, text: pick(product.name) });
  else L.push({ w: Math.max(4, Math.min(12, (variant.thickness || 0.4) * 8)), kind: printOnly ? "print" : "plate", fill: f.edge || "#b9bec4", text: plateLabel(product, variant) });
  if (a.finish) L.push({ w: 1.8, fill: a.finish === "gloss" ? "#cfe8f5" : "#e2e2df", text: optName(a, a.finish) });
  return L;
}
function drawLayer(l, x, y0, y1) {
  const h = y1 - y0;
  if (l.kind === "acp") return `<rect x="${x}" y="${y0}" width="2" height="${h}" fill="#c9ced3"/><rect x="${x + 2}" y="${y0}" width="${l.w - 4}" height="${h}" fill="#3d4146"/><rect x="${x + l.w - 2}" y="${y0}" width="2" height="${h}" fill="#c9ced3"/>`;
  if (l.kind === "foam") {
    let dots = "";
    for (let yy = y0 + 4; yy < y1 - 2; yy += 6) for (let xx = x + 3; xx < x + l.w - 2; xx += 5) dots += `<circle cx="${xx + ((yy / 6) % 2) * 2}" cy="${yy}" r=".8" fill="#c9c9c9"/>`;
    return `<rect x="${x}" y="${y0}" width="${l.w}" height="${h}" fill="#fff" stroke="#bdbdbd" stroke-width=".6"/>${dots}`;
  }
  if (l.kind === "print") return `<rect x="${x}" y="${y0}" width="${l.w}" height="${h}" fill="url(#printfilm)"/>`;
  if (l.kind === "adhesive") return `<rect x="${x}" y="${y0}" width="${l.w}" height="${h}" fill="${l.fill}"/><path d="M${x + l.w / 2} ${y0}V${y1}" stroke="#c9a636" stroke-width=".6" stroke-dasharray="2 2"/>`;
  return `<rect x="${x}" y="${y0}" width="${l.w}" height="${h}" fill="${l.fill}" stroke="rgba(0,0,0,.25)" stroke-width=".5"/>`;
}
const DEFS = `<defs><linearGradient id="printfilm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8504a"/><stop offset=".35" stop-color="#f2c200"/><stop offset=".7" stop-color="#1f4e9c"/><stop offset="1" stop-color="#1e7a3c"/></linearGradient>
  <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#e4e0d8"/><path d="M0 0V5" stroke="#c9c3b8" stroke-width="1.6"/></pattern>
  <pattern id="hatchs" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#a9b6c3"/><path d="M0 0V5" stroke="#8193a5" stroke-width="1.4"/></pattern></defs>`;

function side(s, product, variant, a) {
  const y0 = 22, y1 = 150;
  if (a.mount.startsWith("stand") && !a.chain) {
    // One sheet bent into an L: back panel leaning back slightly, base behind on the desk, label on the front face.
    const acrylic = a.mount === "stand-acrylic";
    const fill = acrylic ? "rgba(150,200,222,.9)" : "#b9bfc5", edge = acrylic ? "#5e94ab" : "#7a8188";
    const plateW = Math.max(3, Math.min(7, (variant.thickness || 0.5) * 6));
    const deg = 12, rad = deg * Math.PI / 180, len = 112, r = 7, th = 3.4;
    const by = 146, yb = by - th / 2, bx = 104;
    const baseLen = Math.max(26, Math.min(84, len * a.cut.base / Math.max(1, s.B)));
    const tx = bx - Math.sin(rad) * len, ty = yb - Math.cos(rad) * len;
    const pf = (FINISHES[variant.finish] || FINISHES.print_board).edge;
    const sheet = `M${bx - baseLen} ${yb}H${bx - r}Q${bx} ${yb} ${bx - Math.sin(rad) * r} ${yb - Math.cos(rad) * r}L${tx} ${ty}`;
    const at = (d, off) => [bx - Math.sin(rad) * d + Math.cos(rad) * off, yb - Math.cos(rad) * d + Math.sin(rad) * off];
    const [lx, ly] = at(len * 0.55, th / 2 + plateW / 2), [sx, sy] = at(len * 0.88, -th / 2);
    return `${DEFS}<rect x="0" y="${by}" width="${W}" height="${H - by}" fill="#cfb38b"/>
      <path d="${sheet}" fill="none" stroke="${edge}" stroke-width="${th + 1}" stroke-linejoin="round"/>
      <path d="${sheet}" fill="none" stroke="${fill}" stroke-width="${th - 0.6}" stroke-linejoin="round"/>
      <g transform="rotate(${-deg} ${bx} ${yb})">
        <rect x="${bx + th / 2}" y="${yb - len + 1}" width="${plateW}" height="${len - r - 2}" fill="${pf}" stroke="rgba(0,0,0,.3)" stroke-width=".5"/>
      </g>
      <path d="M${bx - baseLen} ${by + 7}V${by + 11}M${bx} ${by + 7}V${by + 11}M${bx - baseLen} ${by + 9}H${bx}" stroke="#6b5a40" stroke-width=".7"/>
      ${callouts([{ x: sx, y: sy, text: optName(a, a.mount) }, { x: lx, y: ly, text: plateLabel(product, variant) },
        { x: bx - baseLen / 2, y: yb, text: t("l.base", { n: +a.cut.base.toFixed(1), b: +a.cut.bend.toFixed(1) }) }, { x: bx + 24, y: by + 10, text: t("l.desk") }], 140, 34, 32)}`;
  }
  if (a.chain) {
    const layers = layerStack(s, product, variant, a, { withMount: false });
    let x = 70, out = "";
    const top = 70;
    for (const l of layers) { out += drawLayer(l, x, top, y1); l.mid = x + l.w / 2; x += l.w; }
    const hx = layers.find((l) => l.kind === "plate" || l.kind === "print" || l.kind === "foam" || l.kind === "acp")?.mid ?? 72;
    return `${DEFS}<defs><radialGradient id="pipe2"><stop offset="0" stop-color="#eef1f3"/><stop offset="1" stop-color="#868e96"/></radialGradient></defs>
      <circle cx="${hx}" cy="22" r="13" fill="url(#pipe2)" stroke="#7d838a" stroke-width=".7"/>
      ${chainPath(hx, 36, hx, top + 6)}${out}<circle cx="${hx}" cy="${top + 6}" r="2" fill="#fff" stroke="#6c7279"/>
      ${callouts([{ x: hx + 12, y: 22, text: t("l.pipe") }, { x: hx + 2, y: (36 + top) / 2, text: t("l.chain", { n: +(+s.chain.length || 0).toFixed(1) }) },
        ...layers.filter((l) => l.text).map((l, i) => ({ x: l.mid, y: 100 + i * 9, text: l.text }))], 140, 24, 25)}`;
  }
  // Fixed to a wall, panel or steel surface.
  const studs = a.mount === "studs";
  const sx0 = studs ? 30 : 22, sx1 = studs ? 44 : 46;
  const surf = a.surface === "steel" ? "url(#hatchs)" : "url(#hatch)";
  const layers = layerStack(s, product, variant, a);
  let x = sx1, body = "";
  for (const l of layers) { body += drawLayer(l, x, y0, y1); l.mid = x + l.w / 2; x += l.w; }
  const outer = x;
  let hw = "";
  const items = [];
  if (a.mount === "holes") {
    for (const yy of [46, 126]) hw += `<rect x="${sx0 + 4}" y="${yy - 1.6}" width="${outer - sx0 - 4}" height="3.2" fill="#9aa1a8"/>
      <path d="M${sx0 + 6} ${yy - 1.6}l2 3.2M${sx0 + 10} ${yy - 1.6}l2 3.2M${sx0 + 14} ${yy - 1.6}l2 3.2" stroke="#6b7178" stroke-width=".6"/>
      <path d="M${outer} ${yy - 6}a6 6 0 0 1 0 12Z" fill="#c9ced3" stroke="#6b7178" stroke-width=".7"/>`;
    items.push({ x: outer + 3, y: 46, text: t("l.screw") });
  }
  if (studs) {
    for (const yy of [46, 126]) hw += `<rect x="12" y="${yy - 1.5}" width="${sx1 - 12}" height="3" fill="#8d949b"/>
      <rect x="18" y="${yy - 5}" width="3" height="10" fill="#c9ced3" stroke="#6b7178" stroke-width=".5"/><rect x="13" y="${yy - 4}" width="5" height="8" fill="#5b6066"/>`;
    items.push({ x: sx1 - 4, y: 46, text: optName(a, "studs") }, { x: 15, y: 126, text: t("l.nut") });
  }
  const nut = studs ? items.pop() : null;
  for (const l of [...layers].reverse()) if (l.text) items.push({ x: l.mid, text: l.text });
  items.push({ x: (sx0 + sx1) / 2, text: t("l." + a.surface) });
  if (nut) items.push(nut);
  return `${DEFS}<rect x="${sx0}" y="8" width="${sx1 - sx0}" height="${H - 16}" fill="${surf}"/>${body}${hw}
    ${callouts(items.slice(0, 6))}`;
}

export function views(s, cat, product, variant, chosenOpts) {
  const a = analyse(s, product, variant, chosenOpts);
  a.cut = standCut(s, cat.settings);
  const svg = (inner, title) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${inner}</svg>`;
  return {
    side: svg(side(s, product, variant, a), t("v.side")),
    installed: svg(installed(s, cat, product, variant, a), t("v.installed")),
    a,
  };
}
