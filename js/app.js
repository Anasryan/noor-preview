import * as C from './core.js';
import { db } from './db.js';
import * as UI from './ui.js';
import { renderPage, openAyahSheet } from './mushaf.js';
import * as A from './audio.js';
import * as Admin from './admin.js';
import * as L from './learn.js';
import { avatarSvg, badgeSvg } from './avatars.js';
import { figureImg, FIG_KEYS } from './figureimg.js';
import { sceneSvg, sceneWideSvg, worldStage } from './scene.js';
import { worldState } from './world.js';
import * as VIL from './village.js';
import * as W from './wird.js';
import { wirdRoad } from './path.js';
import * as V from './voice.js';
import * as D from './deeds.js';

const app = document.getElementById('app');
const view = { page: 1 };

const ENCOURAGE = {
  ahead: [
    'ما شاء الله! إنت سابق نفسك. ربنا يحفظك.',
    'شغل حلو النهارده. خليك كده.',
    'إنت بتكبر في الحفظ يوم ورا يوم. كمل.',
    'الله ينور! ده أحلى شغل.',
    'قربت من هدفك، شد حيلك شوية كمان.'
  ],
  ontrack: [
    'إنت ماشي صح. خطوة كل يوم توصل.',
    'تمام كده. النهارده زي امبارح وأحسن.',
    'كل آية بتحفظها نور في قلبك.',
    'خليك مركز، إنت قريب.',
    'حلو إنك جيت النهارده.'
  ],
  start: [
    'يلا نبدأ، آية واحدة بس النهارده.',
    'بسم الله، نبدأ؟',
    'البداية أسهل خطوة. يلا.',
    'أول آية النهارده، وبعدها نرتاح.'
  ],
  behind: [
    'متقلقش، فاضل شوية صغيرين وتلحق.',
    'لو قسّمنا اللي فات على الأيام الجاية، هتلحق بسهولة.',
    'ابدأ بحاجة صغيرة النهارده، وبكرة تكمل.',
    'مش مشكلة تغيب، المهم ترجع. إحنا معاك.',
    'خد نفسك، وقول "بسم الله" وابدأ.'
  ]
};
function encourageFor(kind, seed) {
  const arr = ENCOURAGE[kind] || ENCOURAGE.ontrack;
  const i = (seed || 0) % arr.length;
  return arr[i];
}

async function boot() {
  await C.loadSettings();
  await C.loadChildren();
  await C.loadQuran();
  if (C.S.settings.dark) document.body.classList.add('dark');
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  const sess = sessionStorage.getItem('noor-session');
  if (sess) { try { C.S.session = JSON.parse(sess); } catch (e) {} }
  window.addEventListener('hashchange', route);
  window.__route = route;
  route();
}
function setSession(s) {
  C.S.session = s;
  sessionStorage.setItem('noor-session', JSON.stringify(s));
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), params: new URLSearchParams(qs || '') };
}

function clearOverlays() {
  const root = document.getElementById('overlay');
  if (!root) return;
  root.querySelectorAll('.sheet, .modal-back').forEach(el => el.remove());
  root.hidden = true;
}

async function route() {
  clearOverlays();
  childNav(null);
  if (!C.S.settings.setupDone) return setupScreen();
  const r = parseHash();
  const p = r.parts;
  const adminRoute = p[0] === 'teacher' || p[0] === 'supervisor' || p[0] === 'settings';
  if (!adminRoute && C.S.session.role !== 'guest') setSession({ role: 'guest', childId: null });
  if (!p.length) return dashboard();
  if (p[0] === 'setup') return setupScreen();
  if (p[0] === 'child') {
    const c = C.child(p[1]);
    if (!c) return dashboard();
    childNav(c, p[2] === 'mushaf' ? 'mushaf' : p[2] === 'review' ? 'review' : p[2] === 'me' ? 'me' : '');
    if (p[2] === 'mushaf') return mushafScreen(c, r.params);
    if (p[2] === 'review') return reviewScreen(c);
    if (p[2] === 'me') return profileScreen(c);
    if (p[2] === 'adab') return p[3] === 'all' ? L.adabListScreen(c) : L.adabScreen(c, r.params);
    if (p[2] === 'deeds') return p[3] === 'tasbeeh' ? D.tasbeehScreen(c) : p[3] === 'private' ? D.privateScreen(c) : D.deedsScreen(c);
    if (p[2] === 'hadith') return L.hadithOfDay(c);
    if (p[2] === 'nawawi') return p[3] === 'exam' ? L.nawawiExamScreen(c) : p[3] ? L.nawawiDetailScreen(c, p[3]) : L.nawawiScreen(c);
    return childHome(c);
  }
  if (p[0] === 'teacher') return Admin.teacherScreen(r);
  if (p[0] === 'supervisor') return Admin.supervisorScreen(r);
  if (p[0] === 'settings') return Admin.settingsScreen(r);
  return dashboard();
}


/* ================= child bottom navigation ================= */
function childNav(c, active) {
  let nav = document.getElementById('childnav');
  if (!c) {
    if (nav) nav.remove();
    document.body.classList.remove('has-cnav');
    return;
  }
  if (!nav) {
    nav = document.createElement('nav');
    nav.id = 'childnav';
    nav.className = 'childnav';
    document.body.appendChild(nav);
  }
  const base = '#/child/' + c.id;
  const items = [
    { k: '', ic: 'star', t: 'الرئيسية' },
    { k: 'mushaf', ic: 'book', t: 'المصحف' },
    { k: 'review', ic: 'review', t: 'المراجعة' },
    { k: 'me', ic: 'user', t: 'ملفي' }
  ];
  nav.innerHTML = items.map(it =>
    '<a href="' + base + (it.k ? '/' + it.k : '') + '" class="' + (active === it.k ? 'on' : '') + '">' +
    UI.icon(it.ic) + '<span>' + it.t + '</span></a>').join('');
  document.body.classList.add('has-cnav');
}

/* ================= setup ================= */
function setupScreen() {
  app.innerHTML = UI.topbar({ title: 'نور — رحلة الحفظ' }) +
    '<div class="wrap narrow">' +
    '<div class="card">' +
    '<h2>أهلًا بيك في نور</h2>' +
    '<p class="sub">قبل ما نبدأ، حضّر حسابين محميين بكلمة سر: حساب المعلم وحساب المشرف. الأطفال مش هيشوفوا الشاشتين دول.</p>' +
    '<div style="height:14px"></div>' +
    '<label class="field"><span>اسم المعلم</span><input class="input" data-tname placeholder="مثال: أ. محمد"></label>' +
    '<label class="field"><span>كلمة سر المعلم</span><input class="input" type="password" data-tpass placeholder="٦ حروف أو أرقام على الأقل"></label>' +
    '<label class="field"><span>تأكيد كلمة سر المعلم</span><input class="input" type="password" data-tpass2></label>' +
    '<hr style="border:none;border-top:1px solid var(--line);margin:18px 0">' +
    '<label class="field"><span>اسم المشرف</span><input class="input" data-sname placeholder="مثال: أ. سارة"></label>' +
    '<label class="field"><span>كلمة سر المشرف</span><input class="input" type="password" data-spass></label>' +
    '<label class="field"><span>تأكيد كلمة سر المشرف</span><input class="input" type="password" data-spass2></label>' +
    '<p class="hint" data-err style="color:#c0392b"></p>' +
    '<button class="btn block" data-go>يلا نبدأ</button>' +
    '<p class="hint">كلمات السر بتتخزن على الجهاز نفسه (مشفّرة)، والتطبيق كله شغال من غير إنترنت بعد أول فتح.</p>' +
    '</div></div>';

  app.querySelector('[data-go]').addEventListener('click', async () => {
    const v = s => app.querySelector(s).value.trim();
    const err = app.querySelector('[data-err]');
    const tp = app.querySelector('[data-tpass]').value;
    const sp = app.querySelector('[data-spass]').value;
    if (!v('[data-tname]')) return err.textContent = 'اكتب اسم المعلم';
    if (tp.length < 6) return err.textContent = 'كلمة سر المعلم ٦ حروف على الأقل';
    if (tp !== app.querySelector('[data-tpass2]').value) return err.textContent = 'كلمتا سر المعلم مش متطابقتين';
    if (sp.length < 6) return err.textContent = 'كلمة سر المشرف ٦ حروف على الأقل';
    if (sp !== app.querySelector('[data-spass2]').value) return err.textContent = 'كلمتا سر المشرف مش متطابقتين';
    await C.setPass('teacher', tp);
    await C.setPass('supervisor', sp);
    await C.saveSettings({ setupDone: true, teacherName: v('[data-tname]'), supervisorName: v('[data-sname]') || 'المشرف' });
    UI.toast('تم الإعداد. دلوقتي أضف الأطفال من حساب المعلم.');
    setSession({ role: 'teacher', childId: null });
    location.hash = '#/teacher?tab=children';
  });
}

/* ================= dashboard ================= */
function childStatus(c, checkin) {
  const n = [checkin.newDone, checkin.reviewDone, checkin.homeworkDone].filter(Boolean).length;
  return n;
}

async function dashboard() {
  const kids = C.S.children.slice();
  const mode = C.S.settings.leaderboard || 'numbers';
  const rows = [];
  for (const c of kids) {
    const [ck, due, w, streak] = await Promise.all([C.getCheckin(c.id), C.dueReview(c.id), worldState(c.id), C.streakOf(c.id)]);
    rows.push({ c, ck, w, streak, due: due.length, doneCount: childStatus(c, ck) });
  }
  // الترتيب بتعادل: اللي شغلهم زي بعض بياخدوا نفس الرقم، واللي بعدهم بياخدوا
  // رقمهم الصح (١، ١، ٣) مش (١، ٢، ٣).
  const byName = (a, b) => String(a.c.name).localeCompare(String(b.c.name), 'ar');
  const keyOf = r => (mode === 'grades' ? r.doneCount : VIL.scoreOf(r.w));
  if (mode === 'hidden') rows.sort(byName);
  else rows.sort((a, b) => (keyOf(b) - keyOf(a)) || byName(a, b));
  let lastKey = null, place = 0;
  rows.forEach((r, i) => {
    const k = keyOf(r);
    if (k !== lastKey) { place = i + 1; lastKey = k; }
    r.place = place;
  });
  // لحد ما حد يسبق، مفيش أرقام خالص: كلهم صفر يبقى مفيش ترتيب يتعرض
  const nobodyStarted = mode !== 'hidden' && rows.length > 1 && rows.every(r => keyOf(r) === 0);
  if (nobodyStarted) rows.forEach(r => { r.place = 0; });

  app.innerHTML = UI.topbar({
    title: 'نور',
    sub: 'رحلة الحفظ',
    actions: [
      '<button class="icon-btn" data-t title="حساب المعلم" aria-label="حساب المعلم">' + UI.icon('lock') + '</button>',
      '<button class="icon-btn" data-s title="حساب المشرف" aria-label="حساب المشرف">' + UI.icon('shield') + '</button>'
    ]
  }) +
  (kids.length
    ? VIL.villageHtml(rows, mode) +
      '<div class="wrap narrow"><h2 class="section-title">كل طفل لوحده</h2><div class="vlist">' +
        rows.map(r => VIL.kidRowHtml(r, mode)).join('') +
        '<button class="vrow" data-set><span class="vrow-t"><b>الإعدادات</b><span>لوحة الترتيب، الوضع الليلي، وحسابات المعلم والمشرف</span></span><span class="vrow-go">‹</span></button>' +
      '</div></div>'
    : '<div class="wrap"><div class="empty"><div class="big">' + UI.icon('user') + '</div><h2>لسه مفيش أطفال</h2><p class="sub">ادخل بحساب المعلم وأضف أول طفل.</p><div style="height:14px"></div><button class="btn" data-t>دخول المعلم</button></div></div>');

  VIL.placeCrowns(app);
  const backToVillage = sessionStorage.getItem('noor-back-village') === '1';
  if (backToVillage) sessionStorage.removeItem('noor-back-village');
  VIL.focusChild(app, sessionStorage.getItem('noor-last-child'), backToVillage);
  VIL.bindZoom(app);
  // المسجد نفسه مش هدف لمس: عرضه ٤٠٠px فبيغطي جيرانه. الهدف هو الطفل وفقاعته.
  app.querySelectorAll('.v-hit[data-id], .v-kid[data-id], .v-figwrap[data-id], .vlist [data-id]').forEach(el => {
    el.addEventListener('click', () => {
      try { sessionStorage.setItem('noor-last-child', el.dataset.id); sessionStorage.setItem('noor-back-village', '1'); } catch (e) {}
      location.hash = '#/child/' + el.dataset.id;
    });
  });
  app.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => UI.passwordModal('teacher', async p => {
    const ok = await C.checkPass('teacher', p);
    if (ok) { setSession({ role: 'teacher', childId: null }); location.hash = '#/teacher'; }
    return ok;
  })));
  app.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => UI.passwordModal('supervisor', async p => {
    const ok = await C.checkPass('supervisor', p);
    if (ok) { setSession({ role: 'supervisor', childId: null }); location.hash = '#/supervisor'; }
    return ok;
  })));
  app.querySelector('[data-set]').addEventListener('click', () => { location.hash = '#/settings'; });
}

/* ================= child home ================= */
let praise = null; // ثناء مرة واحدة بعد ما الطفل يخلّص عنصر
let justDone = null; // المحطة اللي لسه اتقفلت، عشان تنط نطة واحدة

async function childHome(c) {
  const today = C.today();
  await W.carryOver(c.id, today);
  const items = await W.itemsFor(c.id, today);
  const doneN = items.filter(i => i.done).length;
  const allDone = items.length > 0 && doneN === items.length;
  const streak = await C.streakOf(c.id);
  const conf = await C.confirmFor(c.id, today);
  const kind = !items.length ? 'ontrack' : allDone ? 'ahead' : doneN === 0 ? 'start' : 'ontrack';
  const msg = encourageFor(kind, new Date().getDate());
  const first = items.find(i => !i.done);
  const world = await worldState(c.id);
  const praiseNow = praise; praise = null;
  const justNow = justDone; justDone = null;

  app.innerHTML = UI.topbar({ title: c.name, sub: 'رحلة الحفظ', chips: [
      ((c.points || 0) > 0 ? '<span class="chip gold">' + UI.icon('star') + '<b class="n">' + C.num(c.points) + '</b><span class="u">نقطة</span></span>' : ''),
      (streak ? '<span class="chip">' + UI.icon('check') + '<b class="n">' + C.num(streak) + '</b><span class="u">يوم</span></span>' : '')
    ], actions: ['<button class="icon-btn" data-me title="ملفي">' + UI.icon('user') + '</button>'] }) +
    '<div class="wrap narrow">' +
    '<div class="hero compact' + (allDone ? ' complete' : '') + '">' +
    '<div class="hero-scene' + (worldStage(allDone, world) ? ' world' : '') + '">' + (worldStage(allDone, world) || ('<span class="scene-p">' + sceneSvg(allDone) + '</span><span class="scene-l">' + sceneWideSvg(allDone) + '</span>')) + '</div>' +
    '<div class="hero-face" data-face>' + avatarSvg(c.avatar, c.color, 96, c.name) + '<span class="spark s1"></span><span class="spark s2"></span><span class="spark s3"></span></div>' +
    '<div class="hero-name">أهلًا ' + UI.esc(c.name) + '</div>' +
    '<div class="hero-msg">' + UI.esc(msg) + '</div>' +
    '</div>' +

    '<div class="wird">' +
    '<div class="wird-head"><span class="wird-title"><b>ورد النهارده</b><span class="wird-sub">الأرقام صفحات المصحف</span></span>' +
    (items.length ? '<span class="wird-count"><b class="n">' + C.num(doneN) + '</b><span class="of">من</span><b class="n">' + C.num(items.length) + '</b></span>' : '') + '</div>' +
    (praiseNow ? '<div class="praise"><b>' + V.text(praiseNow, c.gender) + '</b></div>' : '') +
    (items.length
      ? wirdRoad(items, { avatar: c.avatar, color: c.color, name: c.name, justDone: justNow })
      : '<div class="wempty">مفيش ورد النهارده<br><span>المعلم لسه محددش</span></div>') +
    (allDone ? '<div class="wcelebrate"><span class="cf c1"></span><span class="cf c2"></span><span class="cf c3"></span><span class="cf c4"></span><span class="cf c5"></span><span class="cf c6"></span>' +
      '<span class="medal"><svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4l-5.2 2.7 1-5.8L3.5 9.2l5.9-.9z"/></svg></span>' +
      '<b>ما شاء الله</b><span>خلصت ورد النهارده — ربنا يبارك فيك</span></div>' : '') +
    '</div>' +

    '<div class="actions">' +
    (first ? '<button class="tile big' + (items.length ? ' primary' : '') + '" data-start><span class="tile-ic">' + UI.icon('play') + '</span><span>ابدأ</span></button>' : '') +
    '<button class="tile big' + (items.length && !first ? ' primary' : '') + '" data-recited><span class="tile-ic">' + UI.icon('check') + '</span><span>سمّعت</span></button>' +
    '<button class="tile small" data-adab><span class="tile-ic">' + UI.icon('pen') + '</span><span>نية وأدب</span></button>' +
    '<button class="tile small" data-hadith><span class="tile-ic">' + UI.icon('list') + '</span><span>حديث النهارده</span></button>' +
    '<button class="tile small" data-tasbeeh><span class="tile-ic">' + UI.icon('star') + '</span><span>سبّح</span></button>' +
    '<button class="tile small" data-deeds><span class="tile-ic">' + UI.icon('heart') + '</span><span>حاجة حلوة</span></button>' +
    '<button class="tile small wide" data-mushaf><span class="tile-ic">' + UI.icon('book') + '</span><span>المصحف</span></button>' +
    '</div>' +

    '<p class="hint" style="text-align:center;margin-top:14px">' +
      ((streak > 1 ? C.num(streak) + ' أيام متواصلة • ' : '') + ((c.points || 0) > 0 ? 'عندك ' + C.num(c.points) + ' نقطة' : 'لسه بتبدأ')) +
      (conf && conf.status === 'confirmed' ? ' • المشرف أكّد واجبك' : '') + '</p>' +
    '</div>';

  const face = app.querySelector('[data-face]');
  if (face) face.addEventListener('click', () => {
    face.classList.remove('cheer'); void face.offsetWidth; face.classList.add('cheer');
  });
  app.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', async (e) => {
    e.stopPropagation();
    const rec = await W.toggle(b.dataset.toggle);
    if (rec && rec.done) {
      await C.award(c, 'wird', 5, today);
      const left = (await W.itemsFor(c.id, today)).filter(i => !i.done).length;
      praise = left === 0 ? 'finished' : 'done';
      justDone = rec.id;
      try { if (navigator.vibrate) navigator.vibrate(left === 0 ? [16, 40, 18] : 12); } catch (e) {}
      V.chime(left === 0 ? 'big' : 'ok');
      V.speak(praise, c.gender);
    }
    childHome(c);
  }));
  app.querySelectorAll('[data-open-page]').forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation();
    location.hash = '#/child/' + c.id + '/mushaf?p=' + Number(b.dataset.openPage);
  }));
  const st = app.querySelector('[data-start]');
  if (st) st.addEventListener('click', () => {
    const p = first.page || C.pageOfAyah(c.pos.s, c.pos.a);
    location.hash = '#/child/' + c.id + '/mushaf?p=' + p + (first.page ? '&play=1' : '');
  });
  app.querySelector('[data-mushaf]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/mushaf?p=' + C.pageOfAyah(c.pos.s, c.pos.a); });
  app.querySelector('[data-recited]').addEventListener('click', async () => {
    const cur = await C.getCheckin(c.id, today);
    cur.newDone = true; await C.saveCheckin(cur);
    await C.setConfirm(c.id, today, 'tasmee', 'pending', '');
    UI.toast('تمام! المعلم هيتأكد منك');
    childHome(c);
  });
  app.querySelector('[data-adab]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/adab'; });
  app.querySelector('[data-hadith]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/hadith'; });
  app.querySelector('[data-tasbeeh]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/deeds/tasbeeh'; });
  app.querySelector('[data-deeds]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/deeds'; });
  app.querySelectorAll('[data-me]').forEach(b => b.addEventListener('click', () => { location.hash = '#/child/' + c.id + '/me'; }));
}

const dg = n => '<span class="d">' + C.num(n) + '</span>';
function rangeLabel(from, to) {
  const name = C.surahName(from.s);
  const a1 = Number(from.a) || 1;
  const a2 = to ? Number(to.a) : 0;
  if (!a2 || a2 <= a1) return name + ' ' + dg(a1);
  return name + ' ' + dg(a1) + ' — ' + dg(a2);
}

function summariseDue(due) {
  const map = new Map();
  for (const r of due) {
    if (!map.has(r.s)) map.set(r.s, []);
    map.get(r.s).push(r.a);
  }
  return [...map.entries()].slice(0, 3).map(([s, arr]) => C.surahName(s) + ' ' + C.num(Math.min(...arr)) + '—' + C.num(Math.max(...arr))).join('، ') + (map.size > 3 ? '…' : '');
}

/* ================= review ================= */
async function reviewScreen(c) {
  const today = C.today();
  const due = await C.dueReview(c.id, today);
  let i = 0;

  if (!due.length) {
    app.innerHTML = UI.topbar({ title: 'المراجعة', back: true }) +
      '<div class="wrap narrow"><div class="empty"><div class="big">' + UI.icon('check') + '</div><h2>مفيش مراجعة النهارده</h2><p class="sub">كله متظبط، ربنا يبارك.</p></div></div>';
    return;
  }

  const draw = () => {
    const x = due[i];
    app.innerHTML = UI.topbar({ title: 'المراجعة', back: true }) +
      '<div class="wrap narrow">' +
      '<div class="card" style="text-align:center">' +
      '<div class="pill">' + C.num(i + 1) + ' من ' + C.num(due.length) + '</div>' +
      '<h2 style="margin:12px 0 6px">سورة ' + C.surahName(x.s) + '</h2>' +
      '<p class="sub" style="margin-bottom:14px">آية ' + C.num(x.a) + '</p>' +
      '<p style="font-family:var(--quran);font-size:28px;line-height:2.1;direction:rtl">' + C.ayahText(x.s, x.a) + '</p>' +
      '</div>' +
      '<button class="cta" data-play>' + UI.icon('play') + '<span>اسمع</span></button>' +
      '<div class="btn-row" style="margin-top:12px">' +
      '<button class="btn ghost" data-prev ' + (i === 0 ? 'disabled' : '') + '>اللي قبلها</button>' +
      (i === due.length - 1
        ? '<button class="btn" data-finish>خلصت المراجعة</button>'
        : '<button class="btn" data-next>اللي بعدها</button>') +
      '</div>' +
      '<button class="btn ghost block" style="margin-top:18px" data-open>شوفها في المصحف</button>' +
      '</div>';

    app.querySelector('[data-play]').addEventListener('click', () => {
      A.playAyah(x.s, x.a, { onEnd: () => {}, onError: () => UI.toast('الصوت مش متحمّل على الجهاز. حمّل صوت السورة الأول.') });
    });
    app.querySelector('[data-open]').addEventListener('click', () => {
      location.hash = '#/child/' + c.id + '/mushaf?p=' + C.pageOfAyah(x.s, x.a) + '&hl=' + x.s + ':' + x.a;
    });
    const prev = app.querySelector('[data-prev]');
    if (prev && i > 0) prev.addEventListener('click', () => { i--; draw(); });
    const next = app.querySelector('[data-next]');
    if (next) next.addEventListener('click', () => { i++; draw(); });
    const fin = app.querySelector('[data-finish]');
    if (fin) fin.addEventListener('click', async () => {
      await C.completeReview(c.id, due, today);
      const cur = await C.getCheckin(c.id, today);
      if (!cur.reviewDone) {
        cur.reviewDone = true;
        await C.saveCheckin(cur);
        await C.award(c, 'review', C.POINTS.review, today);
      }
      UI.toast('خلصت المراجعة، ربنا يبارك فيك');
      location.hash = '#/child/' + c.id;
    });
  };
  draw();
}

/* ================= mushaf ================= */
async function mushafScreen(c, params) {
  const hl = params.get('hl');
  const [hls, hla] = hl ? hl.split(':').map(Number) : [null, null];
  let page = Number(params.get('p')) || C.pageOfAyah(c.pos.s, c.pos.a);
  page = Math.min(604, Math.max(1, page));
  const marks = await C.getMarks(c.id);
  let highlight = hls ? { s: hls, a: hla } : null;
  let playing = null;

  const surahOptions = C.S.Q.surahs.map(s => '<option value="' + s.n + '">' + s.n + '. ' + C.surahName(s.n) + '</option>').join('');

  app.innerHTML = UI.topbar({ title: 'المصحف', back: true, actions: ['<button class="icon-btn" data-search title="بحث">' + UI.icon('search') + '</button>'] }) +
    '<div class="wrap">' +
    '<div class="mushaf-shell">' +
    '<div class="mushaf-toolbar">' +
    '<div class="mt-row mt-page">' +
    '<button class="btn sm ghost" data-prev aria-label="الصفحة السابقة">›</button>' +
    '<input class="input mt-input" inputmode="numeric" data-pageinput value="' + C.num(page) + '" aria-label="رقم الصفحة">' +
    '<span class="toolbar-note">من ' + C.num(604) + '</span>' +
    '<button class="btn sm ghost" data-next aria-label="الصفحة التالية">‹</button>' +
    '</div>' +
    '<div class="mt-row mt-actions">' +
    '<select class="input mt-select" data-surah><option value="">اذهب لسورة…</option>' + surahOptions + '</select>' +
    '<button class="btn sm sky" data-listen>' + UI.icon('play') + ' اسمع</button>' +
    '<button class="btn sm gold" data-dl>' + UI.icon('download') + ' الصوت</button>' +
    '</div>' +
    '</div>' +
    '<div class="scrub-wrap"><span class="scrub-label" data-scrub-label hidden></span>' +
    '<input class="scrub" type="range" min="1" max="604" step="1" value="' + C.num(page) + '" data-scrub aria-label="انتقل لصفحة">' +
    '</div>' +
    '<div class="page-frame" data-frame></div>' +
    '<p class="hint" data-audionote style="margin:0"></p>' +
    '<div class="page-nav"><button class="btn sm ghost" data-prev>الصفحة السابقة</button><span class="toolbar-note" data-status></span><button class="btn sm ghost" data-next>الصفحة التالية</button></div>' +
    '</div></div>';

  const frame = app.querySelector('[data-frame]');

  function draw() {
    if (!C.pageAyahs(page).length) {
      frame.innerHTML = '<div class="empty"><div class="big">' + UI.icon('book') + '</div><h2>الصفحة دي مش موجودة</h2><p class="sub">جرّب رقم صفحة من ١ إلى ٦٠٤.</p></div>';
      return;
    }
    renderPage(frame, page, {
      marks,
      highlight,
      onAyahTap: (s, a) => openAyahSheet(s, a, {
        childId: c.id,
        onPlay: (ss, aa) => {
          highlight = { s: ss, a: aa };
          draw();
          A.playAyah(ss, aa, {
            onEnd: () => {},
            onError: () => UI.toast('الصوت مش متحمّل على الجهاز. حمّل صوت السورة الأول عشان تسمع من غير إنترنت.')
          });
        },
        onGo: (ss, aa) => { location.hash = '#/child/' + c.id + '/mushaf?p=' + C.pageOfAyah(ss, aa) + '&hl=' + ss + ':' + aa; },
        onMark: (ss, aa, color) => { marks.set(ss + ':' + aa, color); draw(); }
      })
    });
    app.querySelectorAll('[data-pageinput]').forEach(i => i.value = C.num(page));
    if (scrub && Number(scrub.value) !== page) scrub.value = String(page);
    const st = app.querySelector('[data-status]');
    if (st) st.textContent = 'صفحة ' + C.num(page) + ' • جزء ' + C.num(C.juzOfAyah(C.pageAyahs(page)[0].s, C.pageAyahs(page)[0].a));
  }
  /* شريط الصفحات: السحب مابيرسمش صفحة. بنحرّك المؤشر والرقم بس، والصفحة بتتحمّل مرة واحدة عند السيب. */
  const scrub = app.querySelector('[data-scrub]');
  const scrubLabel = app.querySelector('[data-scrub-label]');
  let scrubRaf = 0, scrubTimer = 0, scrubTarget = page;
  function scrubPaint() {
    scrubRaf = 0;
    const v = Number(scrub.value);
    scrubTarget = v;
    if (scrubLabel) {
      scrubLabel.hidden = false;
      scrubLabel.textContent = 'صفحة ' + C.num(v) + (C.pageAyahs(v).length ? ' • ' + C.surahName(C.pageAyahs(v)[0].s) : '');
    }
  }
  if (scrub) {
    scrub.value = String(page);
    scrub.addEventListener('input', () => {
      if (scrubTimer) { clearTimeout(scrubTimer); scrubTimer = 0; }
      if (!scrubRaf) scrubRaf = requestAnimationFrame(scrubPaint);
    });
    const commit = () => {
      if (scrubRaf) { cancelAnimationFrame(scrubRaf); scrubRaf = 0; scrubPaint(); }
      if (scrubTimer) clearTimeout(scrubTimer);
      scrubTimer = setTimeout(() => {
        scrubTimer = 0;
        if (scrubLabel) scrubLabel.hidden = true;
        if (scrubTarget !== page) goto(scrubTarget);
      }, 120);
    };
    scrub.addEventListener('change', commit);
    scrub.addEventListener('pointerup', commit);
    scrub.addEventListener('pointercancel', () => { if (scrubLabel) scrubLabel.hidden = true; });
  }

  function goto(p) {
    page = Math.min(604, Math.max(1, p));
    highlight = null;
    history.replaceState(null, '', '#/child/' + c.id + '/mushaf?p=' + page);
    draw();
  }

  app.querySelectorAll('[data-prev]').forEach(b => b.addEventListener('click', () => goto(page - 1)));
  app.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => goto(page + 1)));
  app.querySelector('[data-surah]').addEventListener('change', e => {
    const s = Number(e.target.value);
    if (s) goto(C.pageOfAyah(s, 1));
  });
  app.querySelector('[data-pageinput]').addEventListener('change', e => {
    const v = e.target.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    goto(Number(v) || page);
  });
  app.querySelector('[data-listen]').addEventListener('click', async () => {
    const ayat = C.pageAyahs(page);
    let i = 0;
    const step = () => {
      if (i >= ayat.length) { highlight = null; draw(); return; }
      const x = ayat[i++];
      highlight = x; draw();
      A.playAyah(x.s, x.a, { onEnd: step });
    };
    step();
  });
  app.querySelector('[data-dl]').addEventListener('click', async () => {
    const s = C.pageAyahs(page)[0].s;
    const total = C.ayahCount(s);
    const btn = app.querySelector('[data-dl]');
    btn.disabled = true;
    btn.textContent = 'بنحسب الحجم…';
    let bytes = 0;
    try { bytes = await A.surahSizeBytes(s, total); } catch (e) {}
    btn.disabled = false;
    btn.innerHTML = UI.icon('download') + ' تحميل الصوت';
    const mb = bytes ? Math.max(1, Math.round(bytes / 1048576)) : Math.max(1, Math.round(total * 0.05));
    const ok = await UI.confirmDialog(
      'تحميل صوت سورة ' + C.surahName(s),
      'هنحمّل ' + C.num(total) + ' آية بصوت ' + A.EDITIONS[A.getEdition()].label +
      '، الحجم حوالي ' + C.num(mb) + ' ميجا. بعد التحميل السورة هتشتغل من غير إنترنت خالص.',
      'حمّل');
    if (!ok) return;
    btn.disabled = true;
    try {
      await A.downloadSurah(s, total, (a) => { btn.textContent = C.num(Math.round(a / total * 100)) + '%'; });
      UI.toast('تم تحميل صوت سورة ' + C.surahName(s) + '، شغال من غير إنترنت');
    } catch (e) {
      UI.toast('التحميل وقف. اتأكد من الإنترنت وجرب تاني.');
    }
    btn.disabled = false;
    btn.innerHTML = UI.icon('download') + ' تحميل الصوت';
  });
  app.querySelector('[data-search]').addEventListener('click', () => searchModal(c));

  // swipe
  let sx = 0, sy = 0;
  frame.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  frame.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0) goto(page + 1); else goto(page - 1);
    }
  });

  draw();

  // Arriving from the child's "اسمع الآية" button: start the ayah straight away
  if (params.get('play') === '1' && highlight) {
    const h = highlight;
    A.playAyah(h.s, h.a, {
      onEnd: () => {},
      onError: () => UI.toast('الصوت مش متحمّل على الجهاز. حمّل صوت السورة الأول عشان تسمع من غير إنترنت.')
    });
  }

  // Tell the truth about offline audio: a surah that was never downloaded cannot play offline
  (async () => {
    const s0 = C.pageAyahs(page)[0].s;
    const total0 = C.ayahCount(s0);
    const have = await A.surahCachedCount(s0, total0);
    const note = app.querySelector('[data-audionote]');
    if (!note) return;
    note.textContent = have === total0
      ? 'صوت سورة ' + C.surahName(s0) + ' متحمّل على الجهاز، بيشتغل من غير إنترنت.'
      : 'صوت سورة ' + C.surahName(s0) + ' مش متحمّل (' + C.num(have) + ' من ' + C.num(total0) + ' آية). من غير إنترنت السورة دي مش هتتسمع غير لما تحمّلها.';
  })();
}

function searchModal(c) {
  const m = UI.modal({
    title: 'بحث في القرآن',
    wide: true,
    body: '<label class="field"><span>كلمة أو جزء من آية</span><input class="input" data-q placeholder="مثال: الرحمن"></label><div data-res></div>',
    buttons: [{ label: 'إغلاق', cls: 'ghost' }]
  });
  const input = m.root.querySelector('[data-q]');
  const res = m.root.querySelector('[data-res]');
  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = input.value.trim();
      if (q.length < 2) { res.innerHTML = '<p class="hint">اكتب حرفين على الأقل.</p>'; return; }
      const rows = C.searchAyahs(q, 40);
      res.innerHTML = rows.length ? '<div class="sim-list">' + rows.map(r =>
        '<div class="sim-item" data-s="' + r.s + '" data-a="' + r.a + '"><span class="ref">' + C.refLabel(r.s, r.a) + '</span><span class="txt">' + C.ayahText(r.s, r.a) + '</span></div>'
      ).join('') + '</div>' : '<p class="hint">مفيش نتايج.</p>';
      res.querySelectorAll('.sim-item').forEach(el => el.addEventListener('click', () => {
        const s = Number(el.dataset.s), a = Number(el.dataset.a);
        m.close();
        location.hash = '#/child/' + c.id + '/mushaf?p=' + C.pageOfAyah(s, a) + '&hl=' + s + ':' + a;
      }));
    }, 220);
  });
  input.focus();
}

/* ================= child profile ================= */
async function profileScreen(c) {
  const today = C.today();
  const badge = C.badgeFor(c.points || 0);
  const streak = await C.streakOf(c.id);
  const evals = await C.evalsFor(c.id);
  const due = await C.dueReview(c.id, today);
  const mem = (await db.all('review')).filter(r => r.childId === c.id).length;
  const logs = await C.pointsLog(c.id);
  const badges = await C.badgesOf(c.id);
  const tips = await C.tipsFor(c.id);

  const week = [], lastWeek = [];
  for (let i = 6; i >= 0; i--) week.push({ d: C.addDays(today, -i), p: logs.filter(l => l.date === C.addDays(today, -i)).reduce((a, b) => a + b.n, 0) });
  for (let i = 13; i >= 7; i--) lastWeek.push({ d: C.addDays(today, -i), p: logs.filter(l => l.date === C.addDays(today, -i)).reduce((a, b) => a + b.n, 0) });
  const thisW = week.reduce((a, b) => a + b.p, 0);
  const lastW = lastWeek.reduce((a, b) => a + b.p, 0);
  const max = Math.max(10, ...week.map(x => x.p));
  const trend = thisW > lastW ? 'أحسن من الأسبوع اللي فات 💪' : thisW === lastW ? 'زي الأسبوع اللي فات' : 'أقل من الأسبوع اللي فات، نرجع أحسن';

  const todayPts = logs.filter(l => l.date === today).reduce((a, b) => a + b.n, 0);
  const nextTier = [50, 150, 400, 800, 1500].find(x => (c.points || 0) < x);
  const toTop = nextTier ? nextTier - (c.points || 0) : 0;

  app.innerHTML = UI.topbar({ title: 'ملف ' + c.name, back: true }) +
    '<div class="wrap narrow">' +
    '<div class="card" style="text-align:center">' +
    '<div class="prof-fig">' + figureImg(c, 240) + '</div>' +
    '<h2>' + UI.esc(c.name) + '</h2>' +
    '<button class="btn ghost sm" data-change-avatar style="margin:2px 0 12px">غيّر شكلي</button>' +
    '<div class="pill-row"><span class="pill">' + badgeSvg(badge.icon, 18) + ' ' + badge.label + '</span><span class="pill green">' + ((c.points || 0) > 0 ? C.num(c.points) + ' نقطة' : 'لسه بتبدأ') + '</span>' +
    (streak > 1 ? '<span class="pill coral">' + C.num(streak) + ' يوم متواصل</span>' : '') + '</div>' +
    (nextTier ? '<p class="hint" style="margin-top:10px">فاضلك <b>' + C.num(toTop) + '</b> نقطة وتوصل للوسام اللي بعده</p>' : '') +
    '</div>' +

    '<div class="stat" style="margin-top:14px">' +
    '<div class="box"><div class="num">' + C.num(todayPts) + '</div><div class="lbl">نقاط النهارده</div></div>' +
    '<div class="box"><div class="num">' + C.num(mem) + '</div><div class="lbl">آية في خطة المراجعة</div></div>' +
    '<div class="box"><div class="num">' + C.num(due.length) + '</div><div class="lbl">مراجعة النهارده</div></div>' +
    '</div>' +

    '<h2 class="section-title">أنا النهارده أحسن من امبارح؟</h2>' +
    '<div class="card"><div class="bars">' + week.map(x =>
      '<div class="bar"><i style="height:' + Math.round(x.p / max * 100) + '%"></i><span>' + C.num(Number(x.d.slice(-2))) + '</span></div>'
    ).join('') + '</div>' +
    '<p class="hint" style="margin-top:26px">' + trend + ' — الأسبوع ده ' + C.num(thisW) + ' نقطة، اللي فات ' + C.num(lastW) + '.</p></div>' +

    '<h2 class="section-title">نصايح ليك</h2>' +
    '<div class="card"><ul style="margin:0;padding-inline-start:20px">' + tips.map(t => '<li style="margin-bottom:8px">' + UI.esc(t) + '</li>').join('') + '</ul></div>' +

    '<h2 class="section-title">أوسمتي</h2>' +
    '<div class="card"><div class="btn-row">' + badges.map(b =>
      '<span class="badge-chip" style="opacity:' + (b.earned ? 1 : 0.4) + '"><span class="b">' + badgeSvg(b.icon, 30) + '</span>' + UI.esc(b.label) + (b.need ? '<span class="hint">' + C.num(b.need) + ' نقطة</span>' : '') + '</span>'
    ).join('') + '</div></div>' +
    '</div>';
  const cb = app.querySelector('[data-change-avatar]');
  if (cb) cb.addEventListener('click', () => {
    const isGirl = c.gender === 'girl';
    const figs = ['g1', 'g2', 'g3', 'b1', 'b2', 'b3'].map((v, i) => {
      const girl = v[0] === 'g';
      const av = FIG_KEYS[v];
      const lbl = (girl ? 'بنت ' : 'ولد ') + ['١', '٢', '٣'][i % 3];
      const off = girl !== isGirl;
      return '<button type="button" data-a="' + av + '"' + (off ? ' disabled aria-disabled="true" class="off"' : ' class="' + (av === c.avatar ? 'sel' : '') + '"') + '>' +
        figureImg({ gender: girl ? 'girl' : 'boy', avatar: av }, 96) + '<em>' + lbl + '</em></button>';
    }).join('');
    const m2 = UI.modal({ title: 'اختار شكلك', body: '<div class="pick" data-av>' +
      '<div class="pick-letter-row"><button type="button" data-a="" class="' + (!c.avatar ? 'sel' : '') + '">' +
        avatarSvg('', c.color, 40, c.name) + '<em>حرف اسمي</em></button></div>' +
      '<div class="pickgrid">' + figs + '</div>' +
      '</div>', buttons: [{ label: 'خلاص', cls: 'primary', onClick: async (close) => {
        const k = m2.root.querySelector('[data-av] .sel')?.getAttribute('data-a') ?? c.avatar;
        if (k !== c.avatar) { const fresh = C.child(c.id); fresh.avatar = k; await C.saveChild(fresh); }
        close(); UI.renderRoute();
      } }] });
    m2.root.querySelectorAll('[data-av] button').forEach(b2 => b2.addEventListener('click', () => {
      m2.root.querySelectorAll('[data-av] button').forEach(x => x.classList.remove('sel'));
      b2.classList.add('sel');
    }));
  });
}


/* ================= start ================= */
boot();
