// Tiếng đọc. Khóa có sẵn phát từ file âm thanh kèm app (app/am), nên nghe được cả khi iPad im lặng hoặc thiếu giọng Nhật.
// Câu nào không có file (khóa tự nhập) thì nhờ giọng đọc của máy.
import { AM } from './am.js';
let lang = 'ja', own = false; export const setLang = (l, id) => { lang = l; own = id === 'kanken7'; };
const has = () => { try { return speechSynthesis.getVoices().some(v => v.lang.toLowerCase().startsWith(lang)); } catch { return false; } };
export const hasVoice = () => own || has();
// ---- file âm thanh ----
const packs = new Map(), jobs = new Map(), url = n => `am/${n}.bin?v=${AM[n]}`;
const open_ = buf => { const n = new DataView(buf).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); return { idx, buf, at: 4 + n }; };
const get = async n => {
  const c = globalThis.caches ? await caches.open('tieng') : null; let r = await c?.match(url(n));
  if (!r) { r = await fetch(url(n)); if (!r.ok) throw Error('tiếng ' + r.status); await c?.put(url(n), r.clone()).catch(() => {}); }
  packs.set(n, open_(await r.arrayBuffer()));
};
const load = n => { if (packs.has(n) || !AM[n]) return Promise.resolve(); if (!jobs.has(n)) jobs.set(n, get(n).finally(() => jobs.delete(n))); return jobs.get(n); };
// mang tiếng của các bài sắp học lên trước; 0 là tên Pokémon, bài đầu là 1
export const need = ns => { for (const n of ns) if (own || !n) load(n).catch(() => {}); };
// tải dần cả khóa về máy để học được khi mất mạng, bỏ bản tiếng cũ
let all; export const keepAll = () => all ??= (async () => {
  if (!globalThis.caches) return; const c = await caches.open('tieng'), want = new Set(AM.map((_, n) => new URL(url(n), document.baseURI).href));
  for (const k of await c.keys()) want.has(k.url) ? want.delete(k.url) : await c.delete(k);
  for (const u of want) { const r = await fetch(u); if (r.ok) await c.put(u, r); }
})().catch(() => { all = null; });
const find = t => { for (const p of packs.values()) { const x = p.idx[t]; if (x) return new Blob([new Uint8Array(p.buf, p.at + x[0], x[1])], { type: 'audio/mp4' }); } };
// một thẻ âm thanh dùng chung: iPad chỉ cho phát sau khi bé đã chạm, và nhớ theo từng thẻ
const A = new Audio(); A.preload = 'auto'; let src = '', free = false;
const IM = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQgAAAAAAAAAAAAAAA==';
const unlock = () => { if (free) return; free = true; if (!A.src) { A.src = IM; A.play().catch(() => { free = false; }); } };
for (const e of ['pointerup', 'click', 'keydown']) document.addEventListener(e, unlock, true);
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
let cur = 0; export const status = { from: '', error: '' };
const play = async (b, t, id) => {
  if (src) URL.revokeObjectURL(src); free = true; A.src = src = URL.createObjectURL(b); status.from = 'file'; status.error = '';
  try { await A.play(); } catch (e) { if (cur !== id || e.name === 'AbortError') return; status.error = e.name; if (e.name !== 'NotAllowedError') speak(t); }
};
export const say = t => {
  hush(); const id = ++cur, b = find(t); if (b) return void play(b, t, id);
  const w = [...jobs.values()]; if (!w.length) return speak(t); // đang tải thì chờ một lát
  Promise.race([Promise.allSettled(w), new Promise(r => setTimeout(r, 4000))]).then(() => { if (cur !== id) return; const b = find(t); b ? play(b, t, id) : speak(t); });
};
export const hush = () => { cur++; A.pause(); clearTimeout(wait); u0 = null; try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); } catch {} };
// ---- giọng đọc của máy ----
// ưu tiên giọng có sẵn trong máy: giọng tải qua mạng hay chậm hoặc im ở lần đầu
const voice = () => { const v = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang)), own = v.filter(v => v.localService); return own.find(v => /kyoko/i.test(v.name)) ?? own.find(v => v.default) ?? own[0] ?? v[0]; };
let u0 = null, wait = 0; // giữ câu đang đọc để trình duyệt không dọn mất giữa chừng
const speak = (t, left = 2) => {
  try {
    clearTimeout(wait); const S = speechSynthesis; u0 = null; if (S.speaking || S.pending) S.cancel(); S.resume(); status.from = 'máy'; status.error = '';
    const u = u0 = new SpeechSynthesisUtterance(t), v = voice(), again = () => { if (u0 === u && left) speak(t, left - 1); };
    u.lang = lang === 'ja' ? 'ja-JP' : lang === 'vi' ? 'vi-VN' : lang; if (v) u.voice = v; u.rate = .8;
    u.onstart = u.onend = u.onboundary = () => { if (u0 === u) clearTimeout(wait); };
    u.onerror = e => { if (u0 !== u) return; clearTimeout(wait); status.error = e.error; if (e.error !== 'not-allowed') wait = setTimeout(again, 120); };
    S.speak(u); wait = setTimeout(again, left === 2 ? 900 : 2000); // có lúc máy nuốt mất câu mà không báo gì
  } catch (e) { status.error = e.name; }
};
