// Characters: real child portraits (WebP, 512px) + a letter placeholder.
// No animals anywhere. A child without a portrait gets the first letter of their
// name in a circle filled with their own card colour.

export const KIDS = ['kc01', 'kc07', 'kc09', 'kc10', 'kc12', 'kb01'];

export const KID_IMG = {
  kc01: 'css/avatars/kc01.webp',
  kc07: 'css/avatars/kc07.webp',
  kc09: 'css/avatars/kc09.webp',
  kc10: 'css/avatars/kc10.webp',
  kc12: 'css/avatars/kc12.webp',
  kb01: 'css/avatars/kb01.webp'
};

export const KID_SHUT = {
  kc01: 'css/avatars/kc01-s.webp',
  kc07: 'css/avatars/kc07-s.webp',
  kc09: 'css/avatars/kc09-s.webp',
  kc10: 'css/avatars/kc10-s.webp',
  kc12: 'css/avatars/kc12-s.webp',
  kb01: 'css/avatars/kb01-s.webp'
};

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function isKid(key) { return !!KID_IMG[key]; }

function initial(name) {
  const t = String(name || '').trim().replace(/^(ال)/, '');
  return t ? t.charAt(0) : 'ن';
}

// avatarSvg keeps its old name so every existing call site works, but it no
// longer draws an animal: a known character renders its portrait, anything
// else renders the child's letter in their card colour.
export function avatarSvg(key, color, size = 56, name = '') {
  const src = KID_IMG[key];
  if (src) {
    const shut = KID_SHUT[key] || src;
    return '<span class="av-wrap">' +
      '<img class="av-img" src="' + src + '" width="' + size + '" height="' + size +
      '" alt="" loading="lazy" decoding="async" style="width:' + size + 'px;height:' + size + 'px">' +
      '<img class="av-shut" src="' + shut + '" width="' + size + '" height="' + size +
      '" alt="" decoding="async" aria-hidden="true">' +
      '</span>';
  }
  const bg = color || '#186B57';
  return '<span class="av-letter" style="width:' + size + 'px;height:' + size + 'px;background:' + esc(bg) +
    ';font-size:' + Math.round(size * 0.42) + 'px">' + esc(initial(name)) + '</span>';
}

export function badgeSvg(key, size = 22) {
  const shapes = {
    leaf: '<path d="M46 14c0 17-11 28-28 28 0-17 11-28 28-28z" fill="#3C9E6A"/><path d="M18 44c6-8 13-13 22-17" stroke="#1d6b45" stroke-width="3" stroke-linecap="round" fill="none"/>',
    star: '<path d="M32 10l6.6 13.4L53 25.4 42.5 35.6 45 51 32 44 19 51l2.5-15.4L11 25.4l14.4-2z" fill="#F2B33D"/>',
    moon: '<path d="M42 12a20 20 0 1 0 0 40 16 16 0 1 1 0-40z" fill="#8A7BD8"/>',
    medal: '<circle cx="32" cy="38" r="14" fill="#E0A020"/><path d="M22 10l8 16h4l8-16" fill="none" stroke="#C0392B" stroke-width="5" stroke-linejoin="round"/>',
    crown: '<path d="M12 44h40l4-24-14 10-10-16-10 16-14-10z" fill="#F2B33D"/><rect x="12" y="46" width="40" height="6" rx="3" fill="#E0A020"/>'
  };
  return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true" style="display:block">' + (shapes[key] || shapes.leaf) + '</svg>';
}

export const AVATAR_KEYS = KIDS;

// The eyelid: a second frame of the same portrait with the eyes shut, swapped in
// for 120ms every few seconds. Both frames share the open frame's alignment, so
// only the eyes change. Nothing else on the face moves.
let blinkStarted = false;
export function startBlink() {
  if (blinkStarted) return;
  blinkStarted = true;
  const tick = () => {
    const wraps = document.querySelectorAll('.av-wrap');
    wraps.forEach(w => {
      if (Math.random() < 0.8) {
        w.classList.add('blink');
        setTimeout(() => w.classList.remove('blink'), 120);
      }
    });
    setTimeout(tick, 3400 + Math.random() * 3000);
  };
  setTimeout(tick, 2000);
}
startBlink();
