// Tự sinh bởi scripts/build.mjs. Lưu toàn bộ app vào máy để học không cần mạng.
// Trên localhost thì không lưu, và tự gỡ bản đã lưu trước đó, để luôn thấy bản mới nhất.
const V = 'hoc-e3bd9861cb', FILES = ["./","courses/kanken7.json","fonts/klee-one.woff2","fonts/nunito-latin-ext-wght-normal.woff2","fonts/nunito-latin-wght-normal.woff2","fonts/nunito-vietnamese-wght-normal.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","index.html","js/am.js","js/course.js","js/flow.js","js/logic.js","js/main.js","js/pad.js","js/pages.js","js/parent.js","js/session.js","js/store.js","js/thuong.js","js/tieng.js","js/ui.js","manifest.webmanifest","mau/khoa-mau.csv","mau/toan-mau.json","style.css"], LOCAL = /^(localhost|127\.|\[::1\])/.test(location.hostname);
const drop = keep => caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hoc-') && k !== keep).map(k => caches.delete(k))));
self.addEventListener('install', e => e.waitUntil(LOCAL ? self.skipWaiting() : caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  await drop(LOCAL ? '' : V); await self.clients.claim();
  if (LOCAL) { const cs = await self.clients.matchAll({ type: 'window' }); await self.registration.unregister(); cs.forEach(c => c.navigate(c.url).catch(() => {})); }
})()));
self.addEventListener('fetch', e => {
  if (LOCAL || e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
