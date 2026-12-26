// Phần dùng chung cho các màn mockup: dữ liệu mẫu, hình vẽ, thanh bên, âm thanh
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CHAPTERS = [
  ['Số đếm', '#46a202', '#337501', [['Từ 1 đến 4', '一二三四'], ['Từ 5 đến 8', '五六七八'], ['Hàng chục, trăm', '九十百千']]],
  ['Thiên nhiên', '#b45fe0', '#7f35a8', [['Ngày và đêm', '日月火水'], ['Đất và núi', '木金土山'], ['Ngoài đồng', '川田石花'], ['Cây cỏ', '草竹林森'], ['Bầu trời', '空天雨夕']]],
  ['Con người', '#00a28c', '#007565', [['Khuôn mặt', '人口目耳'], ['Tay chân', '手足男女'], ['Tên gọi', '子力名王']]],
  ['Vị trí và kích cỡ', '#0998dc', '#066ea0', [['Bốn phía', '上下左右'], ['To và nhỏ', '中大小入'], ['Hành động', '出立休見']]],
  ['Trường học', '#e0509c', '#a32f6c', [['Đi học', '学校先生'], ['Sách vở', '文字本正'], ['Một năm', '音年早村']]],
  ['Quanh em', '#d07a00', '#975900', [['Con vật, xe cộ', '犬虫貝車'], ['Đồ vật', '糸玉円気'], ['Màu sắc', '青赤白町']]],
];
// Icon: Phosphor (fill), giấy phép MIT. Riêng icon Bảng chữ dùng chữ 字 thật.
const svg = (w, body, vb = '0 0 256 256', c = 'currentColor') => `<svg aria-hidden="true" style="width:${w / 16}rem;height:${w / 16}rem" viewBox="${vb}" fill="${c}">${body}</svg>`;
const I = {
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
  chu: (w = 32) => svg(w, '<rect x="1" y="1" width="30" height="30" rx="8"/><text x="16" y="24" font-size="22" font-family="Klee One" font-weight="600" text-anchor="middle" fill="#fff">字</text>', '0 0 32 32', '#1481b8'),
};
const INK = '#3c3c3c';
const daruma = (w, mood = 'vui', both = false) => `<svg role="img" aria-label="Daruma" style="width:${w / 16}rem;height:${w / 16}rem" viewBox="0 0 200 200">
<ellipse cx="100" cy="187" rx="68" ry="8" fill="#e5e5e5"/><path d="M100 10c54 0 86 42 86 94s-32 82-86 82-86-30-86-82 32-94 86-94z" fill="#ff4b4b"/>
<path d="M186 104c0 52-32 82-86 82-28 0-50-8-64-23 60 13 122-13 134-109 10 14 16 31 16 50z" fill="#ea2b2b"/>
<path d="M100 48c42-8 64 14 64 44s-26 46-64 46-64-16-64-46 22-52 64-44z" fill="#fff3dc"/>
<path d="${mood === 'buon' ? 'M48 64c10-2 28 2 40 12-14-4-28-4-40-12zM152 64c-10-2-28 2-40 12 14-4 28-4 40-12z' : 'M50 70c8-16 28-16 40-2-12-3-26-2-40 2zM150 70c-8-16-28-16-40-2 12-3 26-2 40 2z'}" fill="${INK}"/>
<g fill="#fff" stroke="${INK}" stroke-width="3"><circle cx="76" cy="92" r="17"/><circle cx="124" cy="92" r="17"/></g><circle cx="78" cy="93" r="10" fill="${INK}"/><circle cx="81" cy="89" r="3" fill="#fff"/>${both ? `<circle cx="122" cy="93" r="10" fill="${INK}"/>` : ''}
<path d="${mood === 'buon' ? 'M88 126q12-10 24 0' : 'M84 116q16 20 32 0z'}" fill="${mood === 'buon' ? 'none' : INK}" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M100 150v26M84 156q-4 10 0 20M116 156q4 10 0 20" fill="none" stroke="#ffc800" stroke-width="7" stroke-linecap="round"/></svg>`;
// trạng thái mẫu: mặc định đã học 8 bài, #xong9 sau bài 9, #xong khi xong cả ngày
const xong9 = location.hash === '#xong9', xongNgay = location.hash === '#xong';
const done = xongNgay ? 10 : xong9 ? 9 : 8, learned = done > 8 ? 32 : 28, HASH = done > 8 ? location.hash : '';
const NAV = [['index', 'Học', I.home()], ['bang-chu', 'Bảng chữ', I.chu()], ['chuoi-ngay', 'Chuỗi ngày', I.lua()], ['bo-me', 'Bố mẹ', I.me()]];
const shell = (cur, html, under = '') => {
  document.body.innerHTML = `<div class="app"><header><div class="stats"><span style="color:#8f4e00">${I.lua(28)} ${xongNgay ? 9 : 8} ngày</span><span style="color:#806000">${I.set()} ${xongNgay ? 155 : xong9 ? 140 : 125} KN</span><span style="color:#0f6796">${I.chu()} ${learned}/80</span></div>${under}</header><main class="scroll">${html}</main>
  <footer class="tabs"><nav aria-label="Chính">${NAV.map(([h, t, i]) => `<a href="${h}.html${HASH}" ${h === cur ? 'aria-current="page"' : ''}>${i}${t}</a>`).join('')}</nav></footer></div>`;
};
// tấm trượt: chạm ra ngoài để đóng
const sheet = html => {
  $('.sheet')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="sheet"><div role="dialog" aria-modal="true">${html}</div></div>`);
  const s = $('.sheet'); s.onclick = e => { if (e.target === s || e.target.closest('[data-x]')) s.remove(); }; return s;
};
const say = t => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .8; speechSynthesis.speak(u); } catch {} };
let ac;
const ding = ok => { try { ac ??= new AudioContext(); (ok ? [660, 990] : [260, 200]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11; o.frequency.value = f; o.type = ok ? 'sine' : 'triangle'; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3); }); } catch {} };
