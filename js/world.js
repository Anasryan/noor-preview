// The child's world is built, not pictured.
//
// Every world is a set of named parts with stable ids, so any one part can light,
// grow or move on its own without touching the rest. The mosque here keeps the
// ids and class hooks the design uses (window-1..N, dome, minaret-left/right,
// lantern-1..N, gate, wall-main, ground-base, ground-path, sun, clouds) and is
// drawn with warm stone gradients so it sits on the courtyard plate rather than
// floating on it as flat web shapes.
//
// Growth comes only from recorded work:
//   window + stone  -> a surah the teacher marked correct (recitation confirmed)
//   lantern + stone -> a portion or review the supervisor confirmed
//   minaret length  -> one juz completed
//   dome size       -> surahs memorised
//   golden light    -> khatm
//   garden          -> good deeds the child records himself, no approval needed
import * as C from './core.js';
import { db } from './db.js';

// painted parts, keyed to transparency; a part with no art falls back to the drawing
export const WORLD_PARTS = { dome: 'css/worlds/part-dome.webp' };

const MAX_WINDOWS = 8;
const MAX_LANTERNS = 6;

export async function worldState(childId) {
  const c = C.child(childId);
  const [evals, confirms, deeds] = await Promise.all([db.all('evals'), db.all('confirms'), db.all('deeds')]);
  const mine = r => r.childId === childId;
  const recitations = evals.filter(mine).filter(e => e.grade === 'excellent' || e.grade === 'good').length;
  const reviews = confirms.filter(mine).filter(r => r.homeworkStatus === 'confirmed' || r.tasmeeStatus === 'confirmed').length;
  const surahs = c ? Math.max(0, (c.pos && c.pos.s ? c.pos.s : 1) - 1) : 0;
  const juz = Math.floor(surahs / 20);
  return {
    surahs,
    recitations,
    reviews,
    juz,
    deeds: deeds.filter(mine).length,
    khatm: surahs >= 114,
    stones: Math.min(20, surahs),
    windows: Math.min(MAX_WINDOWS, recitations),
    lanterns: Math.min(MAX_LANTERNS, reviews)
  };
}

const stoneGrad = (id) => `
  <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F2E7CE"/><stop offset="0.55" stop-color="#E4D4B4"/><stop offset="1" stop-color="#CDB893"/>
  </linearGradient>`;

function windows(s) {
  const n = Math.max(4, s.windows);
  const lit = s.windows;
  const span = 400 - 60;
  return Array.from({ length: n }, (_, i) => {
    const x = 230 + Math.round((span / n) * i);
    const on = i < lit;
    return `<g id="window-${i + 1}" class="window${on ? ' lit' : ''}">` +
      `<rect x="${x}" y="310" width="34" height="52" rx="16" fill="#6F8574"/>` +
      `<rect x="${x}" y="310" width="34" height="52" rx="16" fill="url(#winGlow)" opacity="${on ? 0.9 : 0}"/>` +
      `</g>`;
  }).join('');
}

function stones(s) {
  const n = Math.max(3, s.stones);
  const w = 400 / Math.max(6, n);
  return Array.from({ length: n }, (_, i) =>
    `<rect class="stone" x="${200 + Math.round(i * w)}" y="392" width="${Math.max(10, Math.round(w - 3))}" height="12" rx="3" ` +
    `fill="url(#stoneA)" stroke="#0F4C4A" stroke-opacity=".18" stroke-width="1" style="animation-delay:${(i * 0.06).toFixed(2)}s"/>`
  ).join('');
}

function lanterns(s) {
  const n = Math.max(2, s.lanterns);
  const spots = [];
  for (let i = 0; i < n; i++) {
    const left = i % 2 === 0;
    const step = Math.floor(i / 2);
    spots.push(left ? 118 - step * 26 : 676 + step * 26);
  }
  return spots.map((x, i) =>
    `<g id="lantern-${i + 1}" class="lantern" style="animation-delay:${(i * 0.35).toFixed(2)}s">` +
    `<circle cx="${x + 17}" cy="${347}" r="26" fill="url(#lampGlow)" opacity=".85"/>` +
    `<rect x="${x + 15}" y="360" width="4" height="46" rx="2" fill="#5E4526"/>` +
    `<rect x="${x + 11}" y="352" width="12" height="8" rx="3" fill="url(#goldA)"/>` +
    `<path d="M ${x + 4} 336 L ${x + 30} 336 L ${x + 26} 356 L ${x + 8} 356 Z" fill="url(#goldA)" stroke="#8A6A3F" stroke-width="1"/>` +
    `<path d="M ${x + 8} 339 L ${x + 26} 339 L ${x + 23} 353 L ${x + 11} 353 Z" fill="#FFDFA0" opacity=".92"/>` +
    `<rect x="${x + 2}" y="331" width="30" height="6" rx="3" fill="url(#goldA)"/>` +
    `</g>`
  ).join('');
}

export function mosqueSvg(s) {
  const domeLift = Math.min(26, s.juz * 6);
  const domeScale = 1 + Math.min(0.22, s.surahs * 0.006);
  const minaretH = 250 + Math.min(90, s.juz * 26);
  const mTop = 400 - minaretH;
  return `<svg class="mosque" viewBox="0 0 800 500" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs>
    <!-- stone sampled from the plate: lit face, mid, warm shadow -->
    <linearGradient id="stoneA" x1="0" y1="0" x2="0.15" y2="1">
      <stop offset="0" stop-color="#E8CFA6"/><stop offset="0.45" stop-color="#C9A472"/>
      <stop offset="1" stop-color="#8A6A3F"/>
    </linearGradient>
    <linearGradient id="stoneB" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stop-color="#DCBF93"/><stop offset="0.5" stop-color="#BC9666"/><stop offset="1" stop-color="#7E5F38"/>
    </linearGradient>
    <linearGradient id="domeA" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="#2A7F6E"/><stop offset="0.45" stop-color="#14564E"/><stop offset="1" stop-color="#082E2B"/>
    </linearGradient>
    <linearGradient id="goldA" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stop-color="#FFE9B8"/><stop offset="0.5" stop-color="#E3BE79"/><stop offset="1" stop-color="#A87C3C"/>
    </linearGradient>
    <!-- warm sunset rim on the right edge of every part -->
    <linearGradient id="rimR" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FFE3A8" stop-opacity="0"/><stop offset="1" stop-color="#FFE3A8" stop-opacity=".55"/>
    </linearGradient>
    <!-- ground contact darkening -->
    <linearGradient id="aoBase" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2A1C0C" stop-opacity="0"/><stop offset="1" stop-color="#2A1C0C" stop-opacity=".55"/>
    </linearGradient>
    <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFD98F" stop-opacity=".75"/><stop offset="1" stop-color="#FFD98F" stop-opacity="0"/></radialGradient>
    <radialGradient id="winGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#FFD98F" stop-opacity=".95"/><stop offset="1" stop-color="#FFD98F" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="khatmLight" cx="0.5" cy="1" r="0.85">
      <stop offset="0" stop-color="#FFD98F" stop-opacity=".6"/><stop offset="1" stop-color="#FFD98F" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
      <feColorMatrix in="n" type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="linear" slope=".16"/></feComponentTransfer>
    </filter>
  </defs>

  <g id="sky">
    <g id="clouds" fill="#FFF6E2" opacity=".14" filter="url(#soft)">
      <ellipse cx="150" cy="80" rx="70" ry="18"/><ellipse cx="350" cy="60" rx="55" ry="14"/><ellipse cx="600" cy="96" rx="48" ry="13"/>
    </g>
  </g>

  <g id="ground" opacity="0">
    <rect id="ground-base" x="0" y="400" width="800" height="100" fill="#D9C9A8"/>
    <rect id="ground-path" x="300" y="400" width="200" height="100" fill="#C9B78F"/>
  </g>

  <!-- contact shadow the building stands in -->
  <ellipse cx="400" cy="402" rx="248" ry="18" fill="#3A2410" opacity=".38" filter="url(#soft)"/>

  <g id="mosque-body">
    <rect id="wall-main" x="200" y="280" width="400" height="120" rx="3" fill="url(#stoneA)"/>
    <rect x="200" y="280" width="400" height="120" rx="3" fill="url(#rimR)"/>
    <rect x="200" y="280" width="400" height="120" rx="3" fill="url(#aoBase)"/>
    <rect x="200" y="280" width="400" height="120" rx="3" filter="url(#grain)" opacity=".5" style="mix-blend-mode:overlay"/>
    <rect x="196" y="272" width="408" height="12" rx="4" fill="url(#stoneB)"/>
    <g id="gate">
      <rect x="350" y="318" width="100" height="82" rx="48" fill="url(#domeA)"/>
      <rect x="361" y="329" width="78" height="71" rx="38" fill="#072725" opacity=".6"/>
      <rect x="396" y="318" width="8" height="82" fill="url(#rimR)" opacity=".5"/>
      <circle cx="400" cy="343" r="7" fill="url(#goldA)"/>
    </g>
    ${windows(s)}
    <g id="foundation">${stones(s)}</g>
  </g>

  <g id="dome" transform="translate(400 ${domeLift}) scale(${domeScale.toFixed(3)}) translate(-400 0)">
    ${WORLD_PARTS.dome
      ? `<image href="${WORLD_PARTS.dome}" x="285" y="40" width="230" height="242" preserveAspectRatio="xMidYMax meet"/>` +
        '<g id="dome-crescent"></g>'
      : `<path d="M 244 282 A 156 208 0 0 1 556 282 Z" fill="url(#domeA)"/>
    <path d="M 268 282 A 132 176 0 0 1 532 282 Z" fill="#2A7F6E" opacity=".20"/>
    <path d="M 244 282 A 156 208 0 0 1 556 282" fill="none" stroke="url(#rimR)" stroke-width="7" stroke-linecap="round"/>
    <rect x="398" y="44" width="4" height="32" rx="2" fill="url(#goldA)"/>
    <path id="dome-crescent" d="M400 18a12 12 0 1 0 0 24 9.5 9.5 0 1 1 0-24z" fill="url(#goldA)"/>`}
    <rect x="238" y="276" width="324" height="11" rx="5" fill="url(#stoneB)"/>
  </g>

  <g id="minaret-right">
    <rect x="580" y="${mTop}" width="32" height="${minaretH}" rx="3" fill="url(#stoneB)"/>
    <rect x="580" y="${mTop}" width="32" height="${minaretH}" rx="3" fill="url(#rimR)"/>
    <rect x="580" y="${mTop}" width="32" height="${minaretH}" rx="3" filter="url(#grain)" opacity=".45" style="mix-blend-mode:overlay"/>
    <rect x="574" y="${mTop + 40}" width="44" height="8" rx="3" fill="url(#stoneA)"/>
    <path d="M 575 ${mTop} L 596 ${mTop - 42} L 617 ${mTop} Z" fill="url(#domeA)"/>
    <path d="M 596 ${mTop - 42} L 617 ${mTop} L 604 ${mTop} Z" fill="url(#rimR)" opacity=".45"/>
    <circle cx="596" cy="${mTop - 48}" r="5" fill="url(#goldA)"/>
  </g>
  <g id="minaret-left">
    <rect x="188" y="${mTop}" width="32" height="${minaretH}" rx="3" fill="url(#stoneB)"/>
    <rect x="188" y="${mTop}" width="32" height="${minaretH}" rx="3" fill="url(#rimR)" opacity=".7"/>
    <rect x="188" y="${mTop}" width="32" height="${minaretH}" rx="3" filter="url(#grain)" opacity=".45" style="mix-blend-mode:overlay"/>
    <rect x="182" y="${mTop + 40}" width="44" height="8" rx="3" fill="url(#stoneA)"/>
    <path d="M 183 ${mTop} L 204 ${mTop - 42} L 225 ${mTop} Z" fill="url(#domeA)"/>
    <circle cx="204" cy="${mTop - 48}" r="5" fill="url(#goldA)"/>
  </g>

  ${lanterns(s)}
  ${s.khatm ? '<ellipse cx="400" cy="200" rx="260" ry="180" fill="url(#khatmLight)"/>' : ''}
</svg>`;
}

export const WORLD_STYLE = `
.world-stage{position:absolute;inset:0;overflow:hidden;border-radius:inherit}
.world-plate{position:absolute;inset:0;width:108%;height:100%;object-fit:cover;object-position:50% 52%;
  margin-inline-start:-4%;animation:worldDrift 38s ease-in-out infinite alternate;will-change:transform}
.world-stage .mosque{position:absolute;inset:auto 0 0 0;width:100%;height:86%;display:block}
.world-stage .window rect{transition:fill .5s,opacity .5s}
.world-stage .window.lit rect:first-child{fill:#D4B47A}
.world-stage .window.lit rect:last-child{opacity:.85}
.world-stage .lantern rect:nth-child(3){animation:flicker 3s ease-in-out infinite}
@keyframes flicker{0%,100%{opacity:.95}50%{opacity:.55}}
.world-stage #clouds{animation:cloudDrift 26s linear infinite}
.world-stage .stone{transform-box:fill-box;transform-origin:50% 100%;animation:stoneFly .8s cubic-bezier(.2,.9,.25,1) both}
@keyframes stoneFly{0%{opacity:0;transform:translateY(26px) scale(.6)}60%{opacity:1}100%{opacity:1;transform:translateY(0) scale(1)}}
`;
