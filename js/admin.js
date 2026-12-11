import * as C from './core.js';
import { db } from './db.js';
import * as UI from './ui.js';
import * as AUDIO from './audio.js';
import { avatarSvg } from './avatars.js';

const app = document.getElementById('app');

function surahSelect(name, selected) {
  return '<select class="input" data-' + name + '>' +
    C.S.Q.surahs.map(s => '<option value="' + s.n + '"' + (s.n === selected ? ' selected' : '') + '>' + s.n + '. ' + C.surahName(s.n) + '</option>').join('') +
    '</select>';
}
function ayahInput(name, val) {
  return '<input class="input" type="number" min="1" data-' + name + ' value="' + (val || 1) + '">';
}
function setSession(s) {
  C.S.session = s;
  sessionStorage.setItem('noor-session', JSON.stringify(s));
}

function gate(role, title, sub) {
  const label = role === 'teacher' ? 'كلمة سر المعلم' : 'كلمة سر المشرف';
  app.innerHTML = UI.topbar({ title, back: true }) +
    '<div class="wrap narrow"><div class="gate"><div>' +
    '<div class="lock-big">' + UI.icon('lock') + '</div>' +
    '<h2>' + title + '</h2>' +
    '<p class="sub" style="margin-bottom:16px">' + (sub || 'الشاشة دي للمعلم بس، محتاجة كلمة السر.') + '</p>' +
    '<div style="max-width:320px;margin:0 auto">' +
    '<input class="input" type="password" data-pass placeholder="' + label + '" style="text-align:center;margin-bottom:10px">' +
    '<p class="hint" data-err style="color:#c0392b;min-height:20px"></p>' +
    '<button class="btn block" data-go>دخول</button>' +
    '</div></div></div></div>';
  const input = app.querySelector('[data-pass]');
  const go = async () => {
    const ok = await C.checkPass(role, input.value);
    if (!ok) { app.querySelector('[data-err]').textContent = 'كلمة السر غير صحيحة'; return; }
    setSession({ role, childId: null });
    UI.renderRoute();
  };
  app.querySelector('[data-go]').addEventListener('click', go);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  input.focus();
}

/* ================= teacher ================= */
export async function teacherScreen(r) {
  if (C.S.session.role !== 'teacher') return gate('teacher', 'حساب المعلم', 'هنا بتضيف الأطفال، تحدد الحفظ والواجب، وتقيّم التسميع.');
  const tab = r.params.get('tab') || 'children';
  const tabs = [
    ['children', 'الأطفال'],
    ['plan', 'الحفظ والواجب'],
    ['tasmee', 'التسميع'],
    ['follow', 'المتابعة']
  ];
  app.innerHTML = UI.topbar({
    title: 'حساب المعلم',
    back: true,
    actions: ['<button class="icon-btn" data-out title="خروج">' + UI.icon('out') + '</button>']
  }) +
  '<div class="wrap">' +
  '<div class="tabs">' + tabs.map(t => '<button class="tab ' + (t[0] === tab ? 'active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
  '<div data-body style="margin-top:16px"></div>' +
  '</div>';

  app.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { location.hash = '#/teacher?tab=' + b.dataset.tab; }));
  app.querySelector('[data-out]').addEventListener('click', () => {
    setSession({ role: 'guest', childId: null });
    location.hash = '#/';
  });
  const body = app.querySelector('[data-body]');
  if (tab === 'children') return teacherChildren(body);
  if (tab === 'plan') return teacherPlan(body);
  if (tab === 'tasmee') return teacherTasmee(body);
  if (tab === 'follow') return teacherFollow(body);
}

async function teacherChildren(body) {
  const kids = C.S.children;
  body.innerHTML =
    '<div class="btn-row" style="margin-bottom:14px"><button class="btn" data-add>' + UI.icon('plus') + ' إضافة طفل</button></div>' +
    (kids.length ? '<div class="grid children">' + kids.map(c =>
      '<div class="child-card" style="cursor:default">' +
      '<div class="ribbon" style="background:' + c.color + '"></div>' +
      '<div class="avatar">' + avatarSvg(c.avatar, c.color, 62) + '</div>' +
      '<div class="name">' + UI.esc(c.name) + '</div>' +
      '<div class="meta">' + C.arNum(c.age) + ' سنة • ' + C.arNum(c.points || 0) + ' نقطة</div>' +
      '<div class="pill-row"><button class="btn sm ghost" data-edit="' + c.id + '">تعديل</button><button class="btn sm coral" data-del="' + c.id + '">حذف</button></div>' +
      '</div>').join('') + '</div>' : '<div class="empty"><div class="big">' + UI.icon('user') + '</div><h2>مفيش أطفال لسه</h2></div>');

  body.querySelector('[data-add]').addEventListener('click', () => childForm(null));
  body.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => childForm(C.child(b.dataset.edit))));
  body.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    const c = C.child(b.dataset.del);
    const ok = await UI.confirmDialog('حذف ' + c.name + '؟', 'هيتحذف البروفايل وكل الحفظ والتقييمات بتاعته. مش هينفع نرجّعها.', 'احذف');
    if (!ok) return;
    await C.deleteChild(c.id);
    UI.toast('اتحذف');
    UI.renderRoute();
  }));
}

function childForm(c) {
  const isNew = !c;
  const cur = c || { name: '', age: 8, avatar: C.AVATARS[0], color: C.COLORS[0], pos: { s: 1, a: 1 } };
  const m = UI.modal({
    title: isNew ? 'طفل جديد' : 'تعديل ' + cur.name,
    wide: true,
    body:
      '<label class="field"><span>الاسم</span><input class="input" data-name value="' + UI.esc(cur.name) + '"></label>' +
      '<div class="row">' +
      '<label class="field"><span>السن</span><input class="input" type="number" min="4" max="16" data-age value="' + cur.age + '"></label>' +
      '<label class="field"><span>لون البطاقة</span><select class="input" data-color>' + C.COLORS.map(x => '<option value="' + x + '"' + (x === cur.color ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
      '</div>' +
      '<div class="field"><span>الشكل</span><div class="avatar-pick" data-av>' +
      C.AVATARS.map(a => '<button type="button" data-a="' + a + '" class="' + (a === cur.avatar ? 'sel' : '') + '">' + avatarSvg(a, cur.color, 40) + '</button>').join('') +
      '</div></div>' +
      (isNew ? '<div class="row">' +
        '<label class="field"><span>واقف عند سورة</span>' + surahSelect('fs', cur.pos.s) + '</label>' +
        '<label class="field"><span>آية</span>' + ayahInput('fa', cur.pos.a) + '</label>' +
        '</div><p class="hint">دي نقطة البداية في الحفظ، وتقدر تغيّرها بعدين من الحفظ والواجب.</p>' : ''),
    buttons: [
      { label: 'إلغاء', cls: 'ghost' },
      { label: isNew ? 'أضف' : 'احفظ', cls: '', onClick: async (close, root) => {
        const name = root.querySelector('[data-name]').value.trim();
        if (!name) return UI.toast('اكتب الاسم');
        const avatar = root.querySelector('[data-av] .sel')?.dataset.a || C.AVATARS[0];
        const age = Number(root.querySelector('[data-age]').value) || 8;
        const color = root.querySelector('[data-color]').value;
        if (isNew) {
          const from = { s: Number(root.querySelector('[data-fs]').value), a: Number(root.querySelector('[data-fa]').value) || 1 };
          await C.createChild({ name, avatar, age, color, from, to: from });
        } else {
          const fresh = C.child(cur.id);
          Object.assign(fresh, { name, avatar, age, color });
          await C.saveChild(fresh);
        }
        close();
        UI.toast(isNew ? 'تمت الإضافة' : 'تم الحفظ');
        UI.renderRoute();
      } }
    ]
  });
  m.root.querySelectorAll('[data-av] button').forEach(b => b.addEventListener('click', () => {
    m.root.querySelectorAll('[data-av] button').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel');
  }));
}

async function teacherPlan(body) {
  const today = C.today();
  const kids = C.S.children;
  if (!kids.length) { body.innerHTML = '<div class="empty"><div class="big">' + UI.icon('user') + '</div><h2>ضيف طفل الأول</h2></div>'; return; }
  const sel = C.child(C.S.session.planChild) || kids[0];
  const assigns = await C.assignmentsFor(sel.id, today);
  const todays = assigns.filter(a => a.type === 'new');
  const newA = todays[todays.length - 1] || null;
  const from = newA ? newA.from : sel.pos;
  const to = newA ? newA.to : { s: sel.pos.s, a: Math.min(sel.pos.a, C.ayahCount(sel.pos.s)) };

  body.innerHTML =
    '<div class="card">' +
    '<label class="field"><span>الطفل</span><select class="input" data-child>' + kids.map(k => '<option value="' + k.id + '"' + (k.id === sel.id ? ' selected' : '') + '>' + UI.esc(k.name) + '</option>').join('') + '</select></label>' +
    '<h2 style="margin-top:6px">حفظ جديد النهارده</h2>' +
    '<div class="row">' +
    '<label class="field"><span>من سورة</span>' + surahSelect('fs', from.s) + '</label>' +
    '<label class="field"><span>من آية</span>' + ayahInput('fa', from.a) + '</label>' +
    '<label class="field"><span>إلى آية</span>' + ayahInput('ta', to.a) + '</label>' +
    '</div>' +
    '<p class="hint">الآية الأخيرة داخلة. عدد الآيات: <b data-count>—</b></p>' +
    '<div class="row">' +
    '<label class="field"><span>عدد آيات المراجعة اليومية</span><input class="input" type="number" min="1" max="100" data-rc value="' + (newA ? newA.reviewCount : 10) + '"></label>' +
    '</div>' +
    '<label class="field"><span>الواجب (اختياري)</span><textarea data-hw placeholder="مثال: اكتب الآيات ٣ مرات، أو اسمعها ٥ مرات">' + UI.esc(newA ? newA.homework : '') + '</textarea></label>' +
    '<button class="btn block" data-save>' + (newA ? 'أضف تكليف تاني' : 'حدد الحفظ') + '</button>' +
    (todays.length ? '<div class="hint" style="margin-top:10px">تكليفات النهارده: ' + todays.map(a => C.surahName(a.from.s) + ' ' + C.arNum(a.from.a) + '—' + C.arNum(a.to.a)).join(' • ') + '</div>' : '') +
    '</div>' +
    '<div class="card"><h2>خطة المراجعة</h2><p class="sub">المراجعة بتتوزع تلقائيًا: بعد يوم، ٣ أيام، أسبوع، أسبوعين، شهر، شهرين. لو التسميع ضعيف بترجع تاني من الأول.</p>' +
    '<div data-sum style="margin-top:10px"></div></div>';

  const upd = () => {
    const fs = Number(body.querySelector('[data-fs]').value);
    const fa = Number(body.querySelector('[data-fa]').value) || 1;
    const ta = Number(body.querySelector('[data-ta]').value) || 1;
    const n = C.rangeAyahs({ s: fs, a: fa }, { s: fs, a: ta }).length;
    body.querySelector('[data-count]').textContent = C.arNum(n) || '٠';
  };
  body.querySelectorAll('[data-fs],[data-fa],[data-ta]').forEach(i => i.addEventListener('input', upd));
  upd();

  body.querySelector('[data-child]').addEventListener('change', e => {
    C.S.session.planChild = e.target.value;
    sessionStorage.setItem('noor-session', JSON.stringify(C.S.session));
    UI.renderRoute();
  });

  const due = await C.dueReview(sel.id, today);
  body.querySelector('[data-sum]').innerHTML = due.length
    ? '<p>عند ' + UI.esc(sel.name) + ' <b>' + C.arNum(due.length) + '</b> آية مستحقة للمراجعة النهارده.</p>'
    : '<p class="hint">مفيش مراجعة مستحقة النهارده.</p>';

  body.querySelector('[data-save]').addEventListener('click', async () => {
    const fs = Number(body.querySelector('[data-fs]').value);
    const fa = Number(body.querySelector('[data-fa]').value) || 1;
    const ta = Number(body.querySelector('[data-ta]').value) || 1;
    if (ta < fa) return UI.toast('آخر آية لازم تكون بعد أول آية');
    if (ta > C.ayahCount(fs)) return UI.toast('السورة فيها ' + C.ayahCount(fs) + ' آية بس');
    const rc = Number(body.querySelector('[data-rc]').value) || 10;
    const hw = body.querySelector('[data-hw]').value.trim();
    await C.assignNewHifz(sel, { s: fs, a: fa }, { s: fs, a: ta }, { reviewCount: rc, homework: hw, date: today, assignedBy: 'teacher', scope: 'child' });
    UI.toast('تم تحديد حفظ ' + C.surahName(fs) + ' ' + C.arNum(fa) + '—' + C.arNum(ta));
    UI.renderRoute();
  });
}

async function teacherTasmee(body) {
  const kids = C.S.children;
  if (!kids.length) { body.innerHTML = '<div class="empty"><div class="big">' + UI.icon('user') + '</div><h2>ضيف طفل الأول</h2></div>'; return; }
  const today = C.today();
  const sel = C.child(C.S.session.tasmeeChild) || kids[0];
  const assigns = await C.assignmentsFor(sel.id, today);
  const newA = assigns.find(a => a.type === 'new');
  const evals = await C.evalsFor(sel.id);

  body.innerHTML =
    '<div class="card">' +
    '<label class="field"><span>الطفل</span><select class="input" data-child>' + kids.map(k => '<option value="' + k.id + '"' + (k.id === sel.id ? ' selected' : '') + '>' + UI.esc(k.name) + '</option>').join('') + '</select></label>' +
    '<p class="sub">' + (newA ? 'حفظ النهارده: ' + C.surahName(newA.from.s) + ' ' + C.arNum(newA.from.a) + '—' + C.arNum(newA.to.a) : 'مفيش حفظ محدد النهارده') + '</p>' +
    '<h2 style="margin-top:14px">تقييم التسميع</h2>' +
    '<div class="btn-row" style="margin:10px 0">' +
    Object.entries(C.GRADES).map(([k, g]) => '<button class="btn ghost" data-grade="' + k + '">' + g.label + '</button>').join('') +
    '</div>' +
    '<label class="field"><span>ملاحظة (اختياري)</span><textarea data-note placeholder="مثال: متوتر في أول الآية، محتاج يسمعها تاني"></textarea></label>' +
    '</div>' +
    '<div class="card"><h2>آخر التقييمات</h2>' +
    (evals.length ? '<div class="table-wrap"><table><tr><th>التاريخ</th><th>التقييم</th><th>ملاحظة</th></tr>' +
      evals.slice(0, 12).map(e => '<tr><td>' + C.prettyDate(e.date) + '</td><td>' + C.GRADES[e.grade].label + '</td><td>' + UI.esc(e.note || '—') + '</td></tr>').join('') +
      '</table></div>' : '<p class="hint">لسه مفيش تقييمات.</p>') +
    '</div>';

  body.querySelector('[data-child]').addEventListener('change', e => {
    C.S.session.tasmeeChild = e.target.value;
    sessionStorage.setItem('noor-session', JSON.stringify(C.S.session));
    UI.renderRoute();
  });

  body.querySelectorAll('[data-grade]').forEach(b => b.addEventListener('click', async () => {
    const grade = b.dataset.grade;
    const note = body.querySelector('[data-note]').value.trim();
    const ok = await UI.confirmDialog('تسجيل التقييم', 'هيتسجل لـ ' + sel.name + ': ' + C.GRADES[grade].label, 'سجّل');
    if (!ok) return;
    await C.addEval(sel.id, grade, note, today);
    if (grade === 'needs' && newA) await C.weakenRange(sel.id, newA.from, newA.to, today);
    UI.toast('اتسجل التقييم، واتضافت النقاط');
    UI.renderRoute();
  }));
}

async function teacherFollow(body) {
  const today = C.today();
  const kids = C.S.children;
  if (!kids.length) { body.innerHTML = '<div class="empty"><div class="big">' + UI.icon('user') + '</div><h2>ضيف طفل الأول</h2></div>'; return; }
  const rows = [];
  for (const c of kids) {
    const ck = await C.getCheckin(c.id, today);
    const conf = await C.confirmFor(c.id, today);
    const ev = (await C.evalsFor(c.id)).find(e => e.date === today);
    const due = await C.dueReview(c.id, today);
    rows.push({ c, ck, conf, ev, due: due.length });
  }
  const yn = v => v ? '<span class="ok">✓</span>' : '<span class="no">✕</span>';
  body.innerHTML =
    '<div class="card"><h2>متابعة ' + C.prettyDate(today) + '</h2><p class="sub">المشرف هو اللي بيأكد الواجب والتسميع. إنت هنا بتشوف الصورة كلها.</p>' +
    '<div class="table-wrap" style="margin-top:12px"><table><tr><th>الطفل</th><th>حفظ جديد</th><th>مراجعة</th><th>واجب</th><th>تأكيد المشرف</th><th>تسميع</th><th>النقاط</th></tr>' +
    rows.map(r => '<tr><td>' + UI.esc(r.c.name) + '</td>' +
      '<td>' + yn(r.ck.newDone) + '</td><td>' + yn(r.ck.reviewDone) + '</td><td>' + yn(r.ck.homeworkDone) + '</td>' +
      '<td>' + (r.conf ? (r.conf.homeworkStatus === 'confirmed' ? '<span class="ok">مؤكد</span>' : r.conf.homeworkStatus === 'rejected' ? '<span class="no">مرفوض</span>' : 'منتظر') : '—') + '</td>' +
      '<td>' + (r.ev ? C.GRADES[r.ev.grade].label : '—') + '</td>' +
      '<td>' + C.arNum(r.c.points || 0) + '</td></tr>').join('') +
    '</table></div></div>';
}

/* ================= supervisor ================= */
export async function supervisorScreen(r) {
  if (C.S.session.role !== 'supervisor') return gate('supervisor', 'حساب المشرف', 'هنا بتأكد إن الطفل عمل التسميع والواجب فعلًا.');
  const today = C.today();
  const kids = C.S.children;
  const rows = [];
  for (const c of kids) {
    const ck = await C.getCheckin(c.id, today);
    const conf = await C.confirmFor(c.id, today);
    const ev = (await C.evalsFor(c.id)).find(e => e.date === today);
    rows.push({ c, ck, conf, ev });
  }
  app.innerHTML = UI.topbar({ title: 'حساب المشرف', back: true, actions: ['<button class="icon-btn" data-out title="خروج">' + UI.icon('out') + '</button>'] }) +
    '<div class="wrap">' +
    '<div class="card"><h2>تأكيد ' + C.prettyDate(today) + '</h2><p class="sub">راجع اللي كل طفل قال إنه عمله، وأكّد أو ارفض بملاحظة.</p></div>' +
    (kids.length ? rows.map(r => {
      const hw = r.ck.homeworkDone;
      const ts = !!r.ev;
      const hwStatus = r.conf ? r.conf.homeworkStatus : (hw ? 'pending' : 'none');
      const tsStatus = r.conf ? r.conf.tasmeeStatus : (ts ? 'pending' : 'none');
      return '<div class="card"><div style="display:flex;gap:12px;align-items:center">' +
        '<div class="avatar sm">' + avatarSvg(r.c.avatar, r.c.color, 34) + '</div><div style="flex:1"><b>' + UI.esc(r.c.name) + '</b></div>' +
        '<span class="pill ' + (hwStatus === 'confirmed' && tsStatus === 'confirmed' ? 'green' : 'gray') + '">' + (hwStatus === 'confirmed' && tsStatus === 'confirmed' ? 'مؤكد' : 'محتاج مراجعة') + '</span></div>' +
        '<div style="margin-top:12px" class="row">' +
        '<div style="background:var(--bg2);border-radius:14px;padding:12px">' +
        '<div><b>الواجب:</b> ' + (hw ? 'الطفل قال إنه خلصه' : 'لسه معملوش') + '</div>' +
        '<div class="hint">الحالة: ' + statusLabel(hwStatus) + '</div>' +
        (hw && hwStatus !== 'confirmed' ? '<div class="btn-row" style="margin-top:8px"><button class="btn sm" data-c="' + r.c.id + '|homework|confirmed">تأكيد</button><button class="btn sm coral" data-c="' + r.c.id + '|homework|rejected">رفض</button></div>' : '') +
        '</div>' +
        '<div style="background:var(--bg2);border-radius:14px;padding:12px">' +
        '<div><b>التسميع:</b> ' + (ts ? 'المعلم قيّمه: ' + C.GRADES[r.ev.grade].label : 'لسه متقيّمش') + '</div>' +
        '<div class="hint">الحالة: ' + statusLabel(tsStatus) + '</div>' +
        (ts && tsStatus !== 'confirmed' ? '<div class="btn-row" style="margin-top:8px"><button class="btn sm" data-c="' + r.c.id + '|tasmee|confirmed">تأكيد</button><button class="btn sm coral" data-c="' + r.c.id + '|tasmee|rejected">رفض</button></div>' : '') +
        '</div>' +
        '</div></div>';
    }).join('') : '<div class="empty"><div class="big">' + UI.icon('user') + '</div><h2>مفيش أطفال لسه</h2></div>') +
    '</div>';

  app.querySelector('[data-out]').addEventListener('click', () => {
    setSession({ role: 'guest', childId: null });
    location.hash = '#/';
  });
  app.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', async () => {
    const [childId, field, status] = b.dataset.c.split('|');
    const note = await noteDialog(status === 'confirmed' ? 'ملاحظة التأكيد (اختياري)' : 'سبب الرفض');
    if (note === null) return;
    await C.setConfirm(childId, today, field, status, note);
    UI.toast(status === 'confirmed' ? 'اتأكد ✓' : 'اترفض');
    UI.renderRoute();
  }));
}

function statusLabel(s) {
  return s === 'confirmed' ? '<span class="ok">مؤكد</span>' : s === 'rejected' ? '<span class="no">مرفوض</span>' : s === 'pending' ? 'منتظر التأكيد' : '—';
}

function noteDialog(title) {
  return new Promise(res => {
    const m = UI.modal({
      title,
      body: '<textarea data-n placeholder="اكتب هنا…"></textarea>',
      buttons: [
        { label: 'إلغاء', cls: 'ghost', onClick: c => { c(); res(null); } },
        { label: 'حفظ', cls: '', onClick: (c, root) => { const v = root.querySelector('[data-n]').value.trim(); c(); res(v); } }
      ]
    });
    m.root.querySelector('[data-n]').focus();
  });
}

/* ================= settings ================= */
export async function settingsScreen(r) {
  const role = C.S.session.role;
  if (role !== 'teacher' && role !== 'supervisor') return gate('teacher', 'الإعدادات', 'الإعدادات محتاجة كلمة سر المعلم.');
  const s = C.S.settings;
  app.innerHTML = UI.topbar({ title: 'الإعدادات', back: true }) +
    '<div class="wrap narrow">' +
    '<div class="card"><h2>الداشبورد</h2><p class="sub">إزاي يظهر ترتيب الأطفال؟</p>' +
    '<div class="tabs" style="margin-top:10px">' +
    ['numbers:بالأرقام', 'grades:بالتقييم', 'hidden:من غير ترتيب'].map(x => {
      const [k, l] = x.split(':');
      return '<button class="tab ' + (s.leaderboard === k ? 'active' : '') + '" data-lb="' + k + '">' + l + '</button>';
    }).join('') + '</div></div>' +
    '<div class="card"><h2>صوت التلاوة</h2><p class="sub">المرتل أخف على النت وأصغر في الحجم. المعلم فيه وقفات للتعليم.</p>' +
    '<div class="btn-row" style="margin-top:10px">' +
    Object.entries(AUDIO.EDITIONS).map(([k, v]) => '<button class="btn ' + (AUDIO.getEdition() === k ? '' : 'ghost') + '" data-ed="' + k + '">' + v.label + '</button>').join('') +
    '</div></div>' +
    '<div class="card"><h2>الوضع الليلي</h2>' +
    '<button class="btn ghost" data-dark>' + (s.dark ? 'إيقاف الوضع الليلي' : 'تشغيل الوضع الليلي') + '</button></div>' +
    '<div class="card"><h2>كلمات السر</h2>' +
    '<div class="row"><button class="btn ghost" data-pw="teacher">تغيير كلمة سر المعلم</button><button class="btn ghost" data-pw="supervisor">تغيير كلمة سر المشرف</button></div></div>' +
    '<div class="card"><h2>النسخ الاحتياطي</h2><p class="sub">كل البيانات على الجهاز ده. خد نسخة قبل أي تحديث.</p>' +
    '<div class="btn-row" style="margin-top:10px">' +
    '<button class="btn" data-export>' + UI.icon('download') + ' تصدير نسخة (JSON)</button>' +
    '<button class="btn ghost" data-import>استيراد نسخة</button>' +
    '<button class="btn ghost" data-csv>' + UI.icon('chart') + ' تصدير جدول (CSV)</button>' +
    '</div><input type="file" accept=".json" data-file hidden></div>' +
    '</div>';

  app.querySelectorAll('[data-lb]').forEach(b => b.addEventListener('click', async () => {
    await C.saveSettings({ leaderboard: b.dataset.lb });
    UI.toast('تم');
    UI.renderRoute();
  }));
  app.querySelectorAll('[data-ed]').forEach(b => b.addEventListener('click', async () => {
    AUDIO.setEdition(b.dataset.ed);
    await C.saveSettings({ audioEdition: b.dataset.ed });
    UI.toast('اتغيّر صوت التلاوة');
    UI.renderRoute();
  }));
  app.querySelector('[data-dark]').addEventListener('click', async () => {
    await C.saveSettings({ dark: !s.dark });
    document.body.classList.toggle('dark', !s.dark);
    UI.renderRoute();
  });
  app.querySelectorAll('[data-pw]').forEach(b => b.addEventListener('click', () => changePass(b.dataset.pw)));
  app.querySelector('[data-export]').addEventListener('click', exportJSON);
  app.querySelector('[data-import]').addEventListener('click', () => app.querySelector('[data-file]').click());
  app.querySelector('[data-file]').addEventListener('change', importJSON);
  app.querySelector('[data-csv]').addEventListener('click', exportCSV);
}

function changePass(role) {
  const m = UI.modal({
    title: role === 'teacher' ? 'كلمة سر المعلم' : 'كلمة سر المشرف',
    body: '<label class="field"><span>كلمة السر الحالية</span><input class="input" type="password" data-old></label>' +
      '<label class="field"><span>الجديدة</span><input class="input" type="password" data-new></label>' +
      '<label class="field"><span>تأكيد الجديدة</span><input class="input" type="password" data-new2></label>' +
      '<p class="hint" data-err style="color:#c0392b"></p>',
    buttons: [
      { label: 'إلغاء', cls: 'ghost' },
      { label: 'احفظ', cls: '', onClick: async (close, root) => {
        const oldp = root.querySelector('[data-old]').value;
        const np = root.querySelector('[data-new]').value;
        const np2 = root.querySelector('[data-new2]').value;
        const err = root.querySelector('[data-err]');
        if (!(await C.checkPass(role, oldp))) return err.textContent = 'كلمة السر الحالية غلط';
        if (np.length < 6) return err.textContent = 'الجديدة ٦ حروف على الأقل';
        if (np !== np2) return err.textContent = 'التأكيد مش مطابق';
        await C.setPass(role, np);
        close();
        UI.toast('اتغيرت كلمة السر');
      } }
    ]
  });
}

async function exportJSON() {
  const data = { app: 'noor', version: 1, exportedAt: new Date().toISOString(), settings: C.S.settings };
  for (const st of ['children', 'assignments', 'review', 'checkins', 'evals', 'confirms', 'marks', 'points']) {
    data[st] = await db.all(st);
  }
  download('noor-backup-' + C.today() + '.json', JSON.stringify(data, null, 1), 'application/json');
  UI.toast('اتعملت النسخة');
}

async function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const ok = await UI.confirmDialog('استيراد نسخة', 'هيتم دمج بيانات النسخة مع البيانات الحالية. الأطفال اللي بنفس الاسم هيتضافوا كأطفال جدد.', 'استورد');
  if (!ok) return;
  try {
    const data = JSON.parse(await file.text());
    for (const st of ['children', 'assignments', 'review', 'checkins', 'evals', 'confirms', 'marks', 'points']) {
      if (Array.isArray(data[st])) {
        for (const row of data[st]) {
          if (st === 'children' && C.S.children.some(c => c.id === row.id)) row.id = row.id + '-imp' + Math.random().toString(36).slice(2, 6);
          await db.put(st, row);
        }
      }
    }
    await C.loadChildren();
    UI.toast('تم الاستيراد');
    UI.renderRoute();
  } catch (err) {
    UI.toast('الملف مش صالح');
  }
}

async function exportCSV() {
  const rows = [['الطفل', 'السن', 'النقاط', 'حفظ جديد', 'مراجعة', 'واجب', 'تقييم اليوم']];
  const today = C.today();
  for (const c of C.S.children) {
    const ck = await C.getCheckin(c.id, today);
    const ev = (await C.evalsFor(c.id)).find(x => x.date === today);
    rows.push([c.name, c.age, c.points || 0, ck.newDone ? 'نعم' : 'لا', ck.reviewDone ? 'نعم' : 'لا', ck.homeworkDone ? 'نعم' : 'لا', ev ? C.GRADES[ev.grade].label : '—']);
  }
  const csv = '\ufeff' + rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n');
  download('noor-report-' + today + '.csv', csv, 'text/csv;charset=utf-8');
  UI.toast('اتعمل التقرير');
}

function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
