// شخصية الطفل: جسم كامل واقف، متجه، بنفس لغة المسجد (تدرجات دافئة، حافة نار
// على اليمين، ظل على الأرض). الحركة كلها transform/opacity عشان تفضل رخيصة.
//
// الوحدة بتضيف حوالي ٤ كيلو للحزمة مرة واحدة، ومفيش أي صورة جديدة على الشبكة.

const PALETTES = {
  boy: { dress: ['#2E8B74', '#17604F', '#0B3A31'], trim: '#E3BE79', skin: ['#F6D3AE', '#E4AE80', '#C1855A'], hair: '#3A2A1E' },
  girl: { dress: ['#2E8B74', '#17604F', '#0B3A31'], trim: '#E3BE79', skin: ['#F6D3AE', '#E4AE80', '#C1855A'], hair: '#3A2A1E' }
};

export function figureSvg(kind = 'boy', size = 84, id = '') {
  const p = PALETTES[kind] || PALETTES.boy;
  const u = id ? '-' + id : '';
  const girl = kind === 'girl';
  return `<svg class="fig fig-${kind}" viewBox="0 0 100 230" width="${size}" height="${Math.round(size * 2.3)}" aria-hidden="true">
  <defs>
    <linearGradient id="fDress${u}" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="${p.dress[0]}"/><stop offset="0.55" stop-color="${p.dress[1]}"/><stop offset="1" stop-color="${p.dress[2]}"/>
    </linearGradient>
    <linearGradient id="fSkin${u}" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="${p.skin[0]}"/><stop offset="0.6" stop-color="${p.skin[1]}"/><stop offset="1" stop-color="${p.skin[2]}"/>
    </linearGradient>
    <linearGradient id="fGold${u}" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#FFE9B8"/><stop offset="0.5" stop-color="#E3BE79"/><stop offset="1" stop-color="#A87C3C"/>
    </linearGradient>
    <linearGradient id="fRim${u}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0.55" stop-color="#FFE3A8" stop-opacity="0"/><stop offset="1" stop-color="#FFE3A8" stop-opacity=".5"/>
    </linearGradient>
  </defs>

  <ellipse cx="50" cy="223" rx="27" ry="6" fill="#2A1C0C" opacity=".3"/>

  <g class="fig-breathe">
    <!-- legs: قصيرة، الثوب بيغطي لأكتر من الركبة -->
    <rect x="40" y="186" width="10" height="28" rx="5" fill="#EFE3CC"/>
    <rect x="51" y="186" width="10" height="28" rx="5" fill="#E3D4B8"/>
    <path d="M36 210h16a4 4 0 0 1 0 8H36a4 4 0 0 1 0-8z" fill="#4A3524"/>
    <path d="M49 210h16a4 4 0 0 1 0 8H49a4 4 0 0 1 0-8z" fill="#3E2C1D"/>

    <!-- thobe -->
    <path d="M50 60c-12 0-21 5-23 14l-4 100c0 6 4 10 10 10h34c6 0 10-4 10-10l-4-100c-2-9-11-14-23-14z" fill="url(#fDress${u})"/>
    <path d="M50 60c-12 0-21 5-23 14l-4 100c0 6 4 10 10 10h3l2-124z" fill="#0B3A31" opacity=".3"/>
    <path d="M64 68l6 106c0 6-4 10-10 10h-2l5-116z" fill="url(#fRim${u})"/>

    <!-- sleeves + hands -->
    <path d="M29 74c-4 3-6 8-7 13l-4 52c0 5 3 8 7 8s7-3 7-8l2-52c0-6-1-10-5-13z" fill="url(#fDress${u})"/>
    <path d="M29 74c-4 3-6 8-7 13l-4 52c0 5 3 8 7 8h1l3-73z" fill="#0B3A31" opacity=".22"/>
    <path d="M71 74c4 3 6 8 7 13l4 52c0 5-3 8-7 8s-7-3-7-8l-2-52c0-6 1-10 5-13z" fill="url(#fDress${u})"/>
    <path d="M71 74c4 3 6 8 7 13l4 52c0 5-3 8-7 8h-1l-3-73z" fill="url(#fRim${u})"/>
    <circle cx="26" cy="150" r="7" fill="url(#fSkin${u})"/>
    <circle cx="74" cy="150" r="7" fill="url(#fSkin${u})"/>

    <!-- collar + placket -->
    <path d="M50 60c-5 0-9 1-12 3l12 13 12-13c-3-2-7-3-12-3z" fill="#F7EFDD"/>
    <path d="M50 76v30" stroke="url(#fGold${u})" stroke-width="1.6" opacity=".85"/>
    <circle cx="50" cy="90" r="1.9" fill="url(#fGold${u})"/>
    <circle cx="50" cy="102" r="1.9" fill="url(#fGold${u})"/>
    <path d="M34 178h32" stroke="url(#fGold${u})" stroke-width="1.4" opacity=".55"/>
  </g>

  <g class="fig-head">
    <!-- neck -->
    <rect x="45" y="52" width="10" height="14" rx="5" fill="${p.skin[2]}"/>
    <!-- face -->
    <ellipse cx="50" cy="38" rx="21" ry="22" fill="url(#fSkin${u})"/>
    <ellipse cx="50" cy="42" rx="21" ry="18" fill="#FFE3C2" opacity=".25"/>
    ${girl
      ? `<path d="M50 12c-14 0-24 10-24 24 0 6 2 10 4 13 1-12 8-18 20-18s19 6 20 18c2-3 4-7 4-13 0-14-10-24-24-24z" fill="#2F6E5E"/>
         <path d="M27 38c0 10 2 18 5 24-6-4-9-12-9-22 0-4 1-8 3-11 0 3 1 6 1 9z" fill="#275C4F"/>`
      : `<path d="M50 14c-13 0-22 8-22 20 0 3 .5 6 1.5 8 2-9 9-14 20-14s18 5 20 14c1-2 1.5-5 1.5-8 0-12-9-20-21-20z" fill="${p.hair}"/>
         <path d="M50 9c-8 0-13 3-13 3l1 5c3-1 7-2 12-2s9 1 12 2l1-5s-5-3-13-3z" fill="#F7EFDD"/>`}
    <!-- eyes -->
    <ellipse cx="42" cy="39" rx="3.1" ry="3.6" fill="#2A1C12"/>
    <ellipse cx="58" cy="39" rx="3.1" ry="3.6" fill="#2A1C12"/>
    <circle cx="43.1" cy="37.8" r="1" fill="#FFF8EC" opacity=".9"/>
    <circle cx="59.1" cy="37.8" r="1" fill="#FFF8EC" opacity=".9"/>
    <g class="fig-lids">
      <path d="M38.6 37.6a4 4 0 0 1 6.8 0 4 4 0 0 0-6.8 0z" fill="url(#fSkin${u})"/>
      <path d="M54.6 37.6a4 4 0 0 1 6.8 0 4 4 0 0 0-6.8 0z" fill="url(#fSkin${u})"/>
    </g>
    <!-- brows, nose, smile -->
    <path d="M38.4 32.6c1.6-1.4 4.4-1.4 6 0" stroke="${p.hair}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <path d="M55.6 32.6c1.6-1.4 4.4-1.4 6 0" stroke="${p.hair}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <path d="M50 42v4" stroke="${p.skin[2]}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
    <path d="M45.5 50c2.6 2.2 6.4 2.2 9 0" stroke="#9C5A3C" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    <circle cx="36" cy="45" r="2.4" fill="#E98B7A" opacity=".28"/>
    <circle cx="64" cy="45" r="2.4" fill="#E98B7A" opacity=".28"/>
  </g>
</svg>`;
}

export const FIGURE_STYLE = `
.fig{display:block;overflow:visible}
.fig .fig-breathe{transform-box:fill-box;transform-origin:50% 100%;animation:figBreathe 4.6s ease-in-out infinite}
.fig .fig-head{transform-box:fill-box;transform-origin:50% 92%;animation:figSway 6.4s ease-in-out infinite}
.fig .fig-lids{animation:figBlink 5.8s ease-in-out infinite}
@keyframes figBreathe{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.018) translateY(-.6px)}}
@keyframes figSway{0%,100%{transform:rotate(-.7deg)}50%{transform:rotate(.7deg)}}
@keyframes figBlink{0%,96%,100%{opacity:0}97.5%{opacity:1}98.8%{opacity:0}}
@media (prefers-reduced-motion:reduce){
  .fig .fig-breathe,.fig .fig-head,.fig .fig-lids{animation:none}
}
`;
