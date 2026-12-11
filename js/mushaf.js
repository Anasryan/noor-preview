import { S, surah, surahName, ayahText, pageAyahs, arNum, num, similarAyahs, loadTafsir, setMark, getMarks, refLabel, pageOfAyah } from './core.js';

/* Render one mushaf page into a container */
export function renderPage(container, page, opts = {}) {
  const ayat = pageAyahs(page);
  const marks = opts.marks || new Map();
  const html = [];
  let lastSurah = 0;
  for (const x of ayat) {
    if (x.s !== lastSurah) {
      lastSurah = x.s;
      if (x.a === 1) {
        html.push('<div class="surah-band">سُورَةُ ' + surahName(x.s) + '</div>');
        if (x.s !== 1 && x.s !== 9) {
          html.push('<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>');
        }
      }
    }
    const mk = marks.get(x.s + ':' + x.a);
    const cls = 'ayah' + (mk ? ' mk-' + mk : '');
    const hl = opts.highlight && opts.highlight.s === x.s && opts.highlight.a === x.a ? ' hl' : '';
    html.push(
      '<span class="' + cls + hl + '" data-s="' + x.s + '" data-a="' + x.a + '">' +
      ayahText(x.s, x.a) +
      '<span class="ayah-num">' + arNum(x.a) + '</span></span> '
    );
  }
  container.innerHTML =
    '<div class="page-text" data-page="' + page + '">' + html.join('') + '</div>' +
    '<div class="page-foot">' + arNum(page) + '</div>';

  container.querySelectorAll('.ayah').forEach(el => {
    el.addEventListener('click', () => {
      const s = Number(el.dataset.s), a = Number(el.dataset.a);
      if (opts.onAyahTap) opts.onAyahTap(s, a, el);
    });
  });
  fitText(container);
}

/* Grow or shrink the page text so the page fills its frame like a printed mushaf page */
export function fitText(container) {
  const text = container.querySelector('.page-text');
  if (!text) return;
  const avail = container.clientHeight - 46;
  if (avail < 120) return; // landscape: let the page scroll instead of shrinking
  text.style.fontSize = '';
  let lo = 10, hi = 46;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    text.style.fontSize = mid + 'px';
    if (text.scrollHeight <= avail) lo = mid; else hi = mid;
  }
  text.style.fontSize = lo.toFixed(1) + 'px';
}

/* Bottom sheet with tafsir, similar ayat and colouring */
export async function openAyahSheet(s, a, ctx = {}) {
  const root = document.getElementById('overlay');
  const marks = ctx.childId ? await getMarks(ctx.childId) : new Map();
  const cur = marks.get(s + ':' + a) || '';
  const sims = similarAyahs(s, a);

  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.innerHTML = [
    '<div class="grab"></div>',
    '<div class="sheet-head">',
    '  <div class="grow"><b>' + refLabel(s, a) + '</b> <span class="toolbar-note">صفحة ' + num(pageOfAyah(s, a)) + '</span></div>',
    '  <button class="icon-btn" data-x aria-label="إغلاق">✕</button>',
    '</div>',
    '<div class="ayah-preview">' + ayahText(s, a) + '</div>',
    '<div class="btn-row" style="margin-bottom:14px">',
    '  <button class="btn sm" data-play>▶ اسمع</button>',
    '  <button class="btn sm ghost" data-go>اذهب للآية</button>',
    '</div>',
    '<div class="tabs" style="margin-bottom:12px">',
    '  <button class="tab active" data-tab="tafsir">التفسير الميسر</button>',
    '  <button class="tab" data-tab="sim">متشابهات</button>',
    '  <button class="tab" data-tab="color">تلوين</button>',
    '</div>',
    '<div data-pane="tafsir"><p class="tafsir-text" data-tafsir>…</p></div>',
    '<div data-pane="sim" class="hidden"></div>',
    '<div data-pane="color" class="hidden"></div>'
  ].join('');
  root.appendChild(sheet);
  root.hidden = false;
  requestAnimationFrame(() => sheet.classList.add('open'));

  const close = () => {
    sheet.classList.remove('open');
    setTimeout(() => { sheet.remove(); if (!root.querySelector('.sheet')) root.hidden = true; }, 220);
  };
  sheet.querySelector('[data-x]').addEventListener('click', close);
  root.addEventListener('click', e => { if (e.target === root) close(); });

  sheet.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      sheet.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === t));
      sheet.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== t.dataset.tab));
    });
  });

  sheet.querySelector('[data-play]').addEventListener('click', () => {
    if (ctx.onPlay) ctx.onPlay(s, a);
  });
  sheet.querySelector('[data-go]').addEventListener('click', () => {
    close();
    if (ctx.onGo) ctx.onGo(s, a);
  });

  // similar ayat
  const simPane = sheet.querySelector('[data-pane="sim"]');
  if (!sims.length) {
    simPane.innerHTML = '<p class="hint">لا توجد آيات مشابهة قريبة.</p>';
  } else {
    simPane.innerHTML = '<div class="sim-list">' + sims.map(x =>
      '<div class="sim-item" data-s="' + x.s + '" data-a="' + x.a + '">' +
      '<span class="ref">' + refLabel(x.s, x.a) + '</span><span class="txt">' + x.t + '</span></div>'
    ).join('') + '</div>';
    simPane.querySelectorAll('.sim-item').forEach(el => {
      el.addEventListener('click', () => {
        close();
        if (ctx.onGo) ctx.onGo(Number(el.dataset.s), Number(el.dataset.a));
      });
    });
  }

  // colouring (only with a child)
  const colorPane = sheet.querySelector('[data-pane="color"]');
  if (!ctx.childId) {
    colorPane.innerHTML = '<p class="hint">التلوين متاح من داخل بروفايل الطفل.</p>';
  } else {
    const opts2 = [
      { c: '', label: 'بدون لون', bg: '#eee' },
      { c: 'done', label: 'محفوظة', bg: 'rgba(18,131,107,.25)' },
      { c: 'learning', label: 'قيد الحفظ', bg: 'rgba(242,179,61,.4)' },
      { c: 'review', label: 'مراجعة', bg: 'rgba(79,168,216,.3)' }
    ];
    colorPane.innerHTML = '<div class="btn-row">' + opts2.map(o =>
      '<button class="btn sm ' + (o.c === cur ? '' : 'ghost') + '" data-color="' + o.c + '" style="background:' + (o.c === cur ? o.bg : '') + '">' + o.label + '</button>'
    ).join('') + '</div><p class="hint">اللون يظهر على الآية في المصحف لهذا الطفل فقط.</p>';
    colorPane.querySelectorAll('[data-color]').forEach(b => {
      b.addEventListener('click', async () => {
        await setMark(ctx.childId, s, a, b.dataset.color || null);
        if (ctx.onMark) ctx.onMark(s, a, b.dataset.color || null);
        close();
      });
    });
  }

  loadTafsir().then(T => {
    const el = sheet.querySelector('[data-tafsir]');
    el.textContent = T[s + ':' + a] || 'لا يوجد تفسير متاح لهذه الآية.';
  }).catch(() => {
    sheet.querySelector('[data-tafsir]').textContent = 'تعذر تحميل التفسير.';
  });

  return { close };
}
