// Dựng màn hình mockup: điền dữ liệu vào khuôn, gắn nút bấm, co giãn cho vừa cửa sổ.
class Screen {
  setState(s) { this.state = { ...this.state, ...s }; this.draw(); }
  renderVals() { return {}; }
  draw() {
    const root = document.getElementById('screen');
    this.tpl ??= document.getElementById('tpl').innerHTML;
    const v = this.renderVals(), fns = [];
    const get = (o, p) => p.trim().split('.').reduce((a, k) => a?.[k], o);
    const fill = (t, scope) => t
      .replace(/onclick="{{(.*?)}}"/gi, (_, p) => `data-fn="${fns.push(get(scope, p)) - 1}"`)
      .replace(/{{(.*?)}}/g, (_, p) => get(scope, p));
    const html = this.tpl
      .replace(/<sc-for list="{{(.*?)}}" as="(\w+)"[^>]*>([\s\S]*?)<\/sc-for>/g, (_, l, as, t) => get(v, l).map(x => fill(t, { [as]: x })).join(''))
      .replace(/<sc-if value="{{(.*?)}}"[^>]*>([\s\S]*?)<\/sc-if>/g, (_, c, t) => get(v, c) ? t : '');
    const gift = root.querySelector('input')?.value;
    root.innerHTML = fill(html, v);
    if (gift !== undefined) root.querySelector('input').value = gift;
    root.querySelectorAll('[data-fn]').forEach(b => b.onclick = fns[b.dataset.fn]);
  }
}
const fit = () => { document.getElementById('screen').style.zoom = Math.min(innerWidth / 1180, innerHeight / 820); };
addEventListener('resize', fit);
addEventListener('DOMContentLoaded', fit);
