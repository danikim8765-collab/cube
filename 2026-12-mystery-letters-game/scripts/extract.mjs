// 설계서(md)에서 편지 본문을 글자 그대로 뽑아 문장 단위로 나눈다.
// 본문을 손으로 옮겨 적지 않는 것이 원칙이다. 검사는 check-text.mjs.
import fs from 'node:fs';

export function readSource(path) { return fs.readFileSync(path, 'utf8').replace(/\r/g, '').split('\n'); }

// 제목 줄로 시작하는 구역의 본문 줄들
export function section(lines, head) {
  const i = lines.findIndex(l => /^#+ /.test(l) && l.replace(/^#+ /, '').startsWith(head));
  if (i < 0) throw new Error('구역 없음: ' + head);
  const depth = lines[i].match(/^#+/)[0].length;
  let j = i + 1;
  while (j < lines.length && !(/^#+ /.test(lines[j]) && lines[j].match(/^#+/)[0].length <= depth) && lines[j] !== '---') j++;
  return lines.slice(i + 1, j).filter(l => !l.startsWith('*(제작 메모'));
}

// 문장 나누기: 마침표·물음표·느낌표 뒤 공백. 날짜(3. 17.)와 목록 번호는 나누지 않는다.
export function sentences(t) {
  const out = []; let s = 0;
  const re = /[.?!]+[)”"’']*\s+/g; let m;
  while ((m = re.exec(t))) {
    const before = t.slice(s, m.index), next = t[re.lastIndex];
    if (/\d$/.test(before) && /^\.\s/.test(m[0])) continue;
    if (!next) break;
    out.push(t.slice(s, re.lastIndex)); s = re.lastIndex;
  }
  out.push(t.slice(s));
  return out;
}

// 편지 한 통을 덩어리(문단, 목록, 인용)로
export function blocks(lines) {
  const out = []; let cur = null;
  const push = () => { if (cur) out.push(cur); cur = null; };
  for (const l of lines) {
    if (!l.trim()) { push(); continue; }
    let m;
    if ((m = l.match(/^> ?(.*)$/))) {
      const x = m[1];
      if (!cur || cur.k !== 'q') { push(); cur = { k: 'q', l: [] }; }
      if (x.trim()) cur.l.push(x);
      else cur.l.push('');
    } else if ((m = l.match(/^- (.*)$/))) {
      if (!cur || cur.k !== 'ul') { push(); cur = { k: 'ul', l: [] }; }
      cur.l.push(m[1]);
    } else {
      if (!cur || cur.k !== 'p') { push(); cur = { k: 'p', l: [] }; }
      cur.l.push(l);
    }
  }
  push();
  return out;
}

// 문장마다 고유 번호(편지id:순번)를 붙인다.
export function letter(id, lines) {
  let n = 0;
  const bs = blocks(lines).map(b => b.k === 'p'
    ? { k: 'p', l: b.l.map(line => sentences(line).map(t => ({ i: `${id}:${n++}`, t }))) }
    : { k: b.k, l: b.l.map(line => line === '' ? null : { i: `${id}:${n++}`, t: line }) });
  return { id, b: bs, n };
}

export const plain = L => L.b.map(b => b.l.map(x => x === null ? '' : Array.isArray(x) ? x.map(s => s.t).join('') : x.t).join('\n')).join('\n');
