/* ============================================================
   القلعة — طبقة العرض (مشاهد الغرف، سكان متحركون، واجهة القلعة)
   ============================================================ */

import { ROOMS, cycleFor, arCount } from './data.js';
import { icon } from './icons.js';
import { resCap, popCap, fmt, rates, alivePop } from './engine.js';

/* ------------------------------ أدوات لون ------------------------------ */
function shade(hex, amt = -0.2) {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r * (1 + amt))));
  g = Math.max(0, Math.min(255, Math.round(g * (1 + amt))));
  b = Math.max(0, Math.min(255, Math.round(b * (1 + amt))));
  return `rgb(${r},${g},${b})`;
}

/* ------------------------------ سبرايت الساكن ------------------------------ */
export function dwellerSVG(d) {
  const L = d.look;
  const hair = L.hair;
  const suit = L.suit;
  const torso = d.female
    ? 'M11.8 22h8.4a2.6 2.6 0 0 1 2.6 2.6v10.2a2.6 2.6 0 0 1-2.6 2.6h-8.4a2.6 2.6 0 0 1-2.6-2.6V24.6A2.6 2.6 0 0 1 11.8 22z'
    : 'M10.6 22h10.8a3 3 0 0 1 3 3v9.6a3 3 0 0 1-3 3H10.6a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3z';

  const styles = {
    short: `<path d="M9.4 11.8C9.4 7.4 12.4 4.8 16 4.8s6.6 2.6 6.6 7c-1.6-2.2-3.6-3-6.6-3s-5 .8-6.6 3z" fill="${hair}"/>`,
    buzz: `<path d="M9.9 10.6c.4-3.4 2.9-5.2 6.1-5.2s5.7 1.8 6.1 5.2c-2-1.3-3.9-1.8-6.1-1.8s-4.1.5-6.1 1.8z" fill="${hair}"/>`,
    bun: `<path d="M9.4 11.8C9.4 7.4 12.4 4.8 16 4.8s6.6 2.6 6.6 7c-1.6-2.2-3.6-3-6.6-3s-5 .8-6.6 3z" fill="${hair}"/><circle cx="16" cy="3.6" r="2.8" fill="${hair}"/><circle cx="16" cy="3.6" r="1.1" fill="${shade(hair, 0.3)}"/>`,
    long: `<path d="M9.2 12C9.2 7.2 12.3 4.6 16 4.6s6.8 2.6 6.8 7.4v5.2c0 1.4-1.2 2.4-2.4 1.9V12c-1.6-2-3.4-2.7-6.4-2.7S10.6 10 10.6 12v7.1c-1.2.5-2.4-.5-2.4-1.9z" fill="${hair}"/>`,
    pony: `<path d="M9.4 11.8C9.4 7.4 12.4 4.8 16 4.8s6.6 2.6 6.6 7c-1.6-2.2-3.6-3-6.6-3s-5 .8-6.6 3z" fill="${hair}"/><path d="M22 8.4c2.4.6 3.4 2.6 3 5.4-.3 2.2-1.4 3.6-2.6 3.4-1-.2-1.2-1.4-.4-2.4.9-1.2 1-2.4.4-3.6z" fill="${hair}"/>`,
    curly: `<path d="M10 11.6c-.6-2.4.4-5 2.4-6 1-.5 2-.6 3.6-.6s2.6.1 3.6.6c2 1 3 3.6 2.4 6-1-1.6-2.2-2.4-3.4-2.6-1.4-.2-2.2.2-2.6.2s-1.2-.4-2.6-.2c-1.2.2-2.4 1-3.4 2.6z" fill="${hair}"/><circle cx="11" cy="9.4" r="1.7" fill="${hair}"/><circle cx="21" cy="9.4" r="1.7" fill="${hair}"/>`,
  };

  const weapon = d.weapon
    ? `<rect x="23.2" y="30.4" width="6.2" height="2.1" rx="1" fill="#2b3236"/><rect x="26.6" y="32" width="2" height="4" rx="1" fill="#20262a"/>`
    : '';

  return `<svg class="dw-svg" viewBox="0 0 32 58" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="16" cy="55.4" rx="8.4" ry="2.1" fill="#000" opacity=".35"/>
    <rect x="11.4" y="36" width="4.3" height="16" rx="2.1" fill="#2d3438"/>
    <rect x="16.6" y="36" width="4.3" height="16" rx="2.1" fill="#2d3438"/>
    <rect x="10.5" y="49.4" width="6.2" height="5.4" rx="2.2" fill="#171c1e"/>
    <rect x="15.6" y="49.4" width="6.2" height="5.4" rx="2.2" fill="#171c1e"/>
    <path d="${torso}" fill="${suit}"/>
    <path d="${torso}" fill="#000" opacity=".16" transform="translate(1.6 0)"/>
    <rect x="7.6" y="25.6" width="17" height="2.6" fill="${L.accent}" opacity=".92"/>
    <rect x="6.2" y="23.6" width="3.6" height="13.4" rx="1.8" fill="${shade(suit, -0.12)}"/>
    <rect x="22.2" y="23.6" width="3.6" height="13.4" rx="1.8" fill="${shade(suit, -0.12)}"/>
    <circle cx="8" cy="38" r="1.9" fill="${L.skin}"/>
    <circle cx="24" cy="38" r="1.9" fill="${L.skin}"/>
    ${weapon}
    <rect x="13.8" y="17.6" width="4.6" height="4.4" fill="${shade(L.skin, -0.16)}"/>
    <ellipse cx="16" cy="12.4" rx="6.1" ry="6.7" fill="${L.skin}"/>
    <ellipse cx="16" cy="13.4" rx="5.2" ry="5.6" fill="${shade(L.skin, 0.06)}" opacity=".55"/>
    ${styles[L.style] || styles.short}
    <circle cx="13.9" cy="12.6" r=".78" fill="#1c1916"/>
    <circle cx="18.1" cy="12.6" r=".78" fill="#1c1916"/>
    <path d="M14.9 15.7q1.15.95 2.2 0" stroke="#8a4b3c" stroke-width=".7" fill="none" stroke-linecap="round"/>
    ${L.glasses ? '<rect x="11.6" y="10.9" width="8.8" height="3.4" rx="1.3" fill="none" stroke="#232b2e" stroke-width=".9"/><path d="M16 12.6h.01" stroke="#232b2e" stroke-width=".9"/>' : ''}
  </svg>`;
}

/* ------------------------------ مشاهد الغرف ------------------------------ */
function baseScene(accent = '#f0c34a') {
  return `
  <rect width="140" height="120" fill="url(#gWall)"/>
  <g opacity=".45" stroke="#0b1011" stroke-width="1">
    <path d="M0 26h140M0 52h140M0 78h140"/>
    <path d="M26 0v26M72 26v26M112 52v26M48 78v16M120 0v26"/>
  </g>
  <rect x="0" y="92" width="140" height="28" fill="url(#gFloor)"/>
  <g opacity=".4" stroke="#141a1b" stroke-width=".8">
    <path d="M0 99h140M0 106h140M0 113h140"/>
  </g>
  <g opacity=".6">
    <rect x="0" y="8" width="140" height="4.5" fill="url(#gMetal)"/>
    <rect x="12" y="4" width="4" height="10" rx="1" fill="#4a5457"/>
    <rect x="124" y="4" width="4" height="10" rx="1" fill="#4a5457"/>
    <rect x="0" y="86" width="140" height="3.5" fill="#171f21"/>
  </g>
  <ellipse cx="70" cy="14" rx="52" ry="34" fill="url(#gLamp)"/>
  <g>
    <rect x="62" y="3" width="16" height="3" rx="1.4" fill="#66737a"/>
    <rect x="68" y="6" width="4" height="4" fill="#394548"/>
    <rect x="64.5" y="9.4" width="11" height="2.2" rx="1" fill="#ffdc96"/>
  </g>
  <g opacity=".18" fill="${accent}"><rect x="3" y="30" width="2" height="56"/><rect x="135" y="30" width="2" height="56"/></g>`;
}

function pipes(x, y, w, h = 4) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6" fill="url(#gMetal)"/><circle cx="${x + 4}" cy="${y + h / 2}" r="2" fill="#5c686b" stroke="#2c3639" stroke-width=".6"/>`;
}

const SCENES = {
  power: () => `${baseScene('#f0c34a')}
    ${pipes(0, 26, 140, 5)}
    <g>
      <rect x="18" y="46" width="46" height="52" rx="5" fill="url(#gMetalDark)" stroke="#0b1112" stroke-width="1.4"/>
      <rect x="22" y="50" width="38" height="6" rx="2" fill="#11181a"/>
      <circle cx="41" cy="74" r="14" fill="#121a1c" stroke="#6c7a7d" stroke-width="1.5"/>
      <circle cx="41" cy="74" r="7.5" fill="#e8bf4a" opacity=".85" class="art-pulse"/>
      <circle cx="41" cy="74" r="3" fill="#fff0bd" opacity=".9"/>
      <g class="art-spin" style="transform-origin:41px 74px"><path d="M41 63v22M30 74h22M33.5 66.5l15 15M48.5 66.5l-15 15" stroke="#2a3437" stroke-width="1"/></g>
      <rect x="22" y="90" width="38" height="4" fill="#f0c34a" opacity=".5"/>
      <g fill="#0e1415"><rect x="24" y="86" width="34" height="3"/></g>
    </g>
    <g>
      <rect x="76" y="46" width="46" height="52" rx="5" fill="url(#gMetalDark)" stroke="#0b1112" stroke-width="1.4"/>
      <rect x="80" y="50" width="38" height="6" rx="2" fill="#11181a"/>
      <circle cx="99" cy="74" r="14" fill="#121a1c" stroke="#6c7a7d" stroke-width="1.5"/>
      <circle cx="99" cy="74" r="7.5" fill="#e8bf4a" opacity=".8" class="art-pulse" style="animation-delay:.6s"/>
      <circle cx="99" cy="74" r="3" fill="#fff0bd" opacity=".9"/>
      <g class="art-spin" style="transform-origin:99px 74px;animation-direction:reverse"><path d="M99 63v22M88 74h22M91.5 66.5l15 15M106.5 66.5l-15 15" stroke="#2a3437" stroke-width="1"/></g>
      <rect x="80" y="90" width="38" height="4" fill="#f0c34a" opacity=".5"/>
    </g>
    <g class="art-flicker"><rect x="40" y="30" width="60" height="10" rx="2" fill="#1b2325" stroke="#3d4a4d" stroke-width=".8"/><text x="70" y="37.6" text-anchor="middle" font-size="6" fill="#f0c34a" font-family="Rajdhani,sans-serif">PWR · 2.4 MW</text></g>
    <path d="M18 96h104" stroke="#12191a" stroke-width="2"/>
    <g fill="#12191a"><rect x="12" y="34" width="8" height="14" rx="1"/><rect x="120" y="34" width="8" height="14" rx="1"/></g>`,
  diner: () => `${baseScene('#e08a4a')}
    ${pipes(0, 24, 140, 4)}
    <g>
      <rect x="16" y="34" width="44" height="3.4" fill="#4a5457"/>
      <g>${[0, 1, 2].map((i) => `<rect x="${19 + i * 13}" y="28" width="7" height="7" rx="1.5" fill="#8fa1a6" opacity=".8"/><rect x="${20.5 + i * 13}" y="30" width="4" height="3" fill="#d9a45b"/>`).join('')}</g>
    </g>
    <g>
      <rect x="24" y="76" width="92" height="5" rx="2" fill="#8b6339"/>
      <rect x="24" y="81" width="92" height="13" fill="#5c4026"/>
      <g stroke="#3d2a18" stroke-width="1"><path d="M40 81v13M58 81v13M76 81v13M94 81v13"/></g>
      <rect x="30" y="68" width="24" height="9" rx="3" fill="#3a4345"/>
      <ellipse cx="42" cy="68" rx="12" ry="2.6" fill="#4c585b"/>
      <path d="M36 64q3-4 0-8M44 64q3-4 0-8" stroke="#cfe4e8" stroke-width="1.4" fill="none" opacity=".45" class="art-steam"/>
      <circle cx="80" cy="69" r="7" fill="#3a4345"/><ellipse cx="80" cy="65" rx="7" ry="2.2" fill="#5a686c"/>
      <path d="M75 62q3-4 0-7M83 62q3-4 0-7" stroke="#cfe4e8" stroke-width="1.3" fill="none" opacity=".4" class="art-steam" style="animation-delay:.8s"/>
      <rect x="94" y="64" width="16" height="12" rx="2" fill="#7d8a8d"/>
      <g fill="#e8b04b"><rect x="96" y="66" width="12" height="1.6"/><rect x="96" y="69" width="12" height="1.6"/></g>
      <path d="M24 94h92" stroke="#2b1d11" stroke-width="2"/>
    </g>
    <g><rect x="104" y="36" width="22" height="18" rx="2" fill="#1f2729" stroke="#3f4c4f"/><g fill="#d9a45b" opacity=".7"><rect x="107" y="39" width="16" height="2.4"/><rect x="107" y="44" width="11" height="2.4"/></g></g>
    <g fill="#3d4749"><circle cx="66" cy="44" r="1.2"/><circle cx="72" cy="44" r="1.2"/></g>`,
  water: () => `${baseScene('#54b6e6')}
    ${pipes(0, 22, 140, 5)}
    <g>
      <rect x="22" y="38" width="50" height="54" rx="4" fill="#25333a" stroke="#4d6066" stroke-width="1.6"/>
      <rect x="26" y="46" width="42" height="42" fill="#0f222b"/>
      <rect x="26" y="58" width="42" height="30" fill="url(#gWater)" opacity=".82" class="art-wave"/>
      <g fill="#d6f4ff" opacity=".55" class="art-bubbles">
        <circle cx="34" cy="76" r="1.6"/><circle cx="43" cy="66" r="1.2"/><circle cx="56" cy="72" r="1.8"/><circle cx="62" cy="62" r="1"/>
      </g>
      <rect x="26" y="46" width="42" height="42" fill="url(#gGlass)"/>
      <g stroke="#5b6d72" stroke-width="1.4" fill="none"><path d="M30 40h34M30 90h34"/></g>
      <text x="47" y="52" text-anchor="middle" font-size="5.4" fill="#bfe6f2" font-family="Rajdhani,sans-serif">H₂O · 2,400 L</text>
    </g>
    <g>
      <rect x="86" y="50" width="10" height="42" rx="2" fill="url(#gMetalDark)" stroke="#0e1415"/>
      <rect x="84" y="62" width="34" height="8" rx="2" fill="url(#gMetal)"/>
      <rect x="108" y="50" width="10" height="42" rx="2" fill="url(#gMetalDark)" stroke="#0e1415"/>
      <circle cx="103" cy="66" r="9" fill="none" stroke="#93a6aa" stroke-width="2.4" class="art-spin" style="transform-origin:103px 66px"/>
      <path d="M94 66h18M103 57v18" stroke="#93a6aa" stroke-width="1.6"/>
      <circle cx="101.5" cy="42" r="6" fill="#1c2629" stroke="#5d6d72" stroke-width="1.2"/>
      <path d="M101.5 42l3.4-2.4" stroke="#e8745c" stroke-width="1.2"/>
      <rect x="86" y="90" width="34" height="4" fill="#54b6e6" opacity=".35"/>
    </g>
    <path d="M74 60h10M120 70h8" stroke="#5b6d72" stroke-width="3"/>`,
  living: () => `${baseScene('#c98f5e')}
    <g>
      <rect x="12" y="58" width="52" height="4" rx="1.6" fill="#7c5b3c"/>
      <rect x="12" y="82" width="52" height="4" rx="1.6" fill="#7c5b3c"/>
      <rect x="14" y="52" width="48" height="6" rx="2" fill="#8a5f42"/>
      <rect x="14" y="76" width="48" height="6" rx="2" fill="#8a5f42"/>
      <rect x="16" y="48" width="16" height="6" rx="2" fill="#d9c9a8"/>
      <rect x="16" y="72" width="16" height="6" rx="2" fill="#cbb997"/>
      <rect x="34" y="50" width="28" height="7" rx="2" fill="#546a72"/>
      <rect x="34" y="74" width="28" height="7" rx="2" fill="#4a5c63"/>
      <g stroke="#3a2a1c" stroke-width="1.4"><path d="M14 58v24M62 58v24M14 88h6M56 88h6"/></g>
      <rect x="12" y="88" width="52" height="3" fill="#2c2119" opacity=".6"/>
    </g>
    <g>
      <ellipse cx="96" cy="92" rx="26" ry="6" fill="#6d4b39" opacity=".8"/>
      <ellipse cx="96" cy="92" rx="18" ry="4" fill="#8a6248" opacity=".7"/>
      <rect x="82" y="62" width="30" height="22" rx="2" fill="#1e2729" stroke="#46545a"/>
      <rect x="85" y="65" width="24" height="16" fill="#2b3a3e"/>
      <text x="97" y="76" text-anchor="middle" font-size="6" fill="#c9a15c" font-family="Tajawal,sans-serif">القلعة</text>
      <rect x="88" y="48" width="18" height="4" rx="2" fill="#5d6d72"/>
      <path d="M97 48V38" stroke="#5d6d72" stroke-width="2"/>
      <circle cx="97" cy="36" r="4" fill="#ffd88a" opacity=".9" class="art-pulse"/>
    </g>
    <g fill="#3c2a1d" opacity=".55"><rect x="70" y="34" width="10" height="6" rx="1"/><rect x="118" y="30" width="8" height="8" rx="1"/></g>`,
  storage: () => `${baseScene('#a89a7a')}
    <g>
      <rect x="8" y="36" width="58" height="4" fill="#5a6366"/>
      <rect x="8" y="66" width="58" height="4" fill="#5a6366"/>
      <g fill="#8b6a44" stroke="#4e3a25" stroke-width="1">
        <rect x="11" y="24" width="16" height="12" rx="1"/><rect x="30" y="22" width="14" height="14" rx="1"/><rect x="47" y="26" width="16" height="10" rx="1"/>
        <rect x="12" y="52" width="20" height="14" rx="1"/><rect x="36" y="56" width="24" height="10" rx="1"/>
      </g>
      <g stroke="#3a2a1a" stroke-width=".8" opacity=".7"><path d="M11 30h16M30 29h14M47 31h16M12 59h20M36 61h24"/></g>
    </g>
    <g>
      <ellipse cx="94" cy="90" rx="16" ry="4" fill="#000" opacity=".3"/>
      <rect x="78" y="66" width="30" height="26" rx="6" fill="#6d5a3e" stroke="#3d3122" stroke-width="1.4"/>
      <rect x="78" y="72" width="30" height="3" fill="#3d3122" opacity=".6"/>
      <rect x="78" y="82" width="30" height="3" fill="#3d3122" opacity=".6"/>
      <rect x="90" y="64" width="6" height="4" rx="1" fill="#8d7752"/>
      <rect x="112" y="76" width="18" height="16" rx="2" fill="#7d6544" stroke="#3d3122"/>
      <path d="M112 82h18M112 87h18" stroke="#3d3122" stroke-width=".8" opacity=".7"/>
    </g>
    <g fill="#5a6366" opacity=".7"><rect x="68" y="30" width="4" height="18"/><rect x="104" y="28" width="3" height="14"/></g>
    <g><text x="70" y="44" font-size="5" fill="#c6b58f" font-family="Tajawal,sans-serif">مخزون</text></g>`,
  medbay: () => `${baseScene('#e07070')}
    <g>
      <rect x="14" y="70" width="62" height="6" rx="2" fill="#717f83"/>
      <rect x="14" y="76" width="62" height="14" rx="3" fill="#556468"/>
      <rect x="18" y="64" width="20" height="8" rx="3" fill="#dfe9e8"/>
      <rect x="16" y="88" width="6" height="6" fill="#3a4649"/><rect x="68" y="88" width="6" height="6" fill="#3a4649"/>
      <path d="M22 62q4-6 0-12" stroke="#a9c9d1" stroke-width="1" fill="none" opacity=".5"/>
    </g>
    <g>
      <rect x="86" y="54" width="30" height="22" rx="3" fill="#1c2528" stroke="#4a585c"/>
      <polyline points="89,68 95,68 98,58 102,72 106,62 112,62" fill="none" stroke="#6fe0a0" stroke-width="1.2" class="art-heartbeat"/>
      <rect x="88" y="56" width="26" height="3" fill="#0d1416"/>
    </g>
    <g>
      <rect x="94" y="22" width="16" height="16" rx="2" fill="#e07070" opacity=".9"/>
      <path d="M99 26h6v4h4v6h-4v4h-6v-4h-4v-6h4z" fill="#fff" opacity=".9"/>
    </g>
    <g>
      <rect x="78" y="46" width="3" height="34" fill="#8c9a9e"/>
      <rect x="72" y="46" width="15" height="3" rx="1.4" fill="#8c9a9e"/>
      <path d="M76 50v6c0 2 2 3 4 3" stroke="#cfe0e2" stroke-width="1" fill="none"/>
      <rect x="70" y="58" width="6" height="9" rx="2" fill="#a9c9d1" opacity=".8"/>
    </g>
    <g fill="#3f4c50"><rect x="20" y="40" width="20" height="14" rx="2"/><path d="M23 44h14M23 48h9" stroke="#8fa3a6" stroke-width="1"/></g>`,
  lab: () => `${baseScene('#8fd18a')}
    <g>
      <rect x="18" y="74" width="72" height="5" rx="2" fill="#7d8a8d"/>
      <rect x="18" y="79" width="72" height="12" fill="#4d5a5d"/>
      <g stroke="#354245" stroke-width="1"><path d="M36 79v12M54 79v12M72 79v12"/></g>
      <g>
        <path d="M28 56h10v10l6 8H22l6-8z" fill="#9fe6ff" opacity=".35" stroke="#c9eef7" stroke-width=".9"/>
        <rect x="24" y="70" width="18" height="4" fill="#7fd18a" opacity=".8"/>
        <circle cx="30" cy="66" r="1.2" fill="#c9f7c9" class="art-pulse"/><circle cx="34" cy="62" r=".9" fill="#c9f7c9" class="art-pulse" style="animation-delay:.5s"/>
      </g>
      <g>
        <path d="M50 60h8v6l5 8H45l5-8z" fill="#e6a3ff" opacity=".4" stroke="#e3c6f7" stroke-width=".9"/>
        <rect x="47" y="70" width="14" height="4" fill="#b48ce0" opacity=".85"/>
      </g>
      <g>
        <rect x="66" y="62" width="12" height="12" rx="2" fill="#3b4a4d" stroke="#6c7d80"/>
        <circle cx="72" cy="68" r="2.4" fill="#8fd18a" class="art-pulse"/>
      </g>
    </g>
    <g>
      <rect x="96" y="34" width="30" height="22" rx="2" fill="#1d2628" stroke="#46545a"/>
      <g fill="#8fd18a" opacity=".65"><rect x="99" y="38" width="24" height="2"/><rect x="99" y="43" width="17" height="2"/><rect x="99" y="48" width="21" height="2"/></g>
      <text x="111" y="30" text-anchor="middle" font-size="5" fill="#9fb0ae" font-family="Rajdhani">RAD-X</text>
    </g>
    <g fill="#3f4c50"><rect x="88" y="82" width="22" height="10" rx="2"/><circle cx="99" cy="87" r="2.4" fill="#8fd18a"/></g>
    <path d="M0 26h140" stroke="#4b5b5d" stroke-width="1" opacity=".4"/>`,
  radio: () => `${baseScene('#b48ce0')}
    <g>
      <rect x="20" y="76" width="86" height="5" rx="2" fill="#7d8a8d"/>
      <rect x="20" y="81" width="86" height="11" fill="#46535a"/>
      <g stroke="#2f3b3f" stroke-width="1"><path d="M42 81v11M64 81v11M86 81v11"/></g>
    </g>
    <g>
      <rect x="58" y="52" width="40" height="24" rx="2.5" fill="#1a2225" stroke="#4c5a5f"/>
      <rect x="61" y="55" width="34" height="18" fill="#101a1d"/>
      <g fill="#b48ce0">
        <rect x="64" y="64" width="2.6" height="7" class="art-eq" style="animation-delay:0s"/>
        <rect x="68" y="59" width="2.6" height="12" class="art-eq" style="animation-delay:.2s"/>
        <rect x="72" y="62" width="2.6" height="9" class="art-eq" style="animation-delay:.4s"/>
        <rect x="76" y="57" width="2.6" height="14" class="art-eq" style="animation-delay:.1s"/>
        <rect x="80" y="63" width="2.6" height="8" class="art-eq" style="animation-delay:.3s"/>
        <rect x="84" y="60" width="2.6" height="11" class="art-eq" style="animation-delay:.5s"/>
        <rect x="88" y="66" width="2.6" height="5" class="art-eq" style="animation-delay:.2s"/>
      </g>
      <text x="78" y="50" text-anchor="middle" font-size="4.6" fill="#b48ce0" font-family="Rajdhani">ON AIR</text>
    </g>
    <g>
      <rect x="36" y="64" width="3" height="12" fill="#8c9a9e"/>
      <path d="M30 64h15v-7a7 7 0 0 0-15 0z" fill="#95a3a7" stroke="#5a686c" stroke-width=".8"/>
      <rect x="32" y="58" width="11" height="4" rx="2" fill="#3d4a4d"/>
      <ellipse cx="37.5" cy="76" rx="7" ry="2" fill="#2c3639"/>
    </g>
    <g>
      <path d="M118 40v50" stroke="#5b6b6e" stroke-width="2.4"/>
      <path d="M112 44l6-6 6 6M112 54l6-6 6 6M112 64l6-6 6 6" stroke="#b48ce0" stroke-width="1.4" fill="none" opacity=".8"/>
      <circle cx="118" cy="38" r="2.6" fill="#e8b6ff" class="art-pulse"/>
    </g>`,
  gym: () => `${baseScene('#7fb7a8')}
    <g>
      <rect x="14" y="88" width="118" height="4" fill="#3f4a4c" opacity=".5"/>
      <ellipse cx="70" cy="92" rx="46" ry="5" fill="#39494a" opacity=".5"/>
      <g>
        <rect x="16" y="58" width="4" height="34" fill="#717f83"/>
        <rect x="44" y="58" width="4" height="34" fill="#717f83"/>
        <rect x="10" y="62" width="44" height="4" rx="2" fill="#9aa8ab"/>
        <circle cx="14" cy="64" r="7" fill="#2c3639" stroke="#6d7b7e" stroke-width="1.4"/>
        <circle cx="50" cy="64" r="7" fill="#2c3639" stroke="#6d7b7e" stroke-width="1.4"/>
        <rect x="16" y="78" width="32" height="3" fill="#8d9b9e" opacity=".7"/>
      </g>
      <g>
        <rect x="62" y="82" width="42" height="4" rx="2" fill="#8a5f42"/>
        <rect x="66" y="86" width="3" height="10" fill="#5c412c"/><rect x="97" y="86" width="3" height="10" fill="#5c412c"/>
        <rect x="98" y="70" width="3" height="14" fill="#717f83"/>
        <circle cx="99.5" cy="66" r="5" fill="#2c3639" stroke="#6d7b7e"/>
      </g>
      <g>
        <path d="M116 22v14" stroke="#5b6b6e" stroke-width="2"/>
        <rect x="107" y="36" width="18" height="34" rx="8" fill="#6d4b39" stroke="#3d2a1c" stroke-width="1.4"/>
        <rect x="109" y="42" width="14" height="5" rx="2" fill="#8a6248"/>
      </g>
    </g>
    <g fill="#5b6b6e" opacity=".5"><rect x="20" y="30" width="3" height="20"/><rect x="26" y="34" width="3" height="16"/></g>`,
  workshop: () => `${baseScene('#c9a15c')}
    <g>
      <rect x="14" y="70" width="70" height="6" rx="2" fill="#8b6339"/>
      <rect x="14" y="76" width="70" height="14" fill="#5c4026"/>
      <g stroke="#3d2a18" stroke-width="1"><path d="M30 76v14M48 76v14M66 76v14"/></g>
      <rect x="20" y="64" width="14" height="6" rx="1.6" fill="#7d8a8d"/>
      <rect x="38" y="60" width="3" height="10" fill="#a3b0b3"/>
      <rect x="34" y="58" width="11" height="3" rx="1.4" fill="#a3b0b3"/>
      <g fill="#c9a15c"><rect x="26" y="88" width="10" height="3" rx="1"/><rect x="62" y="88" width="14" height="3" rx="1"/></g>
    </g>
    <g>
      <rect x="88" y="38" width="34" height="26" rx="2" fill="#6b5a3f" stroke="#3d3122"/>
      <g stroke="#c9b189" stroke-width="1.2" opacity=".8"><path d="M94 42v8M100 42v6M106 42v9M112 42v7"/></g>
      <rect x="90" y="64" width="30" height="6" rx="2" fill="#8b6339"/>
    </g>
    <g>
      <rect x="88" y="76" width="28" height="14" rx="2" fill="#3b4548" stroke="#5d6b6e"/>
      <rect x="92" y="80" width="8" height="6" fill="#c9a15c" opacity=".7"/>
      <circle cx="108" cy="83" r="3" fill="#e8745c" opacity=".7" class="art-pulse"/>
      <path d="M96 70l-4-10M100 68l2-12M104 70l8-9" stroke="#ffd88a" stroke-width="1" opacity=".8" class="art-sparks"/>
    </g>
    <g fill="#4a5457" opacity=".6"><rect x="24" y="26" width="50" height="3" rx="1.5"/><rect x="34" y="30" width="3" height="8"/></g>`,
};

export function roomArtSVG(type, level) {
  const fn = SCENES[type] || SCENES.power;
  let art = fn();
  // إضاءة أرضية دافئة دائمًا
  art += `<ellipse cx="70" cy="104" rx="52" ry="16" fill="#f0c34a" opacity=".045"/>`;
  if (level >= 2) {
    art += `<g opacity=".85">
      <rect x="4" y="10" width="132" height="3" rx="1.5" fill="#39474a"/>
      <rect x="8" y="13" width="10" height="5" rx="1" fill="#4a5a5e"/><rect x="122" y="13" width="10" height="5" rx="1" fill="#4a5a5e"/>
      <rect x="10" y="60" width="3" height="44" fill="#2f3c3f" opacity=".7"/><rect x="127" y="60" width="3" height="44" fill="#2f3c3f" opacity=".7"/>
    </g>`;
  }
  if (level >= 3) {
    art += `<g>
      <path d="M70 16v8" stroke="#6b7b7e" stroke-width="1.4"/>
      <path d="M63 24h14l-3 6h-8z" fill="#4c5b5f" stroke="#8fa0a2" stroke-width=".8"/>
      <circle cx="70" cy="32" r="3.4" fill="#ffe3a8" class="art-pulse" opacity=".95"/>
      <circle cx="70" cy="32" r="9" fill="#ffe3a8" opacity=".12"/>
      <rect x="4" y="10" width="132" height="3" rx="1.5" fill="#c9a15c" opacity=".35"/>
    </g>`;
  }
  return `<svg class="room-svg" viewBox="0 0 140 120" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
}

function elevatorScene() {
  return `<svg class="elev-svg" viewBox="0 0 46 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="46" height="120" fill="#141b1d"/>
    <rect x="0" y="0" width="46" height="120" fill="url(#gMetalDark)" opacity=".28"/>
    <g stroke="#2c3639" stroke-width="2"><path d="M6 0v120M40 0v120"/></g>
    <g stroke="#39474a" stroke-width="1.2" opacity=".8"><path d="M0 20h46M0 60h46M0 100h46"/></g>
    <g class="elev-car">
      <rect x="12" y="34" width="22" height="52" rx="2" fill="#1c2629" stroke="#5a696c" stroke-width="1.2"/>
      <rect x="15" y="40" width="16" height="40" fill="#0f181a"/>
      <rect x="15" y="40" width="16" height="40" fill="url(#gLamp)" opacity=".5"/>
      <g stroke="#3f4d50" stroke-width="2"><path d="M16 40v40M30 40v40"/></g>
      <path d="M23 30v-16M23 86v34" stroke="#6c7b7e" stroke-width="1"/>
      <g fill="#c9a15c" opacity=".85"><path d="M23 46l3 5h-6z"/><path d="M23 74l-3-5h6z"/></g>
      <circle cx="33" cy="60" r="1.6" fill="#ffcf7a" class="art-pulse"/>
    </g>
    <rect x="0" y="0" width="46" height="3" fill="#0a0f10"/>
  </svg>`;
}

function scaffoldScene(progress = 0) {
  return `<svg class="room-svg" viewBox="0 0 140 120" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <rect width="140" height="120" fill="#171d1f"/>
    <g opacity=".4" stroke="#0b1011"><path d="M0 30h140M0 60h140M0 90h140"/></g>
    <g stroke="#6d5a3a" stroke-width="3" opacity=".9">
      <path d="M18 96V24M62 96V24M108 96V24"/>
      <path d="M14 34h100M14 62h100M14 88h100"/>
      <path d="M18 88l44-26M62 88l46-26" stroke-width="1.4" opacity=".7"/>
    </g>
    <g fill="#8a6f45"><rect x="14" y="60" width="100" height="5" rx="1"/></g>
    <g opacity=".85">
      <rect x="22" y="84" width="30" height="12" rx="2" fill="#5c4026"/>
      <rect x="60" y="80" width="22" height="16" rx="2" fill="#4a5457"/>
    </g>
    <g class="art-blink"><rect x="20" y="12" width="100" height="3" fill="#e8b04b" opacity=".5"/></g>
  </svg>`;
}

function skylineSVG() {
  return `
    <rect width="140" height="58" fill="none"/>
    <g fill="#0d1517">
      <path d="M0 58V38h6V24h7v14h5V18h9v40z"/>
      <path d="M34 58V30h5V14h10v16h4V24h7v34z"/>
      <path d="M104 58V32h6V16h12v16h4v26z"/>
      <path d="M128 58V42h5V28h7v30z"/>
    </g>
    <g fill="#233b3e" opacity=".5">
      <rect x="46" y="10" width="2" height="48"/><rect x="40" y="10" width="14" height="2"/><circle cx="53" cy="8" r="1.3"/>
      <rect x="86" y="26" width="9" height="32" opacity=".5"/>
    </g>
    <g fill="#35524f" opacity=".35">
      <rect x="12" y="30" width="1.4" height="28"/><rect x="58" y="34" width="1.2" height="24"/><rect x="118" y="36" width="1.2" height="22"/>
    </g>
    <path d="M0 58Q34 50 70 54.5T140 51.5V58Z" fill="#1b150e" opacity=".85"/>
    <g fill="#241d14">
      <ellipse cx="46" cy="54.4" rx="4.2" ry="2.2"/><ellipse cx="53" cy="55.4" rx="2.4" ry="1.4"/>
      <ellipse cx="127" cy="55.2" rx="3.4" ry="1.8"/><ellipse cx="133" cy="56.2" rx="2" ry="1.2"/>
    </g>
    <g stroke="#2a2318" stroke-width="1.1" stroke-linecap="round" fill="none">
      <path d="M100 58V44"/><path d="M100 48l-4-5M100 51l4-6M100 46l-2-5"/>
      <path d="M22 58v-6M22 54l-3-3M22 55l3-2.5"/>
    </g>`;
}

function doorSVG() {
  return `<svg class="door-svg" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="1.5" y="4" width="57" height="54" rx="4" fill="#2b3436" stroke="#5f6f72" stroke-width="1.4"/>
    <rect x="5" y="8" width="50" height="46" rx="2" fill="#232c2e" stroke="#3d494c" stroke-width="1"/>
    <circle cx="30" cy="31" r="17" fill="#3c474a" stroke="#849497" stroke-width="1.8"/>
    <circle cx="30" cy="31" r="10.5" fill="#2b3538" stroke="#a9b6b8" stroke-width="1.1"/>
    <g stroke="#a9b6b8" stroke-width="1.5" stroke-linecap="round">
      <path d="M30 21.5v19M20.5 31h19M23.6 24.6l12.8 12.8M36.4 24.6 23.6 37.4"/>
    </g>
    <g fill="#c9a15c"><circle cx="8.5" cy="11" r="1.6"/><circle cx="51.5" cy="11" r="1.6"/><circle cx="8.5" cy="50" r="1.6"/><circle cx="51.5" cy="50" r="1.6"/></g>
    <circle cx="30" cy="31" r="2.6" fill="#f0c34a" class="art-pulse-slow"/>
    <rect x="12" y="47" width="36" height="2.2" rx="1" fill="#f0c34a" opacity=".35"/>
  </svg>`;
}

/* ------------------------------ المُصيّر ------------------------------ */
export class Renderer {
  constructor(game, refs) {
    this.g = game;
    this.refs = refs;
    this.sig = '';
    this.dwellerEls = new Map();
    this.roomEls = new Map();
    this.surfacePeople = null;
    this.buildMode = false;
    this.lastHud = 0;
    this.lastSync = 0;
    this.floorJumpT = 0;
    if (refs.vaultScroll) {
      refs.vaultScroll.addEventListener('scroll', () => this.pingFloorJump(), { passive: true });
    }
  }

  pingFloorJump() {
    const el = this.refs.floorJump;
    if (!el || this.g.s.floors <= 2) return;
    el.hidden = false;
    el.classList.add('show');
    this.updateFloorJump();
    clearTimeout(this.floorJumpT);
    this.floorJumpT = setTimeout(() => el.classList.remove('show'), 1800);
  }

  structureSig() {
    const s = this.g.s;
    return [
      s.floors,
      ...s.rooms.map((r) => `${r.id}:${r.type}:${r.level}:${r.built ? 1 : 0}`),
    ].join('|');
  }

  build() {
    const s = this.g.s;
    const vault = this.refs.vault;
    vault.innerHTML = '';
    this.roomEls.clear();

    // السطح
    const surface = document.createElement('div');
    surface.className = 'surface';
    surface.innerHTML = `
      <div class="surface-sky"></div>
      <div class="surface-stars"></div>
      <div class="surface-moon"></div>
      <svg class="surface-skyline" viewBox="0 0 140 58" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${skylineSVG()}</svg>
      <div class="surface-ground"></div>
      <div class="surface-path"></div>
      <svg class="surface-props" viewBox="0 0 120 54" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="6" width="2" height="46" fill="#2b261c"/>
        <path d="M9 6h14" stroke="#2b261c" stroke-width="2" fill="none"/>
        <circle cx="23" cy="10" r="9" fill="#ffd88a" opacity=".1"/>
        <circle cx="23" cy="10" r="3" fill="#ffd88a" opacity=".85"/>
        <rect x="34" y="36" width="20" height="16" rx="1.5" fill="#4a3a25" stroke="#2a2116" stroke-width="1"/>
        <path d="M37 38v12M50 38v12" stroke="#6b5533" stroke-width=".8" opacity=".7"/>
        <rect x="56" y="40" width="16" height="12" rx="1.5" fill="#3f3222" stroke="#2a2116" stroke-width="1"/>
        <rect x="76" y="34" width="12" height="18" rx="3" fill="#3a3226" stroke="#241d14" stroke-width="1"/>
        <path d="M76 40h12M76 46h12" stroke="#5a4a33" stroke-width=".9"/>
        <rect x="98" y="20" width="2" height="32" fill="#2b261c"/>
        <path d="M92 24h22l-4 5 4 5H92z" fill="#3a3222" stroke="#5a4a33" stroke-width=".9"/>
      </svg>
      <div class="surface-door">${doorSVG()}<span class="door-sign">القلعة <i>AL QALAA</i></span></div>
      <div class="surface-people"></div>
      <button class="surface-btn" data-act="explore"><span>${icon('compass')}</span><b>الخارج</b></button>
      <div class="surface-fade"></div>`;
    vault.appendChild(surface);
    this.surfacePeople = surface.querySelector('.surface-people');

    for (let f = 0; f < s.floors; f++) {
      const floor = document.createElement('div');
      floor.className = 'floor';
      floor.dataset.floor = f;
      const elev = document.createElement('div');
      elev.className = 'elev';
      elev.innerHTML = `${elevatorScene()}<span class="elev-beam"></span><span class="floor-num">${f === 0 ? 'B1' : 'B' + (f + 1)}</span>`;
      floor.appendChild(elev);

      for (let slot = 0; slot < 3; slot++) {
        const r = s.rooms.find((x) => x.floor === f && x.slot === slot);
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.floor = f;
        cell.dataset.slot = slot;
        if (r) {
          cell.appendChild(this.roomEl(r));
          this.roomEls.set(r.id, cell.firstElementChild);
        } else {
          const empty = document.createElement('button');
          empty.type = 'button';
          empty.className = 'slot-empty';
          empty.dataset.act = 'build-slot';
          empty.innerHTML = `<span class="slot-plus">${icon('plus')}</span><span class="slot-text">بناء</span>`;
          cell.appendChild(empty);
        }
        floor.appendChild(cell);
      }
      vault.appendChild(floor);
    }

    const addFloor = document.createElement('div');
    addFloor.className = 'add-floor';
    addFloor.innerHTML = `<button class="btn btn-ghost btn-sm" data-act="add-floor">${icon('crate')} حفر طابق جديد</button>`;
    vault.appendChild(addFloor);

    const end = document.createElement('div');
    end.className = 'vault-end';
    end.innerHTML = `
      <div class="ve-inner">
        <span class="ve-crest">${icon('crest')}</span>
        <div class="ve-title">القلعة تنمو معك</div>
        <div class="ve-sub">احفر طوابق أعمق، ووسّع غرفك، ووظّف المزيد من الناجين</div>
        <div class="ve-depth">العمق الحالي · ${arCount(s.floors, 'طابق واحد', 'طابقان', 'طوابق', 'طابقًا')}</div>
      </div>`;
    vault.appendChild(end);

    this.sig = this.structureSig();
    // إعادة إلصاق السكان
    this.dwellerEls.forEach((el) => { if (!el.isConnected) el.remove(); });
    this.syncDwellers(true);
  }

  roomEl(r) {
    const def = ROOMS[r.type];
    const el = document.createElement('div');
    el.className = 'room' + (r.built ? '' : ' building');
    el.dataset.room = r.id;
    el.dataset.type = r.type;
    el.style.setProperty('--rc', def.color);
    const pips = Array.from({ length: def.maxLevel }, (_, i) => `<i class="${i < r.level ? 'on' : ''}"></i>`).join('');

    if (!r.built) {
      const t = r.build ? r.build.total : 1;
      const p = r.build ? Math.max(0, 100 - (r.build.remain / t) * 100) : 0;
      el.innerHTML = `
        <div class="room-art">${scaffoldScene()}</div>
        <div class="room-vignette"></div>
        <div class="room-head"><span class="room-label">${def.short}</span><span class="pips"><i class="on"></i></span></div>
        <div class="build-hud"><b class="build-pct">${Math.round(p)}%</b><span class="build-time"></span></div>
        <div class="room-progress"><i style="width:${p}%"></i></div>
        <button class="room-rush" data-act="rush-build" type="button">${icon('bolt')} تسريع</button>`;
      return el;
    }

    el.innerHTML = `
      <div class="room-art">${roomArtSVG(r.type, r.level)}</div>
      <div class="room-vignette"></div>
      <div class="room-glow"></div>
      <div class="room-dust"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="room-people"></div>
      <div class="room-head">
        <span class="room-label">${def.short}</span>
        <span class="pips">${pips}</span>
      </div>
      <button class="room-info" data-act="room-info" type="button" aria-label="تفاصيل ${def.name}">${icon('info')}</button>
      <div class="room-incident" hidden>
        <span class="inc-ico"></span>
        <span class="inc-bar"><i></i></span>
      </div>
      <div class="room-bar"><i></i></div>
      <div class="up-chip" hidden>${icon('upgrade')}<b></b></div>
      <button class="ready-bubble" data-act="collect" type="button" hidden>
        <span class="ready-ico"></span>
        <span class="ready-count"></span>
      </button>`;
    return el;
  }

  syncDwellers(force = false) {
    const s = this.g.s;
    const now = performance.now();
    if (!force && now - this.lastSync < 260) return;
    this.lastSync = now;

    for (const d of s.dwellers) {
      let el = this.dwellerEls.get(d.id);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'dw';
        el.dataset.dw = d.id;
        el.dataset.act = 'dweller';
        el.setAttribute('aria-label', d.name);
        el.innerHTML = `${dwellerSVG(d)}<span class="dw-st"></span>`;
        this.dwellerEls.set(d.id, el);
      }
      if (d.state === 'dead' || d.state === 'exploring') {
        if (el.isConnected) el.remove();
        continue;
      }
      let target = null;
      if (d.room) {
        const rEl = this.roomEls.get(d.room);
        if (rEl) target = rEl.querySelector('.room-people');
      } else {
        target = this.surfacePeople;
      }
      if (!target) continue;
      if (el.parentElement === target) {
        el.classList.toggle('dw-unhappy', d.happy < 35);
        el.classList.toggle('dw-hurt', d.hp < d.maxHp * 0.4);
        continue;
      }
      const from = el.isConnected ? el.getBoundingClientRect() : null;
      target.appendChild(el);
      el.classList.toggle('dw-unhappy', d.happy < 35);
      el.classList.toggle('dw-hurt', d.hp < d.maxHp * 0.4);
      if (from && el.animate) {
        const to = el.getBoundingClientRect();
        el.animate(
          [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }],
          { duration: 540, easing: 'cubic-bezier(.32,.72,.35,1)' }
        );
      }
      el.classList.remove('dw-arrive');
      void el.offsetWidth;
      el.classList.add('dw-arrive');
    }
    // إزالة عناصر السكان المحذوفين
    this.dwellerEls.forEach((el, id) => {
      if (!s.dwellers.some((d) => d.id === id)) { el.remove(); this.dwellerEls.delete(id); }
    });
  }

  buildModeOn(on) {
    this.buildMode = on;
    this.refs.vault.classList.toggle('build-mode', on);
  }

  tick() {
    const s = this.g.s;
    const now = performance.now();
    const sig = this.structureSig();
    if (sig !== this.sig) this.build();
    this.syncDwellers();

    // الغرف
    for (const r of s.rooms) {
      const el = this.roomEls.get(r.id);
      if (!el) continue;
      if (!r.built) {
        const bar = el.querySelector('.room-progress i');
        const timeEl = el.querySelector('.build-time');
        if (r.build) {
          const pct = Math.max(0, 100 - (r.build.remain / r.build.total) * 100);
          bar.style.width = `${pct}%`;
          timeEl.textContent = `${Math.ceil(r.build.remain)} ث`;
          const pctEl = el.querySelector('.build-pct');
          if (pctEl) pctEl.textContent = `${Math.round(pct)}%`;
        }
        continue;
      }
      const def = ROOMS[r.type];
      const bar = el.querySelector('.room-bar i');
      if (bar) {
        if (def.produces) {
          const cyc = cycleFor(r.type, r.level);
          const pct = r.ready >= 3 ? 100 : Math.min(100, (r.prog / cyc) * 100);
          bar.style.width = `${pct}%`;
          bar.parentElement.classList.toggle('full', r.ready >= 3);
        } else if (r.type === 'gym') {
          bar.style.width = `${Math.min(100, (r.prog / (22 - (r.level - 1) * 4)) * 100)}%`;
        } else {
          bar.style.width = '0%';
        }
      }
      // الترقية
      const upChip = el.querySelector('.up-chip');
      if (r.upgrading) {
        el.classList.add('upgrading');
        const p = Math.max(0, 100 - (r.upgrading.remain / r.upgrading.total) * 100);
        el.style.setProperty('--up-prog', `${p}%`);
        if (upChip) { upChip.hidden = false; upChip.querySelector('b').textContent = `${Math.round(p)}%`; }
      } else {
        el.classList.remove('upgrading');
        if (upChip) upChip.hidden = true;
      }

      // جاهز للجمع
      el.classList.toggle('no-staff', !!def.produces && !r.workers.length);
      const bubble = el.querySelector('.ready-bubble');
      if (bubble) {
        const ready = r.ready > 0 && !r.incident;
        bubble.hidden = !ready;
        if (ready) {
          const ic = def.produces === 'power' ? 'bolt' : def.produces === 'food' ? 'pot'
            : def.produces === 'water' ? 'drop' : def.produces === 'stim' ? 'stim'
              : def.produces === 'rad' ? 'rad' : def.produces === 'item' ? 'gift'
                : 'people';
          const icoEl = bubble.querySelector('.ready-ico');
          if (icoEl.dataset.i !== ic) { icoEl.innerHTML = icon(ic); icoEl.dataset.i = ic; }
          const cEl = bubble.querySelector('.ready-count');
          if (cEl.textContent !== String(r.ready)) cEl.textContent = r.ready;
        }
      }

      // الحوادث
      const incEl = el.querySelector('.room-incident');
      if (incEl) {
        incEl.hidden = !r.incident;
        el.classList.toggle('has-incident', !!r.incident);
        if (r.incident) {
          const ic = incEl.querySelector('.inc-ico');
          const kind = r.incident.type;
          if (ic.dataset.kind !== kind) {
            ic.innerHTML = icon(kind === 'fire' ? 'flame' : kind === 'roach' ? 'bug' : 'rad');
            ic.dataset.kind = kind;
          }
          incEl.querySelector('i').style.width = `${Math.max(0, (r.incident.hp / r.incident.maxHp) * 100)}%`;
        }
      }
    }

    if (now - this.lastHud > 120) { this.updateHud(); this.updateFloorJump(); this.lastHud = now; }
  }

  updateHud() {
    const s = this.g.s;
    const refs = this.refs;
    const cap = resCap(s);
    const set = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
    set(refs.capsVal, fmt(s.caps));
    set(refs.popVal, String(alivePop(s)));
    set(refs.popCap, `/${popCap(s)}`);
    set(refs.happyVal, `${Math.round(s.happiness || 0)}%`);
    set(refs.stimVal, String(s.stims));
    set(refs.radVal, String(s.rads));
    refs.happyBar.style.width = `${Math.round(s.happiness || 0)}%`;
    refs.happyBar.parentElement.classList.toggle('low', (s.happiness || 0) < 40);

    const r = rates(s);
    [['power', refs.powerVal, refs.powerBar, refs.powerRate], ['food', refs.foodVal, refs.foodBar, refs.foodRate], ['water', refs.waterVal, refs.waterBar, refs.waterRate]]
      .forEach(([k, valEl, barEl, rateEl]) => {
        set(valEl, fmt(s.res[k]));
        barEl.style.width = `${Math.min(100, (s.res[k] / cap) * 100)}%`;
        barEl.parentElement.classList.toggle('low', s.res[k] < cap * 0.15);
        const n = r.net[k];
        const sign = n >= 0 ? '+' : '';
        const txt = `${sign}${n.toFixed(1)}`;
        set(rateEl, txt);
        rateEl.classList.toggle('neg', n < 0);
      });
    refs.resRow?.classList.toggle('danger', s.res.food <= 0.6 || s.res.water <= 0.6);
  }

  pulseRoom(roomId) {
    const el = this.roomEls.get(roomId);
    if (!el) return;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
    clearTimeout(el._pulseT);
    el._pulseT = setTimeout(() => el.classList.remove('pulse'), 700);
  }

  floatAt(roomId, text, cls = 'good') {
    const el = this.roomEls.get(roomId);
    if (!el) return;
    const layer = document.getElementById('fxLayer');
    const rect = el.getBoundingClientRect();
    const n = document.createElement('div');
    n.className = `float ${cls}`;
    n.textContent = text;
    n.style.left = `${rect.left + rect.width / 2}px`;
    n.style.top = `${rect.top + rect.height * 0.35}px`;
    layer.appendChild(n);
    setTimeout(() => n.remove(), 1100);
  }

  floatAtEl(el, text, cls = 'good') {
    if (!el) return;
    const layer = document.getElementById('fxLayer');
    const rect = el.getBoundingClientRect();
    const n = document.createElement('div');
    n.className = `float ${cls}`;
    n.textContent = text;
    n.style.left = `${rect.left + rect.width / 2}px`;
    n.style.top = `${rect.top}px`;
    layer.appendChild(n);
    setTimeout(() => n.remove(), 1100);
  }

  burstAt(roomId, color = '#f0c34a') {
    const el = this.roomEls.get(roomId);
    if (!el) return;
    const r = el.getBoundingClientRect();
    this.burst(r.left + r.width / 2, r.top + r.height / 2, color);
  }

  burst(x, y, color = '#f0c34a') {
    const layer = document.getElementById('fxLayer');
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('i');
      p.className = 'spark';
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.background = color;
      p.style.setProperty('--dx', `${(Math.random() - 0.5) * 90}px`);
      p.style.setProperty('--dy', `${(Math.random() - 0.5) * 90}px`);
      layer.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  }

  scrollToFloor(f) {
    const el = this.refs.vault.querySelector(`.floor[data-floor="${f}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    this.pingFloorJump();
  }

  visibleFloor() {
    const sc = this.refs.vaultScroll;
    if (!sc) return 0;
    const scRect = sc.getBoundingClientRect();
    const mid = scRect.top + scRect.height * 0.45;
    let best = 0;
    let bestD = Infinity;
    this.refs.vault.querySelectorAll('.floor').forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD) { bestD = d; best = Number(el.dataset.floor); }
    });
    return best;
  }

  scrollByFloor(dir) {
    const total = this.g.s.floors;
    const target = Math.max(0, Math.min(total - 1, this.visibleFloor() + dir));
    this.scrollToFloor(target);
  }

  updateFloorJump() {
    const refs = this.refs;
    if (!refs.floorJump) return;
    const total = this.g.s.floors;
    if (total <= 2) { refs.floorJump.hidden = true; return; }
    const f = this.visibleFloor();
    const label = `B${f + 1}`;
    if (refs.floorJumpLabel.textContent !== label) refs.floorJumpLabel.textContent = label;
  }
}
