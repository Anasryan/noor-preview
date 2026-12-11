// شخصيات الأطفال المرسومة: صورة واحدة لكل شخصية، بوزة واحدة واقفة، خلفية شفافة.
// الحركة كلها transform على الصورة نفسها (تنفّس + ميل خفيف)، وبتقف مع reduce-motion.
//
// المتجه (figure.js) لسه موجود كخطة بديلة: لو الصور مش موجودة، بنرجع له.

const IMG = {
  b1: 'css/figs/fig-b1.webp', b2: 'css/figs/fig-b2.webp', b3: 'css/figs/fig-b3.webp',
  g1: 'css/figs/fig-g1.webp', g2: 'css/figs/fig-g2.webp', g3: 'css/figs/fig-g3.webp'
};

// نسبة الصورة: عرض/طول
export const FIG_RATIO = 0.335;

// كل مفتاح أفاتار له رقم شخصية ثابت (١/٢/٣)، والجنس بيحدد ولد ولا بنت.
// كده اللي بيختار شخصية من الشبكة بيشوف نفس الشخصية في القرية وفي ملفه.
export const FIG_KEYS = { g1: 'kc01', g2: 'kc07', g3: 'kc12', b1: 'kb01', b2: 'kc09', b3: 'kc10' };
const AV_INDEX = { kc01: 1, kb01: 1, kc07: 2, kc09: 2, kc12: 3, kc10: 3 };

export function figureVariantFor(child) {
  if (!child) return 'b1';
  const girl = child.gender === 'girl';
  let idx = AV_INDEX[String(child.avatar || '')];
  if (!idx) {
    const key = String(child.name || child.id || '');
    let seed = 0;
    for (const ch of key) seed = (seed * 31 + ch.codePointAt(0)) % 9973;
    idx = (seed % 3) + 1;
  }
  return (girl ? 'g' : 'b') + idx;
}

// نسخة كبيرة للزووم بس: بتتحمّل أول ما حد يزوّم فوق ١.٥×، وبالظاهرين في الشريط بس.
// الأساس (٣٤٠px) هو اللي بيتحمّل دايماً، فحد مبيزوّمش ميدفعش حاجة.
export function figureXl(v) {
  return 'css/figs/xl/fig-' + v + '-xl.webp';
}

export function figureImg(child, height, cls = '') {
  const v = figureVariantFor(child);
  const w = Math.round(height * FIG_RATIO);
  return '<img class="fig-img ' + cls + '" src="' + IMG[v] + '" width="' + w + '" height="' + height +
    '" alt="" decoding="async" draggable="false" data-fig="' + v + '" data-xl="' + figureXl(v) + '">';
}
