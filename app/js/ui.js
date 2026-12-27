// Đồ dùng chung cho màn hình: chọn phần tử, icon, Daruma, tấm trượt, đọc tiếng, âm báo
import { ruby } from './course.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// chữ có furigana; bare: không hiện cách đọc của phần được đánh dấu; hide: thay chữ này bằng ô trống
export const rb = (s, { bare = false, hide } = {}) => ruby(s).map(x => {
  if (hide && x.hl && x.t === hide) return `<ruby><span class="box" role="img" aria-label="ô trống"></span><rt>${esc(x.r)}</rt></ruby>`;
  const h = x.r && !(bare && x.hl) ? `<ruby>${esc(x.t)}<rt>${esc(x.r)}</rt></ruby>` : esc(x.t); return x.hl ? `<mark>${h}</mark>` : h;
}).join('');
export const word = (w, r) => r && r !== w ? `<ruby>${esc(w)}<rt>${esc(r)}</rt></ruby>` : esc(w);
export const mins = s => s < 60 ? `${Math.round(s)} giây` : `${Math.round(s / 60)} phút`;
export const clockTxt = s => `${s / 60 | 0}:${String(Math.round(s) % 60).padStart(2, 0)}`;
const WD = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
export const dayTxt = (d, year) => { const [y, m, n] = d.split('-').map(Number); return `${WD[(new Date(y, m - 1, n).getDay() + 6) % 7]}, ${n}/${m}${year ? '/' + y : ''}`; };
export const sheet = html => {
  $('.sheet')?.remove(); const back = document.activeElement;
  document.body.insertAdjacentHTML('beforeend', `<div class="sheet"><div role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`);
  const s = $('.sheet'); s.close = () => { s.remove(); back?.isConnected && back.focus?.({ preventScroll: true }); };
  s.onclick = e => { if (e.target === s || e.target.closest('[data-x]')) s.close(); }; s.onkeydown = e => { if (e.key === 'Escape') s.close(); };
  s.firstElementChild.focus({ preventScroll: true }); return s;
};
export const note = (title, text) => sheet(`<div style="text-align:center"><h1>${esc(title)}</h1><p class="mut" style="margin-top:.5rem;white-space:pre-line">${esc(text)}</p></div><button class="btn" data-x>Đã hiểu</button>`);
let lang = 'ja'; export const setLang = l => { lang = l; };
export const hasVoice = () => { try { return speechSynthesis.getVoices().some(v => v.lang.toLowerCase().startsWith(lang)); } catch { return false; } };
// ưu tiên giọng có sẵn trong máy: giọng tải qua mạng hay chậm hoặc im ở lần đầu
const voice = () => { const v = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang)), own = v.filter(v => v.localService); return own.find(v => /kyoko|o-?ren|hattori|otoya/i.test(v.name)) ?? own.find(v => v.default) ?? own[0] ?? v[0]; };
let cur = null, wait = 0; // giữ câu đang đọc để trình duyệt không dọn mất giữa chừng
export const say = (t, left = 2) => {
  try {
    clearTimeout(wait); const S = speechSynthesis; cur = null; if (S.speaking || S.pending) S.cancel(); S.resume();
    const u = cur = new SpeechSynthesisUtterance(t), v = voice(), again = () => { if (cur === u && left) say(t, left - 1); };
    u.lang = lang === 'ja' ? 'ja-JP' : lang === 'vi' ? 'vi-VN' : lang; if (v) u.voice = v; u.rate = .8;
    u.onstart = u.onend = u.onboundary = () => { if (cur === u) clearTimeout(wait); };
    u.onerror = e => { if (cur !== u) return; clearTimeout(wait); if (e.error !== 'not-allowed') wait = setTimeout(again, 120); };
    S.speak(u); wait = setTimeout(again, left === 2 ? 900 : 2000); // có lúc máy nuốt mất câu mà không báo gì
  } catch {}
};
export const hush = () => { clearTimeout(wait); cur = null; try { speechSynthesis.cancel(); } catch {} };
let ac;
export const ding = ok => { try { ac ??= new AudioContext(); ac.resume(); (ok ? [660, 990] : [260, 200]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11; o.frequency.value = f; o.type = ok ? 'sine' : 'triangle'; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3); }); } catch {} };
// đưa file ra ngoài: iPhone, iPad dùng bảng chia sẻ, máy tính thì tải về
export const saveFile = async (name, text, type) => {
  const f = new File([text], name, { type });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); return true;
};
export const pickFile = accept => new Promise(ok => { const i = Object.assign(document.createElement('input'), { type: 'file', accept }); i.onchange = async () => ok(i.files[0] ? { name: i.files[0].name, text: await i.files[0].text() } : null); i.click(); });
export const jaOf = c => c.lang === 'ja' ? ' lang="ja"' : '';
// Icon: Phosphor (fill), giấy phép MIT. Riêng icon Bảng chữ dùng chữ 字 thật.
export const svg = (w, body, vb = '0 0 256 256', c = 'currentColor') => `<svg aria-hidden="true" style="width:${w / 16}rem;height:${w / 16}rem" viewBox="${vb}" fill="${c}">${body}</svg>`;
export const I = {
  nhay: (w = 28) => svg(w, '<path d="M256,128a15.76,15.76,0,0,1-7.33,13.34L160.48,197.5A15.91,15.91,0,0,1,136,184.16v-37.3L56.48,197.5A15.91,15.91,0,0,1,32,184.16V71.84A15.91,15.91,0,0,1,56.48,58.5L136,109.14V71.84A15.91,15.91,0,0,1,160.48,58.5l88.19,56.16A15.76,15.76,0,0,1,256,128Z"/>'),
  phat: (w = 28) => svg(w, '<path d="M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z"/>'),
  dongho: (w = 28) => svg(w, '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm56,112H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48a8,8,0,0,1,0,16Z"/>'),
  sach: (w = 28) => svg(w, '<path d="M240,56V200a8,8,0,0,1-8,8H160a24,24,0,0,0-24,23.94,7.9,7.9,0,0,1-5.12,7.55A8,8,0,0,1,120,232a24,24,0,0,0-24-24H24a8,8,0,0,1-8-8V56a8,8,0,0,1,8-8H88a32,32,0,0,1,32,32v87.73a8.17,8.17,0,0,0,7.47,8.25,8,8,0,0,0,8.53-8V80a32,32,0,0,1,32-32h64A8,8,0,0,1,240,56Z"/>'),
  home: (w = 32) => svg(w, '<path d="M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z"/>', undefined, '#ff4b4b'),
  lua: (w = 32) => svg(w, '<path d="M143.38,17.85a8,8,0,0,0-12.63,3.41l-22,60.41L84.59,58.26a8,8,0,0,0-11.93.89C51,87.53,40,116.08,40,144a88,88,0,0,0,176,0C216,84.55,165.21,36,143.38,17.85Zm40.51,135.49a57.6,57.6,0,0,1-46.56,46.55A7.65,7.65,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z"/>', undefined, '#ff9600'),
  me: (w = 32) => svg(w, '<path d="M64.12,147.8a4,4,0,0,1-4,4.2H16a8,8,0,0,1-7.8-6.17,8.35,8.35,0,0,1,1.62-6.93A67.79,67.79,0,0,1,37,117.51a40,40,0,1,1,66.46-35.8,3.94,3.94,0,0,1-2.27,4.18A64.08,64.08,0,0,0,64,144C64,145.28,64,146.54,64.12,147.8Zm182-8.91A67.76,67.76,0,0,0,219,117.51a40,40,0,1,0-66.46-35.8,3.94,3.94,0,0,0,2.27,4.18A64.08,64.08,0,0,1,192,144c0,1.28,0,2.54-.12,3.8a4,4,0,0,0,4,4.2H240a8,8,0,0,0,7.8-6.17A8.33,8.33,0,0,0,246.17,138.89Zm-89,43.18a48,48,0,1,0-58.37,0A72.13,72.13,0,0,0,65.07,212,8,8,0,0,0,72,224H184a8,8,0,0,0,6.93-12A72.15,72.15,0,0,0,157.19,182.07Z"/>', undefined, '#a35fd6'),
  sao: (w = 32) => svg(w, '<path d="M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z"/>'),
  tick: (w = 34) => svg(w, '<path d="M243.31,90.91l-128.4,128.4a16,16,0,0,1-22.62,0l-71.62-72a16,16,0,0,1,0-22.61l20-20a16,16,0,0,1,22.58,0L104,144.22l96.76-95.57a16,16,0,0,1,22.59,0l19.95,19.54A16,16,0,0,1,243.31,90.91Z"/>'),
  khoa: (w = 32) => svg(w, '<path d="M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80Zm-72,78.63V184a8,8,0,0,1-16,0V158.63a24,24,0,1,1,16,0ZM160,80H96V56a32,32,0,0,1,64,0Z"/>'),
  cup: (w = 36) => svg(w, '<path d="M232,64H208V48a8,8,0,0,0-8-8H56a8,8,0,0,0-8,8V64H24A16,16,0,0,0,8,80V96a40,40,0,0,0,40,40h3.65A80.13,80.13,0,0,0,120,191.61V216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16H136V191.58c31.94-3.23,58.44-25.64,68.08-55.58H208a40,40,0,0,0,40-40V80A16,16,0,0,0,232,64ZM48,120A24,24,0,0,1,24,96V80H48v32q0,4,.39,8ZM232,96a24,24,0,0,1-24,24h-.5a81.81,81.81,0,0,0,.5-8.9V80h24Z"/>'),
  set: (w = 32) => svg(w, '<path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z"/>', undefined, '#ffc800'),
  loa: (w = 28) => svg(w, '<path d="M160,32.25V223.69a8.29,8.29,0,0,1-3.91,7.18,8,8,0,0,1-9-.56l-65.57-51A4,4,0,0,1,80,176.16V79.84a4,4,0,0,1,1.55-3.15l65.57-51a8,8,0,0,1,10,.16A8.27,8.27,0,0,1,160,32.25ZM60,80H32A16,16,0,0,0,16,96v64a16,16,0,0,0,16,16H60a4,4,0,0,0,4-4V84A4,4,0,0,0,60,80Zm126.77,20.84a8,8,0,0,0-.72,11.3,24,24,0,0,1,0,31.72,8,8,0,1,0,12,10.58,40,40,0,0,0,0-52.88A8,8,0,0,0,186.74,100.84Zm40.89-26.17a8,8,0,1,0-11.92,10.66,64,64,0,0,1,0,85.34,8,8,0,1,0,11.92,10.66,80,80,0,0,0,0-106.66Z"/>'),
  x: (w = 28) => svg(w, '<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>'),
  xoa: (w = 30) => svg(w, '<path d="M216,40H68.53a16.12,16.12,0,0,0-13.72,7.77L9.14,123.88a8,8,0,0,0,0,8.24l45.67,76.11h0A16.11,16.11,0,0,0,68.53,216H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM165.66,146.34a8,8,0,0,1-11.32,11.32L136,139.31l-18.35,18.35a8,8,0,0,1-11.31-11.32L124.69,128l-18.35-18.34a8,8,0,1,1,11.31-11.32L136,116.69l18.34-18.35a8,8,0,0,1,11.32,11.32L147.31,128Z"/>'),
  qua: (w = 32) => svg(w, '<path d="M216,72H180.92c.39-.33.79-.65,1.17-1A29.53,29.53,0,0,0,192,49.57,32.62,32.62,0,0,0,158.44,16,29.53,29.53,0,0,0,137,25.91a54.94,54.94,0,0,0-9,14.48,54.94,54.94,0,0,0-9-14.48A29.53,29.53,0,0,0,97.56,16,32.62,32.62,0,0,0,64,49.57,29.53,29.53,0,0,0,73.91,71c.38.33.78.65,1.17,1H40A16,16,0,0,0,24,88v32a16,16,0,0,0,16,16v64a16,16,0,0,0,16,16h60a4,4,0,0,0,4-4V120H40V88h80v32h16V88h80v32H136v92a4,4,0,0,0,4,4h60a16,16,0,0,0,16-16V136a16,16,0,0,0,16-16V88A16,16,0,0,0,216,72ZM84.51,59a13.69,13.69,0,0,1-4.5-10A16.62,16.62,0,0,1,96.59,32h.49a13.69,13.69,0,0,1,10,4.5c8.39,9.48,11.35,25.2,12.39,34.92C109.71,70.39,94,67.43,84.51,59Zm87,0c-9.49,8.4-25.24,11.36-35,12.4C137.7,60.89,141,45.5,149,36.51a13.69,13.69,0,0,1,10-4.5h.49A16.62,16.62,0,0,1,176,49.08,13.69,13.69,0,0,1,171.49,59Z"/>', undefined, '#e0509c'),
  the: (w = 32) => svg(w, '<path d="M224,104v96a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V104A16,16,0,0,1,48,88H208A16,16,0,0,1,224,104ZM56,72H200a8,8,0,0,0,0-16H56a8,8,0,0,0,0,16ZM72,40H184a8,8,0,0,0,0-16H72a8,8,0,0,0,0,16Z"/>', undefined, '#e0509c'),
  hoi: (w = 32) => svg(w, '<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,168a12,12,0,1,1,12-12A12,12,0,0,1,128,192Zm8-48.72V144a8,8,0,0,1-16,0v-8a8,8,0,0,1,8-8c13.23,0,24-9,24-20s-10.77-20-24-20-24,9-24,20v4a8,8,0,0,1-16,0v-4c0-19.85,17.94-36,40-36s40,16.15,40,36C168,125.38,154.24,139.93,136,143.28Z"/>'),
  chu: (w = 32) => svg(w, '<rect x="1" y="1" width="30" height="30" rx="8"/><text x="16" y="24" font-size="22" font-family="Klee One" font-weight="600" text-anchor="middle" fill="#fff">字</text>', '0 0 32 32', '#1481b8'),
};
const INK = '#3c3c3c';
export const daruma = (w, mood = 'vui', both = false) => `<svg role="img" aria-label="Daruma" style="width:${w / 16}rem;height:${w / 16}rem" viewBox="0 0 200 200">
<ellipse cx="100" cy="187" rx="68" ry="8" style="fill:var(--line)"/><path d="M100 10c54 0 86 42 86 94s-32 82-86 82-86-30-86-82 32-94 86-94z" fill="#ff4b4b"/>
<path d="M186 104c0 52-32 82-86 82-28 0-50-8-64-23 60 13 122-13 134-109 10 14 16 31 16 50z" fill="#ea2b2b"/>
<path d="M100 48c42-8 64 14 64 44s-26 46-64 46-64-16-64-46 22-52 64-44z" fill="#fff3dc"/>
<path d="${mood === 'buon' ? 'M48 76c12-2 28-6 40-18-2 14-22 24-40 18zM152 76c-12-2-28-6-40-18 2 14 22 24 40 18z' : 'M50 70c8-16 28-16 40-2-12-3-26-2-40 2zM150 70c-8-16-28-16-40-2 12-3 26-2 40 2z'}" fill="${INK}"/>
<g fill="#fff" stroke="${INK}" stroke-width="3"><circle cx="76" cy="92" r="17"/><circle cx="124" cy="92" r="17"/></g><circle cx="78" cy="93" r="10" fill="${INK}"/><circle cx="81" cy="89" r="3" fill="#fff"/>${both ? `<circle cx="122" cy="93" r="10" fill="${INK}"/>` : ''}
<path d="${mood === 'buon' ? 'M88 126q12-10 24 0' : 'M84 116q16 20 32 0z'}" fill="${mood === 'buon' ? 'none' : INK}" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M100 150v26M84 156q-4 10 0 20M116 156q4 10 0 20" fill="none" stroke="#ffc800" stroke-width="7" stroke-linecap="round"/></svg>`;
