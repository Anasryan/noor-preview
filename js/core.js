import { db, uid } from './db.js';

export const S = {
  settings: null,
  children: [],
  session: { role: 'guest', childId: null },
  Q: null,
  SIM: {},
  pageOf: null,
  normIndex: null
};

export const DEFAULT_SETTINGS = {
  k: 'settings',
  setupDone: false,
  teacherName: '',
  supervisorName: '',
  teacherPass: null,
  supervisorPass: null,
  leaderboard: 'numbers', // numbers | grades | hidden
  dark: false,
  audioQuality: '128'
};

export const AVATARS = ['cat', 'lion', 'panda', 'fox', 'bear', 'rabbit', 'frog', 'owl', 'penguin', 'turtle', 'dolphin', 'butterfly', 'bird', 'koala', 'elephant'];
export const COLORS = ['#12836B', '#F0715B', '#4FA8D8', '#8A7BD8', '#E0A020', '#3C9E6A'];

export const POINTS = {
  checkin: 10,
  new: 20,
  review: 10,
  homework: 15,
  eval_excellent: 30,
  eval_vgood: 25,
  eval_good: 20,
  eval_needs: 10
};

export const GRADES = {
  excellent: { label: 'ممتاز', points: POINTS.eval_excellent },
  vgood: { label: 'جيد جدًا', points: POINTS.eval_vgood },
  good: { label: 'جيد', points: POINTS.eval_good },
  needs: { label: 'يحتاج مراجعة', points: POINTS.eval_needs }
};

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60];

/* ---------------- dates ---------------- */
export function ymd(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function today() { return ymd(new Date()); }
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
}
export function dayDiff(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
}
export function arNum(n) {
  return String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
}
// واجهة التطبيق كلها أرقام لاتينية؛ العربي للأرقام جوه صفحة المصحف بس
export function num(n) { return String(n); }
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export function prettyDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return AR_DAYS[dt.getDay()] + ' ' + num(d) + ' ' + AR_MONTHS[m - 1];
}

/* ---------------- settings & auth ---------------- */
export async function loadSettings() {
  let st = await db.get('kv', 'settings');
  if (!st) {
    st = { ...DEFAULT_SETTINGS };
    await db.put('kv', st);
  }
  S.settings = { ...DEFAULT_SETTINGS, ...st };
  return S.settings;
}
export async function saveSettings(patch) {
  S.settings = { ...S.settings, ...patch, k: 'settings' };
  await db.put('kv', S.settings);
  return S.settings;
}

function randHex(n = 16) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
export async function hashPass(pass, salt) {
  const data = new TextEncoder().encode(salt + '::' + pass);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function setPass(role, pass) {
  const salt = randHex();
  const hash = await hashPass(pass, salt);
  const key = role === 'teacher' ? 'teacherPass' : 'supervisorPass';
  await saveSettings({ [key]: { salt, hash } });
}
export async function checkPass(role, pass) {
  const key = role === 'teacher' ? 'teacherPass' : 'supervisorPass';
  const rec = S.settings[key];
  if (!rec) return false;
  return (await hashPass(pass, rec.salt)) === rec.hash;
}

/* ---------------- quran data ---------------- */
export async function loadQuran() {
  if (S.Q) return S.Q;
  const [q, sim] = await Promise.all([
    fetch('data/quran.json').then(r => r.json()),
    fetch('data/similar.json').then(r => r.json()).catch(() => ({}))
  ]);
  S.Q = q;
  S.SIM = sim || {};
  S.pageOf = new Map();
  for (const pg of q.pages) {
    const list = pageAyahsRaw(pg.p);
    for (const x of list) S.pageOf.set(x.s + ':' + x.a, pg.p);
  }
  return S.Q;
}
export function surah(n) { return S.Q.surahs[n - 1]; }
export function ayahText(s, a) {
  const su = surah(s);
  if (!su) return '';
  const ay = su.ayahs[a - 1];
  return ay ? ay.t : '';
}
export function surahName(n) { const su = surah(n); return su ? su.name : ''; }
export function ayahCount(s) { const su = surah(s); return su ? su.ayahs.length : 0; }
export function refLabel(s, a) { return surahName(s) + ' ' + arNum(a); }

function pageAyahsRaw(p) {
  const starts = S.Q.pages;
  const i = p - 1;
  if (i < 0 || i >= starts.length) return [];
  const from = starts[i];
  const to = i + 1 < starts.length ? starts[i + 1] : { s: 114, a: ayahCount(114) + 1 };
  return ayahsBetween(from, to);
}
export function pageAyahs(p) { return pageAyahsRaw(p); }
export function ayahsBetween(from, to) {
  const out = [];
  let s = from.s, a = from.a;
  let guard = 0;
  while ((s < to.s || (s === to.s && a < to.a)) && guard < 7000) {
    out.push({ s, a });
    guard++;
    a++;
    if (a > ayahCount(s)) { s++; a = 1; }
  }
  return out;
}
export function rangeAyahs(from, to) {
  if (!from || !to) return [];
  if (to.s < from.s || (to.s === from.s && to.a < from.a)) return [];
  return ayahsBetween(from, { s: to.s, a: to.a + 1 });
}
export function pageOfAyah(s, a) {
  if (!S.pageOf) return 1;
  return S.pageOf.get(s + ':' + a) || 1;
}
export function juzOfAyah(s, a) {
  let j = 1;
  for (const x of S.Q.juz) {
    if (x.s < s || (x.s === s && x.a <= a)) j = x.j; else break;
  }
  return j;
}
export function stripDiacritics(s) {
  return s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/\u0671|\u0623|\u0625|\u0622/g, '\u0627')
    .replace(/\u0649/g, '\u064a')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064a')
    .replace(/\s+/g, ' ')
    .trim();
}
export function buildSearchIndex() {
  if (S.normIndex) return S.normIndex;
  const idx = [];
  for (const su of S.Q.surahs) {
    for (const ay of su.ayahs) {
      idx.push({ s: su.n, a: ay.n, t: stripDiacritics(ay.t) });
    }
  }
  S.normIndex = idx;
  return idx;
}
export function searchAyahs(query, limit = 30) {
  const q = stripDiacritics(query);
  if (q.length < 2) return [];
  const idx = buildSearchIndex();
  const out = [];
  for (const row of idx) {
    if (row.t.includes(q)) {
      out.push(row);
      if (out.length >= limit) break;
    }
  }
  return out;
}
export async function loadTafsir() {
  if (S.T) return S.T;
  S.T = await fetch('data/tafsir.json').then(r => r.json());
  return S.T;
}
export function similarAyahs(s, a) {
  const list = S.SIM[s + ':' + a] || [];
  return list.map(k => {
    const [ss, aa] = k.split(':').map(Number);
    return { s: ss, a: aa, t: ayahText(ss, aa) };
  });
}

/* ---------------- children ---------------- */
export async function loadChildren() {
  S.children = (await db.all('children')).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  return S.children;
}
export function child(id) { return S.children.find(c => c.id === id) || null; }
export async function saveChild(c) {
  await db.put('children', c);
  const i = S.children.findIndex(x => x.id === c.id);
  if (i === -1) S.children.push(c); else S.children[i] = c;
  return c;
}
export async function createChild({ name, avatar, age, color, from, to, gender }) {
  const c = {
    id: uid('ch'),
    name: name.trim(),
    avatar: avatar || AVATARS[0],
    age: Number(age) || 8,
    color: color || COLORS[0],
    gender: gender === 'girl' ? 'girl' : 'boy',
    pos: from && to ? nextAfter(to) : { s: 1, a: 1 },
    points: 0,
    createdAt: Date.now()
  };
  await saveChild(c);
  return c;
}
export async function deleteChild(id) {
  await db.del('children', id);
  S.children = S.children.filter(c => c.id !== id);
  for (const store of ['assignments', 'review', 'checkins', 'evals', 'confirms', 'marks', 'points']) {
    const rows = await db.all(store);
    for (const r of rows) if (r.childId === id) await db.del(store, r.id);
  }
}
export function nextAfter(pos) {
  let s = pos.s, a = pos.a + 1;
  if (a > ayahCount(s)) { s++; a = 1; }
  if (s > 114) return { s: 114, a: ayahCount(114) };
  return { s, a };
}
export function prevBefore(pos) {
  let s = pos.s, a = pos.a - 1;
  if (a < 1) { s--; if (s < 1) return { s: 1, a: 1 }; a = ayahCount(s); }
  return { s, a };
}

/* ---------------- points ---------------- */
export async function award(c, reason, n, date) {
  const d = date || today();
  const id = c.id + '|' + d + '|' + reason;
  const existing = await db.get('points', id);
  if (existing) return 0;
  await db.put('points', { id, childId: c.id, date: d, reason, n, ts: Date.now() });
  const fresh = child(c.id);
  if (fresh) {
    fresh.points = (fresh.points || 0) + n;
    await saveChild(fresh);
  }
  return n;
}
export async function pointsLog(childId) {
  return (await db.all('points')).filter(p => p.childId === childId);
}
export function badgeFor(points) {
  if (points >= 1500) return { icon: 'crown', label: 'تاج ذهبي' };
  if (points >= 800) return { icon: 'medal', label: 'نجم ذهبي' };
  if (points >= 400) return { icon: 'moon', label: 'هلال' };
  if (points >= 150) return { icon: 'star', label: 'نجمة' };
  return { icon: 'leaf', label: 'بذرة' };
}
export async function streakOf(childId) {
  const rows = (await db.all('checkins')).filter(r => r.childId === childId);
  const done = new Set(rows.filter(r => r.newDone || r.reviewDone || r.homeworkDone).map(r => r.date));
  let n = 0;
  let d = today();
  if (!done.has(d)) d = addDays(d, -1);
  while (done.has(d)) { n++; d = addDays(d, -1); }
  return n;
}


/* ---------------- rewards, badges, tips ---------------- */
export async function pointsBetween(childId, fromDate, toDate) {
  const rows = (await db.all('points')).filter(p => p.childId === childId && p.date >= fromDate && p.date <= toDate);
  return rows.reduce((a, b) => a + b.n, 0);
}
export async function pointsBreakdown(childId, fromDate, toDate) {
  const rows = (await db.all('points')).filter(p => p.childId === childId && p.date >= fromDate && p.date <= toDate);
  const map = new Map();
  for (const r of rows) map.set(r.reason, (map.get(r.reason) || 0) + r.n);
  return map;
}
export const REASON_LABELS = {
  new: 'حفظ جديد',
  review: 'مراجعة',
  homework: 'واجب مؤكد',
  checkin: 'متابعة يومية',
  eval_excellent: 'تسميع ممتاز',
  eval_vgood: 'تسميع جيد جدًا',
  eval_good: 'تسميع جيد',
  eval_needs: 'تسميع يحتاج مراجعة'
};

export async function badgesOf(childId) {
  const c = child(childId);
  const pts = (c && c.points) || 0;
  const streak = await streakOf(childId);
  const evals = await evalsFor(childId);
  const mem = (await db.all('review')).filter(r => r.childId === childId).length;
  const out = [];
  const tier = (icon, label, need) => out.push({ icon, label, earned: pts >= need, need });
  tier('leaf', 'بذرة', 50);
  tier('star', 'نجمة', 150);
  tier('moon', 'هلال', 400);
  tier('medal', 'نجم ذهبي', 800);
  tier('crown', 'تاج', 1500);
  out.push({ icon: 'star', label: '٣ أيام متواصلة', earned: streak >= 3 });
  out.push({ icon: 'star', label: 'أسبوع متواصل', earned: streak >= 7 });
  out.push({ icon: 'medal', label: 'شهر متواصل', earned: streak >= 30 });
  out.push({ icon: 'medal', label: 'أول تسميع ممتاز', earned: evals.some(e => e.grade === 'excellent') });
  out.push({ icon: 'leaf', label: '١٠ آيات في الخطة', earned: mem >= 10 });
  out.push({ icon: 'crown', label: '٥٠ آية في الخطة', earned: mem >= 50 });
  return out;
}

export async function tipsFor(childId) {
  const t0 = today();
  const tips = [];
  const evals = await evalsFor(childId);
  const recent = await db.all('checkins');
  const mine = recent.filter(r => r.childId === childId);
  const last3 = [0, 1, 2].map(i => addDays(t0, -i));
  const hifzDays = last3.filter(d => mine.some(r => r.date === d && r.newDone)).length;
  const revDays = last3.filter(d => mine.some(r => r.date === d && r.reviewDone)).length;
  const due = await dueReview(childId, t0);
  if (hifzDays === 0 && mine.length) tips.push('محتاج تركز على الحفظ الجديد أكتر — ابدأ بآية واحدة النهارده.');
  if (due.length > 6 && revDays === 0) tips.push('مراجعتك قلت، تعالى نراجع مع بعض شوية كل يوم.');
  if (evals.slice(0, 2).filter(e => e.grade === 'needs').length === 2) tips.push('قبل التسميع: خد نفس هادي وسمّع لنفسك مرة الأول، وبعدها للمعلم.');
  if (!evals.length) tips.push('جرّب تقرأ التفسير الميسر قبل الحفظ، بيسهّل الفهم ويثبّت الآيات.');
  const streak = await streakOf(childId);
  if (streak >= 5) tips.push('إنت ماشي بانتظام ' + num(streak) + ' أيام — الاستمرار ده هو السر.');
  if (!tips.length) tips.push('كمل كده، إنت ماشي صح.');
  return tips;
}

/* ---------------- assignments / review ---------------- */
export async function assignmentsFor(childId, date) {
  return (await db.all('assignments')).filter(a => a.childId === childId && a.date === date);
}
export async function allAssignments(childId) {
  return (await db.all('assignments')).filter(a => a.childId === childId);
}
/* Assignments are an appendable list: every assignment records its scope and who set it,
   and a new one never overwrites what a child already has. */
export async function assignNewHifz(c, from, to, opts = {}) {
  const date = opts.date || today();
  const rec = {
    id: uid('as'),
    childId: c.id,
    scope: opts.scope || 'child',
    kind: opts.kind || 'new',
    type: 'new',
    date,
    from,
    to,
    reviewCount: Number(opts.reviewCount) || 10,
    homework: opts.homework || '',
    assignedBy: opts.assignedBy || 'teacher',
    assignedAt: Date.now(),
    done: false,
    createdAt: Date.now()
  };
  await db.put('assignments', rec);
  const ayat = rangeAyahs(from, to);
  for (const x of ayat) {
    const id = c.id + '|' + x.s + ':' + x.a;
    const existing = await db.get('review', id);
    if (existing) {
      existing.due = addDays(date, 1);
      existing.box = 0;
      await db.put('review', existing);
    } else {
      await db.put('review', { id, childId: c.id, s: x.s, a: x.a, due: addDays(date, 1), box: 0, lapses: 0, ts: Date.now() });
    }
  }
  const fresh = child(c.id);
  if (fresh) {
    fresh.pos = nextAfter(to);
    await saveChild(fresh);
  }
  return rec;
}
export async function dueReview(childId, date) {
  const d = date || today();
  const rows = (await db.all('review')).filter(r => r.childId === childId && r.due <= d);
  rows.sort((a, b) => (a.s - b.s) || (a.a - b.a));
  return rows;
}
export async function reviewSummary(childId, date) {
  const rows = await dueReview(childId, date);
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.s)) map.set(r.s, []);
    map.get(r.s).push(r.a);
  }
  return [...map.entries()].map(([s, arr]) => ({ s, from: Math.min(...arr), to: Math.max(...arr), count: arr.length }));
}
/* Spacing follows the kind of mistake the child actually made, not a fixed calendar:
   a mispronounced word comes back sooner, a forgotten passage comes back for tarbit. */
const ERROR_FACTOR = { pronunciation: 0.5, wrong_word: 0.6, forgot: 0.6, stuck: 0.7 };

export async function completeReview(childId, items, date) {
  const d = date || today();
  const mistakes = (await db.all('mistakes')).filter(m => m.childId === childId);
  for (const it of items) {
    const rec = await db.get('review', it.id);
    if (!rec) continue;
    rec.box = Math.min((rec.box || 0) + 1, REVIEW_INTERVALS.length - 1);
    let gap = REVIEW_INTERVALS[rec.box];
    const recent = mistakes.filter(m => m.s === it.s && m.a === it.a && dayDiff(m.date, d) <= 14);
    if (recent.length) {
      const worst = recent.map(m => ERROR_FACTOR[m.type] || 1).reduce((a, b) => Math.min(a, b), 1);
      gap = Math.max(1, Math.round(gap * worst));
    }
    rec.due = addDays(d, gap);
    rec.lastGap = gap;
    await db.put('review', rec);
  }
}

/* ---------------- mistakes and corrective actions ---------------- */
export const ERROR_TYPES = {
  pronunciation: { label: 'نطق', action: 'listen_repeat', hint: 'يسمع الآية ويقرأ ورا الشيخ' },
  wrong_word: { label: 'كلمة غلط', action: 'listen_repeat', hint: 'يسمع الآية ويقرأ ورا الشيخ' },
  forgot: { label: 'نسي', action: 'tarbit', hint: 'يربط بالآية اللي قبلها' },
  stuck: { label: 'وقف', action: 'tarbit', hint: 'يربط بالآية اللي قبلها' }
};

export async function logMistake(childId, s, a, wordIndex, type, source) {
  const rec = {
    id: uid('ms'), childId, date: today(), s, a,
    wordIndex: wordIndex == null ? -1 : wordIndex,
    type, source: source || 'tasmee', ts: Date.now()
  };
  await db.put('mistakes', rec);
  // a mistake pulls the ayah back into the queue straight away
  const id = childId + '|' + s + ':' + a;
  const item = await db.get('review', id);
  if (item) {
    item.due = addDays(today(), 1);
    item.box = 0;
    item.lapses = (item.lapses || 0) + 1;
    item.lastError = type;
    await db.put('review', item);
  } else {
    await db.put('review', { id, childId, s, a, due: addDays(today(), 1), box: 0, lapses: 1, lastError: type, ts: Date.now() });
  }
  return rec;
}
export async function mistakesFor(childId, s, a) {
  return (await db.all('mistakes')).filter(m => m.childId === childId && m.s === s && (a == null || m.a === a));
}
export async function remedyFor(childId, s, a) {
  const list = await mistakesFor(childId, s, a);
  if (!list.length) return null;
  const type = list[list.length - 1].type;
  return { type, ...(ERROR_TYPES[type] || ERROR_TYPES.forgot) };
}
export async function logRemedy(childId, kind, s, a1, a2) {
  const rec = { id: uid('rm'), childId, date: today(), kind, s, a1, a2: a2 == null ? a1 : a2, ts: Date.now() };
  await db.put('remedies', rec);
  return rec;
}
export async function weakenRange(childId, from, to, date) {
  const d = date || today();
  for (const x of rangeAyahs(from, to)) {
    const id = childId + '|' + x.s + ':' + x.a;
    const rec = await db.get('review', id);
    if (rec) {
      rec.box = 0;
      rec.lapses = (rec.lapses || 0) + 1;
      rec.due = addDays(d, 1);
      await db.put('review', rec);
    } else {
      await db.put('review', { id, childId, s: x.s, a: x.a, due: addDays(d, 1), box: 0, lapses: 1, ts: Date.now() });
    }
  }
}

/* ---------------- check-ins ---------------- */
export async function getCheckin(childId, date) {
  const d = date || today();
  return (await db.get('checkins', childId + '|' + d)) || { id: childId + '|' + d, childId, date: d, newDone: false, reviewDone: false, homeworkDone: false };
}
export async function saveCheckin(rec) {
  await db.put('checkins', { ...rec, ts: Date.now() });
  return rec;
}
export async function checkinsBetween(childId, fromDate, toDate) {
  return (await db.all('checkins')).filter(r => r.childId === childId && r.date >= fromDate && r.date <= toDate);
}

/* ---------------- marks ---------------- */
export function markKey(childId, s, a) { return childId + '|' + s + ':' + a; }
export async function getMarks(childId) {
  const rows = (await db.all('marks')).filter(r => r.childId === childId);
  const m = new Map();
  for (const r of rows) m.set(r.s + ':' + r.a, r.color);
  return m;
}
export async function setMark(childId, s, a, color) {
  const id = markKey(childId, s, a);
  if (!color) { await db.del('marks', id); return null; }
  const rec = { id, childId, s, a, color };
  await db.put('marks', rec);
  return rec;
}

/* ---------------- evals & confirms ---------------- */
export async function addEval(childId, grade, note, date) {
  const rec = { id: uid('ev'), childId, date: date || today(), grade, note: note || '', ts: Date.now() };
  await db.put('evals', rec);
  const c = child(childId);
  if (c) await award(c, 'eval_' + grade, GRADES[grade].points, rec.date);
  return rec;
}
export async function evalsFor(childId) {
  return (await db.all('evals')).filter(e => e.childId === childId).sort((a, b) => b.date.localeCompare(a.date));
}
export async function setConfirm(childId, date, field, status, note) {
  const id = childId + '|' + date;
  const rec = (await db.get('confirms', id)) || {
    id, childId, date, homeworkStatus: 'none', tasmeeStatus: 'none', notes: {}
  };
  if (field === 'homework') rec.homeworkStatus = status; else rec.tasmeeStatus = status;
  rec.notes = rec.notes || {};
  rec.notes[field] = note || '';
  rec.ts = Date.now();
  await db.put('confirms', rec);
  if (field === 'homework' && status === 'confirmed') {
    const c = child(childId);
    if (c) await award(c, 'homework', POINTS.homework, date);
  }
  return rec;
}
export async function confirmFor(childId, date) {
  return (await db.get('confirms', childId + '|' + date)) || null;
}
