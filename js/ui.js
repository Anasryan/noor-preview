export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer = null;
export function toast(msg, ms = 2400) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

export function modal({ title, body, buttons = [], wide = false }) {
  const root = document.getElementById('overlay');
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML =
    '<div class="modal" style="' + (wide ? 'max-width:720px' : '') + '">' +
    (title ? '<div class="modal-head"><h3>' + esc(title) + '</h3></div>' : '') +
    '<div class="modal-body"></div>' +
    '<div class="modal-actions"></div>' +
    '</div>';
  const bodyEl = back.querySelector('.modal-body');
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body) bodyEl.appendChild(body);
  const actions = back.querySelector('.modal-actions');
  const close = () => { back.remove(); if (!root.querySelector('.modal-back') && !root.querySelector('.sheet')) root.hidden = true; };
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (b.cls || 'ghost');
    btn.textContent = b.label;
    btn.addEventListener('click', () => b.onClick ? b.onClick(close, back) : close());
    actions.appendChild(btn);
  });
  if (!buttons.length) {
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = 'حسنًا';
    btn.addEventListener('click', close);
    actions.appendChild(btn);
  }
  back.addEventListener('click', e => { if (e.target === back) close(); });
  root.hidden = false;
  root.appendChild(back);
  return { close, root: back };
}

export function confirmDialog(title, text, okLabel = 'نعم') {
  return new Promise(res => {
    modal({
      title,
      body: '<p>' + esc(text) + '</p>',
      buttons: [
        { label: 'إلغاء', cls: 'ghost', onClick: c => { c(); res(false); } },
        { label: okLabel, cls: 'coral', onClick: c => { c(); res(true); } }
      ]
    });
  });
}

export function nav(hash) {
  if (location.hash === hash) renderRoute();
  else location.hash = hash;
}
export function renderRoute() {
  if (window.__route) window.__route();
}

export function topbar({ title, sub, back, actions = [], chips = [] }) {
  return '<div class="topbar">' +
    (back ? '<button class="icon-btn" data-back aria-label="رجوع">›</button>' : '') +
    '<div class="brand">' +
    (back ? '' : '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--emerald-700)"/><stop offset="1" style="stop-color:var(--emerald-600)"/></linearGradient></defs><circle cx="32" cy="32" r="30" style="fill:url(#g1)"/><path d="M40 14a19 19 0 1 0 0 36 15 15 0 1 1 0-36z" style="fill:var(--gold-100)"/><circle cx="46" cy="21" r="3.4" style="fill:var(--gold-500)"/></svg>') +
    '<span class="tb-t">' + esc(title) + (sub ? '<em class="tb-sub">' + esc(sub) + '</em>' : '') + '</span></div>' +
    (chips.length ? '<div class="topbar-chips">' + chips.join('') + '</div>' : '') +
    '<div class="spacer"></div>' +
    actions.join('') +
    '</div>';
}

export function wireBack() {
  const b = document.querySelector('[data-back]');
  if (b) b.addEventListener('click', () => history.back());
}

const P = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
export const ICONS = {
  lock: '<svg viewBox="0 0 24 24" ' + P + '><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" ' + P + '><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" ' + P + '><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M4.6 7.4l2 1.2M17.4 15.4l2 1.2M4.6 16.6l2-1.2M17.4 8.6l2-1.2"/></svg>',
  search: '<svg viewBox="0 0 24 24" ' + P + '><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  play: '<svg viewBox="0 0 24 24" ' + P + '><path d="M8.5 5.8v12.4l10-6.2z"/></svg>',
  download: '<svg viewBox="0 0 24 24" ' + P + '><path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M4 19h16"/></svg>',
  book: '<svg viewBox="0 0 24 24" ' + P + '><path d="M12 6c-2-1.4-4.2-2-7-2v13c2.8 0 5 .6 7 2 2-1.4 4.2-2 7-2V4c-2.8 0-5 .6-7 2z"/><path d="M12 6v13"/></svg>',
  user: '<svg viewBox="0 0 24 24" ' + P + '><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.4 3.7-5 7-5s5.8 1.6 7 5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" ' + P + '><path d="M12 5v14M5 12h14"/></svg>',
  out: '<svg viewBox="0 0 24 24" ' + P + '><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h9"/></svg>',
  review: '<svg viewBox="0 0 24 24" ' + P + '><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" ' + P + '><path d="M16.5 3.5l4 4L8 20H4v-4z"/></svg>',
  check: '<svg viewBox="0 0 24 24" ' + P + '><path d="M5 13l4 4 10-10"/></svg>',
  close: '<svg viewBox="0 0 24 24" ' + P + '><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chart: '<svg viewBox="0 0 24 24" ' + P + '><path d="M4 20V6M4 20h16"/><path d="M8 16v-4M12 16V9M16 16v-7"/></svg>',
  heart: '<svg viewBox="0 0 24 24" ' + P + '><path d="M12 20s-7-4.6-7-9.3A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.7C19 15.4 12 20 12 20z"/></svg>',
  star: '<svg viewBox="0 0 24 24" ' + P + '><path d="M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.7l5.4-.8z"/></svg>',
  list: '<svg viewBox="0 0 24 24" ' + P + '><path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></svg>'
};
export function icon(name) { return ICONS[name] || ''; }

export function passwordModal(role, onOk) {
  const label = role === 'teacher' ? 'كلمة سر المعلم' : 'كلمة سر المشرف';
  const m = modal({
    title: label,
    body: '<label class="field"><span>' + label + '</span><input class="input" type="password" data-pass autocomplete="current-password" inputmode="text"></label><p class="hint" data-err style="color:#c0392b"></p>',
    buttons: [
      { label: 'إلغاء', cls: 'ghost', onClick: c => c() },
      { label: 'دخول', cls: '', onClick: async (c, root) => {
        const pass = root.querySelector('[data-pass]').value;
        const ok = await onOk(pass);
        if (ok) c();
        else root.querySelector('[data-err]').textContent = 'كلمة السر غير صحيحة';
      } }
    ]
  });
  const input = m.root.querySelector('[data-pass]');
  input.focus();
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') m.root.querySelector('.modal-actions .btn:last-child').click();
  });
  return m;
}
