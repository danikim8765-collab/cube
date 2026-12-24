'use strict';
// 모든 그림을 코드로 만든다. 벽·바닥은 64x64 픽셀 함수, 적·무기·아이템은 도형 모델을 여러 각도에서 찍은 스프라이트.
const Art = (() => {
  const hash = (x, y, s = 0) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // 64px 주기로 이어지는 값 노이즈
  const noise = (x, y, cell, s = 0) => {
    const n = 64 / cell, fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
    let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const g = (a, b) => hash(mod(a, n), mod(b, n), s);
    return (g(ix, iy) * (1 - u) + g(ix + 1, iy) * u) * (1 - v) + (g(ix, iy + 1) * (1 - u) + g(ix + 1, iy + 1) * u) * v;
  };
  const fbm = (x, y, s) => noise(x, y, 16, s) * .5 + noise(x, y, 8, s + 1) * .3 + noise(x, y, 4, s + 2) * .2;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

  // ---------- 아틀라스 ----------
  const SIZE = 2048;
  const atlas = { size: SIZE, data: new Uint8Array(SIZE * SIZE * 4), x: 0, y: 0, row: 0 };
  function pack(w, h, px) {
    if (atlas.x + w + 1 > SIZE) { atlas.x = 0; atlas.y += atlas.row; atlas.row = 0; }
    if (atlas.y + h + 1 > SIZE) throw new Error('atlas full');
    const r = { x: atlas.x, y: atlas.y, w, h };
    for (let j = 0; j < h; j++) atlas.data.set(px.subarray(j * w * 4, (j + 1) * w * 4), ((r.y + j) * SIZE + r.x) * 4);
    atlas.x += w + 1; atlas.row = Math.max(atlas.row, h + 1);
    return r;
  }
  function toCanvas(r) {
    const c = document.createElement('canvas'); c.width = r.w; c.height = r.h;
    const g = c.getContext('2d'), im = g.createImageData(r.w, r.h);
    for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
      const s = ((r.y + j) * SIZE + r.x + i) * 4, d = (j * r.w + i) * 4;
      im.data[d] = atlas.data[s]; im.data[d + 1] = atlas.data[s + 1]; im.data[d + 2] = atlas.data[s + 2];
      im.data[d + 3] = atlas.data[s + 3] ? 255 : 0;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // ---------- 벽 텍스처 ----------
  const T = {};
  const TEAL = [52, 104, 102], DEEP = [22, 50, 56], BRASS = [190, 140, 62], CORAL = [226, 98, 84], FOAM = [206, 214, 190], RUST = [128, 72, 46], MINT = [110, 232, 190], ROCK = [74, 80, 92];
  function tex(name, fn) {
    const px = new Uint8Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const c = fn(x, y), i = (y * 64 + x) * 4;
      for (let k = 0; k < 3; k++) px[i + k] = clamp(Math.round(c[k] / 7) * 7, 0, 255);
      px[i + 3] = c[3] ? 160 : 255; // 160 = 스스로 빛나는 픽셀
    }
    T[name] = pack(64, 64, px);
  }
  // 칸 가장자리에 빛·그늘을 준다
  const bevel = (x, y, w, h, k = .3) => { const a = mod(x, w), b = mod(y, h); return a === 0 || b === 0 ? 1 + k : a === w - 1 || b === h - 1 ? 1 - k * 1.4 : 1; };
  const rivet = (x, y, cx, cy, r = 2) => { const d = Math.hypot(x - cx + .5, y - cy + .5); return d > r + .6 ? 1 : (x - cx + y - cy) < 0 ? 1.55 : .6; };
  const drip = (x, y, s) => { const len = hash(x >> 1, 7, s) * 60; return hash(x >> 1, 3, s) > .55 && y < len ? 1 - .3 * (1 - y / len) : 1; };

  function makeTextures() {
    tex('concrete', (x, y) => {
      const row = y >> 5, ox = x + row * 32;
      let c = mul([104, 122, 118], .72 + fbm(x, y, 1) * .55); c = mul(c, bevel(ox, y, 64, 32, .22) * drip(x, y, 4));
      return y > 52 ? mix(c, [44, 88, 72], (y - 52) / 14 * (.5 + noise(x, y, 4, 9))) : c;
    });
    tex('tile', (x, y) => {
      const a = x >> 4, b = y >> 3, off = (b & 1) * 8, tx = mod(x + off, 64) >> 4, h = hash(tx, b, 5);
      let c = b === 4 ? mul(CORAL, .75) : mix([158, 182, 164], [128, 160, 150], h);
      c = mul(c, bevel(x + off, y, 16, 8, .26) * (.82 + fbm(x, y, 12) * .35) * drip(x, y, 13));
      return h > .94 ? mul(c, .45) : c;
    });
    tex('copper', (x, y) => {
      let c = mix([150, 88, 58], [74, 150, 130], clamp(fbm(x, y, 21) * 2.6 - .7, 0, 1));
      c = mul(c, bevel(x, y, 32, 64, .3) * (.8 + noise(x, y, 4, 22) * .35));
      for (const ry of [5, 59]) for (const rx of [5, 27, 37, 59]) c = mul(c, rivet(x, y, rx, ry));
      return mul(c, drip(x, y, 23));
    });
    tex('rust', (x, y) => {
      let c = mix(RUST, [84, 90, 88], clamp(fbm(x, y, 31) * 2.8 - 1, 0, 1));
      c = mul(c, bevel(x, y, 64, 16, .25) * (.75 + noise(x, y, 4, 33) * .45));
      return mul(c, rivet(x, y & 15, 4, 8, 1.4) * rivet(x, y & 15, 60, 8, 1.4));
    });
    tex('pipes', (x, y) => {
      const k = x >> 4, u = (x & 15) / 15 * 2 - 1, sh = Math.sqrt(Math.max(0, 1 - u * u));
      if (sh < .35) return mul(DEEP, .5);
      let c = [[180, 130, 60], [70, 128, 118], [150, 74, 60], [84, 104, 108]][k];
      const ry = mod(y + k * 19, 64);
      let l = .3 + sh * .8 + (u < -.2 && u > -.5 ? .3 : 0);
      if (ry < 7) l *= ry === 0 || ry === 6 ? .6 : 1.25;
      return mul(c, l * (.85 + noise(x, y, 4, 41) * .3));
    });
    tex('coral', (x, y) => {
      // 벽을 덮은 산호 돌기: 가장 가까운 점까지의 거리로 만든 둥근 덩어리
      let best = 99, id = 0;
      for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) {
        const a = mod(i, 4), b = mod(j, 4), px = i * 16 + hash(a, b, 51) * 14, py = j * 16 + hash(a, b, 52) * 14, d = Math.hypot(x - px, y - py);
        if (d < best) { best = d; id = hash(a, b, 53); }
      }
      const col = id < .45 ? [204, 88, 84] : id < .75 ? [226, 146, 110] : [130, 82, 128];
      const pore = noise(x, y, 2, 54) > .72 ? .6 : 1;
      return mul(col, clamp(1.15 - best / 13, .2, 1.1) * pore);
    });
    tex('port', (x, y) => {
      const d = Math.hypot(x - 31.5, y - 30.5);
      if (d < 18) {
        const fish = Math.pow((x - 34) / 8, 2) + Math.pow((y - 33) / 3.4, 2) < 1 || (x > 20 && x < 28 && Math.abs(y - 33) < (28 - x) * .55);
        return fish ? [16, 62, 72, 1] : [...mix([44, 150, 158], [16, 70, 92], clamp((y - 14) / 32 + noise(x, y, 8, 61) * .3, 0, 1)), 1];
      }
      if (d < 25) { const a = Math.atan2(y - 30.5, x - 31.5), bolt = Math.abs(d - 21.5) < 1.6 && Math.abs(mod(a + .39, .785) - .39) < .09; return mul(BRASS, bolt ? 1.4 : .55 + .5 * (((31 - x) + (30 - y)) / 50 + .5)); }
      return mul(mix([150, 88, 58], [74, 150, 130], clamp(fbm(x, y, 21) * 2.6 - .7, 0, 1)), bevel(x, y, 64, 64, .3) * .8);
    });
    const door = (name, glow) => tex(name, (x, y) => {
      const m = x < 32 ? x : 63 - x;
      let c = mul(mix([92, 116, 112], RUST, clamp(fbm(x, y, 71) * 2 - .9, 0, .7)), .95);
      if (m > 29) return mul(DEEP, .5);
      const d = Math.hypot(x - 31.5, y - 28);
      if (d < 15) c = d > 12 ? mul(BRASS, .7 + (28 - y) / 40) : d < 5 ? [...glow, 1] : mul(BRASS, Math.abs(mod(Math.atan2(y - 28, x - 31.5) + .4, 1.047) - .52) < .14 ? .95 : .3);
      else if (mod(y, 16) < 2) c = mul(c, .5);
      else if (y > 50 && mod(x + y, 12) < 6) c = mul(FOAM, .55);
      return mul(c, m < 2 ? .55 : m === 2 ? 1.3 : 1);
    });
    door('door', [120, 170, 160]); door('doorP', [255, 120, 150]); door('doorM', [110, 245, 200]); door('doorT', [240, 236, 200]);
    const sw = (name, on) => tex(name, (x, y) => {
      let c = mul([96, 114, 112], (.75 + fbm(x, y, 81) * .4) * bevel(x, y, 64, 64, .25));
      if (x > 17 && x < 46 && y > 12 && y < 52) {
        c = mul(BRASS, x === 18 || y === 13 ? 1.2 : x === 45 || y === 51 ? .4 : .7);
        if (x > 21 && x < 42 && y > 17 && y < 47) c = mul(DEEP, .6);
        const ly = on ? 40 : 24, d = Math.hypot(x - 31.5, y - ly);
        if (Math.abs(x - 31.5) < 2 && (on ? y > 31 && y < 41 : y > 23 && y < 33)) c = FOAM;
        if (d < 5) c = on ? [...MINT, 1] : [255, 122, 96, 1];
      }
      return c;
    });
    sw('sw0', false); sw('sw1', true);
    tex('exit', (x, y) => {
      const d = Math.hypot(x - 31.5, y - 31.5), a = Math.atan2(y - 31.5, x - 31.5);
      if (d > 30) return mul(TEAL, .5 + fbm(x, y, 91) * .4);
      if (d > 25) return mul(BRASS, .5 + (63 - x - y + 40) / 110);
      if (d > 20) return [...mix(MINT, [40, 150, 130], mod(a * 4, 1.57) < .8 ? 0 : .8), 1];
      if (Math.abs(d - 13) < 2 || (d < 13 && Math.abs(mod(a, 1.571) - .785) < 1.6 / (d + .1))) return mul(FOAM, d < 14 && x + y < 63 ? 1 : .7);
      return mul([80, 98, 96], .6 + noise(x, y, 8, 92) * .4);
    });
    tex('turb', (x, y) => {
      const d = Math.hypot(x - 31.5, y - 31.5), a = Math.atan2(y - 31.5, x - 31.5);
      if (d < 7) return mul(BRASS, 1.25 - d / 9);
      if (d < 29) { const p = mod(a + d * .035, .5236) / .5236; return mul([104, 140, 136], .25 + p * .9 - (d > 26 ? .2 : 0)); }
      return mul(RUST, (.6 + fbm(x, y, 95) * .5) * rivet(x, y, 5, 5) * rivet(x, y, 59, 5) * rivet(x, y, 5, 59) * rivet(x, y, 59, 59));
    });
    tex('rock', (x, y) => { const v = fbm(x, y, 101), e = fbm(mod(x + 2, 64), mod(y + 2, 64), 101); return mul(mix(ROCK, [58, 92, 80], clamp(noise(x, y, 16, 104) * 2 - 1.1, 0, .6)), .55 + v * .5 + (v - e) * 4); });
    tex('white', (x, y) => { // 등대 외벽
      const c = (y >> 5) & 1 ? [196, 84, 78] : [204, 206, 190]; return mul(c, bevel(x + (y >> 4) * 16, y, 32, 16, .16) * (.7 + fbm(x, y, 111) * .5) * drip(x, y, 113));
    });
    tex('crate', (x, y) => {
      const e = x < 6 || x > 57 || y < 6 || y > 57, dg = Math.abs(x - y) < 5; let c = mul([140, 104, 70], .7 + noise(x, y >> 3, 4, 121) * .4);
      if (!e && !dg) c = mul(c, mod(x, 10) === 0 ? .5 : .8); return mul(c, e ? bevel(x, y, 58, 58, .3) : dg ? 1.15 : 1);
    });
    // 바닥·천장
    tex('fGrate', (x, y) => { const g = mod(x, 8) < 2 || mod(y, 8) < 2; return g ? mul([108, 124, 118], (mod(x, 8) === 0 || mod(y, 8) === 0 ? 1.1 : .75) * (.7 + noise(x, y, 8, 131) * .5)) : mul(DEEP, .45); });
    tex('fTile', (x, y) => { const k = ((x >> 4) + (y >> 4)) & 1; return mul(k ? [86, 118, 112] : [150, 156, 136], bevel(x, y, 16, 16, .15) * (.62 + fbm(x, y, 141) * .5)); });
    tex('fSlab', (x, y) => mul(mix([98, 104, 98], [54, 96, 78], clamp(fbm(x, y, 151) * 2.4 - 1, 0, .8)), bevel(x + (y >> 5) * 16, y, 32, 32, .2) * (.65 + noise(x, y, 4, 153) * .45)));
    tex('fPlate', (x, y) => { const d = mod(x + (y >> 3 & 1) * 8, 16), t = Math.abs(d - 8) + Math.abs(mod(y, 8) - 4) < 3; return mul([112, 100, 84], (t ? 1.15 : .72) * bevel(x, y, 64, 64, .3) * (.7 + fbm(x, y, 161) * .5)); });
    tex('fSand', (x, y) => mul([150, 142, 116], .6 + fbm(x, y, 171) * .4 + Math.sin((y + noise(x, y, 16, 172) * 14) * .78) * .07));
    tex('cRib', (x, y) => mod(y, 32) < 7 ? mul([120, 96, 66], mod(y, 32) === 0 ? 1.2 : .75) : mul(TEAL, .45 + noise(x, y, 8, 181) * .35));
    tex('cLamp', (x, y) => { const e = Math.max(Math.abs(x - 31.5), Math.abs(y - 31.5)); return e < 14 ? [...mix([255, 244, 206], [170, 226, 206], e / 16), 1] : e < 19 ? mul(BRASS, .8) : mul(TEAL, .45 + noise(x, y, 8, 181) * .35); });
    tex('water', (x, y) => { const v = Math.abs(noise(x, y, 16, 191) - .5) + Math.abs(noise(x, y, 8, 192) - .5) * .5; return v < .07 ? [112, 190, 186] : mul([34, 104, 116], .7 + v); });
    tex('brine', (x, y) => { const v = Math.abs(noise(x, y, 16, 201) - .5) + Math.abs(noise(x, y, 8, 202) - .5) * .6; return v < .09 ? [255, 214, 190, 1] : [...mix([238, 92, 104], [128, 34, 74], clamp(v * 2, 0, 1)), 1]; });
    tex('blank', () => [255, 255, 255]);
  }

  // 하늘: 0 = 유리 너머 바닷속, 1 = 폭풍이 지나가는 밤바다
  function sky(kind) {
    const w = 512, h = 128, px = new Uint8Array(w * h * 4), n = (x, y, c, s) => { const k = w / c, a = x / c, b = y / c, i = Math.floor(a), j = Math.floor(b); let u = a - i, v = b - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (p, q) => hash(mod(p, k), q, s); return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = y / h; let c;
      if (!kind) {
        c = mix([54, 158, 156], [10, 44, 62], Math.pow(t, .7));
        const ray = n(x + y * .5, 3, 16, 1) * n(x + y * .3, 9, 32, 2); c = mix(c, [150, 226, 204], clamp(ray * 1.5 - .4, 0, 1) * (1 - t) * .8);
        const kelp = 84 + n(x, 5, 32, 3) * 30 - (hash(x >> 2, 1, 4) > .7 ? hash(x >> 2, 2, 4) * 40 : 0); if (y > kelp) c = mix(c, [6, 30, 40], .75);
        for (const [fx, fy, s] of [[90, 44, 1], [330, 62, .6], [420, 34, .5]]) { const a = (x - fx) / (30 * s), b = (y - fy) / (8 * s); if (a * a + b * b < 1 || (a > .9 && a < 1.5 && Math.abs(b) < (a - .8) * 1.6)) c = mix(c, [8, 46, 60], .6); }
      } else {
        const cl = n(x, y * 2, 64, 5) * .5 + n(x, y * 2, 32, 6) * .3 + n(x, y * 2, 16, 7) * .2;
        c = mix([32, 40, 74], [96, 84, 116], t); c = mix(c, [150, 128, 146], clamp(cl * 2.4 - 1.1, 0, 1) * .75);
        const d = Math.hypot(x - 150, y - 38); if (d < 15) c = mul([240, 232, 206], .85 + n(x, y, 8, 8) * .2); else c = mix(c, [230, 214, 200], .5 * Math.exp(-(d - 15) / 22));
        if (y > 104) c = mix([30, 58, 78], [150, 168, 170], hash(x >> 2, y >> 1, 9) > .93 ? .7 : 0);
      }
      const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) px[i + k] = clamp(Math.round(c[k] / 10 + (hash(x, y, 3) - .5) * .7) * 10, 0, 255); px[i + 3] = 255;
    }
    return { w, h, px };
  }

  // ---------- 도형 모델 → 스프라이트 ----------
  const m3 = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const ap = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
  const prim = t => (p, r, col, o = {}) => ({ t, p, r: Array.isArray(r) ? r : [r, r, r], col, ...o });
  const E = prim(0), B = prim(1), C = prim(2); // 타원체, 상자, 원기둥(y축)
  function limb(pts, r0, r1, col, o = {}) {
    const out = [], n = pts.length - 1, S = (o.k || 5) * 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < S + (i === n - 1 ? 1 : 0); j++) {
      const u = j / S, t = (i + u) / n; out.push(E(mix(pts[i], pts[i + 1], u), r0 + (r1 - r0) * t, col, o));
    }
    return out;
  }
  function render(prims, w, h, o) {
    const out = new Uint8Array(w * h * 4), zb = new Float32Array(w * h).fill(-1e9);
    const V = m3(rx(o.pitch || 0), ry(o.yaw || 0)), S = o.scale, cx = o.cx ?? w / 2, cy = o.cy ?? h - 3, persp = o.persp;
    for (const p of prims) {
      const c = ap(V, p.p), M = p.rot ? m3(V, m3(ry(p.rot[1]), m3(rx(p.rot[0]), rz(p.rot[2])))) : V, r = p.r;
      const R = Math.max(r[0], r[1], r[2]) * (p.t === 0 ? 1 : p.t === 1 ? 1.74 : 1.42);
      if (persp && c[2] > -.05) continue;
      const k = persp ? S / Math.max(.15, -c[2] - R * .9) : S, k0 = persp ? S / -c[2] : S;
      const x0 = Math.max(0, Math.floor(Math.min(cx + (c[0] - R) * k, cx + (c[0] - R) * k0))), x1 = Math.min(w - 1, Math.ceil(Math.max(cx + (c[0] + R) * k, cx + (c[0] + R) * k0)));
      const y0 = Math.max(0, Math.floor(Math.min(cy - (c[1] + R) * k, cy - (c[1] + R) * k0))), y1 = Math.min(h - 1, Math.ceil(Math.max(cy - (c[1] - R) * k, cy - (c[1] - R) * k0)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const sx = (x + .5 - cx) / S, sy = (cy - y - .5) / S;
        const O = persp ? [-c[0], -c[1], -c[2]] : [sx - c[0], sy - c[1], 20 - c[2]], D = persp ? [sx, sy, -1] : [0, 0, -1];
        const l = (v, i) => (M[i] * v[0] + M[3 + i] * v[1] + M[6 + i] * v[2]) / r[i];
        const a = l(O, 0), b = l(O, 1), d = l(O, 2), e = l(D, 0), f = l(D, 1), g = l(D, 2);
        let t = -1, nx = 0, ny = 0, nz = 0;
        if (p.t === 0) {
          const A = e * e + f * f + g * g, Bq = a * e + b * f + d * g, q = Bq * Bq - A * (a * a + b * b + d * d - 1);
          if (q < 0) continue; t = (-Bq - Math.sqrt(q)) / A; nx = a + e * t; ny = b + f * t; nz = d + g * t;
        } else if (p.t === 1) {
          let tn = -1e9, tf = 1e9, ax = 0; const oo = [a, b, d], dd = [e, f, g];
          for (let i = 0; i < 3; i++) { if (Math.abs(dd[i]) < 1e-7) { if (Math.abs(oo[i]) > 1) { tn = 1e9; } continue; } let u = (-1 - oo[i]) / dd[i], v = (1 - oo[i]) / dd[i]; if (u > v) [u, v] = [v, u]; if (u > tn) { tn = u; ax = i; } tf = Math.min(tf, v); }
          if (tn > tf || tn < 0) continue; t = tn; const s = -Math.sign(dd[ax]); nx = ax === 0 ? s : 0; ny = ax === 1 ? s : 0; nz = ax === 2 ? s : 0;
        } else {
          const A = e * e + g * g, Bq = a * e + d * g, q = Bq * Bq - A * (a * a + d * d - 1); t = 1e9;
          if (A > 1e-9 && q >= 0) { const u = (-Bq - Math.sqrt(q)) / A; if (u > 0 && Math.abs(b + f * u) <= 1) { t = u; nx = a + e * u; ny = 0; nz = d + g * u; } }
          if (Math.abs(f) > 1e-9) { const u = (-Math.sign(f) - b) / f, qx = a + e * u, qz = d + g * u; if (u > 0 && u < t && qx * qx + qz * qz <= 1) { t = u; nx = 0; ny = -Math.sign(f); nz = 0; } }
          if (t > 1e8) continue;
        }
        if (t < 0) continue;
        const z = persp ? -t : 20 - t, i = y * w + x; if (z <= zb[i]) continue; zb[i] = z;
        const L = [a + e * t, b + f * t, d + g * t]; nx /= r[0]; ny /= r[1]; nz /= r[2];
        let vx = M[0] * nx + M[1] * ny + M[2] * nz, vy = M[3] * nx + M[4] * ny + M[5] * nz, vz = M[6] * nx + M[7] * ny + M[8] * nz;
        const ln = Math.hypot(vx, vy, vz) || 1; vx /= ln; vy /= ln; vz /= ln;
        let col = p.f ? p.f(L) || p.col : p.col, j = i * 4;
        if (p.em) { const q = .72 + .5 * Math.max(0, vz); for (let k = 0; k < 3; k++) out[j + k] = clamp(col[k] * q, 0, 255); out[j + 3] = 160; continue; }
        let lum = .3 + .8 * Math.max(0, vx * -.5 + vy * .62 + vz * .6);
        lum += (hash(Math.floor(L[0] * 7), Math.floor(L[1] * 7), Math.floor(L[2] * 7) + 3) - .5) * (p.n ?? .16);
        lum = Math.round(lum * 8) / 8; col = mix(mul(DEEP, lum * .9), mul(col, lum), clamp(.35 + lum * .8, 0, 1));
        const sp = p.s ? Math.pow(Math.max(0, vx * -.3 + vy * .42 + vz * .86), 24) * p.s * 200 : 0;
        for (let k = 0; k < 3; k++) out[j + k] = clamp(Math.round((col[k] + sp) / 8) * 8, 0, 255); out[j + 3] = 255;
      }
    }
    if (!o.noOutline) { const src = out.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (src[i + 3]) continue; if ((x && src[i - 1] === 255) || (x < w - 1 && src[i + 7] === 255) || (y && src[i - w * 4 + 3] === 255) || (y < h - 1 && src[i + w * 4 + 3] === 255)) { out[i] = 8; out[i + 1] = 16; out[i + 2] = 20; out[i + 3] = 255; } } }
    return pack(w, h, out);
  }

  // ---------- 적 모델 (앞 = +z, 위 = +y) ----------
  const EYE = [150, 255, 214], HOT = [255, 170, 120];
  const model = {
    // 집게손: 한쪽 집게만 기형으로 큰 게
    crab({ w = 0, a = 0, pain = 0 }) {
      const P = [], bob = Math.abs(Math.sin(w)) * .03, y = .36 + bob - pain * .06, shell = [214, 84, 70];
      P.push(E([0, y, 0], [.3, .16, .23], shell, { s: .4, rot: [-pain * .4, 0, 0] }), E([0, y - .07, .02], [.26, .1, .2], [232, 196, 160]));
      for (const [bx, bz, r] of [[-.14, -.04, .055], [.05, -.1, .07], [.17, .02, .045], [-.03, .05, .04]]) P.push(C([bx, y + .14, bz], [r, .05, r], [206, 204, 182], { f: l => l[1] > .9 && l[0] * l[0] + l[2] * l[2] < .4 ? [40, 50, 54] : null }));
      for (const s of [-1, 1]) {
        P.push(...limb([[s * .09, y + .08, .17], [s * .12, y + .24, .24]], .022, .02, [190, 120, 90], { k: 3 }), E([s * .12, y + .27, .25], .045, EYE, { em: 1 }));
        for (let i = 0; i < 3; i++) { const ph = Math.sin(w + i * 2.1 + (s > 0 ? 3.14 : 0)), z = -.16 + i * .13 + ph * .06; P.push(...limb([[s * .24, y - .03, z * .7], [s * .42, y + .1 + ph * .03, z], [s * .5, .02 + Math.max(0, ph) * .08, z + ph * .05]], .042, .018, [170, 70, 62], { k: 4 })); }
      }
      const cz = .3 + a * .3, cy = y + .02 + (a ? .12 : 0), op = a ? .16 : .06;
      P.push(...limb([[.24, y, .12], [.4, cy, cz - .1]], .06, .07, [170, 70, 62], { k: 3 }), E([.4, cy, cz + .05], [.13, .12, .16], [236, 116, 92], { s: .4 }), E([.36, cy + op, cz + .2], [.055, .05, .16], [240, 200, 160], { rot: [-.3, 0, 0] }), E([.42, cy - op * .7, cz + .2], [.05, .045, .15], [240, 200, 160], { rot: [.3, 0, 0] }));
      P.push(...limb([[-.24, y, .12], [-.32, y, .3]], .04, .05, BRASS, { k: 3 }), E([-.31, y, .36], [.05, .045, .08], BRASS, { s: .8 }));
      return P;
    },
    // 등불잡이: 우비를 걸친 초롱아귀 머리의 관리인
    lamp({ w = 0, a = 0, pain = 0 }) {
      const P = [], s = Math.sin(w), ln = pain * .12, coat = [206, 158, 62], skin = [104, 124, 116];
      for (const d of [-1, 1]) P.push(...limb([[d * .1, .5, 0], [d * .11, .28, s * d * .1], [d * .11, .06, s * d * .17]], .07, .055, [48, 58, 62], { k: 4 }), E([d * .11, .04, s * d * .17 + .05], [.065, .04, .1], [40, 46, 48]));
      P.push(C([0, .62, -ln * .4], [.19, .2, .14], coat, { f: l => Math.abs(l[0]) < .1 && l[2] > 0 ? [120, 84, 40] : null }), E([0, .82, -ln], [.22, .14, .16], coat), C([0, .44, 0], [.23, .05, .17], [160, 116, 48]));
      P.push(E([0, 1.02, .04 - ln], [.18, .17, .2], skin, { s: .3 }), E([0, .93, .12 - ln], [.16, .07 + a * .03, .15], [70, 88, 86]), E([0, .965, .2 - ln], [.13, .03 + a * .03, .1], [30, 20, 28]));
      for (let i = -3; i <= 3; i++) { const x = i * .036, z = .29 - Math.abs(i) * .015 - ln; P.push(E([x, 1 + a * .01, z], [.012, .035, .012], [236, 230, 200]), E([x + .018, .925 - a * .03, z], [.012, .032, .012], [236, 230, 200])); }
      for (const d of [-1, 1]) P.push(E([d * .12, 1.09, .16 - ln], .035, [255, 228, 150], { em: 1 }), E([d * .19, 1, -.04 - ln], [.02, .1, .08], [90, 150, 134], { rot: [0, d * .5, 0] }));
      P.push(...limb([[0, 1.17, 0 - ln], [0, 1.36, .06 - ln], [0, 1.36, .28 - ln], [0, 1.24, .36 - ln]], .02, .012, [90, 110, 104], { k: 5 }), E([0, 1.2, .37 - ln], a ? .085 : .06, a ? [255, 236, 170] : [150, 255, 214], { em: 1 }));
      const ha = a ? [-.3, 1.02, .3] : [-.27, .5, .08 - s * .1];
      P.push(...limb([[-.2, .82, 0], a ? [-.34, .84, .12] : [-.29, .66, 0], ha], .06, .045, coat, { k: 4 }), E(ha, .055, skin));
      P.push(...limb([[.2, .82, 0], [.29, .66, 0], [.27, .5, .08 + s * .1]], .06, .045, coat, { k: 4 }), E([.27, .48, .08 + s * .1], .055, skin));
      if (a) P.push(E([-.3, 1.14, .32], .08, [255, 200, 120], { em: 1 }));
      return P;
    },
    // 소라포: 놋쇠 소라 껍데기에 포신을 박은 집게
    conch({ w = 0, a = 0, pain = 0 }) {
      const P = [], y = pain ? .3 : .4 + Math.abs(Math.sin(w)) * .02, stripe = l => (Math.floor((l[0] + l[1] * .6 + 4) * 3.2) & 1 ? [216, 188, 130] : [150, 92, 60]);
      P.push(E([0, y + .1, -.05], [.36, .34, .34], [200, 160, 100], { f: stripe, s: .5 }), E([.05, y + .4, -.14], [.26, .2, .24], [200, 160, 100], { f: stripe, s: .5 }), E([.09, y + .58, -.2], [.17, .14, .16], [200, 160, 100], { f: stripe, s: .5 }), E([.12, y + .72, -.24], [.09, .11, .09], [216, 188, 130], { s: .5 }));
      for (let i = 0; i < 5; i++) { const q = -1.2 + i * .6; P.push(E([Math.sin(q) * .34, y + .28 + Math.cos(q) * .04, Math.cos(q) * .28 - .05], [.045, .09, .045], [236, 220, 180])); }
      if (!pain) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const ph = Math.sin(w + i * 2 + (s > 0 ? 3.1 : 0)); P.push(...limb([[s * .22, .24, -.05 + i * .12], [s * .42, .3 + ph * .03, i * .14 - .06], [s * .48, .02 + Math.max(0, ph) * .05, i * .16 - .06 + ph * .05]], .05, .022, [96, 126, 140], { k: 4 })); }
      const bz = pain ? .12 : .3 - a * .08;
      P.push(E([0, y + .02, .2], [.22, .2, .14], [44, 40, 50]), C([0, y + .02, bz], [.1, .2, .1], [92, 112, 112], { rot: [1.571, 0, 0], s: .6 }), C([0, y + .02, bz + .18], [.125, .04, .125], BRASS, { rot: [1.571, 0, 0], s: .6 }), E([0, y + .02, bz + .2], [.075, .075, .035], a ? [255, 220, 150] : [20, 24, 28], { em: a ? 1 : 0 }));
      for (const s of [-1, 1]) P.push(E([s * .15, y + .16, .28], .04, HOT, { em: 1 }));
      if (a > .7) P.push(E([0, y + .02, bz + .32], [.15, .15, .1], [255, 190, 110], { em: 1 }));
      return P;
    },
    // 방울해파리: 떠다니며 감전시키는 종 모양 해파리
    jelly({ w = 0, a = 0, pain = 0 }) {
      const P = [], q = Math.sin(w), y = .72, rx_ = .28 + q * .025, c = a ? [214, 226, 255] : [150, 120, 200];
      P.push(E([0, y, 0], [rx_, .25 - q * .03 - pain * .05, rx_], c, { s: .9, em: a ? 1 : 0, f: a ? null : l => l[1] < -.15 ? [96, 74, 150] : Math.abs(Math.sin(Math.atan2(l[2], l[0]) * 4)) < .25 ? [214, 170, 232] : null }));
      for (let i = 0; i < 10; i++) { const t = i * .628; P.push(E([Math.cos(t) * rx_ * .93, y - .1, Math.sin(t) * rx_ * .93], [.06, .045, .06], [236, 160, 200])); }
      for (let i = 0; i < 3; i++) P.push(E([Math.cos(i * 2.09 + .5) * .14, y + .07, Math.sin(i * 2.09 + .5) * .14 + .1], .05, EYE, { em: 1 }));
      for (let i = 0; i < 7; i++) { const t = i * .9, r = .16, sw = Math.sin(w + i * 1.7) * .08, sp = a ? 1.9 : 1; P.push(...limb([[Math.cos(t) * r, y - .12, Math.sin(t) * r], [Math.cos(t) * r * sp + sw, y - .34, Math.sin(t) * r * sp], [Math.cos(t) * r * sp * 1.1 - sw, y - .6, Math.sin(t) * r * sp * 1.1]], .028, .01, a ? [180, 240, 255] : [190, 120, 190], { k: 5, em: a ? 1 : 0 })); }
      return P;
    },
    // 산호모체: 등대를 삼킨 보스
    boss({ w = 0, a = 0, pain = 0 }) {
      const P = [], q = Math.sin(w), cols = [[214, 82, 80], [234, 140, 104], [150, 76, 130]];
      for (let i = 0; i < 9; i++) { const t = i * .698; P.push(E([Math.cos(t) * .75, .22, Math.sin(t) * .6], [.42, .3 + hash(i, 1) * .12, .4], cols[i % 3], { n: .4 })); }
      P.push(E([0, .9, 0], [.72, .75, .6], [176, 66, 84], { n: .4 }));
      for (let i = 0; i < 12; i++) P.push(C([Math.cos(i * 1.3) * .62, .5 + (i % 4) * .22, Math.sin(i * 1.3) * .5 + .12], [.1, .07, .1], [214, 206, 180], { rot: [1.2, Math.PI / 2 - i * 1.3, 0], f: l => l[1] > .9 && l[0] * l[0] + l[2] * l[2] < .4 ? [50, 30, 50] : null }));
      const op = a ? .3 : .16 + q * .03;
      P.push(E([0, 1.12 + op, .42], [.52, .2, .3], [236, 216, 180], { rot: [-.35, 0, 0], f: l => Math.abs(Math.sin(l[0] * 9)) < .3 ? [196, 140, 120] : null }), E([0, 1.06 - op, .42], [.5, .18, .3], [226, 200, 164], { rot: [.35, 0, 0], f: l => Math.abs(Math.sin(l[0] * 9)) < .3 ? [186, 130, 112] : null }), E([0, 1.09, .5], .2 + a * .05, pain ? [255, 120, 110] : [236, 255, 240], { em: 1 }), E([0, 1.09, .7], [.06, .12, .05], [20, 40, 50]));
      for (let i = 0; i < 7; i++) {
        const t = -1.35 + i * .45, L = .8 + hash(i, 5) * .4, sw = Math.sin(w + i) * .08 + (a ? Math.sin(t) * .2 : 0), bx = Math.sin(t) * .45, by = 1.35 + Math.cos(t) * .2, tx = Math.sin(t) * (L + .2) + sw, ty = by + Math.cos(t * .8) * L;
        P.push(...limb([[bx, by, -.1], [(bx + tx) / 2 + sw, (by + ty) / 2 + .05, -.05], [tx, ty, 0]], .12, .055, cols[i % 3], { k: 6, n: .4 }), E([tx, ty + .04, 0], a ? .11 : .075, a ? [255, 200, 130] : MINT, { em: 1 }));
        for (const d of [-1, 1]) P.push(...limb([[(bx + tx) / 2 + sw, (by + ty) / 2, -.05], [(bx + tx) / 2 + d * .24 + sw, (by + ty) / 2 + .26, .05]], .06, .035, cols[(i + 1) % 3], { k: 4, n: .4 }));
      }
      return P;
    },
  };
  // 부서지는 장면: 부품이 튀어 올랐다가 바닥에 쌓인다
  function shatter(prims, t, spread = 1) {
    return prims.map((p, i) => {
      const a = hash(i, 1) * 6.28, v = (.2 + hash(i, 2) * .55) * spread, up = 1 + hash(i, 3) * 1.6, m = Math.min(...p.r);
      const y = Math.max(m * .5, p.p[1] + up * t * .9 - 3.6 * t * t);
      return { ...p, p: [p.p[0] + Math.cos(a) * v * t, y, p.p[2] + Math.sin(a) * v * t * .5], rot: [(p.rot ? p.rot[0] : 0) + t * hash(i, 4) * 5, (p.rot ? p.rot[1] : 0) + t * 3, 0], em: p.em && t < .5 ? 1 : 0, col: p.em && t >= .5 ? mul(p.col, .4) : mul(p.col, 1 - t * .25) };
    });
  }

  const S = {}; // 스프라이트 모음
  function makeEnemy(name, w, h, scale, rots) {
    const m = model[name], s = S[name] = { scale, walk: [], atk: [], pain: null, die: [] };
    const all = pose => { const r = []; for (let i = 0; i < rots; i++) r.push(render(m(pose), w, h, { scale, yaw: i * Math.PI * 2 / rots, pitch: .12 })); return r; };
    for (let i = 0; i < 4; i++) s.walk.push(all({ w: i * Math.PI / 2 + .4 }));
    s.atk.push(all({ a: .6 }), all({ a: 1 })); s.pain = all({ pain: 1 });
    for (let i = 1; i <= 6; i++) s.die.push(render(shatter(m({ pain: 1 }), i / 6, name === 'boss' ? 1.6 : 1), w, h, { scale, pitch: .12 }));
  }

  // ---------- 아이템·소품 ----------
  function makeItems() {
    const it = (name, w, h, prims, o = {}) => { S[name] = { scale: 64, one: render(prims, w, h, { scale: 64, yaw: .5, pitch: .3, ...o }) }; };
    const G = [96, 122, 118];
    it('hp', 30, 26, [C([0, .13, 0], [.13, .13, .13], [226, 226, 206], { s: .5, f: l => Math.abs(l[1]) < .28 ? CORAL : null }), C([0, .29, 0], [.05, .04, .05], BRASS, { s: 1 })]);
    it('hpBig', 44, 36, [B([0, .17, 0], [.26, .17, .14], [226, 226, 206], { f: l => l[2] > .9 && (Math.hypot(l[0] * 1.5, l[1]) < .62 && Math.hypot(l[0] * 1.5, l[1]) > .34) ? CORAL : null }), ...limb([[-.12, .34, 0], [-.1, .42, 0], [.1, .42, 0], [.12, .34, 0]], .025, .025, BRASS, { k: 4 })]);
    it('armor', 44, 44, [E([0, .28, 0], [.25, .28, .12], [70, 140, 130], { s: .6, f: l => Math.abs(l[0]) < .12 ? BRASS : null }), E([-.2, .48, 0], [.11, .08, .11], BRASS, { s: .8 }), E([.2, .48, 0], [.11, .08, .11], BRASS, { s: .8 })]);
    it('shard', 24, 20, [E([0, .1, 0], [.13, .1, .06], [70, 140, 130], { s: .8 })]);
    it('rivets', 32, 28, [B([0, .09, 0], [.17, .09, .11], [130, 84, 56]), ...[-.1, 0, .1].flatMap(x => [C([x, .22, .02], [.025, .07, .025], [190, 200, 190], { s: 1 }), E([x, .3, .02], [.045, .03, .045], [216, 224, 210], { s: 1 })])]);
    it('steam', 32, 34, [C([-.09, .17, 0], [.075, .17, .075], [204, 92, 72], { s: .7 }), C([.09, .17, .02], [.075, .17, .075], [204, 92, 72], { s: .7 }), C([-.09, .37, 0], [.04, .03, .04], BRASS), C([.09, .37, .02], [.04, .03, .04], BRASS)]);
    it('cells', 34, 32, [B([0, .13, 0], [.15, .13, .1], [58, 78, 90]), C([0, .29, 0], [.1, .05, .1], MINT, { em: 1 }), C([0, .37, 0], [.06, .02, .06], BRASS)]);
    const key = c => [...limb([[0, .16, 0], [0, .42, 0]], .03, .03, BRASS, { k: 6 }), B([.05, .19, 0], [.05, .02, .02], BRASS), B([.06, .27, 0], [.06, .02, .02], BRASS), E([0, .52, 0], [.13, .13, .06], c, { em: 1 })];
    it('keyP', 30, 48, [...key([255, 130, 160]), E([0, .52, .06], [.05, .05, .02], [255, 220, 226], { em: 1 })], { yaw: .2, pitch: .1 });
    it('keyM', 30, 48, [...key([110, 245, 200]), B([0, .52, .06], [.05, .05, .02], [220, 255, 240], { em: 1, rot: [0, 0, .78] })], { yaw: .2, pitch: .1 });
    it('wSteam', 64, 30, [C([0, .14, 0], [.06, .3, .06], BRASS, { rot: [0, 0, 1.57], s: .8 }), C([.33, .14, 0], [.12, .07, .12], BRASS, { rot: [0, 0, 1.57], s: .8 }), E([-.1, .22, 0], [.15, .1, .09], [204, 92, 72], { s: .6 }), B([-.36, .08, 0], [.08, .1, .04], [96, 66, 50], { rot: [0, 0, .5] })], { yaw: .25 });
    it('wArc', 64, 30, [B([-.1, .14, 0], [.2, .08, .07], [58, 78, 90]), C([.24, .2, 0], [.025, .17, .025], G, { rot: [0, 0, 1.57], s: 1 }), C([.24, .09, 0], [.025, .17, .025], G, { rot: [0, 0, 1.57], s: 1 }), E([.12, .15, 0], .06, MINT, { em: 1 }), B([-.34, .08, 0], [.07, .09, .04], [96, 66, 50], { rot: [0, 0, .5] })], { yaw: .25 });
    // 소품
    it('tank', 42, 52, [E([0, .34, 0], [.24, .3, .24], [232, 120, 60], { s: .5, f: l => Math.abs(l[1]) < .16 ? [236, 228, 200] : null }), C([0, .05, 0], [.2, .05, .2], G), C([0, .67, 0], [.07, .05, .07], BRASS, { s: 1 }), E([0, .74, 0], .03, [255, 90, 70], { em: 1 })]);
    it('plant', 60, 74, [0, 1, 2, 3, 4].flatMap(i => { const t = -1 + i * .5; return [...limb([[t * .06, .02, 0], [t * .22, .4, .02], [t * .34, .7 + hash(i, 8) * .25, 0]], .06, .03, i & 1 ? [226, 110, 96] : [176, 84, 136], { k: 7, n: .4 }), E([t * .34, .74 + hash(i, 8) * .25, 0], .045, [255, 206, 170], { em: 1 })]; }));
    it('post', 32, 92, [C([0, .05, 0], [.12, .05, .12], G), C([0, .55, 0], [.035, .5, .035], [70, 92, 90]), E([0, 1.12, 0], [.11, .13, .11], [255, 232, 170], { em: 1 }), C([0, 1.26, 0], [.13, .03, .13], BRASS, { s: 1 }), C([0, 1, 0], [.09, .02, .09], BRASS, { s: 1 })], { yaw: 0, pitch: .1 });
    it('orb', 22, 22, [E([0, 0, 0], .15, [255, 176, 100], { em: 1 }), E([0, 0, .1], .08, [255, 246, 214], { em: 1 })], { cy: 11, pitch: 0 });
    it('orbP', 26, 26, [E([0, 0, 0], .18, [240, 100, 160], { em: 1 }), E([0, 0, .1], .1, [255, 226, 240], { em: 1 })], { cy: 13, pitch: 0 });
    it('slug', 14, 14, [E([0, 0, 0], .08, [255, 226, 170], { em: 1 })], { cy: 7, pitch: 0 });
    it('bolt', 22, 22, [E([0, 0, 0], .14, [120, 255, 214], { em: 1 }), E([0, 0, .1], .08, [240, 255, 250], { em: 1 })], { cy: 11, pitch: 0 });
    S.boom = { scale: 48, die: [] };
    for (let i = 0; i < 6; i++) { const t = i / 5; S.boom.die.push(render(Array.from({ length: 14 }, (_, k) => { const a = hash(k, 1) * 6.28, e = hash(k, 2) * 2 - 1, r = t * .6; return E([Math.cos(a) * r * (1 - e * e * .4), e * r + t * .15, 0], .06 + .26 * Math.sin(Math.min(1, t + .25) * 2.6) * hash(k, 3), t < .5 ? mix([255, 246, 210], [255, 150, 80], hash(k, 4) * t * 2) : mix([240, 110, 80], [90, 96, 100], t), { em: 1 }); }), 76, 76, { scale: 48, cy: 38, noOutline: 1 })); }
    // HUD 압력계
    S.gauge = { one: render([C([0, 0, 0], [1, .14, 1], BRASS, { rot: [1.571, 0, 0], s: .5 }), C([0, 0, .12], [.84, .08, .84], [30, 50, 52], { rot: [1.571, 0, 0], n: 0 }), ...Array.from({ length: 8 }, (_, i) => E([Math.cos(i * .785 + .39) * .92, Math.sin(i * .785 + .39) * .92, .14], .045, [224, 190, 120], { s: 1 }))], 52, 52, { scale: 24, cy: 26 }) };
  }

  // ---------- 1인칭 무기 (카메라 공간, -z가 앞) ----------
  const VW = 250, VH = 150;
  function makeWeapons() {
    const cap = { rot: [1.571, 0, 0] }, glove = [222, 118, 62], sleeve = [52, 84, 92], STEEL = [140, 158, 154];
    const view = P => render(P, VW, VH, { scale: 245, persp: 1, cy: 22 });
    const move = (P, dx, dy, dz) => P.map(p => ({ ...p, p: [p.p[0] + dx, p.p[1] + dy, p.p[2] + dz] }));
    const hand = (x, y, z, s = 1) => [E([x, y, z], [.075, .065, .09], glove, { s: .15 }), ...[0, 1, 2].map(i => E([x - s * .055, y + .035 - i * .035, z - .04], [.045, .02, .03], glove, { s: .15 })), C([x + s * .05, y - .1, z + .16], [.085, .16, .085], sleeve, { rot: [.95, s * .3, 0] }), C([x + s * .015, y - .03, z + .07], [.085, .03, .085], BRASS, { rot: [.95, s * .3, 0], s: .6 })];
    const flash = (x, y, z, r, c = [255, 206, 120]) => [E([x, y, z], [r, r, r], c, { em: 1 }), E([x, y, z + .02], [r * 1.7, r * .35, r * .4], [255, 240, 200], { em: 1, rot: [0, 0, .5] }), E([x, y, z + .02], [r * 1.7, r * .35, r * .4], [255, 240, 200], { em: 1, rot: [0, 0, 2.1] })];
    // 렌치
    const wrench = (tilt, lean, x, y, z) => { const R = [lean, 0, tilt], M = m3(rx(lean), rz(tilt)), at = p => { const q = ap(M, p); return [x + q[0], y + q[1], z + q[2]]; }; return [...hand(x, y, z), C(at([0, .22, 0]), [.028, .26, .02], STEEL, { rot: R, s: .8 }), E(at([0, .5, 0]), [.075, .06, .035], STEEL, { rot: R, s: .8 }), B(at([-.055, .58, 0]), [.022, .06, .03], STEEL, { rot: R, s: .8 }), B(at([.055, .57, 0]), [.024, .045, .03], CORAL, { rot: R, s: .5 }), C(at([0, .06, 0]), [.036, .05, .03], CORAL, { rot: R })]; };
    S.w0 = [view(wrench(-.35, -.35, .3, -.48, -1)), view(wrench(-.9, .3, .38, -.4, -.95)), view(wrench(.7, -.9, .12, -.32, -1.05)), view(wrench(1.1, -.7, -.02, -.4, -1))];
    // 리벳건
    const rivet_ = [B([.13, -.4, -.98], [.06, .055, .17], [70, 132, 122], { s: .4 }), B([.13, -.335, -1.05], [.034, .022, .15], [96, 160, 146], { s: .5 }), C([.13, -.33, -1.42], [.034, .24, .034], STEEL, { ...cap, s: 1 }), C([.13, -.33, -1.27], [.05, .03, .05], BRASS, { ...cap, s: 1 }), C([.13, -.33, -1.62], [.052, .035, .052], BRASS, { ...cap, s: 1 }), B([.13, -.285, -1.6], [.008, .022, .012], CORAL),
      C([.035, -.4, -1.1], [.07, .035, .07], BRASS, { rot: [0, 0, 1.571], s: .8 }), E([.0, -.4, -1.1], [.02, .03, .03], STEEL, { s: 1 }), C([.215, -.375, -1.08], [.02, .15, .02], [204, 92, 72], { ...cap, s: .8 }), ...limb([[.2, -.38, -.94], [.36, -.36, -.84], [.46, -.6, -.8]], .02, .02, [40, 50, 54], { k: 9 }), ...hand(.14, -.49, -.82)];
    S.w1 = [view(rivet_), view([...move(rivet_, 0, .008, .05), ...flash(.13, -.32, -1.68, .12)]), view(move(rivet_, 0, .003, .025))];
    // 증기 산탄포
    const bell = [...[-.055, .055].flatMap(d => [C([.04 + d, -.31, -1.24], [.042, .3, .042], STEEL, { ...cap, s: 1 }), ...[-1.02, -1.4].map(z => C([.04 + d, -.31, z], [.05, .02, .05], BRASS, { ...cap, s: .9 }))]), B([.04, -.31, -1.56], [.15, .035, .035], BRASS, { s: .8 }), B([.04, -.29, -1.6], [.185, .05, .02], [214, 168, 86], { s: .8 }), B([.04, -.385, -.98], [.085, .05, .16], [104, 66, 48]), B([.04, -.325, -.9], [.07, .018, .05], [70, 132, 122], { s: .5 }),
      C([.2, -.38, -1.05], [.055, .16, .055], [204, 92, 72], { ...cap, s: .8 }), C([.2, -.38, -.9], [.06, .015, .06], BRASS, { ...cap, s: .8 }), ...limb([[.2, -.34, -1.18], [.16, -.27, -1.24], [.08, -.29, -1.28]], .014, .014, BRASS, { k: 5 }), ...hand(.05, -.5, -.8)];
    const pump = z => hand(-.03, -.4, z, -1);
    S.w2 = [view([...bell, ...pump(-1.2)]), view([...move([...bell, ...pump(-1.2)], 0, .02, .09), ...flash(.04, -.28, -1.66, .2)]), view([...move(bell, 0, .015, .05), ...move(pump(-1.14), 0, .015, 0), ...[0, 1, 2, 3, 4].map(i => E([.2 + i * .045, -.24 + i * .035, -.95], .035 + i * .012, [214, 226, 218], { em: 1 }))]), view([...move(bell, 0, -.015, .03), ...pump(-.98)])];
    // 작살 방전기
    const arc = g => [B([.1, -.41, -.98], [.07, .05, .18], [58, 78, 92], { s: .4 }), ...[-1, 1].flatMap(s => [C([.1 + s * .075, -.34, -1.33], [.02, .22, .02], STEEL, { ...cap, s: 1 }), E([.1 + s * .06, -.34, -1.56], [.02, .02, .06], STEEL, { rot: [0, s * .5, 0], s: 1 })]), ...[0, 1, 2].map(i => C([.1, -.34, -1.14 - i * .12], [.058 - i * .008, .022, .058 - i * .008], g ? [220, 255, 246] : i === 1 ? [70, 190, 160] : [100, 232, 196], { ...cap, em: 1 })), C([.1, -.36, -.98], [.04, .02, .04], BRASS, { s: 1 }), E([.1, -.34, -.98], [.028, .014, .028], MINT, { em: 1 }), ...hand(.12, -.49, -.78)];
    S.w3 = [view(arc(0)), view([...move(arc(1), 0, .015, .07), ...flash(.1, -.33, -1.55, .12, [140, 255, 220])]), view(move(arc(1), 0, .005, .03))];
    // HUD 무기 아이콘
    const ic = (P, yaw = 0) => render(P, 28, 16, { scale: 30, cy: 14, yaw });
    S.ic = [ic([C([-.05, .2, 0], [.04, .28, .04], STEEL, { rot: [0, 0, 1.4] }), E([.26, .25, 0], [.1, .12, .05], STEEL)]), ic([B([-.1, .26, 0], [.2, .1, .06], [70, 132, 122]), C([.2, .3, 0], [.04, .14, .04], STEEL, { rot: [0, 0, 1.57] }), B([-.2, .1, 0], [.05, .1, .04], CORAL)]), ic([C([0, .28, 0], [.06, .28, .06], BRASS, { rot: [0, 0, 1.57] }), C([.3, .28, 0], [.13, .05, .13], BRASS, { rot: [0, 0, 1.57] }), B([-.3, .16, 0], [.08, .1, .04], CORAL)]), ic([B([-.12, .25, 0], [.2, .1, .06], [90, 116, 126]), C([.2, .33, 0], [.025, .18, .025], STEEL, { rot: [0, 0, 1.57] }), C([.2, .18, 0], [.025, .18, .025], STEEL, { rot: [0, 0, 1.57] }), E([.1, .26, 0], .06, MINT, { em: 1 })])];
  }

  const steps = [
    ['벽에 녹을 입히는 중', makeTextures], ['집게손 조립 중', () => makeEnemy('crab', 78, 60, 62, 8)], ['등불잡이 조립 중', () => makeEnemy('lamp', 66, 100, 64, 8)],
    ['소라포 조립 중', () => makeEnemy('conch', 72, 84, 64, 8)], ['방울해파리 조립 중', () => makeEnemy('jelly', 60, 74, 64, 8)], ['산호모체를 깨우는 중', () => makeEnemy('boss', 160, 150, 52, 1)],
    ['보급품 싣는 중', makeItems], ['공구 손질 중', makeWeapons],
  ];
  return { atlas, T, S, sky, steps, toCanvas, hash, clamp, VW, VH };
})();
