// Ghép luật học với buổi học: bài mới, xem lại, ôn, nhảy cóc, kiểm tra chương
import * as L from './logic.js';
import { lessonsOf, cardsOf } from './course.js';
import { app, today, refresh } from './store.js';
import { session } from './session.js';
import { hasVoice } from './ui.js';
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
  return { ...o, go: 'Về trang học', on: home };
};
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
  const r = s.resume?.course === c.id && s.resume.idx === i ? s.resume : null;
  session({ type: 'Bài mới', name: l.title, idx: i, resumeTo: learn.length, start: Math.min(r?.at ?? 0, learn.length), keep: r, steps: [...learn, { kind: 'vao', n: quiz.length }, ...quiz], leave: home,
    finish({ res, pc }) { const d = refresh(); L.markDone(s, i, 'hoc', d, pc); cards.forEach(x => L.grade(s, x.id, res.get(x.id) !== false, d, 'moi')); s.kn += 15; return after({ title: 'Hoàn thành bài học!', kn: 15 }, d); } });
}
export function reread(i) {
  refresh(); const l = lessonsOf(app.c)[i];
  session({ type: 'Xem lại', name: l.title, idx: i, steps: learnSteps(l), leave: home, finish() { app.s.kn += 5; return after({ title: 'Con đã xem lại xong!', kn: 5 }, refresh()); } });
}
const ask = (type, name, idx, cards, xp, done) => {
  const { s, c } = app, steps = L.reviewQuiz(c, cards, { voice: hasVoice() }).map(SC);
  session({ type, name, idx, steps, leave: home, finish(o) { const d = refresh(); cards.forEach(x => o.res.has(x.id) && L.grade(s, x.id, o.res.get(x.id), d)); s.kn += xp; done?.(o, d); return after({ title: 'Ôn xong rồi!', kn: xp }, d); } });
};
export function review() {
  const d = refresh(), { s, c } = app, p = L.plan(s, c, d); let cards = L.due(s, c, d).slice(0, L.REV); const must = p.jobs.some(j => j.k === 'on' && !j.done);
  if (!cards.length) cards = L.shuffle(L.learnedCards(s, c)).slice(0, 10).map(x => ({ ...x, st: L.cardState(s, x.id) }));
  if (!cards.length) return home();
  ask('Ôn chữ cũ', `${cards.length} ${c.unit}`, -1, cards, 10, () => { if (must) s.today.revDone = true; });
}
export function again(i) { refresh(); const { s, c } = app; ask('Ôn bài', lessonsOf(c)[i].title, i, cardsOf(c, i).map(x => ({ ...x, st: L.cardState(s, x.id) })), 5); }
export function chapter(ci) {
  refresh(); const { s, c } = app, cards = L.shuffle(lessonsOf(c).flatMap((l, i) => l.ci === ci ? cardsOf(c, i) : [])).slice(0, 15).map(x => ({ ...x, st: L.cardState(s, x.id) }));
  ask('Kiểm tra chương', c.chapters[ci].title, -1, cards, 10, ({ pc }, d) => { if (pc >= L.PASS * 100) s.gold[c.id + ':' + ci] = d; });
}
export const skipKey = i => app.c.id + ':' + i;
// nhảy tới bài `to`: làm quiz về các bài từ bài hiện tại tới trước `to`
export function skip(to) {
  const d = refresh(), { s, c } = app, from = L.nextLesson(s, c), range = Array.from({ length: to - from }, (_, k) => from + k), cards = range.flatMap(i => cardsOf(c, i));
  const steps = L.skipQuiz(c, cards, { voice: hasVoice() }).map(SC), allow = L.maxWrong(steps.length);
  (s.tried ??= {})[skipKey(to)] = d;
  const name = range.length > 1 ? `Bài ${from + 1} đến bài ${to}` : `Bài ${to}: ${lessonsOf(c)[from].title}`;
  session({ type: 'Nhảy cóc', name, idx: from, exam: true, allow, steps: [{ kind: 'vao' }, ...steps], leave: home, finish({ passed, res, pc }) {
    const d2 = refresh(); if (!passed) return { title: 'Chưa qua được lần này', text: 'Con học bài này trước nhé. Mai con có thể thử lại.', kn: 0, go: 'Về trang học', on: home };
    if (s.resume && range.includes(s.resume.idx)) delete s.resume;
    range.forEach(i => { L.markDone(s, i, 'nhay', d2, pc); cardsOf(c, i).forEach(x => L.grade(s, x.id, res.get(x.id) !== false, d2, 'nhay')); }); s.kn += 10 * range.length;
    const o = after({ title: range.length > 1 ? `Con nhảy qua ${range.length} bài!` : 'Con nhảy qua bài này!', kn: 10 * range.length }, d2); return o;
  } });
}
