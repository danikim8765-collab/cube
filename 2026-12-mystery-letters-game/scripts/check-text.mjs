// 게임에 들어간 본문이 설계서와 글자 하나까지 같은지 검사한다. 사용: node scripts/check-text.mjs
import fs from 'node:fs'; import { readSource, section } from './extract.mjs'; import { LETTERS } from '../src/story.mjs';
const u = p => new URL('../' + p, import.meta.url);
const html = fs.readFileSync(u('output/본그림자.html'), 'utf8'), b = Buffer.from(html.match(/SEALED="([^"]+)"/)[1], 'base64'); for (let i = 0; i < b.length; i++) b[i] ^= (i * 31 + 87) & 255;
const D = JSON.parse(b.toString()), SRC = readSource(new URL('../input/설계서-스포일러.md', import.meta.url)); let bad = 0, n = 0;
for (const [id, [head]] of Object.entries(LETTERS)) {
  const want = section(SRC, head).filter(l => l.trim() && l.trim() !== '>').map(l => l.replace(/^(> |- )/, '')), got = D.letters[id].b.flatMap(x => x.l.filter(Boolean).map(l => Array.isArray(l) ? l.map(s => s.t).join('') : l.t));
  if (want.join('\n') !== got.join('\n')) { bad++; console.log('다름:', id); } n += want.join('').length;
}
console.log(bad ? `다른 편지 ${bad}통` : `편지 ${Object.keys(LETTERS).length}통, ${n}자 모두 설계서와 같음`); process.exitCode = bad ? 1 : 0;
