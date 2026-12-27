import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as L from '../app/js/logic.js'; import { lessonsOf, cardsOf } from '../app/js/course.js';
const C = JSON.parse(fs.readFileSync(new URL('../app/courses/kanken7.json', import.meta.url)));
const D = '2027-01-04'; // thứ Hai
const S = o => L.newState({ course: 'kanken7', today: D, ...o });
const learn = (s, d) => { L.settle(s, d); const i = L.nextLesson(s, C); L.markDone(s, i, 'hoc', d, 100); cardsOf(C, i).forEach(x => L.grade(s, x.id, true, d, 'moi')); return L.closeDay(s, C, d); };
const review = (s, d) => { L.settle(s, d); L.plan(s, C, d); s.today.revDone = true; return L.closeDay(s, C, d); };
const full = (s, d) => { L.settle(s, d); if (L.plan(s, C, d).jobs.some(j => j.k === 'on' && !j.done)) review(s, d); while (L.plan(s, C, d).jobs.some(j => !j.done)) learn(s, d); };
const rnd = (x = 7) => () => (x = x * 16807 % 2147483647) / 2147483647;

test('ngày đầu: một bài 3 chữ, xong thì chuỗi là 1', () => {
  const s = S(); const p = L.plan(s, C, D);
  assert.equal(p.jobs.length, 1); assert.equal(lessonsOf(C)[p.jobs[0].i].items.length, 3); assert.equal(p.complete, false);
  assert.equal(learn(s, D), true); assert.equal(L.streak(s, D), 1); assert.equal(L.plan(s, C, D).can, true); assert.equal(L.streak(s, D), 1);
});
test('hôm sau có việc ôn, làm đủ hai việc mới tính ngày', () => {
  const s = S(); learn(s, D); const d = L.addDays(D, 1); L.settle(s, d);
  assert.deepEqual(L.plan(s, C, d).jobs.map(j => j.k), ['on', 'bai']);
  assert.equal(learn(s, d), false); assert.equal(L.streak(s, d), 1); assert.equal(review(s, d), true); assert.equal(L.streak(s, d), 2);
});
test('lỡ một ngày: giữ chuỗi bằng một lượt và bù một bài', () => {
  const s = S(); full(s, D); const d = L.addDays(D, 2); L.settle(s, d);
  assert.equal(s.days[L.addDays(D, 1)], 'frozen'); assert.equal(s.freezes, 1); assert.equal(L.streak(s, d), 1);
  assert.deepEqual(L.plan(s, C, d).jobs.filter(j => j.k === 'bai').map(j => j.bu), [false, true]);
  full(s, d); const e = L.addDays(d, 1); L.settle(s, e); assert.equal(s.debt, 0); assert.equal(L.plan(s, C, e).jobs.filter(j => j.k === 'bai').length, 1);
});
test('lỡ nhiều hơn số lượt: chuỗi về 0, không phí lượt, mỗi ngày chỉ bù 1 bài', () => {
  const s = S(); full(s, D); const d = L.addDays(D, 5); L.settle(s, d);
  assert.equal(L.streak(s, d), 0); assert.equal(s.freezes, 2); assert.equal(s.debt, 4); assert.equal(L.plan(s, C, d).jobs.filter(j => j.k === 'bai').length, 2);
});
test('ngày nghỉ không làm đứt chuỗi, vẫn cho học thêm một bài', () => {
  const s = S({ days: [0, 1, 2, 3, 4] }); for (let i = 0; i < 5; i++) full(s, L.addDays(D, i));
  const sat = L.addDays(D, 5); L.settle(s, sat); const p = L.plan(s, C, sat); assert.equal(p.jobs.length, 0); assert.equal(p.can, true); assert.equal(p.complete, false);
  const mon = L.addDays(D, 7); L.settle(s, mon); assert.equal(L.streak(s, mon), 5); assert.equal(s.debt, 0);
  const t = S({ days: [0, 1, 2, 3, 4] }); L.settle(t, sat); assert.equal(learn(t, sat), true); assert.equal(L.plan(t, C, sat).can, true);
});
test('7 ngày liền được thêm lượt, tối đa 3', () => {
  const s = S(); for (let i = 0; i < 21; i++) full(s, L.addDays(D, i)); assert.equal(s.freezes, 3); assert.equal(L.streak(s, L.addDays(D, 20)), 21);
});
test('nhảy cóc: tiến bài, trừ nợ, nhưng hôm nay vẫn có bài mới', () => {
  const s = S(); L.markDone(s, 0, 'nhay', D, 100); cardsOf(C, 0).forEach(x => L.grade(s, x.id, true, D, 'nhay'));
  const p = L.plan(s, C, D); assert.equal(p.jobs.find(j => j.k === 'bai').i, 1); assert.equal(p.complete, false); assert.equal(s.cards['kanken7|愛'].due, L.addDays(D, 7));
  const t = S(); t.debt = 2; assert.equal(L.plan(t, C, D).jobs.length, 2); L.markDone(t, 0, 'nhay', D, 100); L.markDone(t, 1, 'nhay', D, 100); assert.equal(L.plan(t, C, D).jobs.length, 1);
});
test('học đều mỗi ngày thì hết khóa đúng ngày dự kiến', () => {
  const s = S(), f = L.finishDate(s, C, D), n = lessonsOf(C).length; assert.equal(f, L.addDays(D, n - 1));
  let d = D; while (L.nextLesson(s, C) >= 0) { full(s, d); d = L.addDays(d, 1); } assert.equal(L.addDays(d, -1), f); assert.equal(L.finishDate(s, C, d), null);
  L.settle(s, d); assert.ok(L.plan(s, C, d).jobs.every(j => j.k === 'on')); assert.equal(Object.keys(s.cards).length, 202);
});
test('ôn lại: đúng thì giãn ra, sai thì mai gặp lại, ôn sớm không cộng dồn', () => {
  const s = S(); L.grade(s, '愛', true, D, 'moi'); assert.equal(s.cards['kanken7|愛'].due, L.addDays(D, 1));
  L.grade(s, '愛', true, D); assert.equal(s.cards['kanken7|愛'].b, 0);
  const d = L.addDays(D, 1); L.grade(s, '愛', true, d); assert.equal(s.cards['kanken7|愛'].due, L.addDays(d, 2)); L.grade(s, '愛', false, d); assert.equal(s.cards['kanken7|愛'].due, L.addDays(d, 1));
});
test('đồng hồ: bỏ lúc tắt app và lúc để máy không', () => {
  const c = new L.Clock(0, 10000); c.set('hoc', 0); for (let t = 1000; t <= 8000; t += 1000) c.tick(t);
  c.set('quiz', 8000); for (let t = 9000; t <= 60000; t += 1000) c.tick(t); assert.deepEqual(c.sec(), { hoc: 8, quiz: 10 });
  c.touch(61000); c.tick(62000); c.tick(400000); c.touch(400000); c.tick(401000, false); assert.equal(c.sec().quiz, 11);
});
test('quiz cho mọi bài: đáp án đúng nằm trong danh sách, không trùng', () => {
  const r = rnd();
  lessonsOf(C).forEach((l, i) => { for (const f of [L.lessonQuiz, L.skipQuiz, L.reviewQuiz]) {
    const qs = f(C, cardsOf(C, i), { rnd: r }); assert.ok(qs.length >= l.items.length, l.title);
    for (const q of qs) if (q.options) { assert.ok(q.answer >= 0); assert.equal(new Set(q.options).size, q.options.length); assert.ok(q.options.length >= 3, l.title + q.kind); }
    if (f === L.lessonQuiz) assert.equal(qs.length, l.items.length * 3 + 2, l.title);
  } });
});
test('qua quiz nhảy cóc cần đúng 80%', () => { assert.equal(L.maxWrong(9), 1); assert.equal(L.maxWrong(10), 2); assert.equal(L.maxWrong(30), 6); assert.equal(L.maxWrong(4), 0); });
test('chấm nét: đúng, ngược chiều, sai thứ tự, quá ngắn', () => {
  const line = (a, b) => L.resample([a, b]), S2 = [line([20, 30], [90, 30]), line([20, 42], [90, 42]), line([55, 10], [55, 100])];
  assert.equal(L.judge([[23, 32], [60, 31], [88, 28]], S2, 0), 'ok'); assert.equal(L.judge([[90, 30], [20, 30]], S2, 0), 'nguoc');
  assert.equal(L.judge([[20, 42], [90, 42]], S2, 0), 'thutu'); assert.equal(L.judge([[55, 10], [55, 100]], S2, 0), 'thutu'); assert.equal(L.judge([[20, 30], [21, 30]], S2, 0), 'ngan'); assert.equal(L.judge([[5, 90], [40, 100]], S2, 0), 'sai');
});
test('log ra CSV: có đủ cột, che công thức', () => {
  const e = { d: D, t: 0, end: 60000, type: 'Bài mới', course: 'kanken7', name: '=1+1, "x"', sec: { hoc: 60, quiz: 30 }, right: 9, total: 11, kq: 'Xong', wrong: ['愛'] };
  const [h, r] = L.logCsv([e]).split('\r\n'); assert.equal(h.split(',').length, 14); assert.match(r, /"'=1\+1, ""x"""/); assert.deepEqual(L.byDay([e], D, 2)[1], { d: D, learn: 60, quiz: 30 });
});
test('câu điền từ: luôn đủ 4 lựa chọn, một đáp án, không có từ gần nghĩa', () => {
  for (const l of lessonsOf(C)) for (const i of l.items) for (const w of i.words) for (let k = 0; k < 5; k++) { const q = L.fillQ(i, w, l.items); assert.equal(q.options.length, 4, w.text); assert.equal(q.options[q.answer], w); assert.equal(new Set(q.options.map(o => o.text)).size, 4); assert.ok(!q.options.some(o => w.fill.not?.includes(o.text)), w.text); }
});
test('âm đọc của chữ đơn lấy từ chính chữ đó, không lấy từ ghép', () => {
  assert.equal(L.charSay({ text: '愛', on: 'アイ', words: [{ reading: 'あいけん' }] }), 'アイ'); assert.equal(L.charSay({ text: '冷', on: 'レイ', kun: 'つめ(たい)、ひ(える)' }), 'レイ、つめたい、ひえる'); assert.equal(L.charSay({ text: 'x', reading: 'エックス' }), 'エックス');
  for (const l of lessonsOf(C)) for (const i of l.items) { const t = L.charSay(i); assert.match(t, /^[ぁ-んァ-ンー、]+$/, i.text); }
});
test('phần thưởng: bạn đầu là Pikachu, mỗi khóa thưởng một lần, không trùng cho tới khi đủ', () => {
  const s = {}; assert.equal(L.award(s, { key: 'a', d: '2027-01-01', name: 'x', n: 151 }).id, 25); assert.equal(L.award(s, { key: 'a', d: '2027-01-02', name: 'x', n: 151 }), null);
  for (let k = 0; k < 150; k++) assert.ok(L.award(s, { key: 'k' + k, d: '2027-01-02', name: 'x', n: 151 })); assert.equal(new Set(s.got.map(g => g.id)).size, 151);
  const g = L.award(s, { key: 'nua', d: '2027-01-03', name: 'x', n: 151 }); assert.ok(g.id >= 1 && g.id <= 151);
});
test('một ngày học bao nhiêu bài cũng được, không bị ghi là học bù', () => {
  const s = S(); for (let k = 0; k < 6; k++) { assert.equal(L.plan(s, C, D).can, true); learn(s, D); } const p = L.plan(s, C, D);
  assert.equal(p.jobs.filter(j => j.k === 'bai' && j.done).length, 6); assert.ok(!p.jobs.some(j => j.bu)); assert.equal(p.complete, true); assert.equal(s.days[D], 'done'); L.settle(s, L.addDays(D, 1)); assert.equal(s.debt, 0);
});
