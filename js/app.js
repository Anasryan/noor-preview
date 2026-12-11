import * as C from './core.js';
import { db } from './db.js';
import * as UI from './ui.js';
import { renderPage, openAyahSheet } from './mushaf.js';
import * as A from './audio.js';
import * as Admin from './admin.js';
import * as L from './learn.js';
import { avatarSvg, badgeSvg } from './avatars.js';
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
    if (p[2] === 'mushaf') return mushafScreen(c, r.params);
    if (p[2] === 'review') return reviewScreen(c);
    if (p[2] === 'me') return profileScreen(c);
    if (p[2] === 'adab') return p[3] === 'all' ? L.adabListScreen(c) : L.adabScreen(c, r.params);
    if (p[2] === 'deeds') return D.deedsScreen(c);
    if (p[2] === 'nawawi') return p[3] === 'exam' ? L.nawawiExamScreen(c) : p[3] ? L.nawawiDetailScreen(c, p[3]) : L.nawawiScreen(c);
    return childHome(c);
  }
  if (p[0] === 'teacher') return Admin.teacherScreen(r);
  if (p[0] === 'supervisor') return Admin.supervisorScreen(r);
  if (p[0] === 'settings') return Admin.settingsScreen(r);
  return dashboard();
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
  const mode = C.S.settings.leaderboard;
  const rows = [];
  for (const c of kids) {
    const ck = await C.getCheckin(c.id);
    const due = await C.dueReview(c.id);
    rows.push({ c, ck, doneCount: childStatus(c, ck), due: due.length, badge: C.badgeFor(c.points || 0), streak: await C.streakOf(c.id) });
  }
  if (mode === 'numbers') rows.sort((a, b) => (b.c.points || 0) - (a.c.points || 0));
  else if (mode === 'grades') rows.sort((a, b) => (b.doneCount - a.doneCount) || ((b.c.points || 0) - (a.c.points || 0)));

  const cards = rows.map((r, i) => {
    const rank = mode === 'hidden' ? '' :
      '<div class="pill ' + (i < 3 ? '' : 'gray') + '" style="position:absolute;top:14px;left:14px">' +
      (mode === 'numbers' ? (i < 3 ? badgeSvg(['crown', 'medal', 'medal'][i], 16) : '#' + C.arNum(i + 1)) : C.arNum(r.doneCount) + ' من ٣') + '</div>';
    return '<div class="child-card" data-id="' + r.c.id + '">' +
      '<div class="ribbon" style="background:' + r.c.color + '"></div>' + rank +
      '<div class="avatar">' + avatarSvg(r.c.avatar, r.c.color, 62) + '</div>' +
      '<div class="name">' + UI.esc(r.c.name) + '</div>' +
      '<div class="meta">' + C.arNum(r.c.age) + ' سنة</div>' +
      '<div class="pill-row">' +
      '<span class="pill">' + badgeSvg(r.badge.icon, 18) + ' ' + C.arNum(r.c.points || 0) + ' نقطة</span>' +
      (r.streak > 1 ? '<span class="pill green">' + C.arNum(r.streak) + ' يوم متواصل</span>' : '') +
      (r.due ? '<span class="pill sky">مراجعة ' + C.arNum(r.due) + '</span>' : '') +
      '</div></div>';
  }).join('');

  app.innerHTML = UI.topbar({
    title: 'نور — رحلة الحفظ',
    actions: [
      '<button class="icon-btn" data-t title="حساب المعلم" aria-label="حساب المعلم">' + UI.icon('lock') + '</button>',
      '<button class="icon-btn" data-s title="حساب المشرف" aria-label="حساب المشرف">' + UI.icon('shield') + '</button>',
      '<button class="icon-btn" data-set title="الإعدادات" aria-label="الإعدادات">' + UI.icon('gear') + '</button>'
    ]
  }) +
  '<div class="wrap">' +
    (kids.length
      ? '<h2 class="section-title">أطفالنا</h2><div class="grid children">' + cards + '</div>'
      : '<div class="empty"><div class="big">' + UI.icon('user') + '</div><h2>لسه مفيش أطفال</h2><p class="sub">ادخل بحساب المعلم وأضف أول طفل.</p><div style="height:14px"></div><button class="btn" data-t>دخول المعلم</button></div>') +
  '</div>';

  app.querySelectorAll('.child-card').forEach(el => {
    el.addEventListener('click', () => { location.hash = '#/child/' + el.dataset.id; });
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
async function childHome(c) {
  const today = C.today();
  const assigns = await C.assignmentsFor(c.id, today);
  const newA = assigns.find(a => a.type === 'new');
  const ck = await C.getCheckin(c.id, today);
  const due = await C.dueReview(c.id, today);
  const badge = C.badgeFor(c.points || 0);
  const streak = await C.streakOf(c.id);
  const conf = await C.confirmFor(c.id, today);
  const doneCount = [ck.newDone, ck.reviewDone, ck.homeworkDone].filter(Boolean).length;
  const kind = doneCount === 3 ? 'ahead' : doneCount === 0 ? 'behind' : 'ontrack';
  const msg = encourageFor(kind, new Date().getDate());

  const planItems = [];
  planItems.push({
    key: 'new', icon: 'book',
    title: newA ? 'حفظ جديد: ' + C.surahName(newA.from.s) + ' ' + C.arNum(newA.from.a) + (newA.to.a !== newA.from.a ? ' — ' + C.arNum(newA.to.a) : '') : 'حفظ جديد',
    note: newA ? 'الآيات: ' + C.arNum(C.rangeAyahs(newA.from, newA.to).length) : 'المعلم لسه محددش حفظ النهارده',
    done: ck.newDone, disabled: !newA,
    go: newA ? '#/child/' + c.id + '/mushaf?p=' + C.pageOfAyah(newA.from.s, newA.from.a) + '&hl=' + newA.from.s + ':' + newA.from.a : null
  });
  planItems.push({
    key: 'review', icon: 'review',
    title: 'مراجعة: ' + (due.length ? C.arNum(due.length) + ' آية' : 'مفيش مراجعة'),
    note: due.length ? summariseDue(due) : 'تمام، كله متظبط',
    done: ck.reviewDone, disabled: !due.length,
    go: due.length ? '#/child/' + c.id + '/review' : null
  });
  planItems.push({
    key: 'homework', icon: 'pen',
    title: 'الواجب',
    note: newA && newA.homework ? newA.homework : (conf && conf.status === 'confirmed' ? 'المشرف أكّد الواجب' : 'مفيش واجب مكتوب'),
    done: ck.homeworkDone, disabled: false, go: null
  });

  app.innerHTML = UI.topbar({ title: c.name, back: true, actions: ['<button class="icon-btn" data-me title="ملفي">' + UI.icon('user') + '</button>'] }) +
    '<div class="wrap">' +
    '<div class="card" style="display:flex;gap:14px;align-items:center">' +
    '<div class="avatar" style="margin:0;border-color:' + c.color + '33">' + avatarSvg(c.avatar, c.color, 62) + '</div>' +
    '<div style="flex:1">' +
    '<div style="font-size:22px;font-weight:900">أهلًا ' + UI.esc(c.name) + '</div>' +
    '<div class="pill-row" style="justify-content:flex-start">' +
    '<span class="pill">' + badgeSvg(badge.icon, 18) + ' ' + C.arNum(c.points || 0) + ' نقطة</span>' +
    (streak > 1 ? '<span class="pill green">' + C.arNum(streak) + ' يوم متواصل</span>' : '') +
    '<span class="pill ' + (doneCount === 3 ? 'green' : 'gray') + '">أنجزت ' + C.arNum(doneCount) + ' من ٣</span>' +
    '</div></div></div>' +
    '<div class="card" style="background:var(--green-soft);border-color:transparent"><p style="font-weight:700">' + UI.esc(msg) + '</p></div>' +
    '<h2 class="section-title">اليوم عليك</h2>' +
    '<div class="plan">' + planItems.map(p =>
      '<div class="plan-item ' + (p.done ? 'done' : '') + '" data-plan="' + p.key + '">' +
      '<span class="tick">' + UI.icon('check') + '</span><span class="emoji">' + UI.icon(p.icon) + '</span>' +
      '<div class="plan-body"><div class="plan-title">' + UI.esc(p.title) + '</div><div class="plan-note">' + UI.esc(p.note) + '</div></div>' +
      (p.go ? '<button class="btn sm ghost" data-go="' + p.go + '">افتح</button>' : '') +
      '</div>').join('') + '</div>' +
    '<div class="btn-row" style="margin-top:18px">' +
    '<button class="btn sky" data-mushaf>' + UI.icon('book') + ' المصحف</button>' +
    '<button class="btn ghost" data-adab>نية وأدب اليوم</button>' +
    '<button class="btn ghost" data-nawawi>الأربعين النووية</button>' +
    '<button class="btn ghost" data-deeds>اعمل حاجة حلوة</button>' +
    '<button class="btn ghost" data-me>' + UI.icon('user') + ' ملفي</button>' +
    '</div>' +
    '<p class="hint" style="margin-top:14px">لو الأب أو المعلم عايز يعدّل، بيتعمل من حساب المعلم بكلمة السر.</p>' +
    '</div>';

  app.querySelector('[data-mushaf]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/mushaf?p=' + C.pageOfAyah(c.pos.s, c.pos.a); });
  app.querySelectorAll('[data-me]').forEach(b => b.addEventListener('click', () => { location.hash = '#/child/' + c.id + '/me'; }));
  app.querySelector('[data-adab]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/adab'; });
  app.querySelector('[data-nawawi]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/nawawi'; });
  app.querySelector('[data-deeds]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/deeds'; });

  app.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); location.hash = b.dataset.go; }));
  app.querySelectorAll('[data-plan]').forEach(el => el.addEventListener('click', async () => {
    const key = el.dataset.plan;
    if (key === 'homework') {
      const cur = await C.getCheckin(c.id, today);
      cur.homeworkDone = !cur.homeworkDone;
      await C.saveCheckin(cur);
      if (cur.homeworkDone) await C.setConfirm(c.id, today, 'homework', 'pending', '');
      UI.toast(cur.homeworkDone ? 'تم، هستنى تأكيد المشرف' : 'اتشال');
      return childHome(c);
    }
    if (key === 'new') {
      const a = await C.assignmentsFor(c.id, today);
      const n = a.find(x => x.type === 'new');
      if (!n) return UI.toast('مفيش حفظ جديد النهارده');
      const cur = await C.getCheckin(c.id, today);
      cur.newDone = !cur.newDone;
      await C.saveCheckin(cur);
      if (cur.newDone) { await C.award(c, 'new', C.POINTS.new, today); UI.toast('+٢٠ نقطة للحفظ الجديد'); }
      return childHome(c);
    }
    if (key === 'review') {
      const d = await C.dueReview(c.id, today);
      if (!d.length) return UI.toast('مفيش مراجعة النهارده');
      location.hash = '#/child/' + c.id + '/review';
    }
  }));
}

function summariseDue(due) {
  const map = new Map();
  for (const r of due) {
    if (!map.has(r.s)) map.set(r.s, []);
    map.get(r.s).push(r.a);
  }
  return [...map.entries()].slice(0, 3).map(([s, arr]) => C.surahName(s) + ' ' + C.arNum(Math.min(...arr)) + '—' + C.arNum(Math.max(...arr))).join('، ') + (map.size > 3 ? '…' : '');
}

/* ================= review ================= */
async function reviewScreen(c) {
  const today = C.today();
  const due = await C.dueReview(c.id, today);
  const groups = new Map();
  for (const r of due) {
    if (!groups.has(r.s)) groups.set(r.s, []);
    groups.get(r.s).push(r.a);
  }
  app.innerHTML = UI.topbar({ title: 'مراجعة ' + c.name, back: true }) +
    '<div class="wrap narrow">' +
    (due.length ? '<div class="card"><h2>عندك ' + C.arNum(due.length) + ' آية للمراجعة النهارده</h2><p class="sub">اضغط على أي سورة تفتح صفحتها في المصحف.</p></div>' +
      '<div class="plan" style="margin-top:14px">' + [...groups.entries()].map(([s, arr]) =>
        '<div class="plan-item" data-open="' + s + '" data-a="' + Math.min(...arr) + '"><span class="emoji">📄</span><div class="plan-body"><div class="plan-title">سورة ' + C.surahName(s) + '</div><div class="plan-note">الآيات ' + C.arNum(Math.min(...arr)) + ' — ' + C.arNum(Math.max(...arr)) + ' (' + C.arNum(arr.length) + ')</div></div></div>'
      ).join('') + '</div>' +
      '<button class="btn block" style="margin-top:18px" data-finish>خلصت المراجعة</button>'
      : '<div class="empty"><div class="big">' + UI.icon('check') + '</div><h2>مفيش مراجعة النهارده</h2><p class="sub">كله متظبط، ربنا يبارك.</p></div>') +
    '</div>';

  app.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', () => {
    const s = Number(el.dataset.open), a = Number(el.dataset.a);
    location.hash = '#/child/' + c.id + '/mushaf?p=' + C.pageOfAyah(s, a) + '&hl=' + s + ':' + a;
  }));
  const fin = app.querySelector('[data-finish]');
  if (fin) fin.addEventListener('click', async () => {
    const ok = await UI.confirmDialog('خلصت المراجعة؟', 'هنعلّم على مراجعة النهارده وتاخد نقاطها.', 'أيوه خلصت');
    if (!ok) return;
    await C.completeReview(c.id, due, today);
    const cur = await C.getCheckin(c.id, today);
    if (!cur.reviewDone) {
      cur.reviewDone = true;
      await C.saveCheckin(cur);
      await C.award(c, 'review', C.POINTS.review, today);
    }
    UI.toast('+١٠ نقاط للمراجعة');
    location.hash = '#/child/' + c.id;
  });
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
    '<button class="btn sm ghost" data-prev>›</button>' +
    '<input class="input" style="width:90px;text-align:center" data-pageinput value="' + C.arNum(page) + '">' +
    '<span class="toolbar-note">من ٦٠٤</span>' +
    '<button class="btn sm ghost" data-next>‹</button>' +
    '<span class="grow"></span>' +
    '<select class="input" style="width:auto" data-surah><option value="">اذهب لسورة…</option>' + surahOptions + '</select>' +
    '<button class="btn sm sky" data-listen>' + UI.icon('play') + ' اسمع</button>' +
    '<button class="btn sm gold" data-dl>' + UI.icon('download') + ' تحميل الصوت</button>' +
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
    app.querySelectorAll('[data-pageinput]').forEach(i => i.value = C.arNum(page));
    const st = app.querySelector('[data-status]');
    if (st) st.textContent = 'صفحة ' + C.arNum(page) + ' • جزء ' + C.arNum(C.juzOfAyah(C.pageAyahs(page)[0].s, C.pageAyahs(page)[0].a));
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
      'هنحمّل ' + C.arNum(total) + ' آية بصوت ' + A.EDITIONS[A.getEdition()].label +
      '، الحجم حوالي ' + C.arNum(mb) + ' ميجا. بعد التحميل السورة هتشتغل من غير إنترنت خالص.',
      'حمّل');
    if (!ok) return;
    btn.disabled = true;
    try {
      await A.downloadSurah(s, total, (a) => { btn.textContent = C.arNum(Math.round(a / total * 100)) + '%'; });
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

  // Tell the truth about offline audio: a surah that was never downloaded cannot play offline
  (async () => {
    const s0 = C.pageAyahs(page)[0].s;
    const total0 = C.ayahCount(s0);
    const have = await A.surahCachedCount(s0, total0);
    const note = app.querySelector('[data-audionote]');
    if (!note) return;
    note.textContent = have === total0
      ? 'صوت سورة ' + C.surahName(s0) + ' متحمّل على الجهاز، بيشتغل من غير إنترنت.'
      : 'صوت سورة ' + C.surahName(s0) + ' مش متحمّل (' + C.arNum(have) + ' من ' + C.arNum(total0) + ' آية). من غير إنترنت السورة دي مش هتتسمع غير لما تحمّلها.';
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
    '<div class="avatar" style="width:96px;height:96px;border-color:' + c.color + '33">' + avatarSvg(c.avatar, c.color, 90) + '</div>' +
    '<h2>' + UI.esc(c.name) + '</h2>' +
    '<div class="pill-row"><span class="pill">' + badgeSvg(badge.icon, 18) + ' ' + badge.label + '</span><span class="pill green">' + C.arNum(c.points || 0) + ' نقطة</span>' +
    (streak > 1 ? '<span class="pill coral">' + C.arNum(streak) + ' يوم متواصل</span>' : '') + '</div>' +
    (nextTier ? '<p class="hint" style="margin-top:10px">فاضلك <b>' + C.arNum(toTop) + '</b> نقطة وتوصل للوسام اللي بعده</p>' : '') +
    '</div>' +

    '<div class="stat" style="margin-top:14px">' +
    '<div class="box"><div class="num">' + C.arNum(todayPts) + '</div><div class="lbl">نقاط النهارده</div></div>' +
    '<div class="box"><div class="num">' + C.arNum(mem) + '</div><div class="lbl">آية في خطة المراجعة</div></div>' +
    '<div class="box"><div class="num">' + C.arNum(due.length) + '</div><div class="lbl">مراجعة النهارده</div></div>' +
    '</div>' +

    '<h2 class="section-title">أنا النهارده أحسن من امبارح؟</h2>' +
    '<div class="card"><div class="bars">' + week.map(x =>
      '<div class="bar"><i style="height:' + Math.round(x.p / max * 100) + '%"></i><span>' + C.arNum(Number(x.d.slice(-2))) + '</span></div>'
    ).join('') + '</div>' +
    '<p class="hint" style="margin-top:26px">' + trend + ' — الأسبوع ده ' + C.arNum(thisW) + ' نقطة، اللي فات ' + C.arNum(lastW) + '.</p></div>' +

    '<h2 class="section-title">نصايح ليك</h2>' +
    '<div class="card"><ul style="margin:0;padding-inline-start:20px">' + tips.map(t => '<li style="margin-bottom:8px">' + UI.esc(t) + '</li>').join('') + '</ul></div>' +

    '<h2 class="section-title">أوسمتي</h2>' +
    '<div class="card"><div class="btn-row">' + badges.map(b =>
      '<span class="badge-chip" style="opacity:' + (b.earned ? 1 : 0.4) + '"><span class="b">' + badgeSvg(b.icon, 30) + '</span>' + UI.esc(b.label) + (b.need ? '<span class="hint">' + C.arNum(b.need) + ' نقطة</span>' : '') + '</span>'
    ).join('') + '</div></div>' +

    '<h2 class="section-title">تقييمات التسميع</h2>' +
    (evals.length ? '<div class="card"><div class="table-wrap"><table><tr><th>التاريخ</th><th>التقييم</th><th>ملاحظة</th></tr>' +
      evals.slice(0, 10).map(e => '<tr><td>' + C.prettyDate(e.date) + '</td><td>' + C.GRADES[e.grade].label + '</td><td>' + UI.esc(e.note || '—') + '</td></tr>').join('') +
      '</table></div></div>' : '<div class="card"><p class="hint">لسه مفيش تقييمات.</p></div>') +

    '<h2 class="section-title">جدول النقاط</h2>' +
    '<div class="card"><div class="table-wrap"><table><tr><th>العمل</th><th>النقاط</th></tr>' +
    Object.entries(C.REASON_LABELS).map(([k, l]) => {
      const pts = { new: C.POINTS.new, review: C.POINTS.review, homework: C.POINTS.homework, checkin: C.POINTS.checkin, eval_excellent: C.POINTS.eval_excellent, eval_vgood: C.POINTS.eval_vgood, eval_good: C.POINTS.eval_good, eval_needs: C.POINTS.eval_needs }[k];
      return '<tr><td>' + l + '</td><td>' + C.arNum(pts) + '</td></tr>';
    }).join('') + '</table></div></div>' +
    '</div>';
}

/* ================= start ================= */
boot();
