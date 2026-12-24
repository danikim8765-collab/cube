// 물리: 화면과 소리를 모른다. 게임과 scripts/check.mjs가 같은 코드를 쓴다.
// 좌표는 y가 아래로 증가하고, 챕터 바닥 윗면이 y=0이다. 맵 데이터의 h는 바닥에서 위로 잰 높이다.
const W = 320, PW = 12, PH = 16, CMAX = 38, STUN_DROP = 170;
const CH = [
  { g: 0.20, vx: 1.8, v0: 1.8, v1: 6.4, fall: 5.5 },  // 심해: 물속이라 느리게 떨어진다
  { g: 0.26, vx: 2.0, v0: 2.0, v1: 7.4, fall: 7 },    // 아파트
  { g: 0.26, vx: 2.0, v0: 2.0, v1: 7.4, fall: 7 },    // 시계탑
  { g: 0.25, vx: 1.9, v0: 1.8, v1: 7.2, fall: 6 },    // 우주 나무: 위로 갈수록 중력이 약하다
  { g: 0.26, vx: 2.0, v0: 2.0, v1: 7.4, fall: 7 },    // 화산
  null,                                               // 5번은 하드 모드 자리
  { g: 0.26, vx: 2.0, v0: 2.0, v1: 7.4, fall: 7 },    // 구름 항구
  { g: 0.26, vx: 2.0, v0: 2.0, v1: 7.4, fall: 7 },    // 흑백 극장
  { g: 0.24, vx: 2.0, v0: 2.0, v1: 7.2, fall: 6.5 },  // 팝업북 골짜기
  { g: 0.26, vx: 2.0, v0: 2.0, v1: 7.4, fall: 7 },    // 한밤의 냉장고
];
const JET = 3.4, CLING = 80, SLOW = 170, SLOWK = 0.15, GLIDE = 80, BUBBLE = 4.7, HOP = 5.4;
const ROPE = 128, REWIND = 100, REST = 480, PLANE = 42; // 갈고리 길이, 되감을 수 있는 시간, 되감기 쉬는 시간, 종이비행기 시간
const STEER = 0.16; // 공중 방향 전환 세기. 0이면 뛴 방향 그대로 날아간다

function newPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, gr: 0, face: 1, chg: 0, buf: 0, stun: 0, sk: 1, cling: 0, side: 0,
    slow: 0, glide: GLIDE, gliding: 0, t: 0, tick: 0, from: y, hold: 0, lock: 0, who: null, tk: 0, load: 0, ride: 0, free: 0, cd: 0, safe: 0, push: 0, rope: null, rw: 0, offT: 0, ln: 0, lo: 0, plane: 0, pd: 1, slam: 0, slamY: 0, cr: {}, bb: {}, jumps: 0, falls: 0, done: 0 };
}
const clonePlayer = p => ({ ...p, rope: p.rope && { ...p.rope }, cr: { ...p.cr }, bb: { ...p.bb } });

function platPos(q, t) {
  if (q.k === 'm') { const s = Math.sin(6.2832 * (t / q.T + q.ph)); return [q.x + q.dx * s, q.y + q.dy * s]; }
  if (q.k === 'p') { const a = q.amp * Math.sin(6.2832 * (t / q.T + q.ph)); return [q.px + q.len * Math.sin(a) - q.w / 2, q.py + q.len * Math.cos(a)]; }
  return [q.x, q.y];
}
const isSolid = q => q.k === 's' || q.k === 'i' || q.k === 'c';
function blinkOn(q, t) { return ((t / q.T + q.ph) % 1) < q.on; }
function active(q, n, p, t) {
  if (q.k === 'b') return blinkOn(q, t);
  if (q.k === 'k') { const c = p.cr[n]; return !(c && p.tick - c > 55 && p.tick - c < 230); }
  return true;
}

// ---- 갈고리: 고리(hooks)를 먼저 찾고, 없으면 위쪽 발판 밑면에 건다 ----
function ropeEnd(w, r, t) { if (r.b >= 0) return w.hooks[r.b]; const q = w.plats[r.n], a = platPos(q, t); return { x: a[0] + r.ox, y: a[1] + q.h }; }
function throwHook(w, p, dir) {
  const cx = p.x + PW / 2, cy = p.y + PH / 2; let best = null, bs = 1e9;
  const look = (x, y, r, bonus) => { const d = Math.hypot(x - cx, y - cy); if (y > cy - 14 || d > ROPE || (dir && (x - cx) * dir < -6)) return; if (d - bonus < bs) { bs = d - bonus; best = { ...r, len: d, t: 0 }; } };
  w.hooks.forEach((h, b) => look(h.x, h.y, { b, n: -1, ox: 0 }, 200));
  w.plats.forEach((q, n) => { if (Math.abs(q.y - p.y) > 300 || !active(q, n, p, p.t)) return; const a = platPos(q, p.t), x = Math.max(a[0] + 4, Math.min(a[0] + q.w - 4, cx + dir * 40)); look(x, a[1] + q.h, { b: -1, n, ox: x - a[0] }, 0); });
  return best;
}
function swing(w, p, i, dir, ev) {
  const r = p.rope;
  if (!i.j || ++r.t > 170 || (r.n >= 0 && !active(w.plats[r.n], r.n, p, p.t))) { if (r.b >= 0) p.sk = 1; p.rope = null; p.vy = Math.max(-7, p.vy - 4.2); ev.push('unhook'); return; } // 고리에서 놓으면 한 번 더 걸 수 있다
  const a = ropeEnd(w, r, p.t), cx = p.x + PW / 2, cy = p.y + PH / 2; p.vx += dir * 0.07; r.len = Math.max(24, r.len - 1.1);
  const dx = cx + p.vx - a.x, dy = cy + p.vy - a.y, d = Math.hypot(dx, dy);
  if (d > r.len) { p.vx = a.x + dx / d * r.len - cx; p.vy = a.y + dy / d * r.len - cy; }
  p.vx = Math.max(-4, Math.min(4, p.vx)); p.vy = Math.max(-6, Math.min(6, p.vy));
}
const letLoose = p => { p.rope = null; p.plane = p.slam = 0; };

// 간헐천처럼 켜졌다 꺼지는 흐름
const zoneOn = (z, t) => !z.T || ((t / z.T + z.ph) % 1) < z.on;
// 맵(ch)이 중력과 점프 힘을, 캐릭터(who)가 기술을 정한다. who가 null이면 그 챕터의 주인공이다
// i = {l, r, j(점프 누름), jp(이번에 새로 누름), sp(기술 버튼 새로 누름)}. 일어난 일은 ev에 쌓는다.
function step(w, p, i, ev) {
  p.tick++;
  const ch = w.chAt(p.y), who = p.who ?? ch, C = CH[ch], g = w.gAt(p.y, ch), k = p.tk || (p.slow > 0 ? SLOWK : 1);
  const t0 = p.t; p.t += k; if (p.slow > 0) p.slow--;
  if (p.stun > 0) { p.stun--; i = { l: 0, r: 0, j: 0, jp: 0, sp: 0 }; }
  const dir = (i.r ? 1 : 0) - (i.l ? 1 : 0), feet0 = p.y + PH, P = w.plats, near = w.near(p.y);
  if (dir && !p.cling) p.face = dir;
  p.gliding = 0;
  if (p.buf > 0) p.buf--;
  if (p.rw > 0) p.rw--;
  if (p.gr >= 0) { p.offT = p.tick; p.ln = p.gr; p.lo = p.x - platPos(P[p.gr], t0)[0]; }
  if (who === 2 && i.sp && p.sk && !p.slow) { p.sk = 0; p.slow = SLOW; ev.push('slow'); }

  if (p.gr >= 0) {
    const q = P[p.gr];
    if (q.k === 'm' || q.k === 'p') { const a = platPos(q, t0), b = platPos(q, p.t); p.x += b[0] - a[0]; p.y = b[1] - PH; }
    if (q.k === 'c') p.x += q.v * k;
    if (!active(q, p.gr, p, p.t)) { p.gr = -1; p.chg = 0; p.from = p.y; }
    else {
      if (i.jp || (p.buf > 0 && i.j)) { p.chg = p.chg || 1; p.buf = 0; }
      if (p.chg && !i.j) {
        const c = (p.chg - 1) / (CMAX - 1);
        p.vy = -(C.v0 + (C.v1 - C.v0) * c) * (q.k === 'l' ? 1.12 : 1) * (p.load ? 0.94 : 1);
        p.vx = dir * C.vx; p.gr = -1; p.chg = 0; p.from = p.y; p.jumps++; ev.push('jump');
      } else if (p.chg) {
        p.chg = Math.min(CMAX, p.chg + 1);
        p.vx = q.k === 'i' ? p.vx * 0.985 : 0;
      } else if (q.k === 'i') p.vx = Math.max(-1.5, Math.min(1.5, p.vx * 0.985 + dir * 0.05));
      else p.vx = dir * 1.2;
    }
  } else if (p.cling) {
    p.cling--;
    if (i.jp) p.chg = 1;
    if (p.chg && !i.j) {
      const c = (p.chg - 1) / (CMAX - 1);
      p.vy = -(C.v0 + (C.v1 - C.v0) * c); p.vx = -p.side * C.vx; p.face = -p.side;
      p.cling = 0; p.chg = 0; p.hold = p.side; p.jumps++; ev.push('jump');
    } else if (p.chg) p.chg = Math.min(CMAX, p.chg + 1);
    if (p.cling && dir === -p.side && !p.chg) p.cling = 0;
    if (!p.cling) p.chg = 0; else { p.vx = 0; p.vy = 0; return; }
  } else if (p.plane > 0) {
    p.plane--; p.vy = 0; p.vx = p.pd * 3;
    if (i.jp || !p.plane) { p.plane = 0; p.vx = p.pd * C.vx; }
  } else {
    p.vy += g;
    // 공중 방향 전환. hold: 벽에서 뛴 뒤 벽 쪽 키를 아직 누르고 있으면 무시한다. lock: 벽에 부딪힌 직후 잠깐 무시한다
    if (dir !== p.hold) p.hold = 0;
    if (p.lock > 0) p.lock--;
    else if (dir && !p.hold && !p.rope && !p.slam && p.vx * dir < C.vx) {
      const flow = w.zones.some(z => z.ax && zoneOn(z, p.t) && p.x + PW > z.x && p.x < z.x + z.w && p.y + PH > z.y && p.y < z.y + z.h);
      p.vx = dir * Math.min(C.vx, p.vx * dir + STEER * (flow ? 0.35 : 1)); // 해류와 바람 속에서는 덜 꺾인다
    }
    for (const z of w.zones) if (zoneOn(z, p.t) && p.x + PW > z.x && p.x < z.x + z.w && p.y + PH > z.y && p.y < z.y + z.h) {
      p.vx = Math.max(-3, Math.min(3, p.vx + z.ax)); p.vy += z.ay; if (z.T) p.vy = Math.max(-7, p.vy);
    }
    if (i.jp) {
      if (who === 0 && p.sk) { p.sk = 0; p.vy = -JET; p.vx = dir ? dir * 2.1 : p.vx * 0.3; ev.push('jet'); }
      else if (who === 2 && p.sk && !p.slow) { p.sk = 0; p.slow = SLOW; ev.push('slow'); }
      else if (who === 4 && p.sk) { p.sk = 0; p.vy = -HOP; p.vx = dir ? dir * C.vx : p.vx * 0.4; p.lock = 0; ev.push('hop'); }
      else if (who === 6 && p.sk && !p.rope && (p.rope = throwHook(w, p, dir))) { p.sk = 0; p.lock = 0; ev.push('hook'); }
      else if (who === 7 && !p.rw && p.tick - p.offT <= REWIND && active(P[p.ln], p.ln, p, p.t)) {
        const a = platPos(P[p.ln], p.t); p.rw = REST; p.x = Math.max(0, Math.min(W - PW, a[0] + p.lo)); p.y = a[1] - PH; p.gr = p.ln; p.vx = p.vy = 0; p.from = p.y; p.hold = p.lock = 0; ev.push('rewind'); return;
      }
      else if (who === 8 && p.sk) { p.sk = 0; p.plane = PLANE; p.pd = p.face = dir || p.face; p.vy = 0; p.vx = p.pd * 3; p.lock = 0; ev.push('plane'); }
      else if (who === 9 && p.sk) { p.sk = 0; p.slam = 1; p.slamY = p.y; p.vx *= 0.2; p.vy = 5; ev.push('slam'); }
      else p.buf = 8;
    }
    if (who === 3 && i.j && p.vy > 0 && p.glide > 0) {
      p.glide--; p.gliding = 1; p.buf = 0; p.vy = Math.min(p.vy, 0.7);
      p.vx += Math.max(-0.09, Math.min(0.09, dir * 1.9 - p.vx));
    }
    if (p.rope) swing(w, p, i, dir, ev);
    p.vy = Math.min(p.vy, p.slam ? 8.5 : C.fall);
  }

  // 가로 이동과 벽
  let hit = 0;
  p.x += p.vx;
  if (p.x < 0) { p.x = 0; hit = -1; } else if (p.x > W - PW) { p.x = W - PW; hit = 1; }
  for (const n of near) { const q = P[n]; if (isSolid(q) && p.x + PW > q.x && p.x < q.x + q.w && p.y + PH > q.y + 0.01 && p.y < q.y + q.h) {
    if (p.x + PW / 2 < q.x + q.w / 2) { p.x = q.x - PW; hit = 1; } else { p.x = q.x + q.w; hit = -1; }
  } }
  if (hit) p.plane = 0;
  if (hit && p.gr < 0 && p.vx * hit > 0) {
    if (who === 1 && p.sk && dir === hit) { p.sk = 0; p.cling = CLING; p.side = hit; p.face = hit; p.vx = p.vy = 0; p.buf = 0; ev.push('cling'); return; }
    if (Math.abs(p.vx) > 0.6) ev.push('bonk');
    p.vx *= -0.45; p.lock = 10;
  } else if (hit && p.gr >= 0) p.vx = 0;

  // 발판에서 걸어 내려감
  if (p.gr >= 0) {
    const q = P[p.gr], a = platPos(q, p.t);
    if (p.x + PW <= a[0] || p.x >= a[0] + q.w) { p.gr = -1; p.chg = 0; p.from = p.y; }
    else if (p.gr === w.goal) p.done = 1;
    return;
  }

  // 세로 이동: 머리와 착지
  p.y += p.vy;
  if (p.vy < 0) {
    for (const n of near) { const q = P[n]; if (!(isSolid(q) && p.x + PW > q.x && p.x < q.x + q.w && p.y < q.y + q.h && p.y + PH > q.y)) continue;
      const l = p.x + PW - q.x, r = q.x + q.w - p.x;
      if (l <= 3 && q.x - PW >= 0) p.x = q.x - PW; else if (r <= 3 && q.x + q.w + PW <= W) p.x = q.x + q.w;
      else { p.y = q.y + q.h; p.vy = 0.3; ev.push('bonk'); }
    }
  } else {
    let best = -1, top = 1e9;
    for (const n of near) {
      const q = P[n], a = platPos(q, p.t);
      if (p.x + PW <= a[0] || p.x >= a[0] + q.w || p.y + PH < a[1] || a[1] >= top) continue;
      const before = q.k === 'm' || q.k === 'p' ? platPos(q, t0)[1] : a[1];
      if (feet0 <= before + 0.6 && active(q, n, p, p.t)) { best = n; top = a[1]; }
    }
    if (best >= 0 && p.slam && best !== w.goal) { // 내려찍기: 높은 데서 찍을수록 높이 튄다
      if (P[best].k === 'k') { const c = p.cr[best]; if (!c || p.tick - c >= 230) p.cr[best] = p.tick; }
      if (top - PH - p.from > STUN_DROP) p.falls++;
      p.y = top - PH; p.vy = -Math.min(9.2, 6 + (p.y - p.slamY) * 0.03); p.vx = dir * C.vx; p.slam = p.lock = p.hold = 0; p.from = p.y; ev.push('boing');
    } else if (best >= 0) {
      const q = P[best], drop = top - PH - p.from;
      p.y = top - PH; p.gr = best; p.hold = p.lock = 0; letLoose(p); p.vy = 0; p.vx = q.k === 'i' ? p.vx * 0.6 : 0; p.sk = p.slow ? p.sk : 1; p.glide = GLIDE;
      if (q.k === 'k') { const c = p.cr[best]; if (!c || p.tick - c >= 230) p.cr[best] = p.tick; }
      if (drop > STUN_DROP) { p.stun = 45; p.falls++; p.buf = 0; ev.push('splat'); } else ev.push('land');
      if (best === w.goal) p.done = 1;
    }
  }
  if (p.gr >= 0 && !p.slow) p.sk = 1;
  for (let n = 0; n < w.bubbles.length; n++) {
    const b = w.bubbles[n];
    if (p.gr < 0 && !(p.bb[n] > p.tick) && Math.abs(p.x + PW / 2 - b.x) < 14 && Math.abs(p.y + PH / 2 - b.y) < 16) {
      p.bb[n] = p.tick + 150; p.vy = -BUBBLE; p.sk = 1; ev.push('bubble');
    }
  }
}
