// Dữ liệu của bé, chỉ nằm trên máy này
import { day, settle } from './logic.js';
import { checkCourse } from './course.js';
import { setLang, note } from './ui.js';
const KEY = 'hoc:be', CK = 'hoc:khoa:';
export const app = { s: null, c: null };
export const today = () => day();
let warned = false;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(app.s)); warned = false; return true; } catch { if (!warned) { warned = true; note('Máy không lưu được', 'Bộ nhớ trình duyệt đã đầy hoặc đang bị chặn. Bố mẹ hãy lưu bản sao và xóa bớt khóa học không dùng.'); } return false; } };
export const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
let builtin;
export const loadBuiltin = async () => builtin ??= await (await fetch('courses/kanken7.json')).json();
export const customs = () => Object.keys(localStorage).filter(k => k.startsWith(CK)).map(k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }).filter(Boolean);
export const saveCourse = c => { try { localStorage.setItem(CK + c.id, JSON.stringify(c)); return true; } catch { return false; } };
export const dropCourse = id => localStorage.removeItem(CK + id);
export const openCourse = async id => { const b = await loadBuiltin(); app.c = customs().find(c => c.id === id) ?? b; if (app.s) app.s.goal.course = app.c.id; setLang(app.c.lang, app.c.id); return app.c; };
export const refresh = () => { const d = today(); if (app.s.last !== d) { settle(app.s, d); save(); } return d; };
export const theme = () => { const t = app.s?.theme ?? 'auto', dark = t === 'toi' || (t === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]').content = dark ? '#131f24' : '#ffffff'; };
export const backup = () => JSON.stringify({ format: 'hoc-moi-ngay-ban-sao', version: 1, saved: new Date().toISOString(), state: app.s, courses: customs() });
export function restore(text) {
  let b; try { b = JSON.parse(text); } catch { return 'File bị hỏng hoặc không phải bản sao.'; }
  const s = b?.state, iso = x => /^\d{4}-\d\d-\d\d$/.test(x);
  if (b?.format !== 'hoc-moi-ngay-ban-sao' || b.version !== 1 || s?.v !== 1 || !s.goal || !Array.isArray(s.log) || !iso(s.last) || !s.done || !s.cards || !s.days || !/^\d{4}$/.test(s.pin)) return 'Đây không phải file bản sao của app này.';
  const cs = []; for (const c of b.courses ?? []) { const r = checkCourse(c); if (r.errors.length) return 'Khóa học trong bản sao bị lỗi: ' + r.errors[0]; cs.push(r.course); }
  for (const c of cs) if (!saveCourse(c)) return 'Máy không đủ chỗ để khôi phục.';
  if (s.got !== undefined) s.got = Array.isArray(s.got) ? s.got.filter(g => Number.isInteger(g?.id) && g.id > 0 && g.id < 152 && typeof g.k === 'string' && iso(g.d)).map(g => ({ ...g, t: String(g.t ?? ''), c: Math.abs(g.c | 0) })) : []; if (!(s.next > 0 && s.next < 152)) delete s.next;
  app.s = s; return save() ? '' : 'Máy không đủ chỗ để khôi phục.';
}
