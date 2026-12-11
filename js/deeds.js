import * as C from './core.js';
import { db, uid } from './db.js';
import * as UI from './ui.js';

const app = document.getElementById('app');

export const DEED_KINDS = {
  sunnah: { label: 'سنة', hint: 'حاجة عملها النبي ﷺ' },
  hasanah: { label: 'عمل حلو', hint: 'حاجة حلوة عملتها' },
  tasbeeh: { label: 'تسبيح', hint: 'سبّحت كام مرة' }
};

export const SUNAN = [
  'سلّمت على أهلك أول ما دخلت',
  'قلت «بسم الله» قبل ما آكل',
  'أكلت بإيدي اليمين',
  'شربت وأنا قاعد',
  'قلت «الحمد لله» بعد الأكل',
  'استنشقت الميّة في الوضوء',
  'بدأت برجلي اليمين في الوضوء',
  'سلّمت على أصحابي',
  'زرت حد من أهلي',
  'ساعدت ماما في البيت',
  'قلت «سبحان الله وبحمده» ١٠ مرات',
  'صليت السنة قبل الفجر',
  'قرأت آية قبل ما أنام',
  'نمّت على شقّي اليمين',
  'ابتسمت في وش أخويا',
  'قلت «الحمد لله» لما حاجة عجبتني',
  'استعذت بالله لما اتضايقت',
  'دعيت لأبويا وأمي'
];

export const DHIKR = [
  { id: 'subhan', text: 'سُبْحَانَ اللَّهِ', target: 33 },
  { id: 'hamd', text: 'الْحَمْدُ لِلَّهِ', target: 33 },
  { id: 'akbar', text: 'اللَّهُ أَكْبَرُ', target: 34 },
  { id: 'tahlil', text: 'لَا إِلَهَ إِلَّا اللَّهُ', target: 100 },
  { id: 'istighfar', text: 'أَسْتَغْفِرُ اللَّهَ', target: 100 }
];

export async function addDeed(childId, kind, ref, count = 1, date) {
  const d = date || C.today();
  const rec = { id: uid('deed'), childId, date: d, kind, ref: ref || '', count, ts: Date.now() };
  await db.put('deeds', rec);
  return rec;
}
export async function deedsFor(childId, date) {
  const d = date || C.today();
  return (await db.all('deeds')).filter(x => x.childId === childId && x.date === d);
}
export async function deedsCount(childId, kind, date) {
  const rows = await deedsFor(childId, date);
  return rows.filter(r => r.kind === kind).reduce((a, b) => a + (b.count || 1), 0);
}

/* Tasbeeh counter, kept per child so a shared tablet never mixes two children's counts */
export async function getTasbeeh(childId, dhikrId) {
  const rec = await db.get('kv', 'tasbeeh|' + childId + '|' + dhikrId + '|' + C.today());
  return rec ? rec.count : 0;
}
export async function setTasbeeh(childId, dhikrId, count) {
  const k = 'tasbeeh|' + childId + '|' + dhikrId + '|' + C.today();
  await db.put('kv', { k, childId, dhikrId, date: C.today(), count });
  return count;
}


/* ---- private notes: no count, no total, cleared by the child or by time ---- */
const PRIVATE_DAYS = 7;

export async function privateNotes(childId) {
  const cutoff = C.addDays(C.today(), -PRIVATE_DAYS);
  const rows = (await db.all('private')).filter(r => r.childId === childId);
  for (const r of rows) {
    if (r.date < cutoff) await db.del('private', r.id);
  }
  return rows.filter(r => r.date >= cutoff).sort((a, b) => b.ts - a.ts);
}
export async function addPrivateNote(childId, text) {
  const rec = { id: uid('pv'), childId, date: C.today(), text, ts: Date.now() };
  await db.put('private', rec);
  return rec;
}
export async function deletePrivateNote(id) { await db.del('private', id); }

async function renderPrivate(host, c) {
  const notes = await privateNotes(c.id);
  host.innerHTML =
    '<h2 class="section-title">حاجة لنفسك</h2>' +
    '<div class="card">' +
    '<p class="sub">حاجة نفسك متعملهاش تاني؟ اكتبها لنفسك، ومحدش هيشوفها غيرك.</p>' +
    (notes.length ? '<div style="margin-top:12px">' + notes.map(n =>
      '<div class="plan-item" style="align-items:flex-start"><div class="plan-body"><div class="plan-title" style="font-weight:600;font-size:16px">' + UI.esc(n.text) + '</div>' +
      '<div class="plan-note">' + C.prettyDate(n.date) + '</div></div>' +
      '<button class="btn sm ghost" data-delnote="' + n.id + '">امسحها</button></div>').join('') + '</div>' : '') +
    '<div class="row" style="margin-top:12px"><input class="input" data-pnote placeholder="اكتبها هنا"></div>' +
    '<button class="btn ghost block" style="margin-top:10px" data-addnote>احفظها لنفسي</button>' +
    '<p class="hint" style="margin-top:10px">ربنا يغفر لك، وإنت تقدر تبدأ من جديد كل يوم. الحاجة دي بتتشال لوحدها بعد ' + C.arNum(PRIVATE_DAYS) + ' أيام، وتقدر تمسحها في أي وقت.</p>' +
    '</div>';

  host.querySelector('[data-addnote]').addEventListener('click', async () => {
    const input = host.querySelector('[data-pnote]');
    const text = input.value.trim();
    if (!text) return UI.toast('اكتب حاجة الأول');
    await addPrivateNote(c.id, text);
    input.value = '';
    UI.toast('ربنا يغفر لك. ابدأ من جديد.');
    renderPrivate(host, c);
  });
  host.querySelectorAll('[data-delnote]').forEach(b => b.addEventListener('click', async () => {
    await deletePrivateNote(b.dataset.delnote);
    UI.toast('اتمسحت');
    renderPrivate(host, c);
  }));
}

export async function deedsScreen(c) {
  const today = C.today();
  const sunanDone = await deedsFor(c.id, today);
  const sunanList = sunanDone.filter(d => d.kind === 'sunnah').map(d => d.ref);
  const hasanat = await deedsCount(c.id, 'hasanah', today);
  const tasbeehRows = sunanDone.filter(d => d.kind === 'tasbeeh');
  const dhikrCounts = {};
  for (const d of DHIKR) dhikrCounts[d.id] = await getTasbeeh(c.id, d.id);

  app.innerHTML = UI.topbar({ title: 'اعمل حاجة حلوة', back: true }) +
    '<div class="wrap narrow">' +
    '<div class="card" style="background:var(--green-soft);border-color:transparent">' +
    '<h2>النهارده عملت إيه حلو؟</h2>' +
    '<p class="sub">كل حاجة حلوة بتعملها بتتكتب لك.</p>' +
    '<div class="stat" style="margin-top:12px">' +
    '<div class="box"><div class="num">' + C.arNum(sunanList.length) + '</div><div class="lbl">سنن عملتها</div></div>' +
    '<div class="box"><div class="num">' + C.arNum(hasanat) + '</div><div class="lbl">أعمال حلوة</div></div>' +
    '<div class="box"><div class="num">' + C.arNum(tasbeehRows.reduce((a, b) => a + (b.count || 0), 0)) + '</div><div class="lbl">تسبيح</div></div>' +
    '</div></div>' +

    '<h2 class="section-title">سنن النبي ﷺ</h2>' +
    '<div class="card"><p class="sub" style="margin-bottom:10px">دوس على اللي عملته النهارده.</p>' +
    '<div class="plan">' + SUNAN.map(s =>
      '<div class="plan-item ' + (sunanList.includes(s) ? 'done' : '') + '" data-sunnah="' + UI.esc(s) + '">' +
      '<span class="tick">' + UI.icon('check') + '</span>' +
      '<div class="plan-body"><div class="plan-title" style="font-size:16px;font-weight:600">' + UI.esc(s) + '</div></div></div>').join('') +
    '</div></div>' +

    '<h2 class="section-title">عمل حلو عملته</h2>' +
    '<div class="card"><p class="sub">اكتب أي حاجة حلوة عملتها النهارده.</p>' +
    '<div class="row" style="margin-top:10px"><input class="input" data-note placeholder="مثال: ساعدت صاحبي"></div>' +
    '<button class="btn block" style="margin-top:10px" data-add>ضيف</button></div>' +
    '<div class="btn-row" style="margin-top:14px">' +
    '<button class="btn ghost" data-goto-tasbeeh>' + 'سبّح' + '</button>' +
    '<button class="btn ghost" data-goto-private>حاجة لنفسي</button>' +
    '</div>' +
    '</div>';

  app.querySelectorAll('[data-sunnah]').forEach(el => el.addEventListener('click', async () => {
    const text = el.dataset.sunnah;
    const existing = (await deedsFor(c.id, today)).find(d => d.kind === 'sunnah' && d.ref === text);
    if (existing) {
      await db.del('deeds', existing.id);
      el.classList.remove('done');
      return;
    }
    await addDeed(c.id, 'sunnah', text, 1, today);
    el.classList.add('done');
    await C.award(c, 'deed_sunnah_' + Math.abs(hashStr(text)), 2, today);
  }));

  app.querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', async () => {
    const d = DHIKR.find(x => x.id === b.dataset.quick);
    await addDeed(c.id, 'tasbeeh', d.id, 1, today);
    await setTasbeeh(c.id, d.id, (await getTasbeeh(c.id, d.id)) + 1);
    await C.award(c, 'tasbeeh', 1, today + '-' + Math.floor(Date.now() / 60000));
    UI.toast('اتكتب لك تسبيح');
    deedsScreen(c);
  }));

  app.querySelectorAll('[data-count]').forEach(b => b.addEventListener('click', () => counterModal(c, DHIKR.find(x => x.id === b.dataset.count))));

  app.querySelector('[data-goto-tasbeeh]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/deeds/tasbeeh'; });
  app.querySelector('[data-goto-private]').addEventListener('click', () => { location.hash = '#/child/' + c.id + '/deeds/private'; });

  app.querySelector('[data-add]').addEventListener('click', async () => {
    const note = app.querySelector('[data-note]').value.trim();
    if (!note) return UI.toast('اكتب الحاجة الحلوة الأول');
    await addDeed(c.id, 'hasanah', note, 1, today);
    await C.award(c, 'deed_hasanah', 3, today + '-' + Math.floor(Date.now() / 60000));
    UI.toast('اتكتبت لك');
    deedsScreen(c);
  });
}

export async function tasbeehScreen(c) {
  const today = C.today();
  const done = await deedsFor(c.id, today);
  const counts = {};
  for (const d of DHIKR) counts[d.id] = done.filter(x => x.kind === 'tasbeeh' && x.ref === d.id).reduce((a, b) => a + (b.count || 0), 0);
  let cur = DHIKR[0];

  const paint = () => {
    app.innerHTML = UI.topbar({ title: 'سبّح', back: true }) +
      '<div class="wrap narrow">' +
      '<div class="chips" style="justify-content:center;margin-bottom:14px">' +
      DHIKR.map(d => '<button class="chip ' + (d.id === cur.id ? 'on' : '') + '" data-pick="' + d.id + '">' + d.text + '</button>').join('') +
      '</div>' +
      '<div class="card" style="text-align:center">' +
      '<div style="font-size:26px;margin-bottom:6px">' + cur.text + '</div>' +
      '<div style="font-size:52px;font-weight:900;color:var(--green)" data-n>' + C.arNum(counts[cur.id]) + '</div>' +
      '<p class="hint">الهدف ' + C.arNum(cur.target) + '</p>' +
      '<button class="cta" style="width:150px;height:150px;border-radius:50%;margin:18px auto 0;font-size:34px;padding:0" data-tap>+</button>' +
      '</div>' +
      '<p class="hint" style="text-align:center;margin-top:14px">دوس على الدايرة كل ما تسبّح، وبيتسجل لوحده.</p>' +
      '</div>';

    app.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
      cur = DHIKR.find(x => x.id === b.dataset.pick);
      paint();
    }));
    app.querySelector('[data-tap]').addEventListener('click', async () => {
      counts[cur.id]++;
      app.querySelector('[data-n]').textContent = C.arNum(counts[cur.id]);
      await addDeed(c.id, 'tasbeeh', cur.id, 1, today);
      await setTasbeeh(c.id, cur.id, (await getTasbeeh(c.id, cur.id)) + 1);
      await C.award(c, 'tasbeeh', 1, today + '-' + Math.floor(Date.now() / 60000));
    });
  };
  paint();
}

export async function privateScreen(c) {
  app.innerHTML = UI.topbar({ title: 'حاجة لنفسي', back: true }) + '<div class="wrap narrow"><div data-private></div></div>';
  renderPrivate(app.querySelector('[data-private]'), c);
}

function counterModal(c, dhikr) {
  const m = UI.modal({
    title: 'عدّ التسبيح',
    body: '<div style="text-align:center"><div style="font-size:24px;margin-bottom:8px">' + dhikr.text + '</div>' +
      '<div style="font-size:46px;font-weight:900;color:var(--green)" data-n>٠</div>' +
      '<p class="hint">دوس على الدايرة كل ما تسبّح</p>' +
      '<button class="btn" style="width:120px;height:120px;border-radius:50%;font-size:30px;margin:14px auto" data-tap>+</button></div>',
    buttons: [{ label: 'خلصت', cls: 'ghost' }]
  });
  let n = 0;
  const el = m.root.querySelector('[data-n]');
  m.root.querySelector('[data-tap]').addEventListener('click', async () => {
    n++;
    el.textContent = C.arNum(n);
    if (n % 33 === 0) UI.toast('ما شاء الله، ' + C.arNum(n));
  });
  const closeBtn = m.root.querySelector('.modal-actions .btn');
  closeBtn.addEventListener('click', async () => {
    if (n > 0) {
      await addDeed(c.id, 'tasbeeh', dhikr.id, n, C.today());
      await setTasbeeh(c.id, dhikr.id, (await getTasbeeh(c.id, dhikr.id)) + n);
      await C.award(c, 'tasbeeh_count', Math.min(10, n), C.today() + '-' + Math.floor(Date.now() / 60000));
      UI.toast('اتكتب ' + C.arNum(n) + ' تسبيح');
      deedsScreen(c);
    }
  });
}

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
