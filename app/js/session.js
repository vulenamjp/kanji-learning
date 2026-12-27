// Một buổi học: chạy lần lượt các bước, chấm điểm, đo giờ, ghi nhật ký
import { Clock, strokeName, charSay } from './logic.js';
import { plain } from './course.js';
import { app, save, today } from './store.js';
import { $, $$, esc, rb, word, sheet, say, hush, ding, I, daruma, clockTxt, jaOf } from './ui.js';
import { demoSvg, markSvg, writer } from './pad.js';
import { card, fill, BAN } from './thuong.js';
const PART = { the: 'hoc', tu: 'hoc', dien: 'hoc', ghi: 'hoc', vao: 'quiz', theo: 'viet', nho: 'viet', doan: 'doc' };
export let live = null; // buổi đang chạy, để main.js dừng khi đổi trang
const spk = (t, big = '') => `<button class="spk ${big}" data-say="${esc(t)}" aria-label="Nghe đọc">${I.loa(big ? 76 : 26)}</button>`;
const jp = s => esc(s).replace(/[\u3005-\u30ff\u3400-\u9fff]+/g, app.c.lang === 'ja' ? '<span lang="ja" style="font-size:1.12em">$&</span>' : '$&');

// type: tên ghi trong nhật ký; steps: các bước; start: bước bắt đầu; exam: quiz nhảy cóc, sai quá allow câu là dừng
export function session({ type, name, idx = -1, steps, start = 0, keep, exam = false, allow = 0, resumeTo = -1, finish, leave }) {
  const { s, c } = app, ja = jaOf(c), queue = [...steps], total = queue.length, scored = queue.filter(q => q.score).length, res = new Map(keep?.res ?? []);
  let at = start, right = keep?.right ?? 0, bad = keep?.bad ?? 0, over = false;
  const clock = new Clock(Date.now()), log = { t: Date.now(), end: Date.now(), d: today(), type, course: c.title, name, idx, sec: {}, right, total: scored, wrong: [], kq: 'Dở dang' };
  const write = () => { log.sec = clock.sec(); log.end = Date.now(); log.right = right; log.wrong = [...res].filter(([, ok]) => !ok).map(([k]) => k.startsWith('cau:') ? 'câu ' + (+k.split(':')[2] + 1) : k); if (!s.log.includes(log) && log.end - log.t > 3000) { s.log.push(log); if (s.log.length > 3000) s.log.shift(); } save(); };
  const beat = setInterval(() => { clock.tick(Date.now(), !document.hidden); if (Math.round((Date.now() - log.t) / 1000) % 10 === 0) write(); }, 1000);
  const touch = () => clock.touch(Date.now()), hide = () => { clock.tick(Date.now(), true); if (document.hidden) { hush(); write(); } };
  document.addEventListener('pointerdown', touch); document.addEventListener('visibilitychange', hide); addEventListener('pagehide', write);
  const stop = () => { clearInterval(beat); document.removeEventListener('pointerdown', touch); document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', write); hush(); live = null; };
  const quit = () => { if (!over) { clock.tick(Date.now()); write(); stop(); } };
  live = { quit, get now() { return over ? null : queue[at]; } };

  document.body.innerHTML = `<div class="les"><header class="top"><button class="x" aria-label="Thoát">${I.x()}</button><div class="bar" role="progressbar" aria-label="Tiến độ" aria-valuemin="0" aria-valuemax="100"><i style="--p:3%"></i></div></header><main class="stage"></main><footer class="foot"><div><div id="msg" aria-live="polite"></div><button id="go" class="btn">Tiếp tục</button></div></footer></div>`;
  const stage = $('.stage'), foot = $('.foot'), msg = $('#msg'), go = $('#go');
  $('.x').onclick = () => { const w = sheet(`<div style="text-align:center">${daruma(120, 'buon')}<h1>Con muốn nghỉ à?</h1><p class="mut" style="margin-top:.4rem">${resumeTo >= 0 ? 'Lần sau con học tiếp từ chỗ này. Riêng quiz thì làm lại từ câu đầu.' : 'Nghỉ bây giờ thì lần sau phải làm lại từ đầu.'}</p></div><button class="btn" data-x>Học tiếp</button><button class="btn line" id="out">Thoát</button>`); $('#out', w).onclick = () => { w.remove(); quit(); leave(); }; };
  stage.onclick = e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); };
  const bar = () => { const p = Math.round((total - (queue.length - at)) / total * 100); $('.top .bar i').style.setProperty('--p', Math.max(3, p) + '%'); $('.top .bar').setAttribute('aria-valuenow', p); };
  const button = (text, on, cls = '', off = false) => { go.hidden = !text; go.style.display = text ? '' : 'none'; go.className = 'btn ' + cls; go.textContent = text; go.disabled = off; go.onclick = on; };
  const next = () => {
    hush(); // sang câu mới thì ngừng đọc câu cũ
    if (exam && bad > allow) return end(false);
    at++; if (resumeTo >= 0) s.resume = { course: c.id, idx, at: Math.min(at, resumeTo), right: at <= resumeTo ? right : keep?.right ?? 0, bad: at <= resumeTo ? bad : keep?.bad ?? 0, res: at <= resumeTo ? [...res] : keep?.res ?? [] };
    if (resumeTo >= 0 && at === resumeTo) keep = { right, bad, res: [...res] };
    at < queue.length ? show() : end(true);
  };
  const result = (ok, note) => {
    const q = queue[at]; ding(ok); bar();
    if (q.score && !q.again) { ok ? right++ : bad++; if (q.id) res.set(q.id, ok && res.get(q.id) !== false); }
    if (!ok && !exam) queue.push({ ...q, again: true });
    foot.className = 'foot ' + (ok ? 'good' : 'bad');
    msg.innerHTML = `<h2>${ok ? 'Tuyệt vời!' : 'Chưa đúng rồi'}</h2><p>${jp(note)}${ok || exam ? '' : ' Câu này sẽ quay lại ở cuối.'}</p>`;
    button('Tiếp tục', next, ok ? '' : 'red'); go.focus({ preventScroll: true });
  };
  const tell = w => `${w.text}${w.reading && w.reading !== w.text ? ` đọc là ${w.reading}` : ''}${w.meaning ? `, nghĩa là ${w.meaning}` : ''}.`;
  const choose = (q, html, { ja: big = false, after, note, two = false } = {}) => {
    stage.innerHTML = `<section class="q"><h1>${q.again ? 'Làm lại câu này nhé' : esc(q.title)}</h1><div class="ask">${html}</div><div class="opts ${two ? 'g' : ''}">${q.options.map(o => `<button class="opt ${big ? 'ja' : ''}" ${big || /[ぁ-ん]/.test(o) ? 'lang="ja"' : ''}>${esc(o)}</button>`).join('')}</div></section>`;
    const os = $$('.opt', stage); let pick = -1; button('Kiểm tra', () => {
      const ok = pick === q.answer; os.forEach(o => o.disabled = true); os[pick].classList.replace('on', ok ? 'ok' : 'no'); os[q.answer].classList.add('ok'); after?.(); result(ok, note ?? `Đáp án đúng là: ${q.options[q.answer]}.`);
    }, '', true);
    os.forEach((o, i) => o.onclick = () => { pick = i; os.forEach((e, j) => { e.classList.toggle('on', i === j); e.setAttribute('aria-pressed', i === j); }); go.disabled = false; });
  };
  const wordRow = w => `<div class="word">${spk(w.reading || w.text)}<div><div${ja}>${word(w.text, w.reading)}</div><div class="mut">${esc(w.meaning)}</div></div></div>`;
  const sentBox = x => `<div class="sent">${spk(plain(x.text))}<div><div${ja}>${rb(x.text)}</div>${x.vi ? `<div class="mut">${esc(x.vi)}</div>` : ''}</div></div>`;
  const write1 = (q, memory) => {
    const it = q.item, n = it.strokes.length, w = q.word;
    const ask = q.kind === 'viet' ? (w.sentence ? `<div class="prompt long"${ja}>${rb(w.sentence.text, { hide: it.text })}</div>${w.sentence.vi ? `<p class="mut" style="text-align:center">${esc(w.sentence.vi)}</p>` : ''}` : `<div class="prompt"${ja}>${w.text === it.text ? '' : `<ruby>${esc(w.text).replaceAll(esc(it.text), '<span class="box" role="img" aria-label="ô trống"></span>')}<rt>${esc(w.reading)}</rt></ruby>`}${w.text === it.text ? esc(w.reading) : ''}</div><p class="mut" style="text-align:center">${esc(w.meaning)}</p>`)
      : `<b style="font-size:1.5rem;font-weight:900">${esc(it.meaning)}</b><div class="mut">${it.hv ? `Hán Việt: ${esc(it.hv)}, ` : ''}${n} nét</div>`;
    stage.innerHTML = `<section class="q"><h1>${q.again ? 'Viết lại chữ này nhé' : q.kind === 'viet' ? 'Viết chữ còn thiếu' : memory ? 'Giờ con tự viết, không nhìn mẫu' : `Viết theo từng nét`}</h1><div class="write"><div class="info"><div>${ask}</div>${memory ? '<button class="btn line tight" id="hint">Gợi ý</button>' : ''}</div><svg class="pad" role="img" aria-label="Ô viết chữ" viewBox="0 0 109 109"></svg></div></section>`;
    button('');
    const W = writer($('.pad', stage), it, { memory, on(k, v, h) {
      if (k === n) return; const nm = strokeName(it.strokes[k][1]), base = `Nét ${k + 1} trên ${n}`;
      const why = { nguoc: 'Con viết ngược chiều rồi. ', thutu: 'Nét đó để sau nhé. ', ngan: 'Nét ngắn quá. ', sai: 'Chưa đúng nét. ' }[v] ?? '';
      msg.innerHTML = `<p class="${why ? 'err' : 'mut'}">${why}${memory && !h ? `${base}.` : `${base}${nm ? ': ' + nm : ''}. Bắt đầu từ chấm xanh.`}</p>`;
    }, done(clean) {
      const h = $('#hint'); if (h) h.style.visibility = 'hidden'; say((w?.sentence ? plain(w.sentence.text) : w?.reading) || charSay(it));
      if (q.score) return result(clean, clean ? `Con viết đúng cả ${n} nét của chữ ${it.text}.` : `Con cần gợi ý khi viết chữ ${it.text}.`);
      ding(true); bar(); foot.className = 'foot good'; msg.innerHTML = `<h2>${clean ? 'Đẹp lắm!' : 'Xong rồi!'}</h2><p>${memory && !clean ? 'Lần này con cần gợi ý. Quiz sẽ hỏi lại chữ này.' : `Đủ ${n} nét, đúng thứ tự.`}</p>`; button('Tiếp tục', next); go.focus({ preventScroll: true });
    } });
    if (memory) $('#hint').onclick = () => W.hint();
  };
  const V = {
    ghi(q) { stage.innerHTML = `<section class="q"><h1>${esc(q.note.title || name)}</h1><div class="know"><p class="wide" style="white-space:pre-line;font-size:1.3rem;line-height:1.7">${esc(q.note.text)}</p></div></section>`; button('Tiếp tục', next); },
    the(q) {
      const i = q.item;
      stage.innerHTML = `<section class="q"><h1>${c.lang === 'ja' ? 'Chữ mới' : 'Mục mới'}</h1><div class="know the"><div class="duo"><div id="demo">${i.strokes ? demoSvg(i) : `<div${ja} style="font-size:${i.text.length > 3 ? 2 : 5}rem;line-height:1.2">${esc(i.text)}</div>`}</div><div class="tools">${spk(charSay(i))}${i.strokes ? `<button class="btn line tight" id="re">Xem lại nét</button>` : ''}</div></div>
      <div><p style="font-size:1.9rem;font-weight:900;line-height:1.25;margin-bottom:.8rem">${esc(i.meaning)}</p><dl class="defs" style="margin:0">${[['Hán Việt', i.hv], ['Âm on', i.on, 1], ['Âm kun', i.kun, 1], ['Cách đọc', i.reading, 1], ['Số nét', i.strokes?.length]].filter(x => x[1]).map(([a, b, j]) => `<dt>${a}</dt><dd${j ? ja : ''}>${esc(b)}</dd>`).join('')}</dl></div></div></section>`;
      if (i.strokes) $('#re').onclick = () => { $('#demo').innerHTML = demoSvg(i); };
      button('Tiếp tục', next);
    },
    theo(q) { write1(q, false); }, nho(q) { write1(q, true); }, viet(q) { write1(q, true); },
    tu(q) { const i = q.item; stage.innerHTML = `<section class="q"><h1>Từ vựng với chữ <span${ja}>${esc(i.text)}</span></h1><div class="know tu">${i.words.length ? `<div>${i.words.map(wordRow).join('')}</div>` : ''}${i.sentence ? `<div><h2 style="margin-bottom:.6rem">Ví dụ trong câu</h2>${sentBox(i.sentence)}</div>` : ''}</div></section>`; button('Tiếp tục', next); },
    dien(q) {
      const w = q.word, f = w.fill, [a, b] = f.text.split('_'), out = new Set(); let pick = -1;
      const draw = done => {
        const p = q.options[pick]; foot.className = 'foot'; msg.innerHTML = '';
        stage.innerHTML = `<section class="q"><h1>Điền từ vào câu</h1><div class="ask"><div class="prompt long"${ja}>${rb(a)}<span class="gap ${done ? 'ok' : p ? 'on' : ''}">${p ? word(p.text, p.reading) : ''}</span>${rb(b)}</div>${f.vi ? done || f.open || q.open ? `<p class="mut" style="text-align:center">${esc(f.vi)}</p>` : '<button class="btn line tight" id="vi">Xem nghĩa câu</button>' : ''}</div><div class="opts g words">${q.options.map((o, i) => `<button class="opt ${done && i === q.answer ? 'ok' : out.has(i) ? 'gone' : i === pick ? 'on' : ''}" aria-pressed="${i === pick}" ${done || out.has(i) ? 'disabled' : ''}><span${ja}>${word(o.text, o.reading)}</span><small>${esc(o.meaning)}</small></button>`).join('')}</div></section>`;
        $$('.opt', stage).forEach((e, i) => e.onclick = () => { pick = i; draw(); }); const v = $('#vi'); if (v) v.onclick = () => { q.open = true; draw(); };
        if (!done) button('Kiểm tra', check, '', pick < 0);
      };
      const check = () => {
        const p = q.options[pick]; if (pick === q.answer) { draw(true); ding(true); say(plain(a) + w.text + plain(b)); foot.className = 'foot good'; msg.innerHTML = `<h2>Tuyệt vời!</h2><p>${jp(tell(w))}</p>`; button('Tiếp tục', next); go.focus({ preventScroll: true }); return; }
        ding(false); $$('.opt', stage).forEach((e, i) => { e.disabled = true; if (i === pick) e.classList.replace('on', 'no'); }); foot.className = 'foot bad'; msg.innerHTML = `<h2>Chưa hợp với câu này</h2><p>${jp(tell(p))} Con chọn lại nhé.</p>`;
        out.add(pick); pick = -1; q.open = true; button('Chọn lại', () => draw(), 'red');
      };
      draw();
    },
    doan(q) {
      const p = q.passage; stage.innerHTML = `<section class="q"><h1>Bài đọc: ${esc(name)}</h1><div class="know doan"><div class="tools">${spk(plain(p.text))}<button class="btn line tight" id="fu" aria-pressed="true">Ẩn cách đọc</button>${p.vi ? '<button class="btn line tight" id="vi">Xem nghĩa</button>' : ''}</div><div class="read" id="tx"${ja}>${rb(p.text)}</div><p class="mut" id="dich" hidden>${esc(p.vi)}</p></div></section>`;
      $('#fu').onclick = e => { const off = $('#tx').classList.toggle('nof'); e.target.textContent = off ? 'Hiện cách đọc' : 'Ẩn cách đọc'; e.target.setAttribute('aria-pressed', !off); };
      if (p.vi) $('#vi').onclick = e => { const d = $('#dich'); d.hidden = !d.hidden; e.target.textContent = d.hidden ? 'Xem nghĩa' : 'Ẩn nghĩa'; };
      button('Con đọc xong rồi', next);
    },
    vao(q) { stage.innerHTML = `<section class="end">${daruma(190)}<h1>${exam ? 'Quiz nhảy cóc' : 'Giờ làm quiz nhé'}</h1><p>${exam ? `Có ${scored} câu. Con được sai nhiều nhất ${allow} câu.` : `Có ${q.n} câu về các chữ con vừa học. Câu nào sai sẽ quay lại ở cuối.`}</p></section>`; button('Bắt đầu', next); },
    doc(q) { const w = q.word; q.title = 'Phần gạch chân đọc là gì?'; choose(q, w.sentence ? `<div class="prompt long"${ja}>${rb(w.sentence.text, { bare: true })}</div>` : `<div class="prompt"${ja}><mark>${esc(w.text)}</mark></div>`, { two: true, after: () => say(w.sentence ? plain(w.sentence.text) : w.reading), note: tell(w) }); },
    nghia(q) { const w = q.word; q.title = 'Từ này nghĩa là gì?'; choose(q, `<div class="say">${daruma(110)}<div class="bub"><span${ja} style="font-size:${w.text.length > 4 ? 1.8 : 2.8}rem">${esc(w.text)}</span></div></div>`, { after: () => say(w.reading || w.text), note: tell(w) }); },
    nghe(q) { const w = q.word; q.title = 'Con nghe thấy từ nào?'; choose(q, spk(w.reading, 'big'), { ja: true, two: true, note: tell(w) }); say(w.reading); },
    net(q) { q.title = 'Nét màu đỏ là nét thứ mấy?'; choose(q, markSvg(q.item, q.k), { two: q.options.length % 2 === 0, note: `Đó là nét ${q.k} của chữ ${q.item.text}.` }); },
    cau(q) { q.title = q.head ?? 'Chọn đáp án đúng'; choose(q, `<div style="font-size:1.6rem;font-weight:800;text-align:center;white-space:pre-line">${jp(q.q)}</div>`); },
    cap(q) {
      let sel = null, left = 4, miss = 0; button(''); msg.innerHTML = '<p class="mut">Chạm một từ rồi chạm cách đọc của từ đó.</p>';
      stage.innerHTML = `<section class="q"><h1>${q.again ? 'Nối lại nhé' : 'Nối từ với cách đọc'}</h1><div class="opts g pairs">${q.pairs.map((p, i) => `<button class="opt ja" lang="ja" data-p="${i}" data-c="0">${esc(p.text)}</button><button class="opt" lang="ja" data-p="${q.right[i]}" data-c="1">${esc(q.pairs[q.right[i]].reading)}</button>`).join('')}</div></section>`;
      $$('.opt', stage).forEach(b => b.onclick = () => {
        if (sel === b) { b.classList.remove('on'); sel = null; return; }
        if (!sel || sel.dataset.c === b.dataset.c) { sel?.classList.remove('on'); b.classList.add('on'); sel = b; return; }
        const a = sel, ok = a.dataset.p === b.dataset.p; sel = null; a.classList.remove('on');
        [a, b].forEach(e => { e.classList.add(ok ? 'ok' : 'no'); if (ok) e.disabled = true; setTimeout(() => { e.classList.remove('ok', 'no'); if (ok) e.classList.add('gone'); }, 450); });
        if (!ok) { miss++; ding(false); } else { say(q.pairs[a.dataset.p].reading); if (--left) ding(true); else result(miss < 2, miss ? `Con nối nhầm ${miss} lần.` : 'Con nối đúng hết ngay lần đầu.'); }
      });
    },
  };
  const show = () => { const q = queue[at]; foot.className = 'foot'; msg.innerHTML = ''; clock.set(q.part ?? PART[q.kind] ?? 'quiz', Date.now()); bar(); V[q.kind](q); stage.scrollTop = 0; };
  // không sai câu nào: mở quà, gặp bạn mới, rồi mới tới bảng kết quả
  const openGift = (g, then) => {
    const b = BAN[g.id - 1], open = () => {
      stage.innerHTML = `<section class="end gap2"><p class="mut">${s.got.filter(x => x.id === g.id).length > 1 ? 'Bạn cũ quay lại thăm con' : 'Bạn mới của con'}</p>${card(g)}</section>`; fill(stage); ding(true); if (c.lang === 'ja') say(b.ja.replace(/[♀♂]/, ''));
      button('Cất vào bộ sưu tập', () => { hush(); then(); });
    };
    foot.className = 'foot'; msg.innerHTML = ''; fill(Object.assign(document.createElement('div'), { innerHTML: card(g) }));
    stage.innerHTML = `<section class="end"><button class="hop" aria-label="Mở quà">${I.qua(150)}</button><h1>Con không sai câu nào!</h1><p>Có một bạn muốn gặp con.</p></section>`; $('.hop').onclick = open; button('Mở quà', open);
  };
  const end = passed => {
    clock.tick(Date.now()); log.kq = exam ? (passed ? 'Qua' : 'Chưa qua') : 'Xong'; over = true; if (!s.log.includes(log)) s.log.push(log); log.d = today();
    if (resumeTo >= 0) delete s.resume;
    const out = finish({ passed, res, right, total: scored, pc: scored ? Math.round(right / scored * 100) : 100 }); write(); stop();
    const sec = Object.values(clock.ms).reduce((a, b) => a + b, 0) / 1000; $('.top').style.visibility = 'hidden';
    const show = () => {
    stage.innerHTML = `<section class="end">${daruma(200, passed ? 'vui' : 'buon', out.both)}<h1>${esc(out.title)}</h1>${out.text ? `<p>${esc(out.text)}</p>` : ''}<div class="tiles">${[['Kinh nghiệm', '+' + out.kn, '#ffc800', 'var(--goldT)'], ['Chính xác', (scored ? Math.round(right / scored * 100) : 100) + '%', '#58cc02', 'var(--okT)'], ['Thời gian', clockTxt(sec), '#1cb0f6', 'var(--selT)']].map(([a, b, x, d], i) => `<div class="tile" style="--i:${i};--c:${x};--d:${d}">${a}<b>${b}</b></div>`).join('')}</div></section>`;
    foot.className = 'foot'; msg.innerHTML = out.msg ? `<p>${esc(out.msg)}</p>` : ''; button(out.go, out.on);
    if (out.alt) { const b = Object.assign(document.createElement('button'), { className: 'btn line', textContent: out.alt, onclick: leave }); go.after(b); }
    };
    if (out.qua) openGift(out.qua, show); else show();
  };
  show();
}
