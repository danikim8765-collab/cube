// 2P 규칙: 두 사람을 한 틱 움직이고 서로 부딪히게 한다. 화면을 모른다.
// 입력에 a(밀치기, 업고 있으면 던지기)와 b(업기, 업고 있으면 내려놓기)가 더 있다.
const boxHit = (w, x, y) => w.near(y).some(n => { const q = w.plats[n]; return isSolid(q) && x + PW > q.x && x < q.x + q.w && y + PH > q.y + 0.01 && y < q.y + q.h; });
const signOf = (d, f) => d > 0 ? 1 : d < 0 ? -1 : f;
function climbOn(r) { letLoose(r); r.ride = 1; r.chg = r.cling = r.vx = r.vy = r.hold = r.lock = 0; r.gr = -1; r.sk = 1; }
function getOff(r, vx, vy) { r.ride = 0; r.free = 30; r.chg = 0; r.vx = vx; r.vy = vy; r.from = r.y; }

function step2(w, ps, ins, evs) {
  const k = ps.some(p => p.slow > 0) ? SLOWK : 1, old = ps.map(p => p.y), first = ps[0].tick % 2; // 같은 순간에 누르면 번갈아 우선한다
  for (const p of ps) { p.tk = k; for (const f of ['free', 'cd', 'safe', 'push']) if (p[f] > 0) p[f]--; }
  for (const n of [first, 1 - first]) {
    const p = ps[n], o = ps[1 - n], i = ins[n], dx = o.x - p.x, close = Math.abs(dx) < 24 && Math.abs(o.y - p.y) < 18;
    if (p.stun > 0 || p.ride) continue;
    if (i.a && !p.cd && !p.cling) {
      p.cd = 70; p.push = 12;
      if (o.ride) { getOff(o, p.face * 2.2, -6); o.lock = 12; evs[n].push('throw'); }
      else if (close && !o.safe && !o.stun && dx * p.face > -5) {
        const s = signOf(dx, p.face); if (o.gr >= 0) o.from = o.y;
        letLoose(o); o.gr = -1; o.chg = o.cling = o.hold = 0; o.vx = s * 2.6; o.vy = -2; o.lock = 16; o.safe = 80; evs[n].push('shove');
      } else evs[n].push('swing');
    }
    if (i.b) {
      if (o.ride) { getOff(o, p.face * 1.4, -1.6); evs[n].push('drop'); }
      else if (p.gr >= 0 && close && !o.free && !boxHit(w, p.x, p.y - PH)) { climbOn(o); evs[n].push('lift'); }
    }
  }
  ps.forEach((p, n) => { if (!p.ride) { p.load = ps[1 - n].ride; step(w, p, ins[n], evs[n]); } });
  ps.forEach((r, n) => { // 업힌 사람
    if (!r.ride) return;
    const c = ps[1 - n], i = ins[n], dir = (i.r ? 1 : 0) - (i.l ? 1 : 0), C = CH[w.chAt(r.y)];
    r.tick = c.tick; r.t = c.t; if (r.slow > 0) r.slow--; if (r.rw > 0) r.rw--; r.x = c.x; r.y = c.y - PH; r.from = r.y; r.sk = 1; r.glide = GLIDE; r.gliding = 0;
    if (boxHit(w, r.x, r.y)) { getOff(r, 0, Math.max(0, c.vy)); r.y = c.y; return; } // 천장에 걸리면 떨어진다
    if (c.done) r.done = 1;
    if (r.stun > 0) { r.stun--; return; }
    if (dir) r.face = dir;
    if (i.jp) r.chg = 1;
    if (r.chg && !i.j) { const f = (r.chg - 1) / (CMAX - 1); getOff(r, dir * C.vx, -(C.v0 + (C.v1 - C.v0) * f)); r.jumps++; evs[n].push('jump'); }
    else if (r.chg) r.chg = Math.min(CMAX, r.chg + 1);
  });
  const [a, b] = ps; if (a.ride || b.ride) return;
  for (const n of [0, 1]) { // 머리에 올라타기
    const p = ps[n], o = ps[1 - n];
    if (p.gr >= 0 || p.free || p.cling || p.vy - o.vy <= 0 || Math.abs(p.x - o.x) >= PW - 2 || old[n] + PH > old[1 - n] + 5 || p.y + PH < o.y || p.y > o.y || boxHit(w, o.x, o.y - PH)) continue;
    if (p.slam) { p.slam = 0; p.y = o.y - PH; p.vy = -7.5; p.from = p.y; o.stun = 45; o.chg = 0; letLoose(o); evs[n].push('boing'); return; } // 푸딩은 머리를 찍고 튄다
    const drop = p.y - p.from; climbOn(p); p.x = o.x; p.y = o.y - PH; evs[n].push('land');
    if (drop > STUN_DROP) { p.stun = 30; p.falls++; o.stun = 45; o.chg = 0; evs[n].push('splat'); }
    return;
  }
  const dx = b.x - a.x; if (Math.abs(dx) >= PW || Math.abs(b.y - a.y) >= PH - 3) return; // 몸 부딪히기
  const s = signOf(dx, 1), ov = (PW - Math.abs(dx)) / 2;
  for (const [p, d] of [[a, -s], [b, s]]) { const x = Math.max(0, Math.min(W - PW, p.x + d * ov)); if (!p.cling && !boxHit(w, x, p.y)) p.x = x; }
  if ((a.gr < 0 || b.gr < 0) && (a.vx - b.vx) * s > 0.8) { const v = a.vx; a.vx = b.vx * 0.8; b.vx = v * 0.8; a.lock = b.lock = 8; evs[0].push('bonk'); }
}
