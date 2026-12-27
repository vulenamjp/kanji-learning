import { app, read, save, openCourse, refresh, theme, today } from './store.js';
import { live } from './session.js';
import { setup, hoc, bangChu, chuoiNgay, suuTap } from './pages.js';
import { pin } from './parent.js';
import { $ } from './ui.js';
import { keepAll } from './tieng.js';
const PAGES = { '#hoc': hoc, '#bang-chu': bangChu, '#chuoi-ngay': () => chuoiNgay(), '#suu-tap': suuTap, '#bo-me': pin };
let shown = '', fresh = false;
const show = () => { live?.quit(); if (fresh) return location.reload(); $('.sheet')?.remove(); shown = today(); theme(); if (!app.s) return setup(show); (PAGES[location.hash] ?? hoc)(); };
addEventListener('hashchange', show);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
// sang ngày mới khi app vẫn mở
document.addEventListener('visibilitychange', () => { if (!document.hidden && app.s && !live && shown !== today()) show(); });
try { speechSynthesis.getVoices(); } catch {}
try {
  app.s = read(); await openCourse(app.s?.goal.course ?? 'kanken7'); if (app.s) { refresh(); save(); } show(); setTimeout(keepAll, 3000);
} catch (e) { console.error(e); document.body.innerHTML = '<main style="padding:2rem"><h1>Chưa mở được bài học</h1><p>Kiểm tra mạng rồi mở lại app nhé.</p></main>'; }
// có bản mới thì tự nạp lại, nhưng không cắt ngang lúc bé đang học
if ('serviceWorker' in navigator && !/^(localhost|127\.|\[::1\])/.test(location.hostname)) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (live) fresh = true; else location.reload(); });
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
}
