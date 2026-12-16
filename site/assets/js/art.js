// Simple drawn pictures for catalogue items that have no photo yet.
const S = (inner) => `<svg viewBox="0 0 160 120" aria-hidden="true" class="art">${inner}</svg>`;
const ART = {
  display_frame: S(`<rect x="44" y="14" width="72" height="92" rx="2" fill="#c9ced3"/><rect x="50" y="20" width="60" height="80" fill="#fff"/>
    <rect x="56" y="28" width="48" height="8" fill="#c4161c"/><rect x="56" y="42" width="40" height="3" fill="#9aa0a6"/><rect x="56" y="49" width="44" height="3" fill="#9aa0a6"/><rect x="56" y="56" width="36" height="3" fill="#9aa0a6"/>
    <rect x="56" y="66" width="48" height="26" fill="#eef0f2"/><path d="M44 14l6 6M116 14l-6 6M44 106l6-6M116 106l-6-6" stroke="#a7adb3"/>`),
  led_sign: S(`<rect x="18" y="30" width="124" height="54" rx="4" fill="#1f2328"/><rect x="24" y="36" width="112" height="42" rx="2" fill="#fff8e1"/>
    <text x="80" y="64" text-anchor="middle" font-size="18" font-weight="700" fill="#c4161c" font-family="sans-serif">OPEN</text>
    <path d="M30 92h100" stroke="#f2c200" stroke-width="2" opacity=".5"/><path d="M50 84v14M110 84v14" stroke="#6c7279" stroke-width="3"/>`),
  acrylic_sandwich: S(`<rect x="30" y="26" width="100" height="66" rx="3" fill="rgba(190,220,235,.55)" stroke="#86b4c9"/><rect x="38" y="34" width="84" height="50" fill="#fff"/>
    <rect x="46" y="44" width="50" height="7" fill="#1f4e9c"/><rect x="46" y="57" width="64" height="3" fill="#9aa0a6"/><rect x="46" y="64" width="54" height="3" fill="#9aa0a6"/>
    ${[[36, 32], [124, 32], [36, 86], [124, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#d3d7db" stroke="#7d838a"/>`).join("")}`),
  floor_tape: S(`<ellipse cx="62" cy="60" rx="34" ry="34" fill="#f2c200"/><ellipse cx="62" cy="60" rx="14" ry="14" fill="#f4f4f2"/><ellipse cx="62" cy="60" rx="9" ry="9" fill="#d9c08a"/>
    <path d="M90 76 150 96v14L84 88z" fill="#f2c200"/><path d="M98 79l6 20M110 83l6 20M122 87l6 20M134 91l6 18" stroke="#111" stroke-width="5"/>`),
  fabric_print: S(`<path d="M40 16v92" stroke="#6c7279" stroke-width="3"/><path d="M42 20c20-6 34 6 54 0s30-4 42 2v46c-12-6-22-8-42-2s-34-6-54 0z" fill="#c4161c"/>
    <path d="M42 34c20-6 34 6 54 0s30-4 42 2v10c-12-6-22-8-42-2s-34-6-54 0z" fill="#fff" opacity=".9"/>`),
  print_board: S(`<rect x="36" y="20" width="88" height="80" rx="2" fill="#fff" stroke="#d6d6d6"/><rect x="36" y="20" width="88" height="16" fill="#1e7a3c"/><rect x="46" y="46" width="68" height="4" fill="#9aa0a6"/><rect x="46" y="56" width="58" height="4" fill="#9aa0a6"/><rect x="46" y="66" width="64" height="4" fill="#9aa0a6"/>`),
};
export const art = (finish) => ART[finish] || ART.print_board;
