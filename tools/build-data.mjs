// Builds the app's data files from public sources at build time.
// Outputs into ./www/data and ./www/fonts, so the repository stays small and every
// build is reproducible from source rather than from a committed blob.
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = process.argv[2] || 'www';
const DATA = path.join(OUT, 'data');
const FONTS = path.join(OUT, 'fonts');

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const get = async (url, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (r.ok) return r;
      console.warn('HTTP', r.status, url);
    } catch (e) {
      console.warn('retry', url, e.message);
    }
    await new Promise(r => setTimeout(r, 1500 * (i + 1)));
  }
  throw new Error('failed to fetch ' + url);
};
const getJSON = async url => (await get(url)).json();

const HARAKAT = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;

const NAME_FIX = { 'ال عمران': 'آل عمران', 'سبإ': 'سبأ', 'النبإ': 'النبأ' };
function cleanName(name) {
  let s = name.replace(/\u0627\u0653/g, '\u0622').replace(/\u0671/g, '\u0627');
  s = s.replace(HARAKAT, '');
  s = s.replace(/\s+/g, ' ').trim();
  if (s.startsWith('سورة ')) s = s.slice(5);
  if (NAME_FIX[s]) s = NAME_FIX[s];
  return s;
}

function normalise(text) {
  return text
    .replace(HARAKAT, '')
    .replace(/[\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\u0649/g, '\u064a')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064a')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  await fs.mkdir(DATA, { recursive: true });
  await fs.mkdir(FONTS, { recursive: true });

  console.log('fetching Quran text, page map and tafsir…');
  const [quran, meta, tafsir] = await Promise.all([
    getJSON('https://api.alquran.cloud/v1/quran/quran-uthmani'),
    getJSON('https://api.alquran.cloud/v1/meta'),
    getJSON('https://api.alquran.cloud/v1/quran/ar.muyassar')
  ]);
  if (!quran.data || !meta.data || !tafsir.data) throw new Error('unexpected API payload');

  const basmala = quran.data.surahs[0].ayahs[0].text.replace(/^\ufeff/, '').trim();

  const surahs = quran.data.surahs.map(s => {
    const ayahs = s.ayahs.map(a => {
      let t = a.text.replace(/^\ufeff/, '').trim();
      if (s.number !== 1 && s.number !== 9 && s.number !== a.numberInSurah * 0 + s.number) { /* noop */ }
      return { n: a.numberInSurah, t };
    });
    // remove the basmala that the API prepends to the first ayah of every surah except 1 and 9
    if (s.number !== 1 && s.number !== 9 && ayahs.length) {
      const words = ayahs[0].t.split(/\s+/);
      if (words.length > 4 && normalise(words[0]) === 'بسم') {
        ayahs[0].t = words.slice(4).join(' ');
      } else if (ayahs[0].t.startsWith(basmala)) {
        ayahs[0].t = ayahs[0].t.slice(basmala.length).trim();
      }
    }
    return { n: s.number, name: cleanName(s.name), ayahs };
  });

  const pages = meta.data.pages.references.map((r, i) => ({ p: i + 1, s: r.surah, a: r.ayah }));
  const juz = meta.data.juzs.references.map((r, i) => ({ j: i + 1, s: r.surah, a: r.ayah }));

  const tafs = {};
  for (const s of tafsir.data.surahs) {
    for (const a of s.ayahs) tafs[s.number + ':' + a.numberInSurah] = a.text.trim();
  }

  // mutashabihat: ayat sharing 3-word sequences, computed from the text itself
  const index = new Map();
  const keys = [];
  for (const s of surahs) {
    for (const a of s.ayahs) {
      const key = s.n + ':' + a.n;
      keys.push(key);
      const w = normalise(a.t).split(' ');
      for (let i = 0; i + 2 < w.length; i++) {
        const g = w[i] + ' ' + w[i + 1] + ' ' + w[i + 2];
        if (!index.has(g)) index.set(g, []);
        index.get(g).push(key);
      }
    }
  }
  const pairs = new Map();
  for (const [, list] of index) {
    if (list.length < 2 || list.length > 40) continue;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const k = list[i] + '|' + list[j];
        pairs.set(k, (pairs.get(k) || 0) + 1);
      }
    }
  }
  const best = new Map();
  for (const [k, c] of pairs) {
    if (c < 2) continue;
    const [a, b] = k.split('|');
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!best.has(x)) best.set(x, []);
      best.get(x).push([c, y]);
    }
  }
  const similar = {};
  for (const [k, list] of best) {
    list.sort((p, q) => q[0] - p[0]);
    similar[k] = list.slice(0, 4).map(x => x[1]);
  }

  await fs.writeFile(path.join(DATA, 'quran.json'), JSON.stringify({ surahs, pages, juz }));
  await fs.writeFile(path.join(DATA, 'tafsir.json'), JSON.stringify(tafs));
  await fs.writeFile(path.join(DATA, 'similar.json'), JSON.stringify(similar));
  console.log('data written:', surahs.length, 'surahs,', keys.length, 'ayat,', Object.keys(similar).length, 'with similar');

  // fonts, straight from Google Fonts (OFL)
  const cssUrl = 'https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Cairo:wght@400;700;900&display=swap';
  const css = await (await get(cssUrl)).text();
  const faces = [];
  const seen = new Set();
  const re = /\/\*\s*([^*]+?)\s*\*\/\s*@font-face\s*{([\s\S]*?)}/g;
  let m;
  while ((m = re.exec(css))) {
    const body = m[2];
    const fam = (body.match(/font-family:\s*'([^']+)'/) || [])[1];
    const weight = ((body.match(/font-weight:\s*([^;]+);/) || [])[1] || '400').trim();
    const url = (body.match(/url\((https:[^)]+)\)/) || [])[1];
    const range = ((body.match(/unicode-range:\s*([^;]+);/) || [])[1] || 'U+0-10FFFF').trim();
    if (!fam || !url) continue;
    const id = fam.replace(/\s+/g, '') + '-' + weight.replace(/\s+/g, '') + '-' + Math.abs(hash(range)) % 10000 + '.woff2';
    if (seen.has(id)) continue;
    seen.add(id);
    const buf = Buffer.from(await (await get(url)).arrayBuffer());
    await fs.writeFile(path.join(FONTS, id), buf);
    faces.push(`@font-face{font-family:'${fam}';font-style:normal;font-weight:${weight};font-display:swap;src:url('${id}') format('woff2');unicode-range:${range};}`);
  }
  await fs.writeFile(path.join(FONTS, 'fonts.css'), faces.join('\n'));
  console.log('fonts written:', faces.length);
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

main().catch(e => { console.error(e); process.exit(1); });
