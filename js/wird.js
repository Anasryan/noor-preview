// الورد: تكليف اليوم مقسوم لعناصر، كل عنصر صفحة + نوع + حالة.
// العنصر اللي مااتعملش بيتنقل لبكرة، والأصل بيفضل في يومه.
import * as C from './core.js';
import { db, uid } from './db.js';

export const KINDS = {
  hifz: { label: 'حفظ جديد', short: 'حفظ' },
  review: { label: 'مراجعة', short: 'مراجعة' },
  wajib: { label: 'واجب', short: 'واجب' }
};

export async function itemsFor(childId, date) {
  const rows = (await db.all('wird')).filter(w => w.childId === childId && w.date === date);
  // الطريق بيمشي بالصفحات: المراجعة الأول وبعدها الحفظ، واللي مالوش صفحة في الآخر
  return rows.sort((a, b) => {
    const pa = a.page == null ? 1e6 : a.page, pb = b.page == null ? 1e6 : b.page;
    return pa - pb || (a.order || 0) - (b.order || 0);
  });
}

export async function allItems(childId) {
  return (await db.all('wird')).filter(w => w.childId === childId);
}

// Teacher sets the day in one short form: a page, how many pages to review, and an optional note.
export async function setDay(childId, date, { page, reviewCount = 0, note = '', by = 'teacher' }) {
  const existing = await itemsFor(childId, date);
  let order = existing.length ? Math.max(...existing.map(x => x.order || 0)) + 1 : 0;
  const made = [];
  if (page) {
    const rec = { id: uid('w'), childId, date, kind: 'hifz', page: Number(page), note: note || '', done: false, order: order++, by, carriedFrom: null };
    await db.put('wird', rec); made.push(rec);
  }
  for (let i = 1; i <= Number(reviewCount || 0); i++) {
    const p = Math.max(1, Number(page || 1) - i);
    const rec = { id: uid('w'), childId, date, kind: 'review', page: p, note: '', done: false, order: order++, by, carriedFrom: null };
    await db.put('wird', rec); made.push(rec);
  }
  if (!page && !reviewCount && note) {
    const rec = { id: uid('w'), childId, date, kind: 'wajib', page: null, note, done: false, order: order++, by, carriedFrom: null };
    await db.put('wird', rec); made.push(rec);
  }
  return made;
}

export async function toggle(id) {
  const rec = await db.get('wird', id);
  if (!rec) return null;
  rec.done = !rec.done;
  rec.doneAt = rec.done ? Date.now() : null;
  await db.put('wird', rec);
  return rec;
}

// Unfinished items follow the child to today. The original row keeps its own day.
export async function carryOver(childId, today) {
  const rows = await allItems(childId);
  const mine = rows.filter(r => r.date < today && !r.done);
  if (!mine.length) return 0;
  const todays = rows.filter(r => r.date === today);
  let order = todays.length ? Math.max(...todays.map(x => x.order || 0)) + 1 : 0;
  let n = 0;
  for (const r of mine) {
    const already = todays.some(t => t.carriedFrom === r.id || t.id === r.id + '>' + today);
    if (already) continue;
    await db.put('wird', {
      id: r.id + '>' + today, childId, date: today, kind: r.kind, page: r.page, note: r.note,
      done: false, order: order++, by: r.by || 'teacher', carriedFrom: r.id, fromDate: r.date
    });
    n++;
  }
  return n;
}

export function label(item) {
  const kind = (KINDS[item.kind] || KINDS.review).label;
  const page = item.page ? 'صفحة ' + C.arNum(item.page) : '';
  return { kind, page, note: item.note || '' };
}
