// Liệt kê mọi câu app sẽ đọc, kèm cách đọc đúng lấy từ furigana. Dùng bởi scripts/tieng.py
import fs from 'node:fs'; import path from 'node:path';
import { lessonsOf, plain, ruby } from '../app/js/course.js'; import { charSay } from '../app/js/logic.js';
const root = path.join(import.meta.dirname, '..'), c = JSON.parse(fs.readFileSync(root + '/app/courses/kanken7.json', 'utf8'));
const seg = s => ruby(s).map(x => [x.t, x.r || '']);
export const list = () => lessonsOf(c).map(l => {
  const m = new Map(), add = (key, segs) => m.has(key) || m.set(key, segs);
  for (const i of l.items) {
    add(charSay(i), [[charSay(i), '']]);
    for (const w of i.words) { add(w.reading, [[w.text, w.reading]]); const [a, b] = w.fill.text.split('_'); add(plain(a) + w.text + plain(b), [...seg(a), [w.text, w.reading], ...seg(b)]); }
    add(plain(i.sentence.text), seg(i.sentence.text));
  }
  add(plain(l.passage.text), seg(l.passage.text)); return [...m];
});
if (process.argv[1] === import.meta.filename) {
  const src = fs.readFileSync(root + '/app/js/thuong.js', 'utf8').split('`')[1].trim().split(/\s+/).map(x => x.split(',')[0].replace(/[♀♂]/, ''));
  console.log(JSON.stringify([[...new Set(src)].map(t => [t, [[t, '']]]), ...list()]));
}
