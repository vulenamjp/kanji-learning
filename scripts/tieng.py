"""Thu sẵn tiếng đọc thành app/am/*.bin, để không phụ thuộc giọng đọc của iPad.
Cần macOS và: pip install pyopenjtalk-plus numpy.  Chạy: python scripts/tieng.py (cả khóa) hoặc python scripts/tieng.py 3 17 (chỉ bài 3 và 17)
Giọng: HTS Voice "Mei" (Nagoya Institute of Technology), CC BY 3.0. Bộ đọc: Open JTalk (BSD).
Mỗi file: 4 byte độ dài mục lục, mục lục JSON {câu: [vị trí, độ dài]}, rồi các đoạn m4a nối nhau."""
import hashlib, json, os, re, struct, subprocess, sys, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pyopenjtalk
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'app', 'am')
V = {}
for row, v in (('アカサタナハマヤラワガザダバパァャヮ', 'あ'), ('イキシチニヒミリギジヂビピィ', 'い'), ('ウクスツヌフムユルグズヅブプゥュヴ', 'う'), ('エケセテネヘメレゲゼデベペェ', 'え'), ('オコソトノホモヨロヲゴゾドボポォョ', 'お')):
    for k in row: V[k] = v
def norm(s):  # bỏ khác biệt chỉ do cách viết: は/ワ, へ/エ, を/オ, trường âm
    s = ''.join(chr(ord(c) + 96) if 'ぁ' <= c <= 'ゖ' else c for c in s); s = re.sub(r"[^ァ-ヶー]", '', s); out = ''
    for c in s:
        p = V.get(out[-1]) if out else None
        if c == 'ー' and p: c = {'あ': 'ア', 'い': 'イ', 'う': 'ウ', 'え': 'エ', 'お': 'オ'}[p]
        if c == 'ウ' and p == 'お': c = 'オ'
        if c == 'イ' and p == 'え': c = 'エ'
        out += {'ハ': 'ワ', 'ヘ': 'エ', 'ヲ': 'オ', 'ヅ': 'ズ', 'ヂ': 'ジ'}.get(c, c)
    out2 = ''
    for c in out:  # chạy lại sau khi đổi ヘ, ヲ
        p = V.get(out2[-1]) if out2 else None
        out2 += 'オ' if c == 'ウ' and p == 'お' else 'エ' if c == 'イ' and p == 'え' else c
    return out2
raw = lambda s: re.sub(r'[^ァ-ヶー]', '', ''.join(chr(ord(c) + 96) if 'ぁ' <= c <= 'ゖ' else c for c in s))
SUA = {'百さつ': '百冊', '白旗': 'シロハタ', 'しろはた': 'シロハタ'}  # chỗ viết kana làm máy ngắt sai
def right(segs, t):  # đúng cách đọc, và は, へ trong chữ Hán không bị đọc thành "wa", "e" (白旗)
    out = pyopenjtalk.g2p(t, kana=True); want = ''.join(r or t for t, r in segs)
    if norm(out) != norm(want): return False
    a, b, han = raw(want), raw(out), [bool(r) for t, r in segs for _ in raw(r or t)]
    return len(a) != len(b) or not any(h and x in 'ハヘ' and y in 'ワエ' for h, x, y in zip(han, a, b))
def pick(segs):  # giữ chữ Hán để có ngữ điệu đúng; chỗ máy đọc sai thì thay bằng kana
    def put(ks):
        s = ''.join(r if i in ks and r else t for i, (t, r) in enumerate(segs))
        for a, b in SUA.items(): s = s.replace(a, b)
        return s
    rs = [i for i, (_, r) in enumerate(segs) if r]
    for ks in [()] + [(i,) for i in rs] + [(a, b) for a in rs for b in rs if a < b] + [tuple(rs)]:
        if right(segs, put(ks)): return put(ks), len(ks)
    return put(tuple(rs)), -1
def sentences(segs):
    out, cur = [], []
    for t, r in segs:
        if r: cur.append((t, r)); continue
        for p in re.split(r'(?<=[。！？])(?!」)|(?<=」)(?=[^とはがのをにも、])', t):
            if p: cur.append((p, ''))
            if re.search(r'[。！？]」?$', p) and cur: out.append(cur); cur = []
    return out + ([cur] if cur else [])
def speak(key, segs):
    parts, bad = [np.zeros(3600)], []
    for s in sentences(segs):
        t, n = pick(s)
        if n < 0: bad.append((''.join(x for x, _ in s), pyopenjtalk.g2p(t, kana=True)))
        elif n: fixed.append(''.join(x for x, _ in s))
        x, sr = pyopenjtalk.tts(t, speed=.88); assert sr == 48000; parts += [x, np.zeros(9600)]
    x = np.concatenate(parts); x = x / max(1, np.abs(x).max()) * 29000
    return x.astype(np.int16), bad
def m4a(args):
    d, i, x = args; w, m = f'{d}/{i}.wav', f'{d}/{i}.m4a'
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(48000); f.writeframes(x.tobytes())
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac@24000', '-b', '24000', w, m], check=True, capture_output=True); return open(m, 'rb').read()
fixed, bad, sec, hashes = [], [], 0, []
packs = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts', 'tieng-list.mjs')], check=True, capture_output=True, text=True).stdout)
only = {int(x) for x in sys.argv[1:]}  # ghi số bài thì chỉ thu lại các bài đó
os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(6) as ex, tempfile.TemporaryDirectory() as tmp:
    for n, pack in enumerate(packs):
        path = os.path.join(OUT, f'{n}.bin')
        if only and n not in only: hashes.append(hashlib.sha1(open(path, 'rb').read()).hexdigest()[:8]); continue
        xs = []
        for key, segs in pack: x, b = speak(key, segs); xs.append(x); bad += b; sec += len(x) / 48000
        blobs = list(ex.map(m4a, [(tmp, i, x) for i, x in enumerate(xs)])); idx, at = {}, 0
        for (key, _), b in zip(pack, blobs): idx[key] = [at, len(b)]; at += len(b)
        h = json.dumps(idx, ensure_ascii=False, separators=(',', ':')).encode(); data = struct.pack('<I', len(h)) + h + b''.join(blobs)
        open(path, 'wb').write(data); hashes.append(hashlib.sha1(data).hexdigest()[:8])
open(os.path.join(ROOT, 'app', 'js', 'am.js'), 'w').write("// Tự sinh bởi scripts/tieng.py. File 0 là tên Pokémon, file n là tiếng của bài n.\nexport const AM = '" + ' '.join(hashes) + "'.split(' ');\n")
print(f'{len(packs)} file, {sum(len(p) for p in packs)} câu, {sec/60:.0f} phút, {sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))/1e6:.1f} MB; thay kana ở {len(fixed)} câu; CÒN LỆCH {len(bad)}')
for t, k in bad: print('  ', t, '|', k)
