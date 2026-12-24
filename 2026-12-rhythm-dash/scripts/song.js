// 곡을 WAV로 뽑고 음량을 잰다: node scripts/song.js <레벨 id> <저장 폴더>
const fs = require('fs'), E = require('../engine.js'), M = require('../music.js'), LV = require('../levels.js');
(async () => {
  const d = LV.find(l => l.id === process.argv[2]), L = E.compile(d), t = Date.now(), s = await M.render(L), [a, b] = s.ch;
  let pk = 0, nan = 0; const rms = L.secs.map(q => { const i0 = Math.floor(q.t0 * 60 / d.bpm * s.sr), i1 = Math.floor(q.t1 * 60 / d.bpm * s.sr); let e = 0; for (let i = i0; i < i1; i++) { e += a[i] * a[i]; pk = Math.max(pk, Math.abs(a[i])); if (a[i] !== a[i]) nan++; } return (10 * Math.log10(e / (i1 - i0))).toFixed(1); });
  console.log(d.name, `${Date.now() - t}ms`, 'peak', pk.toFixed(2), 'NaN', nan, '섹션별 RMS(dB)', rms.join(' '));
  if (process.argv[3]) { const n = a.length, o = Buffer.alloc(44 + n * 4); o.write('RIFF'); o.writeUInt32LE(36 + n * 4, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(2, 22); o.writeUInt32LE(s.sr, 24); o.writeUInt32LE(s.sr * 4, 28); o.writeUInt16LE(4, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { o.writeInt16LE(a[i] * 32000, 44 + i * 4); o.writeInt16LE(b[i] * 32000, 46 + i * 4); } fs.writeFileSync(`${process.argv[3]}/${d.id}.wav`, o); }
})();
