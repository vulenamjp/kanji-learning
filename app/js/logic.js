// Luật học: ngày, chuỗi, học bù, ôn lại, đo giờ, câu hỏi, chấm nét. Không đụng tới màn hình để test được.
import { lessonsOf, allCards, ruby } from './course.js';
const two = n => String(n).padStart(2, 0);
export const day = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return day(d); };
export const dow = s => (toDate(s).getDay() + 6) % 7; // 0 là thứ Hai

export const BOX = [1, 2, 4, 7, 14, 30, 60], REV = 15, PASS = .8, MAXJUMP = 5;
export const newState = ({ name = '', pin = '', course, per = 1, days = [0, 1, 2, 3, 4, 5, 6], gift = '', today }) =>
  ({ v: 1, name, pin, theme: 'auto', goal: { course, per, days, gift, start: today }, done: {}, cards: {}, days: {}, last: today, debt: 0, freezes: 2, kn: 0, gold: {}, log: [] });
const doneOf = (s, id = s.goal.course) => s.done[id] ??= {};
const cardId = (s, id) => s.goal.course + '|' + id;
const study = (s, d) => s.goal.days.includes(dow(d));
const count = (s, d, how) => Object.values(doneOf(s)).filter(x => x.d === d && (!how || x.how === how)).length;
export const isDone = (s, i) => !!doneOf(s)[i];
export const doneCount = s => Object.keys(doneOf(s)).length;
export const nextLesson = (s, c) => lessonsOf(c).findIndex((_, i) => !isDone(s, i)); // -1 là hết khóa
export const learnedCards = (s, c) => allCards(c).filter(x => s.cards[cardId(s, x.id)]);
export const cardState = (s, id) => s.cards[cardId(s, id)];

export const streak = (s, today) => {
  let n = 0, d = s.days[today] === 'done' ? today : addDays(today, -1);
  for (; ; d = addDays(d, -1)) { const x = s.days[d]; if (x === 'done') n++; else if (x !== 'rest' && x !== 'frozen') return n; }
};
// chốt các ngày đã qua: nợ bài, dùng lượt giữ chuỗi
export function settle(s, today) {
  const from = s.last; if (from >= today) return;
  for (let d = from; d < today; d = addDays(d, 1)) {
    s.debt = Math.max(0, s.debt + (study(s, d) ? s.goal.per : 0) - count(s, d));
    if (s.days[d] !== 'done') s.days[d] = study(s, d) ? 'missed' : 'rest';
  }
  s.last = today;
  const gap = []; let d = addDays(today, -1);
  for (; ['missed', 'rest', 'frozen'].includes(s.days[d]); d = addDays(d, -1)) if (s.days[d] === 'missed') gap.push(d);
  if (gap.length && s.days[d] === 'done' && gap.length <= s.freezes) { gap.forEach(x => s.days[x] = 'frozen'); s.freezes -= gap.length; }
}
export const due = (s, c, today) => learnedCards(s, c).map(x => ({ ...x, st: cardState(s, x.id) })).filter(x => x.st.due <= today).sort((a, b) => a.st.due < b.st.due ? -1 : a.st.due > b.st.due ? 1 : a.st.b - b.st.b);
export function plan(s, c, today) {
  if (s.today?.d !== today || s.today.course !== c.id) s.today = { d: today, course: c.id, rev: study(s, today) ? Math.min(REV, due(s, c, today).length) : 0, revDone: false, act: s.today?.d === today && s.today.act };
  const total = lessonsOf(c).length, on = study(s, today), learned = count(s, today, 'hoc'), left = total - doneCount(s) + learned;
  const les = Math.min(left, on ? s.goal.per + Math.min(1, Math.max(0, s.debt - count(s, today, 'nhay'))) : 0);
  const old = Object.entries(doneOf(s)).filter(([, x]) => x.d === today && x.how === 'hoc').map(([i]) => +i), next = lessonsOf(c).map((_, i) => i).filter(i => !isDone(s, i));
  const jobs = [];
  if (s.today.rev) jobs.push({ k: 'on', n: s.today.rev, done: s.today.revDone });
  for (let i = 0; i < Math.max(les, learned); i++) jobs.push({ k: 'bai', i: i < learned ? old[i] : next[i - learned], bu: on && i >= s.goal.per && i < les, done: i < learned });
  return { on, jobs, can: learned < left, // học bao nhiêu bài một ngày cũng được, mục tiêu ngày chỉ là mức tối thiểu
    complete: s.today.act && jobs.every(j => j.done), left: total - doneCount(s), total };
}
// gọi sau mỗi buổi học xong; trả true nếu vừa đủ việc trong ngày
export function closeDay(s, c, today) {
  plan(s, c, today); s.today.act = true;
  if (!plan(s, c, today).complete || s.days[today] === 'done') return false;
  s.days[today] = 'done'; const n = streak(s, today); s.best = Math.max(s.best ?? 0, n);
  if (n % 7 === 0) s.freezes = Math.min(3, s.freezes + 1);
  return true;
}
export function grade(s, id, ok, today, how = 'on') {
  const k = cardId(s, id), c = s.cards[k] ??= { b: 0, due: today, ok: 0, no: 0 };
  ok ? c.ok++ : c.no++;
  if (!ok || how === 'moi') c.b = 0; else if (how === 'nhay') c.b = Math.max(c.b, 3); else if (c.due <= today) c.b = Math.min(c.b + 1, BOX.length - 1); else return;
  c.due = addDays(today, BOX[c.b]);
}
export const markDone = (s, i, how, today, pc) => { doneOf(s)[i] ??= { d: today, how, pc }; };
export function finishDate(s, c, today) {
  const p = plan(s, c, today); let left = p.left - p.jobs.filter(j => j.k === 'bai' && !j.done).length, d = today, debt = s.debt;
  if (!p.left) return null;
  while (left > 0) { d = addDays(d, 1); if (study(s, d)) { left -= s.goal.per; if (debt > 0) { debt--; left--; } } }
  return d;
}
export const wrongs = (s, c) => learnedCards(s, c).map(x => ({ ...x, st: cardState(s, x.id) })).filter(x => x.st.no).sort((a, b) => b.st.no / (b.st.ok + b.st.no) - a.st.no / (a.st.ok + a.st.no) || b.st.no - a.st.no);

// Đồng hồ: chỉ tính lúc app đang mở và bé còn chạm vào máy
export class Clock {
  constructor(now, idle = 120000) { this.ms = {}; this.t = this.act = now; this.idle = idle; this.cur = null; }
  tick(now, on = true) { const dt = now - this.t; this.t = now; if (this.cur && on && dt > 0 && dt < 5000 && now - this.act <= this.idle) this.ms[this.cur] = (this.ms[this.cur] ?? 0) + dt; }
  touch(now) { this.tick(now); this.act = now; }
  set(part, now) { this.touch(now); this.cur = part; }
  sec() { return Object.fromEntries(Object.entries(this.ms).map(([k, v]) => [k, Math.round(v / 1000)])); }
}
export const learnSec = e => (e.sec.hoc ?? 0) + (e.sec.viet ?? 0) + (e.sec.doc ?? 0), quizSec = e => e.sec.quiz ?? 0;
export const byDay = (log, today, n) => Array.from({ length: n }, (_, i) => { const d = addDays(today, i - n + 1), es = log.filter(e => e.d === d); return { d, learn: es.reduce((a, e) => a + learnSec(e), 0), quiz: es.reduce((a, e) => a + quizSec(e), 0) }; });
export const logCsv = log => '\ufeff' + [['ngay', 'gio_bat_dau', 'gio_ket_thuc', 'loai', 'khoa', 'bai', 'giay_hoc_chu', 'giay_tap_viet', 'giay_doc_bai', 'giay_quiz', 'dung', 'tong', 'ket_qua', 'cau_sai'],
  ...log.map(e => { const h = t => { const d = new Date(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; }; return [e.d, h(e.t), h(e.end), e.type, e.course, e.name, e.sec.hoc ?? 0, e.sec.viet ?? 0, e.sec.doc ?? 0, e.sec.quiz ?? 0, e.right, e.total, e.kq, e.wrong.join(' ')]; })]
  .map(r => r.map(x => { x = String(x); if (/^[=+@-]/.test(x)) x = "'" + x; return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(',')).join('\r\n');

// ---- câu hỏi ----
export const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const tail = s => s.match(/[ぁ-ん]*$/)[0];
const pieces = m => m.toLowerCase().split(/[,(]/).map(x => x.trim().replace(/\)$/, '')).filter(Boolean);
const near = (a, b) => pieces(a).some(x => pieces(b).includes(x));
const choice = (right, others, rnd) => { const options = shuffle([right, ...others.slice(0, 3)], rnd); return { options, answer: options.indexOf(right) }; };
export function makeQ(kind, item, pool, rnd = Math.random) {
  const pick = a => a[Math.floor(rnd() * a.length)], words = pool.flatMap(i => i.words), own = item.words.length ? item.words : [{ text: item.text, reading: item.reading ?? '', meaning: item.meaning }];
  const all = words.length > 3 ? words : pool.map(i => ({ text: i.text, reading: i.reading ?? '', meaning: i.meaning }));
  const base = { kind, id: item.text, item };
  if (kind === 'doc') {
    const cs = own.filter(w => w.reading && w.reading !== w.text).map(w => ({ ...w }));
    if (item.sentence) { const h = ruby(item.sentence.text).filter(x => x.hl); if (h.some(x => x.r)) { const x = { text: h.map(x => x.t).join(''), reading: h.map(x => x.r ?? x.t).join(''), sentence: item.sentence }; cs.push(x, x); } }
    if (!cs.length) return null;
    const w = pick(cs), t = tail(w.text), seen = new Set([w.reading]);
    const others = shuffle(all, rnd).filter(x => x.reading && x.text !== w.text && !seen.has(x.reading) && seen.add(x.reading))
      .map(x => [(tail(x.text) === t ? 0 : tail(x.text).at(-1) === t.at(-1) ? 3 : 9) + Math.abs(x.reading.length - w.reading.length) - (x.reading[0] === w.reading[0] ? 1.5 : 0) - (x.reading.slice(-2) === w.reading.slice(-2) ? 1.5 : 0), x.reading]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return others.length < 2 ? null : { ...base, word: w, ...choice(w.reading, others, rnd) };
  }
  if (kind === 'nghia' || kind === 'nghe') {
    const w = pick(own); if (kind === 'nghe' && !w.reading) return null;
    const got = [w], others = [];
    for (const x of shuffle(all, rnd)) if (others.length < 3 && !got.some(g => near(g.meaning, x.meaning) || g.text === x.text || (g.reading && g.reading === x.reading))) { got.push(x); others.push(kind === 'nghe' ? x.text : x.meaning); }
    return others.length < 2 ? null : { ...base, word: w, ...choice(kind === 'nghe' ? w.text : w.meaning, others, rnd) };
  }
  if (kind === 'viet') {
    if (!item.strokes) return null;
    const ws = own.filter(w => w.text.includes(item.text) && w.reading);
    return { ...base, word: item.sentence && (rnd() < .5 || !ws.length) ? { sentence: item.sentence } : pick(ws) ?? { text: item.text, meaning: item.meaning, reading: '' } };
  }
  if (kind === 'net') {
    const n = item.strokes?.length ?? 0; if (n < 4) return null;
    const k = 1 + Math.floor(rnd() * n), others = shuffle([k - 2, k - 1, k + 1, k + 2].filter(x => x > 0 && x <= n), rnd).slice(0, 3), options = [k, ...others].sort((a, b) => a - b).map(x => 'Nét ' + x);
    return { ...base, k, options, answer: options.indexOf('Nét ' + k) };
  }
}
// âm đọc của riêng chữ đó: âm on rồi âm kun, không lấy từ ghép
export const charSay = i => i.reading || [i.on, i.kun].filter(Boolean).join('、').replace(/[()]/g, '').split('、').map(x => /^[ぁ-ん]$/.test(x) ? String.fromCharCode(x.charCodeAt(0) + 96) : x).join('、') || i.text;
// phần thưởng: bạn đầu tiên là Pikachu, sau đó chọn ngẫu nhiên bạn chưa có; đủ cả rồi thì bạn cũ quay lại
export const nextGift = (s, n, rnd = Math.random) => { const own = new Set((s.got ?? []).map(g => g.id)), all = Array.from({ length: n }, (_, i) => i + 1), free = all.filter(i => !own.has(i)), from = free.length ? free : all; return own.size ? from[Math.floor(rnd() * from.length)] : 25; };
// mỗi bài, mỗi chương, mỗi ngày ôn chỉ thưởng một lần (key)
export function award(s, { key, d, name, n }, rnd = Math.random) {
  s.got ??= []; if (s.got.some(g => g.k === key)) return null;
  const own = new Set(s.got.map(g => g.id)), id = s.next && (!own.has(s.next) || own.size >= n) ? s.next : nextGift(s, n, rnd), g = { k: key, id, d, t: name, c: s.got.length * 7, moi: 1 };
  s.got.push(g); s.next = nextGift(s, n, rnd); return g;
}
// điền từ vào câu: hai từ cùng chữ trước, rồi tới từ khác trong bài; bỏ từ gần nghĩa để chỉ có một đáp án đúng
export function fillQ(item, w, items, rnd = Math.random) {
  const has = (a, b) => ` ${a} `.includes(` ${b} `), alike = (a, b) => pieces(a).some(x => pieces(b).some(y => has(x, y) || has(y, x))), got = [w];
  for (const x of [...shuffle(item.words, rnd), ...shuffle(items.filter(i => i !== item).flatMap(i => i.words), rnd)])
    if (got.length < 4 && !got.some(g => g.text === x.text) && !w.text.includes(x.text) && !x.text.includes(w.text) && !(w.reading && w.reading === x.reading) && !alike(w.meaning, x.meaning) && !w.fill.not?.includes(x.text)) got.push(x);
  const options = shuffle(got, rnd); return got.length < 2 ? null : { kind: 'dien', item, word: w, options, answer: options.indexOf(w) };
}
export const pairs = (items, rnd = Math.random) => {
  const got = []; for (const w of shuffle(items.flatMap(i => i.words.map(w => ({ ...w, id: i.text }))), rnd)) if (got.length < 4 && w.reading && w.reading !== w.text && !got.some(g => g.reading === w.reading || g.text === w.text)) got.push(w);
  return got.length === 4 ? { kind: 'cap', pairs: got, right: shuffle([0, 1, 2, 3], rnd) } : null;
};
export const cauQ = (card, rnd = Math.random) => ({ kind: 'cau', id: card.id, q: card.cau.q, ...choice(card.cau.options[card.cau.answer], card.cau.options.filter((_, i) => i !== card.cau.answer), rnd) });
const first = (kinds, card, pool, rnd) => { if (card.cau) return cauQ(card, rnd); for (const k of [...kinds, 'doc', 'nghia', 'viet']) { const q = makeQ(k, card.item, pool, rnd); if (q) return q; } return null; };
const poolOf = c => lessonsOf(c).flatMap(l => l.items);
export function lessonQuiz(c, cards, { voice = true, rnd = Math.random } = {}) {
  const pool = poolOf(c), items = cards.filter(x => x.item).map(x => x.item), r = k => shuffle(items, rnd).map((it, i) => makeQ(typeof k === 'function' ? k(i) : k, it, pool, rnd) ?? null);
  return [...r('doc'), ...r(i => voice && i % 2 ? 'nghe' : 'nghia'), pairs(items, rnd), ...r('viet'), ...shuffle(items, rnd).map(i => makeQ('net', i, pool, rnd)).filter(Boolean).slice(0, 1), ...shuffle(cards.filter(x => x.cau), rnd).map(x => cauQ(x, rnd))].filter(Boolean);
}
export function skipQuiz(c, cards, { voice = true, rnd = Math.random } = {}) {
  const pool = poolOf(c), its = cards.filter(x => x.item), few = its.length <= 4, r = k => shuffle(its, rnd).map((x, i) => makeQ(k(i), x.item, pool, rnd));
  return [...r(() => 'doc'), ...(few ? r(i => voice && i % 2 ? 'nghe' : 'nghia') : []), ...r(() => 'viet'), ...shuffle(cards.filter(x => x.cau), rnd).map(x => cauQ(x, rnd))].filter(Boolean);
}
export const reviewQuiz = (c, cards, { voice = true, rnd = Math.random } = {}) => shuffle(cards, rnd).map((x, i) => first([['viet'], ['doc'], ['viet'], [voice ? 'nghe' : 'nghia']][((x.st?.ok ?? i) + (x.st?.no ?? 0)) % 4], x, poolOf(c), rnd)).filter(Boolean);
export const maxWrong = n => Math.floor(n * (1 - PASS) + 1e-9);

// ---- chấm nét: mọi tọa độ trên khung 109 x 109 ----
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const resample = (u, n = 24) => {
  const len = [0]; for (let i = 1; i < u.length; i++) len.push(len[i - 1] + dist(u[i], u[i - 1]));
  const L = len.at(-1); let j = 1;
  return Array.from({ length: n }, (_, i) => { const t = L * i / (n - 1); while (j < len.length - 1 && len[j] < t) j++; const f = (t - len[j - 1]) / (len[j] - len[j - 1] || 1), a = u[j - 1], b = u[j] ?? a; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; });
};
// u: các điểm bé vẽ; S: các nét mẫu đã lấy 24 điểm; k: nét đang cần viết
export function judge(u, S, k) {
  const len = p => p.slice(1).reduce((a, q, i) => a + dist(q, p[i]), 0);
  if (u.length < 2 || len(u) < 5) return 'ngan';
  const r = resample(u), mean = (a, e) => a.reduce((x, q, i) => x + dist(q, e[i]), 0) / 24;
  const cos = (a, e) => { const x = [a[23][0] - a[0][0], a[23][1] - a[0][1]], y = [e[23][0] - e[0][0], e[23][1] - e[0][1]], m = Math.hypot(...x) * Math.hypot(...y); return m < 9 ? 1 : (x[0] * y[0] + x[1] * y[1]) / m; };
  const fit = (a, e) => { const f = len(a) / len(e); return dist(a[0], e[0]) < 20 && dist(a[23], e[23]) < 20 && mean(a, e) < 13 && cos(a, e) > .3 && f > .4 && f < 2.6; };
  const m = mean(r, S[k]), ok = fit(r, S[k]);
  if (S.some((e, j) => j > k && fit(r, e) && (!ok || (mean(r, e) < m - 5 && mean(r, e) < m * .6)))) return 'thutu';
  if (ok) return 'ok';
  return fit([...r].reverse(), S[k]) ? 'nguoc' : 'sai';
}
// tên nét và cách kết thúc nét, theo ký hiệu nét của KanjiVG
const NET = { '㇐': 'nét ngang', '㇑': 'nét sổ thẳng', '㇒': 'nét phẩy', '㇓': 'nét phẩy đứng', '㇏': 'nét mác', '㇔': 'nét chấm', '㇀': 'nét hất lên', '㇕': 'nét ngang rồi gập xuống', '㇆': 'nét ngang, gập xuống, móc vào', '㇖': 'nét ngang có móc', '㇚': 'nét sổ có móc', '㇙': 'nét sổ rồi hất lên', '㇗': 'nét sổ rồi gập ngang', '㇄': 'nét sổ rồi rẽ ngang', '㇟': 'nét sổ cong có móc', '㇇': 'nét ngang rồi phẩy', '㇁': 'nét cong có móc', '㇂': 'nét xiên có móc', '㇃': 'nét cong nằm có móc', '㇛': 'nét phẩy rồi gập', '㇜': 'nét phẩy rồi gập ngang', '㇈': 'nét ngang, gập, cong có móc', '㇉': 'nét gập hai lần có móc', '㇋': 'nét ngang gập nhiều lần rồi phẩy' };
export const strokeName = t => { const n = NET[t]; return !n ? '' : n + ('㇆㇖㇚㇟㇁㇂㇃㇈㇉'.includes(t) ? ', cuối nét hất nhẹ' : '㇒㇓㇏㇀㇇㇋㇙'.includes(t) ? ', cuối nét vuốt dần' : ', cuối nét dừng bút'); };
