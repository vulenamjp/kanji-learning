// Dựng khóa Kanken 7 từ content/ và danh sách file để dùng offline.  Chạy: npm run build
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path';
import { parseContent } from './parse-content.mjs';
import { checkCourse } from '../app/js/course.js';
const root = path.join(import.meta.dirname, '..'); process.chdir(root);
const net = JSON.parse(fs.readFileSync('content/net/kanken7.json', 'utf8'));
const chapters = parseContent('content/kanken7');
for (const c of chapters) for (const l of c.lessons) { delete l.at; for (const i of l.items) { delete i.at; i.strokes = net[i.text]; } }
const raw = { format: 'hoc-moi-ngay', version: 1, id: 'kanken7', title: 'Kanken cấp 7', subject: 'Kanji', lang: 'ja', unit: 'chữ', chapters };
const { course, errors } = checkCourse(raw);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
fs.mkdirSync('app/mau', { recursive: true }); for (const f of fs.readdirSync('content/mau')) fs.copyFileSync('content/mau/' + f, 'app/mau/' + f);
fs.mkdirSync('app/courses', { recursive: true }); fs.writeFileSync('app/courses/kanken7.json', JSON.stringify(course));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const files = walk('app').map(f => f.slice(4)).filter(f => f !== 'sw.js' && !f.startsWith('am/') && !/(^|\/)\./.test(f)).sort();
const h = crypto.createHash('sha1'); for (const f of files) h.update(f).update(fs.readFileSync('app/' + f));
const sw = fs.readFileSync('scripts/sw.template.js', 'utf8');
h.update(sw);
fs.writeFileSync('app/sw.js', sw.replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...files])));
console.log(`${chapters.length} chương, ${chapters.flatMap(c => c.lessons).length} bài, ${chapters.flatMap(c => c.lessons.flatMap(l => l.items)).length} chữ, ${files.length} file, ${(files.reduce((a, f) => a + fs.statSync('app/' + f).size, 0) / 1e6).toFixed(2)} MB`);
