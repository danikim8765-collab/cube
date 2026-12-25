// 게임 한 파일(output/본그림자.html)을 만든다.  사용: FONTS=글꼴폴더 PY=fonttools가있는파이썬 node scripts/build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import os from 'node:os';
import { readSource, section, letter } from './extract.mjs';
import * as S from '../src/story.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), R = (...p) => path.join(root, ...p);
const SRC = readSource(R('input/설계서-스포일러.md'));
const fail = m => { throw new Error(m); };

// 1. 본문
const letters = {};
for (const [id, [head, who, title]] of Object.entries(S.LETTERS)) letters[id] = { ...letter(id, section(SRC, head)), who, title };

// 2. 자료
const line = p => SRC.find(l => l.startsWith(p)) ?? fail('줄 없음: ' + p);
const fcHead = line('**월식 예보표').replace(/\*\*/g, '');
const rows = [...line('부분월식 시작 20:48').split(' / ')], exp = line('설명: ');
const mk = (id, arr) => ({ id, l: arr.map((t, n) => ({ i: `${id}:${n}`, t })) });
const docs = { fc: { title: fcHead, ...mk('fc', [...rows, exp]) } };
const mapTxt = SRC[SRC.findIndex(l => l.startsWith('**천문대 그림**')) + 1];
docs.map = { title: '천문대 그림', ...mk('map', mapTxt.split(/(?<=\.) /)) };
const table = head => section(SRC, head).filter(l => l.startsWith('|')).slice(2).map(l => l.split('|').slice(1, -1).map(x => x.trim()));
docs.ppl = { title: '사람들', l: table('3. 인물').map(([name, t], n) => ({ i: `ppl:${n}`, name, t: t.replace(/ \(플레이어\)$/, '') })) };

// 3. 문장 가리키기 → 번호
const all = {};
for (const L of Object.values(letters)) for (const b of L.b) for (const x of b.l) for (const s of x === null ? [] : Array.isArray(x) ? x : [x]) all[s.i] = s.t;
for (const d of Object.values(docs)) for (const s of d.l) all[s.i] = s.t;
const id = ref => { const [d, p] = ref.split('|'); const m = Object.keys(all).filter(k => k.startsWith(d + ':') && all[k].startsWith(p)); if (m.length !== 1) fail(`문장이 ${m.length}개: ${ref}`); return m[0]; };
const ids = a => a.map(id);
const pairs = S.PAIRS.map(p => ({ ...p, a: ids(p.a), b: ids(p.b) }));
const bonus = { a: ids(S.BONUS.a), b: ids(S.BONUS.b), memo: (SRC.find(l => l.startsWith('**숨은 모순')) ?? '').match(/수첩에 "(.+?)"/)[1] };
const strikes = Object.fromEntries(Object.entries(S.STRIKES).map(([k, v]) => [k, v.map(([r, sub]) => { const i = id(r); if (sub && !all[i].includes(sub)) fail('부분 없음: ' + sub); return [i, sub ?? null]; })]));
const wrong = {}; for (const [k, n] of Object.entries(S.PEOPLE)) { const l = SRC.find(l => l.startsWith(`- ${n}: "`)); if (l) wrong[k] = l.match(/: "(.*)"$/)[1]; }
const cards = table('2단계').map(([t, c]) => [t, c]); if (cards.length !== 9) fail('시간표');
const fake = [...section(SRC, '2단계').join('\n').matchAll(/'([^']+)'/g)].map(m => m[1]); if (fake.length !== 4) fail('가짜 카드');
const stages = S.STAGES.map(s => { const o = JSON.parse(JSON.stringify(s)); if (o.f) for (const f of Object.values(o.f)) if (f.s) f.s = ids(f.s); if (o.kind === 'cards') { o.cards = cards; o.fake = fake; } return o; });
const dark = section(SRC, '4단계').filter(l => l.startsWith('> ')).slice(1).map(l => l.slice(2));
const last = section(SRC, '10-4').join('\n'), child = last.match(/"(.+?)"/)[1];
const data = { letters, docs, people: S.PEOPLE, first: S.FIRST, pairs, bonus, strikes, wrong, stages, dark, child };
export { data, all };

// 4. 글꼴: 쓰는 글자만 남긴다
const js = fs.readFileSync(R('src/game.js'), 'utf8'), css = fs.readFileSync(R('src/style.css'), 'utf8'), html = fs.readFileSync(R('src/index.html'), 'utf8');
const txt = who => Object.values(letters).filter(l => l.who === who).map(l => JSON.stringify(l.b)).join('') + (wrong[who] ?? '');
const names = Object.values(S.PEOPLE).join('') + '보내는 사람받는 ', ui = js + html + JSON.stringify(data.stages) + JSON.stringify(docs) + JSON.stringify(pairs) + bonus.memo + dark.join('') + names;
const q = JSON.stringify(letters.ng2.b.filter(b => b.k === 'q'));
const every = JSON.stringify(data) + ui;
const FONTS = [['Pencil', 'HiMelody-Regular', ui + every], ['Ms', 'NanumPenScript-Regular', txt('ms') + names], ['Jh', 'NanumBrushScript-Regular', txt('jh') + names], ['Eh', 'Gaegu-Regular', txt('eh') + names], ['Gs', 'PoorStory-Regular', txt('gs') + names],
  ['Ng', 'NanumMyeongjo-Regular', txt('ng') + names], ['Print', 'GowunBatang-Regular', txt('ij') + JSON.stringify(docs) + names], ['Log', 'Stylish-Regular', q], ['Sy', 'GamjaFlower-Regular', q], ['Title', 'SongMyung-Regular', '본그림자' + Object.values(docs).map(d => d.title).join('') + JSON.stringify(docs.fc) + '0123456789:'], ['Ui', 'GowunDodum-Regular', every]];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bg-')); let faces = '';
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + '“”‘’–—…·×▲▼◀▶←→';
for (const [name, file, text] of FONTS) {
  const t = path.join(tmp, name + '.txt'), o = path.join(tmp, name + '.woff2'); fs.writeFileSync(t, [...new Set(text + ascii)].join(''));
  execFileSync(process.env.PY, ['-m', 'fontTools.subset', path.join(process.env.FONTS, file + '.ttf'), '--text-file=' + t, '--flavor=woff2', '--output-file=' + o, '--layout-features=', '--no-hinting', '--desubroutinize'], { stdio: ['ignore', 'ignore', 'inherit'] });
  const b = fs.readFileSync(o); faces += `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${b.toString('base64')}) format("woff2");font-display:block}\n`;
  console.log('글꼴', name, (b.length / 1024 | 0) + 'KB');
}
fs.rmSync(tmp, { recursive: true });

// 5. 그림
const assets = {}; for (const f of fs.readdirSync(R('assets')).sort()) if (/\.webp$/.test(f)) assets[f.replace('.webp', '')] = 'data:image/webp;base64,' + fs.readFileSync(R('assets', f)).toString('base64');
const layout = JSON.parse(fs.readFileSync(R('assets/layout.json'), 'utf8'));

// 6. 이야기는 소스를 열어도 바로 읽히지 않게 감싼다(스포일러 방지용일 뿐 암호가 아니다)
const raw = Buffer.from(JSON.stringify(data)); for (let i = 0; i < raw.length; i++) raw[i] ^= (i * 31 + 87) & 255;
const put = (s, k, v) => s.split(k).length === 2 ? s.split(k).join(v) : fail('자리 표시 ' + k);
let out = html; out = put(out, '/*CSS*/', faces + css); out = put(out, '/*ASSETS*/', `const ASSETS=${JSON.stringify(assets)},LAYOUT=${JSON.stringify(layout)},SEALED="${raw.toString('base64')}";`); out = put(out, '/*GAME*/', js);
fs.mkdirSync(R('output'), { recursive: true }); fs.writeFileSync(R('output/본그림자.html'), out); fs.writeFileSync(path.join(process.env.DUMP ?? os.tmpdir(), 'story.json'), JSON.stringify(data));
console.log('완성', (out.length / 1048576).toFixed(2) + 'MB');
