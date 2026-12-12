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
export const WORLD_PARTS = { dome: 'css/worlds/part-dome.webp', wall: 'css/worlds/part-wall.webp',
  minaret: 'css/worlds/part-minaret.webp' };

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
  const colsL = [232, 272, 312, 350];
  const colsR = [433, 473, 513, 553];
  const slots = [];
  for (const y of [252, 292]) for (const x of colsL) slots.push([x, y]);
  for (const y of [252, 292]) for (const x of colsR) slots.push([x, y]);
  const lit = Math.min(s.windows, slots.length);
  const out = [];
  const w = 17, h = 27;
  const arch = (x, y, w, h) => 'M' + x + ',' + (y + h) + 'L' + x + ',' + (y + h * 0.55) +
    'Q' + x + ',' + (y + h * 0.08) + ' ' + (x + w / 2) + ',' + y +
    'Q' + (x + w) + ',' + (y + h * 0.08) + ' ' + (x + w) + ',' + (y + h * 0.55) +
    'L' + (x + w) + ',' + (y + h) + 'Z';
  for (let i = 0; i < slots.length; i++) {
    const [x, y] = slots[i];
    const on = i < lit;
    out.push('<g id="window-' + (i + 1) + '" class="window' + (on ? ' lit' : '') + '">' +
      '<path d="' + arch(x - 3, y - 3, w + 6, h + 3) + '" fill="#8A6B42" opacity=".55"/>' +
      '<path d="' + arch(x, y, w, h) + '" fill="#241B12"/>' +
      '<path d="' + arch(x + 2, y + 4, w - 4, h - 4) + '" fill="' + (on ? '#FFD48A' : '#4A4034') + '"/>' +
      '<path d="' + arch(x + 2, y + 4, w - 4, h - 4) + '" fill="url(#winGlow)" opacity="' + (on ? 0.85 : 0) + '"/>' +
      '</g>');
  }
  return out.join('');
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

// مستوى الترتيب بيبان في العمارة نفسها: قبة أصغر من غير مأذنة (٣)،
// قبة متوسطة بمأذنة واحدة (٢)، قبة أكبر بمأذنتين (١). كل مستوى مسجد كامل،
// مفيش مسجد ناقص ولا مكسور — الفرق في الكِبر والزينة بس.
export const LEVEL_DOME = { 1: 0.85, 2: 1.0, 3: 1.15 };
export const LEVEL_MINARETS = { 1: 0, 2: 1, 3: 2 };

export function mosqueSvg(s, level) {
  const lvl = level === 3 ? 3 : level === 2 ? 2 : 1;
  const domeLift = Math.min(26, s.juz * 6);
  const domeScale = (1 + Math.min(0.22, s.surahs * 0.006)) * LEVEL_DOME[lvl];
  const minarets = LEVEL_MINARETS[lvl];
  const minaretH = 336 + Math.min(62, s.juz * 7);
  const mTop = 402 - minaretH;
  const mW = +(minaretH * 0.1167).toFixed(1);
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
    <linearGradient id="wallFadeG" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000"/><stop offset=".09" stop-color="#fff"/>
      <stop offset=".91" stop-color="#fff"/><stop offset="1" stop-color="#000"/>
    </linearGradient>
    <mask id="wallFade"><rect x="200" y="229" width="400" height="173" fill="url(#wallFadeG)"/></mask>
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
    ${WORLD_PARTS.wall
      ? `<g id="wall-main" mask="url(#wallFade)"><image href="${WORLD_PARTS.wall}" x="200" y="229" width="400" height="171" preserveAspectRatio="xMidYMax meet"/></g>`
      : `<rect id="wall-main" x="200" y="229" width="400" height="171" rx="3" fill="url(#stoneA)"/>
    <rect x="200" y="229" width="400" height="171" rx="3" fill="url(#rimR)"/>
    <rect x="196" y="221" width="408" height="12" rx="4" fill="url(#stoneB)"/>`}
    <g id="gate"></g>
    ${windows(s)}
    <g id="foundation">${stones(s)}</g>
  </g>

  <g id="dome" transform="translate(0 ${-domeLift}) translate(400 229) scale(${domeScale.toFixed(3)}) translate(-400 -229)">
    ${WORLD_PARTS.dome
      ? `<image href="${WORLD_PARTS.dome}" x="309" y="39" width="182" height="190" preserveAspectRatio="xMidYMax meet"/>` +
        '<g id="dome-crescent"></g>'
      : `<path d="M 309 229 A 91 190 0 0 1 491 229 Z" fill="url(#domeA)"/>
    <path d="M 309 229 A 91 190 0 0 1 491 229" fill="none" stroke="url(#rimR)" stroke-width="6" stroke-linecap="round"/>
    <path id="dome-crescent" d="M400 14a11 11 0 1 0 0 22 8.6 8.6 0 1 1 0-22z" fill="url(#goldA)"/>`}
  </g>

  ${minarets >= 1 ? `<g id="minaret-right">
    ${WORLD_PARTS.minaret
      ? `<image href="${WORLD_PARTS.minaret}" x="${(596 - mW / 2).toFixed(1)}" y="${mTop}" width="${mW}" height="${minaretH}" preserveAspectRatio="xMidYMax meet"/>`
      : `<rect x="580" y="${mTop}" width="32" height="${minaretH}" rx="3" fill="url(#stoneB)"/>
    <path d="M 575 ${mTop} L 596 ${mTop - 42} L 617 ${mTop} Z" fill="url(#domeA)"/>`}
  </g>` : ''}
  ${minarets >= 2 ? `<g id="minaret-left">
    ${WORLD_PARTS.minaret
      ? `<image href="${WORLD_PARTS.minaret}" x="${(204 - mW / 2).toFixed(1)}" y="${mTop}" width="${mW}" height="${minaretH}" preserveAspectRatio="xMidYMax meet"/>`
      : `<rect x="188" y="${mTop}" width="32" height="${minaretH}" rx="3" fill="url(#stoneB)"/>
    <path d="M 183 ${mTop} L 204 ${mTop - 42} L 225 ${mTop} Z" fill="url(#domeA)"/>`}
  </g>` : ''}

  ${lanterns(s)}
  ${s.khatm ? '<ellipse cx="400" cy="200" rx="260" ry="180" fill="url(#khatmLight)"/>' : ''}
</svg>`;
}

export const WORLD_STYLE = `
.world-stage{position:absolute;inset:0;overflow:hidden;border-radius:inherit}
.world-plate{position:absolute;inset:0;width:108%;height:100%;object-fit:cover;object-position:50% 52%;
  margin-inline-start:-4%;animation:worldDrift 38s ease-in-out infinite alternate;will-change:transform}
.world-stage .mosque{position:absolute;inset:auto 0 0 0;width:100%;height:86%;display:block}
.world-stage .window path{transition:fill .6s,opacity .6s}
.world-stage .window.lit path:nth-child(3){fill:#FFD48A}
.world-stage .lantern rect:nth-child(3){animation:flicker 3s ease-in-out infinite}
@keyframes flicker{0%,100%{opacity:.95}50%{opacity:.55}}
.world-stage #clouds{animation:cloudDrift 26s linear infinite}
.world-stage .stone{transform-box:fill-box;transform-origin:50% 100%;animation:stoneFly .8s cubic-bezier(.2,.9,.25,1) both}
@keyframes stoneFly{0%{opacity:0;transform:translateY(26px) scale(.6)}60%{opacity:1}100%{opacity:1;transform:translateY(0) scale(1)}}
`;
