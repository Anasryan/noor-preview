/* وجه الطفل: قاعدة واحدة + طبقات تعبير.
   كل الأفاتارز بتتبني من هنا، والتعبير بيتغير بالنسبة من غير ما نرسم أربع نسخ. */
export const SKIN = ['#F3D2B3', '#E4B48C', '#C68B5F', '#9C6440'];
export const HAIR = ['#2B2118', '#4A3527', '#1E1A17', '#6B4A2F'];
export const SHIRT = ['var(--emerald-700)', 'var(--sage-600)', 'var(--gold-600)', 'var(--slate-500)', 'var(--clay-600)', 'var(--lilac-500)'];

/* حالات الوجه: فخور ٩٠+، مجتهد ٦٠-٨٩، بيحاول ٣٠-٥٩، محتاج تشجيع أقل من ٣٠ */
export function exprFor(pct) {
  if (pct >= 90) return 'proud';
  if (pct >= 60) return 'keen';
  if (pct >= 30) return 'trying';
  return 'sad';
}

function hairBack(style, c) {
  if (style === 'hijab') return `<path d="M32 6c-13 0-21 9-21 22 0 11 5 18 9 22l3-6c-3-4-5-9-5-15 0-11 6-17 14-17s14 6 14 17c0 6-2 11-5 15l3 6c4-4 9-11 9-22C53 15 45 6 32 6z" fill="var(--sage-600)"/>`;
  if (style === 'bun') return `<circle cx="32" cy="9" r="6.5" fill="${c}"/>`;
  return '';
}
function hairFront(style, c) {
  if (style === 'hijab') return '';
  if (style === 'curly') return `<path d="M13 26c-1-11 7-19 19-19s20 8 19 19c-3-6-8-9-13-9-3 0-5 1-6 3-2-2-5-3-9-3-4 0-8 3-10 9z" fill="${c}"/><circle cx="15" cy="24" r="4" fill="${c}"/><circle cx="49" cy="24" r="4" fill="${c}"/>`;
  if (style === 'bun') return `<path d="M14 27c0-11 8-19 18-19s18 8 18 19c-2-7-7-11-12-11-2 0-4 1-6 2-2-1-4-2-7-2-4 0-9 4-11 11z" fill="${c}"/>`;
  return `<path d="M14 27c0-11 8-19 18-19s18 8 18 19c-2-7-8-10-14-10-3 0-6 1-8 2-3-2-8-1-14 8z" fill="${c}"/>`;
}

export function kidSvg(o = {}, size = 64) {
  const skin = o.skin || SKIN[0];
  const hairC = o.hairColor || HAIR[0];
  const style = o.hair || 'short';
  const shirt = o.shirt || SHIRT[0];
  const expr = o.expr || 'trying';
  const eyes = {
    proud: `<path d="M22 30c2-3 6-3 8 0M38 30c2-3 6-3 8 0" stroke="#3A2C22" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
    keen: `<circle cx="26" cy="31" r="2.1" fill="#3A2C22"/><circle cx="40" cy="31" r="2.1" fill="#3A2C22"/><circle cx="26.7" cy="30.3" r=".7" fill="#fff"/><circle cx="40.7" cy="30.3" r=".7" fill="#fff"/>`,
    trying: `<circle cx="26" cy="31" r="2.1" fill="#3A2C22"/><circle cx="40" cy="31" r="2.1" fill="#3A2C22"/><circle cx="26.7" cy="30.3" r=".7" fill="#fff"/><circle cx="40.7" cy="30.3" r=".7" fill="#fff"/>`,
    sad: `<circle cx="26" cy="32" r="2" fill="#3A2C22"/><circle cx="40" cy="32" r="2" fill="#3A2C22"/><path d="M23 28.6c1.8-1.4 4-1.4 5.8 0M37 28.6c1.8-1.4 4-1.4 5.8 0" stroke="#3A2C22" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".75"/>`
  }[expr];
  const brows = {
    proud: `<path d="M22 25.5c2-1.6 5-1.6 7 0M39 25.5c2-1.6 5-1.6 7 0" stroke="#3A2C22" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    keen: `<path d="M22 25.6c2.4-1.8 5.6-1.8 8-.4M38 25.2c2.4-1.4 5.6-1.4 8 .4" stroke="#3A2C22" stroke-width="1.9" fill="none" stroke-linecap="round"/>`,
    trying: `<path d="M22 26c2.2-1.4 5-1.4 7.2 0M38.8 26c2.2-1.4 5-1.4 7.2 0" stroke="#3A2C22" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".85"/>`,
    sad: `<path d="M22.5 24.6c2-1.8 5-1.4 7 .4M39.5 25c2-1.8 5-2.2 7-.4" stroke="#3A2C22" stroke-width="1.5" fill="none" stroke-linecap="round"/>`
  }[expr];
  const mouth = {
    proud: `<path d="M24 38.5c2.6 5 13.4 5 16 0-2.6 1.6-13.4 1.6-16 0z" fill="#B4564A"/><path d="M24 38.5c2.6 4.6 13.4 4.6 16 0" stroke="#8E3F35" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
    keen: `<path d="M26 39.5c2.4 3 9.6 3 12 0" stroke="#8E3F35" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    trying: `<path d="M27 40c2 2 8 2 10 0" stroke="#8E3F35" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
    sad: `<path d="M27 41.4c2-2 8-2 10 0" stroke="#8E3F35" stroke-width="1.7" fill="none" stroke-linecap="round"/>`
  }[expr];
  const blush = (expr === 'sad' || expr === 'proud') ? `<ellipse cx="21.5" cy="35.5" rx="3.4" ry="2.2" fill="#E58F7C" opacity=".45"/><ellipse cx="42.5" cy="35.5" rx="3.4" ry="2.2" fill="#E58F7C" opacity=".45"/>` : '';
  const crown = expr === 'proud' ? `<path d="M20 12.5l3.5 5 4.5-7 4 7 4.5-7 4.5 7 3.5-5 1 9.5H19z" fill="var(--gold-500)" stroke="var(--gold-700)" stroke-width="1.2" stroke-linejoin="round"/>` : '';
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" class="kid kid-${expr}" aria-hidden="true">
    <circle cx="32" cy="32" r="31" fill="var(--sage-100)"/>
    <path d="M12 64c0-11 9-19 20-19s20 8 20 19z" fill="${shirt}"/>
    ${hairBack(style, hairC)}
    <ellipse cx="32" cy="30" rx="14.5" ry="15.5" fill="${skin}"/>
    <ellipse cx="18.4" cy="31" rx="2.6" ry="3.4" fill="${skin}"/><ellipse cx="45.6" cy="31" rx="2.6" ry="3.4" fill="${skin}"/>
    ${hairFront(style, hairC)}
    ${blush}${brows}${eyes}${mouth}${crown}
  </svg>`;
}
