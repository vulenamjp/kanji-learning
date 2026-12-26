// Ô viết chữ: xem mẫu từng nét, viết theo mẫu, tự viết
import { judge, resample } from './logic.js';
import { $ } from './ui.js';
const NS = 'http://www.w3.org/2000/svg', cache = new Map();
export const sample = d => { if (!cache.has(d)) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); const L = e.getTotalLength(); cache.set(d, resample(Array.from({ length: 48 }, (_, i) => { const q = e.getPointAtLength(L * i / 47); return [q.x, q.y]; }))); } return cache.get(d); };
const P = (d, c, w, x = '') => `<path d="${d}" fill="none" style="stroke:${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const GRID = '<path d="M54.500 4v101M4 54.500h101" style="stroke:var(--grid)" stroke-width=".8" stroke-dasharray="3 3"/>';
export const demoSvg = (item, cls = '') => {
  let t = .2; const label = `Cách viết chữ ${item.text}, ${item.strokes.length} nét`;
  return `<svg class="pad ${cls}" role="img" aria-label="${label}" viewBox="0 0 109 109">${GRID}${item.strokes.map(([d]) => P(d, 'var(--ghost)', 7)).join('')}${item.strokes.map(([d]) => { const p = sample(d), len = p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), dur = .25 + len / 130, x = P(d, 'var(--pen)', 7, `class="an" pathLength="1" ${''}`).replace('style="', `style="--t:${dur.toFixed(2)}s;--d:${t.toFixed(2)}s;`); t += dur + .22; return x; }).join('')}${item.strokes.map(([d], i) => { const [x, y] = sample(d)[0]; return `<text x="${Math.min(103, Math.max(3, x - 5)).toFixed(1)}" y="${Math.min(106, Math.max(6, y - 1)).toFixed(1)}" font-size="6.500" font-weight="900" style="fill:var(--red)">${i + 1}</text>`; }).join('')}</svg>`;
};
export const markSvg = (item, k) => `<svg class="pad" style="width:min(56vw,38vh,15rem)" role="img" aria-label="Chữ ${item.text}, một nét được tô đỏ" viewBox="0 0 109 109">${GRID}${item.strokes.map(([d], i) => P(d, i === k - 1 ? 'var(--red)' : 'var(--pen)', i === k - 1 ? 8 : 6)).join('')}</svg>`;
// pad: phần tử svg; memory: không hiện mẫu; on(k, verdict, hinted): báo sau mỗi nét
export function writer(pad, item, { memory, on, done }) {
  const D = item.strokes.map(s => s[0]), S = D.map(sample); let k = 0, miss = 0, hint = false, ever = false, pts = null, pen = false, over = false;
  const draw = () => {
    const show = !memory || hint, s = S[k]?.[0];
    pad.innerHTML = GRID + D.map((d, i) => i < k ? P(d, over ? 'var(--leaf)' : 'var(--pen)', 7) : memory ? '' : P(d, 'var(--ghost)', 7)).join('') +
      (s && show ? P(D[k], '#1cb0f6', memory ? 5 : 1.3, memory ? 'opacity=".45"' : 'stroke-dasharray="3 3"') + `<circle cx="${s[0]}" cy="${s[1]}" r="5" fill="#0a7fb8"/><text x="${s[0]}" y="${s[1] + 2.2}" font-size="6.500" font-weight="900" text-anchor="middle" fill="#fff">${k + 1}</text>` : '') + '<polyline fill="none" style="stroke:var(--pen)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
  };
  const pos = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(pad.getScreenCTM().inverse()); return [q.x, q.y]; };
  pad.onpointerdown = e => { if (e.pointerType === 'pen') pen = true; if (over || pts || (pen && e.pointerType === 'touch')) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch {} pts = [pos(e)]; pts.id = e.pointerId; };
  pad.onpointermove = e => { if (pts?.id !== e.pointerId) return; for (const x of e.getCoalescedEvents?.() ?? [e]) pts.push(pos(x)); pts.push(pos(e)); $('polyline', pad).setAttribute('points', pts.map(p => p.join()).join(' ')); };
  pad.onpointercancel = e => { if (pts?.id === e.pointerId) { pts = null; draw(); } };
  pad.onpointerup = e => {
    if (pts?.id !== e.pointerId) return; const v = judge(pts, S, k); pts = null;
    if (v === 'ok') { k++; miss = 0; hint = false; over = k === D.length; draw(); on(k, v, false); if (over) done(!ever); return; }
    if (v !== 'ngan' && ++miss >= 3 && memory) hint = ever = true;
    draw(); on(k, v, hint); pad.classList.add('shake'); setTimeout(() => pad.classList.remove('shake'), 300);
  };
  draw(); on(0, '', false);
  return { hint() { if (!over) { hint = ever = true; draw(); on(k, '', true); } } };
}
