/* 쿵짝 대시 그림: 2D 캔버스에 세계를 그리고, WebGL이 되면 빛 번짐/충격파/색 갈라짐을 덧입힌다. */
(function () {
'use strict';
const TAU = Math.PI * 2, E = window.Engine, FONT = '"Black Han Sans", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const src = document.createElement('canvas');
let c = src.getContext('2d', { alpha: false }), out, gl, glx, W = 1, H = 1, U = 50, dpr = 1, scale = 1;
const R = { lite: false, calm: false, post: true, W: 0, H: 0 };
const cam = { y: 1.6, shake: 0, zoom: 1, tilt: 0 };
let pal = null, palFrom = null, palTo = null, palAt = 0, palKey = null;
let parts = [], waves = [], trail = [], pops = [], flash = 0, rot = 0, squash = 0, combo = { n: 0, t: 0 };

/* ---------- WebGL 후처리 ---------- */
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FB = 'precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec2 d;uniform float th;void main(){vec3 a=vec3(0.);for(int i=-4;i<=4;i++){float f=float(i);vec3 k=texture2D(s,v+d*f).rgb;if(th>0.){float l=max(k.r,max(k.g,k.b))*.5+dot(k,vec3(.3,.59,.11))*.5;k*=smoothstep(th,1.,l);}a+=k*exp(-f*f*.12);}gl_FragColor=vec4(a/4.75,1.);}';
const FC = 'precision highp float;varying vec2 v;uniform sampler2D s,b;uniform vec3 w[4];uniform float ca,bl,asp;void main(){vec2 u=v;for(int i=0;i<4;i++){float a=w[i].z;if(a<1.){vec2 d=(v-w[i].xy)*vec2(asp,1.);float r=length(d)+1e-4,q=r-a*1.5;float k=max(0.,.1-abs(q))*(1.-a)*.55;u-=d/r*k/vec2(asp,1.);}}vec2 o=(v-.5)*ca;vec3 k=vec3(texture2D(s,u+o).r,texture2D(s,u).g,texture2D(s,u-o).b);k+=texture2D(b,u).rgb*bl;float g=length((v-.5)*vec2(1.,.85));k*=1.-smoothstep(.42,.95,g)*.5;gl_FragColor=vec4(k,1.);}';
function initGL(cv) {
  const o = { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }; gl = cv.getContext('webgl2', o) || cv.getContext('webgl', o); if (!gl) return false;
  const prog = f => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
  const loc = (p, ...n) => Object.fromEntries(n.map(k => [k, gl.getUniformLocation(p, k)]));
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, q); return t; };
  const pb = prog(FB), pc = prog(FC); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  glx = { pb, pc, ub: loc(pb, 's', 'd', 'th'), uc: loc(pc, 's', 'b', 'w', 'ca', 'bl', 'asp'), t: tex(), f: [0, 1].map(() => ({ t: tex(), b: gl.createFramebuffer() })), w: 0, h: 0 };
  return true;
}
function sizeGL() { const w = Math.max(2, W * dpr >> 2), h = Math.max(2, R.H * dpr >> 2); glx.w = w; glx.h = h; for (const f of glx.f) { gl.bindTexture(gl.TEXTURE_2D, f.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f.b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
function post(ca, bl) {
  const g = glx; gl.bindTexture(gl.TEXTURE_2D, g.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
  gl.useProgram(g.pb); gl.uniform1i(g.ub.s, 0); gl.viewport(0, 0, g.w, g.h);
  const pass = (t, f, dx, dy, th) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.uniform2f(g.ub.d, dx, dy); gl.uniform1f(g.ub.th, th); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  pass(g.t, g.f[0].b, 1.6 / g.w, 0, .72); pass(g.f[0].t, g.f[1].b, 0, 1.6 / g.h, 0); pass(g.f[1].t, g.f[0].b, 3.2 / g.w, 0, 0); pass(g.f[0].t, g.f[1].b, 0, 3.2 / g.h, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, out.width, out.height); gl.useProgram(g.pc);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.f[1].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.t);
  gl.uniform1i(g.uc.s, 0); gl.uniform1i(g.uc.b, 1); gl.uniform1f(g.uc.ca, ca); gl.uniform1f(g.uc.bl, bl); gl.uniform1f(g.uc.asp, W / H);
  const w = new Float32Array(12); for (let i = 0; i < 4; i++) { const q = waves[waves.length - 1 - i]; w[i * 3] = q ? q.x : 0; w[i * 3 + 1] = q ? q.y : 0; w[i * 3 + 2] = q ? q.a : 1; } gl.uniform3fv(g.uc.w, w); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

R.init = function (cv) { out = cv; try { if (!initGL(cv)) gl = null; } catch (e) { gl = null; } if (!gl) { const o2 = cv.getContext('2d'); if (o2) R.blit = () => o2.drawImage(src, 0, 0); else { const n = cv.cloneNode(); cv.replaceWith(n); out = n; const o = n.getContext('2d'); R.blit = () => o.drawImage(src, 0, 0); } } R.resize(); };
R.resize = function () {
  W = Math.max(50, innerWidth); H = Math.max(50, innerHeight); dpr = Math.min(devicePixelRatio || 1, Math.sqrt(1.5e6 / (W * H)), 1.75) * scale;
  U = Math.min(W / 14.5, H / 9.2); src.width = out.width = Math.round(W * dpr); src.height = out.height = Math.round(H * dpr); R.W = W; R.H = H; if (R.onsize) R.onsize(); if (gl) sizeGL();
};
R.slower = function () { if (scale > .55) { scale *= .75; R.resize(); return true; } return false; };
R.reset = function () { parts = []; trail = []; pops = []; waves = []; flash = 0; rot = 0; squash = 0; palKey = null; combo.n = 0; };

/* ---------- 효과 ---------- */
const PX = () => W * (W > H ? .27 : .2);
let camX = 0; const sx = x => PX() + (x - camX) * U, sy = y => H * .6 - (y - cam.y) * U;
function burst(x, y, n, col, sp = 8, size = .22, grav = 14) { if (R.lite) n = n >> 1; for (let i = 0; i < n && parts.length < 420; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, d: 1.2 + Math.random() * 1.6, s: size * (.4 + Math.random()), c: col, g: grav, r: Math.random() * 6 }); } }
R.wave = (x, y) => { if (waves.length > 5) waves.shift(); waves.push({ x: sx(x) / W, y: 1 - sy(y) / H, a: 0, wx: x, wy: y }); };
R.fx = function (type, st, p) {
  const x = st.x || 0, y = st.y + .5, A = pal ? pal[5] : [255, 255, 255], Ed = pal ? pal[3] : A;
  if (type === 'jump') { burst(x - .3, st.y, 9, Ed, 5, .16); squash = -.25; }
  else if (type === 'graze') burst(x, st.held ? st.y + 1 : st.y, 8, Ed, 5, .14);
  else if (type === 'land') { burst(x, st.mode === 'ball' && st.g < 0 ? st.y + 1 : st.y, 6, Ed, 4, .14); squash = .28; }
  else if (type === 'orb' || type === 'pad') { burst(x, y, 26, A, 11, .24); R.wave(x, y); flash = Math.max(flash, .18); cam.shake = Math.max(cam.shake, .12); squash = -.35; }
  else if (type === 'flip') { burst(x, y, 12, A, 8, .18); cam.shake = Math.max(cam.shake, .06); }
  else if (type === 'portal') { burst(x, y, 40, A, 14, .28, 2); R.wave(x, y); flash = .6; cam.shake = .25; }
  else if (type === 'section') { R.wave(x, y); flash = .5; cam.shake = .2; }
  else if (type === 'die') { burst(x, y, 70, [255, 255, 255], 17, .34); burst(x, y, 40, A, 12, .3); R.wave(x, y); R.wave(x, y); flash = .8; cam.shake = .7; }
  else if (type === 'win') { for (let i = 0; i < 5; i++) burst(x + i * 2 - 3, y + i, 50, [A, Ed, [255, 255, 255]][i % 3], 18, .32, 6); R.wave(x, y); flash = .9; }
  else if (type === 'mark') { pops = [{ x: x + .2, y: y + 1.35, t: p.text, c: [255, 255, 255], a: 1.2, big: true }]; burst(x, y, 10, A, 6, .16, 0); }
  else if (type === 'judge') { pops = [{ x: x + .2, y: y + 1.35, t: p.text, c: p.great && lum(Ed) > .6 ? Ed : [255, 255, 255], a: 1, big: p.great }]; if (p.great) burst(x, y, 7, Ed, 7, .13, 0); combo.n = p.combo; combo.t = 1; }
};

/* ---------- 배경 ---------- */
let spec = null;
const band = i => spec ? spec[2 + i * 3] / 255 : .25 + .5 * hash(i + Math.floor(R.beat * 4)) * Math.exp(-3 * (R.beat * 2 % 1));
const wrap = (v, m) => ((v % m) + m) % m;
const poly = p => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
const heart = (x, y, s) => { c.beginPath(); c.moveTo(x, y + s * .9); c.bezierCurveTo(x - s * 1.7, y - s * .25, x - s * .85, y - s * 1.25, x, y - s * .45); c.bezierCurveTo(x + s * .85, y - s * 1.25, x + s * 1.7, y - s * .25, x, y + s * .9); c.closePath(); };
const SCENES = [
  (x, k) => { // 말랑한 언덕과 해
    const [a, b, , ed] = pal, r = Math.min(W, H) * (.24 + .025 * k), cx = W * .66, cy = H * .34;
    for (let i = 3; i > 0; i--) { c.fillStyle = css(ed, .13); c.beginPath(); c.arc(cx, cy, r * (1 + i * (.24 + .07 * k)), 0, TAU); c.fill(); }
    c.fillStyle = css(ed); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    c.fillStyle = css(mix(ed, a, .16)); for (let i = 0; i < 6; i++) { const q = wrap(i * 230 - x * U * .05, W + 340) - 170, y = H * (.12 + .3 * hash(i)); for (const [dx, dy, s] of [[-38, 6, 24], [0, -6, 36], [40, 6, 26]]) { c.beginPath(); c.arc(q + dx, y + dy, s, 0, TAU); c.fill(); } }
    for (let l = 0; l < 3; l++) { c.fillStyle = css(mix(b, pal[2], .18 + l * .2)); c.beginPath(); c.moveTo(0, H); for (let q = 0; q <= W + 24; q += 24) { const w = (q + x * U * (.1 + l * .11)) / (150 + l * 34); c.lineTo(q, H * (.6 + l * .09) - (Math.sin(w) * .5 + Math.sin(w * .43 + l) * .5) * H * .085 - band(l * 2) * H * .05); } c.lineTo(W, H); c.fill(); }
  },
  (x, k) => { // 돌아가는 천막 줄무늬와 관람차
    const cx = W * .62, cy = H * .42, r = W + H, n = 14, o = R.beat * .05; c.fillStyle = css(mix(pal[1], pal[3], .22), .55);
    for (let i = 0; i < n; i++) { const a = o + i / n * TAU; poly([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a + .22) * r, cy + Math.sin(a + .22) * r]]); }
    const w = Math.min(W, H) * .33, t = R.beat * .1; c.strokeStyle = css(pal[2], .85); c.lineWidth = w * .035; c.beginPath(); c.arc(cx, cy, w, 0, TAU); c.moveTo(cx + w * .72, cy); c.arc(cx, cy, w * .72, 0, TAU); c.moveTo(cx, cy); c.lineTo(cx - w * .5, H); c.moveTo(cx, cy); c.lineTo(cx + w * .5, H); c.stroke();
    c.lineWidth = w * .015; for (let i = 0; i < 12; i++) { const a = t + i / 12 * TAU, X = cx + Math.cos(a) * w, Y = cy + Math.sin(a) * w; c.beginPath(); c.moveTo(cx, cy); c.lineTo(X, Y); c.stroke(); c.fillStyle = css(i % 2 ? pal[5] : pal[2]); const s = w * (.085 + .05 * band(i % 8)); c.beginPath(); c.arc(X, Y + s * .4, s, 0, Math.PI); c.fill(); poly([[X - s * 1.1, Y + s * .3], [X, Y - s * .8], [X + s * 1.1, Y + s * .3]]); }
    for (let i = -1; i < W / 46 + 2; i++) { const X = i * 46 - wrap(x * U * .12, 92), y = H * .055 + Math.sin((X + x * U * .12) / 120) * 10; c.fillStyle = css(i & 1 ? pal[5] : pal[2], .95); poly([[X, y], [X + 44, y], [X + 22, y + 34 + 12 * k]]); }
  },
  (x, k) => { // 간판과 번개
    const g = 34, o = wrap(x * U * .06, g); c.fillStyle = css(mix(pal[1], pal[0], .15), .85); for (let i = -1; i < W / g + 1; i++) for (let j = 0; j < H / g; j++) { const s = g * (.1 + .3 * (j * g / H)) * (1 + .35 * k); c.beginPath(); c.arc(i * g - o + (j & 1 ? g / 2 : 0) + g, j * g, s, 0, TAU); c.fill(); }
    const words = ['번쩍', '콰광', '한판', '떨이', '우르르', '쾅', '오늘만', '번개']; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 7; i++) { const sp = 210, q = wrap(i * sp - x * U * .2, sp * 7) - sp, y = H * (.12 + .34 * hash(i + 3)), w = 96 + 40 * hash(i), h = 62 + 26 * hash(i + 9), z = 1 + .12 * band(i); c.save(); c.translate(q, y); c.scale(z, z); c.rotate((hash(i + 5) - .5) * .16); c.fillStyle = css(pal[2]); c.fillRect(-w / 2 + 6, -h / 2 + 7, w, h); c.fillStyle = css(i % 3 === 0 ? pal[5] : i % 3 === 1 ? pal[4] : pal[2]); c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = css(pal[3]); c.lineWidth = 4; c.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10); c.fillStyle = css(pal[3]); c.font = `${h * .46}px ${FONT}`; c.fillText(words[i], 0, 3); c.restore(); }
    const bi = Math.floor(R.beat), s = H / 7, bx = W * (.35 + .55 * hash(bi)); c.fillStyle = css(pal[3], k * .9); poly([[bx, 0], [bx + s, 0], [bx + s * .5, s * 1.7], [bx + s * 1.2, s * 1.7], [bx - s * .4, s * 4.4], [bx + s * .1, s * 2.3], [bx - s * .6, s * 2.3]]);
  },
  (x, k) => { // 밤 도시와 가로등
    const m = Math.min(W, H) * .2, cx = W * .7; c.fillStyle = css(pal[3], .95); c.beginPath(); c.arc(cx, H * .33, m * (1 + .05 * k), 0, TAU); c.fill(); c.fillStyle = css(mix(pal[3], pal[1], .35)); for (const [a, b, r] of [[-.3, -.25, .2], [.25, .15, .28], [-.2, .4, .14]]) { c.beginPath(); c.arc(cx + a * m, H * .33 + b * m, r * m, 0, TAU); c.fill(); }
    for (let l = 0; l < 2; l++) { const bw = 64 + l * 34, sp = .08 + l * .12, n = Math.ceil(W / bw) + 2, off = x * U * sp, i0 = Math.floor(off / bw); for (let i = 0; i < n; i++) { const id = i0 + i, X = id * bw - off, h = H * (.2 + .24 * hash(id * 3 + l * 7) - l * .07) + H * .2; c.fillStyle = css(mix(pal[1], pal[2], .5 + l * .32)); c.fillRect(X, H - h, bw - 5, h); const lit = band(wrap(id, 9)), rows = Math.floor(h / 22); c.fillStyle = css(l ? pal[5] : pal[3], .85); for (let r = 0; r < rows; r++) if (r / rows < lit) for (let w = 0; w < 3; w++) if (hash(id * 9 + r * 3 + w) > .45) c.fillRect(X + 9 + w * (bw - 22) / 3, H - h * .0 - 14 - r * 22 - H * .1, (bw - 30) / 3.4, 9); } }
    c.fillStyle = css(pal[3], .55); for (let i = 0; i < 16; i++) { const y = H * hash(i + 40) * .8, l = 90 + 220 * hash(i), X = W - wrap(x * U * (.9 + hash(i * 3)) + i * 191, W + l * 2) + l; c.fillRect(X, y, l, 2 + 2 * hash(i + 8)); }
  },
  (x, k) => { // 심전도와 겹치는 심장
    const cx = W * .62, cy = H * .4, s = Math.min(W, H) * .2; for (let i = 6; i >= 0; i--) { const u = (i + (R.beat % 1)) / 7; c.fillStyle = css(mix(pal[1], pal[0], i & 1 ? .15 : .75), .75 * (1 - u * .75)); heart(cx, cy, s * (.8 + u * 3.6)); c.fill(); }
    c.fillStyle = css(pal[4] && lum(pal[0]) > .5 ? pal[2] : pal[1]); heart(cx, cy, s * (.85 + .28 * k)); c.fill(); c.fillStyle = css(pal[3], .8); c.beginPath(); c.ellipse(cx - s * .45, cy - s * .42, s * .16, s * .26, .6, 0, TAU); c.fill();
    c.strokeStyle = css(mix(pal[1], pal[0], .5), .8); c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); for (let q = 0; q <= W + 6; q += 6) { const b = (q / U + x * .35) / 2.2 % 1, sp = b > .4 && b < .6 ? [0, -.25, .1, 1, -.6, .1, 0][Math.floor((b - .4) / .2 * 7)] : 0, y = H * .74 - sp * H * (.11 + .12 * band(2)); q ? c.lineTo(q, y) : c.moveTo(q, y); } c.stroke();
  },
];

/* ---------- 캐릭터 ---------- */
const INK = '#15101c';
function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function face(s, air, k) { const blink = R.beat % 8 > 7.75, e = s * (air ? .15 : .12); c.fillStyle = INK; for (const d of [-1, 1]) { c.beginPath(); blink ? c.rect(s * (.1 + d * .2) - e, -s * .08, e * 2, s * .05) : c.ellipse(s * (.1 + d * .2), -s * .07, e * .8, e * (1.15 - .25 * k), 0, 0, TAU); c.fill(); } if (!blink) { c.fillStyle = '#fff'; for (const d of [-1, 1]) { c.beginPath(); c.arc(s * (.13 + d * .2), -s * .12, e * .32, 0, TAU); c.fill(); } } c.fillStyle = css(pal[5]); for (const d of [-1, 1]) { c.beginPath(); c.ellipse(s * (.1 + d * .33), s * .12, s * .075, s * .05, 0, 0, TAU); c.fill(); } c.fillStyle = INK; c.beginPath(); air ? c.ellipse(s * .1, s * .17, s * .07, s * .1, 0, 0, TAU) : c.arc(s * .1, s * .1, s * .11, 0, Math.PI); c.fill(); }
function hero(st, X, Y, k) {
  const s = U, m = st.mode, lw = Math.max(2.5, s * .075); c.save(); c.translate(X, Y); c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round';
  if (m === 'cube') { c.rotate(rot); if (!st.held || st.ground) c.scale(1 + squash * .5, 1 - squash * .5); rr(-s / 2 + lw / 2, -s / 2 + lw / 2, s - lw, s - lw, s * .2); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); c.fillStyle = css(pal[5], .9); c.fillRect(-s / 2, s * .28, s, s * .3); c.restore(); rr(-s / 2 + lw / 2, -s / 2 + lw / 2, s - lw, s - lw, s * .2); c.stroke(); face(s, !st.ground, k); }
  else if (m === 'ball') { c.save(); c.rotate(rot); c.beginPath(); c.arc(0, 0, s / 2 - lw / 2, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.fillStyle = css(pal[5]); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s / 2 - lw, i * TAU / 3, i * TAU / 3 + TAU / 6); c.fill(); } c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s * .36, 0, TAU); c.fill(); c.beginPath(); c.arc(0, 0, s / 2 - lw / 2, 0, TAU); c.stroke(); if (st.g < 0) c.scale(1, -1); face(s * .85, !st.ground, k); }
  else if (m === 'ship') { c.rotate(-Math.atan2(st.vy, 9)); const f = st.held ? 1 : .35; c.fillStyle = css(pal[3]); poly([[-s * .6, -s * .05], [-s * (1 + f * (.5 + .4 * Math.random())), s * .17], [-s * .6, s * .38]]); c.save(); c.translate(-s * .05, -s * .16); c.scale(.66, .66); rr(-s / 2, -s / 2, s, s, s * .2); c.fillStyle = '#fff'; c.fill(); c.stroke(); face(s, st.held, k); c.restore(); c.fillStyle = css(pal[5]); c.beginPath(); c.moveTo(-s * .72, -s * .02); c.lineTo(s * .45, s * .02); c.quadraticCurveTo(s * .85, s * .1, s * .8, s * .2); c.quadraticCurveTo(s * .5, s * .45, -s * .2, s * .42); c.lineTo(-s * .62, s * .4); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; poly([[-s * .72, -s * .02], [-s * .98, -s * .28], [-s * .45, s * .06]]); }
  else { c.rotate(st.vy > 0 ? -.72 : .72); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s * .56, 0); c.lineTo(-s * .42, -s * .42); c.lineTo(-s * .2, 0); c.lineTo(-s * .42, s * .42); c.closePath(); c.fill(); c.stroke(); c.fillStyle = css(pal[5]); poly([[-s * .05, 0], [-s * .3, -s * .24], [-s * .17, 0], [-s * .3, s * .24]]); c.fillStyle = INK; for (const d of [-1, 1]) { c.beginPath(); c.arc(s * .16, d * s * .08, s * .05, 0, TAU); c.fill(); } }
  c.restore();
}

/* ---------- 한 장면 ---------- */
// 그래픽카드에 그릴 화면이 쌓이면 그만큼 늦게 보인다. 두 장 넘게 밀리면 이번 장은 건너뛴다
let fences = [], carry = 0;
function backlog() { if (!gl || !gl.fenceSync) return false; fences = fences.filter(f => { const done = gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED; if (done) gl.deleteSync(f); return !done; }); return fences.length >= 2; }
R.draw = function (G, dt) {
  if (backlog() && carry < .1) { carry += dt; return false; }
  dt = Math.min(.1, dt + carry); carry = 0; paint(G, dt);
  if (gl && gl.fenceSync) { fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush(); if (fences.length > 4) gl.deleteSync(fences.shift()); }
};
function paint(G, dt) {
  H = G.attract && R.menuH ? R.menuH : R.H; U = Math.min(W / 14.5, H / (G.attract ? 7.6 : 9.2)); // 메뉴에서는 패널 위쪽만 화면으로 쓴다
  const { L, st } = G, beat = R.beat = G.beat, sec = L.secs[st.sec], e = sec.mu.e, k = Math.exp(-4.2 * (((beat % 1) + 1) % 1)) * (G.playing ? 1 : .8);
  spec = G.spec;
  if (palKey !== sec.i + L.def.id) { palTo = sec.pal.map(hex); palFrom = palKey && palKey.endsWith(L.def.id) ? pal : palTo; palKey = sec.i + L.def.id; palAt = 0; }
  palAt = Math.min(1, palAt + dt * 5); pal = palTo.map((q, i) => mix(palFrom[i], q, palAt));
  const f = clamp(beat - st.t, 0, E.DT * 2), x = camX = L.X(clamp(beat, 0, L.end)) + (beat < 0 ? beat * L.secs[0].s : beat > L.end ? (beat - L.end) * sec.s : 0), y = st.dead ? st.y : st.y + (st.ground ? 0 : st.vy * f);
  if (!st.dead) st.x = x; else camX = st.x;
  // 카메라
  if (st.ground) cam.ref = st.y; let ty;
  if (sec.m === 'cube') ty = Math.max((cam.ref ?? st.y) * .75 + y * .25 + 1.7, y - 1.6); else if (sec.m === 'ball') ty = sec.F + 3; else if (sec.m === 'ship') ty = sec.F + E.SHIPH / 2 - .7; else { ty = 0; for (const d of [0, 2, 4, 6]) { const w = E.wall(sec, x + d); ty += (w.a + w.b) / 8; } ty += .4; }
  if (G.snap) { cam.y = ty; cam.ref = st.y; G.snap = false; } cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 6));
  const wob = R.calm ? 0 : 1; cam.shake *= Math.exp(-dt * 6); flash *= Math.exp(-dt * 5); squash *= Math.exp(-dt * 11);
  cam.zoom = 1 + (.022 * k * e) * wob; const tl = e >= .95 && G.playing ? Math.sin(beat * Math.PI / 8) * .022 * wob : 0; cam.tilt += (tl - cam.tilt) * (1 - Math.exp(-dt * 3));
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, css(mix(pal[0], pal[1], .14 * k * wob))); bg.addColorStop(1, css(pal[1])); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  SCENES[L.def.scene](x, k * (R.calm ? .4 : 1));
  if (combo.n > 4 && G.playing) { combo.t *= Math.exp(-dt * 6); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = css(pal[3], .32); c.font = `${Math.min(W, H) * (.3 + .05 * combo.t)}px ${FONT}`; c.fillText(combo.n, W * .56, H * .3); }
  c.save(); const s = cam.shake * U * wob; c.translate(W / 2 + (Math.random() - .5) * s, H / 2 + (Math.random() - .5) * s); c.rotate(cam.tilt); c.scale(cam.zoom, cam.zoom); c.translate(-W / 2, -H / 2);
  const xa = x - PX() / U - 2, xb = x + (W - PX()) / U + 2, bot = H + U * 2, topY = -U * 2;
  terrain(L, xa, xb, bot, topY, k, beat);
  things(L, G, xa, xb, k, beat);
  if (sec.m === 'ship' && st.ground && !st.dead && Math.random() < dt * 30) burst(x - .3, st.y > sec.F + 1 ? st.y + 1 : st.y, 2, pal[3], 4, .12, 4); // 벽에 긁히는 불꽃
  drawTrail(st, x, y, k, dt);
  // 파티클
  for (const p of parts) { p.l -= dt * p.d; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.l > 0) { const q = p.s * U * p.l; c.fillStyle = css(p.c, Math.min(1, p.l * 1.6)); const X = sx(p.x), Y = sy(p.y), a = p.r + p.l * 5, co = Math.cos(a) * q, si = Math.sin(a) * q; c.beginPath(); c.moveTo(X + co, Y + si); c.lineTo(X - si, Y + co); c.lineTo(X - co, Y - si); c.lineTo(X + si, Y - co); c.fill(); } }
  parts = parts.filter(p => p.l > 0);
  // 회전
  if (st.mode === 'cube') { if (st.ground) { const t = Math.round(rot / (Math.PI / 2)) * Math.PI / 2; rot += (t - rot) * (1 - Math.exp(-dt * 26)); } else rot += dt * L.bpm / 60 * Math.PI / 2 / (sec.ph.T); } else if (st.mode === 'ball') rot += dt * sec.s * L.bpm / 60 * 1.6 * st.g; else rot = 0;
  if (!st.dead) hero(st, sx(x), sy(y + .5), k);
  if (G.wait > 0) { c.strokeStyle = css(pal[5]); c.lineWidth = 6; c.beginPath(); c.arc(sx(x), sy(y + .5), U * (.9 + G.wait * 2.4), 0, TAU); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const p of pops) { p.a -= dt * 1.9; p.y += dt * 2.2; if (p.a > 0) { c.globalAlpha = Math.min(1, p.a * 2); c.font = `${U * (p.big ? .56 : .44) * (1 + .5 * Math.max(0, p.a - .8) * 3)}px ${FONT}`; c.lineWidth = U * .13; c.strokeStyle = INK; const X = sx(x) + U * .2, Y = sy(p.y); c.strokeText(p.t, X, Y); c.fillStyle = css(p.c); c.fillText(p.t, X, Y); c.globalAlpha = 1; } }
  pops = pops.filter(p => p.a > 0);
  c.restore();
  if (flash > .01) { c.fillStyle = css(mix(pal[3], [255, 255, 255], .5), flash * (R.calm ? .15 : .75)); c.fillRect(0, 0, W, H); }
  for (const w of waves) { w.a += dt * 1.9; } waves = waves.filter(w => w.a < 1);
  if (gl && R.post && !R.lite) { const dark = 1 - lum(mix(pal[0], pal[1], .5)); post((R.calm ? 0 : .004 * k * e + cam.shake * .05), .12 + .75 * dark * dark); }
  else { for (const w of waves) { c.strokeStyle = css(pal[3], (1 - w.a) * .8); c.lineWidth = 10 * (1 - w.a); c.beginPath(); c.arc(w.x * W, (1 - w.y) * H, w.a * H * 1.4, 0, TAU); c.stroke(); } if (gl) { const o = waves; waves = []; post(0, 0); waves = o; } else R.blit(); }
}

function gridIn(x0, x1, yTop, yBot, k) { c.strokeStyle = css(pal[3], .1 + .12 * k); c.lineWidth = 1.5; c.beginPath(); for (let i = Math.ceil(x0); i < x1; i++) { const X = sx(i); c.moveTo(X, yTop); c.lineTo(X, yBot); } const st = U, f = wrap(sy(0), st); for (let Y = f + Math.ceil((yTop - f) / st) * st; Y < yBot; Y += st) { c.moveTo(sx(x0), Y); c.lineTo(sx(x1), Y); } c.stroke(); }
function terrain(L, xa, xb, bot, topY, k, beat) {
  const body = css(pal[2]), edge = css(pal[3]), lw = Math.max(3, U * .09) * (1 + .35 * k); c.lineJoin = 'miter';
  for (const p of L.plats) { if (p.x1 < xa || p.x0 > xb) continue; const a = Math.max(p.x0, xa), b = Math.min(p.x1, xb), X = sx(a), w = sx(b) - X, Y = sy(p.y);
    if (p.kill) { c.fillStyle = css(pal[4]); c.fillRect(X, Y, w, bot - Y); const n = Math.max(1, Math.round((p.x1 - p.x0) * 1.6)), q = (p.x1 - p.x0) / n; c.beginPath(); for (let i = 0; i < n; i++) { const X0 = sx(p.x0 + i * q); c.moveTo(X0, Y + 1); c.lineTo(X0 + q * U / 2, Y - U * (.55 + .12 * k)); c.lineTo(X0 + q * U, Y + 1); } c.fill(); c.strokeStyle = css(pal[5], .9); c.lineWidth = 2; c.stroke(); continue; }
    c.fillStyle = body; c.fillRect(X, Y, w, bot - Y); gridIn(a, b, Y, bot, k); }
  for (const p of L.plats) { if (p.kill || p.x1 < xa || p.x0 > xb) continue; const X = sx(p.x0), X1 = sx(p.x1), Y = sy(p.y); c.strokeStyle = edge; c.lineWidth = lw; c.beginPath(); c.moveTo(X, Math.min(bot, Y + U * 3)); c.lineTo(X, Y); c.lineTo(X1, Y); c.lineTo(X1, Math.min(bot, Y + U * 3)); c.stroke(); }
  for (const s of L.secs) { if (s.x1 < xa || s.x0 > xb) continue;
    if (s.m === 'ball') { const a = Math.max(xa, s.x0), b = Math.min(xb, s.x1), X = sx(a), w = sx(b) - X, y0 = sy(s.F), y1 = sy(s.F + E.BALLH); c.fillStyle = body; c.fillRect(X, y0, w, bot - y0); c.fillRect(X, topY, w, y1 - topY); gridIn(a, b, y0, bot, k); gridIn(a, b, topY, y1, k); c.strokeStyle = edge; c.lineWidth = lw; c.beginPath(); c.moveTo(X, y0); c.lineTo(X + w, y0); c.moveTo(X, y1); c.lineTo(X + w, y1); c.stroke(); }
    if (s.kn) for (const u of [0, 1]) { const kn = s.kn.filter((q, i) => { const n = s.kn[i + 1] || q, p = s.kn[i - 1] || q; return n.x > xa && p.x < xb; }); if (kn.length < 2) continue; c.beginPath(); kn.forEach((q, i) => i ? c.lineTo(sx(q.x), sy(u ? q.a : q.b)) : c.moveTo(sx(q.x), sy(u ? q.a : q.b))); const lx = sx(kn[kn.length - 1].x), fx = sx(kn[0].x), E0 = u ? topY - 400 : bot + 400; c.save(); c.lineTo(lx, E0); c.lineTo(fx, E0); c.closePath(); c.fillStyle = body; c.fill(); c.clip(); gridIn(Math.max(xa, s.x0), Math.min(xb, s.x1), topY, bot, k); c.restore(); c.beginPath(); kn.forEach((q, i) => i ? c.lineTo(sx(q.x), sy(u ? q.a : q.b)) : c.moveTo(sx(q.x), sy(u ? q.a : q.b))); c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); } }
}
const HINT = { cube: '눌러서 점프', ball: '누르면 위아래로 뒤집기', ship: '누르고 있으면 올라가기', wave: '누르면 위로, 떼면 아래로' };
R.pathY = (L, t) => { const k = clamp(t * 16 - 1, 0, L.path.length - 1.001), f = Math.floor(k); return L.path[f] + (L.path[f + 1] - L.path[f]) * (k - f); };
function things(L, G, xa, xb, k, beat) {
  const A = css(pal[5]), Ed = css(pal[3]);
  for (const q of L.spikes) { if (q.x < xa || q.x > xb) continue; const X = sx(q.x), Y = sy(q.y), h = U * (.92 + .16 * k) * q.d, w = U * .47; c.beginPath(); c.moveTo(X - w, Y); c.lineTo(X, Y - h); c.lineTo(X + w, Y); c.closePath(); c.fillStyle = css(pal[4]); c.fill(); c.strokeStyle = Ed; c.lineWidth = Math.max(2, U * .065); c.stroke(); c.fillStyle = A; c.beginPath(); c.moveTo(X - w * .32, Y - h * .16); c.lineTo(X, Y - h * .56); c.lineTo(X + w * .32, Y - h * .16); c.fill(); }
  for (const s of L.secs) for (const z of s.zap || []) { if (z.x1 < xa || z.x0 > xb) continue; const n = Math.round((z.x1 - z.x0) * 1.5), q = (z.x1 - z.x0) / n; // 닿으면 죽는 바닥과 천장
    for (const [y, d] of [[s.F, 1], [s.F + E.SHIPH, -1]]) { const Y = sy(y), h = U * (E.ZAP + .1 + .1 * k) * d; c.beginPath(); c.moveTo(sx(z.x0), Y); for (let i = 0; i < n; i++) { c.lineTo(sx(z.x0 + (i + .5) * q), Y - h); c.lineTo(sx(z.x0 + (i + 1) * q), Y); } c.closePath(); c.fillStyle = css(pal[4]); c.fill(); c.strokeStyle = A; c.lineWidth = Math.max(2, U * .06); c.lineJoin = 'round'; c.stroke(); } }
  for (const q of L.hz) { if (q.x < xa || q.x > xb) continue; const X = sx(q.x); c.lineJoin = 'round'; c.fillStyle = css(pal[4]); c.strokeStyle = Ed; c.lineWidth = Math.max(2, U * .07);
    if (q.k === 'bar') { const w = U * .5, tip = sy(q.up ? q.b : q.a), root = sy(q.up ? q.a : q.b), d = q.up ? 1 : -1, h = U * .45; c.beginPath(); c.moveTo(X - w, root); c.lineTo(X - w, tip + h * d); c.lineTo(X - w, tip + h * d); c.lineTo(X, tip); c.lineTo(X + w, tip + h * d); c.lineTo(X + w, root); c.closePath(); c.fill(); c.stroke(); c.fillStyle = A; for (let y = tip + d * U * .75; (root - y) * d > U * .2; y += d * U * .7) { c.beginPath(); c.moveTo(X - w * .55, y + d * U * .22); c.lineTo(X, y); c.lineTo(X + w * .55, y + d * U * .22); c.lineTo(X + w * .55, y + d * U * .4); c.lineTo(X, y + d * U * .18); c.lineTo(X - w * .55, y + d * U * .4); c.closePath(); c.fill(); } }
    else { const Y = sy(q.y), r = U * q.r * (1 + .06 * k), n = Math.round(7 + q.r * 5), o = beat * 2.4; c.beginPath(); for (let i = 0; i < n; i++) { const a = o + i / n * TAU, b = a + TAU / n * .72; c.lineTo(X + Math.cos(a) * r * .78, Y + Math.sin(a) * r * .78); c.lineTo(X + Math.cos(b) * r * 1.06, Y + Math.sin(b) * r * 1.06); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = A; c.beginPath(); c.arc(X, Y, r * .42, 0, TAU); c.fill(); c.fillStyle = css(pal[4]); c.beginPath(); c.arc(X, Y, r * .16, 0, TAU); c.fill(); } }
  for (const s of L.secs) { if (!s.i || s.x0 < xa || s.x0 > xb || L.secs[s.i - 1].m === s.m) continue; const X = sx(s.x0), Y = sy(R.pathY(L, s.t0) + .5); for (let i = 0; i < 3; i++) { c.strokeStyle = i & 1 ? Ed : A; c.lineWidth = U * (.2 - i * .04); c.beginPath(); c.ellipse(X, Y, U * (.5 + i * .16 + .1 * k), U * (1.7 + i * .22 + .15 * k), 0, beat * 2 + i * 2, beat * 2 + i * 2 + 4.4); c.stroke(); } }
  for (const q of L.pads) { if (q.x < xa || q.x > xb) continue; const X = sx(q.x), Y = sy(q.y); c.fillStyle = A; c.beginPath(); c.ellipse(X, Y, U * .5, U * (.2 + .12 * k), 0, Math.PI, TAU); c.fill(); c.strokeStyle = Ed; c.lineWidth = 3; c.stroke(); for (let i = 0; i < 3; i++) { const u = (beat * 1.5 + i / 3) % 1; c.fillStyle = css(pal[5], 1 - u); c.fillRect(X - U * .3 + i * U * .25, Y - U * (.3 + u * 1.4), U * .09, U * .3); } }
  const ring = (X, Y, d, r, col) => { if (d > 0 && d < 1.1) { c.strokeStyle = col; c.globalAlpha = Math.min(1, (1.1 - d) * 2); c.lineWidth = Math.max(2, U * .06); c.beginPath(); c.arc(X, Y, U * (r + d * 1.3), 0, TAU); c.stroke(); c.globalAlpha = 1; } };
  for (const q of L.orbs) { if (q.x < xa || q.x > xb) continue; const X = sx(q.x), Y = sy(q.y), used = q.i <= G.st.orb, r = U * (.36 + .07 * k); c.globalAlpha = used ? .35 : 1; c.fillStyle = A; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, r * .5, 0, TAU); c.fill(); c.strokeStyle = Ed; c.lineWidth = U * .08; c.beginPath(); c.arc(X, Y, r * 1.45, beat * 3, beat * 3 + 2.2); c.moveTo(X + Math.cos(beat * 3 + Math.PI) * r * 1.45, Y + Math.sin(beat * 3 + Math.PI) * r * 1.45); c.arc(X, Y, r * 1.45, beat * 3 + Math.PI, beat * 3 + Math.PI + 2.2); c.stroke(); c.globalAlpha = 1; if (!used) ring(X, Y, q.t - beat, .5, Ed); }
  if (G.guide) {
    if (G.practice) { c.fillStyle = css(pal[3], .75); for (let t = Math.ceil(beat * 8) / 8; t < beat + 5; t += 1 / 8) { const X = L.X(t); if (X > xb || t > L.end) break; c.beginPath(); c.arc(sx(X), sy(R.pathY(L, t) + .5), U * .055, 0, TAU); c.fill(); } }
    for (const n of L.notes) { if (!n.judge || n.k === 'orb') continue; const d = n.t - beat; if (d < -.1) continue; const X = L.X(n.t); if (X > xb) break; const px = sx(X), py = sy(R.pathY(L, n.t) + .5), h = U * .2; ring(px, py, d, .55, A); c.fillStyle = A; c.strokeStyle = INK; c.lineWidth = 2.5; if (n.k === 'release') { c.beginPath(); c.arc(px, py, h * .7, 0, TAU); c.stroke(); } else { c.beginPath(); c.moveTo(px, py - h); c.lineTo(px + h, py); c.lineTo(px, py + h); c.lineTo(px - h, py); c.closePath(); c.fill(); c.stroke(); } }
  }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const label = (x, y, t, z) => { const X = sx(x); if (X < -400 || X > W + 400) return; c.font = `${U * z}px ${FONT}`; c.lineWidth = U * .15; c.strokeStyle = INK; c.strokeText(t, X, sy(y)); c.fillStyle = '#fff'; c.fillText(t, X, sy(y)); };
  if (!G.attract) { if (G.attempt) label(L.secs[0].x0 + 5, 4.4, `${G.attempt}번째 도전`, .8); if (L.def.stars < 3) for (const s of L.secs) if (!s.i || L.secs[s.i - 1].m !== s.m) label(s.x0 + (s.i ? 5.5 : 13), R.pathY(L, s.t0 + .3) + (s.m === 'cube' ? 2.6 : .5) + (s.i ? 0 : .5), HINT[s.m], .5); }
  const own = G.practice && G.marks.length;
  if (own) for (const m of G.marks) { const X = L.X(m.t); if (X < xa || X > xb) continue; const px = sx(X), py = sy(m.y + .5), h = U * (.42 + .06 * k); c.fillStyle = A; c.strokeStyle = INK; c.lineWidth = U * .09; c.beginPath(); c.moveTo(px, py - h * 1.3); c.lineTo(px + h, py); c.lineTo(px, py + h * 1.3); c.lineTo(px - h, py); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, h * .3, 0, TAU); c.fill(); }
  for (const cp of G.practice && !own ? L.cps : []) { const X = L.X(cp.t); if (X < xa || X > xb) continue; const on = cp.t <= beat, px = sx(X), py = sy(cp.y); c.fillStyle = on ? A : css(pal[3], .8); c.fillRect(px - 2, py - U * 1.9, 4, U * 1.9); poly([[px, py - U * 1.9], [px + U * .7, py - U * 1.6], [px, py - U * 1.3]]); }
}
function drawTrail(st, x, y, k, dt) {
  if (!st.dead) { const l = trail[trail.length - 1]; if (!l || x - l.x > .16 || (st.mode === 'wave' && l.v !== Math.sign(st.vy))) trail.push({ x, y: y + .5, v: Math.sign(st.vy), m: st.mode }); if (l && x < l.x) trail = []; }
  while (trail.length && trail[0].x < x - 7) trail.shift();
  if (trail.length < 2) return; const solid = st.mode === 'wave'; c.lineCap = 'round'; c.lineJoin = 'round';
  if (R.lite && !solid) return;
  for (const [w, col, a] of solid ? [[.34, pal[5], .9], [.14, [255, 255, 255], 1]] : [[.62, pal[5], .4], [.26, pal[3], .75]]) {
    const n = trail.length, ch = 6; for (let q = 0; q < ch; q++) { const i0 = Math.floor(q * (n - 1) / ch), i1 = Math.floor((q + 1) * (n - 1) / ch); if (i1 <= i0) continue; const u = (q + 1) / ch; c.strokeStyle = css(col, a * u); c.lineWidth = U * w * (solid ? 1 : u) * (1 + .2 * k); c.beginPath(); for (let i = i0; i <= i1; i++) { const p = trail[i]; i === i0 ? c.moveTo(sx(p.x), sy(p.y)) : c.lineTo(sx(p.x), sy(p.y)); } if (q === ch - 1) c.lineTo(sx(x), sy(y + .5)); c.stroke(); } }
}
window.Render = R;
})();
