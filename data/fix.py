import json, re
from collections import defaultdict

P = '/downloads/noor/data/quran.json'
q = json.load(open(P))

def bare(w):
    w = re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]', '', w)
    return w.replace('\u0623', '\u0627').replace('\u0625', '\u0627').replace('\u0622', '\u0627')

n = 0
for s in q['surahs']:
    if s['n'] in (1, 9):
        continue
    words = s['ayahs'][0]['t'].split()
    if words and bare(words[0]) == 'بسم':
        rest = ' '.join(words[4:]).strip()
        if rest:
            s['ayahs'][0]['t'] = rest
            n += 1
json.dump(q, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print('fixed', n)
for x in (95, 97, 112, 114, 2, 9):
    print(x, q['surahs'][x - 1]['ayahs'][0]['t'][:45])
left = [s['n'] for s in q['surahs'] if s['n'] not in (1, 9) and bare(s['ayahs'][0]['t'].split()[0]) == 'بسم']
print('left', left)

def norm(s):
    s = re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]', '', s)
    for a, b in [('\u0623', '\u0627'), ('\u0625', '\u0627'), ('\u0622', '\u0627'), ('\u0649', '\u064a'), ('\u0629', '\u0647'), ('\u0624', '\u0648'), ('\u0626', '\u064a')]:
        s = s.replace(a, b)
    return re.sub(r'\s+', ' ', s).strip()

ayat = [(f"{s['n']}:{a['n']}", norm(a['t']).split()) for s in q['surahs'] for a in s['ayahs']]
idx = defaultdict(list)
for k, w in ayat:
    for i in range(len(w) - 2):
        idx[' '.join(w[i:i + 3])].append(k)
pairs = defaultdict(int)
for g, keys in idx.items():
    if len(keys) < 2 or len(keys) > 40:
        continue
    for i in range(len(keys)):
        for j in range(i + 1, len(keys)):
            pairs[(keys[i], keys[j])] += 1
best = defaultdict(list)
for (a, b), c in pairs.items():
    if c < 2:
        continue
    best[a].append((c, b))
    best[b].append((c, a))
out = {k: [b for c, b in sorted(v, reverse=True)[:4]] for k, v in best.items()}
json.dump(out, open('/downloads/noor/data/similar.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('similar ayat', len(out), '2:255', out.get('2:255'))
