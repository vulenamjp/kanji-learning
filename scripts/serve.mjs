// Máy chủ nhỏ để mở app trong mạng Wi-Fi ở nhà.  Chạy: npm start
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const root = path.join(import.meta.dirname, '../app'), port = +(process.env.PORT ?? 8080);
const type = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', woff2: 'font/woff2', png: 'image/png', svg: 'image/svg+xml' };
http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400).end(); return; }
  const f = path.join(root, p.endsWith('/') ? p + 'index.html' : p);
  if (!f.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
  fs.readFile(f, (e, b) => e ? r.writeHead(404).end('Không có file này') : r.writeHead(200, { 'content-type': type[path.extname(f).slice(1)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(b));
}).listen(port, () => {
  console.log(`Trên máy này:  http://localhost:${port}`);
  for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`iPad, iPhone:  http://${a.address}:${port}  (cùng Wi-Fi)`);
});
