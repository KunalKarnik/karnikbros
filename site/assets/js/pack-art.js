// Drawn placeholder pictures for packs and pack items, until real photos are added
// (the Sheet's "photo" column; files in /img/packs/). Simple line icons on a 24 x 24 grid.
const P = {
  mug: '<path d="M5 6h11v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M16 9h2a2 2 0 0 1 0 5h-2"/>',
  bottle: '<path d="M10 2h4v3l1 2v13a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V7l1-2z"/><path d="M9 11h6"/>',
  shirt: '<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z"/>',
  cap: '<path d="M4 15a8 8 0 0 1 16 0z"/><path d="M4 15h17l-1 2H4z"/>',
  bag: '<rect x="5" y="6" width="14" height="15" rx="3"/><path d="M9 6V4h6v2M8 13h8v4H8z"/>',
  tote: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l2 2M14 9l2 2"/>',
  mousepad: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="9" width="5" height="7" rx="2.5"/>',
  coaster: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/>',
  cushion: '<path d="M5 5c3 1 11 1 14 0-1 3-1 11 0 14-3-1-11-1-14 0 1-3 1-11 0-14z"/>',
  frame: '<rect x="4" y="3" width="16" height="18" rx="1"/><rect x="7" y="6" width="10" height="9"/><path d="m7 15 3-4 3 3 2-2 2 3"/>',
  card: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M6 10h7M6 13h5"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 9h16M8 3v4M16 3v4M8 13h2M12 13h2M8 16h2"/>',
  gift: '<rect x="4" y="9" width="16" height="11"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1s6 1 6 1c0 0 6 2 6-1s-4-3-6 1"/>',
  diary: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 3v18M12 8h4"/>',
  folder: '<path d="M3 6h7l2 2h9v11H3z"/>',
  pen: '<path d="m4 20 1-4L16 5l3 3L8 19z"/><path d="m14 7 3 3"/>',
  idcard: '<rect x="5" y="4" width="14" height="17" rx="1.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17c1-2 7-2 8 0M10 2h4"/>',
  lanyard: '<path d="M7 2l5 9 5-9"/><rect x="8" y="11" width="8" height="10" rx="1"/>',
  badge: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 11h10M7 14h6"/>',
  deskplate: '<path d="M4 18 7 9h10l3 9z"/><path d="M9 13h6"/>',
  qr: '<rect x="6" y="3" width="12" height="14" rx="1"/><path d="M9 6h2v2H9zM13 6h2v2h-2zM9 10h2v2H9zM13 11h2v2M8 21l4-4 4 4"/>',
  nameplate: '<rect x="2" y="8" width="20" height="8" rx="1"/><circle cx="4.5" cy="12" r=".6"/><circle cx="19.5" cy="12" r=".6"/><path d="M7 12h10"/>',
  sign: '<rect x="4" y="3" width="16" height="12" rx="1"/><path d="M12 6v4M12 12v.5M12 15v6"/>',
  glow: '<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M6 12h8M11 9l3 3-3 3M17 10v4"/>',
  plan: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 11h8V4M11 15h10M15 15v5M7 15l2 2"/>',
  board: '<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M7 8h10M7 11h7M8 17l-1 4M16 17l1 4"/>',
  label: '<path d="M3 8 8 3h13v13l-5 5H3z"/><circle cx="8" cy="8" r="1.2"/><path d="M8 14h8M8 17h5"/>',
  window: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M12 3v18M3 12h18M6 7h3"/>',
  led: '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 10v4h3M12 10v4M15 10v4h3"/>',
  letters: '<path d="M3 19 7 5l4 14M4.5 14h5M14 5v14h4a3.5 3.5 0 0 0 0-7h-4 3a3 3 0 0 0 0-7z"/>',
  pipe: '<path d="M2 9h20v6H2z"/><path d="M7 9v6M11 9v6M15 12h4M17 10l2 2-2 2"/>',
  tape: '<circle cx="11" cy="12" r="7"/><circle cx="11" cy="12" r="2.5"/><path d="M18 12h4v5h-4"/>',
  standee: '<rect x="7" y="2" width="10" height="17" rx="1"/><path d="M5 21h14M12 19v2M9 6h6M9 9h4"/>',
  backdrop: '<path d="M2 4h20M4 4v14M20 4v14M2 20h20"/><path d="M7 9h10M8 12h8"/>',
  banner: '<path d="M3 5h18v10H3z"/><path d="M3 5v16M21 5v16M7 9h10M7 12h6"/>',
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0z"/><path d="M8 5H5a3 3 0 0 0 3 4M16 5h3a3 3 0 0 1-3 4M12 13v4M8 21h8l-1-4H9z"/>',
  medal: '<path d="m8 2 4 7 4-7"/><circle cx="12" cy="15" r="6"/><path d="m12 12 1 2h2l-1.5 1.5.5 2-2-1-2 1 .5-2L9 14h2z"/>',
  certificate: '<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M7 8h10M7 11h6"/><circle cx="16" cy="15" r="2.5"/><path d="m15 17-1 4 2-1 2 1-1-4"/>',
  extinguisher: '<rect x="8" y="7" width="8" height="14" rx="3"/><path d="M12 7V4M9 4h6l3 2M12 4l-3-1"/>',
  fireball: '<circle cx="12" cy="13" r="7"/><path d="M12 6c2 2 3 4 0 7-2-2-1-4 0-7zM5 13h14"/>',
  blanket: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 3v4h6V3M8 21v-3h8v3"/>',
  bucket: '<path d="M5 8h14l-2 12H7z"/><path d="M5 8a7 4 0 0 1 14 0"/>',
  hooter: '<path d="M4 9h4l6-5v16l-6-5H4z"/><path d="M17 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>',
  light: '<rect x="3" y="8" width="18" height="8" rx="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/><path d="M12 4v2"/>',
  torch: '<path d="M4 9h8l8-3v12l-8-3H4z"/><path d="M8 9v6"/>',
  megaphone: '<path d="M3 10v4h3l10 5V5L6 10z"/><path d="M6 14l1 6h3l-1-5M19 10v4"/>',
  radio: '<rect x="7" y="6" width="10" height="16" rx="2"/><path d="M14 6V2M10 10h4M10 14h4M10 17h4"/>',
  cone: '<path d="M10 3h4l4 16H6z"/><path d="M8 11h8M7 15h10M4 21h16"/>',
  barricade: '<rect x="2" y="7" width="20" height="6"/><path d="m5 7 4 6M11 7l4 6M17 7l4 6M5 13v8M19 13v8"/>',
  jammer: '<circle cx="9" cy="14" r="6"/><circle cx="9" cy="14" r="2"/><path d="M15 14h6M18 6v12"/>',
  mirror: '<circle cx="12" cy="9" r="7"/><path d="M9 6a4 4 0 0 1 4-1M12 16v6"/>',
  stretcher: '<path d="M2 12h20M4 12v5M20 12v5M7 12V9h10v3"/><circle cx="4" cy="19" r="1.5"/><circle cx="20" cy="19" r="1.5"/>',
  wheelchair: '<circle cx="10" cy="15" r="6"/><circle cx="10" cy="3.5" r="1.5"/><path d="M10 6v8h6l2 6"/>',
  firstaid: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M9 6V4h6v2M12 10v6M9 13h6"/>',
  box: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 9h8M12 13v3"/>',
  cabinet: '<rect x="5" y="2" width="14" height="20" rx="1"/><path d="M12 2v20M10 11v2M14 11v2"/>',
  drum: '<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3 2.5 7 2.5s7-1.1 7-2.5V5M5 10c0 1.4 3 2.5 7 2.5s7-1.1 7-2.5"/>',
  helmet: '<path d="M4 16a8 8 0 0 1 16 0z"/><path d="M2 16h20v2H2zM12 8v4"/>',
  vest: '<path d="M8 3 5 6v15h5V9l2 3 2-3v12h5V6l-3-3-2 4h-4z"/><path d="M5 14h5M14 14h5"/>',
};

export function icon(name, cls = "ic") {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.box}</svg>`;
}

// A pack cover: its three icons on a soft tint of the pack colour.
export function cover(pack) {
  const [a, b, c] = [...pack.icons, "box", "box", "box"];
  return `<div class="pk-cover" style="--pk:${pack.colour}">
    <span class="c1">${icon(a)}</span><span class="c2">${icon(b)}</span><span class="c3">${icon(c)}</span>
  </div>`;
}
