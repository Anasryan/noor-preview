import * as C from './core.js';
import { db } from './db.js';
import * as UI from './ui.js';
import * as AUDIO from './audio.js';
import { avatarSvg, KIDS } from './avatars.js';

const KID_LABEL = { kc01: 'بنت', kc07: 'ولد', kc09: 'ولد', kc10: 'بنت', kc12: 'بنت', kb01: 'ولد' };
import * as W from './wird.js';
import * as V from './voice.js';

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
  const today = C.today();
  const kids = C.S.children;

  const rows = [];
  for (const c of kids) {
    const ck = await C.getCheckin(c.id, today);
    const conf = await C.confirmFor(c.id, today);
    const ev = (await C.evalsFor(c.id)).find(e => e.date === today);
    const assigns = await C.assignmentsFor(c.id, today);
    const newA = assigns.filter(a => a.type === 'new').slice(-1)[0] || null;
    rows.push({ c, ck, conf, ev, newA, done: [ck.newDone, ck.reviewDone, ck.homeworkDone].filter(Boolean).length });
  }
  const late = rows.filter(r => r.done < 3);
  const needGrade = rows.filter(r => !r.ev && r.ck.newDone);

  app.innerHTML = UI.topbar({
    title: 'حساب المعلم',
    back: true,
    actions: ['<button class="icon-btn" data-out title="خروج">' + UI.icon('out') + '</button>']
  }) +
  '<div class="wrap">' +
  '<div class="card">' +
  '<div style="display:flex;align-items:center;gap:10px">' +
  '<h2 style="flex:1;margin:0">النهارده ' + C.prettyDate(today) + '</h2>' +
  '<button class="btn" data-add>' + UI.icon('plus') + ' طفل</button>' +
  '</div>' +
  '<p class="sub" style="margin-top:8px">' + (kids.length ? C.num(rows.length - late.length) + ' من ' + C.num(rows.length) + ' خلّصوا' + (needGrade.length ? ' • ' + C.num(needGrade.length) + ' مستنيين تسميع' : '') : 'ضيف أول طفل عشان تبدأ') + '</p>' +
  (late.length ? '<p class="hint" style="margin-top:6px">لسه: ' + late.map(r => UI.esc(r.c.name)).join('، ') + '</p>' : '') +
  '</div>' +
  (kids.length ? '<div style="margin-top:14px">' + rows.map(r =>
    '<div class="card" style="margin-bottom:10px">' +
    '<div style="display:flex;align-items:center;gap:12px">' +
    '<div class="avatar sm">' + avatarSvg(r.c.avatar, r.c.color, 44, r.c.name) + '</div>' +
    '<div style="flex:1;min-width:0">' +
    '<div style="font-weight:800;font-size:18px">' + UI.esc(r.c.name) + '</div>' +
    '<div class="hint">' + (r.newA ? C.surahName(r.newA.from.s) + ' ' + C.num(r.newA.from.a) + '—' + C.num(r.newA.to.a) : 'مفيش حفظ محدد') + (r.ev ? ' • ' + C.GRADES[r.ev.grade].label : '') + '</div>' +
    '</div>' +
    '<span class="chip ' + (r.done === 3 ? 'on' : '') + '">' + C.num(r.done) + '/' + C.num(3) + '</span>' +
    '</div>' +
    '<div class="btn-row" style="margin-top:10px">' +
    '<button class="btn sm" data-plan="' + r.c.id + '">حدد الحفظ</button>' +
    '<button class="btn sm sky" data-grade="' + r.c.id + '">سمّع</button>' +
    '<button class="btn sm ghost" data-more="' + r.c.id + '">⋯</button>' +
    '</div>' +
    '</div>').join('') + '</div>' : '') +
  '</div>';

  app.querySelector('[data-out]').addEventListener('click', () => {
    setSession({ role: 'guest', childId: null });
    location.hash = '#/';
  });
  const addBtn = app.querySelector('[data-add]');
  if (addBtn) addBtn.addEventListener('click', () => childForm(null));
  app.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => planSheet(C.child(b.dataset.plan), today)));
  app.querySelectorAll('[data-grade]').forEach(b => b.addEventListener('click', () => gradeSheet(C.child(b.dataset.grade), today)));
  app.querySelectorAll('[data-more]').forEach(b => b.addEventListener('click', () => moreSheet(C.child(b.dataset.more), today)));
}

function planSheet(c, today) {
  const m = UI.modal({
    title: 'ورد ' + c.name,
    body:
      '<label class="field"><span>الصفحة الجديدة</span><input class="input" type="number" min="1" max="604" data-page placeholder="مثال: ٥٨"></label>' +
      '<label class="field"><span>ومراجعة كام صفحة وراها</span><input class="input" type="number" min="0" max="20" value="0" data-rc></label>' +
      '<label class="field"><span>واجب (اختياري)</span><input class="input" data-note placeholder="مثال: اسمعها 3 مرات"></label>' +
      '<p class="hint" style="margin-top:6px">التلميذ بيعلم على اللي عمله. اللي مايعملوش بيتنقل لوحده لبكرة.</p>',
    buttons: [
      { label: 'إلغاء', cls: 'ghost' },
      { label: 'حدد', cls: 'primary', onClick: async (close) => {
        const page = Number(m.root.querySelector('[data-page]').value) || 0;
        const rc = Number(m.root.querySelector('[data-rc]').value) || 0;
        const note = m.root.querySelector('[data-note]').value.trim();
        if (!page && !note) return UI.toast('اكتب صفحة أو واجب');
        if (page > 604) return UI.toast('المصحف ٦٠٤ صفحة');
        const made = await W.setDay(c.id, today, { page, reviewCount: rc, note, by: 'teacher' });
        close();
        UI.toast('اتحدد: ' + C.num(made.length) + ' حاجة النهارده');
        UI.renderRoute();
      } }
    ]
  });
}

function gradeSheet(c, today) {
  const m = UI.modal({
    title: 'تسميع ' + c.name,
    body: '<div class="btn-row" style="flex-wrap:wrap">' +
      Object.entries(C.GRADES).map(([k, g]) => '<button class="btn ghost" data-g="' + k + '">' + g.label + '</button>').join('') +
      '</div><label class="field" style="margin-top:10px"><span>ملاحظة (اختياري)</span><input class="input" data-note></label>',
    buttons: [{ label: 'إلغاء', cls: 'ghost' }]
  });
  m.root.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', async () => {
    const grade = b.dataset.g;
    const note = m.root.querySelector('[data-note]').value.trim();
    const assigns = await C.assignmentsFor(c.id, today);
    const newA = assigns.find(a => a.type === 'new');
    await C.addEval(c.id, grade, note, today);
    if (grade === 'needs' && newA) await C.weakenRange(c.id, newA.from, newA.to, today);
    m.close();
    UI.toast('اتسجل: ' + C.GRADES[grade].label);
    UI.renderRoute();
  }));
}

function moreSheet(c, today) {
  const m = UI.modal({
    title: c.name,
    body: '<div class="btn-row" style="flex-wrap:wrap">' +
      '<button class="btn ghost" data-edit>تعديل البيانات</button>' +
      '<button class="btn ghost" data-open>افتح حسابه</button>' +
      '<button class="btn coral" data-del>حذف</button>' +
      '</div>',
    buttons: [{ label: 'إغلاق', cls: 'ghost' }]
  });
  m.root.querySelector('[data-edit]').addEventListener('click', () => { m.close(); childForm(c); });
  m.root.querySelector('[data-open]').addEventListener('click', () => { location.hash = '#/child/' + c.id; });
  m.root.querySelector('[data-del]').addEventListener('click', async () => {
    m.close();
    const ok = await UI.confirmDialog('حذف ' + c.name + '؟', 'هيتحذف البروفايل وكل الحفظ والتقييمات بتاعته. مش هينفع نرجّعها.', 'احذف');
    if (!ok) return;
    await C.deleteChild(c.id);
    UI.toast('اتحذف');
    UI.renderRoute();
  });
}

function childForm(c) {
  const isNew = !c;
  const cur = c || { name: '', age: 8, avatar: '', color: C.COLORS[0], pos: { s: 1, a: 1 } };
  const letter = (cur.name || 'ن').trim().replace(/^(ال)/, '').charAt(0) || 'ن';
  const m = UI.modal({
    title: isNew ? 'طفل جديد' : 'تعديل ' + cur.name,
    wide: true,
    body:
      '<div class="form-sec">' +
        '<label class="field"><span>الاسم</span><input class="input" data-name value="' + UI.esc(cur.name) + '" placeholder="اسم الطفل"></label>' +
        '<div class="row">' +
          '<label class="field"><span>السن</span><input class="input" type="number" min="4" max="16" data-age value="' + cur.age + '"></label>' +
          '<div class="field"><span>الطفل</span><div class="tabs" data-gender>' +
          ['boy:ولد', 'girl:بنت'].map(x => { const [kk, ll] = x.split(':'); return '<button type="button" class="tab ' + ((cur.gender || 'boy') === kk ? 'active' : '') + '" data-g="' + kk + '">' + ll + '</button>'; }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="field"><span>لون البطاقة</span><div class="swatches" data-color>' + C.COLORS.map(x => '<button type="button" class="sw' + (x === cur.color ? ' sel' : '') + '" data-c="' + x + '" style="background:' + x + '" aria-label="لون البطاقة"></button>').join('') + '</div></div>' +
      '</div>' +
      '<div class="form-sec">' +
        '<div class="field"><span>الشكل</span><div class="pick" data-av>' +
        '<button type="button" data-a="" class="' + (!cur.avatar ? 'sel' : '') + '">' +
        '<span class="av-letter" style="width:100%;aspect-ratio:1;background:' + UI.esc(cur.color) + ';font-size:22px" data-letter>' + UI.esc(letter) + '</span>' +
        '<em>حرف الاسم</em></button>' +
        KIDS.map(k => '<button type="button" data-a="' + k + '" class="' + (k === cur.avatar ? 'sel' : '') + '">' + avatarSvg(k, cur.color, 120) + '<em>' + KID_LABEL[k] + '</em></button>').join('') +
        '</div><p class="hint">' + C.num(KIDS.length) + ' شخصيات جاهزة والباقي بينزل ورا بعضه. اللي من غير صورة بيظهر بأول حرف من اسمه بلون بطاقته.</p></div>' +
      '</div>' +
      (isNew ? '<div class="form-sec">' +
        '<div class="row">' +
        '<label class="field"><span>واقف عند سورة</span>' + surahSelect('fs', cur.pos.s) + '</label>' +
        '<label class="field"><span>آية</span>' + ayahInput('fa', cur.pos.a) + '</label>' +
        '</div><p class="hint">دي نقطة البداية في الحفظ، وتقدر تغيّرها بعدين من الحفظ والواجب.</p></div>' : ''),
    buttons: [
      { label: 'إلغاء', cls: 'ghost' },
      { label: isNew ? 'أضف' : 'احفظ', cls: '', onClick: async (close, root) => {
        const name = root.querySelector('[data-name]').value.trim();
        if (!name) return UI.toast('اكتب الاسم');
        const avatar = root.querySelector('[data-av] .sel')?.getAttribute('data-a') ?? '';
        const age = Number(root.querySelector('[data-age]').value) || 8;
        const color = root.querySelector('[data-color] .sw.sel')?.dataset.c || C.COLORS[0];
        const gender = root.querySelector('[data-gender] .active')?.dataset.g || 'boy';
        if (isNew) {
          const from = { s: Number(root.querySelector('[data-fs]').value), a: Number(root.querySelector('[data-fa]').value) || 1 };
          await C.createChild({ name, avatar, age, color, from, to: from, gender });
        } else {
          const fresh = C.child(cur.id);
          Object.assign(fresh, { name, avatar, age, color, gender });
          await C.saveChild(fresh);
        }
        close();
        UI.toast(isNew ? 'تمت الإضافة' : 'تم الحفظ');
        UI.renderRoute();
      } }
    ]
  });
  m.root.querySelectorAll('[data-gender] .tab').forEach(b => b.addEventListener('click', () => {
    m.root.querySelectorAll('[data-gender] .tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
  }));
  m.root.querySelectorAll('[data-av] button').forEach(b => b.addEventListener('click', () => {
    m.root.querySelectorAll('[data-av] button').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel');
  }));
  const nameEl = m.root.querySelector('[data-name]');
  const letterEl = m.root.querySelector('[data-letter]');
  m.root.querySelectorAll('[data-color] .sw').forEach(b => b.addEventListener('click', () => {
    m.root.querySelectorAll('[data-color] .sw').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel');
    if (letterEl) letterEl.style.background = b.dataset.c;
  }));
  if (nameEl && letterEl) nameEl.addEventListener('input', () => {
    const t = nameEl.value.trim().replace(/^(ال)/, '');
    letterEl.textContent = t ? t.charAt(0) : 'ن';
  });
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
        '<div class="avatar sm">' + avatarSvg(r.c.avatar, r.c.color, 34, r.c.name) + '</div><div style="flex:1"><b>' + UI.esc(r.c.name) + '</b></div>' +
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
    '<div class="card"><h2>صوت التشجيع</h2>' +
    '<p class="sub" data-voice-status>بنتأكد من صوت الجهاز…</p>' +
    '<div class="btn-row" style="margin-top:10px"><button class="btn ghost" data-voicetest>اسمع تجربة</button></div>' +
    '<p class="hint" style="margin-top:8px">لو التجربة ما طلعتش صوت، الجهاز محتاج يحمّل اللغة العربية: الإعدادات ← إمكانية الوصول ← تحويل النص لكلام ← تثبيت بيانات الصوت ← العربية. الطفل بيشوف الثناء مكتوب وبيسمع النغمة في كل الأحوال، والصوت زيادة.</p></div>' +
    '<div class="card"><h2>الوضع الليلي</h2>' +
    '<button class="btn ghost" data-dark>' + (s.dark ? 'إيقاف الوضع الليلي' : 'تشغيل الوضع الليلي') + '</button></div>' +
    '<div class="card"><h2>كلمات السر</h2>' +
    '<div class="btn-stack"><button class="btn ghost" data-pw="teacher">تغيير كلمة سر المعلم</button><button class="btn ghost" data-pw="supervisor">تغيير كلمة سر المشرف</button></div></div>' +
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
  const vstat = app.querySelector('[data-voice-status]');
  if (vstat) {
    const paint = () => {
      const st = V.status();
      vstat.textContent = st.ok
        ? 'صوت عربي موجود على الجهاز (' + st.name + '). الكلام بيطلع من الجهاز نفسه، مفيش أي تحميل في التطبيق.'
        : 'مفيش صوت عربي متسطّب على الجهاز ده، فالطفل مش هيسمع الكلام، بس هيشوف الثناء مكتوب ويسمع النغمة.';
    };
    paint();
    V.waitForVoice(1800).then(paint);
  }
  const vtest = app.querySelector('[data-voicetest]');
  if (vtest) vtest.addEventListener('click', async () => {
    const ok = await V.speak('thanks');
    UI.toast(ok ? 'اتكلم' : 'مفيش صوت عربي على الجهاز — حمّل بيانات الصوت من إعدادات أندرويد');
  });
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
  // اسم بيبدأ بـ = أو + أو - أو @ بيتفسّر كمعادلة لما الجدول يتفتح في إكسل،
  // فبنحطه كنص: بنسبق الخلية بفاصلة عليا.
  const cell = x => {
    let v = String(x == null ? '' : x);
    if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  };
  const csv = '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\n');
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
