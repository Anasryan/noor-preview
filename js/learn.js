import * as C from './core.js';
import { db } from './db.js';
import * as UI from './ui.js';

const app = document.getElementById('app');

/* ---------------- data ---------------- */
export async function loadAdab() {
  if (C.S.ADAB) return C.S.ADAB;
  C.S.ADAB = await fetch('data/niyyat-adab.json').then(r => r.json());
  return C.S.ADAB;
}
export async function loadNawawi() {
  if (C.S.NAW) return C.S.NAW;
  C.S.NAW = await fetch('data/nawawi.json').then(r => r.json());
  return C.S.NAW;
}

function dayNumber(date) {
  return Math.floor(new Date(date + 'T00:00:00').getTime() / 86400000);
}

/* One niyya and one adab a day, walking the approved list in order so a child
   meets every one of them over time instead of seeing the same few. */
export function picksFor(adab, date) {
  const niyyat = adab.filter(x => x.type === 'niyya');
  const adabs = adab.filter(x => x.type === 'adab');
  const d = dayNumber(date);
  return { niyya: niyyat[d % niyyat.length], adab: adabs[d % adabs.length] };
}

export async function seenFor(childId, date) {
  return (await db.get('kv', 'adab|' + childId + '|' + date)) || null;
}
export async function markSeen(childId, date, picks) {
  const rec = { k: 'adab|' + childId + '|' + date, childId, date, niyya: picks.niyya.id, adab: picks.adab.id };
  await db.put('kv', rec);
  return rec;
}
export async function quizFor(childId, date) {
  return (await db.get('kv', 'quiz|' + childId + '|' + date)) || null;
}
export async function saveQuiz(childId, date, correct, itemId) {
  const rec = { k: 'quiz|' + childId + '|' + date, childId, date, correct, itemId };
  await db.put('kv', rec);
  return rec;
}

/* The question the child is asked when they next come back: about yesterday's pair */
export async function yesterdayQuestion(childId, today) {
  const y = C.addDays(today, -1);
  const seen = await seenFor(childId, y);
  if (!seen) return null;
  const done = await quizFor(childId, today);
  if (done) return null;
  const adab = await loadAdab();
  const niyya = adab.find(x => x.id === seen.niyya);
  const adabItem = adab.find(x => x.id === seen.adab);
  if (!niyya) return null;
  const pool = adab.filter(x => x.type === 'niyya' && x.id !== niyya.id).slice(0, 30);
  const wrong = [];
  while (wrong.length < 2 && pool.length) {
    wrong.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  const options = [niyya, ...wrong].sort(() => Math.random() - 0.5);
  return { niyya, adab: adabItem, options };
}

/* ---------------- آداب ونوايا ---------------- */
export async function adabScreen(c, params) {
  const today = C.today();
  const adab = await loadAdab();
  const picks = picksFor(adab, today);
  const seen = await seenFor(c.id, today);
  const quiz = await quizFor(c.id, today);
  const q = await yesterdayQuestion(c.id, today);
  const idx = adab.indexOf(picks.niyya);

  app.innerHTML = UI.topbar({ title: 'نية اليوم وأدبه', back: true }) +
    '<div class="wrap narrow">' +
    (q ? '<div class="card" id="quiz"><h2>سؤال على اللي فات</h2><p class="sub">إيه النية اللي نوتها امبارح؟</p><div class="plan" id="qopts" style="margin-top:10px">' +
      q.options.map(o => '<div class="plan-item" data-opt="' + o.id + '"><span class="emoji">' + UI.icon('check') + '</span><div class="plan-body"><div class="plan-title" style="font-weight:600;font-size:16px">' + UI.esc(o.text) + '</div></div></div>').join('') +
      '</div><p class="hint" data-qres></p></div>' : '') +
    '<div class="card" style="background:var(--gold-soft);border-color:transparent">' +
    '<div class="pill">' + C.prettyDate(today) + '</div>' +
    '<h2 style="margin-top:10px">نية اليوم</h2>' +
    '<p style="font-size:19px;line-height:1.9">' + UI.esc(picks.niyya.text) + '</p>' +
    (picks.niyya.note ? '<p class="hint">' + UI.esc(picks.niyya.note) + '</p>' : '') +
    '<p class="hint">المصدر: ' + UI.esc(picks.niyya.source) + '</p>' +
    '</div>' +
    '<div class="card" style="background:var(--sky-soft);border-color:transparent">' +
    '<h2>أدب اليوم</h2>' +
    '<p style="font-size:19px;line-height:1.9">' + UI.esc(picks.adab.text) + '</p>' +
    (picks.adab.note ? '<p class="hint">' + UI.esc(picks.adab.note) + '</p>' : '') +
    '<p class="hint">المصدر: ' + UI.esc(picks.adab.source) + '</p>' +
    '</div>' +
    '<div class="btn-row" style="margin-top:14px">' +
    '<button class="btn" data-done>' + (seen ? 'قلتها النهارده ✓' : 'قلتها ونويتها') + '</button>' +
    '<button class="btn ghost" data-all>شوف كل النوايا والآداب</button>' +
    '</div>' +
    '<p class="hint" style="margin-top:10px">كل يوم نية وأدب، وبكرة هنسألك عليهم.</p>' +
    '</div>';

  const done = app.querySelector('[data-done]');
  if (done) done.addEventListener('click', async () => {
    if (seen) return UI.toast('مسجلين النهارده ✓');
    await markSeen(c.id, today, picks);
    await C.award(c, 'adab_daily', 5, today);
    UI.toast('تسجل +٥ نقاط');
    adabScreen(c);
  });
  app.querySelector('[data-all]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/adab/all'; });

  const opts = app.querySelectorAll('[data-opt]');
  opts.forEach(el => el.addEventListener('click', async () => {
    const correct = el.dataset.opt === q.niyya.id;
    await saveQuiz(c.id, today, correct, q.niyya.id);
    if (correct) { await C.award(c, 'adab_quiz', 5, today); }
    app.querySelectorAll('[data-opt]').forEach(o => o.style.opacity = 0.5);
    el.style.opacity = 1;
    el.style.outline = correct ? '3px solid var(--green)' : '3px solid var(--coral)';
    app.querySelector('[data-qres]').textContent = correct
      ? 'صح! دي كانت نية امبارح. +٥ نقاط'
      : 'لأ، دي كانت: ' + q.niyya.text;
  }));
}

export async function adabListScreen(c) {
  const adab = await loadAdab();
  const niyyat = adab.filter(x => x.type === 'niyya');
  const adabs = adab.filter(x => x.type === 'adab');
  app.innerHTML = UI.topbar({ title: 'كل النوايا والآداب', back: true }) +
    '<div class="wrap">' +
    '<div class="tabs"><button class="tab active" data-t="niyya">النوايا (' + C.arNum(niyyat.length) + ')</button><button class="tab" data-t="adab">الآداب (' + C.arNum(adabs.length) + ')</button></div>' +
    '<div data-list style="margin-top:14px"></div></div>';
  const list = app.querySelector('[data-list]');
  const draw = type => {
    list.innerHTML = (type === 'niyya' ? niyyat : adabs).map(x =>
      '<div class="card" style="margin-bottom:10px"><div class="pill gray">' + C.arNum(x.no) + '</div>' +
      '<p style="font-size:17px;line-height:1.8;margin-top:8px">' + UI.esc(x.text) + '</p>' +
      (x.note ? '<p class="hint">' + UI.esc(x.note) + '</p>' : '') +
      '<p class="hint">المصدر: ' + UI.esc(x.source) + '</p></div>').join('');
  };
  app.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
    app.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('active', x === b));
    draw(b.dataset.t);
  }));
  draw('niyya');
}

/* ---------------- الأربعين النووية ---------------- */

/* حديث النهارده: واحد بس، مفتوح على طول — الطفل مش بيدور في الأربعين */
export async function hadithOfDay(c) {
  const list = await loadNawawi();
  const d = new Date();
  const start = new Date(d.getFullYear(), 0, 0);
  const doy = Math.floor((d - start) / 86400000);
  const h = list[doy % list.length];
  app.innerHTML = UI.topbar({ title: 'حديث النهارده', back: true }) +
    '<div class="wrap narrow">' +
    '<div class="card">' +
    '<div class="pill">الحديث ' + C.arNum(h.n) + ' من ' + C.arNum(list.length) + '</div>' +
    '<p style="font-size:19px;line-height:2.05;margin-top:10px">' + UI.esc(h.text) + '</p>' +
    (h.source ? '<p class="hint" style="border-top:1px solid var(--line);padding-top:10px;margin-top:12px">' + UI.esc(h.source) + '</p>' : '') +
    '</div>' +
    '<div class="btn-row" style="margin-top:14px">' +
    '<button class="btn ghost" data-big>كبّر الخط</button>' +
    '<button class="btn ghost" data-all>كل الأربعين</button>' +
    '<button class="btn" data-exam>امتحن نفسك</button>' +
    '</div>' +
    '<p class="hint" style="margin-top:10px">بكرة هيجي حديث تاني لوحده.</p>' +
    '</div>';
  let big = false;
  app.querySelector('[data-big]').addEventListener('click', e => {
    big = !big;
    app.querySelector('.card p').style.fontSize = big ? '23px' : '19px';
    e.target.textContent = big ? 'صغّر الخط' : 'كبّر الخط';
  });
  app.querySelector('[data-all]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/nawawi'; });
  app.querySelector('[data-exam]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/nawawi/exam'; });
}

export async function nawawiScreen(c) {
  const list = await loadNawawi();
  app.innerHTML = UI.topbar({ title: 'الأربعين النووية', back: true }) +
    '<div class="wrap narrow">' +
    '<div class="card"><h2>' + C.arNum(list.length) + ' حديثًا قصيرة</h2><p class="sub">اقرأ الحديث، وبعدين امتحن نفسك.</p>' +
    '<div class="btn-row" style="margin-top:12px"><button class="btn" data-exam>امتحن نفسك</button></div></div>' +
    '<div style="margin-top:14px">' + list.map(h =>
      '<div class="card" data-open="' + h.n + '" style="cursor:pointer;margin-bottom:10px">' +
      '<div style="display:flex;gap:12px;align-items:flex-start">' +
      '<span class="pill">' + C.arNum(h.n) + '</span>' +
      '<p style="flex:1;font-size:16px;line-height:1.8">' + UI.esc(h.text.slice(0, 110)) + '…</p></div></div>').join('') +
    '</div></div>';
  app.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', () => {
    location.hash = '#/child/' + c.id + '/nawawi/' + el.dataset.open;
  }));
  app.querySelector('[data-exam]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/nawawi/exam'; });
}

export async function nawawiDetailScreen(c, n) {
  const list = await loadNawawi();
  const h = list.find(x => String(x.n) === String(n));
  if (!h) {
    app.innerHTML = UI.topbar({ title: 'الأربعين النووية', back: true }) + '<div class="wrap"><div class="empty"><div class="big">📖</div><h2>الحديث مش موجود</h2></div></div>';
    return;
  }
  app.innerHTML = UI.topbar({ title: 'الحديث ' + C.arNum(h.n), back: true }) +
    '<div class="wrap narrow">' +
    '<div class="card"><div class="pill">الحديث ' + C.arNum(h.n) + '</div>' +
    '<p style="font-size:19px;line-height:2.05;margin-top:10px">' + UI.esc(h.text) + '</p>' +
    (h.source ? '<p class="hint" style="border-top:1px solid var(--line);padding-top:10px;margin-top:12px">' + UI.esc(h.source) + '</p>' : '') +
    '</div>' +
    '<div class="btn-row" style="margin-top:14px"><button class="btn ghost" data-big>كبّر الخط</button><button class="btn ghost" data-back2>رجوع للأربعين</button></div>' +
    '</div>';
  let big = false;
  app.querySelector('[data-big]').addEventListener('click', e => {
    big = !big;
    app.querySelector('.card p').style.fontSize = big ? '23px' : '19px';
    e.target.textContent = big ? 'صغّر الخط' : 'كبّر الخط';
  });
  app.querySelector('[data-back2]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/nawawi'; });
}

/* Exam: questions are built from the hadith texts themselves — no invented content */
export async function nawawiExamScreen(c) {
  const list = await loadNawawi();
  const norm = s => s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/\s+/g, ' ').trim();
  const words = h => norm(h.text).split(' ');
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  const questions = [];
  const used = new Set();
  for (let i = 0; i < 10; i++) {
    let h;
    let guard = 0;
    do { h = pick(list); guard++; } while (used.has(h.n) && guard < 50);
    used.add(h.n);
    const w = words(h);
    if (w.length < 12 || Math.random() < 0.5) {
      const start = Math.floor(Math.random() * Math.max(1, w.length - 8));
      const snippet = w.slice(start, start + 7).join(' ');
      const opts = [h.n];
      while (opts.length < 4) { const o = pick(list).n; if (!opts.includes(o)) opts.push(o); }
      questions.push({ kind: 'which', q: 'الجملة دي من أنهي حديث؟', snippet, answer: h.n, options: opts.sort(() => Math.random() - 0.5) });
    } else {
      const cut = Math.floor(w.length / 2);
      const head = w.slice(0, cut).join(' ');
      const opts = [{ n: h.n, tail: w.slice(cut).join(' ') }];
      while (opts.length < 4) { const o = pick(list); if (!opts.some(x => x.n === o.n)) { const ow = words(o); opts.push({ n: o.n, tail: ow.slice(Math.floor(ow.length / 2)).join(' ') }); } }
      questions.push({ kind: 'complete', q: 'كمّل الحديث', head, answer: h.n, options: opts.sort(() => Math.random() - 0.5) });
    }
  }

  let i = 0, right = 0;
  const missed = [];
  const draw = () => {
    if (i >= questions.length) {
      app.innerHTML = UI.topbar({ title: 'نتيجة الامتحان', back: true }) +
        '<div class="wrap narrow"><div class="card" style="text-align:center">' +
        '<h2>' + C.arNum(right) + ' / ' + C.arNum(questions.length) + '</h2>' +
        '<p class="sub">' + (right >= 9 ? 'ما شاء الله، ممتاز!' : right >= 6 ? 'كويس، كمّل قراءة.' : 'راجع الأحاديث وجرب تاني.') + '</p></div>' +
        (missed.length ? '<div class="card"><h2>اللي غلطت فيه</h2>' + missed.map(n => '<div class="sim-item" data-go="' + n + '"><span class="ref">حديث ' + C.arNum(n) + '</span><span class="txt">' + UI.esc((list.find(x => x.n === n) || {}).text || '') + '</span></div>').join('') + '</div>' : '') +
        '<div class="btn-row" style="margin-top:14px"><button class="btn" data-again>امتحان تاني</button><button class="btn ghost" data-list>رجوع للأربعين</button></div></div>';
      app.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => { location.hash = '#/child/' + c.id + '/nawawi/' + el.dataset.go; }));
      app.querySelector('[data-again]').addEventListener('click', () => nawawiExamScreen(c));
      app.querySelector('[data-list]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/nawawi'; });
      return;
    }
    const q = questions[i];
    app.innerHTML = UI.topbar({ title: 'امتحان الأربعين', back: true }) +
      '<div class="wrap narrow"><div class="card"><div class="pill">سؤال ' + C.arNum(i + 1) + ' من ' + C.arNum(questions.length) + '</div>' +
      '<h2 style="margin-top:10px">' + UI.esc(q.q) + '</h2>' +
      (q.snippet ? '<p style="font-size:17px;line-height:1.9;margin-top:8px">«' + UI.esc(q.snippet) + '»</p>' : '<p style="font-size:17px;line-height:1.9;margin-top:8px">«' + UI.esc(q.head) + ' …»</p>') +
      '<div class="plan" style="margin-top:14px">' + q.options.map(o => {
        const label = q.kind === 'which' ? 'حديث ' + C.arNum(o) : '«' + UI.esc(o.tail) + '»';
        const val = q.kind === 'which' ? o : o.n;
        return '<div class="plan-item" data-pick="' + val + '"><div class="plan-body"><div class="plan-title" style="font-weight:600;font-size:16px">' + label + '</div></div></div>';
      }).join('') + '</div></div></div>';

    app.querySelectorAll('[data-pick]').forEach(el => el.addEventListener('click', () => {
      const ok = Number(el.dataset.pick) === q.answer;
      if (ok) right++; else missed.push(q.answer);
      el.style.outline = ok ? '3px solid var(--green)' : '3px solid var(--coral)';
      i++;
      setTimeout(draw, 550);
    }));
  };
  draw();
}
