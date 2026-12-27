// Các trang của bé: cài đặt lần đầu, Học, Bảng chữ, Chuỗi ngày
import * as L from './logic.js';
import { lessonsOf, plain } from './course.js';
import { app, save, today, refresh, openCourse, restore } from './store.js';
import { $, $$, esc, rb, word, sheet, note, say, I, daruma, jaOf, dayTxt, pickFile } from './ui.js';
import { demoSvg } from './pad.js';
import * as F from './flow.js';
import { BAN, anh, fill, prep, card } from './thuong.js';
import { need } from './tieng.js';
export const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const COLORS = [['#46a202', '#337501'], ['#b45fe0', '#7f35a8'], ['#00a28c', '#007565'], ['#0998dc', '#066ea0'], ['#e0509c', '#a32f6c'], ['#d07a00', '#975900']];
const NAV = [['hoc', 'Học', I.home()], ['bang-chu', 'Bảng chữ', I.chu()], ['chuoi-ngay', 'Chuỗi ngày', I.lua()], ['suu-tap', 'Sưu tập', I.the()], ['bo-me', 'Bố mẹ', I.me()]];
export const shell = (cur, html, under = '') => {
  const { s, c } = app, known = L.learnedCards(s, c).length, all = lessonsOf(c).reduce((a, l) => a + l.items.length + l.quiz.length, 0);
  document.body.innerHTML = `<div class="app"><header><div class="stats"><span style="color:var(--sunT)">${I.lua(28)} ${L.streak(s, today())} ngày</span><span style="color:var(--goldT)">${I.set()} ${s.kn} KN</span><span style="color:var(--selT)">${I.chu()} ${known}/${all}</span></div>${under}</header><main class="scroll">${html}</main>
  <footer class="tabs"><nav aria-label="Chính">${NAV.map(([h, t, i]) => `<a href="#${h}" ${h === cur ? 'aria-current="page"' : ''}>${i}${t}${h === 'suu-tap' && s.got?.some(g => g.moi) ? '<i class="cham" role="img" aria-label="có bạn mới"></i>' : ''}</a>`).join('')}</nav></footer></div>`;
};
export const dayPicker = on => `<div class="days">${DAYS.map((d, i) => `<button type="button" class="opt ${on.includes(i) ? 'on' : ''}" aria-pressed="${on.includes(i)}" data-d="${i}">${d}</button>`).join('')}</div>`;
export const bindDays = (root, on, then) => $$('.days .opt', root).forEach(b => b.onclick = () => { const i = +b.dataset.d, k = on.indexOf(i); if (k >= 0) { if (on.length === 1) return; on.splice(k, 1); } else { on.push(i); on.sort(); } b.classList.toggle('on', k < 0); b.setAttribute('aria-pressed', k < 0); then?.(); });

export function setup(done) {
  const { c } = app, n = lessonsOf(c), days = [0, 1, 2, 3, 4, 5, 6]; let per = 1;
  document.body.innerHTML = `<main class="scroll" style="height:100%;padding-top:calc(1.5rem + var(--sT));padding-bottom:calc(2rem + var(--sB))"><form class="form" style="width:min(28rem,100%);margin:auto" novalidate>
  <div style="display:flex;align-items:center;gap:1rem">${daruma(96)}<div><h1>Chuẩn bị cho bé học</h1><p class="mut">Phần này bố mẹ điền một lần.</p></div></div>
  <div class="card"><h2>${esc(c.title)}</h2><p class="mut">${n.reduce((a, l) => a + l.items.length, 0)} chữ, chia thành ${n.length} bài. Mỗi bài 3 chữ.</p></div>
  <div><label for="ten">Tên của bé</label><input class="gift" id="ten" maxlength="30" autocomplete="off"></div>
  <div><p class="lab" id="lper">Mỗi ngày học</p><div class="seg" role="group" aria-labelledby="lper">${[1, 2, 3].map(x => `<button type="button" class="opt ${x === 1 ? 'on' : ''}" data-per="${x}" aria-pressed="${x === 1}">${x * 3} chữ</button>`).join('')}</div></div>
  <div><p class="lab">Học vào các ngày</p>${dayPicker(days)}</div>
  <div class="fill"><p>Dự kiến học xong</p><div id="fin" style="font-size:1.5rem;font-weight:900"></div></div>
  <div><label for="qua">Phần thưởng khi học hết khóa (không bắt buộc)</label><input class="gift" id="qua" maxlength="80" autocomplete="off"></div>
  <div><label for="ma">Mã bố mẹ, 4 chữ số</label><input class="gift" id="ma" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-describedby="loi"><p class="small mut" style="margin-top:.4rem">Dùng để mở trang Bố mẹ: đổi mục tiêu, xem nhật ký học.</p></div>
  <p class="err" id="loi" role="alert"></p><button class="btn">Bắt đầu</button><button type="button" class="btn line" id="kp">Khôi phục từ bản sao</button></form></main>`;
  const fin = () => { const s = L.newState({ course: c.id, per, days, today: today() }); $('#fin').textContent = dayTxt(L.finishDate(s, c, today()), true); };
  bindDays(document, days, fin); $$('[data-per]').forEach(b => b.onclick = () => { per = +b.dataset.per; $$('[data-per]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); fin(); }); fin();
  $('form').onsubmit = e => {
    e.preventDefault(); const name = $('#ten').value.trim(), pin = $('#ma').value.trim(), err = !name ? ['#ten', 'Điền tên của bé nhé.'] : !/^\d{4}$/.test(pin) ? ['#ma', 'Mã bố mẹ cần đúng 4 chữ số.'] : null;
    if (err) { $('#loi').textContent = err[1]; $(err[0]).focus(); return; }
    app.s = L.newState({ name, pin, course: c.id, per, days, gift: $('#qua').value.trim(), today: today() }); if (save()) { navigator.storage?.persist?.(); done(); }
  };
  $('#kp').onclick = async () => { const f = await pickFile('.json,application/json'); if (!f) return; const e = restore(f.text); if (e) return note('Chưa khôi phục được', e); await openCourse(app.s.goal.course); done(); };
}

const wave = [0, -3, -4.6, -3, 0, 3, 4.6, 3];
export function hoc() {
  const d = refresh(), { s, c } = app, ls = lessonsOf(c), p = L.plan(s, c, d), cur = L.nextLesson(s, c), ndone = p.jobs.filter(j => j.done).length, ja = jaOf(c), fin = L.finishDate(s, c, d); save(); prep();
  const rest = !p.on && !p.jobs.length, all = p.jobs.length && ndone === p.jobs.length;
  const quests = () => `<h2>Hôm nay</h2>${p.jobs.length ? p.jobs.map((j, i) => `<button class="quest" data-j="${i}" ${j.done ? 'disabled' : ''}><span style="color:${j.done ? 'var(--green)' : 'var(--dim)'}">${j.done ? I.tick(30) : j.k === 'on' ? I.sao(34) : I.sach(34)}</span><span><b>${esc(F.jobName(j))}</b><span class="small mut" style="display:block">${j.done ? 'Xong' : 'Chạm để học'}</span></span></button>`).join('') : `<p class="mut" style="margin-top:.5rem">${rest ? 'Hôm nay là ngày nghỉ. Con muốn thì vẫn học thêm được.' : 'Con không còn việc nào. Con có thể ôn thêm.'}</p>`}${(all || !p.jobs.length) && Object.keys(s.cards).length ? '<button class="btn line tight" id="them" style="margin-top:1rem">Ôn thêm</button>' : ''}`;
  const goal = `<h2>Mục tiêu</h2><div class="row" style="margin-top:.6rem">${daruma(84, 'vui', cur < 0)}<div style="flex:1"><p>${esc(c.title)}</p><div class="bar" style="margin:.4rem 0 .3rem"><i style="--p:${(p.total - p.left) / p.total * 100}%;background:var(--leaf)"></i></div><p class="small mut">${p.total - p.left}/${p.total} bài${fin ? `, xong khoảng ${dayTxt(fin, true).split(', ')[1]}` : ''}</p></div></div>`;
  let n = -1;
  const path = c.chapters.map((ch, u) => { const [a, b] = COLORS[u % 6], got = ch.lessons.every((_, i) => L.isDone(s, n + 1 + i)), gold = s.gold[c.id + ':' + u]; return `<section class="unit" style="--c:${a};--d:${b}"><header class="ban"><div><h2>Chương ${u + 1}: ${esc(ch.title)}</h2></div></header><div class="path">${
    ch.lessons.map((l, i) => { n++; const st = L.isDone(s, n) ? 'done' : n === cur ? 'now' : 'lock';
      return `<div class="stop ${st === 'now' ? 'now' : ''}" style="left:${wave[i % 8]}rem">${st === 'now' ? `<div class="tip" data-tip style="color:var(--ink)">${s.resume?.idx === n && s.resume.course === c.id ? 'Học tiếp' : 'Bắt đầu'}</div>` : ''}<button class="node ${st === 'lock' ? 'lock' : ''}" aria-label="Bài ${n + 1}: ${esc(l.title)}${st === 'done' ? ', đã học' : st === 'lock' ? ', chưa mở' : ''}" data-n="${n}">${st === 'done' ? I.tick() : st === 'now' ? I.sao(38) : I.khoa()}</button></div>`; }).join('')
  }<div class="stop ${gold ? 'gold' : ''}" style="left:${wave[ch.lessons.length % 8]}rem"><button class="node ${got ? '' : 'lock'}" aria-label="Kiểm tra chương ${u + 1}" data-c="${u}">${I.cup()}</button></div></div></section>`; }).join('');
  shell('hoc', `<div class="home"><div>${path}</div><aside class="rail"><div class="card">${quests()}</div><div class="card">${goal}</div></aside></div>`,
    `<button class="today"><span>Hôm nay</span><span class="bar"><i style="--p:${p.jobs.length ? ndone / p.jobs.length * 100 : 100}%"></i></span><span class="mut">${p.jobs.length ? `${ndone}/${p.jobs.length} việc` : rest ? 'ngày nghỉ' : 'xong'}</span></button>`);
  const bind = r => { $$('[data-j]', r).forEach(b => b.onclick = () => F.startJob(p.jobs[+b.dataset.j])); const t = $('#them', r); if (t) t.onclick = F.review; };
  bind($('.rail')); $('.today').onclick = () => bind(sheet(`<div>${quests()}</div><div class="card">${goal}</div><button class="btn" data-x>Đóng</button>`));
  $$('[data-c]').forEach(b => b.onclick = () => { const u = +b.dataset.c, ok = !b.classList.contains('lock'), g = s.gold[c.id + ':' + u]; const w = sheet(`<div style="text-align:center"><p class="mut">Chương ${u + 1}</p><h1>Kiểm tra chương</h1><p class="mut" style="margin-top:.6rem">${ok ? g ? 'Con đã được cúp vàng. Con làm lại lúc nào cũng được.' : 'Đúng từ 80% thì được cúp vàng.' : 'Học xong các bài trong chương để mở.'}</p></div>${ok ? '<button class="btn" id="go">Làm bài</button>' : '<button class="btn line" data-x>Đã hiểu</button>'}`); if (ok) $('#go', w).onclick = () => F.chapter(u); });
  $$('[data-n]').forEach(b => b.onclick = () => {
    const i = +b.dataset.n, l = ls[i], done = L.isDone(s, i), now = i === cur, chars = l.items.map(x => x.text).join(l.items.some(x => x.text.length > 1) ? ', ' : ''), to = now ? i + 1 : i, jump = to - cur, tried = s.tried?.[F.skipKey(to)] === d;
    const got = done && s.done[c.id][i];
    const text = done ? `${got.how === 'nhay' ? 'Con đã nhảy qua bài này' : 'Con đã học bài này'} ngày ${dayTxt(got.d).split(', ')[1]}${got.pc != null ? `, đúng ${got.pc}%` : ''}.` : now ? '' : jump > L.MAXJUMP ? `Mỗi lần nhảy được nhiều nhất ${L.MAXJUMP} bài.` : `Con làm được quiz của bài ${cur + 1}${jump > 1 ? ` đến bài ${i}` : ''} thì nhảy tới đây.`;
    const can = !done && jump >= 1 && jump <= L.MAXJUMP;
    const w = sheet(`<div style="text-align:center"><p class="mut">Bài ${i + 1}</p><h1>${esc(l.title)}</h1>${chars ? `<p${ja} style="font-size:${chars.length > 6 ? 1.3 : 2.6}rem;letter-spacing:.2em;margin:.4rem -.2em 0 0">${esc(chars)}</p>` : ''}${text ? `<p class="mut" style="margin-top:.6rem">${text}</p>` : ''}${can && tried ? '<p class="mut" style="margin-top:.6rem">Hôm nay con đã thử quiz nhảy cóc này. Mai thử lại nhé.</p>' : ''}</div>
    ${done ? '<button class="btn" id="on">Ôn bằng quiz</button><button class="btn line" id="xem">Xem lại bài</button>' : ''}${now ? `<button class="btn" id="go">${s.resume?.idx === i && s.resume.course === c.id ? 'Học tiếp' : 'Bắt đầu'}</button>` : ''}${can && !tried ? `<button class="btn line" id="nhay">${I.nhay(24)}<span style="margin-left:.5rem">${now ? 'Con biết rồi, làm quiz' : 'Quiz nhảy cóc'}</span></button>` : ''}${!done && !now && !(can && !tried) ? '<button class="btn line" data-x>Đã hiểu</button>' : ''}`);
    for (const [id, f] of [['on', F.again], ['xem', F.reread], ['go', F.lesson]]) { const e = $('#' + id, w); if (e) e.onclick = () => f(i); }
    const e = $('#nhay', w); if (e) e.onclick = () => F.skip(to);
  });
  const tip = $('[data-tip]'); if (tip) tip.onclick = () => $('.now .node').click();
  const sc = $('.scroll'), jump = () => { const e = $('.now'); if (e && sc.isConnected) sc.scrollTop += e.getBoundingClientRect().top - innerHeight * .45; }; jump(); document.fonts?.ready.then(jump);
}

export const itemSheet = it => {
  need([lessonsOf(app.c).findIndex(l => l.items.includes(it)) + 1]); const { s, c } = app, ja = jaOf(c), st = L.cardState(s, it.text);
  const w = sheet(`<div class="duo">${it.strokes ? `<div id="demo">${demoSvg(it)}</div>` : ''}<div><p style="font-size:1.6rem;font-weight:900;line-height:1.2">${esc(it.meaning)}</p>${it.on || it.kun || it.reading ? `<button class="spk" style="margin-top:.5rem" data-say="${esc(L.charSay(it))}" aria-label="Nghe âm đọc của chữ">${I.loa(24)}</button>` : ''}<dl class="defs" style="margin:.5rem 0 0">${[['Hán Việt', it.hv], ['On', it.on, 1], ['Kun', it.kun, 1], ['Đọc', it.reading, 1], ['Số nét', it.strokes?.length]].filter(x => x[1]).map(([a, b, j]) => `<dt>${a}</dt><dd${j ? ja : ''}>${esc(b)}</dd>`).join('')}</dl></div></div>
  <div>${it.words.map(x => `<div class="word"><button class="spk" data-say="${esc(x.reading || x.text)}" aria-label="Nghe đọc">${I.loa(24)}</button><div><div${ja}>${word(x.text, x.reading)}</div><div class="mut">${esc(x.meaning)}</div></div></div>`).join('')}</div>
  ${it.sentence ? `<div class="sent"><button class="spk" data-say="${esc(plain(it.sentence.text))}" aria-label="Nghe câu">${I.loa(24)}</button><div><div${ja}>${rb(it.sentence.text)}</div><div class="mut">${esc(it.sentence.vi)}</div></div></div>` : ''}
  <p class="small mut">${st ? `Trả lời đúng ${st.ok} lần, sai ${st.no} lần. Ôn lại ngày ${dayTxt(st.due).split(', ')[1]}.` : 'Con chưa học chữ này.'}</p><button class="btn" data-x>Đóng</button>`);
  const cl = w.onclick; w.onclick = e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); else if (e.target.closest('#demo')) $('#demo', w).innerHTML = demoSvg(it); else cl(e); };
};
export function suuTap() {
  refresh(); need([0]); const { s, c } = app, got = [...(s.got ?? [])].reverse(), own = [...new Map(got.map(g => [g.id, g])).keys()].map(id => got.filter(g => g.id === id)), left = BAN.length - own.length;
  shell('suu-tap', `<div class="wrap"><div><h1>Bộ sưu tập của ${esc(s.name)}</h1><div class="row" style="margin-top:.6rem"><div class="bar" role="img" aria-label="${own.length} trên ${BAN.length} bạn" style="flex:1"><i style="--p:${own.length / BAN.length * 100}%"></i></div><b>${own.length}/${BAN.length}</b></div><p class="mut" style="margin-top:.6rem">${own.length ? 'Chạm vào một bạn để nghe tên và đọc lại lời nhắn.' : 'Làm quiz không sai câu nào để gặp bạn đầu tiên.'}</p></div>
  <div class="pks">${own.map(([g, ...r]) => `<button class="pk" data-id="${g.id}">${anh(g.id)}<b lang="ja">${esc(BAN[g.id - 1].ja)}</b>${g.moi ? '<span class="chip ok">Mới</span>' : r.length ? `<span class="chip">${r.length + 1} lần</span>` : ''}</button>`).join('')}${`<div class="pk chua"><span class="anh">${I.hoi(40)}</span><b>Chưa gặp</b></div>`.repeat(Math.min(left, Math.max(3, 8 - own.length)))}</div>
  <section class="card"><h2>Cách gặp bạn mới</h2><p class="mut" style="margin-top:.4rem">Làm hết quiz mà không sai câu nào: bài mới, ôn bài cũ, ôn chữ mỗi ngày, kiểm tra chương hoặc quiz nhảy cóc. Mỗi bài được thưởng một lần, bài nào lỡ sai thì ôn lại để nhận.</p></section></div>`);
  fill($('.pks')); if (got.some(g => g.moi)) { s.got.forEach(g => delete g.moi); save(); }
  $$('[data-id]').forEach(b => b.onclick = () => { const g = got.find(x => x.id === +b.dataset.id), ten = BAN[g.id - 1].ja.replace(/[♀♂]/, ''), w = sheet(`<div class="xem">${card(g)}<p class="small mut">${esc(g.t)}, ${dayTxt(g.d, true)}</p></div>${c.lang === 'ja' ? `<button class="btn line" id="doc">${I.loa(24)}<span style="margin-left:.5rem">Nghe tên</span></button>` : ''}<button class="btn" data-x>Đóng</button>`); fill(w); const d = $('#doc', w); if (d) d.onclick = () => say(ten); });
}
export function bangChu() {
  refresh(); const { s, c } = app, ja = jaOf(c), known = L.learnedCards(s, c).filter(x => x.item).length, items = lessonsOf(c).flatMap(l => l.items);
  shell('bang-chu', `<div class="wrap"><div><h1>${esc(c.title)}</h1><p class="mut">${items.length ? `Con đã học ${known} trên ${items.length} ${esc(c.unit)}. Chạm vào để xem lại. Thanh vàng đầy là đã nhớ chắc.` : 'Khóa này chỉ có câu hỏi.'}</p></div>${c.chapters.map(ch => { const its = ch.lessons.flatMap(l => l.items); return !its.length ? '' : `<section><h2 style="margin-bottom:.75rem">${esc(ch.title)}</h2><div class="chars">${its.map(it => { const st = L.cardState(s, it.text), n = it.text.length; return `<button class="ch ${st ? '' : 'off'} ${n > 3 ? 's' : n > 1 ? 'm' : ''}"${ja} data-t="${esc(it.text)}" aria-label="${esc(it.text)}, ${esc(it.meaning)}">${esc(it.text)}<div class="bar"><i style="--p:${st ? Math.max(15, st.b / 5 * 100) : 0}%"></i></div></button>`; }).join('')}</div></section>`; }).join('')}</div>`);
  const m = new Map(items.map(i => [i.text, i])); $('.wrap').onclick = e => { const b = e.target.closest('[data-t]'); if (b) itemSheet(m.get(b.dataset.t)); };
}
export function chuoiNgay(off = 0) {
  const d = refresh(), { s, c } = app, n = L.streak(s, d), did = s.days[d] === 'done', p = L.plan(s, c, d), [y, m] = d.split('-').map(Number), f = new Date(y, m - 1 + off, 1, 12), key = i => L.day(new Date(f.getFullYear(), f.getMonth(), i, 12)), len = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), lead = (f.getDay() + 6) % 7;
  const st = k => { const x = s.days[k]; return x === 'done' ? 'd' : x === 'frozen' || (x === 'rest') ? 'f' : ''; };
  const cells = Array.from({ length: len }, (_, i) => { const k = key(i + 1), v = st(k), col = (i + lead) % 7, a = v ? [v, (!st(key(i)) || !col || !i) && 'l', (!st(key(i + 2)) || col === 6 || i === len - 1) && 'r'] : []; return `<b class="${[...a, k === d && 't'].filter(Boolean).join(' ')}" aria-label="Ngày ${i + 1}${v === 'd' ? ', đã học' : v ? ', nghỉ hoặc giữ chuỗi' : ''}">${i + 1}</b>`; }).join('');
  const more = L.nextLesson(s, c), job = p.jobs.find(j => !j.done), first = s.goal.start.slice(0, 7);
  shell('chuoi-ngay', `<div class="wrap"><div class="hero"><div><strong>${n}</strong><h1>ngày học liên tiếp</h1><p>${did ? 'Con đã xong việc hôm nay. Con muốn thì cứ học thêm nhé!' : !p.on ? 'Hôm nay là ngày nghỉ, chuỗi vẫn giữ nguyên.' : `Học xong hôm nay để thành ${n + 1} ngày.`}</p></div>${did ? daruma(112, 'vui', L.nextLesson(s, c) < 0) : I.lua(104)}</div>
  <div class="two"><section class="card"><div class="nav2"><button id="pv" aria-label="Tháng trước" ${key(1).slice(0, 7) <= first ? 'disabled' : ''}>‹</button><h2>Tháng ${f.getMonth() + 1}, ${f.getFullYear()}</h2><button id="nx" aria-label="Tháng sau" ${off >= 0 ? 'disabled' : ''}>›</button></div><div class="cal" style="margin-top:.5rem">${DAYS.map(x => `<span class="mut small">${x}</span>`).join('')}${'<b></b>'.repeat(lead)}${cells}</div><p class="small mut" style="margin-top:.875rem">Cam là ngày đã học. Xanh là ngày nghỉ hoặc ngày được giữ chuỗi.</p></section>
  <div class="col"><section class="card"><h2>${s.freezes ? `Còn ${s.freezes} lượt giữ chuỗi` : 'Hết lượt giữ chuỗi'}</h2><p class="mut" style="margin-top:.375rem">Lỡ một ngày thì app tự dùng một lượt. Học đủ 7 ngày liền được thêm một lượt.</p></section><section class="card"><h2>Phần thưởng</h2><div style="display:flex;align-items:center;gap:.875rem;margin-top:.5rem">${daruma(84, 'vui', L.nextLesson(s, c) < 0)}<p class="mut">${s.goal.gift ? esc(s.goal.gift) + ', khi con học hết khóa.' : 'Học hết khóa thì Daruma có đủ hai mắt.'}</p></div></section>${job ? `<button class="btn" id="go">${s.days[d] ? 'Học tiếp' : 'Học bài hôm nay'}</button>` : `${more >= 0 ? `<button class="btn" id="them">Học thêm bài ${more + 1}</button>` : ''}<a class="btn line" href="#hoc">Về trang học</a>`}</div></div></div>`);
  $('#pv').onclick = () => chuoiNgay(off - 1); $('#nx').onclick = () => chuoiNgay(off + 1); if (job) $('#go').onclick = () => F.startJob(job); else if (more >= 0) $('#them').onclick = () => F.lesson(more);
}
