// 피트 3D 중계 장면. 자세는 모두 "정차 후 몇 초인지"로만 계산해서, 멈추거나 다시 그려도 똑같다.
// 좌표(m): +x 차 앞, +y 위, +z 카메라 쪽.
const PX = 5.45 / 46;                       // 2D 1px이 3D로 몇 m인지
const HUB = [[1.72, .84], [-1.72, .84], [1.72, -.84], [-1.72, -.84]];   // [x, z] 앞/뒤 × 카메라쪽/벽쪽
const WR = .36;
const FUMBLES = ['바퀴를 놓쳤어요!', '휠건이 걸렸어요!', '잭이 미끄러졌어요!', '크루끼리 부딪혔어요!'];

const sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = v => { v = sat(v); return v * v * (3 - 2 * v); };
const seg = (v, a, b) => sat((v - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const bounce = t => { t = sat(t); const n = 7.56, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) { t -= 1.5 / d; return n * t * t + .75; } if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + .9375; } t -= 2.625 / d; return n * t * t + .984; };

class PitCam {
  constructor(canvas) {
    this.canvas = canvas; this.ok = false;
    try { this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
    this.ok = true;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.cam = new THREE.PerspectiveCamera(36, 1.6, .1, 80);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = [0, 1, 2, 3].map(() => new THREE.Vector3());
    this.UP = new THREE.Vector3(0, 1, 0); this.col = new THREE.Color();
  }
  size(w, h, r) { if (!this.ok) return; this.r.setPixelRatio(r); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  mat(c, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: 0 }, o)); }
  mesh(geo, mat, x = 0, y = 0, z = 0, parent = this.scene, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
  box(w, h, d, mat, x, y, z, parent, cast) { return this.mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, cast); }
  tex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

  setTeam(team, num, theme) {
    if (!this.ok) return;
    this.team = team; this.num = num;
    this.scene?.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } });
    this.scene = new THREE.Scene();
    const warm = theme === 'noeul', pine = theme === 'solgogae';
    this.scene.background = new THREE.Color(warm ? '#ffcf9d' : pine ? '#bfdcd6' : '#b5ddf5');
    this.scene.add(new THREE.HemisphereLight(warm ? '#fff0e0' : '#eef6ff', warm ? '#c99a86' : '#938d84', warm ? 2.3 : 1.95));
    const sun = new THREE.DirectionalLight(warm ? '#ffc896' : '#fff3dc', warm ? 3.5 : 3.2);
    sun.position.set(warm ? 9 : 5.5, warm ? 6.5 : 10, 6); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
    const sc = sun.shadow.camera; sc.left = -7.5; sc.right = 7.5; sc.top = 6; sc.bottom = -5; sc.near = 1; sc.far = 30; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
    this.scene.add(sun);
    this.sun = sun;
    this.backdrop(theme); this.stage(team, num); this.car = this.buildCar(team, num); this.scene.add(this.car);
    this.crewParts(team); this.props(team);
    this.pose = null; this.shake = 0; this.look = [0, .5, 0]; this.eye = [3.5, 3.3, 6.4];
    this.r.compile(this.scene, this.cam);
  }

  backdrop(theme) {
    const warm = theme === 'noeul', pine = theme === 'solgogae';
    const pic = this.tex(2048, 512, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h); (warm ? ['#ff9d7a', '#ffc58c', '#ffe3b0'] : pine ? ['#8fc4d8', '#c4e2e4', '#e3f0e8'] : ['#6fbcec', '#a9dbf6', '#def2fb']).forEach((c, i) => sky.addColorStop(i / 2, c)); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      if (warm) { g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(760, 330, 50, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, r] of [[160, 130, 34], [210, 118, 46], [265, 134, 32], [560, 200, 26], [600, 190, 36], [648, 202, 24], [1050, 120, 38], [1105, 108, 50], [1165, 126, 34], [1660, 170, 30], [1702, 160, 42], [1750, 174, 28]]) { g.beginPath(); g.ellipse(x, y, r * 1.5, r * .62, 0, 0, 7); g.fill(); }
      const hill = (base, amp, c, f, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, base - Math.abs(Math.sin(x * f + p)) * amp - Math.sin(x * f * 2.7) * amp * .2); g.lineTo(w, h); g.fill(); };
      hill(400, pine ? 150 : 70, warm ? '#d98a78' : pine ? '#6ea596' : '#8cc0a0', .0042, 1); hill(425, pine ? 90 : 46, warm ? '#b56a62' : pine ? '#3f7d66' : '#62a565', .0066, 2);
      for (let x = 0; x < w; x += pine ? 15 : 34) { const q = (x * 37) % 23, H = 24 + q; g.fillStyle = warm ? '#7d5a4a' : pine ? '#275a45' : '#3f8a45'; g.beginPath(); if (pine) { g.moveTo(x - 9, 452); g.lineTo(x, 452 - H * 1.7); g.lineTo(x + 9, 452); } else g.arc(x, 444 - q * .3, 15 + q * .4, 0, 7); g.fill(); }
      const cs = ['#e2374a', '#2b5cf0', '#ffc21a', '#fff', '#10b39d']; for (const [x0, n] of [[330, 46], [1240, 60]]) { g.fillStyle = '#f7f6fb'; g.fillRect(x0 - 6, 344, n * 9 + 12, 12); g.fillStyle = '#8f8aa8'; g.fillRect(x0, 356, n * 9, 84); for (let r = 0; r < 8; r++) for (let k = 0; k < n; k++) if ((r * 7 + k * 13) % 9) { g.fillStyle = cs[(r * 3 + k * 5) % 5]; g.fillRect(x0 + 2 + k * 9, 361 + r * 10, 6, 7); } }
      g.fillStyle = warm ? '#caa06f' : pine ? '#5b9a5f' : '#79b34f'; g.fillRect(0, 440, w, 80);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(112, 28), new THREE.MeshBasicMaterial({ map: pic })); m.position.set(-6, 10.2, -30); this.scene.add(m);
  }

  stage(t, num) {
    // 바닥
    const floor = this.tex(1024, 512, (g, w, h) => {
      g.fillStyle = '#73767f'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      const X = x => (x + 12) / 24 * w, Z = z => (z + 6) / 12 * h;
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(X(-3.2), Z(-1.5), X(3.2) - X(-3.2), Z(1.5) - Z(-1.5));
      g.strokeStyle = t.c; g.lineWidth = 9; g.strokeRect(X(-3.3), Z(-1.55), X(3.3) - X(-3.3), Z(1.55) - Z(-1.55));
      g.strokeStyle = '#fff'; g.lineWidth = 5; for (const x of [-1.72, 1.72]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(x), Z(s * 1.55)); g.lineTo(X(x), Z(s * 2.25)); g.stroke(); }
      g.fillStyle = '#fff'; g.fillRect(0, Z(4), w, 6);
      g.fillStyle = '#ffd21f'; g.fillRect(X(3.3), Z(-1.3), 9, Z(1.3) - Z(-1.3));
      g.fillStyle = 'rgba(20,18,30,.28)'; for (const s of [-.84, .84]) g.fillRect(0, Z(s) - 7, X(1.9), 14);
      g.fillStyle = t.c; g.font = '66px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${num}P`, X(-4.6), Z(0));
    });
    const f = this.mesh(new THREE.PlaneGeometry(24, 12), this.mat('#fff', { map: floor, roughness: .9 }), 0, 0, 0, this.scene, false); f.rotation.x = -Math.PI / 2;
    const far = this.mesh(new THREE.PlaneGeometry(130, 50), this.mat('#6f727c', { roughness: 1 }), 0, -.02, -5, this.scene, false); far.rotation.x = -Math.PI / 2;
    // 차고
    const wall = this.mat('#eceaf2'), dark = this.mat('#2d2a48'), tc = this.mat(t.c), t3 = this.mat(t.c3), grey = this.mat('#a9a7b8', { metalness: .3 });
    this.box(24, .2, 5, this.mat('#d9d6e4'), 0, 3.5, -6.7);
    this.box(24, 4, .3, dark, 0, 2, -8.4, this.scene, false);
    for (const x of [-11.4, -3.85, 3.85, 11.4]) this.box(.5, 3.5, 4.6, wall, x, 1.75, -6.6);
    const band = this.tex(1024, 96, (g, w, h) => { g.fillStyle = t.c; g.fillRect(0, 0, w, h); g.fillStyle = t.c2; g.fillRect(0, h - 10, w, 10); g.fillStyle = t.ink; g.font = '62px "Black Han Sans",sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(t.name, w / 2 + 40, h / 2 - 2); const m = g.measureText(t.name).width; g.save(); g.translate(w / 2 - m / 2 - 42, h / 2 - 38); g.scale(2.8, 2.8); g.fill(new Path2D(t.logo), 'evenodd'); g.restore(); });
    this.mesh(new THREE.BoxGeometry(7.2, .72, .16), [t3, t3, t3, t3, this.mat('#fff', { map: band }), t3], 0, 3.08, -4.22);
    for (const x of [-7.6, 7.6]) this.box(7, .72, .16, this.mat('#cfcbdc'), x, 3.08, -4.22);
    this.box(7.2, 2.7, .1, t3, 0, 1.35, -8.2, this.scene, false);
    const big = this.tex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = t.c2; g.scale(w / 24, w / 24); g.fill(new Path2D(t.logo), 'evenodd'); });
    this.mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: big, transparent: true }), 0, 1.6, -8.12, this.scene, false);
    for (const x of [-1.8, 0, 1.8]) this.mesh(new THREE.BoxGeometry(1.3, .05, .2), new THREE.MeshBasicMaterial({ color: '#fffbe8' }), x, 3.33, -5.3, this.scene, false);
    // 공구함과 타이어 더미
    for (const s of [-1, 1]) { const c = this.box(1.15, .95, .6, tc, s * 2.85, .475, -4.9); for (let i = 0; i < 4; i++) this.box(1.02, .02, .02, this.mat('#fff'), 0, -.3 + i * .2, .31, c, false); this.box(1.2, .05, .65, grey, s * 2.85, .97, -4.9); }
    const tg = new THREE.CylinderGeometry(WR, WR, .34, 26), tm = this.mat('#1a1a20', { roughness: .85 });
    [[-5.2, 'S'], [-6.05, 'M'], [-6.9, 'H'], [5.2, 'H'], [6.05, 'S'], [6.9, 'M']].forEach(([x, k]) => { for (let i = 0; i < 3; i++) { this.mesh(tg, tm, x, .17 + i * .35, -3.9); const r = this.mesh(new THREE.TorusGeometry(.27, .028, 6, 26), this.mat(COMPOUNDS[k].color), x, .345 + i * .35, -3.9, this.scene, false); r.rotation.x = Math.PI / 2; } });
    // 머리 위 구조물과 신호등
    this.box(.14, 3.05, .14, grey, -4.3, 1.52, -3); this.box(.14, 3.05, .14, grey, 4.3, 1.52, -3);
    this.box(8.8, .14, .14, grey, 0, 3, -3);
    this.box(.12, .12, 3, grey, 3.3, 3, -1.6); const lb = this.box(.2, .62, .34, dark, 3.3, 2.7, -.3);
    this.lamp = [['#ff3b30', .15], ['#37e36f', -.15]].map(([c, y]) => this.mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshBasicMaterial({ color: c }), -.1, y, 0, lb, false));
  }

  // 단면을 이어 붙여 차체를 만든다. sec: [x, 중심y, 중심z, 반폭, 반높이, 각진 정도]
  loft(sec, color) {
    const rad = 28, n = 5, pos = [], uv = [], idx = [], N = sec.length - 1;
    const at = u => { const q = Math.min(N - 1e-6, u * N), i = Math.floor(q), t = q - i, e = ease(t) * .35 + t * .65; return sec[i].map((v, j) => mix(v, sec[i + 1][j], j === 0 ? t : e)); };
    const pt = ([x, y, z, w, h, e], a) => { const ca = Math.cos(a), sa = Math.sin(a), p = 2 / e; return [x, y + Math.sign(sa) * Math.pow(Math.abs(sa), p) * h, z + Math.sign(ca) * Math.pow(Math.abs(ca), p) * w]; };
    const L = N * n + 1, R = rad + 1;
    for (let i = 0; i < L; i++) { const S = at(i / (L - 1)); for (let k = 0; k < R; k++) { pos.push(...pt(S, k / rad * 2 * Math.PI)); uv.push(i / (L - 1), k / rad); } }
    for (let i = 0; i < L - 1; i++) for (let k = 0; k < rad; k++) { const a = i * R + k, b = a + 1, d = a + R, e = b + R; idx.push(a, b, d, b, e, d); }
    for (const [i, f] of [[0, 1], [L - 1, 0]]) { const S = at(i / (L - 1)), o = pos.length / 3; pos.push(S[0], S[1], S[2]); uv.push(i / (L - 1), .25); for (let k = 0; k < rad; k++) { const a = i * R + k, b = a + 1; f ? idx.push(o, b, a) : idx.push(o, a, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals();
    // 이음매의 법선을 맞춘다
    const nm = g.attributes.normal; for (let i = 0; i < L; i++) { const a = i * R, b = a + rad, x = nm.getX(a) + nm.getX(b), y = nm.getY(a) + nm.getY(b), z = nm.getZ(a) + nm.getZ(b), l = Math.hypot(x, y, z) || 1; nm.setXYZ(a, x / l, y / l, z / l); nm.setXYZ(b, x / l, y / l, z / l); }
    // 무늬는 면마다 직접 찍는다
    const W = 512, H = 256, rgb = {}, map = this.tex(W, H, c => {
      const im = c.createImageData(W, H), hex = h => rgb[h] ||= [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
      for (let i = 0; i < W; i++) { const S = at((i + .5) / W); for (let k = 0; k < H; k++) { const q = hex(color(...pt(S, (1 - (k + .5) / H) * 2 * Math.PI))), o = (k * W + i) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; } }
      c.putImageData(im, 0, 0);
    });
    return this.shade(new THREE.Mesh(g, this.mat('#fff', { map, roughness: .32, metalness: .05 })));
  }
  rod(a, b, r, mat, parent) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = this.mesh(new THREE.CylinderGeometry(r, r, d, 8), mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, parent); m.quaternion.setFromUnitVectors(this.UP, new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); return m; }

  buildCar(t, num) {
    const car = new THREE.Group(), body = new THREE.Group(); car.add(body); this.body = body;
    const carbon = this.mat('#22222b', { roughness: .5 }), tc = this.mat(t.c, { roughness: .3 }), t2 = this.mat(t.c2, { roughness: .3 }), t3 = this.mat(t.c3, { roughness: .35 });
    const pat = (x, y, z) => {
      const az = Math.abs(z);
      if (t.style === 'arrow') return (x > 1 ? az < .11 && y > .4 : Math.abs(az * 1.7 + (x - .7) * .5) < .16) ? t.c2 : t.c;
      if (t.style === 'split') return z > .02 && !(z > .1 && z < .16) ? t.c2 : t.c;
      if (t.style === 'band') return (x > -.95 && x < -.55) || (x > -.42 && x < -.28) || (x > 1.85 && x < 2.1) ? t.c2 : t.c;
      const w = .42 + Math.sin(x * 2.6) * .14; return Math.abs(y - w) < .055 && x < .8 ? t.c2 : x > 1.5 && y > .42 ? t.c2 : t.c;
    };
    // 가운데 차체: 코 → 조종석 → 엔진 덮개
    body.add(this.loft([[2.62, .34, 0, .05, .035, 2.2], [2.45, .36, 0, .1, .06, 2.3], [1.95, .42, 0, .14, .09, 2.5], [1.3, .48, 0, .2, .14, 2.8], [.75, .5, 0, .3, .2, 3], [.3, .5, 0, .36, .22, 3], [-.2, .52, 0, .36, .24, 3], [-.6, .56, 0, .32, .3, 2.6], [-1.2, .53, 0, .22, .27, 2.4], [-1.9, .45, 0, .12, .18, 2.2], [-2.35, .4, 0, .07, .09, 2]], pat));
    for (const s of [-1, 1]) body.add(this.loft([[.62, .43, s * .52, .2, .15, 3.2], [.3, .42, s * .56, .24, .19, 3.2], [-.4, .4, s * .52, .25, .19, 3], [-1, .35, s * .4, .19, .15, 2.6], [-1.6, .29, s * .24, .1, .09, 2.2]], pat));
    for (const s of [-1, 1]) { const m = this.box(.04, .2, .3, carbon, .635, .44, s * .53, body); m.rotation.y = s * .1; }
    // 공기 흡입구와 지느러미
    body.add(this.loft([[-.12, .86, 0, .1, .1, 2.4], [-.45, .84, 0, .11, .12, 2.3], [-1.05, .72, 0, .07, .12, 2.2], [-1.9, .56, 0, .03, .08, 2]], () => t.c3));
    this.mesh(new THREE.CylinderGeometry(.07, .07, .02, 18), this.mat('#0d0d14'), -.112, .86, 0, body).rotation.z = Math.PI / 2;
    // 바닥판
    this.box(3, .035, 1.36, carbon, -.45, .1, 0, body); this.box(.75, .035, 1, carbon, 1.25, .1, 0, body); this.box(.6, .14, .9, carbon, -2.08, .2, 0, body);
    for (const s of [-1, 1]) this.box(2.5, .07, .03, t2, -.4, .14, s * .69, body);
    // 조종석, 헬멧, 헤일로
    this.mesh(new THREE.SphereGeometry(1, 20, 12), this.mat('#14141c'), .33, .67, 0, body).scale.set(.44, .07, .23);
    this.head = new THREE.Group(); this.head.position.set(.2, .82, 0); body.add(this.head);
    this.mesh(new THREE.SphereGeometry(.155, 22, 16), this.mat(t.c2, { roughness: .2 }), 0, 0, 0, this.head);
    const vis = this.mesh(new THREE.SphereGeometry(.158, 22, 10, -.95, 1.9, 1.15, .62), this.mat('#1c2030', { roughness: .1, metalness: .4 }), 0, 0, 0, this.head); vis.rotation.y = Math.PI;
    const stripe = this.mesh(new THREE.TorusGeometry(.152, .018, 8, 26, Math.PI), this.mat(t.c), 0, 0, 0, this.head);
    const halo = this.mesh(new THREE.TorusGeometry(.33, .032, 10, 26, Math.PI), carbon, .3, .9, 0, body); halo.rotation.set(Math.PI / 2, 0, -Math.PI / 2, 'YXZ'); halo.scale.set(.82, 1.2, 1); halo.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    this.rod([.7, .9, 0], [.98, .62, 0], .025, carbon, body);
    for (const s of [-1, 1]) { this.rod([.3, .9, s * .27], [-.12, .72, s * .3], .03, carbon, body); this.box(.05, .08, .16, t3, .74, .73, s * .5, body); this.rod([.74, .7, s * .42], [.66, .58, s * .3], .01, carbon, body); }
    // 앞날개
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) { const w = this.box(.17, .022, .86, k === 1 ? t2 : k ? tc : t3, 2.53 - k * .15 - .06, .13 + k * .045, s * .5, body); w.rotation.set(0, -s * .16, .16 + k * .08); }
      this.box(.52, .2, .025, t2, 2.3, .2, s * .94, body);
    }
    this.box(.4, .03, .2, carbon, 2.4, .15, 0, body); for (const s of [-1, 1]) this.box(.2, .16, .02, carbon, 2.42, .24, s * .08, body);
    // 뒷날개
    this.box(.32, .035, 1.56, t3, -2.48, .84, 0, body).rotation.z = -.12; this.box(.2, .03, 1.56, tc, -2.62, .95, 0, body).rotation.z = -.5;
    const ep = this.tex(128, 128, (g, w) => { g.fillStyle = t.c; g.fillRect(0, 0, w, w); g.fillStyle = t.style === 'band' ? t.c2 : '#fff'; g.save(); g.translate(24, 24); g.scale(3.4, 3.4); g.fill(new Path2D(t.logo), 'evenodd'); g.restore(); });
    for (const s of [-1, 1]) { const e = this.box(.56, .56, .03, this.mat('#fff', { map: ep, roughness: .35 }), -2.5, .72, s * .79, body); this.box(.05, .5, .04, carbon, -2.42, .58, s * .12, body); }
    this.mesh(new THREE.BoxGeometry(.04, .1, .09), new THREE.MeshBasicMaterial({ color: '#ff4538' }), -2.42, .38, 0, body, false);
    // 번호와 스폰서
    const nt = this.tex(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = t.ink === '#ffffff' ? '#fff' : t.ink; g.font = '118px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (t.style === 'split') { g.lineWidth = 12; g.strokeStyle = t.c3; g.strokeText(num, w / 2, w / 2 + 6); } g.fillText(num, w / 2, w / 2 + 6); });
    for (const s of [-1, 1]) { const p = this.mesh(new THREE.PlaneGeometry(.34, .34), new THREE.MeshStandardMaterial({ map: nt, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide }), -.02, .43, s * .806, body, false); if (s < 0) p.rotation.y = Math.PI; }
    // 서스펜션
    HUB.forEach(([x, z]) => { const s = Math.sign(z), i = x > 0 ? .16 : .12; for (const dx of [-.28, .22]) for (const y of [.3, .46]) this.rod([x + dx, y + .04, s * i], [x, y - .02, z - s * .16], .014, carbon, body); const h = this.mesh(new THREE.CylinderGeometry(.13, .13, .12, 16), this.mat('#8d8d99', { metalness: .5, roughness: .35 }), x, WR, z - s * .1, body); h.rotation.x = Math.PI / 2; });
    return car;
  }
  shade(m) { m.castShadow = m.receiveShadow = true; return m; }

  wheel(rear) {
    const g = new THREE.Group(), w = rear ? .4 : .32;
    const spin = new THREE.Group(); g.add(spin);
    const ty = this.mesh(new THREE.CylinderGeometry(WR, WR, w, 34), this.tyreMat ||= this.mat('#1b1b21', { roughness: .8 }), 0, 0, 0, spin); ty.rotation.x = Math.PI / 2;
    const ring = this.mat('#fff', { roughness: .5 }), rim = this.rimMat, parts = [];
    for (const s of [-1, 1]) {
      const r = this.mesh(new THREE.TorusGeometry(.288, .02, 6, 34), ring, 0, 0, s * (w / 2 + .001), spin, false);
      const d = this.mesh(new THREE.CylinderGeometry(.235, .235, .02, 24), rim, 0, 0, s * (w / 2), spin, false); d.rotation.x = Math.PI / 2;
      for (let k = 0; k < 5; k++) { const b = this.box(.05, .42, .02, this.spokeMat, 0, 0, s * (w / 2 + .008), spin, false); b.rotation.z = k * Math.PI / 5; }
      const n = this.mesh(new THREE.CylinderGeometry(.05, .05, .05, 6), this.nutMat, 0, 0, s * (w / 2 + .02), spin, false); n.rotation.x = Math.PI / 2;
    }
    g.userData = { spin, ring }; this.scene.add(g); return g;
  }

  crewParts(t) {
    this.rimMat = this.mat('#2a2a34', { metalness: .4, roughness: .4 }); this.spokeMat = this.mat(t.c3 === '#12308f' ? '#8fa6e8' : t.c2, { roughness: .4 }); this.nutMat = this.mat('#ffd21f', { roughness: .3 }); this.tyreMat = null;
    this.oldW = [0, 1, 2, 3].map(i => this.wheel(i % 2 === 1)); this.newW = [0, 1, 2, 3].map(i => this.wheel(i % 2 === 1));
    const N = 14, inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m; };
    const suit = this.mat(t.c, { roughness: .75 }), dark = this.mat(t.c3, { roughness: .75 }), black = this.mat('#1c1b26', { roughness: .7 });
    const cap = new THREE.CapsuleGeometry(.5, 1, 5, 12), sph = new THREE.SphereGeometry(1, 18, 14);
    this.I = { torso: inst(cap, suit, N), belt: inst(cap, this.mat(t.c2, { roughness: .75 }), N), leg: inst(cap, dark, N * 4), arm: inst(cap, suit, N * 4), hand: inst(sph, black, N * 2), boot: inst(sph, black, N * 2), helmet: inst(sph, this.mat(t.c2, { roughness: .22 }), N), top: inst(new THREE.SphereGeometry(1, 18, 8, 0, 6.3, 0, .75), this.mat(t.c, { roughness: .22 }), N), visor: inst(new THREE.SphereGeometry(1, 16, 8, .45, 2.25, 1.15, .72), this.mat('#1a2030', { roughness: .08, metalness: .4 }), N) };
    this.cnt = {};
  }
  props(t) {
    const grey = this.mat('#4a4a58', { metalness: .4, roughness: .4 }), red = this.mat('#ffb01f', { roughness: .45 });
    // 휠건
    this.guns = HUB.map(() => { const g = new THREE.Group(); this.mesh(new THREE.CylinderGeometry(.06, .075, .3, 12), red, 0, 0, 0, g).rotation.x = Math.PI / 2; const n = this.mesh(new THREE.CylinderGeometry(.045, .045, .14, 10), grey, 0, 0, -.2, g); n.rotation.x = Math.PI / 2; this.box(.05, .18, .06, grey, 0, -.13, .06, g); this.scene.add(g); return g; });
    // 잭
    this.jacks = [0, 1].map(() => { const g = new THREE.Group(); this.box(.1, .06, .5, red, 0, .12, 0, g); this.box(.5, .05, .1, grey, .2, .1, 0, g); for (const s of [-1, 1]) { const w = this.mesh(new THREE.CylinderGeometry(.08, .08, .05, 14), grey, .15, .08, s * .2, g); w.rotation.x = Math.PI / 2; } this.handle = this.rod([.4, .1, 0], [1.05, .85, 0], .024, red, g); this.rod([1.05, .85, -.22], [1.05, .85, .22], .024, grey, g); this.scene.add(g); return g; });
    // 불꽃, 먼지, 별
    const add = new THREE.MeshBasicMaterial({ color: '#ffd873' });
    this.spk = new THREE.InstancedMesh(new THREE.BoxGeometry(.028, .028, .11), add, 90); this.spk.frustumCulled = false; this.scene.add(this.spk); this.sp = [];
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, r = i % 2 ? .05 : .115; sh.lineTo(Math.sin(a) * r, Math.cos(a) * r); }
    this.stars = [0, 1, 2, 3, 4, 5].map(() => this.mesh(new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: '#ffd21f' }), 0, -9, 0, this.scene, false));
    const mark = c => { const tx = this.tex(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 56, 52, 0, 7); g.fill(); g.beginPath(); g.moveTo(46, 98); g.lineTo(64, 126); g.lineTo(82, 98); g.fill(); g.fillStyle = '#e2374a'; g.font = '92px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 64, 62); }); return this.mesh(new THREE.PlaneGeometry(.52, .52), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false }), 0, -9, 0, this.scene, false); };
    this.bang = mark('!'); this.bang.renderOrder = 5; this.bang.castShadow = this.bang.receiveShadow = false;
  }

  // ---------- 사람 ----------
  put(name, x, y, z, sx, sy, sz, q) { const I = this.I[name], i = this.cnt[name]++; this.v[0].set(x, y, z); this.v[1].set(sx, sy, sz); this.m.compose(this.v[0], q || this.q.identity(), this.v[1]); if (this.base) this.m.premultiply(this.base); I.setMatrixAt(i, this.m); }
  limb(name, a, b, r) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || .001; this.v[2].set(dx / l, dy / l, dz / l); this.q.setFromUnitVectors(this.UP, this.v[2]); this.put(name, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r * 2, (l + r * 1.2) / 2, r * 2, this.q); }
  ik(a, b, l1, l2, pole) {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || .001; const L = Math.min(l, (l1 + l2) * .998); d = d.map(v => v / l);
    const end = [a[0] + d[0] * L, a[1] + d[1] * L, a[2] + d[2] * L], c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c));
    const k = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2]; let p = [pole[0] - d[0] * k, pole[1] - d[1] * k, pole[2] - d[2] * k]; const pl = Math.hypot(...p) || 1; p = p.map(v => v / pl);
    return [[a[0] + d[0] * c + p[0] * h, a[1] + d[1] * c + p[1] * h, a[2] + d[2] * c + p[2] * h], end];
  }
  // p: 위치 x,z / yaw(0이면 +z를 본다) / h 골반 높이 / lean 앞으로 숙임 / hands 월드 좌표 / fall 넘어짐(뒤로 +) / run 달리기 위상
  person(p) {
    // 자세가 바뀌는 순간 튀지 않게 이어 준다
    const id = this.cnt.helmet, o = this.pose[id], n = { x: p.x, z: p.z, y: p.y || 0, h: p.h ?? .5, lean: p.lean ?? .4, fall: p.fall || 0, yaw: p.yaw, head: p.head || 0, nod: p.nod || 0 };
    if (o) { const a = this.ease; n.yaw = o.yaw + Math.atan2(Math.sin(n.yaw - o.yaw), Math.cos(n.yaw - o.yaw)); for (const k in n) n[k] = mix(o[k], n[k], a); }
    this.pose[id] = n; Object.assign(p, n);
    const B = new THREE.Matrix4().makeRotationY(p.yaw); if (p.fall) B.multiply(new THREE.Matrix4().makeRotationX(-p.fall)); if (p.roll) B.multiply(new THREE.Matrix4().makeRotationZ(p.roll)); B.setPosition(p.x, p.y || 0, p.z);
    const inv = B.clone().invert(); this.base = B;
    const h = p.h ?? .5, ln = p.lean ?? .4, T = .44;
    const hip = [0, h, -Math.sin(ln) * .12], ch = [0, h + Math.cos(ln) * T, hip[2] + Math.sin(ln) * T];
    this.limb('torso', hip, ch, .165); this.limb('belt', [0, hip[1] - .02, hip[2]], [0, hip[1] + .03, hip[2]], .184);
    const hd = [0, ch[1] + Math.cos(ln * .6) * .3, ch[2] + Math.sin(ln * .6) * .3 + .02];
    const hq = new THREE.Quaternion().setFromAxisAngle(this.UP, p.head || 0); if (p.nod) hq.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), p.nod));
    this.put('helmet', ...hd, .19, .195, .2, hq); this.put('top', ...hd, .194, .2, .204, hq); this.put('visor', ...hd, .196, .2, .208, hq);
    const st = p.run ? 1 : 0;
    for (const s of [-1, 1]) {
      const ph = (p.run || 0) + (s > 0 ? Math.PI : 0);
      let ft = st ? [s * .1, Math.max(.06, .06 + Math.sin(ph) * .2), Math.cos(ph) * .34] : [s * (p.wide ?? .2), .06, (s > 0 ? .16 : -.2) * (h < .7 ? 1 : .3)];
      if (p.legs) ft = [s * .2, h + .32 + Math.sin(p.legs * 20 + s) * .16, .52];
      const hp = [s * .1, h - .02, hip[2]], [kn, en] = this.ik(hp, ft, .44, .42, [s * .25, .15, 1]);
      this.limb('leg', hp, kn, .085); this.limb('leg', kn, en, .072); this.put('boot', en[0], en[1] - .01, en[2] + .05, .075, .065, .13);
      const sh = [s * .2, ch[1] - .02, ch[2]]; let H = p.hands && p.hands[s > 0 ? 1 : 0];
      if (H) { this.v[3].set(...H).applyMatrix4(inv); H = [this.v[3].x, this.v[3].y, this.v[3].z]; }
      else if (p.pose === 'up') H = [s * .3, ch[1] + .5 + Math.sin((p.k || 0) * 18 + s) * .05, ch[2] + .1];
      else if (p.pose === 'head') H = [s * .2, hd[1] + .06, hd[2] + .06];
      else if (p.pose === 'flail') H = [s * (.5 + Math.sin((p.k || 0) * 24) * .1), ch[1] + .2 + Math.sin((p.k || 0) * 26 + s * 1.7) * .34, ch[2] + .1];
      else if (p.pose === 'point') H = s > 0 ? [.15, ch[1] + .1 + Math.sin((p.k || 0) * 16) * .1, ch[2] + .5] : [-.32, h, .1];
      else if (st) H = [s * .22, ch[1] - .26, ch[2] - Math.cos(ph) * .3];
      else H = [s * .24, h - .02, ch[2] + .12];
      const [el, he] = this.ik(sh, H, .29, .28, [s * .8, -.8, -.4]);
      this.limb('arm', sh, el, .062); this.limb('arm', el, he, .054); this.put('hand', ...he, .068, .068, .068);
    }
    this.base = null; this.v[3].set(...hd).applyMatrix4(B); return [this.v[3].x, this.v[3].y, this.v[3].z];
  }

  spark(x, y, z, n, dir = 1) { for (let i = 0; i < n && this.sp.length < 88; i++) this.sp.push({ x, y, z, vx: (Math.random() - .5) * 4, vy: Math.random() * 3, vz: dir * (1 + Math.random() * 3), t: .22 + Math.random() * .3 }); }

  // q: 시뮬레이션의 피트 상태, box: 정차 지점, leave: 출발 뒤 지난 시간
  render(q, box, dt, now) {
    if (!this.ok) return;
    const t = q.stage === 'in' ? 0 : q.stage === 'stop' ? q.t : q.need, going = q.stage === 'out', res = q.result;
    const cx = (q.u - box) * PX;                       // 차의 앞뒤 위치
    for (const k in this.I) this.cnt[k] = 0;
    if (q.snap || !this.pose) { this.pose = []; this.wpos = []; }
    this.ease = 1 - Math.exp(-dt * 17);
    const t0 = Math.max(.85, q.press ?? 99), k = res ? sat((t - t0) / Math.max(.2, q.need - t0)) : 0, held = t >= .85 && !(res && t >= t0);
    const miss = res === 'miss', FW = q.wheel, kind = miss ? q.kind : -1, F = .7, f = miss ? sat(k / F) : 0, act = miss && k > 0 && !going;
    // 잭
    let up = ease(seg(t, .04, .24)), nose = up;
    const drop = res === 'perfect' ? ease(seg(k, .74, .86)) : res === 'good' ? ease(seg(k, .88, .98)) : ease(seg(k, .94, .995));
    up *= 1 - drop; nose *= 1 - drop;
    let slip = 0; if (kind === 2) { slip = f < .1 ? 0 : f < .2 ? bounce((f - .1) / .1) : 1 - ease(seg(f, .78, .95)); nose *= 1 - slip; if (f > .1 && f < .16 && !q.fx2) { q.fx2 = 1; this.shake = .22; this.spark(cx + 2.3, .1, .6, 26); } }
    const yr = up * .13, yf = nose * .13, pitch = Math.atan2(yf - yr, 4.2);
    this.car.position.set(cx, (yf + yr) / 2, 0); this.car.rotation.z = pitch;
    this.head.rotation.y = act ? Math.sin(now * 9) * .55 : Math.sin(now * 1.3) * .06; this.head.rotation.z = act && f > .4 ? Math.sin(now * 5) * .1 : 0;
    this.lamp[0].visible = !going; this.lamp[1].visible = going;
    const hubY = i => WR + (HUB[i][0] > 0 ? yf : yr), roll = -q.u * PX / WR;
    const setW = (w, x, y, z, comp, spin, tilt = 0, yaw = 0) => { w.visible = true; w.position.set(x, y, z); w.rotation.set(tilt, yaw, 0, 'YXZ'); w.userData.spin.rotation.z = spin; w.userData.ring.color.set(COMPOUNDS[comp].color); };
    const run = ease(seg(q.u, 40, box * .62)), offD = seg(t, .3, .72), jit = (a, s = 26) => Math.sin(now * s + a) * .012;
    const cheer = going ? seg(cx, .2, 1.5) : 0, heads = [];
    let fpos = null;

    for (let i = 0; i < 4; i++) {
      const [wx, wz] = HUB[i], s = Math.sign(wz), dir = wx > 0 ? 1 : -1, Y = hubY(i), late = res === 'good' && i === FW, bad = miss && i === FW && kind !== 2;
      const a0 = late ? .3 : i * .02, on = bad ? ease(seg(k, F, F + .12)) : late ? ease(seg(k, a0, .62)) : ease(seg(k, a0, miss ? .14 : .3)), gunOn = bad ? seg(k, F + .12, .9) : late ? seg(k, .62, .84) : seg(k, a0 + (miss ? .14 : .3), miss ? .26 : .62);
      const done = bad ? k > .9 : late ? k > .84 : k > (miss ? .26 : .62);
      // 헌 바퀴
      const O = this.oldW[i], N = this.newW[i];
      const side = [wx - dir * .78, WR, s * 1.78];
      if (going || t > .72) setW(O, ...side, q.from, 0, 0, 0);
      else if (offD > 0) { const e = ease(offD), m = [mix(wx, side[0], e * e), mix(Y, WR, e) + Math.sin(e * 3.14) * .1, mix(wz, side[2], Math.min(1, e * 1.5))]; setW(O, ...m, q.from, 0); }
      else setW(O, wx + cx, Y, wz, q.from, roll);
      // 새 바퀴 기본 위치: 옆에서 들고 대기 → 허브 바로 앞 → 끼움
      const wait = [wx + dir * .72, .62, s * 1.82], ready = [wx, Y, s * 1.42], app = ease(seg(t, .55, .9));
      let np = mix3(wait, ready, app); if (held) np[1] += jit(i * 2);
      np = mix3(np, [wx, Y, wz], on); let nspin = 0, ntilt = 0, nyaw = 0;
      // 사람 기본 자세
      const come = (p, d) => { const e = ease(sat(run * 1.5 - d)); return e >= 1 ? p : { ...p, x: mix(p.x * .55, p.x, e), z: mix(-4.9, p.z, e), run: e > .02 ? now * 15 + d * 9 : 0, h: .82, lean: .25, yaw: e > .02 ? (p.z > 0 ? 0 : 0) : 0, hands: null }; };
      const face = s > 0 ? Math.PI : 0;
      const gz = s * (gunOn > 0 || t < .32 ? mix(1.35, 1.26, Math.random()) : 1.5);
      let gun = { x: wx - dir * .06, z: s * 1.98, yaw: face, h: .42, lean: .5 }, gp = [wx, Y, t < .32 ? s * 1.3 : gunOn > 0 && !done ? s * 1.3 : s * 1.62], gr = [0, s > 0 ? 0 : Math.PI, 0];
      if (t >= .32 && gunOn <= 0) gp = [wx - dir * .16, Y + .12, s * 1.7];
      if (q.stage === 'in') gp = [wx, .52, s * 1.64];
      if ((q.stage === 'stop' && t > .06 && t < .3) || (gunOn > 0 && !done)) { gp[0] += (Math.random() - .5) * .025; if (Math.random() < dt * 40) this.spark(wx, Y, s * 1.08, 2, s); }
      let offm = { x: wx - dir * .92, z: s * (1.95 + .18 * ease(offD)), yaw: face + dir * s * .5, h: .46, lean: .55 }, onm = { x: wx + dir * mix(.86, .5, app) * (1), z: s * mix(2.15, 1.96, app), yaw: face - dir * s * mix(.15, .45, app), h: mix(.62, .5, app), lean: mix(.25, .5, app) };
      if (q.stage === 'in') { offm.hands = [[wx - dir * .6, .62, s * 1.7], [wx - dir * .8, .62, s * 1.7]]; }
      if (done || cheer) { gun = { ...gun, h: .62, lean: .1, pose: 'up', k: now }; onm = { ...onm, h: .8, lean: .05, pose: 'up', k: now, x: wx + dir * .8, z: s * 2.15 }; gp = null; }
      const grab = (w, r = .3) => [[w[0] - r * (s > 0 ? -1 : 1), w[1] - .04, w[2] + s * .17], [w[0] + r * (s > 0 ? -1 : 1), w[1] - .04, w[2] + s * .17]];

      // ---- 덤벙거리는 장면 ----
      if (bad && k < F) {
        const G = [wx + dir * .5, s * 1.96];
        if (kind === 0) {              // 바퀴를 놓치고 쫓아간다
          const to = [wx + dir * 1.9 + (dir < 0 ? 1.1 : .35), 3.35];
          if (f < .16) { np = [np[0] + dir * f * .6, mix(np[1], WR, bounce(f / .16)), np[2] + f * 1.2]; onm = { ...onm, pose: 'flail', k: now, h: .6 }; }
          else if (f < .56) { const e = seg(f, .16, .5), r = 1 - (1 - e) * (1 - e), sx = wx + dir * .1, sz = 1.62; np = [mix(sx, to[0], r) + Math.sin(e * 5) * .15, WR + Math.abs(Math.sin(e * 11)) * .16 * (1 - e), mix(sz, to[1], r)]; nspin = -dir * r * 9; nyaw = -.7 * dir; const c = seg(f, .26, .56); onm = f < .26 ? { ...onm, h: .85, lean: 0, pose: 'head' } : { x: mix(G[0], to[0] - dir * .35, ease(c)), z: mix(2, to[1] - .35, ease(c)), yaw: Math.atan2(to[0] - G[0], to[1] - 2), h: .78, lean: .5, run: now * 24, pose: 'flail', k: now }; if (f > .26) onm.hands = null; }
          else { const e = ease(seg(f, .56, .97)); np = [mix(to[0], wx, e), WR + .3 * Math.sin(sat(e * 1.1) * 3.14) + mix(0, Y - WR, e), mix(to[1], 1.42, e)]; nspin = -dir * 9; nyaw = mix(-.7 * dir, 0, e); onm = { x: np[0] + dir * .1, z: np[2] + .55, yaw: Math.PI, h: .74, lean: .35, run: now * 24, grab: 1 }; }
          fpos = [mix(wx, np[0], .6), .6, 1.9];
          gun = { ...gun, h: .5, lean: .2, pose: f > .2 ? 'point' : 'flail', k: now, yaw: f > .2 ? Math.atan2(np[0] - gun.x, np[2] - gun.z) : face }; gp = [wx - dir * .5, .12, 1.7]; gr[2] = 1.5;
        }
        if (kind === 1) {              // 휠건이 걸려 뒤로 나동그라진다
          np = mix3([wx, Y, 1.42], [wx + dir * .55, Y + .1, 1.9], ease(seg(f, .1, .25)) * (1 - ease(seg(f, .85, 1)))); onm = { ...onm, x: np[0] + dir * .45, z: np[2] + .5, h: .6, lean: .3, head: dir * (f > .3 ? -.8 : 0), grab: 1 };
          if (f < .28) { const w = f / .28; gp = [wx + (Math.random() - .5) * .16, Y + (Math.random() - .5) * .16, 1.35]; gun = { ...gun, x: wx + Math.sin(now * 60) * .04 * w, lean: .5 - .2 * w, yaw: face + Math.sin(now * 50) * .16 * w }; if (Math.random() < dt * 60) this.spark(wx, Y, 1.15, 5); }
          else if (f < .72) { const e = seg(f, .28, .42); gun = { x: wx, z: mix(1.98, 2.7, 1 - (1 - e) * (1 - e)), y: Math.sin(e * 3.14) * .35 + .04, yaw: face, fall: ease(e) * 1.25, h: .3, lean: .1, legs: now, pose: 'flail', k: now }; gp = [wx + .5 * ease(e), mix(Y, .08, bounce(e)) + Math.sin(e * 3.14) * .9, mix(1.4, 2.5, e)]; gr = [e * 9, e * 5, 0]; this.dizzy = [wx, 1, 3]; if (f > .27 && !q.fx1) { q.fx1 = 1; this.shake = .1; this.spark(wx, Y, 1.2, 30); } }
          else { const e = ease(seg(f, .72, .96)); gun = { x: wx - dir * .06, z: mix(2.7, 1.98, e), yaw: face, h: mix(.4, .5, e), lean: .45, run: e < .95 ? now * 24 : 0 }; gp = [wx + .3 * (1 - e), mix(.3, Y, e), mix(2.5, 1.5, e)]; }
          fpos = [wx, .65, 2.2];
        }
        if (kind === 3) {              // 바퀴 든 크루와 헌 바퀴 뺀 크루가 부딪힌다
          const cxm = wx, hit = .18, e = seg(f, hit, .34), fl = f < .34 ? ease(e) : 1 - ease(seg(f, .66, .8)), ap = ease(f / hit);
          const back = f < hit ? 0 : ease(e) * (1 - ease(seg(f, .78, .97)));
          onm = { x: mix(G[0], cxm + dir * .24, ap) + dir * back * 1.05, z: 2.25, y: Math.sin(e * 3.14) * .3, yaw: -dir * Math.PI / 2, h: mix(.72, .34, fl), lean: .2, fall: fl * 1.15, legs: fl > .6 ? now : 0, pose: 'flail', k: now };
          offm = { x: mix(wx - dir * .92, cxm - dir * .24, ap) - dir * back * 1.05, z: 2.25, y: Math.sin(e * 3.14) * .3, yaw: dir * Math.PI / 2, h: mix(.72, .34, fl), lean: .2, fall: fl * 1.15, legs: fl > .6 ? now + 2 : 0, pose: 'flail', k: now + 1 };
          const fly = seg(f, hit, .6); if (f < hit) np = [mix(wx + dir * .4, cxm, ap), .75, 2.25]; else { np = [cxm + Math.sin(fly * 3.14) * .2, WR + .4 * (1 - fly) + Math.sin(fly * 3.14) * 1.65, mix(2.25, 1.42, fly)]; ntilt = fly * 6.283; nspin = fly * 14; }
          if (f >= .6) { np = [cxm, mix(WR, Y, ease(seg(f, .85, 1))), 1.42]; }
          if (f > hit && !q.fx1) { q.fx1 = 1; this.shake = .13; } this.dizzy = f > .34 && f < .78 ? [wx + dir * 1.5, .95, 2.25, wx - dir * 1.5] : null;
          gun = { ...gun, z: 1.75, x: wx, h: .5, pose: 'head', k: now }; gp = [wx + dir * .4, .1, 1.5]; gr[2] = 1.5; if (f > .8) { gun.pose = null; gp = [wx, Y, 1.56]; }
          fpos = [wx, .8, 2];
        }
      } else if (act && k > .28 && k < F && i !== FW) {   // 나머지는 답답해서 재촉한다
        const [bx, bz] = kind === 2 ? [2.7, 0] : [HUB[FW][0], 2];
        for (const p of [gun, onm]) { p.yaw = Math.atan2(bx - p.x, bz - p.z); p.pose = (i + (p === gun ? 0 : 1)) % 2 ? 'point' : 'head'; p.k = now + i; p.h = .8; p.lean = .1; p.hands = null; } gp = null;
      }
      if (kind === 2 && act && f > .1 && f < .22) { const j = Math.sin(seg(f, .1, .22) * 3.14) * .3; gun.y = onm.y = offm.y = j; gun.pose = onm.pose = 'flail'; gun.k = onm.k = now; }
      if (going) { setW(N, wx + cx, Y, wz, q.sel, -(q.u - box) * PX / WR); }
      else if (q.stage === 'in' && run < .7) { N.visible = false; }
      else { const o = this.wpos[i]; if (o) np = mix3(o, np, 1 - Math.exp(-dt * 26)); this.wpos[i] = np; setW(N, ...np, q.sel, nspin, ntilt, nyaw); }
      // 손 붙이기
      if (!onm.pose && on < 1 && !done && !going) onm.hands = grab(np, onm.grab ? .3 : .26);
      if (offD > 0 && offD < 1 && t < .74) offm.hands = grab([O.position.x, O.position.y, O.position.z]); else if (!offm.pose && !offm.hands) { offm.hands = grab([O.position.x, O.position.y, O.position.z], .26); if (cheer) { offm.hands = null; offm.pose = 'up'; offm.k = now; offm.h = .8; offm.lean = .05; } }
      const g = this.guns[i]; if (gp) { g.visible = q.stage !== 'in' || run > .7; g.position.set(...gp); g.rotation.set(...gr); if (!gun.pose) gun.hands = [[gp[0] + s * .02, gp[1] - .12, gp[2] + s * .1], [gp[0] - s * .02, gp[1] + .02, gp[2] + s * .16]].map(h => h); }
      else { g.position.set(wx - dir * .3, .08, s * 2.35); g.rotation.set(0, .8, 1.5); }
      if (going && miss && i === FW && kind !== 2) { (kind === 1 ? gun : onm).pose = 'head'; (kind === 1 ? gun : onm).nod = .5; }
      heads.push(this.person(come(gun, i * .06)), this.person(come(offm, .1 + i * .06)), this.person(come(onm, .16 + i * .06)));
    }

    // 잭맨
    const jk = (x, dir, i) => {
      const J = this.jacks[i], lift = i === 0 ? nose : up, away = going ? 1 : drop; let px = x + dir * away * .9, pz = i ? 0 : 0;
      let hold = [px + dir * 1.05, mix(1.05, .72, lift), 0], man = { x: px + dir * 1.42, z: 0, yaw: -dir * Math.PI / 2, h: mix(.85, .66, lift), lean: mix(.2, .6, lift) }, tilt = mix(.28, 0, lift);
      if (q.stage === 'in') { const e = ease(seg(cx, -3.8, -.2)); if (i === 0) { px = x + .2; } else { px = Math.min(x, x) - 0; pz = (1 - e) * -2; man.z = pz; hold[2] = pz; } }
      if (i === 0 && going) { const e = ease(seg(cx, -.1, 1.2)); pz = -2.1 * e; man.z = pz; hold[2] = pz; }
      if (i === 0 && kind === 2 && act) {
        if (f > .08 && f < .74) { const e = seg(f, .08, .22), b = ease(seg(f, .6, .74)); man = { x: px + mix(1.42, 1.75, e), z: .1, y: Math.sin(e * 3.14) * .2, yaw: -Math.PI / 2, h: mix(.66, .3, Math.min(e, 1 - b)), lean: .1, fall: 1.25 * ease(e) * (1 - b), legs: b < .4 && e > .5 ? now : 0, pose: 'flail', k: now }; hold = null; tilt = -.12; px += .3 * ease(e) * (1 - b); if (e >= 1 && b < .3) this.dizzy = [px + 2.1, .9, .1]; }
        fpos = [2.5, .6, .5];
      }
      J.position.set(px, 0, pz); J.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); J.children.forEach(() => 0); J.rotation.z = dir > 0 ? tilt : tilt;
      if (hold) { const hx = px + dir * (1.05 * Math.cos(tilt) - .85 * Math.sin(tilt)), hy = 1.05 * Math.sin(tilt) + .85 * Math.cos(tilt); man.hands = [[hx, hy, pz + dir * .18], [hx, hy, pz - dir * .18]]; }
      if (going && miss && kind === 2 && i === 0) { man.pose = 'head'; man.hands = null; man.nod = .5; }
      const e = ease(sat(run * 1.5 - .1)); if (e < 1) { man.z = mix(-4.9, man.z, e); man.run = now * 15; man.hands = null; J.position.z = man.z; }
      heads.push(this.person(man));
    };
    jk(2.3, 1, 0); jk(-2.5, -1, 1);

    for (const n in this.I) { this.I[n].count = this.cnt[n]; this.I[n].instanceMatrix.needsUpdate = true; }
    // 별과 느낌표
    this.stars.forEach((s, i) => { const d = this.dizzy, on = act && d; if (!on || (i > 2 && d[3] === undefined)) { s.position.y = -9; return; } const a = now * 5 + (i % 3) * 2.094, X = i > 2 ? d[3] : d[0]; s.position.set(X + Math.cos(a) * .34, d[1] + .12 + Math.sin(a * 2) * .04, d[2] + Math.sin(a) * .34); s.rotation.set(0, now * 3, 0); });
    this.dizzy = null;
    const bw = act && f > .02 && f < .3; if (bw) { const h = heads[kind === 2 ? 12 : FW * 3 + (kind === 1 ? 0 : 2)]; this.bang.position.set(h[0], h[1] + .55 + Math.sin(now * 20) * .03, h[2]); this.bang.quaternion.copy(this.cam.quaternion); } else this.bang.position.y = -9;
    // 불꽃
    this.sp = this.sp.filter(p => (p.t -= dt) > 0); let n = 0;
    for (const p of this.sp) { p.vy -= 9 * dt; p.x += p.vx * dt; p.y = Math.max(.02, p.y + p.vy * dt); p.z += p.vz * dt; this.v[0].set(p.x, p.y, p.z); this.v[1].set(1, 1, 1); this.v[2].set(p.vx, p.vy, p.vz).normalize(); this.q.setFromUnitVectors(this.v[3].set(0, 0, 1), this.v[2]); this.m.compose(this.v[0], this.q, this.v[1]); this.spk.setMatrixAt(n++, this.m); }
    this.spk.count = n; this.spk.instanceMatrix.needsUpdate = true;

    // 카메라: 들어오는 차를 따라가다 정차하면 다가가고, 실수하면 그 크루를 비춘다
    let eye, look, rate = 5;
    if (q.stage === 'in') { const x = Math.max(-5.5, cx); eye = [4.3, 2.5, 6.6]; look = [mix(-.2, x, .55), .5, 0]; rate = 7; }
    else if (going) { eye = [3.9, 2.5, 6.7]; look = [Math.min(5, cx * .5), .55, 0]; rate = 4; }
    else if (fpos && act && k < F) { eye = [fpos[0] * .78 + 1.7, 3.15, 6.55]; look = fpos; rate = 6; }
    else { const z = seg(t, 0, 2.5) * .5; eye = [3.1 - z, 3.7, 6.2 - z]; look = [.15, .5, .25]; rate = 4; }
    if (q.snap) { q.snap = 0; this.eye = eye; this.look = look; }
    const a = 1 - Math.exp(-dt * rate); this.eye = mix3(this.eye, eye, a); this.look = mix3(this.look, look, a);
    this.shake = Math.max(0, this.shake - dt * .5); const sh = this.shake;
    this.cam.position.set(this.eye[0] + (Math.random() - .5) * sh, this.eye[1] + (Math.random() - .5) * sh + Math.sin(now * 1.7) * .015, this.eye[2]); this.cam.lookAt(...this.look);
    this.r.render(this.scene, this.cam);
  }
}
