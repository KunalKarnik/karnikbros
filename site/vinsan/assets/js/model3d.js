// Tiny 3D renderer for wooden boxes, crates and pallets (no libraries).
// Everything is built from axis-aligned boards (cuboids) in millimetres:
// x = length (L), y = breadth (B), z = height (H). Drawn with an orthographic
// projection and painter's sorting, which is plenty for simple timber packaging.

export const WOOD = {
  rubber_wood: "#c9a27a", silver_wood: "#d8c39f", deodar: "#b98757", heat_treated: "#c39466", plywood: "#d9ba8b", neutral: "#cdb08a",
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// spec: { shape: 'box'|'crate'|'pallet', L, B, H, wood, lid: 'nailed'|'screwed'|'open', skid, entry: '2way'|'4way'|null,
//         palletH, loadH, stencil, ht }
export function build(spec) {
  const parts = [], wood = WOOD[spec.wood] || WOOD.neutral;
  const add = (x, y, z, w, d, h, o = {}) => w > 0 && d > 0 && h > 0 && parts.push({ x, y, z, w, d, h, c: o.c || wood, kind: o.kind || "board", tone: o.tone ?? 0 });
  let { L, B, H } = spec;
  let ghost = null, top = H, faceZ0 = 0;

  const palletBase = (ph) => {
    const tb = clamp(ph * 0.14, 15, 25);
    if (spec.entry === "4way") {
      add(0, 0, 0, L, 90, tb, { tone: -0.05 }); add(0, (B - 90) / 2, 0, L, 90, tb, { tone: -0.05 }); add(0, B - 90, 0, L, 90, tb, { tone: -0.05 });
      const bh = ph - 3 * tb;
      for (const x of [0, (L - 100) / 2, L - 100]) for (const y of [0, (B - 100) / 2, B - 100]) add(x, y, tb, 100, 100, bh, { tone: -0.12 });
      add(0, 0, tb + bh, L, 90, tb); add(0, (B - 90) / 2, tb + bh, L, 90, tb); add(0, B - 90, tb + bh, L, 90, tb);
    } else {
      const sw = 70;
      for (const y of [0, (B - sw) / 2, B - sw]) add(0, y, 0, L, sw, ph - tb, { tone: -0.1 });
    }
    const n = Math.max(4, Math.round(L / 170)), bw = clamp(L / n * 0.62, 60, 120), gap = (L - n * bw) / (n - 1);
    for (let i = 0; i < n; i++) add(i * (bw + gap), 0, ph - tb, bw, B, tb);
    return ph;
  };

  if (spec.shape === "pallet") {
    const ph = spec.palletH || 150;
    palletBase(ph);
    if (spec.loadH > 0) ghost = { x: 0, y: 0, z: ph, w: L, d: B, h: spec.loadH };
    top = ph + (spec.loadH || 0);
    return { parts, ghost, bounds: { L, B, H: top }, faceZ0: 0, faceZ1: ph, wood };
  }

  // Base: pallet (pallet box), skids, or none.
  let z0 = 0;
  if (spec.entry) z0 = palletBase(clamp(H * 0.14, 110, 150));
  else if (spec.skid) {
    const sk = clamp(H * 0.1, 60, 110), sw = clamp(B * 0.1, 60, 100);
    const ys = B > 900 ? [0, (B - sw) / 2, B - sw] : [0, B - sw];
    for (const y of ys) add(0, y, 0, L, sw, sk, { tone: -0.12 });
    z0 = sk;
  }
  const t = clamp(Math.min(L, B, H) * 0.025, 12, 22);
  const hasLid = spec.shape === "box" ? spec.lid !== "open" : spec.lid !== "open";
  add(0, 0, z0, L, B, t, { tone: -0.04 });                         // floor
  const wz = z0 + t, wh = H - wz - (hasLid ? t : 0);

  if (spec.shape === "box") {
    add(0, 0, wz, L, t, wh); add(0, B - t, wz, L, t, wh);         // front / back
    add(0, t, wz, t, B - 2 * t, wh); add(L - t, t, wz, t, B - 2 * t, wh);  // ends
    if (hasLid) add(0, 0, H - t, L, B, t, { tone: 0.03 });
    // cleats (battens) round the outside
    const bt = t * 0.7, bw = clamp(Math.min(L, H) * 0.07, 45, 90);
    const nv = Math.max(2, Math.round(L / 650) + 1);
    for (let i = 0; i < nv; i++) {
      const x = i === nv - 1 ? L - bw : (i * (L - bw)) / (nv - 1);
      add(x, -bt, wz, bw, bt, wh, { tone: -0.08 }); add(x, B, wz, bw, bt, wh, { tone: -0.08 });
    }
    add(0, -bt, wz, L, bt, bw * 0.8, { tone: -0.06 }); add(0, -bt, wz + wh - bw * 0.8, L, bt, bw * 0.8, { tone: -0.06 });
    add(0, B, wz, L, bt, bw * 0.8, { tone: -0.06 }); add(0, B, wz + wh - bw * 0.8, L, bt, bw * 0.8, { tone: -0.06 });
    add(-bt, 0, wz, bt, bw, wh, { tone: -0.08 }); add(-bt, B - bw, wz, bt, bw, wh, { tone: -0.08 });
    add(L, 0, wz, bt, bw, wh, { tone: -0.08 }); add(L, B - bw, wz, bt, bw, wh, { tone: -0.08 });
    if (hasLid) {
      for (let i = 0; i < nv; i++) {
        const x = i === nv - 1 ? L - bw : (i * (L - bw)) / (nv - 1);
        add(x, 0, H, bw, B, bt, { tone: -0.02 });
      }
      if (spec.lid === "screwed") {
        const s = 9, nx = Math.max(4, Math.round(L / 180));
        for (let i = 0; i < nx; i++) for (const y of [t * 0.3, B - t * 0.3 - s])
          add(t + (i * (L - 2 * t - s)) / (nx - 1), y, H + bt, s, s, 2, { c: "#5d5a55" });
      }
    }
    return { parts, ghost, bounds: { L, B, H }, faceZ0: wz, faceZ1: wz + wh, wood, faceInset: -bt };
  }

  // Open slatted crate
  const p = clamp(Math.min(L, B) * 0.08, 50, 95);
  for (const [x, y] of [[0, 0], [L - p, 0], [0, B - p], [L - p, B - p]]) add(x, y, wz, p, p, wh, { tone: -0.1 });
  const n = Math.max(3, Math.round(wh / 260)), sh = clamp(wh / (n * 2.1), 60, 120), st = t;
  for (let i = 0; i < n; i++) {
    const z = wz + (i * (wh - sh)) / (n - 1);
    add(p, -st, z, L - 2 * p, st, sh); add(p, B, z, L - 2 * p, st, sh);
    add(-st, p, z, st, B - 2 * p, sh); add(L, p, z, st, B - 2 * p, sh);
  }
  if (hasLid) {
    const m = Math.max(3, Math.round(L / 220)), lw = clamp(L / m * 0.55, 60, 120);
    for (let i = 0; i < m; i++) add((i * (L - lw)) / (m - 1), 0, H - t, lw, B, t, { tone: 0.03 });
  }
  return { parts, ghost, bounds: { L, B, H }, faceZ0: wz, faceZ1: wz + wh, wood, faceInset: -st };
}

// ------------------------------------------------------------------ drawing
const FACES = [
  { n: [0, -1, 0], v: (p) => [[p.x, p.y, p.z], [p.x + p.w, p.y, p.z], [p.x + p.w, p.y, p.z + p.h], [p.x, p.y, p.z + p.h]] },
  { n: [0, 1, 0], v: (p) => [[p.x, p.y + p.d, p.z], [p.x + p.w, p.y + p.d, p.z], [p.x + p.w, p.y + p.d, p.z + p.h], [p.x, p.y + p.d, p.z + p.h]] },
  { n: [-1, 0, 0], v: (p) => [[p.x, p.y, p.z], [p.x, p.y + p.d, p.z], [p.x, p.y + p.d, p.z + p.h], [p.x, p.y, p.z + p.h]] },
  { n: [1, 0, 0], v: (p) => [[p.x + p.w, p.y, p.z], [p.x + p.w, p.y + p.d, p.z], [p.x + p.w, p.y + p.d, p.z + p.h], [p.x + p.w, p.y, p.z + p.h]] },
  { n: [0, 0, 1], v: (p) => [[p.x, p.y, p.z + p.h], [p.x + p.w, p.y, p.z + p.h], [p.x + p.w, p.y + p.d, p.z + p.h], [p.x, p.y + p.d, p.z + p.h]] },
  { n: [0, 0, -1], v: (p) => [[p.x, p.y, p.z], [p.x + p.w, p.y, p.z], [p.x + p.w, p.y + p.d, p.z], [p.x, p.y + p.d, p.z]] },
];
const LIGHT = (() => { const l = [-0.45, -0.6, 0.8], m = Math.hypot(...l); return l.map((v) => v / m); })();

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(clamp(c * k, 0, 255));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function camera(yawDeg, pitchDeg, cx, cy, cz) {
  const a = (yawDeg * Math.PI) / 180, p = (pitchDeg * Math.PI) / 180;
  const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p);
  const tr = ([x, y, z]) => {
    x -= cx; y -= cy; z -= cz;
    const X = x * ca - y * sa, Y = x * sa + y * ca;
    return [X, -(z * cp + Y * sp), Y * cp - z * sp];   // screen x, screen y (down), depth (far = larger)
  };
  const dir = ([x, y, z]) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return Y * cp - z * sp; };
  return { tr, dir };
}


function hull(pts) {   // convex hull (monotone chain) of [x, y, ...] points
  const p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function polysOverlap(A, B) {   // separating-axis test; touching edges count as not overlapping
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0];
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const q of A) { const d = q[0] * nx + q[1] * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
    for (const q of B) { const d = q[0] * nx + q[1] * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    const tol = 1e-6 * (Math.abs(nx) + Math.abs(ny) + 1) * 1000;
    if (a1 <= b0 + tol || b1 <= a0 + tol) return false;
  }
  return true;
}

export function orderParts(parts0, cam) {
  // Order boards far-to-near. Boards never intersect, so for any pair there is an axis that
  // separates them; the camera direction along that axis says which one is behind.
  const parts = parts0;
  const dx = cam.dir([1, 0, 0]), dy = cam.dir([0, 1, 0]), dz = cam.dir([0, 0, 1]);
  const behind = (a, b) => {   // true if a must be drawn before b
    const e = 0.01;
    if (a.x + a.w <= b.x + e) return dx < 0; if (b.x + b.w <= a.x + e) return dx > 0;
    if (a.y + a.d <= b.y + e) return dy < 0; if (b.y + b.d <= a.y + e) return dy > 0;
    if (a.z + a.h <= b.z + e) return dz < 0; if (b.z + b.h <= a.z + e) return dz > 0;
    return null;
  };
  // Only boards that overlap on screen need ordering; constraining the rest creates false cycles.
  const hulls = parts.map((p) => {
    const pts = [];
    for (const x of [p.x, p.x + p.w]) for (const y of [p.y, p.y + p.d]) for (const z of [p.z, p.z + p.h]) pts.push(cam.tr([x, y, z]));
    return hull(pts);
  });
  const overlap = (a, b) => polysOverlap(a, b);
  const n = parts.length, indeg = new Array(n).fill(0), out = parts.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (!overlap(hulls[i], hulls[j])) continue;
    const r = behind(parts[i], parts[j]);
    if (r === true) { out[i].push(j); indeg[j]++; } else if (r === false) { out[j].push(i); indeg[i]++; }
  }
  const centreDepth = (p) => cam.tr([p.x + p.w / 2, p.y + p.d / 2, p.z + p.h / 2])[2];
  const order = [], ready = [];
  for (let i = 0; i < n; i++) if (!indeg[i]) ready.push(i);
  const done = new Array(n).fill(false);
  while (order.length < n) {
    if (!ready.length) {   // cycle (rare): fall back to the farthest remaining board
      let k = -1;
      for (let i = 0; i < n; i++) if (!done[i] && (k < 0 || centreDepth(parts[i]) > centreDepth(parts[k]))) k = i;
      ready.push(k); indeg[k] = 0;
    }
    ready.sort((a, b) => centreDepth(parts[b]) - centreDepth(parts[a]));
    const i = ready.shift();
    if (done[i]) continue;
    done[i] = true; order.push(i);
    for (const j of out[i]) if (--indeg[j] === 0 && !done[j]) ready.push(j);
  }

  return order;
}

// Draws the model into ctx (already scaled to CSS px). Returns nothing.
export function draw(ctx, W, Hpx, model, view, opts = {}) {
  const { L, B, H } = model.bounds;
  const cam = camera(view.yaw, view.pitch, L / 2, B / 2, H / 2);
  const corners = [];
  for (const x of [0, L]) for (const y of [0, B]) for (const z of [0, H]) corners.push(cam.tr([x, y, z]));
  const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
  const pad = opts.pad ?? 72;
  const s = Math.min((W - 2 * pad) / (Math.max(...xs) - Math.min(...xs)), (Hpx - 2 * pad) / (Math.max(...ys) - Math.min(...ys)));
  const ox = W / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * s, oy = Hpx / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * s;
  const P = (pt) => { const q = cam.tr(pt); return [ox + q[0] * s, oy + q[1] * s, q[2]]; };

  const order = orderParts(model.parts, cam);
  const parts = model.parts;
  const faces = [];
  const push = (p, alpha) => {
    for (const f of FACES) {
      if (cam.dir(f.n) >= 0) continue;
      const v = f.v(p).map(P);
      const lit = 0.62 + 0.38 * Math.max(0, f.n[0] * LIGHT[0] + f.n[1] * LIGHT[1] + f.n[2] * LIGHT[2]);
      faces.push({ v, fill: alpha ? null : shade(p.c, lit * (1 + (p.tone || 0))), alpha });
    }
  };
  order.forEach((i) => push(parts[i], 0));
  if (model.ghost) push(model.ghost, 1);

  ctx.lineJoin = "round";
  for (const f of faces) {
    ctx.beginPath();
    f.v.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    if (f.alpha) {
      ctx.fillStyle = "rgba(120,130,140,0.10)"; ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(70,80,90,0.55)"; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.fillStyle = f.fill; ctx.fill();
      ctx.strokeStyle = "rgba(70,45,20,0.55)"; ctx.lineWidth = 0.8; ctx.stroke();
    }
  }

  // Stencil on the most visible side wall
  if (opts.stencil || opts.ht) stencil(ctx, model, cam, P, opts);
  if (opts.labels !== false) labels(ctx, model, P, opts);
}

function stencil(ctx, model, cam, P, opts) {
  const { L, B } = model.bounds, z0 = model.faceZ0, z1 = model.faceZ1, off = (model.faceInset || 0) - 1;
  const sides = [
    { n: [0, -1, 0], o: [0, off, z0], u: [L, off, z0], w: [0, off, z1], len: L },
    { n: [0, 1, 0], o: [L, B - off, z0], u: [0, B - off, z0], w: [L, B - off, z1], len: L },
    { n: [-1, 0, 0], o: [off, B, z0], u: [off, 0, z0], w: [off, B, z1], len: B },
    { n: [1, 0, 0], o: [L - off, 0, z0], u: [L - off, B, z0], w: [L - off, 0, z1], len: B },
  ];
  const best = sides.map((sd) => ({ sd, d: cam.dir(sd.n) })).filter((x) => x.d < 0).sort((a, b) => a.d - b.d)[0];
  if (!best) return;
  const { sd } = best, h = z1 - z0;
  const O = P(sd.o), U = P(sd.u), V = P(sd.w);
  // local coords: u in [0, len] mm along the face, v in [0, h] mm up the face
  const a = (U[0] - O[0]) / sd.len, b = (U[1] - O[1]) / sd.len, c = -(V[0] - O[0]) / h, d = -(V[1] - O[1]) / h;
  ctx.save();
  ctx.transform(a, b, c, d, O[0], O[1]);   // now 1 unit = 1 mm, y grows upwards-negative (v down)
  // local frame: origin bottom-left, x along face, y downward from bottom => use negative v
  const cx = sd.len / 2;
  if (opts.stencil) {
    let size = Math.min(h * 0.16, sd.len * 0.09);
    ctx.font = `700 ${size}px Mukta, sans-serif`;
    const w = ctx.measureText(opts.stencil).width;
    if (w > sd.len * 0.8) { size *= (sd.len * 0.8) / w; ctx.font = `700 ${size}px Mukta, sans-serif`; }
    ctx.fillStyle = "rgba(30,24,18,0.85)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(opts.stencil, cx, -h * 0.62);
  }
  if (opts.ht) {
    const s = Math.min(h * 0.12, sd.len * 0.08);
    ctx.strokeStyle = "rgba(30,24,18,0.8)"; ctx.lineWidth = s * 0.08;
    ctx.strokeRect(cx - s * 1.1, -h * 0.3 - s * 0.6, s * 2.2, s * 1.2);
    ctx.font = `700 ${s * 0.8}px Mukta, sans-serif`; ctx.fillStyle = "rgba(30,24,18,0.85)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("HT", cx, -h * 0.3);
  }
  ctx.restore();
}

function labels(ctx, model, P, opts) {
  const { L, B, H } = model.bounds;
  const C = [[0, 0, 0], [L, 0, 0], [0, B, 0], [L, B, 0], [0, 0, H], [L, 0, H], [0, B, H], [L, B, H]].map(P);
  const mid = C.reduce((a, q) => [a[0] + q[0] / 8, a[1] + q[1] / 8], [0, 0]);
  const pick = (pairs) => pairs.map(([i, j]) => ({ a: C[i], b: C[j], y: (C[i][1] + C[j][1]) / 2, x: (C[i][0] + C[j][0]) / 2 }));
  const xEdge = pick([[0, 1], [2, 3]]).sort((p, q) => q.y - p.y)[0];
  const yEdge = pick([[0, 2], [1, 3]]).sort((p, q) => q.y - p.y)[0];
  const zEdge = pick([[0, 4], [1, 5], [2, 6], [3, 7]]).sort((p, q) => p.x - q.x)[0];
  const f = opts.fontPx || 13;
  ctx.font = `600 ${f}px Mukta, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const dim = (e, text) => {
    let nx = e.x - mid[0], ny = e.y - mid[1]; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
    const off = f * 1.4, A = [e.a[0] + nx * off, e.a[1] + ny * off], Bp = [e.b[0] + nx * off, e.b[1] + ny * off];
    ctx.strokeStyle = "#5a4630"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(Bp[0], Bp[1]);
    ctx.moveTo(e.a[0] + nx * off * 0.5, e.a[1] + ny * off * 0.5); ctx.lineTo(e.a[0] + nx * off * 1.4, e.a[1] + ny * off * 1.4);
    ctx.moveTo(e.b[0] + nx * off * 0.5, e.b[1] + ny * off * 0.5); ctx.lineTo(e.b[0] + nx * off * 1.4, e.b[1] + ny * off * 1.4);
    ctx.stroke();
    const tx = (A[0] + Bp[0]) / 2 + nx * f * 1.1, ty = (A[1] + Bp[1]) / 2 + ny * f * 1.1;
    const w = ctx.measureText(text).width;
    ctx.fillStyle = "rgba(251,248,243,0.9)"; ctx.fillRect(tx - w / 2 - 4, ty - f * 0.7, w + 8, f * 1.4);
    ctx.fillStyle = "#2b2118"; ctx.fillText(text, tx, ty);
  };
  const lab = opts.dimText || {};
  dim(xEdge, lab.L || `${L} mm`);
  dim(yEdge, lab.B || `${B} mm`);
  dim(zEdge, lab.H || `${H} mm`);
}

// Convenience: render to a fresh canvas element (for cards and the PDF).
export function snapshot(model, view, w, h, dpr = 2, opts = {}) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);
  if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, w, h); }
  draw(ctx, w, h, model, view, opts);
  return c;
}
