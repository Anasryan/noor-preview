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

export function figureVariantFor(child) {
  if (!child) return 'b1';
  const girl = child.gender === 'girl';
  const key = String(child.avatar || '') + '|' + String(child.name || child.id || '');
  let seed = 0;
  for (const ch of key) seed = (seed * 31 + ch.codePointAt(0)) % 9973;
  return (girl ? ['g1', 'g2', 'g3'] : ['b1', 'b2', 'b3'])[seed % 3];
}

export function figureImg(child, height, cls = '') {
  const v = figureVariantFor(child);
  const w = Math.round(height * FIG_RATIO);
  return '<img class="fig-img ' + cls + '" src="' + IMG[v] + '" width="' + w + '" height="' + height +
    '" alt="" decoding="async" draggable="false" data-fig="' + v + '">';
}
