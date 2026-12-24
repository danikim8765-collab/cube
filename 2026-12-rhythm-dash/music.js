/* 쿵짝 대시 음악: 채보의 탭 자리에 멜로디 음을 놓고, 드럼과 베이스와 화음을 얹어 한 곡을 통째로 합성한다. */
(function (root) {
'use strict';
const SR = 32000, TAU = Math.PI * 2;
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], phryg: [0, 1, 3, 5, 7, 8, 10] };
const DR = {
  soft: { k: 'x.......x.......', s: '................', h: '..x...x...x...x.' },
  four: { k: 'x...x...x...x...', s: '....x.......x...', h: 'g.x.g.x.g.x.g.x.' },
  half: { k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x.x.' },
  break: { k: 'x.....x...x.....', s: '....x.......x..g', h: 'x.x.x.x.x.x.x.x.' },
  dnb: { k: 'x.........x.....', s: '....x.......x...', h: 'x.xgx.x.x.xgx.x.' },
};
const BS = { off: '..x...x...x...x.', eight: 'x.x.x.x.x.x.x.x.', reese: 'x.....x...x.....', long: 'x...............' };
const hz = m => 440 * 2 ** ((m - 69) / 12);
let ns = 1; const noise = () => { ns = ns * 16807 % 2147483647; return ns / 1073741823.5 - 1; };
const saw = p => 2 * (p - Math.floor(p + .5)), sq = p => (p - Math.floor(p)) < .5 ? 1 : -1;
const make = (sec, f) => { const n = Math.floor(sec * SR), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = f(i / SR, i); const e = Math.min(n, 200); for (let i = 0; i < e; i++) b[n - 1 - i] *= i / e; return b; };

const INST = {
  kick: () => { let p = 0; return make(.34, t => { p += (46 + 150 * Math.exp(-t * 34)) / SR; return Math.tanh(Math.sin(p * TAU) * 1.7) * Math.exp(-t * 8.5) + noise() * .25 * Math.exp(-t * 300); }); },
  snare: () => { let lp = 0; return make(.24, t => { const n = noise(); lp += (n - lp) * .25; return (n - lp) * .75 * Math.exp(-t * 19) + Math.sin(TAU * (185 * t + 6 * (1 - Math.exp(-t * 40)) / 4)) * .55 * Math.exp(-t * 26); }); },
  hat: () => { let a = 0; return make(.06, t => { const n = noise(), h = n - a; a = n; return h * .5 * Math.exp(-t * 70); }); },
  crash: () => { let a = 0; return make(1.7, t => { const n = noise(), h = n - a * .9; a = n; return h * .5 * Math.exp(-t * 2.8); }); },
  boom: () => { let p = 0; return make(1.2, t => { p += (34 + 70 * Math.exp(-t * 7)) / SR; return Math.sin(p * TAU) * Math.exp(-t * 3); }); },
  bass: (m, d) => { const f = hz(m); let a = 0, b = 0; return make(d, t => { const x = saw(f * t) * .7 + sq(f * t) * .3, c = .05 + .3 * Math.exp(-t * 11); a += (x - a) * c; b += (a - b) * c; return Math.tanh((b * 1.5 + Math.sin(TAU * f * t) * .6) * 1.3) * Math.min(1, t * 300) * Math.exp(-t * .8); }); },
  reese: (m, d) => { const f = hz(m); let a = 0, b = 0; return make(d, t => { const x = saw(f * t) + saw(f * 1.012 * t + .3) + saw(f * .989 * t + .7), c = .07 + .05 * Math.sin(TAU * 2.9 * t); a += (x * .5 - a) * c; b += (a - b) * c; return Math.tanh(b * 2 + Math.sin(TAU * f * t) * .5) * Math.min(1, t * 300); }); },
  saw: (m, d) => { const f = hz(m); let a = 0; return make(d + .12, t => { const x = saw(f * t) + saw(f * 1.006 * t + .4) + saw(f * .994 * t + .8) + sq(f * .5 * t) * .5, c = .16 + .5 * Math.exp(-t * 9); a += (x * .3 - a) * Math.min(1, c); return a * Math.min(1, t * 400) * (t < d ? .75 + .25 * Math.exp(-t * 8) : .75 * Math.exp(-(t - d) * 40)); }); },
  square: (m, d) => { const f = hz(m); let a = 0; return make(d + .1, t => { const v = 1 + .004 * Math.sin(TAU * 5.5 * t) * Math.min(1, t * 4), x = sq(f * t * v) + sq(f * 1.005 * t) * .6; a += (x * .34 - a) * .5; return a * Math.min(1, t * 400) * Math.exp(-t * 3.2) * (t < d ? 1 : Math.exp(-(t - d) * 40)); }); },
  bell: m => { const f = hz(m); return make(.9, t => (Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 9) * Math.sin(TAU * f * 3 * t)) + .35 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 6)) * .6 * Math.min(1, t * 500) * Math.exp(-t * 4.6)); },
  pluck: m => { const f = hz(m); let a = 0; return make(.2, t => { a += ((saw(f * t) + sq(f * t) * .4) * .5 - a) * (.08 + .5 * Math.exp(-t * 28)); return a * Math.min(1, t * 500) * Math.exp(-t * 15); }); },
  pad: (m, d) => { const f = hz(m); let a = 0, b = 0; return make(d, t => { const x = saw(f * t) + saw(f * 1.008 * t + .2) + saw(f * .991 * t + .6); a += (x * .33 - a) * .1; b += (a - b) * .16; return b * Math.min(1, t * 9) * Math.min(1, (d - t) * 9); }); },
  riser: (m, d) => { let a = 0, b = 0, p = 0; return make(d, t => { const u = t / d, c = .03 + .55 * u * u; a += (noise() - a) * c; b += (a - b) * .02; p += (180 + 900 * u * u) / SR; return ((a - b) * .8 + saw(p) * .1) * u * u; }); },
};

/* 조각조각 나눠 만들며 진행률을 알린다. pause는 화면이 멈추지 않게 숨 돌리는 함수 */
async function render(L, progress = () => {}, pause = async () => {}) {
  const def = L.def, spb = 60 / def.bpm, len = Math.ceil((L.end * spb + 2.2) * SR);
  const bus = () => [new Float32Array(len), new Float32Array(len)], drum = bus(), mus = bus(), lead = bus();
  const cache = {}, get = (i, m = 0, d = 0) => { const k = i + m + '|' + d.toFixed(3); return cache[k] || (cache[k] = INST[i](m, d)); };
  const add = (b, s, beat, g, pan = 0) => { const o = Math.round(beat * spb * SR), l = g * Math.min(1, 1 - pan), r = g * Math.min(1, 1 + pan), a = b[0], c = b[1], n = Math.min(s.length, len - o); for (let i = 0; i < n; i++) { a[o + i] += s[i] * l; c[o + i] += s[i] * r; } };
  const sc = SCALE[def.scale], deg = d => def.root + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7];
  const kicks = [], seed = root.Engine ? root.Engine.rng : require('./engine.js').rng;
  let done = 0;
  for (const s of L.secs) {
    const u = s.mu, dr = DR[u.d], r = seed(def.seed * 97 + (u.l === 'saw' ? 1 : 2) + s.i % 2), next = L.secs[s.i + 1];
    // 두 마디짜리 멜로디 모양: 강박은 화음 안, 약박은 옆 음
    const mot = []; let p = 4; for (let k = 0; k < 32; k++) { p = Math.max(0, Math.min(9, p + Math.round((r() - .5) * 5))); mot[k] = k % 4 === 0 ? [0, 2, 4, 7, 9].reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a) : p; }
    add(drum, get('crash'), s.t0, .3 * u.e); if (s.i) add(drum, get('boom'), s.t0, .55 * u.e);
    for (let b = 0; b < s.bars; b++) {
      const t = s.t0 + b * 4, ch = def.prog[b % def.prog.length], last = b === s.bars - 1, quiet = s.i === 0 && b === 0;
      for (let k = 0; k < 16; k++) {
        const at = t + k / 4;
        if (dr.k[k] === 'x' && !(last && k >= 12)) { add(drum, get('kick'), at, .85); kicks.push(at); }
        if (dr.s[k] !== '.' && !(last && k >= 8)) add(drum, get('snare'), at, dr.s[k] === 'g' ? .16 : .5);
        if (last && k >= 8 && (k % 2 === 0 || k >= 12)) add(drum, get('snare'), at, .14 + .035 * (k - 8));
        if (dr.h[k] !== '.' && !quiet) add(drum, get('hat'), at, (dr.h[k] === 'g' ? .16 : .34) * (.6 + .4 * u.e), .25);
        if (BS[u.b][k] === 'x') { const d = u.b === 'long' ? 3.8 : u.b === 'reese' ? 1.2 : .42; let m = deg(ch) - 24; while (m < 28) m += 12; while (m > 43) m -= 12; add(mus, get(u.b === 'reese' ? 'reese' : 'bass', m, d * spb), at, u.b === 'reese' ? .62 : .42); }
        if (u.a && !quiet) add(lead, get('pluck', deg(ch + [0, 2, 4, 7, 4, 2, 9, 7][(k * (s.i % 2 ? 1 : 3)) % 8]) + 12), at, .13 * u.e, k % 2 ? .6 : -.6);
        if (s.m === 'ship' && k % 2 === 0 && (k % 8 !== 6)) add(lead, get(u.l, deg(ch + mot[(b % 2) * 16 + k]) + 12, .3 * spb), at, .26, k % 4 ? .3 : -.3);
      }
      if (u.p) [0, 2, 4].forEach((d, i) => add(mus, get('pad', deg(ch + d), 4 * spb), t, .2, (i - 1) * .7));
      if (last && next && next.mu.e >= u.e) add(mus, get('riser', 0, 4 * spb), t, .3);
    }
    const ln = L.notes.filter(n => n.s === s.i);
    ln.forEach((n, i) => {
      const nx = ln[i + 1] ? ln[i + 1].t - n.t : 1, k = Math.round((n.t - s.t0) * 4), ch = def.prog[Math.floor(k / 16) % def.prog.length];
      const m = deg(ch + mot[k % 32]) + (def.root < 56 ? 12 : 0) + (n.k === 'orb' ? 12 : 0), d = Math.min(1, Math.max(.2, nx * .85));
      n.m = m; add(lead, get(u.l, m, d * spb), n.t, u.l === 'bell' ? .5 : .46); if (n.k === 'pad') add(lead, get('bell', m + 12), n.t, .3);
    });
    progress(++done / (L.secs.length + 3)); await pause();
  }
  // 킥이 칠 때 화음과 베이스를 눌러 준다
  const duck = new Float32Array(len).fill(1), dl = Math.floor(.3 * SR);
  for (const k of kicks) { const o = Math.round(k * spb * SR); for (let i = 0; i < dl && o + i < len; i++) { const g = 1 - .62 * Math.exp(-i / SR * 13); if (g < duck[o + i]) duck[o + i] = g; } }
  progress((L.secs.length + 1) / (L.secs.length + 3)); await pause();
  // 핑퐁 딜레이
  const D = Math.round(.75 * spb * SR), [ll, lr] = lead, wl = new Float32Array(len), wr = new Float32Array(len);
  for (let i = D; i < len; i++) { wl[i] = ll[i - D] * .3 + wr[i - D] * .42; wr[i] = lr[i - D] * .22 + wl[i - D] * .42; }
  progress((L.secs.length + 2) / (L.secs.length + 3)); await pause();
  const out = bus(), fade = Math.floor(2 * SR), end = Math.round(L.end * spb * SR);
  for (let c = 0; c < 2; c++) { const o = out[c], a = drum[c], b = mus[c], d = lead[c], w = c ? wr : wl; for (let i = 0; i < len; i++) { const f = i > end ? Math.max(0, 1 - (i - end) / fade) : 1; o[i] = Math.tanh((a[i] + b[i] * duck[i] + (d[i] + w[i]) * (.45 + .55 * duck[i])) * 1.05) * .82 * f; } }
  progress(1); return { ch: out, sr: SR, kicks };
}
/* 효과음 */
const sfx = {
  die: () => { let a = 0; return make(.7, t => { a += (noise() - a) * (.5 * Math.exp(-t * 7) + .02); return Math.tanh((a * 1.6 + Math.sin(TAU * (60 * t + 24 * (1 - Math.exp(-t * 14)))) * .9) * Math.exp(-t * 5) * 1.6) * .8; }); },
  win: () => make(1.6, t => [0, 4, 7, 12, 16].reduce((s, n, i) => { const u = t - i * .09; return u < 0 ? s : s + Math.sin(TAU * hz(72 + n) * u) * Math.exp(-u * 3.2) * .2; }, 0)),
  tick: () => make(.05, t => Math.sin(TAU * 1500 * t) * Math.exp(-t * 90) * .7),
  tock: () => make(.05, t => Math.sin(TAU * 2200 * t) * Math.exp(-t * 90) * .9),
  ui: () => make(.09, t => Math.sin(TAU * (500 + 2600 * t) * t) * Math.exp(-t * 40) * .4),
};
const api = { render, sfx, SR };
if (typeof module !== 'undefined') module.exports = api; else root.Music = api;
})(typeof window !== 'undefined' ? window : globalThis);
