// Offline audio: per-ayah Husary files from everyayah.com, downloaded surah by surah
// and kept in the browser's Cache Storage so a downloaded surah never needs the network again.
const CACHE = 'noor-audio-1';

export const EDITIONS = {
  murattal: { dir: 'Husary_64kbps', label: 'الحصري — مرتل (٦٤ كيلو)', short: 'مرتل' },
  muallim: { dir: 'Husary_Muallim_128kbps', label: 'الحصري المعلم (١٢٨ كيلو)', short: 'معلم' }
};
let edition = 'murattal';
export function setEdition(e) { if (EDITIONS[e]) edition = e; }
export function getEdition() { return edition; }

export const pad3 = n => String(n).padStart(3, '0');
export const urlFor = (s, a, ed) => 'https://everyayah.com/data/' + EDITIONS[ed || edition].dir + '/' + pad3(s) + pad3(a) + '.mp3';

let _cache = null;
async function getCache() {
  if (!_cache) _cache = await caches.open(CACHE);
  return _cache;
}

export async function isCached(s, a) {
  const c = await getCache();
  return !!(await c.match(urlFor(s, a)));
}

export async function surahCachedCount(s, total) {
  const c = await getCache();
  let n = 0;
  for (let a = 1; a <= total; a++) if (await c.match(urlFor(s, a))) n++;
  return n;
}

// Exact size of a surah's audio, measured from the server's own headers.
export async function surahSizeBytes(s, total, concurrency = 10) {
  let sum = 0, next = 1;
  const worker = async () => {
    while (next <= total) {
      const a = next++;
      try {
        const r = await fetch(urlFor(s, a), { method: 'HEAD' });
        if (r.ok) sum += Number(r.headers.get('content-length') || 0);
      } catch (e) { /* network down: no size */ }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return sum;
}

export async function downloadSurah(s, total, onProgress) {
  const c = await getCache();
  for (let a = 1; a <= total; a++) {
    const u = urlFor(s, a);
    if (!(await c.match(u))) {
      const r = await fetch(u, { mode: 'cors' });
      if (!r.ok) throw new Error('تعذر تحميل الآية ' + a);
      await c.put(u, r.clone());
    }
    if (onProgress) onProgress(a, total);
  }
}

export async function removeSurah(s, total) {
  const c = await getCache();
  for (let a = 1; a <= total; a++) await c.delete(urlFor(s, a));
}

export async function audioSrc(s, a) {
  const c = await getCache();
  const r = await c.match(urlFor(s, a));
  if (r) return URL.createObjectURL(await r.blob());
  return urlFor(s, a);
}

let el = null;
function audioEl() {
  if (!el) {
    el = new Audio();
    el.preload = 'auto';
  }
  return el;
}
export function stopAudio() {
  if (el) { el.pause(); el.onended = null; }
}
export async function playAyah(s, a, opts = {}) {
  const src = await audioSrc(s, a);
  const e = audioEl();
  e.pause();
  e.src = src;
  e.playbackRate = opts.rate || 1;
  e.onended = () => { if (opts.onEnd) opts.onEnd(); };
  try { await e.play(); } catch (err) { if (opts.onError) opts.onError(err); }
}
