// القرية: الشاشة الجماعية.
//
// المشهد واحد لكل الأطفال، مش كارت لكل واحد. كل طفل له أرضه على نفس المصطبة،
// والمبنى بتاعه هو تقييمه: كل سورة متأكدة بتوسّع البيت، كل مراجعة مؤكدة بتولّع
// فانوس، وكل جزء بيطوّل المأذنة. الترتيب من اليمين للشمال على حسب الشغل المتأكد،
// وأول واحد عليه تاج دهبي. لو المعلم قافل لوحة الترتيب، مفيش ترتيب ومفيش أرقام.
import { avatarSvg, badgeSvg } from './avatars.js';
import { mosqueSvg } from './world.js';

const PLATE = 'css/worlds/night-plate.webp';
const STEP = 252;          // مسافة بين طفل وطفل
const PAD = 70;            // فراغ في أول وآخر المشهد
const H = 390;             // ارتفاع المشهد
const GROUND = 272;        // خط الأرض اللي المبانين بتقف عليه
const PLATE_GROUND = 505;  // خط الأرض في صورة الخلفية (من ٩٠٠)

export function scoreOf(w) {
  return w.surahs * 100 + w.recitations + w.reviews;
}

export function villageHtml(rows, mode) {
  const n = rows.length;
  const W = Math.max(900, n * STEP + PAD * 2);
  const scale = W / 1600;
  const plateTop = GROUND - PLATE_GROUND * scale;

  const plots = rows.map((r, i) => {
    const w = Math.round(300 + Math.min(80, r.w.surahs * 4 + (r.w.recitations + r.w.reviews) * 1.6));
    const cx = W - PAD - i * STEP - STEP / 2;
    const top = GROUND - w / 2;
    const lead = mode !== 'hidden' && i === 0 && scoreOf(r.w) > 0;
    return '<div class="v-plot" data-id="' + r.c.id + '" style="left:' + (cx - w / 2) + 'px;top:' + top + 'px;width:' + w + 'px">' +
        (lead ? '<span class="v-crown" style="top:' + Math.round(w * 0.049 - 30) + 'px">' + badgeSvg('crown', 34) + '</span>' : '') +
        mosqueSvg(r.w) +
      '</div>' +
      '<div class="v-kid" data-id="' + r.c.id + '" style="left:' + (cx + Math.round(w * 0.20)) + 'px;top:' + (GROUND - 8) + 'px">' +
        '<span class="v-av">' + avatarSvg(r.c.avatar, r.c.color, 58, r.c.name) + '</span>' +
        '<span class="v-name">' + r.c.name + '</span>' +
        scoreChip(r, mode) +
      '</div>';
  }).join('');

  return '<div class="v-wrap">' +
    '<div class="v-head"><h2>القرية</h2>' +
      '<span class="v-cap">' + (mode === 'hidden' ? 'كل واحد في مكانه' : 'الترتيب على الشغل المتأكد') + '</span></div>' +
    '<div class="v-scroll"><div class="v-inner" style="width:' + W + 'px;height:' + H + 'px">' +
      '<img class="v-plate" src="' + PLATE + '" alt="" decoding="async" style="width:' + W + 'px;top:' + Math.round(plateTop) + 'px">' +
      plots +
    '</div></div></div>';
}

function scoreChip(r, mode) {
  if (mode === 'hidden') return '';
  if (mode === 'grades') {
    const n = [r.ck.newDone, r.ck.reviewDone, r.ck.homeworkDone].filter(Boolean).length;
    return '<span class="v-score">' + n + ' من 3</span>';
  }
  return '<span class="v-score"><b>' + r.w.surahs + '</b> ' + (r.w.surahs === 1 ? 'سورة' : 'سور') + '</span>';
}

export function kidRowHtml(r, mode) {
  const bits = [];
  bits.push(r.w.surahs + ' سورة');
  if (r.w.reviews) bits.push(r.w.reviews + ' مراجعة');
  if (r.due) bits.push('مستني ' + r.due + ' مراجعة');
  if (r.streak > 1) bits.push(r.streak + ' يوم متواصل');
  const rank = mode === 'hidden' ? '' : '<span class="v-rank">' + (r.rank + 1) + '</span>';
  return '<button class="vrow" data-id="' + r.c.id + '">' +
    rank +
    '<span class="vrow-av">' + avatarSvg(r.c.avatar, r.c.color, 44, r.c.name) + '</span>' +
    '<span class="vrow-t"><b>' + r.c.name + '</b><span>' + bits.join(' • ') + '</span></span>' +
    '<span class="vrow-go">' + '‹' + '</span>' +
  '</button>';
}
