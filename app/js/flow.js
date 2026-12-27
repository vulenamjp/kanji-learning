// Ghép luật học với buổi học: bài mới, xem lại, ôn, nhảy cóc, kiểm tra chương
import * as L from './logic.js';
import { lessonsOf, cardsOf } from './course.js';
import { app, today, refresh } from './store.js';
import { session } from './session.js';
import { hasVoice } from './ui.js';
import { BAN, prep } from './thuong.js';
import { need } from './tieng.js';
const go = h => { if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; };
export const home = () => go('#hoc');
const jobs = () => L.plan(app.s, app.c, today()).jobs.filter(j => !j.done);
export const jobName = j => j.k === 'on' ? `Ôn ${j.n} ${app.c.unit} cũ` : `${j.bu ? 'Học bù bài' : 'Bài'} ${j.i + 1}: ${lessonsOf(app.c)[j.i].title}`;
export const startJob = j => j.k === 'on' ? review() : lesson(j.i);
// sau khi xong một buổi: còn việc thì mời làm tiếp, đủ việc thì sang trang chuỗi ngày
const after = (o, d) => {
  const { s, c } = app, had = s.days[d] === 'done', full = L.closeDay(s, c, d), left = jobs();
  if (L.nextLesson(s, c) < 0 && !s.gold[c.id + ':het']) { s.gold[c.id + ':het'] = d; return { ...o, both: true, title: 'Con đã học hết khóa!', text: s.goal.gift ? `Phần thưởng: ${s.goal.gift}` : 'Daruma đã có đủ hai mắt.', go: 'Tiếp tục', on: () => go('#chuoi-ngay') }; }
  if (full) return { ...o, msg: 'Con đã xong hết việc hôm nay.', go: 'Tiếp tục', on: () => go('#chuoi-ngay') };
  if (left.length && !had) return { ...o, msg: `Còn ${left.length} việc: ${jobName(left[0])}.`, go: 'Làm tiếp', on: () => startJob(left[0]), alt: 'Về trang học' };
  const n = L.nextLesson(s, c); if (n >= 0 && !left.length) return { ...o, go: `Học tiếp bài ${n + 1}`, on: () => lesson(n), alt: 'Về trang học' };
  return { ...o, go: 'Về trang học', on: home };
};
// quiz không sai câu nào thì được thưởng; sai thì chỉ cho bé cách nhận
const gift = (o, key, name, d, { right, total }, hint) => {
  if (!total) return o; key = app.c.id + ':' + key;
  if (right === total) { const qua = L.award(app.s, { key, d, name, n: BAN.length }); prep(); return qua ? { ...o, qua } : o; }
  return hint && !o.text && !app.s.got?.some(g => g.k === key) ? { ...o, text: `Con sai ${total - right} câu. Ôn lại bài này mà không sai câu nào thì được tặng một bạn Pokémon.` } : o;
};
// tiếng đọc của các bài có mặt trong buổi này
const sound = cards => need([0, ...new Set(cards.map(x => lessonsOf(app.c).findIndex(l => l.items.includes(x.item)) + 1))].filter((n, i) => !i || n));
const SC = q => ({ ...q, score: true });
// từ nào có câu thì thành câu điền từ, từ còn lại (khóa tự nhập) vẫn hiện dạng danh sách
const vocab = (item, items) => {
  const fill = item.words.filter(w => w.fill).map(w => L.fillQ(item, w, items)).filter(Boolean), rest = item.words.filter(w => !fill.some(q => q.word === w));
  return [...(rest.length || (item.sentence && !fill.length) ? [{ kind: 'tu', item: { ...item, words: rest } }] : []), ...fill];
};
export const learnSteps = l => [
  ...(l.notes ?? []).map(note => ({ kind: 'ghi', note })),
  ...l.items.flatMap(item => [{ kind: 'the', item }, ...(item.strokes ? [{ kind: 'theo', item }, { kind: 'nho', item }] : []), ...vocab(item, l.items)]),
  ...(l.passage ? [{ kind: 'doan', passage: l.passage }, ...l.passage.quiz.map(q => SC({ ...L.cauQ({ id: 'bài đọc', cau: q }), head: 'Con hiểu bài đọc chưa?', part: 'doc' }))] : []),
];
export function lesson(i) {
  refresh(); const { s, c } = app, l = lessonsOf(c)[i], cards = cardsOf(c, i), learn = learnSteps(l), quiz = L.lessonQuiz(c, cards, { voice: hasVoice() }).map(SC);
  sound(cards); const r = s.resume?.course === c.id && s.resume.idx === i ? s.resume : null;
  session({ type: 'Bài mới', name: l.title, idx: i, resumeTo: learn.length, start: Math.min(r?.at ?? 0, learn.length), keep: r, steps: [...learn, { kind: 'vao', n: quiz.length }, ...quiz], leave: home,
    finish(r) { const { res, pc } = r, d = refresh(); L.markDone(s, i, 'hoc', d, pc); cards.forEach(x => L.grade(s, x.id, res.get(x.id) !== false, d, 'moi')); s.kn += 15; return gift(after({ title: 'Hoàn thành bài học!', kn: 15 }, d), 'b' + i, `Bài ${i + 1}: ${l.title}`, d, r, true); } });
}
export function reread(i) {
  refresh(); const l = lessonsOf(app.c)[i]; sound(cardsOf(app.c, i));
  session({ type: 'Xem lại', name: l.title, idx: i, steps: learnSteps(l), leave: home, finish() { app.s.kn += 5; return after({ title: 'Con đã xem lại xong!', kn: 5 }, refresh()); } });
}
const ask = (type, name, idx, cards, xp, done, key, label) => {
  const { s, c } = app, steps = L.reviewQuiz(c, cards, { voice: hasVoice() }).map(SC); sound(cards);
  session({ type, name, idx, steps, leave: home, finish(o) { const d = refresh(); cards.forEach(x => o.res.has(x.id) && L.grade(s, x.id, o.res.get(x.id), d)); s.kn += xp; done?.(o, d); const out = after({ title: 'Ôn xong rồi!', kn: xp }, d); return key ? gift(out, key, label, d, o, idx >= 0) : out; } });
};
export function review() {
  const d = refresh(), { s, c } = app, p = L.plan(s, c, d); let cards = L.due(s, c, d).slice(0, L.REV); const must = p.jobs.some(j => j.k === 'on' && !j.done);
  if (!cards.length) cards = L.shuffle(L.learnedCards(s, c)).slice(0, 10).map(x => ({ ...x, st: L.cardState(s, x.id) }));
  if (!cards.length) return home();
  ask('Ôn chữ cũ', `${cards.length} ${c.unit}`, -1, cards, 10, () => { if (must) s.today.revDone = true; }, cards.length > 2 && 'on:' + d, 'Ôn chữ cũ');
}
export function again(i) { refresh(); const { s, c } = app; ask('Ôn bài', lessonsOf(c)[i].title, i, cardsOf(c, i).map(x => ({ ...x, st: L.cardState(s, x.id) })), 5, null, 'b' + i, `Bài ${i + 1}: ${lessonsOf(c)[i].title}`); }
export function chapter(ci) {
  refresh(); const { s, c } = app, cards = L.shuffle(lessonsOf(c).flatMap((l, i) => l.ci === ci ? cardsOf(c, i) : [])).slice(0, 15).map(x => ({ ...x, st: L.cardState(s, x.id) }));
  ask('Kiểm tra chương', c.chapters[ci].title, -1, cards, 10, ({ pc }, d) => { if (pc >= L.PASS * 100) s.gold[c.id + ':' + ci] = d; }, 'c' + ci, `Kiểm tra chương ${ci + 1}`);
}
export const skipKey = i => app.c.id + ':' + i;
// nhảy tới bài `to`: làm quiz về các bài từ bài hiện tại tới trước `to`
export function skip(to) {
  const d = refresh(), { s, c } = app, from = L.nextLesson(s, c), range = Array.from({ length: to - from }, (_, k) => from + k), cards = range.flatMap(i => cardsOf(c, i));
  const steps = L.skipQuiz(c, cards, { voice: hasVoice() }).map(SC), allow = L.maxWrong(steps.length); sound(cards);
  (s.tried ??= {})[skipKey(to)] = d;
  const name = range.length > 1 ? `Bài ${from + 1} đến bài ${to}` : `Bài ${to}: ${lessonsOf(c)[from].title}`;
  session({ type: 'Nhảy cóc', name, idx: from, exam: true, allow, steps: [{ kind: 'vao' }, ...steps], leave: home, finish(r) { const { passed, res, pc } = r;
    const d2 = refresh(); if (!passed) return { title: 'Chưa qua được lần này', text: 'Con học bài này trước nhé. Mai con có thể thử lại.', kn: 0, go: 'Về trang học', on: home };
    if (s.resume && range.includes(s.resume.idx)) delete s.resume;
    range.forEach(i => { L.markDone(s, i, 'nhay', d2, pc); cardsOf(c, i).forEach(x => L.grade(s, x.id, res.get(x.id) !== false, d2, 'nhay')); }); s.kn += 10 * range.length;
    const o = after({ title: range.length > 1 ? `Con nhảy qua ${range.length} bài!` : 'Con nhảy qua bài này!', kn: 10 * range.length }, d2); return gift(o, 'n' + to, 'Quiz nhảy cóc', d2, r);
  } });
}
