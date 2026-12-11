// 15 animal avatars drawn as inline SVG — no image files, no fonts, works offline.
// Style: flat, round, two-colour, one clear face. Same 64x64 grid for every avatar.

const EYES = (cx1, cx2, cy, r = 3.4) =>
  `<circle cx="${cx1}" cy="${cy}" r="${r}" fill="#26313F"/><circle cx="${cx2}" cy="${cy}" r="${r}" fill="#26313F"/>`;

const AVATARS = {
  cat: `<path d="M14 24l4-12 10 7z" fill="#F2B33D"/><path d="M50 24l-4-12-10 7z" fill="#F2B33D"/>
        <circle cx="32" cy="34" r="20" fill="#FBD28B"/>${EYES(25, 39, 31)}<path d="M32 38l-4 3h8z" fill="#E8845B"/>
        <path d="M32 41c-2 3-7 3-8 0M32 41c2 3 7 3 8 0" stroke="#26313F" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M12 38h8M12 44h8M52 38h-8M52 44h-8" stroke="#26313F" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>`,
  lion: `<circle cx="32" cy="34" r="23" fill="#D98B22"/>${Array.from({ length: 12 }, (_, i) => {
          const a = i * Math.PI / 6; return `<circle cx="${(32 + 21 * Math.cos(a)).toFixed(1)}" cy="${(34 + 21 * Math.sin(a)).toFixed(1)}" r="5.6" fill="#D98B22"/>`; }).join('')}
        <circle cx="32" cy="34" r="16" fill="#FBD28B"/>
        ${EYES(26, 38, 32)}<path d="M32 38l-3.5 2.5h7z" fill="#B4642A"/>
        <path d="M32 41c-2.5 3-7 2.5-8 0M32 41c2.5 3 7 2.5 8 0" stroke="#26313F" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  panda: `<circle cx="32" cy="34" r="20" fill="#FFFFFF"/><circle cx="15" cy="18" r="7" fill="#26313F"/><circle cx="49" cy="18" r="7" fill="#26313F"/>
        <ellipse cx="24" cy="31" rx="6" ry="7" fill="#26313F"/><ellipse cx="40" cy="31" rx="6" ry="7" fill="#26313F"/>
        <circle cx="24" cy="31" r="2.4" fill="#fff"/><circle cx="40" cy="31" r="2.4" fill="#fff"/>
        <ellipse cx="32" cy="42" rx="5" ry="3.4" fill="#26313F"/>`,
  fox: `<path d="M12 26l6-14 12 8z" fill="#E8845B"/><path d="M52 26l-6-14-12 8z" fill="#E8845B"/>
        <path d="M32 14c11 0 19 9 19 20S43 54 32 54 13 45 13 34s8-20 19-20z" fill="#F09A5B"/>
        <path d="M32 54c-8 0-13-6-13-13 4-4 8-5 13-5s9 1 13 5c0 7-5 13-13 13z" fill="#FFF6EC"/>
        ${EYES(25, 39, 31)}<ellipse cx="32" cy="45" rx="3.6" ry="2.6" fill="#26313F"/>`,
  bear: `<circle cx="17" cy="18" r="7" fill="#A9754F"/><circle cx="47" cy="18" r="7" fill="#A9754F"/>
        <circle cx="32" cy="34" r="20" fill="#C99062"/><ellipse cx="32" cy="40" rx="10" ry="8" fill="#F3D8B8"/>
        ${EYES(25, 39, 30)}<ellipse cx="32" cy="38" rx="4" ry="3" fill="#26313F"/>
        <path d="M32 41v3M28 46c2 2 6 2 8 0" stroke="#26313F" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  rabbit: `<ellipse cx="22" cy="14" rx="5.5" ry="13" fill="#F3D8E8"/><ellipse cx="42" cy="14" rx="5.5" ry="13" fill="#F3D8E8"/>
        <circle cx="32" cy="36" r="19" fill="#FBE9F2"/>${EYES(25, 39, 33)}<ellipse cx="32" cy="42" rx="3.4" ry="2.6" fill="#E884A8"/>
        <path d="M32 44v3M29 48c2 2 4 2 6 0" stroke="#26313F" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  frog: `<circle cx="20" cy="20" r="8" fill="#7BC96F"/><circle cx="44" cy="20" r="8" fill="#7BC96F"/>
        <circle cx="20" cy="20" r="4.4" fill="#fff"/><circle cx="44" cy="20" r="4.4" fill="#fff"/>
        <circle cx="20" cy="20" r="2.2" fill="#26313F"/><circle cx="44" cy="20" r="2.2" fill="#26313F"/>
        <circle cx="32" cy="38" r="18" fill="#8FD883"/>
        <path d="M22 42c4 5 16 5 20 0" stroke="#26313F" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  owl: `<path d="M12 22l6-6 6 6-6 6z" fill="#8A7BD8"/><path d="M52 22l-6-6-6 6 6 6z" fill="#8A7BD8"/>
        <circle cx="32" cy="34" r="19" fill="#A99BF0"/><circle cx="24" cy="31" r="6.5" fill="#fff"/><circle cx="40" cy="31" r="6.5" fill="#fff"/>
        <circle cx="24" cy="31" r="2.6" fill="#26313F"/><circle cx="40" cy="31" r="2.6" fill="#26313F"/>
        <path d="M32 36l-4 5h8z" fill="#F2B33D"/>`,
  penguin: `<ellipse cx="14" cy="36" rx="6" ry="12" fill="#2F3D4B"/><ellipse cx="50" cy="36" rx="6" ry="12" fill="#2F3D4B"/>
        <ellipse cx="32" cy="34" rx="18" ry="21" fill="#3A4A5A"/><ellipse cx="32" cy="39" rx="11" ry="14" fill="#fff"/>
        ${EYES(25, 39, 28, 3)}<path d="M32 33l-5 4 5 3 5-3z" fill="#F2B33D"/>`,
  turtle: `<ellipse cx="20" cy="49" rx="5.5" ry="4.5" fill="#8FD883"/><ellipse cx="40" cy="49" rx="5.5" ry="4.5" fill="#8FD883"/>
        <path d="M10 42c0-14 10-22 22-22s22 8 22 22z" fill="#4FB57D"/>
        <rect x="8" y="40" width="48" height="6" rx="3" fill="#3C9E6A"/>
        <path d="M32 21v20M21 27l4 14M43 27l-4 14" stroke="#2C7A52" stroke-width="2" fill="none"/>
        <path d="M11 41l-5 4 5 3z" fill="#8FD883"/>
        <circle cx="52" cy="34" r="7.5" fill="#8FD883"/><circle cx="55" cy="32" r="1.9" fill="#26313F"/>`,
  dolphin: `<path d="M12 40c4-13 16-21 28-19 7 1 11 5 13 9-5-1-9 0-12 3-6 6-17 10-25 9-3-.3-5-1-4-2z" fill="#4FA8D8"/>
        <path d="M30 22l3-9 6 8z" fill="#4FA8D8"/><path d="M12 40c-4 2-7 6-8 9 5 0 9-2 12-5z" fill="#4FA8D8"/>
        <circle cx="24" cy="31" r="2.8" fill="#26313F"/><circle cx="25" cy="30.2" r=".9" fill="#fff"/>
        <path d="M20 38c5 3 12 3 18 0" stroke="#2E7BA8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  butterfly: `<ellipse cx="20" cy="26" rx="10" ry="12" fill="#F2B33D" transform="rotate(-15 20 26)"/>
        <ellipse cx="44" cy="26" rx="10" ry="12" fill="#F2B33D" transform="rotate(15 44 26)"/>
        <ellipse cx="22" cy="44" rx="8" ry="9" fill="#F09A5B"/><ellipse cx="42" cy="44" rx="8" ry="9" fill="#F09A5B"/>
        <rect x="29" y="20" width="6" height="28" rx="3" fill="#26313F"/>
        <path d="M30 20l-4-6M34 20l4-6" stroke="#26313F" stroke-width="2" stroke-linecap="round"/>`,
  bird: `<circle cx="32" cy="34" r="18" fill="#4FA8D8"/>
        <path d="M32 16c-3-5-1-9 2-11 2 4 2 8 0 11z" fill="#3D8FBA"/>
        <ellipse cx="22" cy="38" rx="8" ry="10" fill="#7FC4E4" transform="rotate(12 22 38)"/>
        <path d="M48 34l8 3-8 4z" fill="#F2B33D"/>
        ${EYES(26, 38, 30, 3)}`,
  koala: `<circle cx="16" cy="24" r="9" fill="#B9C3CC"/><circle cx="48" cy="24" r="9" fill="#B9C3CC"/>
        <circle cx="32" cy="34" r="19" fill="#CDD6DD"/>${EYES(25, 39, 31, 3)}
        <ellipse cx="32" cy="39" rx="6" ry="7" fill="#26313F"/><ellipse cx="32" cy="37.5" rx="2.4" ry="2.8" fill="#8A98A5"/>`,
  elephant: `<circle cx="13" cy="30" r="11" fill="#9AA7B4"/><circle cx="51" cy="30" r="11" fill="#9AA7B4"/>
        <circle cx="32" cy="32" r="19" fill="#AEBAC6"/>${EYES(25, 39, 28, 3)}
        <path d="M32 36c-5 0-7 5-7 10s2 9 5 9 5-3 5-7" fill="none" stroke="#9AA7B4" stroke-width="6" stroke-linecap="round"/>
        <path d="M26 46c-2 2-2 5 0 6M38 46c2 2 2 5 0 6" stroke="#F5F0E4" stroke-width="3" stroke-linecap="round"/>`
};

export const AVATAR_KEYS = Object.keys(AVATARS);
export const AVATAR_LABELS = {
  cat: 'قطة', lion: 'أسد', panda: 'باندا', fox: 'تعلب', bear: 'دبدوب', rabbit: 'أرنب',
  frog: 'ضفدع', owl: 'بومة', penguin: 'بطريق', turtle: 'سلحفاة', dolphin: 'دلفين',
  butterfly: 'فراشة', bird: 'عصفور', koala: 'كوالا', elephant: 'فيل'
};

export function avatarSvg(key, color, size = 56) {
  const inner = AVATARS[key] || AVATARS.cat;
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" style="display:block;border-radius:50%;background:#FFF3DC;box-shadow:inset 0 0 0 2px #F0DFC2">${inner}</svg>`;
}

export function badgeSvg(key, size = 22) {
  const shapes = {
    leaf: '<path d="M46 14c0 17-11 28-28 28 0-17 11-28 28-28z" fill="#3C9E6A"/><path d="M18 44c6-8 13-13 22-17" stroke="#1d6b45" stroke-width="3" stroke-linecap="round" fill="none"/>',
    star: '<path d="M32 10l6.6 13.4L53 25.4 42.5 35.6 45 51 32 44 19 51l2.5-15.4L11 25.4l14.4-2z" fill="#F2B33D"/>',
    moon: '<path d="M42 12a20 20 0 1 0 0 40 16 16 0 1 1 0-40z" fill="#8A7BD8"/>',
    medal: '<circle cx="32" cy="38" r="14" fill="#E0A020"/><path d="M22 10l8 16h4l8-16" fill="none" stroke="#C0392B" stroke-width="5" stroke-linejoin="round"/>',
    crown: '<path d="M12 44h40l4-24-14 10-10-16-10 16-14-10z" fill="#F2B33D"/><rect x="12" y="46" width="40" height="6" rx="3" fill="#E0A020"/>'
  };
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" style="display:block">${shapes[key] || shapes.leaf}</svg>`;
}
