import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { checkCourse, csvCourse, ruby, plain, kana, lessonsOf, fillStrokes } from '../app/js/course.js';
const C = JSON.parse(fs.readFileSync(new URL('../app/courses/kanken7.json', import.meta.url)));
const items = lessonsOf(C).flatMap(l => l.items);
test('Kanken 7: 202 chữ, mỗi chữ đủ nét, âm, 3 từ, câu ví dụ', () => {
  assert.equal(items.length, 202); assert.equal(new Set(items.map(i => i.text)).size, 202);
  for (const i of items) { assert.ok(i.strokes.length && i.hv && i.meaning && (i.on || i.kun) && i.words.length === 3, i.text); assert.ok(i.sentence.vi, i.text); assert.ok(i.words.every(w => /^[ぁ-んー]+$/.test(w.reading)), i.text);
    assert.equal(ruby(i.sentence.text).filter(x => x.hl && x.t === i.text && x.r).length, 1, 'câu của ' + i.text); }
});
test('mỗi bài đọc dùng đủ chữ của bài, chữ Hán nào cũng có furigana, có câu hỏi', () => {
  for (const l of lessonsOf(C)) { const hl = ruby(l.passage.text).filter(x => x.hl).map(x => x.t).join(''); for (const i of l.items) assert.ok(hl.includes(i.text), l.title + i.text);
    assert.equal(l.passage.quiz.length, 1); assert.ok(l.passage.vi);
    for (const t of [l.passage.text, ...l.items.map(i => i.sentence.text)]) assert.ok(ruby(t).every(x => x.r || !/[々㐀-鿿]/.test(x.t)), l.title); }
});
test('đọc furigana', () => { assert.equal(plain('{愛[あい]犬[けん]}と走[はし]る'), '愛犬と走る'); assert.equal(kana('{愛[あい]犬[けん]}と走[はし]る'), 'あいけんとはしる'); assert.deepEqual(ruby('漢'), [{ t: '漢', hl: false }]); });
test('file sai thì báo lỗi rõ', () => {
  assert.match(checkCourse(null).errors[0], /không phải khóa học/);
  const e = checkCourse({ format: 'hoc-moi-ngay', version: 1, id: 'a b', title: '', chapters: [{ title: 'x', lessons: [{ title: 'y', quiz: [{ q: '1+1', options: ['2', '2'], answer: 5 }] }] }] }).errors.join('\n');
  assert.match(e, /"id"/); assert.match(e, /trùng/); assert.match(e, /đếm từ 0/);
  assert.match(checkCourse({ format: 'hoc-moi-ngay', version: 1, id: 'a', title: 'a', chapters: [{ title: 'x', lessons: [{ title: 'y', items: [{ text: 'a', meaning: 'b', strokes: ['"><script>'] }] }] }] }).errors[0], /nét viết/);
});
test('khóa toán chỉ có câu hỏi vẫn nhập được', () => {
  const { course, errors } = checkCourse(JSON.parse(fs.readFileSync(new URL('../content/mau/toan-mau.json', import.meta.url)))); assert.deepEqual(errors, []); assert.ok(lessonsOf(course).every(l => l.quiz.length));
});
test('bảng CSV: dấu phẩy, chấm phẩy của Excel, ô có dấu nháy; tự lấy nét có sẵn', () => {
  const { course, errors } = csvCourse(fs.readFileSync(new URL('../content/mau/khoa-mau.csv', import.meta.url), 'utf8'), 'khoa-mau.csv'); assert.deepEqual(errors, []); assert.equal(course.id, 'khoa-mau');
  assert.ok(fillStrokes(course, C).chapters[0].lessons[0].items.find(i => i.text === '愛').strokes);
  const b = csvCourse('\ufeffBài;Chữ;Đọc;Nghĩa;Từ\r\nMột;山;やま;núi;"山道=やまみち=đường núi;火山=かざん=núi lửa"\r\n;川;かわ;"sông ""lớn"""\r\n', 'Tập đọc.csv'); assert.deepEqual(b.errors, []);
  assert.equal(b.course.chapters[0].lessons[0].items.length, 2); assert.equal(b.course.chapters[0].lessons[0].items[0].words.length, 2); assert.equal(b.course.chapters[0].lessons[0].items[1].meaning, 'sông "lớn"');
  assert.match(csvCourse('a,b\n1,2', 'x.csv').errors[0], /thiếu cột/);
});
test('606 từ đều có câu điền, câu không lộ sẵn từ cần điền, chữ Hán có furigana', () => {
  let n = 0; for (const i of items) for (const w of i.words) { n++; assert.equal(w.fill.text.split('_').length, 2, w.text); assert.ok(w.fill.vi, w.text); assert.ok(!plain(w.fill.text).includes(w.text), 'lộ đáp án ' + w.text);
    assert.ok(ruby(w.fill.text).every(x => x.r || !/[々㐀-鿿]/.test(x.t)), 'thiếu furigana: ' + w.fill.text); } assert.equal(n, 606);
});
