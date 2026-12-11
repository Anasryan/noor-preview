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
      `<rect x="${x}" y="310" width="34" height="52" rx="16" fill="#8AA899"/>` +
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
    `<rect x="${x + 15}" y="360" width="5" height="46" fill="#0F4C4A"/>` +
    `<rect x="${x}" y="330" width="34" height="34" rx="8" fill="url(#goldA)" stroke="#9A7434" stroke-width="1.2"/>` +
    `<rect x="${x + 6}" y="336" width="22" height="22" rx="5" fill="#FFE6AE" opacity=".9"/>` +
    `</g>`
  ).join('');
}

export function mosqueSvg(s) {
  const domeLift = Math.min(26, s.juz * 6);
  const domeScale = 1 + Math.min(0.22, s.surahs * 0.006);
  const minaretH = 250 + Math.min(90, s.juz * 26);
  return `<svg class="mosque" viewBox="0 0 800 500" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs>
    ${stoneGrad('stoneA')}${stoneGrad('stoneB')}
    <linearGradient id="domeA" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#1A6B5E"/><stop offset="0.5" stop-color="#0F4C4A"/><stop offset="1" stop-color="#0A3634"/>
    </linearGradient>
    <linearGradient id="goldA" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F0D9A8"/><stop offset="1" stop-color="#C79A52"/>
    </linearGradient>
    <radialGradient id="winGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#FFD98F" stop-opacity=".95"/><stop offset="1" stop-color="#FFD98F" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="khatmLight" cx="0.5" cy="1" r="0.8">
      <stop offset="0" stop-color="#FFD98F" stop-opacity=".55"/><stop offset="1" stop-color="#FFD98F" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6"/>
    </filter>
  </defs>

  <g id="sky">
    <g id="clouds" fill="#FFFFFF" opacity=".55">
      <ellipse cx="150" cy="80" rx="70" ry="18"/><ellipse cx="350" cy="60" rx="55" ry="14"/><ellipse cx="600" cy="96" rx="48" ry="13"/>
    </g>
  </g>

  <g id="ground" opacity="0">
    <rect id="ground-base" x="0" y="400" width="800" height="100" fill="#D9C9A8"/>
    <rect id="ground-path" x="300" y="400" width="200" height="100" fill="#C9B78F"/>
  </g>

  <ellipse cx="400" cy="404" rx="250" ry="16" fill="#3B2C18" opacity=".22" filter="url(#soft)"/>

  <g id="mosque-body">
    <rect id="wall-main" x="200" y="280" width="400" height="120" rx="4" fill="url(#stoneA)" stroke="#0F4C4A" stroke-opacity=".35" stroke-width="2"/>
    <rect x="200" y="280" width="400" height="10" fill="#0F4C4A" opacity=".18"/>
    <g id="gate">
      <rect x="350" y="320" width="100" height="80" rx="46" fill="url(#domeA)"/>
      <rect x="360" y="330" width="80" height="70" rx="38" fill="#0A3634" opacity=".55"/>
      <circle cx="400" cy="344" r="7" fill="url(#goldA)"/>
    </g>
    ${windows(s)}
    <g id="foundation">${stones(s)}</g>
  </g>

  <g id="dome" transform="translate(400 ${domeLift}) scale(${domeScale.toFixed(3)}) translate(-400 0)">
    <path d="M 246 282 Q 400 78 554 282 Z" fill="url(#domeA)"/>
    <path d="M 262 282 Q 400 108 538 282 Z" fill="#1A6B5E" opacity=".35"/>
    <rect x="242" y="276" width="316" height="10" rx="4" fill="#0F4C4A" opacity=".8"/>
    <rect x="397" y="58" width="5" height="26" rx="2" fill="url(#goldA)"/>
    <circle id="dome-crescent" cx="400" cy="52" r="11" fill="url(#goldA)"/>
  </g>

  <g id="minaret-right">
    <rect x="580" y="${400 - minaretH}" width="32" height="${minaretH}" rx="3" fill="url(#stoneB)" stroke="#0F4C4A" stroke-opacity=".35" stroke-width="2"/>
    <path d="M 575 ${400 - minaretH} L 596 ${400 - minaretH - 40} L 617 ${400 - minaretH} Z" fill="url(#domeA)"/>
    <circle cx="596" cy="${400 - minaretH - 46}" r="5" fill="url(#goldA)"/>
  </g>
  <g id="minaret-left">
    <rect x="188" y="${400 - minaretH}" width="32" height="${minaretH}" rx="3" fill="url(#stoneB)" stroke="#0F4C4A" stroke-opacity=".35" stroke-width="2"/>
    <path d="M 183 ${400 - minaretH} L 204 ${400 - minaretH - 40} L 225 ${400 - minaretH} Z" fill="url(#domeA)"/>
    <circle cx="204" cy="${400 - minaretH - 46}" r="5" fill="url(#goldA)"/>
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
