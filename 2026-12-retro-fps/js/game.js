'use strict';
const $ = id => document.getElementById(id);
const { S, hash, clamp } = Art, TAU = Math.PI * 2, STEP = .4, EYE = .62;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

// ---------- 수치 ----------
const DIFF = [{ name: '잔잔함', dmg: .55, sp: .85, cd: 1.35 }, { name: '파도', dmg: 1, sp: 1, cd: 1 }, { name: '폭풍', dmg: 1.45, sp: 1.2, cd: .7 }];
const ENEMY = {
  crab: { name: '집게손', hp: 38, r: .34, h: .62, sp: 3, sight: 13, pain: .5, range: 1.05, wind: .28, cd: .7 },
  lamp: { name: '등불잡이', hp: 60, r: .28, h: 1.2, sp: 1.7, sight: 16, pain: .4, range: 13, wind: .45, cd: 1.9 },
  conch: { name: '소라포', hp: 120, r: .38, h: 1, sp: 1.1, sight: 17, pain: .22, range: 15, wind: .7, cd: 2.4 },
  jelly: { name: '방울해파리', hp: 46, r: .3, h: .95, sp: 2.1, sight: 14, pain: .45, range: 1.7, wind: .5, cd: 1.3, fly: 1 },
  boss: { name: '산호모체', hp: 1500, r: 1.05, h: 2.6, sp: .75, sight: 40, pain: .03, range: 40, wind: .7, cd: 1.5 },
};
const GUNS = [
  { name: '렌치', cd: .46, ammo: 0 }, { name: '리벳건', cd: .15, ammo: 1, use: 1 }, { name: '증기 산탄포', cd: 1.0, ammo: 2, use: 1 }, { name: '작살 방전기', cd: .55, ammo: 3, use: 2 },
];
const AMMO = [0, 250, 50, 80], AMMO_NAME = ['', '리벳', '증기통', '전지'];
const ITEMS = {
  hp: { hp: 12, msg: '산소통' }, hpBig: { hp: 35, msg: '구급 상자' }, armor: { ar: 60, msg: '잠수 갑옷' }, shard: { ar: 4, over: 1, msg: '갑옷 조각' },
  rivets: { am: [1, 28], msg: '리벳 한 상자' }, steam: { am: [2, 6], msg: '증기통' }, cells: { am: [3, 12], msg: '전지' },
  wSteam: { gun: 2, am: [2, 8], msg: '증기 산탄포를 얻었다!  [3]' }, wArc: { gun: 3, am: [3, 24], msg: '작살 방전기를 얻었다!  [4]' }, keyP: { key: 'keyP', msg: '분홍 진주 열쇠를 얻었다' }, keyM: { key: 'keyM', msg: '민트 유리 열쇠를 얻었다' },
};
const KEYN = { keyP: '분홍 진주 열쇠', keyM: '민트 유리 열쇠' };

// ---------- 상태 ----------
let R, W, mode = 'load', lvl = 0, diff = 1, ents = [], shots = [], parts = [], lights = [], time = 0, stats, msgs = [], flow, flowT = 0, flowCell = -1, shake = 0, flashC = null, showMap = false, titleA = 0, boss = null, endT = 0, hurtDir = 0, hurtT = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let P = null;
const newPlayer = () => ({ hp: 100, ar: 0, ammo: [0, 60, 0, 0], have: [1, 1, 0, 0], gun: 1, keys: [] });
const say = (t, big) => { msgs.push({ t, big, at: time }); if (msgs.length > 4) msgs.shift(); };
const sfxAt = (n, x, y, v = 1) => { if (!P) return; const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); Sound.play(n, v / (1 + d * d * .025), d > .5 ? (-dx * Math.sin(P.a) + dy * Math.cos(P.a)) / d : 0); };

function spawn(o) {
  const c = W.at(Math.floor(o.x), Math.floor(o.y)), d = ENEMY[o.type], e = { type: o.type, x: o.x, y: o.y, z: c ? c.f : 0, vz: 0, r: d ? d.r : .3, h: d ? d.h : .5, a: hash(o.x * 7, o.y * 7, 3) * TAU, t: hash(o.x * 3, o.y, 1) * 5, st: 'idle', trig: o.trig };
  if (d) { e.foe = null; e.hp = d.hp; e.en = 1; e.cd = rnd(1); e.solid = 1; if (d.fly) e.z += .3; if (o.type === 'boss') { e.maxhp = d.hp; e.a = Math.PI / 2; boss = e; } }
  else if (o.type === 'tank') { e.hp = 18; e.solid = 1; e.r = .26; e.h = .75; } else if (o.type === 'plant') { e.dec = 1; } else if (o.type === 'post') { e.dec = 1; e.solid = 1; e.r = .14; e.h = 1.3; } else e.item = 1;
  ents.push(e); return e;
}
function loadLevel(i, keep) {
  lvl = i; const L = Levels.list[i](); W = new World(L); ents = []; shots = []; parts = []; msgs = []; boss = null; endT = 0; showMap = false; shake = 0; flashC = null; flowCell = -1; hurtT = 0;
  P = Object.assign(keep || newPlayer(), { x: L.start.x, y: L.start.y, z: 0, vx: 0, vy: 0, vz: 0, a: L.start.a, va: 0, keys: [], cd: 0, ft: 9, sw: 0, bob: 0, r: .27, h: 1, dead: 0, burn: 0, kick: 0 }); P.z = W.at(Math.floor(P.x), Math.floor(P.y)).f;
  stats = { kills: 0, foes: 0, items: 0, allItems: 0, secrets: [], allSecrets: new Set(L.cells.filter(c => c.secret).map(c => c.secret)).size, t: 0 };
  for (const o of L.ents) { if (o.hard && diff < 2) continue; spawn(o); }
  stats.foes = ents.filter(e => e.en).length; stats.allItems = ents.filter(e => e.item).length; R.setWorld(W); Sound.music(L.song);
}

// ---------- 이동과 충돌 ----------
function fits(x, y, r, z, h, o = {}) {
  let top = -9; for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) {
    const c = W.at(i, j); if (!c || c.s || (c.door && c.door.open < .72)) return null; if (c.f > z + (o.fly ? 1.7 : STEP) || c.c - Math.max(z, c.f) < h) return null; if (o.en && !o.fly && z - c.f > 1.6) return null; top = Math.max(top, c.f);
  } return top;
}
function hitsBody(me, x, y) { for (const o of ents) { if (o === me || !o.solid || o.hp <= 0) continue; const d = Math.hypot(o.x - x, o.y - y), m = o.r + me.r; if (d < m && d < Math.hypot(o.x - me.x, o.y - me.y) && Math.abs(o.z - me.z) < 1.1) return o; } if (me !== P && !P.dead) { const d = Math.hypot(P.x - x, P.y - y); if (d < me.r + P.r && d < Math.hypot(P.x - me.x, P.y - me.y)) return P; } return null; }
function move(m, dx, dy, o) { let ok = 0; const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / .12)); for (let i = 0; i < n; i++) { if (dx && fits(m.x + dx / n, m.y, m.r, m.z, m.h, o) !== null && !hitsBody(m, m.x + dx / n, m.y)) { m.x += dx / n; ok = 1; } if (dy && fits(m.x, m.y + dy / n, m.r, m.z, m.h, o) !== null && !hitsBody(m, m.x, m.y + dy / n)) { m.y += dy / n; ok = 1; } } return ok; }
function makeFlow() { // 플레이어까지의 거리 지도 (적 길찾기, 소리 전달)
  const n = W.W * W.H, d = new Float32Array(n).fill(1e9), quiet = new Uint8Array(n), q = [], s = Math.floor(P.y) * W.W + Math.floor(P.x); d[s] = 0; quiet[s] = 1; q.push(s);
  for (let k = 0; k < q.length; k++) { const i = q[k], c = W.L.cells[i]; for (const o of [1, -1, W.W, -W.W]) { const j = i + o, m = W.L.cells[j]; if (!m || m.s || d[j] < 1e9) continue; if (m.door && (m.door.key || m.door.tag || m.door.secret) && m.door.open < .7) continue; if (c.f - m.f > STEP || m.f - c.f > 1.5) continue; d[j] = d[i] + 1; quiet[j] = quiet[i] && !(m.door && m.door.open < .3); q.push(j); } } flow = { d, quiet };
}
const wake = e => { if (e.st === 'idle') { e.st = 'chase'; e.cd = rnd(.9, .3); sfxAt(e.type + 'S', e.x, e.y); } };
function noise(r) { if (!flow) return; for (const e of ents) if (e.en && e.st === 'idle' && e.hp > 0) { const i = Math.floor(e.y) * W.W + Math.floor(e.x); if (flow.quiet[i] && flow.d[i] < r) wake(e); } }

// ---------- 문·장치 ----------
function openDoor(d) { if (!d.want) { d.want = 1; sfxAt('door', d.x + .5, d.y + .5); if (d.secret) { say('비밀 공간을 찾았다!'); Sound.play('secret'); } } d.t = 0; }
function trigger(tag) { for (const d of W.L.doors) if (d.tag === tag) openDoor(d); for (const m of W.L.movers) if (m.tag === tag) { m.want = 1; sfxAt('lift', m.cells[0][0], m.cells[0][1], 1.5); } for (const e of ents) if (tag.startsWith('amb') && e.en && Math.hypot(e.x - P.x, e.y - P.y) < 14) wake(e); }
function use() {
  for (const off of [0, -.35, .35]) { const h = W.trace(P.x, P.y, P.z + .5, Math.cos(P.a + off), Math.sin(P.a + off), 0, 1.35); const c = h.hit && W.at(h.cx, h.cy); if (!c) continue;
    if (c.door && c.door.want === 0) { const d = c.door; if (d.key && !P.keys.includes(d.key)) { say(KEYN[d.key] + '가 필요하다'); return Sound.play('locked'); } if (d.tag) { say(d.tag === 'amb' || d.tag === 'amb2' ? '안쪽에서 긁는 소리가 난다…' : '이 문은 다른 곳의 스위치로 열린다'); return Sound.play('locked'); } return openDoor(d); }
    if (c.sw && !c.sw.on) { c.sw.on = 1; Sound.play('sw'); say(c.sw.msg); trigger(c.sw.tag); return R.dirty(); }
    if (c.exit) return finish(); }
  Sound.play('empty', .5);
}
function updateMap(dt) {
  let dirty = 0; for (const d of W.L.doors) {
    if (d.want && d.open < 1) d.open = Math.min(1, d.open + dt * 2.2); if (!d.want && d.open > 0) d.open = Math.max(0, d.open - dt * 2.2);
    if (d.want && !d.tag && !d.secret) { d.t += dt; if (d.t > 4) { const busy = [P, ...ents].some(e => (e === P || (e.en && e.hp > 0)) && Math.abs(e.x - d.x - .5) < 1 && Math.abs(e.y - d.y - .5) < 1); if (busy) d.t = 3; else { d.want = 0; sfxAt('door', d.x, d.y, .5); } } } }
  for (const m of W.L.movers) {
    if (m.mode === 'lift') { const on = m.cells.some(([x, y]) => Math.floor(P.x) === x && Math.floor(P.y) === y); m.t = on === m.on ? m.t + dt : 0; m.on = on; if (on && m.t > .35 && !m.lock) { m.want = m.pos < .5 ? 1 : 0; m.lock = 1; sfxAt('lift', P.x, P.y); } if (!on) { m.lock = 0; if (m.t > 3 && m.pos === 1) m.want = 0; } }
    if (m.pos !== m.want) { m.pos = clamp(m.pos + Math.sign(m.want - m.pos) * dt * (m.mode === 'lift' ? .8 : .6), 0, 1); if (Math.abs(m.pos - m.want) < .01) m.pos = m.want; for (const [x, y] of m.cells) { const c = W.at(x, y); c.f = m.from + (m.to - m.from) * m.pos; if (m.mode === 'once' && m.pos > .6) { c.liq = null; c.ft = 'fPlate'; } } dirty = 1; } }
  if (dirty) R.dirty();
}

// ---------- 전투 ----------
function puff(x, y, z, n, col, sp = 1.5, life = .5, size = .025) { for (let i = 0; i < n && parts.length < 500; i++) { const a = rnd(TAU), v = rnd(sp); parts.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(sp, -sp * .3), t: rnd(life, life * .4), s: rnd(size, size * .5), c: col }); } }
const INK = { crab: [.9, .36, .3], lamp: [.95, .75, .35], conch: [.85, .7, .45], jelly: [.75, .5, .95], boss: [.95, .4, .5] };
function hurt(e, dmg, src, a) {
  if (e.hp <= 0) return; if (e.type === 'conch' && e.st === 'pain') dmg *= .4; e.hp -= dmg;
  if (e.type === 'tank') { if (e.hp <= 0) { e.fuse = .12; e.src = src; } else sfxAt('wall', e.x, e.y); return; }
  if (!e.en) return; puff(e.x, e.y, e.z + e.h * .6, Math.min(16, 4 + dmg / 3), INK[e.type], 2.4, .6, .032);
  if (e.hp <= 0) { e.st = 'dead'; e.t = 0; e.solid = 0; stats.kills++; sfxAt(e.type + 'D', e.x, e.y, 1.2); puff(e.x, e.y, e.z + e.h * .5, 14, [.4, 1, .85], 2, .9, .02); if (e.type === 'conch') spawn({ type: 'steam', x: e.x, y: e.y }).drop = 1; else if (e.type === 'lamp' && Math.random() < .45) spawn({ type: 'rivets', x: e.x, y: e.y }).drop = 1; if (e.type === 'boss') { endT = 5; shots = []; for (const o of ents) if (o.en && o !== e && o.hp > 0) hurt(o, 999, P); setTide(0); } return; }
  wake(e); if (src && src !== P && src !== e && src.en && src.type !== e.type && e.type !== 'boss') e.foe = src;
  if (a !== undefined && e.type !== 'boss') move(e, Math.cos(a) * dmg * .004, Math.sin(a) * dmg * .004, { en: 1, fly: ENEMY[e.type].fly });
  if (Math.random() < ENEMY[e.type].pain * Math.min(1.6, dmg / 14)) { e.st = 'pain'; e.t = 0; e.wind = 0; } sfxAt('hit', e.x, e.y, .8);
}
function hurtPlayer(dmg, x, y) {
  if (P.dead || mode !== 'play' || endT > 0 || P.god) return; dmg = Math.max(1, Math.round(dmg * DIFF[diff].dmg)); if (P.ar > 0) { const s = Math.min(P.ar, Math.ceil(dmg * .4)); P.ar -= s; dmg -= s; }
  P.hp -= dmg; flashC = [255, 90, 80, Math.min(.5, .16 + dmg * .015)]; shake = Math.min(.05, shake + dmg * .0014); hurtT = 1; hurtDir = x === undefined ? null : angDiff(Math.atan2(y - P.y, x - P.x), P.a); Sound.play('hurt');
  if (P.hp <= 0) { P.hp = 0; P.dead = .001; Sound.play('die'); Sound.hush(1); }
}
function boom(x, y, z, r, dmg, src) {
  sfxAt('boom', x, y, 1.6); parts.push({ boom: 1, x, y, z, t: .5, T: .5 }); puff(x, y, z, 26, [1, .7, .4], 5, .8, .035); lights.push({ x, y, z, r: 7, c: [2.4, 1.3, .6], t: .35, T: .35 }); shake = Math.max(shake, .05 / (1 + Math.hypot(x - P.x, y - P.y) * .4));
  for (const e of ents) if ((e.en || e.type === 'tank') && e.hp > 0) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < r && W.los({ x, y }, e, z, e.z + e.h * .5)) hurt(e, dmg * (1 - Math.max(0, d) / r), src, Math.atan2(e.y - y, e.x - x)); }
  const d = Math.hypot(P.x - x, P.y - y) - P.r; if (d < r && W.los({ x, y }, P, z, P.z + .5)) hurtPlayer(dmg * .55 * (1 - Math.max(0, d) / r), x, y);
}
// 위아래 조준은 자동: 조준선 근처의 가장 가까운 표적 높이에 맞춘다
function aim(a, range = 40) { let best = null, bd = range; const z = P.z + .5, dx = Math.cos(a), dy = Math.sin(a); for (const e of ents) { if (!(e.en || e.type === 'tank') || e.hp <= 0) continue; const ex = e.x - P.x, ey = e.y - P.y, d = ex * dx + ey * dy, p = Math.abs(ex * dy - ey * dx); if (d < .1 || d > bd || p > e.r + .1 + d * .025) continue; if (!W.los(P, e, z, e.z + e.h * .55) && !W.los(P, e, z, e.z + e.h * .9)) continue; bd = d; best = e; } return best ? { e: best, k: (best.z + best.h * .55 - z) / Math.max(.3, bd) } : { e: null, k: 0 }; }
function hitscan(a, k, dmg, range, spark = 1) {
  const z = P.z + .5, dx = Math.cos(a), dy = Math.sin(a), w = W.trace(P.x, P.y, z, dx, dy, k, range); let hit = null, bt = w.t;
  for (const e of ents) { if (!(e.en || e.type === 'tank') || e.hp <= 0) continue; const ex = e.x - P.x, ey = e.y - P.y, d = ex * dx + ey * dy, p = Math.abs(ex * dy - ey * dx); if (d < 0 || p > e.r) continue; const t = Math.max(.05, d - Math.sqrt(e.r * e.r - p * p) * .6), hz = z + k * d; if (t < bt && hz > e.z - .1 && hz < e.z + e.h + .15) { bt = t; hit = e; } }
  const x = P.x + dx * bt, y = P.y + dy * bt, h = z + k * bt; if (hit) { hurt(hit, dmg, P, a); return hit; } if (w.hit && spark) { puff(x - dx * .06, y - dy * .06, h, 4, [1, .85, .55], 1.2, .3, .018); if (Math.random() < .5) sfxAt('wall', x, y, .7); } return w.hit ? 1 : null;
}
function fire() {
  const g = GUNS[P.gun]; if (P.cd > 0 || P.next !== undefined) return; if (g.ammo && P.ammo[g.ammo] < g.use) { Sound.play('empty'); P.cd = .25; const alt = [3, 2, 1, 0].find(i => P.have[i] && (!i || P.ammo[GUNS[i].ammo] >= GUNS[i].use)); if (alt !== P.gun) P.next = alt; return; }
  P.cd = g.cd; P.ft = 0; if (g.ammo) P.ammo[g.ammo] -= g.use;
  if (P.gun === 0) { Sound.play('swing'); P.swing = .14; return noise(3); }
  const { k, e } = aim(P.a); noise(22);
  if (P.gun === 1) { Sound.play('rivet'); P.kick = .5; hitscan(P.a + rnd(.022, -.022), k + rnd(.012, -.012), rnd(15, 9), 60); muz(.09, [1.3, .9, .5]); }
  if (P.gun === 2) { Sound.play('steam'); P.kick = 1; shake = Math.max(shake, .016); for (let i = 0; i < 10; i++) hitscan(P.a + rnd(.12, -.12), k + rnd(.05, -.05), rnd(13, 7), 40, i < 6); muz(.12, [1.9, 1.2, .6]); }
  if (P.gun === 3) { Sound.play('arc'); P.kick = .7; const sx = P.x + Math.cos(P.a) * .3, sy = P.y + Math.sin(P.a) * .3; shots.push({ type: 'bolt', x: sx, y: sy, z: P.z + .46, dx: Math.cos(P.a), dy: Math.sin(P.a), dz: k + (e ? .04 / Math.max(1, Math.hypot(e.x - P.x, e.y - P.y)) : 0), sp: 17, own: P, dmg: 58, t: 3 }); muz(.12, [.5, 1.7, 1.3]); }
}
const muz = (t, c) => lights.push({ x: P.x + Math.cos(P.a) * .5, y: P.y + Math.sin(P.a) * .5, z: P.z + .6, r: 6, c, t, T: t });
function shoot(e, type, a, sp, dmg, z, dz) { shots.push({ type, x: e.x + Math.cos(a) * e.r, y: e.y + Math.sin(a) * e.r, z, dx: Math.cos(a), dy: Math.sin(a), dz, sp, own: e, dmg, t: 7 }); }
function updateShots(dt) {
  for (const s of shots) {
    s.t -= dt; const L = s.sp * dt, h = W.trace(s.x, s.y, s.z, s.dx, s.dy, s.dz, L); const nx = s.x + s.dx * h.t, ny = s.y + s.dy * h.t, nz = s.z + s.dz * h.t; let hit = null;
    const chk = (o, r) => { const ux = nx - s.x, uy = ny - s.y, l2 = ux * ux + uy * uy || 1e-6, t = clamp(((o.x - s.x) * ux + (o.y - s.y) * uy) / l2, 0, 1), z = s.z + (nz - s.z) * t; return Math.hypot(s.x + ux * t - o.x, s.y + uy * t - o.y) < r && z > o.z - .1 && z < o.z + o.h + .12; };
    for (const e of ents) if (e !== s.own && (e.en || e.type === 'tank') && e.hp > 0 && !(s.own.en && s.own.type === e.type) && !(s.own.type === 'boss' && e.en) && chk(e, e.r + .1)) { hit = e; break; }
    if (!hit && s.own !== P && !P.dead && chk(P, P.r + .08)) hit = P;
    s.x = nx; s.y = ny; s.z = nz;
    if (hit || h.hit || s.t <= 0) {
      s.dead = 1; const c = s.type === 'bolt' ? [.5, 1, .85] : s.type === 'orbP' ? [1, .45, .7] : [1, .75, .45]; puff(s.x - s.dx * .08, s.y - s.dy * .08, s.z, 10, c, 2.2, .4, .025); lights.push({ x: s.x - s.dx * .2, y: s.y - s.dy * .2, z: s.z, r: 4, c: c.map(v => v * 1.2), t: .18, T: .18 });
      if (hit === P) hurtPlayer(s.dmg * rnd(1.2, .8), s.own.x, s.own.y); else if (hit) { hurt(hit, s.dmg, s.own, Math.atan2(s.dy, s.dx)); if (s.type === 'bolt') { let from = hit, left = 2; const done = [hit]; while (left--) { const n = ents.filter(e => e.en && e.hp > 0 && !done.includes(e) && Math.hypot(e.x - from.x, e.y - from.y) < 3.6 && W.los(from, e, from.z + .4, e.z + .4))[0]; if (!n) break; for (let i = 0; i < 16; i++) { const u = i / 16; parts.push({ x: from.x + (n.x - from.x) * u + rnd(.1, -.1), y: from.y + (n.y - from.y) * u + rnd(.1, -.1), z: from.z + .5 + (n.z - from.z) * u + rnd(.12, -.12), vx: 0, vy: 0, vz: 0, t: .22, s: .035, c: [.7, 1, .95], still: 1 }); } hurt(n, 32, P); done.push(n); from = n; } } } else sfxAt('wall', s.x, s.y, .4);
    }
  } shots = shots.filter(s => !s.dead);
}

// ---------- 적 ----------
function setTide(on) { if (W.tide === on) return; W.tide = on; for (const c of W.L.cells) if (c.tide) c.liq = on ? 'brine' : null; R.dirty(); }
function think(e, dt) {
  const D = ENEMY[e.type], F = DIFF[diff]; e.t += dt; if (e.hp <= 0) { if (D.fly || e.type) { const c = W.at(Math.floor(e.x), Math.floor(e.y)); if (e.z > c.f) e.z = Math.max(c.f, e.z - dt * 2); } return; }
  const c = W.at(Math.floor(e.x), Math.floor(e.y)); e.chk = (e.chk || 0) - dt; if (e.foe && (e.foe.hp <= 0)) e.foe = null; const T = e.foe || P, dx = T.x - e.x, dy = T.y - e.y, d = Math.hypot(dx, dy), ta = Math.atan2(dy, dx);
  if (e.chk <= 0) { e.chk = .18 + rnd(.08); e.see = (T !== P || !P.dead) && d < D.sight * 1.4 && W.los(e, T, e.z + e.h * .75, T.z + .55); }
  if (e.st === 'idle') { if (e.see && d < D.sight && (d < 3 || Math.abs(angDiff(ta, e.a)) < 1.75)) wake(e); return; }
  // 높이
  const fl = fits(e.x, e.y, e.r * .8, e.z + .01, .1, { fly: 1 }) ?? c.f; if (D.fly) { const want = Math.max(fl + .3, Math.min(P.z + .25, c.c - 1.1)) + Math.sin(e.t * 2) * .06; e.z += clamp(want - e.z, -dt * 1.4, dt * 1.4); } else if (e.z < fl) e.z = Math.min(fl, e.z + dt * 4); else if (e.z > fl) { e.vz -= 14 * dt; e.z = Math.max(fl, e.z + e.vz * dt); if (e.z === fl) e.vz = 0; }
  if (e.st === 'pain') { if (e.t > (e.type === 'conch' ? .8 : .28)) { e.st = 'chase'; } return; }
  e.cd -= dt / F.cd;
  if (e.wind > 0) { e.a = ta; e.wind -= dt; if (e.wind <= 0) attack(e, T, ta, d); return; }
  if (e.burst) { e.bt -= dt; e.a = ta; if (e.bt <= 0) { e.burst--; e.bt = .13; e.hot = .1; const z = e.z + .45; shoot(e, 'slug', ta + rnd(.07, -.07), 11, 6, z, (T.z + .5 - z) / Math.max(1, d)); sfxAt('conchA', e.x, e.y); } return; }
  if (e.hot > 0) e.hot -= dt;
  if (P.dead && !e.foe) return;
  if (e.type === 'boss') return bossThink(e, dt, ta, d);
  if (e.see && e.cd <= 0 && d < D.range + e.r && (D.range > 3 || Math.abs(T.z - e.z) < 1)) { e.wind = D.wind / F.sp; sfxAt(e.type === 'conch' ? 'conchS' : e.type + 'A', e.x, e.y, .6); return; }
  let mx = 0, my = 0; const sp = D.sp * F.sp;
  if (e.see && Math.abs(T.z - e.z) < 1.4 && (D.fly || flowStep(e))) { let a = ta; if (D.range > 3) { e.side = e.side || (Math.random() < .5 ? 1 : -1); if (Math.random() < dt * .5) e.side *= -1; a += e.side * (d < 4 ? 1.9 : d < 8 ? 1.2 : .5); } else if (d < D.range * .7) return; mx = Math.cos(a); my = Math.sin(a); }
  else { const n = flowStep(e); if (n) { mx = n[0] + .5 - e.x; my = n[1] + .5 - e.y; const l = Math.hypot(mx, my) || 1; mx /= l; my /= l; const dr = W.doorAt(n[0], n[1]); if (dr && dr.open < .72 && !dr.key && !dr.tag && !dr.secret) { openDoor(dr); return; } } else return; }
  if (e.jit > 0) { e.jit -= dt; const a = Math.atan2(my, mx) + e.ja; mx = Math.cos(a); my = Math.sin(a); }
  e.a += clamp(angDiff(Math.atan2(my, mx), e.a), -dt * 9, dt * 9); if (!move(e, mx * sp * dt, my * sp * dt, { en: 1, fly: D.fly })) { e.jit = .35; e.ja = Math.random() < .5 ? 1.4 : -1.4; e.side = -(e.side || 1); }
}
function flowStep(e) { if (!flow) return null; const x = Math.floor(e.x), y = Math.floor(e.y), d = flow.d; let b = d[y * W.W + x], r = null; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = d[(y + j) * W.W + x + i]; if (v < b) { b = v; r = [x + i, y + j]; } } return r || (b === 0 ? [x, y] : null); }
function attack(e, T, ta, d) {
  const F = DIFF[diff], z = e.z + e.h * .72; e.cd = ENEMY[e.type].cd * rnd(1.3, .8); e.hot = .18; const reach = Math.abs(T.z - e.z) < 1.1, dm = n => T === P ? hurtPlayer(n, e.x, e.y) : hurt(T, n, e, ta);
  if (e.type === 'crab') { if (d < 1.35 && reach) dm(rnd(14, 8)); }
  if (e.type === 'jelly') { for (let i = 0; i < 14; i++) { const u = rnd(1); parts.push({ x: e.x + (T.x - e.x) * u * Math.min(1, 1.9 / d) + rnd(.1, -.1), y: e.y + (T.y - e.y) * u * Math.min(1, 1.9 / d) + rnd(.1, -.1), z: e.z + .4 + rnd(.2, -.2), vx: 0, vy: 0, vz: 0, t: .25, s: .03, c: [.75, .9, 1], still: 1 }); } lights.push({ x: e.x, y: e.y, z: e.z + .5, r: 5, c: [.8, 1, 1.8], t: .25, T: .25 }); if (d < 2.1 && reach && W.los(e, T, e.z + .5, T.z + .5)) dm(rnd(15, 8)); }
  if (e.type === 'lamp') { const lead = T === P ? .25 : 0, sp = 6.6 * F.sp, tx = T.x + (T.vx || 0) * d / sp * lead, ty = T.y + (T.vy || 0) * d / sp * lead; shoot(e, 'orb', Math.atan2(ty - e.y, tx - e.x), sp, 13, z, (T.z + .45 - z) / Math.max(1, d)); }
  if (e.type === 'conch') { e.burst = 3 + (diff > 1 ? 2 : 0); e.bt = 0; }
  if (e.type === 'boss') { const k = e.pat, p = (sp, a, dmg, ty = 'orbP') => shoot(e, ty, a, sp, dmg, e.z + 1.1, (P.z + .45 - e.z - 1.1) / Math.max(2, d)); sfxAt('bossA', e.x, e.y, 1.5); if (k === 0) for (let i = -3; i <= 3; i++) p(6.5, ta + i * .15, 12); if (k === 1) e.spin = { n: 34, t: 0, a: ta }; if (k === 2) for (let i = 0; i < 5; i++) p(8 + i * 1.3, ta + rnd(.05, -.05), 11, 'orb'); }
}
function bossThink(e, dt, ta, d) {
  const F = DIFF[diff], low = 1 - e.hp / e.maxhp; e.a = ta;
  if (e.spin) { e.spin.t -= dt; if (e.spin.t <= 0) { e.spin.t = .07; e.spin.n--; e.hot = .1; for (const o of low > .5 ? [0, 2.1, 4.2] : [0, 3.14]) shoot(e, 'orbP', e.spin.a + o + (34 - e.spin.n) * .21, 5, 10, e.z + 1, -.6 / 5); if (e.spin.n % 4 === 0) sfxAt('bossA', e.x, e.y, .5); if (e.spin.n <= 0) e.spin = null; } }
  // 만조: 일정 간격으로 바닥이 잠긴다
  e.tide = (e.tide ?? 14) - dt; if (!W.tide && e.tide < 2.6 && !e.warn) { e.warn = 1; say('물이 차오른다! 단상으로!', 1); Sound.play('tide', 1.4); } if (!W.tide && e.tide <= 0) { setTide(1); e.tide = 6; } else if (W.tide && e.tide <= 0) { setTide(0); e.tide = 17 - low * 6; e.warn = 0; }
  const wave = low > .7 ? 3 : low > .4 ? 2 : low > .15 ? 1 : 0; if ((e.wave || 0) < wave) { e.wave = wave; say('산호모체가 새끼를 부른다', 1); sfxAt('bossS', e.x, e.y, 1.5); [[17.5, 19.5], [34.5, 19.5], [17.5, 5.5], [34.5, 5.5]].slice(0, 2 + (diff > 0) + (diff > 1)).forEach(([x, y], i) => { const n = spawn({ type: ['crab', 'jelly', 'lamp'][(i + wave) % 3], x, y }); n.st = 'chase'; stats.foes++; puff(x, y, 2, 24, [.5, 1, .9], 3, .8, .03); }); }
  if (e.cd <= 0 && !e.spin && e.see) { e.pat = Math.floor(rnd(3)); e.wind = ENEMY.boss.wind / F.sp; return; }
  if (d > 4) move(e, Math.cos(ta) * ENEMY.boss.sp * F.sp * dt, Math.sin(ta) * ENEMY.boss.sp * F.sp * dt, { en: 1 }); if (d < 1.9 && e.cd < 1 && Math.random() < dt * 3) hurtPlayer(14, e.x, e.y);
}

// ---------- 플레이어 ----------
const K = {}, touch = { mx: 0, my: 0, turn: 0, fire: 0 };
function updatePlayer(dt) {
  const c0 = W.at(Math.floor(P.x), Math.floor(P.y));
  if (P.dead) { P.dead += dt; P.vx = P.vy = 0; const f = fits(P.x, P.y, .1, P.z, .1) ?? P.z; P.z += (f - P.z) * Math.min(1, dt * 6); if (P.dead > 1.6 && mode === 'play') setMode('dead'); return; }
  const run = K.ShiftLeft || K.ShiftRight, turn = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0); P.va += ((turn * (run ? 3.7 : 2.7)) - P.va) * Math.min(1, dt * 18); P.a += P.va * dt + touch.turn; touch.turn = 0;
  let f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) - touch.my, s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + touch.mx; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  const wet = c0.liq && P.z <= c0.f + .05, sp = (run || Math.hypot(touch.mx, touch.my) > .9 ? 6.4 : 3.7) * (wet ? .72 : 1), ca = Math.cos(P.a), sa = Math.sin(P.a), ac = Math.min(1, dt * (l ? 9 : 7)); P.vx += ((ca * f - sa * s) * sp - P.vx) * ac; P.vy += ((sa * f + ca * s) * sp - P.vy) * ac;
  const ox = P.x, oy = P.y; move(P, P.vx * dt, 0); move(P, 0, P.vy * dt); if (P.x === ox) P.vx *= .5; if (P.y === oy) P.vy *= .5;
  const fl = fits(P.x, P.y, P.r, P.z, .1) ?? W.at(Math.floor(P.x), Math.floor(P.y)).f; if (P.z < fl) P.z = Math.min(fl, P.z + dt * (fl - P.z > .2 ? 5 : 3.2)); else if (P.z > fl) { P.vz -= 15 * dt; P.z += P.vz * dt; if (P.z <= fl) { P.z = fl; if (P.vz < -4) Sound.play('step', 1.5); P.vz = 0; } } else P.vz = 0;
  const v = Math.hypot(P.vx, P.vy), pb = P.bob; P.bob += v * dt * 1.75; if (Math.floor(P.bob / Math.PI) !== Math.floor(pb / Math.PI) && v > 1) Sound.play(wet ? 'splash' : 'step', run ? 1 : .6);
  if (c0.liq === 'brine' && P.z <= c0.f + .12) { P.burn -= dt; if (P.burn <= 0) { P.burn = .55; hurtPlayer(7); puff(P.x, P.y, P.z + .1, 6, [1, .5, .5], 1.5, .4); } } else P.burn = Math.min(P.burn, .12);
  if (c0.secret && !stats.secrets.includes(c0.secret)) stats.secrets.push(c0.secret);
  P.cd -= dt; P.ft += dt; P.kick = Math.max(0, P.kick - dt * 5); if (P.swing > 0) { P.swing -= dt; if (P.swing <= 0) { const h = hitscan(P.a, aim(P.a, 1.6).k, rnd(30, 20), 1.35); if (h) Sound.play('clang'); } }
  if (P.next !== undefined) { P.sw += dt * 5; if (P.sw >= 1) { P.gun = P.next; P.next = undefined; P.ft = 9; P.cd = 0; } } else P.sw = Math.max(0, P.sw - dt * 5);
  if (K.ControlLeft || K.ControlRight || K.KeyF || touch.fire || K.mouse) fire();
  for (const e of ents) if (e.item && Math.hypot(e.x - P.x, e.y - P.y) < .62 && Math.abs(e.z - P.z) < .8) pick(e); ents = ents.filter(e => !e.gone);
}
function pick(e) {
  const i = ITEMS[e.type]; if (i.hp) { if (P.hp >= 100) return; P.hp = Math.min(100, P.hp + i.hp); } if (i.ar) { const m = i.over ? 150 : 100; if (P.ar >= m) return; P.ar = Math.min(m, P.ar + i.ar); }
  if (i.am && !i.gun) { const [k, n] = i.am; if (P.ammo[k] >= AMMO[k]) return; P.ammo[k] = Math.min(AMMO[k], P.ammo[k] + (e.drop ? Math.ceil(n / 2) : n)); } if (i.gun) { const nw = !P.have[i.gun]; P.have[i.gun] = 1; P.ammo[i.am[0]] = Math.min(AMMO[i.am[0]], P.ammo[i.am[0]] + i.am[1]); if (nw) P.next = i.gun; }
  if (i.key) P.keys.push(i.key); e.gone = 1; if (!e.drop) stats.items++; say(i.msg, i.key || i.gun ? 1 : 0); Sound.play(i.key || i.gun || e.type === 'armor' ? 'big' : 'pick'); flashC = [150, 255, 214, .16]; if (e.trig) trigger(e.trig);
}
const pickGun = i => { if (P && P.have[i] && P.gun !== i && P.next === undefined) P.next = i; };

// ---------- 한 틱 ----------
function tick(dt) {
  time += dt; stats.t += dt; updatePlayer(dt); updateMap(dt); flowT -= dt; const fc = Math.floor(P.y) * W.W + Math.floor(P.x); if (flowT <= 0 || fc !== flowCell) { flowT = .5; flowCell = fc; makeFlow(); }
  for (const e of ents) { if (e.en) think(e, dt); if (e.fuse !== undefined) { e.fuse -= dt; if (e.fuse <= 0) { e.gone = 1; boom(e.x, e.y, e.z + .4, 3.2, 95, e.src); } } } if (ents.some(e => e.gone)) ents = ents.filter(e => !e.gone);
  updateShots(dt); fade(dt); if (endT > 0) { endT -= dt; if (boss && Math.random() < dt * 5) boom(boss.x + rnd(1, -1), boss.y + rnd(1, -1), boss.z + rnd(2), .1, 0, P); if (endT <= 0) ending(); }
}
function fade(dt) {
  for (const p of parts) { p.t -= dt; if (p.boom || p.still) continue; p.vz -= 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const c = W.at(Math.floor(p.x), Math.floor(p.y)); if (!c || c.s) { p.vx = p.vy = 0; } else if (p.z < c.f + .02) { p.z = c.f + .02; p.vz = 0; p.vx *= .8; p.vy *= .8; } } parts = parts.filter(p => p.t > 0);
  for (const l of lights) l.t -= dt; lights = lights.filter(l => l.t > 0); shake = Math.max(0, shake - dt * .12); hurtT = Math.max(0, hurtT - dt); if (flashC) { flashC[3] -= dt * .7; if (flashC[3] <= 0) flashC = null; }
  if (P && !P.dead) for (let i = 0; i < 6; i++) { const a = P.a + rnd(1, -1), h = W.trace(P.x, P.y, P.z + EYE, Math.cos(a), Math.sin(a), 0, 22); mark(P.x, P.y, a, h.t); }
}
function mark(x, y, a, t) { for (let d = 0; d <= t + .6; d += .45) { const i = Math.floor(y + Math.sin(a) * d) * W.W + Math.floor(x + Math.cos(a) * d); W.seen[i] = 1; } }

// ---------- 그리기 ----------
function render() {
  const title = mode === 'title' || mode === 'load', bobA = calm ? 0 : .022, v = P ? Math.hypot(P.vx, P.vy) : 0;
  const cam = title ? { x: 11 + Math.cos(titleA) * 5.4, y: 23 + Math.sin(titleA) * 5.4, z: 1.15, a: titleA + 2.55 } : { x: P.x, y: P.y, z: P.z + (P.dead ? Math.max(.12, EYE - P.dead * .8) : EYE + Math.sin(P.bob * 2) * bobA * Math.min(1, v / 4)), a: P.a, shake: calm ? 0 : rnd(shake, -shake) };
  R.resize(); R.begin(cam); const near = [];
  for (const d of W.L.doors) R.door(d, W.at(d.x, d.y));
  for (const e of ents) {
    if (Math.hypot(e.x - cam.x, e.y - cam.y) > 34) continue; let r, sc = 64, L = W.lightAt(e.x, e.y), sink = 3; const s = S[e.type];
    if (e.en) { sc = s.scale; const n = s.walk[0].length, rel = angDiff(Math.atan2(cam.y - e.y, cam.x - e.x), e.a), i = ((Math.round(rel / TAU * n) % n) + n) % n; r = e.hp <= 0 ? s.die[Math.min(5, Math.floor(e.t * (e.type === 'boss' ? 2.2 : 9)))] : e.st === 'pain' ? s.pain[i] : e.hot > 0 ? s.atk[1][i] : e.wind > 0 ? s.atk[e.wind < .15 ? 1 : 0][i] : s.walk[e.st === 'idle' ? Math.floor(e.t * 1.2) % 2 : Math.floor(e.t * (e.type === 'crab' ? 11 : 6)) % 4][i]; if (e.type === 'lamp' && e.hp > 0) near.push({ x: e.x, y: e.y, z: e.z + 1.1, r: 2.6, c: [.3, .6, .5] }); }
    else { r = s.one; if (e.item) { sink = -3 - Math.sin(time * 3 + e.t) * 2; L = L.map(v => Math.max(v, .75)); if (e.type.startsWith('key')) near.push({ x: e.x, y: e.y, z: e.z + .5, r: 3, c: e.type === 'keyP' ? [.9, .4, .6] : [.3, .9, .7] }); } if (e.type === 'post') near.push({ x: e.x, y: e.y, z: e.z + 1.1, r: 4.5, c: [.7, .55, .3] }); }
    R.sprite(r, e.x, e.y, e.z, sc, L, sink);
  }
  for (const s of shots) { const r = S[s.type].one; R.sprite(r, s.x, s.y, s.z - r.h / 128, 64, [1, 1, 1], 0); near.push({ x: s.x, y: s.y, z: s.z, r: 3.4, c: s.type === 'bolt' ? [.4, 1.3, 1] : s.type === 'orbP' ? [1.1, .4, .7] : [1.1, .7, .3] }); }
  for (const p of parts) if (p.boom) { const r = S.boom.die[Math.min(5, Math.floor((1 - p.t / p.T) * 6))]; R.sprite(r, p.x, p.y, p.z - .7, 48, [1, 1, 1], 0); } else R.dot(p.x, p.y, p.z, p.s, p.c);
  const ls = [...lights.map(l => ({ ...l, c: l.c.map(v => v * l.t / l.T) })), ...near.sort((a, b) => Math.hypot(a.x - cam.x, a.y - cam.y) - Math.hypot(b.x - cam.x, b.y - cam.y))];
  let gun = null; if (!title && !P.dead) {
    const f = P.ft, fr = [f < .08 ? 1 : f < .2 ? 2 : f < .3 ? 3 : f < .4 ? 1 : 0, f < .055 ? 1 : f < .12 ? 2 : 0, f < .1 ? 1 : f < .42 ? 2 : f < .8 ? 3 : 0, f < .1 ? 1 : f < .32 ? 2 : 0][P.gun], b = calm ? 0 : Math.min(1, v / 5) * 5; gun = { r: S['w' + P.gun][fr], x: Math.cos(P.bob) * b, y: 2 + Math.abs(Math.sin(P.bob)) * b + P.kick * 6 + P.sw * 90, l: W.lightAt(P.x, P.y).map(v => Math.max(.45, v * 1.1)) }; }
  R.end(time, ls, gun); drawHud(title);
}

// ---------- HUD ----------
const hud = $('hud'), hx = hud.getContext('2d'), icons = {}; let hk = 1;
const icon = r => icons[r.x + ',' + r.y] || (icons[r.x + ',' + r.y] = Art.toCanvas(r));
function text(t, x, y, col = '#e9f2dc', al = 'left', sz = 11, w = 0) { hx.font = `${w ? 'bold ' : ''}${sz}px Galmuri${sz === 14 ? 14 : 11}, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`; hx.textAlign = al; hx.textBaseline = 'alphabetic'; hx.fillStyle = '#06161a'; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) hx.fillText(t, x + a, y + b); hx.fillStyle = col; hx.fillText(t, x, y); }
function gauge(x, y, v, num, label, col) {
  hx.drawImage(icon(S.gauge.one), x, y); const cx = x + 26, cy = y + 25, a0 = Math.PI * .8, a1 = Math.PI * 2.2; hx.lineWidth = 3;
  for (let i = 0; i < 14; i++) { const u = i / 13, a = a0 + (a1 - a0) * u; hx.fillStyle = u <= v + .001 && v > 0 ? col : '#3a5552'; hx.fillRect(Math.round(cx + Math.cos(a) * 16 - 1), Math.round(cy + Math.sin(a) * 16 - 1), 2, 2); }
  const a = a0 + (a1 - a0) * clamp(v, 0, 1); hx.fillStyle = '#ff7a60'; for (let i = 0; i < 12; i++) hx.fillRect(Math.round(cx + Math.cos(a) * i - .5), Math.round(cy + Math.sin(a) * i - .5), 1, 1); hx.fillStyle = '#d9b468'; hx.fillRect(cx - 2, cy - 2, 3, 3); text(num, cx, cy + 16, '#f4f7e4', 'center', 11, 1); text(label, cx, y - 1, '#bcd6c6', 'center');
}
function drawHud(title) {
  const dpr = Math.min(3, devicePixelRatio || 1), w = Math.round(hud.clientWidth * dpr), h = Math.round(hud.clientHeight * dpr); if (hud.width !== w || hud.height !== h) { hud.width = w; hud.height = h; } hk = Math.max(1, Math.min(Math.floor(h / 230), Math.floor(w / 250))); hx.setTransform(1, 0, 0, 1, 0, 0); hx.clearRect(0, 0, w, h); if (title || !P) return; hx.setTransform(hk, 0, 0, hk, 0, 0); hx.imageSmoothingEnabled = false; const vw = w / hk, vh = h / hk, up = $('touch').classList.contains('on') ? 74 : 0;
  if (flashC) { hx.fillStyle = `rgba(${flashC[0]},${flashC[1]},${flashC[2]},${Math.max(0, flashC[3])})`; hx.fillRect(0, 0, vw, vh); }
  if (hurtT > 0 && hurtDir !== null) { hx.save(); hx.translate(vw / 2, vh / 2); hx.rotate(hurtDir); hx.fillStyle = `rgba(255,110,90,${hurtT * .8})`; hx.beginPath(); hx.moveTo(-14, -52); hx.lineTo(0, -62); hx.lineTo(14, -52); hx.lineTo(0, -56); hx.fill(); hx.restore(); }
  if (showMap) return drawMap(vw, vh);
  if (!P.dead) { hx.fillStyle = 'rgba(233,242,220,.75)'; const x = Math.round(vw / 2), y = Math.round(vh / 2); hx.fillRect(x - 5, y, 3, 1); hx.fillRect(x + 3, y, 3, 1); hx.fillRect(x, y + 3, 1, 3); }
  const y = vh - 56 - up, low = P.hp <= 25 && Math.sin(time * 8) > 0; gauge(6, y, P.hp / 100, String(P.hp), '산소', low ? '#ff6f61' : P.hp > 50 ? '#7df0c8' : '#f2c46a');
  if (P.ar > 0) { hx.drawImage(icon(S.shard.one), 58, y + 32); text(String(P.ar), 84, y + 48, '#9fe0d0'); } P.keys.forEach((k, i) => hx.drawImage(icon(S[k].one), 58 + i * 22, y - 18));
  const g = GUNS[P.next ?? P.gun], n = P.ammo[g.ammo]; gauge(vw - 58, y, g.ammo ? n / AMMO[g.ammo] : 1, g.ammo ? String(n) : '∞', AMMO_NAME[g.ammo] || '렌치', '#f2c46a');
  let gy = y - 32; for (let i = 3; i >= 0; i--) if (P.have[i]) { const on = i === (P.next ?? P.gun); hx.globalAlpha = on ? 1 : .55; hx.drawImage(icon(S.ic[i]), vw - 34, gy); hx.globalAlpha = 1; text(String(i + 1), vw - 40, gy + 13, on ? '#ffd98a' : '#8fb0a6', 'center'); gy -= 18; }
  const small = msgs.filter(m => !m.big && time - m.at < 3), bigs = msgs.filter(m => m.big && time - m.at < 3.5); small.forEach((m, i) => text(m.t, 8, 16 + i * 15)); bigs.slice(-2).forEach((m, i) => text(m.t, vw / 2, vh * .26 + i * 18, '#ffd98a', 'center', 14));
  if (stats.t < 5) { hx.globalAlpha = clamp(5 - stats.t, 0, 1); text(`${W.L.sub}  ${W.L.name}`, vw / 2, vh * .36, '#7df0c8', 'center', 14); text(W.L.intro, vw / 2, vh * .36 + 18, '#e9f2dc', 'center'); hx.globalAlpha = 1; }
  if (boss && boss.st !== 'idle' && boss.hp > 0) { const bw = Math.min(200, vw - 60), x = (vw - bw) / 2; hx.fillStyle = '#06161a'; hx.fillRect(x - 2, 22, bw + 4, 8); hx.fillStyle = '#ff6f61'; hx.fillRect(x, 24, bw * boss.hp / boss.maxhp, 4); text('산호모체', vw / 2, 18, '#ffd0c4', 'center'); }
}
function drawMap(vw, vh) {
  hx.fillStyle = 'rgba(5,24,28,.86)'; hx.fillRect(0, 0, vw, vh); const s = Math.max(3, Math.min(8, Math.floor(vh / 34))), ox = vw / 2 - P.x * s, oy = vh / 2 - P.y * s;
  for (let y = 0; y < W.H; y++) for (let x = 0; x < W.W; x++) { if (!W.seen[y * W.W + x]) continue; const c = W.at(x, y), X = Math.round(ox + x * s), Y = Math.round(oy + y * s); if (c.s) { hx.fillStyle = c.exit ? '#7df0c8' : c.sw ? '#ff9a7a' : '#5e8f86'; } else if (c.door) hx.fillStyle = c.door.secret && !c.door.want ? '#5e8f86' : c.door.key === 'keyP' ? '#ff82a0' : c.door.key === 'keyM' ? '#6ef5c8' : '#d9b468'; else hx.fillStyle = c.liq === 'brine' ? '#7c2c48' : c.liq ? '#1f6470' : c.f > 1 ? '#1d4a4a' : '#123436'; hx.fillRect(X, Y, s, s); }
  for (const e of ents) if (e.type.startsWith('key') && W.seen[Math.floor(e.y) * W.W + Math.floor(e.x)]) { hx.fillStyle = e.type === 'keyP' ? '#ff82a0' : '#6ef5c8'; hx.fillRect(ox + e.x * s - 2, oy + e.y * s - 2, 4, 4); }
  hx.save(); hx.translate(vw / 2, vh / 2); hx.rotate(P.a); hx.fillStyle = '#ffd98a'; hx.beginPath(); hx.moveTo(6, 0); hx.lineTo(-4, -4); hx.lineTo(-2, 0); hx.lineTo(-4, 4); hx.fill(); hx.restore(); text(`${W.L.sub}  ${W.L.name}`, 8, 18, '#7df0c8', 'left', 14); text('Tab 지도 닫기', 8, 34, '#bcd6c6');
}

// ---------- 저장 ----------
const SAVE = 'manjo-save-1', OPT = 'manjo-opt-1', store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
function snapshot() {
  if (!P || P.dead || endT > 0 || !['play', 'pause'].includes(mode)) return null; const L = W.L, pl = { ...P }; delete pl.next;
  return { v: 1, lvl, diff, entry, total: { ...total }, P: pl, stats, ents: ents.filter(e => e.fuse === undefined).map(e => { const o = { ...e }; delete o.foe; delete o.spin; delete o.src; return o; }), doors: L.doors.map(d => d.want), movers: L.movers.map(m => m.want), sw: L.switches.map(s => s.on), seen: [...W.seen].join('') };
}
const save = () => { const s = snapshot(); if (s) store.set(SAVE, s); };
function restore(s) {
  diff = s.diff; loadLevel(s.lvl); Object.assign(total, s.total); P = Object.assign(P, s.P); stats = s.stats; ents = s.ents; boss = ents.find(e => e.type === 'boss') || null; const L = W.L; L.doors.forEach((d, i) => { d.want = d.open = s.doors[i]; }); L.switches.forEach((w, i) => { w.on = s.sw[i]; });
  L.movers.forEach((m, i) => { m.want = m.pos = s.movers[i]; for (const [x, y] of m.cells) { const c = W.at(x, y); c.f = m.from + (m.to - m.from) * m.pos; if (m.mode === 'once' && m.pos) { c.liq = null; c.ft = 'fPlate'; } } }); for (let i = 0; i < s.seen.length; i++) W.seen[i] = +s.seen[i]; if (boss) { boss.tide = 14; boss.warn = 0; } R.dirty();
}

// ---------- 화면 전환 ----------
let entry = null; // 구역 시작 시점의 장비 (다시 하기용)
function setMode(m) {
  mode = m; document.body.dataset.mode = m; for (const k in K) delete K[k]; touch.mx = touch.my = touch.fire = 0; Sound.hush(m !== 'play'); const b = document.querySelector(`#${m} button:not([hidden])`); if (b) b.focus({ preventScroll: true }); else document.activeElement?.blur?.();
  if (m === 'title') { $('cont').hidden = !store.get(SAVE); loadLevel(0); Sound.music(3); (document.querySelector('#title button:not([hidden])')).focus({ preventScroll: true }); }
}
function full() { const el = document.documentElement; try { if (!document.fullscreenElement && el.requestFullscreen) { const p = el.requestFullscreen({ navigationUI: 'hide' }); p && p.then(() => navigator.keyboard?.lock?.().catch?.(() => { })).catch(() => { }); } } catch { } }
const keepGear = () => entry = JSON.stringify({ hp: Math.max(P.hp, 50), ar: P.ar, ammo: P.ammo, have: P.have, gun: P.gun });
function play() { Sound.init(); full(); setMode('play'); Sound.music(W.L.song); setTimeout(() => { if (mode === 'play' && !document.fullscreenElement && !$('touch').classList.contains('on')) say('전체 화면이 아니면 Ctrl+W가 탭을 닫을 수 있어요'); }, 900); }
function start(d) { diff = d; loadLevel(0); keepGear(); play(); }
function retry() { loadLevel(lvl, JSON.parse(entry || 'null') || undefined); play(); }
function finish() { Sound.play('big'); tally(); setMode('tally'); store.del(SAVE); }
const clock = t => `${Math.floor(t / 60)}분 ${String(Math.floor(t % 60)).padStart(2, '0')}초`;
function tally() { $('tName').textContent = `${W.L.sub} ${W.L.name} 통과`; const rows = [['처치', stats.kills, stats.foes], ['보급품', stats.items, stats.allItems], ['비밀 공간', stats.secrets.length, stats.allSecrets]]; $('tRows').innerHTML = rows.map(([n, a, b]) => `<div class="row"><span>${n}</span><i><b style="width:${b ? Math.min(100, a / b * 100) : 100}%"></b></i><em>${a} / ${b}</em></div>`).join(''); $('tTime').textContent = `걸린 시간 ${clock(stats.t)}`; total.t += stats.t; total.k += stats.kills; }
const total = { t: 0, k: 0 };
function nextLevel() { P.hp = Math.max(P.hp, 40); const g = { hp: P.hp, ar: P.ar, ammo: P.ammo, have: P.have, gun: P.gun }; loadLevel(lvl + 1, g); keepGear(); play(); save(); }
function ending() { total.t += stats.t; total.k += stats.kills; $('eStat').textContent = `${DIFF[diff].name} 난이도, 처치 ${total.k}, 총 ${clock(total.t)}`; store.del(SAVE); setMode('end'); Sound.music(3); }

// ---------- 입력 ----------
const GAMEKEYS = /^(Key[A-Z]|Arrow|Shift|Control|Space|Enter|NumpadEnter|Digit|Tab|Escape|Slash|Quote|Minus|Equal|Backspace)/; let heldUse = false;
addEventListener('keydown', e => {
  if (mode === 'play') {
    if (GAMEKEYS.test(e.code)) e.preventDefault(); if (e.repeat) return; K[e.code] = 1;
    if (['Space', 'Enter', 'NumpadEnter'].includes(e.code) && !heldUse && !P.dead) use(); if (/^Digit[1-4]$/.test(e.code)) pickGun(+e.code[5] - 1); if (e.code === 'Tab') showMap = !showMap; if (e.code === 'KeyM') say(Sound.toggleMusic() ? '음악 켬' : '음악 끔'); if (e.code === 'Escape' || e.code === 'KeyP') pause(); return;
  }
  if (/^(Space|Enter|NumpadEnter)$/.test(e.code)) heldUse = true; if (mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { e.preventDefault(); return play(); }
  if (/^Arrow(Up|Down)$|^Key[WS]$/.test(e.code) && document.activeElement?.type !== 'range') { const bs = [...document.querySelectorAll(`#${mode} button:not([hidden])`)], i = bs.indexOf(document.activeElement); if (bs.length) { e.preventDefault(); bs[(i + (/Down|KeyS/.test(e.code) ? 1 : -1) + bs.length) % bs.length].focus(); } }
});
addEventListener('keyup', e => { delete K[e.code]; if (/^(Space|Enter|NumpadEnter)$/.test(e.code)) heldUse = false; });
const pause = () => { if (mode === 'play' && !P.dead) { save(); setMode('pause'); if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => { }); } };
addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('pagehide', save); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(); }); addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });
addEventListener('beforeunload', e => { if (mode === 'play') { save(); e.preventDefault(); e.returnValue = ''; } });
hud.addEventListener('mousedown', e => { if (mode === 'play' && e.button === 0) K.mouse = 1; }); addEventListener('mouseup', () => delete K.mouse); addEventListener('wheel', e => { if (mode !== 'play') return; let i = P.gun; for (let n = 0; n < 4; n++) { i = (i + (e.deltaY > 0 ? 1 : 3)) % 4; if (P.have[i]) break; } pickGun(i); }, { passive: true });
// 터치: 왼쪽 드래그 이동, 오른쪽 드래그 시점, 버튼으로 발사·사용
{ let mv = null, tn = null; const T = $('touch'); addEventListener('touchstart', () => T.classList.add('on'), { once: true, passive: true });
  hud.addEventListener('touchstart', e => { if (mode !== 'play') return; e.preventDefault(); for (const t of e.changedTouches) if (t.clientX < innerWidth / 2) mv = mv || { id: t.identifier, x: t.clientX, y: t.clientY }; else tn = tn || { id: t.identifier, x: t.clientX }; }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (mv && t.identifier === mv.id) { touch.mx = clamp((t.clientX - mv.x) / 55, -1, 1); touch.my = clamp((t.clientY - mv.y) / 55, -1, 1); } if (tn && t.identifier === tn.id) { touch.turn += (t.clientX - tn.x) * .0085; tn.x = t.clientX; } } }, { passive: true });
  const end = e => { for (const t of e.changedTouches) { if (mv && t.identifier === mv.id) { mv = null; touch.mx = touch.my = 0; } if (tn && t.identifier === tn.id) tn = null; } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
  const hold = (id, a, b) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'play') a(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(n, b || (() => { })); };
  hold('bFire', () => touch.fire = 1, () => touch.fire = 0); hold('bUse', () => use()); hold('bGun', () => { let i = P.gun; do i = (i + 1) % 4; while (!P.have[i]); pickGun(i); }); hold('bMap', () => showMap = !showMap); hold('bPause', pause); }

// ---------- 시작 ----------
let last = 0;
function frame(t) { requestAnimationFrame(frame); let dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (mode === 'play') { const n = Math.max(1, Math.ceil(dt * 60)); for (let i = 0; i < n && mode === 'play'; i++) tick(dt / n); } else if (mode === 'title') { time += dt; if (!calm) titleA += dt * .07; } render(); }
async function boot() {
  const bar = $('bar'), lab = $('barLabel'); try { for (let i = 0; i < Art.steps.length; i++) { lab.textContent = Art.steps[i][0]; bar.style.width = i / Art.steps.length * 100 + '%'; await new Promise(r => setTimeout(r)); Art.steps[i][1](); } R = new Renderer($('view')); } catch (e) { console.error(e); lab.textContent = e.message === 'no-webgl' ? '이 브라우저에서 WebGL을 쓸 수 없어 게임을 그릴 수 없습니다. 하드웨어 가속을 켜고 새로고침해 주세요.' : '불러오다가 오류가 났습니다: ' + e.message; return; }
  const o = store.get(OPT) || {}; $('vol').value = o.vol ?? 70; Sound.setVol($('vol').value / 100); $('vol').addEventListener('input', () => { Sound.setVol($('vol').value / 100); store.set(OPT, { vol: +$('vol').value }); });
  document.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => { total.t = total.k = 0; start(+b.dataset.diff); })); $('cont').addEventListener('click', () => { const s = store.get(SAVE); if (s) { restore(s); entry = s.entry; play(); } }); $('resume').addEventListener('click', play); $('again').addEventListener('click', retry); $('retry').addEventListener('click', retry); $('next').addEventListener('click', nextLevel); document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', () => setMode('title')));
  const hot = window.claude?.hot; hot?.snapshot?.(() => snapshot() || {}); const go = d => { setMode('title'); if (d && d.v === 1) { restore(d); entry = d.entry; setMode('pause'); } requestAnimationFrame(frame); }; hot?.ready ? hot.ready(go) : go(hot?.data); setInterval(() => { if (mode === 'play') save(); }, 6000);
}
boot();
window.MANJO = { get s() { return { mode, lvl, P, W, ents, shots, stats, flow, R, boss }; }, loadLevel, tick, render, setMode, start, use, K, hurt, restore, snapshot }; // 점검용
