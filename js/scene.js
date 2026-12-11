// The child's world. When painted art exists for a world, the art is the scene and
// the vector drawing is not used at all; the vectors stay only as the fallback for a
// world whose art has not been made yet.
export const WORLD_ART = { night: 'css/worlds/night-bg.webp' };

function worldLayer(kind, complete) {
  const src = WORLD_ART[kind];
  if (!src) return null;
  return '<span class="world' + (complete ? ' complete' : '') + '">' +
    '<img class="world-img" src="' + src + '" alt="" decoding="async">' +
    '<i class="world-glow g1"></i><i class="world-glow g2"></i>' +
    (complete ? '<i class="world-spark w1"></i><i class="world-spark w2"></i><i class="world-spark w3"></i>' : '') +
    '</span>';
}

// The child's place: a dusk courtyard drawn as inline SVG. No images, no fonts, ~2KB.
// Everything that moves is triggered by state, never by a timer.
export function sceneSvg(complete) {
  const art = worldLayer('night', complete);
  if (art) return art;
  const stars = [[40, 26], [86, 16], [128, 34], [214, 18], [268, 30], [318, 20], [160, 12]];
  return `<svg class="scene" viewBox="0 0 360 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--gold-100)"/><stop offset="0.62" style="stop-color:var(--gold-300)"/><stop offset="1" style="stop-color:var(--gold-300)"/>
    </linearGradient>
    <linearGradient id="dome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--emerald-600)"/><stop offset="1" style="stop-color:var(--emerald-800)"/>
    </linearGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--gold-300)"/><stop offset="1" style="stop-color:var(--ivory-50)"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" style="stop-color:var(--gold-300)" stop-opacity="0.95"/><stop offset="1" style="stop-color:var(--gold-300)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="190" style="fill:url(#sky)"/>
  ${stars.map(([x, y], i) => `<circle class="star s${i}" cx="${x}" cy="${y}" r="1.7" style="fill:var(--ivory-100)"/>`).join('')}
  <circle cx="300" cy="46" r="34" style="fill:url(#glow)" opacity=".7"/>
  <circle cx="300" cy="46" r="13" style="fill:var(--gold-100)"/>
  <g class="clouds" style="fill:var(--ivory-50)" opacity=".82">
    <g class="cloud c1"><ellipse cx="60" cy="34" rx="26" ry="9"/><ellipse cx="46" cy="30" rx="13" ry="8"/><ellipse cx="74" cy="29" rx="15" ry="9"/></g>
    <g class="cloud c2"><ellipse cx="196" cy="24" rx="22" ry="8"/><ellipse cx="184" cy="20" rx="11" ry="7"/><ellipse cx="208" cy="19" rx="13" ry="8"/></g>
    <g class="cloud c3"><ellipse cx="262" cy="64" rx="18" ry="6.5"/><ellipse cx="252" cy="61" rx="9" ry="6"/></g>
  </g>
  <path d="M0 120c40-16 74-8 108 2 34 10 66 6 96-4 30-10 64-12 96 2 20 9 42 10 60 6v64H0z" style="fill:var(--sage-100)"/>
  <path d="M0 140c46-14 84-6 120 4 36 10 70 4 104-6 30-9 70-8 96 6 14 8 26 10 40 8v38H0z" style="fill:var(--sage-200)"/>
  <g opacity=".95" transform="translate(220 112) scale(1.32) translate(-220 -112)">
    <rect x="196" y="86" width="46" height="46" rx="4" style="fill:url(#dome)"/>
    <path d="M196 88c0-14 10-24 23-24s23 10 23 24z" style="fill:url(#dome)"/>
    <circle cx="219" cy="60" r="3.4" style="fill:var(--gold-500)"/>
    <rect x="244" y="70" width="9" height="62" rx="3" style="fill:var(--emerald-700)"/>
    <path d="M248.5 62l4 8h-8z" style="fill:var(--emerald-700)"/>
    <rect x="186" y="112" width="10" height="20" rx="2" style="fill:var(--emerald-800)"/>
    <path d="M219 96a9 9 0 0 1 9 9v11h-18v-11a9 9 0 0 1 9-9z" style="fill:var(--gold-100)" opacity=".85"/>
  </g>
  <g style="fill:var(--emerald-600)">
    <rect x="52" y="118" width="5" height="34" rx="2.5"/>
    <path d="M54 118c-12-4-18-12-18-22 12 2 18 10 18 22zM55 118c12-6 17-14 16-24-11 4-16 12-16 24z"/>
    <rect x="96" y="126" width="4" height="26" rx="2"/>
    <path d="M98 126c-9-3-13-9-13-17 9 2 13 8 13 17zM99 126c9-4 12-10 11-18-8 3-11 9-11 18z"/>
  </g>
  <path d="M0 168h360v22H0z" style="fill:url(#ground)"/>
  <g class="lanterns">
    <g class="lantern l1" transform="translate(148 104)">
      <line x1="0" y1="-18" x2="0" y2="0" style="stroke:var(--gold-700)" stroke-width="1.6"/>
      <circle cx="0" cy="14" r="18" style="fill:url(#glow)"/>
      <path d="M-9 0h18l2 5H-11z" style="fill:var(--gold-700)"/>
      <path d="M-11 5h22l-2 22H-9z" style="fill:var(--gold-500)"/>
      <path d="M-11 5h22" style="stroke:var(--gold-600)" stroke-width="1.4"/>
      <path d="M-9 27h18l-2 5H-7z" style="fill:var(--gold-700)"/>
      <rect x="-2" y="33" width="4" height="6" rx="2" style="fill:var(--gold-700)"/>
      <path d="M-6 9h12v14H-6z" style="fill:var(--gold-100)" opacity=".55"/>
    </g>
    <g class="lantern l2" transform="translate(306 116) scale(.86)">
      <line x1="0" y1="-16" x2="0" y2="0" style="stroke:var(--gold-700)" stroke-width="1.6"/>
      <circle cx="0" cy="14" r="16" style="fill:url(#glow)"/>
      <path d="M-9 0h18l2 5H-11z" style="fill:var(--gold-700)"/>
      <path d="M-11 5h22l-2 22H-9z" style="fill:var(--gold-500)"/>
      <path d="M-11 5h22" style="stroke:var(--gold-600)" stroke-width="1.4"/>
      <path d="M-9 27h18l-2 5H-7z" style="fill:var(--gold-700)"/>
      <rect x="-2" y="33" width="4" height="6" rx="2" style="fill:var(--gold-700)"/>
    </g>
    <g class="lantern l3" transform="translate(44 112) scale(.78)">
      <line x1="0" y1="-16" x2="0" y2="0" style="stroke:var(--gold-700)" stroke-width="1.6"/>
      <circle cx="0" cy="14" r="16" style="fill:url(#glow)"/>
      <path d="M-9 0h18l2 5H-11z" style="fill:var(--gold-700)"/>
      <path d="M-11 5h22l-2 22H-9z" style="fill:var(--gold-500)"/>
      <path d="M-9 27h18l-2 5H-7z" style="fill:var(--gold-700)"/>
    </g>
  </g>
    <g class="lantern l2"><circle cx="300" cy="132" r="11" style="fill:url(#glow)"/><rect x="296.5" y="126" width="7" height="10" rx="2" style="fill:var(--gold-500)"/><rect x="298.5" y="121" width="3" height="5" style="fill:var(--gold-700)"/></g>
    <g class="lantern l3"><circle cx="34" cy="132" r="10" style="fill:url(#glow)"/><rect x="31" y="126" width="6" height="9" rx="2" style="fill:var(--gold-500)"/></g>
  </g>
  ${complete ? '<g class="fireworks"><circle class="fw f1" cx="70" cy="60" r="2" style="fill:var(--clay-600)"/><circle class="fw f2" cx="250" cy="40" r="2" style="fill:var(--slate-500)"/><circle class="fw f3" cx="180" cy="52" r="2" style="fill:var(--gold-500)"/></g>' : ''}
</svg>`;
}

// The same courtyard composed for a short wide band (landscape hero).
export function sceneWideSvg(complete) {
  const art = worldLayer('night', complete);
  if (art) return art;
  const stars = [[186, 28], [232, 16], [286, 34], [340, 14], [392, 30], [446, 18], [498, 34], [520, 16]];
  return `<svg class="scene" viewBox="0 0 720 200" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--gold-100)"/><stop offset="0.6" style="stop-color:var(--gold-300)"/><stop offset="1" style="stop-color:var(--gold-300)"/>
    </linearGradient>
    <radialGradient id="glow2" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" style="stop-color:var(--gold-300)" stop-opacity="0.95"/><stop offset="1" style="stop-color:var(--gold-300)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="720" height="200" style="fill:url(#sky2)"/>
  ${stars.map(([x, y], i) => `<circle class="star s${i}" cx="${x}" cy="${y}" r="1.8" style="fill:var(--ivory-100)"/>`).join('')}
  <circle cx="552" cy="46" r="36" style="fill:url(#glow2)" opacity=".7"/>
  <circle cx="552" cy="46" r="14" style="fill:var(--gold-100)"/>
  <path d="M0 128c56-14 104-6 152 4 48 10 96 4 144-6 48-10 104-8 152 6 56 16 120 12 176 0v68H0z" style="fill:var(--sage-200)"/>
  <path d="M0 150c64-12 120-4 176 6 56 10 116 4 172-6 56-10 116-6 168 8 72 20 136 14 204 4v38H0z" style="fill:var(--sage-200)"/>
  <g opacity=".97" transform="translate(318 60) scale(1.05) translate(-150 -96)">
    <rect x="126" y="86" width="46" height="46" rx="4" style="fill:var(--emerald-800)"/>
    <path d="M126 88c0-14 10-24 23-24s23 10 23 24z" style="fill:var(--emerald-600)"/>
    <circle cx="149" cy="60" r="3.4" style="fill:var(--gold-500)"/>
    <rect x="174" y="70" width="9" height="62" rx="3" style="fill:var(--emerald-700)"/>
    <path d="M178.5 62l4 8h-8z" style="fill:var(--emerald-700)"/>
    <path d="M149 96a9 9 0 0 1 9 9v11h-18v-11a9 9 0 0 1 9-9z" style="fill:var(--gold-100)" opacity=".85"/>
  </g>
  <g style="fill:var(--emerald-600)">
    <rect x="430" y="128" width="5" height="30" rx="2.5"/>
    <path d="M432 128c-11-4-16-11-16-20 11 2 16 9 16 20zM433 128c11-6 15-13 14-22-10 4-14 11-14 22z"/>
    <rect x="470" y="136" width="4" height="22" rx="2"/>
    <path d="M472 136c-8-3-12-8-12-15 8 2 12 7 12 15zM473 136c8-4 11-9 10-16-7 3-10 8-10 16z"/>
  </g>
  <g class="lanterns">
    <g class="lantern l1" transform="translate(228 96) scale(.8)">
      <line x1="0" y1="-16" x2="0" y2="0" style="stroke:var(--gold-700)" stroke-width="1.6"/>
      <circle cx="0" cy="14" r="16" style="fill:url(#glow2)"/>
      <path d="M-9 0h18l2 5H-11z" style="fill:var(--gold-700)"/><path d="M-11 5h22l-2 22H-9z" style="fill:var(--gold-500)"/>
      <path d="M-9 27h18l-2 5H-7z" style="fill:var(--gold-700)"/><rect x="-2" y="33" width="4" height="6" rx="2" style="fill:var(--gold-700)"/>
    </g>
    <g class="lantern l2" transform="translate(178 108) scale(.68)">
      <line x1="0" y1="-16" x2="0" y2="0" style="stroke:var(--gold-700)" stroke-width="1.6"/>
      <circle cx="0" cy="14" r="16" style="fill:url(#glow2)"/>
      <path d="M-9 0h18l2 5H-11z" style="fill:var(--gold-700)"/><path d="M-11 5h22l-2 22H-9z" style="fill:var(--gold-500)"/>
      <path d="M-9 27h18l-2 5H-7z" style="fill:var(--gold-700)"/>
    </g>
  </g>
  <path d="M0 178h720v22H0z" style="fill:var(--gold-300)" opacity=".5"/>
  ${complete ? '<g class="fireworks"><circle class="fw f1" cx="240" cy="56" r="2" style="fill:var(--clay-600)"/><circle class="fw f2" cx="480" cy="40" r="2" style="fill:var(--slate-500)"/><circle class="fw f3" cx="620" cy="70" r="2" style="fill:var(--gold-500)"/></g>' : ''}
</svg>`;
}
