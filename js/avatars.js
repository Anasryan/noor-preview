export function avatarSvg(key, color, size = 56) {
  const c = color || '#12836B';
  const shapes = {
    star: '<path d="M32 12l6.2 12.6 13.8 2-10 9.8 2.4 13.8L32 43.6 19.6 50.2 22 36.4l-10-9.8 13.8-2z" fill="#fff"/>',
    heart: '<path d="M32 50S14 38 14 26.5A9.5 9.5 0 0 1 32 21a9.5 9.5 0 0 1 18 5.5C50 38 32 50 32 50z" fill="#fff"/>',
    moon: '<path d="M40 14a18 18 0 1 0 0 36 14 14 0 1 1 0-36z" fill="#fff"/>',
    sun: '<circle cx="32" cy="32" r="10" fill="#fff"/><g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4 4M45 45l4 4M49 15l-4 4M19 45l-4 4"/></g>',
    leaf: '<path d="M48 14c0 18-12 30-30 30 0-18 12-30 30-30z" fill="#fff"/><path d="M18 46c6-8 14-14 24-18" stroke="' + c + '" stroke-width="3" stroke-linecap="round" fill="none"/>',
    flower: '<g fill="#fff"><circle cx="32" cy="20" r="7"/><circle cx="32" cy="44" r="7"/><circle cx="20" cy="32" r="7"/><circle cx="44" cy="32" r="7"/><circle cx="32" cy="32" r="6"/></g>',
    rocket: '<path d="M32 10c8 6 12 14 12 22l-6 6h-12l-6-6c0-8 4-16 12-22z" fill="#fff"/><circle cx="32" cy="26" r="4" fill="' + c + '"/><path d="M24 40l-4 10 8-4M40 40l4 10-8-4" fill="#fff"/>',
    fish: '<path d="M50 32c-8 10-20 12-28 6l-8 6 2-12-2-12 8 6c8-6 20-4 28 6z" fill="#fff"/><circle cx="42" cy="29" r="2.4" fill="' + c + '"/>'
  };
  const inner = shapes[key] || shapes.star;
  return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true" style="display:block">' +
    '<circle cx="32" cy="32" r="32" fill="' + c + '"/>' + inner + '</svg>';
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
