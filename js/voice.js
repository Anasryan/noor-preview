// كل صوت في التطبيق يعدي من هنا. المصدر بيتغيّر من مكان واحد:
// 'tts' = صوت الجهاز العربي، 'files' = مقاطع مسجلة تتحط في ./audio/voice/.
// الكلام المكتوب هنا بالتشكيل الكامل، عشان النطق يطلع صح من صوت الجهاز.

const SOURCE = 'tts'; // ← يتغيّر لـ 'files' لما تيجي المقاطع المسجلة

const PHRASES = {
  done: { boy: 'أَحْسَنْتَ', girl: 'أَحْسَنْتِ' },
  thanks: { boy: 'جَزَاكَ اللهُ خَيْرًا', girl: 'جَزَاكِ اللهُ خَيْرًا' },
  keep: { boy: 'اسْتَمِرَّ', girl: 'اسْتَمِرِّي' },
  time: { boy: 'لَسَّه قُدَّامَك وَقْت', girl: 'لَسَّه قُدَّامِك وَقْت' },
  finished: { boy: 'مَا شَاءَ اللهُ، خَلَّصْتَ وِرْدَك', girl: 'مَا شَاءَ اللهُ، خَلَّصْتِ وِرْدَك' }
};

// نفس الكلام من غير تشكيل، للنص اللي الطفل بيقراه على الشاشة.
const TEXT = {
  done: { boy: 'أحسنت', girl: 'أحسنتِ' },
  thanks: { boy: 'جزاك الله خيرًا', girl: 'جزاكِ الله خيرًا' },
  keep: { boy: 'استمر', girl: 'استمرِّي' },
  time: { boy: 'لسه قدامك وقت', girl: 'لسه قدامِك وقت' },
  finished: { boy: 'ما شاء الله، خلصت وردك', girl: 'ما شاء الله، خلصتِ وردك' }
};

const g = x => (x === 'girl' ? 'girl' : 'boy');
export function text(key, gender) { const t = TEXT[key]; return t ? t[g(gender)] : ''; }

function allVoices() {
  try { return window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { return []; }
}

function pick() {
  const vs = allVoices();
  if (!vs || !vs.length) return null;
  const ar = vs.filter(v => /^ar/i.test(v.lang || ''));
  if (!ar.length) return null;
  // نفضّل مصري، وبعده أي عربي
  return ar.find(v => /^ar[-_]?(EG|eg)/.test(v.lang)) || ar[0];
}

export function hasVoice() { return !!pick(); }

// أندرويد بيبلّغ الأصوات بعد شوية من تحميل الصفحة، فبنستنى شوية بدل ما نحكم بدري.
export function waitForVoice(ms = 1500) {
  return new Promise(res => {
    if (!window.speechSynthesis) return res(null);
    const hit = pick();
    if (hit) return res(hit);
    let done = false;
    const fin = () => { if (done) return; done = true; res(pick()); };
    try { speechSynthesis.addEventListener('voiceschanged', fin, { once: true }); } catch (e) {}
    setTimeout(fin, ms);
  });
}

export function status() {
  const v = pick();
  return { ok: !!v, name: v ? v.name : '', lang: v ? v.lang : '' };
}

// بيرجّع true لو الكلام اتقال فعلًا. لو مفيش صوت عربي على الجهاز بيرجّع false
// وبنسيب الشغل للشاشة: الطفل لازم يشوف الثناء مكتوب ويسمع النغمة في كل الأحوال.
export async function speak(key, gender) {
  const pair = PHRASES[key];
  if (!pair) return false;
  const text = pair[g(gender)];
  if (SOURCE === 'files') {
    try { const a = new Audio('./audio/voice/' + key + '.m4a'); await a.play(); return true; } catch (e) { return false; }
  }
  try {
    if (!window.speechSynthesis) return false;
    const v = pick() || await waitForVoice(1200);
    if (!v) return false;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = v.lang || 'ar-EG';
    u.voice = v;
    u.rate = 0.9;
    u.pitch = 1.05;
    u.volume = 0.9;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return true;
  } catch (e) { return false; }
}

// نغمة قصيرة من غير أي ملفات: تلات تونات نضيفة
export function chime(kind = 'ok') {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = chime.ctx || (chime.ctx = new Ctx());
    if (ctx.state === 'suspended') ctx.resume();
    const notes = kind === 'big' ? [523.25, 659.25, 783.99] : [659.25, 880];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.3);
    });
  } catch (e) {}
}
