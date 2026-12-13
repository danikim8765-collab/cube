/* 글을 HTML로: **굵게**, __밑줄__, 줄바꿈. 수식: $…$ (글 속), $$…$$ (한 줄 가운데) → KaTeX.
   앱(app.js)과 프린트(print.html)가 같이 쓴다. KaTeX(vendor/katex)를 먼저 불러 둔다. */
window.MD = (() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 긴 유도식은 ⇒ 와 \qquad 자리에서 줄을 나눈다 (왼쪽 정렬).
const brk = src => {
  const lines = [];
  src.split(/\s*\\quad\\Rightarrow\\quad\s*/).forEach((part, i) => part.split(/,?\s*\\qquad\s*/).forEach((q, j) => lines.push((i && !j ? '\\Rightarrow\\ ' : '') + '&' + q)));
  return lines.length > 1 ? '\\begin{aligned}' + lines.join('\\\\[3pt]') + '\\end{aligned}' : src;
};
const tex = (src, display) => {
  if (display) src = brk(src);
  else if (/\\frac|\\sqrt/.test(src)) src = '\\displaystyle ' + src; // 글 속 분수도 크게 (작으면 안 읽힘)
  try { return window.katex ? katex.renderToString(src, { displayMode: display, throwOnError: false, strict: false, output: 'html' }) : esc(src); }
  catch (e) { return esc(src); }
};
const md = s => {
  const m = [];
  let t = String(s ?? '').replace(/\n[ \t]+/g, '\n').replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (x, d, i) => { m.push(d != null ? [d, true] : [i, false]); return `\u0000${m.length - 1}\u0001`; });
  t = t.replace(/\n*(\u0000(\d+)\u0001)\n*/g, (x, ph, k) => m[k][1] ? ph : x);
  return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/\n/g, '<br>')
    .replace(/\u0000(\d+)\u0001/g, (x, k) => tex(m[k][0], m[k][1]));
};
return md;
})();
