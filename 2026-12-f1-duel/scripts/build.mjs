// 소스를 합쳐서 인터넷 없이 열리는 ../index.html 하나를 만든다:  node build.mjs
import fs from 'node:fs'; import path from 'node:path';
const D = import.meta.dirname, R = f => fs.readFileSync(path.join(D, f), 'utf8');
const LAT = 'U+0-2FF,U+2000-22FF', KO = 'U+1100-11FF,U+3130-318F,U+AC00-D7A3';
const font = (fam, file, w) => [['latin', LAT], ['korean', KO]].map(([p, u]) => `@font-face{font-family:"${fam}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(D, `fonts/${file}-${p}.woff2`)).toString('base64')}) format("woff2");unicode-range:${u}}`).join('\n');
const js = ['tracks', 'sim', 'teams', 'car2d', 'render2d', 'pit3d', 'audio', 'main'].map(f => `// ===== ${f}.js =====\n` + R(`src/${f}.js`)).join('\n').replace(/<\/script/g, '<\\/script');
const out = R('src/page.html')
  .replace('/*FONTS*/', () => [font('Black Han Sans', 'bhs', 400), font('Plex KR', 'plex5', 500), font('Plex KR', 'plex7', 700)].join('\n'))
  .replace('/*CSS*/', () => R('src/style.css')).replace('/*THREE*/', () => R('vendor/three.pit.min.js').replace(/<\/script/g, '<\\/script')).replace('/*JS*/', () => js);
fs.writeFileSync(path.join(D, '../index.html'), out);
console.log('index.html', (out.length / 1024).toFixed(0) + 'KB');
