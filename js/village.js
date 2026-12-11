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
const H = 340;              // ارتفاع المشهد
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
  const MIN_CANVAS = 190, MIN_STEP = 80;
  const fitStep = (vw - 60) / Math.max(1, n);
  const scroll = n > FIT_MAX || fitStep < MIN_STEP;
  const W = scroll ? n * 152 : vw;
  // لو الصف زحمة، الحشو بيبقى بنص عرض فقاعة الاسم عشان أول وآخر اسم ما يتقصّوش
  const crowded = n > 4;
  const PAD = scroll ? 26 : (crowded ? 30 : Math.round(vw * 0.03));
  const step = scroll ? 152 : (W - PAD * 2) / n;
  // الخلفية بتتغطى على المشهد (cover) فخط الأرض بيتحسب من التغطية نفسها
  const scale = Math.max(W / 1600, H / 900);
  const plateTop = (H - 900 * scale) / 2;
  const GROUND = plateTop + PLATE_GROUND * scale;

  const hidden = mode === 'hidden';
  const plots = rows.map((r, i) => {
    const st = hidden ? NEUTRAL : r.w;
    const grow = hidden ? 0 : Math.min(1, (r.w.surahs * 4 + (r.w.recitations + r.w.reviews) * 1.6) / 80);
    const canvas = Math.min(scroll ? MIN_CANVAS : 400, Math.max(MIN_CANVAS, step * (hidden ? 1.15 : (1.05 + 0.95 * grow))));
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
    const fh = Math.round(Math.min(130, Math.max(40, 307 * scale)));
    const fw = Math.round(fh * FIG_RATIO);
    // فقاعة الاسم بتتحرك مع طول الطفل، مش مقاس ثابت
    // فقاعة الاسم بتتقاس من طول الطفل نفسه (نسبة ثابتة)، عشان ما تبقاش أكبر منه في الصفوف الزحمة
    const fs = Math.round(Math.min(12, Math.max(9, fh * 0.075)));
    const kw = Math.round(Math.min(120, Math.max(46, step - 3)));
    const figX = cx + canvas * 0.26;
    const kx = Math.min(W - kw / 2 - 2, Math.max(kw / 2 + 2, figX));
    return '<div class="v-plot' + (lead ? ' lead' : '') + '" data-id="' + r.c.id + '" style="left:' + Math.round(cx - canvas / 2) + 'px;top:' + Math.round(top) + 'px;width:' + Math.round(canvas) + 'px">' +
        mosqueSvg(st) +
      '</div>' +
      '<div class="v-kid" data-id="' + esc(r.c.id) + '" style="left:' + Math.round(kx) + 'px;top:' + Math.round(GROUND - fh - 2) + 'px;width:' + kw + 'px;gap:' + Math.max(1, Math.round(fs * 0.35)) + 'px">' +
        '<span class="v-name" style="font-size:' + fs + 'px;padding:' + Math.max(0, Math.round(fs * 0.14)) + 'px ' + Math.round(fs * 0.62) + 'px;border-radius:' + Math.round(fs * 1.15) + 'px">' +
          medalInline(badge, fs) + '<i class="v-nm">' + esc(shortName(r.c.name)) + '</i></span>' +
        scoreChip(r, mode, fs, crowded) +
      '</div>' +
      '<div class="v-figwrap" data-id="' + esc(r.c.id) + '" style="left:' + Math.round(figX) + 'px;top:' + Math.round(GROUND - fh) + 'px;width:' + fw + 'px;height:' + fh + 'px">' +
        (FIG_FALLBACK ? figureSvg(r.c.gender === 'girl' ? 'girl' : 'boy', fw, esc(r.c.id)) : figureImg(r.c, fh)) +
      '</div>';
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
  const s = Math.round(fs * 1.45);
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
    return '<span class="v-score" style="font-size:' + (fs - 1) + 'px">' + n + ' من 3</span>';
  }
  return '<span class="v-score" style="font-size:' + (fs - 1) + 'px"><b style="font-size:' + fs + 'px">' + r.w.surahs + '</b> ' + (r.w.surahs === 1 ? 'سورة' : 'سور') + '</span>';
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
