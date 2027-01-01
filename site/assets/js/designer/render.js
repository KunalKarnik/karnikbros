// Draws the plate: as SVG for the editor, and onto a canvas for the PDF brief.
// Both use the same geometry so the brief matches what the buyer saw.
import { FONTS, FINISHES, holes, bbox } from "./model.js";
import { esc } from "../i18n.js";

export function inkHex(name, s, cat, dark) {
  if (!name) return "none";
  if (name === "plate") {
    const f = FINISHES[s.finish] || FINISHES.print_board;
    return dark && f.dark ? f.dark.glow : f.base;
  }
  return cat.colours[name] || "#111111";
}

const roundRectPath = (L, B, r) => {
  r = Math.min(r, L / 2, B / 2);
  if (!r) return `M0 0H${L}V${B}H0Z`;
  return `M${r} 0H${L - r}A${r} ${r} 0 0 1 ${L} ${r}V${B - r}A${r} ${r} 0 0 1 ${L - r} ${B}H${r}A${r} ${r} 0 0 1 0 ${B - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
};

export const padFor = (s) => Math.max(s.L, s.B) * 0.13 + 0.5;

// Length in the buyer's chosen unit, for labels.
export function unitLabel(mm, unit) {
  const u = { mm: 1, cm: 10, in: 25.4 }[unit] || 1;
  const v = mm / u;
  return `${+v.toFixed(unit === "mm" ? 1 : 2)} ${unit || "mm"}`;
}
// Sheen strength: finish default, overridden by a gloss/matt choice.
const sheen = (s, f) => (s._finishSel === "matt" ? 0 : s._finishSel === "gloss" ? 0.32 : f.gloss || 0);

export function svgMarkup(s, cat, { selectedId, issues = [], dark = false, face = false, prefix = "p" } = {}) {
  const f = FINISHES[s.finish] || FINISHES.print_board;
  const id = (n) => `${prefix}-${n}`, gl = dark ? 0 : sheen(s, f);
  const pad = padFor(s), L = s.L, B = s.B;
  const stops = dark && f.dark ? [f.dark.glow, f.dark.glow] : f.stops;
  const grad = stops.map((c, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("");
  const fs = Math.max(L, B) * 0.032, gap = pad * 0.45;

  const els = s.elements.map((el) => {
    const id = face ? "" : `data-id="${el.id}"`;
    if (el.type === "text") {
      return `<text ${id} class="el" x="${el.x}" y="${el.y}" font-family="${esc(FONTS[el.font]?.css || FONTS.plex.css)}" font-weight="${el.bold ? 700 : 400}" font-size="${el.size}" text-anchor="${el.align}" fill="${inkHex(el.colour, s, cat, dark)}" xml:space="preserve">${esc(el.text)}</text>`;
    }
    if (el.type === "rect") {
      const sw = el.stroke ? el.sw : 0;
      return `<rect ${id} class="el" x="${el.x + sw / 2}" y="${el.y + sw / 2}" width="${Math.max(0.1, el.w - sw)}" height="${Math.max(0.1, el.h - sw)}" fill="${el.fill ? inkHex(el.fill, s, cat, dark) : "transparent"}" stroke="${el.stroke ? inkHex(el.stroke, s, cat, dark) : "none"}" stroke-width="${sw}"/>`;
    }
    if (el.type === "line") {
      return `<g ${id} class="el"><line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="${inkHex(el.colour, s, cat, dark)}" stroke-width="${el.sw}"/><line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="transparent" stroke-width="${Math.max(3, el.sw)}"/></g>`;
    }
    if (el.type === "logo") {
      return `<image ${id} class="el" href="${el.src}" x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" preserveAspectRatio="none"/>`;
    }
    return "";
  }).join("");

  const hole = holes(s).map((h) => `<circle cx="${h.x}" cy="${h.y}" r="${h.r}" fill="${face ? "#6f757c" : "var(--stage)"}" stroke="#7d838a" stroke-width="${Math.max(0.15, h.r * 0.08)}"/>`).join("");
  const plate = roundRectPath(L, B, s.corner);
  const shine = gl ? `<path d="${plate}" fill="url(#${id("gl")})" pointer-events="none"/>` : "";
  const defs = `<defs>
      ${face ? `<clipPath id="${id("clip")}"><path d="${plate}"/></clipPath>` : ""}
      <linearGradient id="${id("fin")}" x1="0" y1="0" x2="1" y2="1">${grad}</linearGradient>
      ${f.brushed && !dark ? `<pattern id="${id("br")}" width="6" height="0.6" patternUnits="userSpaceOnUse"><rect width="6" height="0.22" fill="#fff" opacity="${f.brushed * 3}"/></pattern>` : ""}
      ${gl ? `<linearGradient id="${id("gl")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".41" stop-color="#fff" stop-opacity="0"/><stop offset=".47" stop-color="#fff" stop-opacity="${gl}"/><stop offset=".53" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` : ""}
      <filter id="${id("sh")}" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="${Math.max(L, B) * 0.006}" stdDeviation="${Math.max(L, B) * 0.01}" flood-opacity="${dark ? 0.6 : 0.18}" flood-color="${dark ? "#b9f36a" : "#000"}"/></filter>
    </defs>`;
  const body = `
    <path d="${plate}" fill="url(#${id("fin")})" ${face ? "" : `filter="url(#${id("sh")})"`}/>
    ${f.brushed && !dark ? `<path d="${plate}" fill="url(#${id("br")})"/>` : ""}
    <path d="${plate}" fill="none" stroke="${dark ? "#6b8f3a" : "#9aa0a6"}" stroke-width="${Math.max(0.2, Math.max(L, B) * 0.0025)}"/>
    <g class="content"${face ? ` clip-path="url(#${id("clip")})"` : ""}>${els}</g>
    ${shine}
    ${hole}`;
  if (face) return defs + body;

  const marks = [];
  for (const is of issues) {
    const el = s.elements.find((e) => e.id === is.id);
    const b = el && bbox(el);
    if (b) marks.push(`<rect class="issue" x="${b.x0 - 0.6}" y="${b.y0 - 0.6}" width="${b.x1 - b.x0 + 1.2}" height="${b.y1 - b.y0 + 1.2}"/>`);
  }
  const sel = s.elements.find((e) => e.id === selectedId);
  if (sel) {
    const b = bbox(sel);
    marks.push(`<rect class="sel" x="${b.x0 - 0.8}" y="${b.y0 - 0.8}" width="${b.x1 - b.x0 + 1.6}" height="${b.y1 - b.y0 + 1.6}"/>`);
  }

  const dim = `
    <g class="dim" font-size="${fs}" fill="currentColor">
      <line x1="0" y1="${-gap}" x2="${L}" y2="${-gap}"/><line x1="0" y1="${-gap - fs * 0.5}" x2="0" y2="${-gap + fs * 0.5}"/><line x1="${L}" y1="${-gap - fs * 0.5}" x2="${L}" y2="${-gap + fs * 0.5}"/>
      <text x="${L / 2}" y="${-gap - fs * 0.45}" text-anchor="middle">${unitLabel(s.L, s.unit)}</text>
      <line x1="${-gap}" y1="0" x2="${-gap}" y2="${B}"/><line x1="${-gap - fs * 0.5}" y1="0" x2="${-gap + fs * 0.5}" y2="0"/><line x1="${-gap - fs * 0.5}" y1="${B}" x2="${-gap + fs * 0.5}" y2="${B}"/>
      <text x="${-gap - fs * 0.45}" y="${B / 2}" text-anchor="middle" transform="rotate(-90 ${-gap - fs * 0.45} ${B / 2})">${unitLabel(s.B, s.unit)}</text>
    </g>`;

  return `${defs}
    <g class="stage-bg"><rect x="${-pad}" y="${-pad}" width="${L + 2 * pad}" height="${B + 2 * pad}" fill="transparent"/></g>
    ${dim}${body}
    <g class="marks">${marks.join("")}</g>`;
}

// ---------------- canvas (for the PDF) ----------------
function pathRound(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (!r) { ctx.rect(x, y, w, h); return; }
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
}

// Paints the plate with its top-left at (ox, oy) at k pixels per mm.
export function paintPlate(ctx, s, cat, k, ox, oy, logoImg) {
  const f = FINISHES[s.finish] || FINISHES.print_board;
  const W = s.L * k, H = s.B * k;
  ctx.save();
  ctx.translate(ox, oy);
  pathRound(ctx, 0, 0, W, H, s.corner * k);
  const g = ctx.createLinearGradient(0, 0, W, H);
  f.stops.forEach((c, i) => g.addColorStop(i / (f.stops.length - 1), c));
  ctx.fillStyle = g; ctx.fill();
  if (f.brushed) {
    ctx.save(); ctx.clip();
    ctx.fillStyle = `rgba(255,255,255,${f.brushed * 3})`;
    for (let y = 0; y < H; y += 0.6 * k) ctx.fillRect(0, y, W, Math.max(0.5, 0.22 * k));
    ctx.restore();
  }
  const gl = sheen(s, f);
  ctx.lineWidth = Math.max(1, s.L * 0.0025 * k); ctx.strokeStyle = "#9aa0a6";
  pathRound(ctx, 0, 0, W, H, s.corner * k); ctx.stroke();

  for (const el of s.elements) {
    if (el.type === "rect") {
      const sw = el.stroke ? el.sw : 0;
      if (el.fill) { ctx.fillStyle = inkHex(el.fill, s, cat); ctx.fillRect(el.x * k, el.y * k, el.w * k, el.h * k); }
      if (el.stroke) {
        ctx.strokeStyle = inkHex(el.stroke, s, cat); ctx.lineWidth = sw * k;
        ctx.strokeRect((el.x + sw / 2) * k, (el.y + sw / 2) * k, (el.w - sw) * k, (el.h - sw) * k);
      }
    } else if (el.type === "line") {
      ctx.strokeStyle = inkHex(el.colour, s, cat); ctx.lineWidth = el.sw * k; ctx.lineCap = "butt";
      ctx.beginPath(); ctx.moveTo(el.x1 * k, el.y1 * k); ctx.lineTo(el.x2 * k, el.y2 * k); ctx.stroke();
    } else if (el.type === "text") {
      ctx.fillStyle = inkHex(el.colour, s, cat);
      ctx.font = `${el.bold ? 700 : 400} ${el.size * k}px ${FONTS[el.font]?.css || FONTS.plex.css}`;
      ctx.textAlign = el.align === "middle" ? "center" : el.align === "end" ? "right" : "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(el.text, el.x * k, el.y * k);
    } else if (el.type === "logo" && (logoImg instanceof Map ? logoImg.get(el.id) : logoImg)) {
      ctx.drawImage(logoImg instanceof Map ? logoImg.get(el.id) : logoImg, el.x * k, el.y * k, el.w * k, el.h * k);
    }
  }
  if (gl) {
    ctx.save(); pathRound(ctx, 0, 0, W, H, s.corner * k); ctx.clip();
    const g2 = ctx.createLinearGradient(0, 0, W, H);
    g2.addColorStop(0, "rgba(255,255,255,0)"); g2.addColorStop(0.41, "rgba(255,255,255,0)");
    g2.addColorStop(0.47, `rgba(255,255,255,${gl})`); g2.addColorStop(0.53, "rgba(255,255,255,0)"); g2.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  for (const h of holes(s)) {
    ctx.beginPath(); ctx.arc(h.x * k, h.y * k, h.r * k, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = "#7d838a"; ctx.lineWidth = Math.max(1, h.r * 0.08 * k); ctx.stroke();
  }
  ctx.restore();
}

// Dimension lines around a painted plate.
export function paintDims(ctx, s, k, ox, oy, fontPx) {
  const W = s.L * k, H = s.B * k, gap = fontPx * 1.1, t = fontPx * 0.4;
  ctx.save();
  ctx.strokeStyle = "#5d6066"; ctx.fillStyle = "#5d6066"; ctx.lineWidth = Math.max(1, fontPx / 14);
  ctx.font = `400 ${fontPx}px 'IBM Plex Sans',sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
  ctx.beginPath();
  ctx.moveTo(ox, oy - gap); ctx.lineTo(ox + W, oy - gap);
  ctx.moveTo(ox, oy - gap - t); ctx.lineTo(ox, oy - gap + t);
  ctx.moveTo(ox + W, oy - gap - t); ctx.lineTo(ox + W, oy - gap + t);
  ctx.moveTo(ox - gap, oy); ctx.lineTo(ox - gap, oy + H);
  ctx.moveTo(ox - gap - t, oy); ctx.lineTo(ox - gap + t, oy);
  ctx.moveTo(ox - gap - t, oy + H); ctx.lineTo(ox - gap + t, oy + H);
  ctx.stroke();
  ctx.fillText(unitLabel(s.L, s.unit), ox + W / 2, oy - gap - t);
  ctx.save(); ctx.translate(ox - gap - t, oy + H / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(unitLabel(s.B, s.unit), 0, 0); ctx.restore();
  ctx.restore();
}
