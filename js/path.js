// الورد على شكل طريق: محطة لكل عنصر، والطريق بيتلوّن ورا الطفل لحد ما يوصل للمسجد.
// نفس البيانات بالظبط (صفحة + نوع + حالة)، بس الرسم رحلة مش ليستة.
// نسختين: طريق طويل نازل (شاشة واقفة) وطريق بالعرض (شاشة نايمة). CSS بيوري واحدة.
import { arNum } from './core.js';
import { avatarSvg } from './avatars.js';
import { KINDS } from './wird.js';

// علامة النوع: مصحف مفتوح للحفظ، سهم راجع للمراجعة، قلم للواجب
const MARK = {
  hifz: '<path d="M12 6.2c-2-1.7-4.7-2.2-7.2-1.5V18c2.5-.7 5.2-.2 7.2 1.5 2-1.7 4.7-2.2 7.2-1.5V4.7C16.7 4 14 4.5 12 6.2zM12 6.2v13.3"/>',
  review: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/>',
  wajib: '<path d="M4 20l4.6-1 9.9-9.9-3.6-3.6L5 15.4z"/>'
};

function mosque(lit, axis) {
  const dome = lit ? 'url(#roadDome-' + axis + ')' : 'var(--sage-400)';
  const wall = lit ? 'var(--emerald-700)' : 'var(--gold-300)';
  const win = lit ? 'var(--gold-100)' : 'var(--ivory-200)';
  // مرسوم حوالين نقطة الأصل = نص قاعدة المسجد
  return `<g>
    <rect x="-24" y="-44" width="46" height="44" rx="4" style="fill:${dome}"/>
    <path d="M-24-42c0-14 10-24 23-24s23 10 23 24z" style="fill:${dome}"/>
    <circle cx="-1" cy="-70" r="3.2" style="fill:${lit ? 'var(--gold-500)' : 'var(--ivory-200)'}"/>
    <rect x="24" y="-60" width="9" height="60" rx="3" style="fill:${wall}"/>
    <path d="M28.5-68l4 8h-8z" style="fill:${wall}"/>
    <rect x="-34" y="-18" width="10" height="18" rx="2" style="fill:${lit ? 'var(--emerald-800)' : 'var(--gold-300)'}"/>
    <path d="M-1-34a9 9 0 0 1 9 9v11H-10v-11a9 9 0 0 1 9-9z" style="fill:${win}"/>
  </g>`;
}

const DOWN = { axis: 'v', W: 320, TOP: 62, STEP: 74, PAD: 64, GAP: 150, MOSQUE: 1.7, TAIL: 30 };
const WIDE = { axis: 'h', W: 470, TOP: 68, STEP: 0, PAD: 46, GAP: 96, MOSQUE: 1.1, TAIL: 0, WAVE: 9 };

function layout(cfg, n) {
  const pts = [];
  if (cfg.axis === 'v') {
    for (let i = 0; i < n; i++) pts.push({ x: i % 2 === 0 ? cfg.W - cfg.PAD : cfg.PAD, y: cfg.TOP + i * cfg.STEP });
    const lastY = cfg.TOP + Math.max(0, n - 1) * cfg.STEP;
    return { pts, last: { x: cfg.W / 2, y: lastY + cfg.GAP }, H: lastY + cfg.GAP + cfg.TAIL + 40 };
  }
  const right = cfg.W - cfg.PAD, left = cfg.PAD + 96;
  const step = n > 1 ? (right - left) / (n - 1) : 0;
  for (let i = 0; i < n; i++) pts.push({ x: right - i * step, y: cfg.TOP + (i % 2 === 0 ? -cfg.WAVE : cfg.WAVE) });
  return { pts, last: { x: left - 84, y: cfg.TOP }, H: cfg.TOP + 88 };
}

function seg(cfg, a, b) {
  if (cfg.axis === 'v') {
    const my = (a.y + b.y) / 2;
    return `M${a.x} ${a.y}C${a.x} ${my},${b.x} ${my},${b.x} ${b.y}`;
  }
  const mx = (a.x + b.x) / 2;
  return `M${a.x} ${a.y}C${mx} ${a.y},${mx} ${b.y},${b.x} ${b.y}`;
}

// الأرض والسما والمسار: كل ده خلفية، عشان المحطات تبقى واقفة في مكان مش على ورقة فاضية
function ground(cfg, H, last, gid) {
  const gy = Math.round(H * (cfg.axis === 'v' ? 0.34 : 0.52));
  const band = cfg.axis === 'v'
    ? `<rect x="10" y="${Math.round(last.y - 104)}" width="${cfg.W - 20}" height="140" rx="28" style="fill:var(--ivory-100)"/>
       <rect x="10" y="${Math.round(last.y - 104)}" width="${cfg.W - 20}" height="140" rx="28" fill="none" style="stroke:var(--ivory-200)"/>`
    : '';
  return `<defs>
      <linearGradient id="roadSky-${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:var(--ivory-100)"/><stop offset="1" style="stop-color:var(--gold-100)"/>
      </linearGradient>
    </defs>
    <rect width="${cfg.W}" height="${H}" style="fill:url(#roadSky-${gid})"/>
    <path d="M0 ${gy}Q${cfg.W * 0.28} ${gy - 16} ${cfg.W * 0.52} ${gy + 4}T${cfg.W} ${gy - 6}L${cfg.W} ${H}L0 ${H}Z" style="fill:var(--ivory-100)"/>
    <path d="M0 ${gy + 46}Q${cfg.W * 0.34} ${gy + 30} ${cfg.W * 0.62} ${gy + 52}T${cfg.W} ${gy + 40}L${cfg.W} ${H}L0 ${H}Z" style="fill:var(--ivory-200)"/>
    ${band}`;
}

function road(cfg, links) {
  const edge = links.map(l => `<path d="${l.d}" fill="none" style="stroke:var(--gold-300)" stroke-width="24" stroke-linecap="round"/>`).join('');
  const bed = links.map(l => `<path d="${l.d}" fill="none" style="stroke:var(--ivory-100)" stroke-width="19" stroke-linecap="round"/>`).join('');
  const dash = links.map(l => `<path d="${l.d}" fill="none" style="stroke:var(--gold-600)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="7 13"/>`).join('');
  const doneBed = links.filter(l => l.on).map(l => `<path d="${l.d}" fill="none" style="stroke:var(--sage-200)" stroke-width="19" stroke-linecap="round"/>`).join('');
  const doneDash = links.filter(l => l.on).map(l => `<path d="${l.d}" fill="none" style="stroke:var(--emerald-700)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="7 13"/>`).join('');
  return edge + bed + dash + doneBed + doneDash;
}

function draw(items, { avatar, color, justDone } = {}, cfg) {
  const n = items.length;
  const { pts, last, H } = layout(cfg, n);
  const curIdx = items.findIndex(i => !i.done);
  const allDone = n > 0 && curIdx === -1;

  const links = [];
  for (let i = 0; i < n - 1; i++) links.push({ d: seg(cfg, pts[i], pts[i + 1]), on: items[i].done });
  if (n) links.push({ d: seg(cfg, pts[n - 1], last), on: allDone });

  const svg = `<svg class="road-svg" viewBox="0 0 ${cfg.W} ${H}" width="${cfg.W}" height="${H}" aria-hidden="true">
      <defs><linearGradient id="roadDome-${cfg.axis}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:var(--emerald-600)"/><stop offset="1" style="stop-color:var(--emerald-800)"/>
      </linearGradient></defs>
      ${ground(cfg, H, last, cfg.axis)}
      ${road(cfg, links)}
      <g class="road-mosque${allDone ? ' lit' : ''}" transform="translate(${last.x} ${last.y + (cfg.axis === 'v' ? 14 : 30)}) scale(${cfg.MOSQUE})">${mosque(allDone, cfg.axis)}</g>
    </svg>`;

  const stations = items.map((it, i) => {
    const k = KINDS[it.kind] || KINDS.review;
    const state = it.done ? 'done' : i === curIdx ? 'cur' : 'next';
    const label = it.page ? 'صفحة ' + arNum(it.page) : k.label;
    const tick = '<svg class="tk" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>';
    const mark = `<svg class="bi" viewBox="0 0 24 24">${MARK[it.kind] || MARK.review}</svg>`;
    const badge = `<button class="badge k-${it.kind}${it.page ? '' : ' icon'}" data-toggle="${it.id}" aria-label="${label} — ${it.done ? 'خلصتها' : 'لسه'}">` +
      mark + '<span class="num">' + (it.page ? arNum(it.page) : k.short) + '</span>' + (it.done ? tick : '') + '</button>';
    const face = state === 'cur' && avatar ? `<span class="face">${avatarSvg(avatar, color, 56)}</span>` : '';
    const go = it.page
      ? `<button class="wgo" data-open-page="${it.page}" aria-label="افتح صفحة ${arNum(it.page)}">افتح</button>`
      : '';
    const tag = it.carriedFrom
      ? '<span class="tag"><svg viewBox="0 0 24 24"><path d="M6 3v18M6 4h11l-2 4 2 4H6"/></svg>' +
        '<span class="tag-full">من يوم فات</span><span class="tag-short">قديمة</span></span>'
      : '';
    return `<div class="st ${state}${justDone && justDone === it.id ? ' justDone' : ''}" style="left:${pts[i].x}px;top:${pts[i].y}px">` +
      face + badge + tag + go + '</div>';
  }).join('');

  const arrived = allDone && avatar
    ? `<div class="st arrived" style="left:${last.x}px;top:${last.y + (cfg.axis === 'v' ? 26 : 34)}px"><span class="face">${avatarSvg(avatar, color, 56)}</span></div>`
    : '';

  return `<div class="road road-${cfg.axis}" style="height:${H}px">${svg}${stations}${arrived}</div>`;
}

export function wirdRoad(items, opts) {
  return draw(items, opts, DOWN) + draw(items, opts, WIDE);
}
