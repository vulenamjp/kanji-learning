// Đọc các file nội dung trong content/<khóa>/ thành dữ liệu khóa học.
import fs from 'node:fs';
export function parseContent(dir) {
  const chapters = []; let ch, ls;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    fs.readFileSync(`${dir}/${f}`, 'utf8').split('\n').forEach((raw, i) => {
      const line = raw.trim(), at = `${f}:${i + 1}`; if (!line) return;
      if (line.startsWith('## ')) chapters.push(ch = { title: line.slice(3), lessons: [] });
      else if (line.startsWith('# ')) ch.lessons.push(ls = { title: line.slice(2), items: [], at });
      else if (line.startsWith('> ')) ls.passage = { text: line.slice(2) };
      else if (line.startsWith('= ')) ls.passage.vi = line.slice(2);
      else if (line.startsWith('? ')) { const [q, ...o] = line.slice(2).split('|'); if (o.length !== 3) throw Error(at + ' câu hỏi cần 3 đáp án'); ls.passage.quiz = [{ q, options: o, answer: 0 }]; }
      else {
        const p = line.split('|'); if (p.length !== 8) throw Error(`${at} có ${p.length} cột, cần 8`);
        const [text, hv, meaning, on, kun, words, s, vi] = p;
        ls.items.push({ text, hv, meaning, on, kun, at, words: words.split(';').map(w => { const x = w.split('='); if (x.length !== 3) throw Error(at + ' từ sai: ' + w); return { text: x[0], reading: x[1], meaning: x[2] }; }), sentence: { text: s, vi } });
      }
    });
  }
  // câu điền từ: file cau/, thiếu thì lấy câu ví dụ có đúng từ đó
  const cau = new Map(), same = [], one = new Map(), used = new Set();
  for (const f of fs.readdirSync(`${dir}/cau`).sort()) fs.readFileSync(`${dir}/cau/${f}`, 'utf8').split('\n').forEach((line, i) => {
    if (f.endsWith('.md')) { if (i < 2 || !/^[ぁ-ん㐀-鿿]/.test(line)) return; const [l, r] = line.trim().split(' > '); if (r) one.set(l, [...(one.get(l) || []), ...r.split(' ')]); else same.push(l.split(' ')); line.trim().split(/ (?:> )?/).forEach(x => used.add(x)); return; }
    if (!line.trim()) return; const p = line.split('|'); if (p.length !== 3 || p[1].split('_').length !== 2) throw Error(`cau/${f}:${i + 1} cần dạng từ|câu có một dấu _|nghĩa`);
    if (!cau.has(p[0])) cau.set(p[0], []); cau.get(p[0]).push({ text: p[1], vi: p[2] });
  });
  for (const i of chapters.flatMap(c => c.lessons.flatMap(l => l.items))) for (const w of i.words) {
    const own = i.sentence.text.match(/\{[^}]*\}/g), got = cau.get(w.text)?.shift();
    if (got) w.fill = got; else if (own?.length === 1 && own[0].replace(/\[[^\]]*\]|[{}]/g, '') === w.text) w.fill = { text: i.sentence.text.replace(own[0], '_'), vi: i.sentence.vi }; else throw Error(`${i.at}: chưa có câu điền cho ${w.text}`);
    const not = [...new Set([...same.filter(g => g.includes(w.text)).flat(), ...(one.get(w.text) || [])])].filter(x => x !== w.text); if (not.length) w.fill.not = not;
    if (/^(tỉnh|phủ|thành phố) [A-Z]/.test(w.meaning) || /^[A-Z]/.test(w.meaning)) w.fill.open = true; // tên đất: mở sẵn nghĩa của câu
  }
  const all = new Set(chapters.flatMap(c => c.lessons.flatMap(l => l.items.flatMap(i => i.words.map(w => w.text))))), odd = [...used].filter(x => !all.has(x)); if (odd.length) throw Error('khong-chung.md có từ lạ: ' + odd.join(', '));
  const left = [...cau].filter(([, a]) => a.length).map(([w]) => w); if (left.length) throw Error('Câu điền không khớp từ nào: ' + left.join(', '));
  return chapters;
}
