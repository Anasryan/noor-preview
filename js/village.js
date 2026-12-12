// القرية: الشاشة الجماعية.
//
// مشهد واحد لكل الأطفال، مش كارت لكل واحد. كل طفل له أرضه على نفس المصطبة،
// والمبنى بتاعه هو تقييمه: كل سورة متأكدة بتوسّع البيت، كل مراجعة مؤكدة بتولّع
// فانوس، وكل جزء بيطوّل المأذنة. الترتيب من اليمين للشمال على حسب الشغل المتأكد،
// وأول واحد عليه تاج دهبي قاعد على القبة. لو المعلم قافل لوحة الترتيب، مفيش
// ترتيب ومفيش أرقام ومفيش تاج.
//
// القرية بتتقاس على عرض الشاشة: كل الأطفال في مشهد واحد من غير سحب لحد ٦ أطفال،
// وأكتر من كده بيتسحب.
import { avatarSvg, badgeSvg } from './avatars.js';
import { mosqueSvg } from './world.js';
import { figureSvg } from './figure.js';
import { figureImg, FIG_RATIO } from './figureimg.js';

const PLATE = 'css/worlds/night-plate.webp';
const H = 460;              // ارتفاع المشهد
const PLATE_GROUND = 505;   // خط الأرض في صورة الخلفية (من ٩٠٠)
const FIT_MAX = 6;          // لحد كام طفل المشهد بيوسعهم من غير سحب
// لو الصور المرسومة مش موجودة، بنرجع للمتجه
const FIG_FALLBACK = false;

const NEUTRAL = { surahs: 0, recitations: 0, reviews: 0, juz: 0, deeds: 0, khatm: false, stones: 0, windows: 0, lanterns: 0 };

function esc(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// في المشهد بنكتب الاسم اللي المعلم بينادي بيه في الفصل (أول كلمة)، والاسم
// الكامل بيفضل في القايمة تحت وفي شاشة الطفل. الاسم الطويل بيلف سطرين مش بيتقص.
const COMPOUND = new Set(['عبد', 'أبو', 'ابو', 'أم', 'ام', 'بن', 'بنت']);
function shortName(name) {
  const t = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
  const w = t.split(' ');
  if (w.length > 1 && COMPOUND.has(w[0])) return w[0] + ' ' + w[1];
  return w[0] || t;
}

export function scoreOf(w) {
  return w.surahs * 100 + w.recitations + w.reviews;
}

export function villageHtml(rows, mode) {
  const n = rows.length;
  const vw = Math.min(Math.max(window.innerWidth || 360, 320), 900);
  // طول الطفل ما ينزلش عن ~62px (لوحة 190px). لو الأطفال مش لاقيين مساحة كفاية
  // بالعرض ده، القرية بتتسحب أفقيًا بـ152px لكل طفل بدل ما يتزنقوا ويصغّروا.
  // كل طفل له مسجد بمقاس مستواه، والمقاس ده هو اللي بيحدد المسافة بين الأطفال
  const LEVEL_CANVAS = { 1: 400, 2: 430, 3: 460 };
  const STEP = 250;
  const W = Math.max(vw, n * STEP);
  const scroll = W > vw + 1;
  // لو الصف زحمة، الحشو بيبقى بنص عرض فقاعة الاسم عشان أول وآخر اسم ما يتقصّوش
  const crowded = n > 4;
  const PAD = scroll ? 26 : (crowded ? 30 : Math.round(vw * 0.03));
  const step = W / Math.max(1, n);
  // الخلفية بتتغطى على المشهد (cover) فخط الأرض بيتحسب من التغطية نفسها
  const scale = Math.max(W / 1600, H / 900);
  const plateTop = (H - 900 * scale) / 2;
  const GROUND = plateTop + PLATE_GROUND * scale;

  const hidden = mode === 'hidden';
  const plots = rows.map((r, i) => {
    const st = hidden ? NEUTRAL : r.w;
    const grow = hidden ? 0 : Math.min(1, (r.w.surahs * 4 + (r.w.recitations + r.w.reviews) * 1.6) / 80);
    const lvl = hidden ? 1 : (r.place === 1 ? 3 : r.place === 2 ? 2 : 1);
    const canvas = LEVEL_CANVAS[lvl];
    const cx = W - PAD - i * step - step / 2;
    const top = GROUND - canvas / 2;
    const ph = canvas * 0.625;
    // الأول تاج، والتاني فضي، والتالت برونزي — ولو حد متعادل في الأول بياخد تاج زي صاحبه
    const has = mode !== 'hidden' && scoreOf(r.w) > 0;
    // الميدالية بقت جوه فقاعة الاسم (تاج/رقم)، فبتفضل ظاهرة في الصفوف الزحمة كمان
    const badge = !has ? '' : r.place === 1 ? 'crown' : r.place === 2 ? 'silver' : r.place === 3 ? 'bronze' : '';
    const lead = badge === 'crown';
    // طول الطفل = طول باب المسجد في البلاطة زي ما هي معروضة دلوقتي.
    // الباب = 116px لما البلاطة تتعرض بعرض 360px (مقاس PROP-PAIR اللي أنس وافق عليه)،
    // فطول الطفل = 307 × نسبة تغطية البلاطة. كده الطفل بيفضل بنفس نسبة الباب
    // سواء المشهد كله على الشاشة أو بيتسحب، ومش بيصغر لوحده لما الصف يزحم.
    // سقف ١٣٠px: لما القرية تتسحب البلاطة بتتغطى أوسع فبتزوم، والطفل ما يكبرش معاها
    // الطفل بمقاس مقروء عند ١× (٧٠–٨٥px)، والقبة بتكبر معاه فيبقى واقف قدام
    // العمارة مش جنبها. المقاس مربوط بحجم القبة المعروضة عشان يفضل ثابت مهما
    // كان عدد الأطفال أو السحب.
    // طول الطفل ثابت لكل الأطفال (مفيش طفل أكبر من طفل)، وأصغر من قبة مسجده
    const fh = 76;
    const fw = Math.round(fh * FIG_RATIO);
    // فقاعة الاسم بتتحرك مع طول الطفل، مش مقاس ثابت
    // فقاعة الاسم بتتقاس من طول الطفل نفسه (نسبة ثابتة)، عشان ما تبقاش أكبر منه في الصفوف الزحمة
    const fs = Math.round(Math.min(10, Math.max(8, fh * 0.30)));
    const kw = Math.round(Math.min(120, Math.max(46, step - 3)));
    // رجلين الطفل تحت قاعدة الحيطة، في المقدمة: خط الأرض بتاعه أوطى من قاعدة المسجد
    const plotBottom = top + canvas * 0.625;
    const kidGround = Math.min(H - 4, Math.round(plotBottom + 12));
    const figX = cx + canvas * 0.13;
    const kx = Math.min(W - kw / 2 - 2, Math.max(kw / 2 + 2, figX));
    return '<div class="v-plot' + (lead ? ' lead' : '') + '" data-id="' + r.c.id + '" style="left:' + Math.round(cx - canvas / 2) + 'px;top:' + Math.round(top) + 'px;width:' + Math.round(canvas) + 'px">' +
        mosqueSvg(st, lvl) +
      '</div>' +
      '<div class="v-kid" data-id="' + esc(r.c.id) + '" style="left:' + Math.round(kx) + 'px;top:' + Math.round(kidGround - fh - 2) + 'px;width:' + kw + 'px;gap:' + Math.max(1, Math.round(fs * 0.35)) + 'px">' +
        '<span class="v-name" style="font-size:' + fs + 'px;padding:' + Math.max(0, Math.round(fs * 0.10)) + 'px ' + Math.round(fs * 0.42) + 'px;border-radius:' + Math.round(fs * 1.0) + 'px">' +
          medalInline(badge, fs) + '<i class="v-nm">' + esc(shortName(r.c.name)) + '</i></span>' +
      '</div>' +
      '<div class="v-figwrap" data-id="' + esc(r.c.id) + '" style="left:' + Math.round(figX) + 'px;top:' + Math.round(kidGround - fh) + 'px;width:' + fw + 'px;height:' + fh + 'px">' +
        (FIG_FALLBACK ? figureSvg(r.c.gender === 'girl' ? 'girl' : 'boy', fw, esc(r.c.id)) : figureImg(r.c, fh)) +
      '</div>' +
      // هدف اللمس: الطفل + فقاعته = هدف واحد ٤٤×٤٤ على الأقل (قاعدة ui-ux-pro-max)
      '<div class="v-hit" data-id="' + esc(r.c.id) + '" style="left:' + Math.round(figX) + 'px;top:' + Math.round(kidGround - fh - Math.max(44, fh + 24)) + 'px;width:' + Math.max(44, fw + 18) + 'px;height:' + Math.max(44, fh + 24) + 'px"></div>';
  }).join('');

  return '<div class="v-wrap">' +
    '<div class="v-head"><h2>القرية</h2>' +
      '<span class="v-cap">' + (hidden ? 'كل واحد في مكانه' : rows.every(r => !r.place) ? 'لسه محدش بدأ' : 'الترتيب على الشغل المتأكد') + '</span></div>' +
    '<div class="v-scroll' + (scroll ? '' : ' fit') + '"><div class="v-inner" style="width:' + Math.round(W) + 'px;height:' + H + 'px;background-image:url(' + PLATE + ')">' +
      '' +
      plots +
    '</div></div></div>';
}

// الميدالية بقت جوه فقاعة الاسم: تاج صغير للأول، ورقم في دايرة للفضي والبرونزي.
// قبل كده كانت بتتحط فوق القبة، وفي الصفوف الزحمة كانت بتطفو في الهوا.
function medalInline(badge, fs) {
  if (!badge) return '';
  const s = Math.round(fs * 1.12);
  if (badge === 'crown') return '<span class="v-med v-med-crown" style="width:' + s + 'px;height:' + s + 'px">' + badgeSvg('crown', s) + '</span>';
  return '<span class="v-med v-med-n" data-medal="' + badge + '" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.74) + 'px">' + (badge === 'silver' ? 2 : 3) + '</span>';
}

function scoreChip(r, mode, fs, crowded) {
  fs = fs || 11;
  if (mode === 'hidden') return '';
  // في صف زحمة (٥ أطفال وأكتر) الرقم بيلغي الفقاعة، والنتيجة موجودة في القايمة تحت
  if (crowded) return '';
  if (mode === 'grades') {
    const n = [r.ck.newDone, r.ck.reviewDone, r.ck.homeworkDone].filter(Boolean).length;
    return '<span class="v-score" style="font-size:' + (fs - 1) + 'px;padding:1px 5px">' + n + ' من 3</span>';
  }
  return '<span class="v-score" style="font-size:' + (fs - 1) + 'px;padding:1px 5px"><b style="font-size:' + fs + 'px">' + r.w.surahs + '</b> ' + (r.w.surahs === 1 ? 'سورة' : 'سور') + '</span>';
}

// التاج بيتحط بعد الرسم على القبة نفسها: بنقيس الزعرفة في الـ svg ونقعد التاج عليها،
// عشان يبقى قاعد عليها في أي مقاس وفي العرضين.
export function placeCrowns(root) {
  root.querySelectorAll('.v-plot').forEach(plot => {
    const badge = plot.querySelector('.v-crown');
    const dome = plot.querySelector('#dome');
    if (!badge || !dome) return;
    const pb = plot.getBoundingClientRect();
    const db = dome.getBoundingClientRect();
    const cb = badge.getBoundingClientRect();
    const cx = db.left - pb.left + db.width / 2;
    const top = db.top - pb.top - cb.height + Math.max(3, Math.round(db.height * 0.08));
    badge.style.left = Math.round(cx - cb.width / 2) + 'px';
    badge.style.top = Math.round(top) + 'px';
    badge.style.opacity = '1';
  });
}

export function kidRowHtml(r, mode) {
  // في وضع «مخفي» القايمة المشتركة مبتقارنش حد بحد: اسم بس، من غير أرقام ولا ترتيب
  if (mode === 'hidden') {
    return '<button class="vrow" data-id="' + esc(r.c.id) + '">' +
      '<span class="vrow-av">' + avatarSvg(r.c.avatar, r.c.color, 44, r.c.name) + '</span>' +
      '<span class="vrow-t"><b>' + esc(r.c.name) + '</b></span>' +
      '<span class="vrow-go">‹</span>' +
    '</button>';
  }
  const bits = [];
  bits.push(r.w.surahs + ' سورة');
  if (r.w.reviews) bits.push(r.w.reviews + ' مراجعة');
  if (r.due) bits.push('مستني ' + r.due + ' مراجعة');
  if (r.streak > 1) bits.push(r.streak + ' يوم متواصل');
  const rank = r.place ? '<span class="v-rank">' + r.place + '</span>' : '';
  return '<button class="vrow" data-id="' + esc(r.c.id) + '">' +
    rank +
    '<span class="vrow-av">' + avatarSvg(r.c.avatar, r.c.color, 44, r.c.name) + '</span>' +
    '<span class="vrow-t"><b>' + esc(r.c.name) + '</b><span>' + esc(bits.join(' • ')) + '</span></span>' +
    '<span class="vrow-go">‹</span>' +
  '</button>';
}

// لما ترجع من ملف طفل أو من شاشته، القرية بتزحلق عليه هو بالظبط.
// من غير ما تتحرك لو هو ظاهر أصلاً، ولمعة خفيفة تحت رجليه مرة واحدة تدل عليه.
export function focusChild(root, id, reveal) {
  const sc = root.querySelector('.v-scroll');
  if (!sc || !id) return null;
  let kid;
  try { kid = root.querySelector('.v-figwrap[data-id="' + CSS.escape(String(id)) + '"]'); } catch (e) { kid = null; }
  if (!kid) return null;
  // راجعين من ملف الطفل: نطلّع القرية نفسها في الشاشة، لأن القايمة كانت تحت
  if (reveal) {
    const wrap = root.querySelector('.v-wrap');
    if (wrap) {
      const wr = wrap.getBoundingClientRect();
      const tb = root.querySelector('.topbar');
      const off = (tb ? tb.getBoundingClientRect().height : 61) + 10;
      if (wr.top < off - 6 || wr.bottom > (window.innerHeight || 640) + 4) window.scrollTo(0, Math.max(0, wr.top + window.scrollY - off));
    }
  }
  const cr = sc.getBoundingClientRect();
  const kr = kid.getBoundingClientRect();
  const inside = kr.left >= cr.left + 6 && kr.right <= cr.right - 6;
  const dx = Math.round((kr.left + kr.width / 2) - (cr.left + cr.width / 2));
  if (!inside) sc.scrollLeft += dx;
  kid.classList.add('v-focus');
  setTimeout(() => kid.classList.remove('v-focus'), 1700);
  return { inside: inside, dx: dx, scrollLeft: Math.round(sc.scrollLeft) };
}

/* ===== زووم المشهد بالصوابع =====
   من ١× لـ٣×، والسحب بالصابع يحرّك المشهد وانت مكبّر، ودبل تاتش يرجّع للمقاس الأصلي.
   عند ١× كل حاجة زي ما هي بالظبط: المقاسات والفقاعات والسحب الأفقي للصف. */
const ZMAX = 3;
export function bindZoom(root) {
  const sc = root.querySelector('.v-scroll');
  const inner = root.querySelector('.v-inner');
  if (!sc || !inner || sc.dataset.vz) return;
  sc.dataset.vz = '1';

  let z = 1, tx = 0, ty = 0, baseX = 0, baseY = 0;
  let startDist = 0, startZ = 1, startTx = 0, startTy = 0, startMid = null, startPt = null;
  let dragging = false, moved = 0, lastTap = 0;

  const cw = () => sc.clientWidth, ch = () => sc.clientHeight;
  const iw = () => inner.offsetWidth, ih = () => inner.offsetHeight;
  function base() {
    const a = inner.getBoundingClientRect(), b = sc.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top };
  }
  function clampPan() {
    tx = Math.min(-baseX, Math.max(cw() - z * iw() - baseX, tx));
    ty = Math.min(-baseY, Math.max(ch() - z * ih() - baseY, ty));
  }
  function paint() {
    if (z <= 1.001) { z = 1; tx = 0; ty = 0; inner.style.transform = ''; sc.style.touchAction = ''; return; }
    inner.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + z.toFixed(3) + ')';
    sc.style.touchAction = 'none';
  }
  function shiftScroll(d) {
    if (!d || Math.abs(d) < 1) return;
    const before = sc.scrollLeft;
    sc.scrollLeft = before + d;
    if (Math.abs(sc.scrollLeft - before) < 0.5) sc.scrollLeft = before - d;
  }
  function reset() {
    if (z === 1) return;
    // نرجّع المقاس ونفضل واقفين على نفس المكان اللي في نص الشاشة
    const pcx = (cw() / 2 - baseX - tx) / z;
    const want = cw() / 2 - pcx;
    z = 1; tx = 0; ty = 0;
    inner.style.transform = ''; sc.style.touchAction = '';
    shiftScroll(want - baseX);
    baseX = base().x;
  }

  // النسخة الكبيرة بتتحمّل بعد ما الصبع يثبت شوية، وللظاهرين في الشريط بس.
  // لو التحميل فشل أو النت بطيء، الأساس بيفضل زي ما هو: مفيش انتظار ولا سبينر.
  let xlTimer = 0;
  function upgradeVisible() {
    const r = sc.getBoundingClientRect();
    sc.querySelectorAll('.v-figwrap img[data-xl]').forEach(img => {
      if (img.dataset.xlOn) return;
      const b = img.getBoundingClientRect();
      if (b.right < r.left - 60 || b.left > r.right + 60) return;
      img.dataset.xlOn = '1';
      const big = new Image();
      big.onload = () => { if (img.dataset.xlOn) img.src = img.dataset.xl; };
      big.onerror = () => { img.dataset.xlOn = ''; };
      big.src = img.dataset.xl;
    });
  }
  function scheduleXl() {
    clearTimeout(xlTimer);
    if (z <= 1.5) return;
    xlTimer = setTimeout(upgradeVisible, 260);
  }

  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const mid = (a, b) => {
    const r = sc.getBoundingClientRect();
    return { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top };
  };

  sc.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      e.preventDefault();
      if (z === 1) { const b = base(); baseX = b.x; baseY = b.y; }
      startDist = dist(e.touches[0], e.touches[1]);
      startZ = z; startTx = tx; startTy = ty;
      startMid = mid(e.touches[0], e.touches[1]);
      dragging = false;
    } else if (e.touches.length === 1) {
      moved = 0;
      if (z > 1) {
        e.preventDefault();
        dragging = true;
        startPt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        startTx = tx; startTy = ty;
      }
    }
  }, { passive: false });

  sc.addEventListener('touchmove', e => {
    if (e.touches.length === 2 && startDist) {
      e.preventDefault();
      const d = dist(e.touches[0], e.touches[1]);
      const m = mid(e.touches[0], e.touches[1]);
      const px = (startMid.x - baseX - startTx) / startZ;
      const py = (startMid.y - baseY - startTy) / startZ;
      z = Math.max(1, Math.min(ZMAX, startZ * d / startDist));
      tx = m.x - baseX - z * px;
      ty = m.y - baseY - z * py;
      clampPan(); paint(); scheduleXl();
      moved = 99;
    } else if (e.touches.length === 1 && dragging && z > 1) {
      e.preventDefault();
      tx = startTx + (e.touches[0].clientX - startPt.x);
      ty = startTy + (e.touches[0].clientY - startPt.y);
      clampPan(); paint(); scheduleXl();
      moved = 99;
    }
  }, { passive: false });

  sc.addEventListener('touchend', e => {
    if (e.touches.length < 2) startDist = 0;
    if (e.touches.length === 1 && z > 1) {
      dragging = true;
      startPt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      startTx = tx; startTy = ty;
      return;
    }
    if (e.touches.length) return;
    dragging = false;
    scheduleXl();
    if (z > 1 && z <= 1.02) { reset(); return; }
    const now = Date.now();
    if (moved < 8) {
      if (now - lastTap < 330) { reset(); lastTap = 0; }
      else lastTap = now;
    }
  });

  sc.addEventListener('dblclick', e => { e.preventDefault(); reset(); });
}
