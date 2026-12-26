// Định dạng khóa học: đọc chữ có furigana, kiểm tra file nhập vào, đổi CSV thành khóa.
const KJ = '々〆㐀-䶿一-鿿';
// "{愛[あい]犬[けん]}と走[はし]る" -> [{t:'愛',r:'あい',hl:true}, ...]
export const ruby = s => {
  const out = []; let hl = false;
  for (const m of String(s).matchAll(new RegExp(`([{}])|([${KJ}]+)\\[([^\\]]*)\\]|([^{}${KJ}]+|[${KJ}])`, 'g'))) {
    if (m[1]) hl = m[1] === '{'; else if (m[2]) out.push({ t: m[2], r: m[3], hl }); else out.push({ t: m[4], hl });
  }
  return out;
};
export const plain = s => ruby(s).map(x => x.t).join('');
export const kana = s => ruby(s).map(x => x.r ?? x.t).join('');
const FLAT = new WeakMap();
export const lessonsOf = c => { if (!FLAT.has(c)) FLAT.set(c, c.chapters.flatMap((ch, ci) => ch.lessons.map(l => ({ ...l, ci })))); return FLAT.get(c); };
// thẻ ôn: mỗi chữ là một thẻ, mỗi câu hỏi viết sẵn cũng là một thẻ
export const cardsOf = (c, i) => { const l = lessonsOf(c)[i]; return [...l.items.map(item => ({ id: item.text, item })), ...l.quiz.map((q, j) => ({ id: `cau:${i}:${j}`, cau: q }))]; };
export const allCards = c => lessonsOf(c).flatMap((_, i) => cardsOf(c, i));

const str = (v, max = 4000) => typeof v === 'string' && v.trim() !== '' && v.length <= max;
export function checkCourse(raw) {
  const errors = [], bad = (at, m) => { if (errors.length < 8) errors.push(`${at}: ${m}`); };
  const arr = v => Array.isArray(v) ? v : [], opt = v => typeof v === 'string' ? v : '';
  if (!raw || typeof raw !== 'object' || raw.format !== 'hoc-moi-ngay') return { errors: ['File này không phải khóa học. Cần có "format": "hoc-moi-ngay".'] };
  if (raw.version !== 1) bad('Đầu file', 'chỉ đọc được "version": 1');
  if (!/^[\w-]{1,40}$/.test(raw.id ?? '')) bad('Đầu file', '"id" chỉ gồm chữ không dấu, số và gạch ngang, ví dụ "toan-lop-2"');
  if (!str(raw.title, 80)) bad('Đầu file', 'thiếu "title" (tên khóa)');
  if (!arr(raw.chapters).length) bad('Đầu file', 'thiếu "chapters" (danh sách chương)');
  const quiz = (list, at) => arr(list).map((q, i) => {
    const w = `${at}, câu hỏi ${i + 1}`, options = arr(q?.options).map(o => typeof o === 'number' ? String(o) : o);
    if (!str(q?.q)) bad(w, 'thiếu "q" (nội dung câu hỏi)');
    if (options.length < 2 || options.length > 6 || !options.every(o => str(o, 200))) bad(w, 'cần 2 đến 6 đáp án trong "options"');
    else if (new Set(options).size < options.length) bad(w, 'có đáp án bị trùng');
    if (!Number.isInteger(q?.answer) || q.answer < 0 || q.answer >= options.length) bad(w, '"answer" là vị trí đáp án đúng, đếm từ 0');
    return { q: opt(q?.q), options, answer: q?.answer };
  });
  const seen = new Map();
  const chapters = arr(raw.chapters).map((c, ci) => {
    const ca = `Chương ${ci + 1}`;
    if (!str(c?.title, 80)) bad(ca, 'thiếu "title"');
    if (!arr(c?.lessons).length) bad(ca, 'chưa có bài nào trong "lessons"');
    return { title: opt(c?.title), lessons: arr(c?.lessons).map((l, li) => {
      const la = `${ca}, bài ${li + 1}`;
      if (!str(l?.title, 80)) bad(la, 'thiếu "title"');
      if (!arr(l?.items).length && !arr(l?.quiz).length) bad(la, 'cần có "items" (chữ, từ) hoặc "quiz" (câu hỏi)');
      const items = arr(l?.items).map((x, i) => {
        const at = `${la}, mục ${i + 1}${str(x?.text) ? ` (${x.text.slice(0, 20)})` : ''}`;
        if (!str(x?.text, 200)) bad(at, 'thiếu "text"');
        if (!str(x?.meaning, 400)) bad(at, 'thiếu "meaning" (nghĩa)');
        if (seen.has(x?.text)) bad(at, `trùng với ${seen.get(x.text)}`); else seen.set(x?.text, la);
        const words = arr(x?.words).map(w => { if (!str(w?.text, 200) || !str(w?.meaning, 400)) bad(at, 'mỗi từ trong "words" cần "text" và "meaning"'); 
          const o = { text: opt(w?.text), reading: opt(w?.reading), meaning: opt(w?.meaning) };
          if (w?.fill) { if (!str(w.fill.text) || w.fill.text.split('_').length !== 2) bad(at, `câu điền từ của "${o.text}" cần đúng một dấu _`); o.fill = { text: opt(w.fill.text), vi: opt(w.fill.vi) }; if (arr(w.fill.not).length) o.fill.not = arr(w.fill.not).filter(x => str(x, 200)); if (w.fill.open === true) o.fill.open = true; }
          return o; });
        const strokes = arr(x?.strokes).map(s => { const [d, t] = Array.isArray(s) ? s : [s, '']; if (typeof d !== 'string' || !/^[Mm][MmCcSsLlQqHhVvZz\d.,\s-]+$/.test(d)) bad(at, 'nét viết trong "strokes" bị sai'); return [opt(d), opt(t)]; });
        const o = { text: opt(x?.text), meaning: opt(x?.meaning), words };
        for (const k of ['hv', 'on', 'kun', 'reading']) if (str(x?.[k], 200)) o[k] = x[k];
        if (str(x?.sentence?.text)) o.sentence = { text: x.sentence.text, vi: opt(x.sentence.vi) };
        if (strokes.length) o.strokes = strokes;
        return o;
      });
      const out = { title: opt(l?.title), items, quiz: quiz(l?.quiz, la) };
      if (l?.notes) out.notes = arr(l.notes).map((n, i) => { if (!str(n?.text)) bad(`${la}, ghi chú ${i + 1}`, 'thiếu "text"'); return { title: opt(n?.title), text: opt(n?.text) }; });
      if (l?.passage) { if (!str(l.passage.text)) bad(la, 'bài đọc thiếu "text"'); out.passage = { text: opt(l.passage.text), vi: opt(l.passage.vi), quiz: quiz(l.passage.quiz, la + ', bài đọc') }; }
      return out;
    }) };
  });
  if (errors.length) return { errors };
  return { errors, course: { format: 'hoc-moi-ngay', version: 1, id: raw.id, title: raw.title, subject: opt(raw.subject), lang: str(raw.lang, 10) ? raw.lang : 'ja', unit: str(raw.unit, 20) ? raw.unit : 'mục', chapters } };
}
// chữ nhập không kèm nét thì lấy nét từ khóa có sẵn
export const fillStrokes = (course, from) => {
  const m = new Map(lessonsOf(from).flatMap(l => l.items).filter(i => i.strokes).map(i => [i.text, i.strokes]));
  for (const c of course.chapters) for (const l of c.lessons) for (const i of l.items) if (!i.strokes && m.has(i.text)) i.strokes = m.get(i.text);
  return course;
};
const rows = (s, sep) => {
  const out = [[]]; let cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === sep) { out.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { out.at(-1).push(cell); cell = ''; out.push([]); }
    else if (c !== '\r') cell += c;
  }
  out.at(-1).push(cell); return out.filter(r => r.some(x => x.trim()));
};
export const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40) || 'khoa-moi';
// Cột: chuong, bai, chu, doc, nghia (bắt buộc: bai, chu, nghia); thêm được: hanviet, tu, cau, dich
export function csvCourse(text, name) {
  text = text.replace(/^\ufeff/, ''); const head = text.split('\n')[0];
  const sep = ['\t', ';', ','].sort((a, b) => head.split(b).length - head.split(a).length)[0], [h, ...body] = rows(text, sep);
  const col = Object.fromEntries((h ?? []).map((x, i) => [slug(x).replace(/-/g, ''), i])), miss = ['bai', 'chu', 'nghia'].filter(k => !(k in col));
  if (miss.length) return { errors: [`Dòng đầu của bảng thiếu cột: ${miss.join(', ')}. Cần có: chuong, bai, chu, doc, nghia.`] };
  const chapters = [], title = name.replace(/\.[^.]+$/, '');
  for (const r of body) {
    const g = k => (r[col[k]] ?? '').trim(), ct = g('chuong') || chapters.at(-1)?.title || title;
    let c = chapters.find(x => x.title === ct); if (!c) chapters.push(c = { title: ct, lessons: [] });
    const lt = g('bai') || c.lessons.at(-1)?.title || ''; let l = c.lessons.find(x => x.title === lt); if (!l) c.lessons.push(l = { title: lt, items: [] });
    l.items.push({ text: g('chu'), reading: g('doc'), meaning: g('nghia'), hv: g('hanviet'), sentence: g('cau') ? { text: g('cau'), vi: g('dich') } : undefined,
      words: g('tu').split(';').filter(x => x.trim()).map(w => { const [t, rd, m, fill, vi] = w.split('=').map(x => x.trim()); return m === undefined ? { text: t, meaning: rd } : { text: t, reading: rd, meaning: m, ...(fill ? { fill: { text: fill, vi } } : {}) }; }) });
  }
  return checkCourse({ format: 'hoc-moi-ngay', version: 1, id: slug(title), title, chapters });
}
