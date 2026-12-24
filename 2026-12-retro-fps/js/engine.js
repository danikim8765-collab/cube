'use strict';
// 월드(칸 단위 지형, 광선 검사, 조명)와 WebGL 렌더러
class World {
  constructor(L) {
    this.L = L; this.W = L.W; this.H = L.H; this.light = new Float32Array(L.W * L.H * 12);
    this.seen = new Uint8Array(L.W * L.H); this.tide = 0;
    for (const c of L.cells) c.dyn = !!(c.mv || c.tide || c.sw);
    for (const q of L.lamps) { const c = this.at(Math.floor(q.x), Math.floor(q.y)); if (c && !c.s && !c.sky && !c.door) c.lampc = 1; }
    this.bake();
  }
  at(x, y) { return x < 0 || y < 0 || x >= this.W || y >= this.H ? null : this.L.cells[y * this.W + x]; }
  doorAt(x, y) { const c = this.at(x, y); return c && c.door; }
  // 방향 (dx,dy,dz)로 max만큼 광선을 쏘아 처음 닿는 곳을 찾는다
  trace(x, y, z, dx, dy, dz, max) {
    let cx = Math.floor(x), cy = Math.floor(y), t = 0, side = 0;
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ix = dx ? Math.abs(1 / dx) : 1e9, iy = dy ? Math.abs(1 / dy) : 1e9;
    let tx = dx ? (dx > 0 ? cx + 1 - x : x - cx) * ix : 1e9, ty = dy ? (dy > 0 ? cy + 1 - y : y - cy) * iy : 1e9;
    for (let n = 0; n < 200; n++) {
      const c = this.at(cx, cy); if (!c || c.s) return { t, cx, cy, side, hit: 1 };
      const z0 = z + dz * t; if (t > 0 && (z0 < c.f || (z0 > c.c && !c.sky))) return { t, cx, cy, side, hit: 1 };
      const tn = Math.min(tx, ty, max);
      if (dz < 0) { const q = (c.f - z) / dz; if (q >= t && q <= tn) return { t: q, cx, cy, side: 2, hit: 1 }; }
      if (dz > 0 && !c.sky) { const q = (c.c - z) / dz; if (q >= t && q <= tn) return { t: q, cx, cy, side: 3, hit: 1 }; }
      if (c.door && c.door.open < 1) { const d = c.door, q = d.ns ? (dy ? (cy + .5 - y) / dy : -1) : dx ? (cx + .5 - x) / dx : -1; if (q >= t && q <= tn) { const lat = d.ns ? x + dx * q - cx : y + dy * q - cy; if (Math.abs(lat - .5) >= d.open * .5) return { t: q, cx, cy, side: d.ns ? 1 : 0, hit: 1 }; } }
      if (tn >= max) return { t: max, cx, cy, side, hit: 0 };
      if (tx < ty) { t = tx; tx += ix; cx += sx; side = 0; } else { t = ty; ty += iy; cy += sy; side = 1; }
    }
    return { t: max, hit: 0 };
  }
  los(a, b, za, zb) { const dx = b.x - a.x, dy = b.y - a.y; return !this.trace(a.x, a.y, za, dx, dy, zb - za, 1).hit; }
  // 칸마다 네 모서리의 색 조명을 미리 계산한다
  bake() {
    const { L, W, H, light } = this, open = (x, y) => { const c = this.at(x, y); return c && !c.s; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = this.at(x, y); if (c.s) continue;
      for (let k = 0; k < 4; k++) {
        const kx = k & 1, ky = k >> 1, px = x + (kx ? .93 : .07), py = y + (ky ? .93 : .07), amb = c.l * 1.3 + .05, cool = c.sky ? [.72, 1, 1.05] : [.85, 1, 1]; let r = amb * cool[0], g = amb * cool[1], b = amb * cool[2];
        for (const q of L.lamps) { const dx = q.x + .5 - px, dy = q.y + .5 - py, d = Math.hypot(dx, dy); if (d > q.r) continue; let bl = 0; const n = Math.ceil(d * 4); for (let i = 1; i < n; i++) if (!open(Math.floor(px + dx * i / n), Math.floor(py + dy * i / n))) { bl = 1; break; } if (bl) continue; const v = (1 - d / q.r) ** 1.3 * 1.1; r += q.col[0] * v; g += q.col[1] * v; b += q.col[2] * v; }
        const ox = kx ? 1 : -1, oy = ky ? 1 : -1, ao = (open(x + ox, y) ? 0 : 1) + (open(x, y + oy) ? 0 : 1) + (open(x + ox, y + oy) ? 0 : .5), m = 1 - Math.min(ao, 2) * .13, i = (y * W + x) * 12 + k * 3;
        light[i] = r * m; light[i + 1] = g * m; light[i + 2] = b * m;
      }
    }
  }
  lightAt(x, y) { const cx = Math.floor(x), cy = Math.floor(y), c = this.at(cx, cy); if (!c || c.s) return [.4, .4, .4]; const u = x - cx, v = y - cy, i = (cy * this.W + cx) * 12, l = this.light, o = []; for (let k = 0; k < 3; k++) o.push((l[i + k] * (1 - u) + l[i + 3 + k] * u) * (1 - v) + (l[i + 6 + k] * (1 - u) + l[i + 9 + k] * u) * v); return o; }
  // 지형 메시. dyn=true면 움직이는 칸과 그 이웃만
  mesh(dyn, buf) {
    const { W, H, light } = this, T = Art.T, S4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; buf.n = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const c = this.at(x, y); if (c.s) continue;
      const nb = S4.map(([a, b]) => this.at(x + a, y + b)); if ((c.dyn || nb.some(n => n.dyn)) !== dyn) continue;
      const li = (y * W + x) * 12, C = k => [light[li + k * 3], light[li + k * 3 + 1], light[li + k * 3 + 2]], c0 = C(0), c1 = C(1), c2 = C(2), c3 = C(3);
      const lq = c.liq, ft = T[lq || c.ft];
      buf.quad([x, c.f, y], [x + 1, c.f, y], [x + 1, c.f, y + 1], [x, c.f, y + 1], [x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], ft, c0, c1, c3, c2, lq ? 2 : 0);
      buf.quad([x, c.c, y], [x + 1, c.c, y], [x + 1, c.c, y + 1], [x, c.c, y + 1], [x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], c.lampc ? T.cLamp : T[c.ct], c0, c1, c3, c2, c.sky ? 3 : 0);
      for (let k = 0; k < 4; k++) {
        const n = nb[k], [ax, ay] = S4[k];
        // 벽면의 왼쪽·오른쪽 끝점 (안쪽에서 바라볼 때)
        const [p, q, cp, cq] = k === 0 ? [[x + 1, y], [x + 1, y + 1], c1, c3] : k === 1 ? [[x, y + 1], [x, y], c2, c0] : k === 2 ? [[x + 1, y + 1], [x, y + 1], c3, c2] : [[x, y], [x + 1, y], c0, c1];
        const u0 = k === 0 ? y : k === 1 ? -y - 1 : k === 2 ? -x - 1 : x;
        const wall = (h0, h1, tn, base, dark = 1) => { if (tn === 'turb' && n.rect) { const [X, Y, w, h] = n.rect, o = k === 0 ? -Y : k === 1 ? Y + h : k === 2 ? X + w : -X, z = 8 / 3, f = v => (v + o) / z, g = v => (base - v) / z; return buf.quad([p[0], h0, p[1]], [q[0], h0, q[1]], [q[0], h1, q[1]], [p[0], h1, p[1]], [f(u0), g(h0)], [f(u0 + 1), g(h0)], [f(u0 + 1), g(h1)], [f(u0), g(h1)], T.turb, cp, cq, cq, cp, 0); } const m = (v, s) => [v[0] * s, v[1] * s, v[2] * s]; buf.quad([p[0], h0, p[1]], [q[0], h0, q[1]], [q[0], h1, q[1]], [p[0], h1, p[1]], [u0, base - h0], [u0 + 1, base - h0], [u0 + 1, base - h1], [u0, base - h1], T[tn], m(cp, .8 * dark), m(cq, .8 * dark), cq, cp, 0); };
        if (n.s) {
          const sp = n.sw ? (n.sw.on ? 'sw1' : 'sw0') : n.tw;
          if (sp && sp !== 'turb' && c.f + 1 < c.c) { wall(c.f, c.f + 1, sp, c.f + 1); wall(c.f + 1, c.c, c.w, c.f); } else wall(c.f, c.c, sp || c.w, c.f);
        } else {
          if (n.f > c.f) wall(c.f, n.f, n.f - c.f < .5 ? 'fPlate' : n.w, n.f, .9);
          if (n.c < c.c && !(n.sky && c.sky)) wall(n.c, c.c, c.w, c.f);
        }
      }
    }
    return buf;
  }
}

class Buf { // 정점: 위치3 uv2 타일4 색3 종류1 = 13
  constructor(n) { this.a = new Float32Array(n * 13); this.n = 0; }
  v(p, uv, t, c, k) { let i = this.n * 13; if (i + 13 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } const a = this.a; a[i++] = p[0]; a[i++] = p[1]; a[i++] = p[2]; a[i++] = uv[0]; a[i++] = uv[1]; a[i++] = t.x; a[i++] = t.y; a[i++] = t.w; a[i++] = t.h; a[i++] = c[0]; a[i++] = c[1]; a[i++] = c[2]; a[i] = k; this.n++; }
  quad(a, b, c, d, ua, ub, uc, ud, t, ca, cb, cc, cd, k) { this.v(a, ua, t, ca, k); this.v(b, ub, t, cb, k); this.v(c, uc, t, cc, k); this.v(a, ua, t, ca, k); this.v(c, uc, t, cc, k); this.v(d, ud, t, cd, k); }
}

class Renderer {
  constructor(canvas) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false }); if (!gl) throw new Error('no-webgl');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const P = this.p = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, `
      attribute vec3 aP; attribute vec2 aU; attribute vec4 aT; attribute vec3 aC; attribute float aK;
      uniform vec3 cam; uniform vec2 dir, foc; uniform float flat2, shake;
      varying vec3 vR, vC; varying vec2 vU; varying vec4 vT; varying float vK;
      void main(){ vU=aU; vT=aT; vC=aC; vK=aK; vR=aP-cam;
        if(flat2>.5){ gl_Position=vec4(aP.xy,-.99,1.); return; }
        float x=dot(vR.xz,vec2(-dir.y,dir.x)), z=dot(vR.xz,dir);
        gl_Position=vec4(x*foc.x,(vR.y+shake*z)*foc.y,z*1.0008-.1,z); }`));
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec3 vR, vC; varying vec2 vU; varying vec4 vT; varying float vK;
      uniform sampler2D atlas, sky; uniform vec3 fog, cam; uniform float time, flat2; uniform vec4 dl[8]; uniform vec3 dc[8];
      float bayer(vec2 p){ p=mod(floor(p),4.); float a=mod(p.x,2.),b=mod(p.y,2.),c=floor(p.x/2.),d=floor(p.y/2.); return (4.*mod(2.*a+3.*b,4.)+mod(2.*c+3.*d,4.))/16.; }
      void main(){
        float by=bayer(gl_FragCoord.xy); vec3 col;
        if(vK>2.5&&vK<3.5){ float d=length(vR.xz); vec2 s=vec2(atan(vR.z,vR.x)/3.14159265, 1.-vR.y/max(d,.01)*.95); s.y=clamp(s.y,.01,.99); s.x=fract(s.x); col=texture2D(sky,s).rgb; }
        else if(vK>3.5){ col=vC; }
        else {
          vec2 u=vU; if(vK>1.5) u+=vec2(sin(u.y*3.+time*1.3),cos(u.x*3.+time))*.09+time*.03;
          vec2 q=vK>.5&&vK<1.5? vU : floor(clamp(fract(u),0.,.9999)*64.);
          vec4 t=texture2D(atlas,(vT.xy+q+(vK>.5&&vK<1.5?vec2(0.):vec2(.5)))/2048.);
          if(t.a<.2) discard;
          vec3 l=vC;
          for(int i=0;i<8;i++){ float r=dl[i].w; if(r>0.){ float d=flat2>.5?length(cam-dl[i].xyz):length(vR+cam-dl[i].xyz); if(d<r) l+=dc[i]*pow(1.-d/r,1.5); } }
          if(t.a<.8) l=max(l,vec3(1.12));
          l=floor(l*10.+by*.9)/10.; col=t.rgb*min(l,vec3(1.9));
          if(flat2<.5){ float f=1.-exp(-length(vR.xz)*(t.a<.8?.022:.05)); col=mix(col,fog,floor(f*14.+by*.8)/14.); }
        }
        col=floor(col*24.+by)/24.;
        gl_FragColor=vec4(col,1.);
      }`));
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    this.u = {}; for (const n of ['cam', 'dir', 'foc', 'flat2', 'shake', 'atlas', 'sky', 'fog', 'time', 'dl', 'dc']) this.u[n] = gl.getUniformLocation(P, n);
    this.vb = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()]; this.cnt = [0, 0, 0]; this.dynBuf = new Buf(20000); this.spr = new Buf(20000); this.hud = new Buf(100);
    ['aP', 'aU', 'aT', 'aC', 'aK'].forEach((n, i) => gl.bindAttribLocation(P, i, n)); gl.linkProgram(P); gl.useProgram(P); for (const n in this.u) this.u[n] = gl.getUniformLocation(P, n);
    for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
    this.tex(0, Art.atlas.size, Art.atlas.size, Art.atlas.data); this.skies = [Art.sky(0), Art.sky(1)]; this.setSky(0);
    gl.uniform1i(this.u.atlas, 0); gl.uniform1i(this.u.sky, 1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }
  tex(unit, w, h, px) { const gl = this.gl; this['t' + unit] = this['t' + unit] || gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this['t' + unit]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.NEAREST); for (const k of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + k], gl.CLAMP_TO_EDGE); }
  setSky(i) { const s = this.skies[i]; this.tex(1, s.w, s.h, s.px); }
  resize() { const c = this.cv, a = Math.max(.45, Math.min(2.6, c.clientWidth / Math.max(1, c.clientHeight))), h = 240, w = Math.round(h * a); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } this.asp = a; }
  up(i, b, mode) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.vb[i]); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n * 13), mode); this.cnt[i] = b.n; }
  setWorld(w) { this.w = w; this.up(0, w.mesh(false, new Buf(60000)), this.gl.STATIC_DRAW); this.dirty(); this.setSky(w.L.sky); }
  dirty() { this.up(1, this.w.mesh(true, this.dynBuf), this.gl.DYNAMIC_DRAW); }
  draw(i) { const gl = this.gl; if (!this.cnt[i]) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.vb[i]); let o = 0; [3, 2, 4, 3, 1].forEach((n, k) => { gl.vertexAttribPointer(k, n, gl.FLOAT, false, 52, o * 4); o += n; }); gl.drawArrays(gl.TRIANGLES, 0, this.cnt[i]); }
  // 카메라를 마주 보는 스프라이트
  sprite(r, x, y, z, scale, L, sink = 3) { const w = r.w / scale / 2, h = r.h / scale, rx = -this.sa * w, ry = this.ca * w, z0 = z - sink / scale, e = .01, u0 = r.x + e, u1 = r.x + r.w - e, v0 = r.y + e, v1 = r.y + r.h - e; this.spr.quad([x - rx, z0, y - ry], [x + rx, z0, y + ry], [x + rx, z0 + h, y + ry], [x - rx, z0 + h, y - ry], [u0 - r.x, v1 - r.y], [u1 - r.x, v1 - r.y], [u1 - r.x, v0 - r.y], [u0 - r.x, v0 - r.y], r, L, L, L, L, 1); }
  dot(x, y, z, s, col) { const rx = -this.sa * s, ry = this.ca * s; this.spr.quad([x - rx, z - s, y - ry], [x + rx, z - s, y + ry], [x + rx, z + s, y + ry], [x - rx, z + s, y - ry], [0, 0], [0, 0], [0, 0], [0, 0], Art.T.blank, col, col, col, col, 4); }
  door(d, c) {
    const L = this.w.lightAt(d.x + .5, d.y + .5), T = Art.T[d.tex], h = .07, v1 = .001, v0 = .999, o = d.open * .5, m = L.map(v => v * .7);
    for (const s of [0, 1]) {
      const a = s ? .5 + o : -o, b = a + .5, u0 = s ? .5 : .001, u1 = s ? .999 : .4999, P = (l, dd, z) => d.ns ? [d.x + l, z, d.y + .5 + dd] : [d.x + .5 + dd, z, d.y + l];
      for (const e of [-h, h]) this.spr.quad(P(a, e, c.f), P(b, e, c.f), P(b, e, c.c), P(a, e, c.c), [u0, v0], [u1, v0], [u1, v1], [u0, v1], T, m, m, L, L, 0);
      const g = s ? a : b; this.spr.quad(P(g, -h, c.f), P(g, h, c.f), P(g, h, c.c), P(g, -h, c.c), [.1, v0], [.14, v0], [.14, v1], [.1, v1], T, m, m, m, m, 0);
    }
  }
  begin(cam) { this.cam = cam; this.ca = Math.cos(cam.a); this.sa = Math.sin(cam.a); this.spr.n = 0; }
  end(time, lights, weapon) {
    const gl = this.gl, u = this.u, w = this.w, cam = this.cam, fy = this.asp < 1 ? 1.35 : 1.62; gl.viewport(0, 0, this.cv.width, this.cv.height);
    const f = w.L.fog; gl.clearColor(f[0], f[1], f[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(u.cam, cam.x, cam.z, cam.y); gl.uniform2f(u.dir, this.ca, this.sa); gl.uniform2f(u.foc, fy / this.asp, fy); gl.uniform1f(u.flat2, 0); gl.uniform1f(u.shake, cam.shake || 0); gl.uniform3fv(u.fog, f); gl.uniform1f(u.time, time);
    const A = new Float32Array(32), C = new Float32Array(24); lights.slice(0, 8).forEach((l, i) => { A.set([l.x, l.z, l.y, l.r], i * 4); C.set(l.c, i * 3); }); gl.uniform4fv(u.dl, A); gl.uniform3fv(u.dc, C);
    this.draw(0); this.draw(1); this.up(2, this.spr, gl.DYNAMIC_DRAW); this.draw(2);
    if (weapon) { // 화면에 붙는 무기
      const r = weapon.r, sx = 2 / this.cv.width, sy = 2 / this.cv.height, x0 = Math.round(this.cv.width / 2 - r.w / 2 + weapon.x) * sx - 1, y0 = -1 - Math.round(weapon.y) * sy, x1 = x0 + r.w * sx, y1 = y0 + r.h * sy, l = weapon.l, e = .01; this.hud.n = 0;
      this.hud.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [e, r.h - e], [r.w - e, r.h - e], [r.w - e, e], [e, e], r, l, l, l, l, 1); gl.uniform1f(u.flat2, 1); this.up(2, this.hud, gl.DYNAMIC_DRAW); this.draw(2);
    }
  }
}
