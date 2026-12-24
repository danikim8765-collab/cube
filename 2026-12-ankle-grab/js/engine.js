// 게임 규칙. 화면·소리와 완전히 분리돼 있어서 브라우저 없이도 돌릴 수 있다(tests/ 참고).
(function (G) {
  'use strict';
  const T = 32, DT = 1 / 60;
  const SOLID = 1, ONEWAY = 2, SPU = 3, SPD = 4, LAVA = 5, ONB = 6, OFFB = 7; // ONB는 ON일 때만, OFFB는 OFF일 때만 단단하다
  G.T = T; G.DT = DT;
  G.TILE = { SOLID, ONEWAY, SPU, SPD, LAVA, ONB, OFFB };
  const GRAV_UP = 2050, GRAV_DN = 2450, GRAV_CUT = 4300, FALL = 780;
  const PW = 22, PH = 28, GW = 36, GH = 50;
  const TRAPS = { bridge: 1, pop: 1, boulder: 1 };
  const NEAR_GOAL = 0.2; // 남은 거리가 이 비율보다 적을 때 죽으면 '골 직전 사망'

  const abs = Math.abs, min = Math.min, max = Math.max, sign = Math.sign;
  const hitR = (a, x, y, w, h) => a.x < x + w && a.x + a.w > x && a.y < y + h && a.y + a.h > y;
  const cx = a => a.x + a.w / 2, cy = a => a.y + a.h / 2;
  const appr = (v, t, d) => v < t ? min(v + d, t) : max(v - d, t);

  // 시간에 따라 켜졌다 꺼지는 함정: 0 꺼짐, 1 예고, 2 켜짐
  function timed(o, t) {
    const u = ((t * DT + o.ph) % o.per + o.per) % o.per;
    return u < o.on ? 2 : u > o.per - 0.45 ? 1 : 0;
  }
  function sawPos(s, t, out) {
    const k = Math.sin((t * DT / s.per + s.ph) * Math.PI * 2);
    out.x = s.x + s.dx * k; out.y = s.y + s.dy * k; return out;
  }
  function moverPos(m, t, out) {
    const k = 0.5 - 0.5 * Math.cos((t * DT / m.per + m.ph) * Math.PI * 2);
    out.x = m.x0 + m.dx * k; out.y = m.y0 + m.dy * k; return out;
  }
  G.timed = timed; G.sawPos = sawPos;
  const tmp = { x: 0, y: 0 };

  function newPlayer(i, ci) {
    return {
      i, ci, x: 0, y: 0, w: PW, h: PH, vx: 0, vy: 0, face: 1, gr: false, coy: 0, buf: 0, hop: false, dj: 0, wl: 0, clT: 0, wj: 0, lock: 0,
      pl: false, pr: false, pj: false, ph: false, ps: false,
      dead: 0, inv: 0, stun: 0, tumble: 0, shot: 0, frozen: 0, rev: 0, giant: 0, big: false, shield: 0, phase: 0, dash: 0, cd: 0, imm: 0, hcd: 0, pushed: 0,
      hk: 0, hi: -1, holdT: 0, heldBy: -1, esc: 0, can: -1, ex: -1, ex0: 0, ey0: 0, ex1: 0, ey1: 0,
      hook: 0, on: -1, ride: -1, item: '', hit: -1, hitT: 0, s: 0, best: 0, ck: -1,
      deaths: 0, near: 0, kills: 0, throws: 0, traps: 0, lost: 0
    };
  }

  class World {
    constructor(lvl, chars, seed, opt) {
      if (!lvl) return;
      opt = opt || {};
      this.lvl = lvl; this.t = 0; this.g = 1; this.rng = (seed || 1) >>> 0; this.ev = [];
      this.margin = opt.margin || 0; this.win = -1; this.flipCd = 0; this.wind = 0; this.swapBy = -1; this.swapT = 0;
      this.ents = lvl.ents.map(e => Object.assign({}, e));
      for (const e of this.ents) if (e.k === 'station' || e.k === 'osw' || (e.k === 'lever' && e.link >= 0 && this.ents[e.link].k === 'boulder')) e.n0 = e.n1 = G.USES;
      this.on = opt.on !== false; this.onT = 0; this.onBy = -1;
      this.proj = [];
      this.mv = lvl.movers.map(m => { const p = moverPos(m, 0, {}); return { x: p.x, y: p.y, px: p.x, py: p.y, w: m.w, k: 0 }; });
      this.lavaY = this.drainTo = lvl.rise ? lvl.rise.y0 : 1e9; this.drain = 0;
      this.lavaX = lvl.chase ? lvl.chase.x0 : -1e9;
      this.betray = !!opt.betray; this.cp = 0; this.latched = lvl.coop ? lvl.coop.gates.map(() => false) : null;
      this.swapSide = opt.swapSide ? 1 : 0;
      this.players = chars.map((c, i) => { const p = newPlayer(i, c); this.place(p); p.inv = 0.8; return p; });
    }
    clone() {
      const w = new World();
      Object.assign(w, this);
      w.ev = [];
      w.ents = this.ents.map(e => ({ ...e }));
      w.mv = this.mv.map(e => ({ ...e }));
      w.proj = this.proj.map(e => ({ ...e }));
      w.players = this.players.map(e => ({ ...e }));
      if (this.latched) w.latched = this.latched.slice();
      return w;
    }
    rand() { let a = this.rng = (this.rng + 0x6D2B79F5) >>> 0; a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; }
    char(p) { return G.CHARS[p.ci]; }
    emit(e, x, y, o) { this.ev.push(Object.assign({ e, x, y }, o)); }
    place(p) {
      const l = this.lvl, st = l.start, c = this.saved(p), side = (p.i + this.swapSide) & 1; p.w = PW; p.h = PH; p.big = false; p.vx = p.vy = 0;
      if (c) { p.x = c.x + c.w / 2 + (side ? 18 : -18) - PW / 2; p.y = c.y + c.h - PH; p.s = l.progress(cx(p), cy(p), c.s); }
      else { p.x = st.x + (side ? 44 : 0) - PW / 2; p.y = st.y - PH; p.s = l.progress(cx(p), cy(p), 0); }
      p.face = c ? c.dir : l.dir0 || 1;
    }
    // ── 체크포인트: 원격 버튼마다 하나 ──
    saved(p) { return p.ck >= 0 && !(this.lvl.coop && !this.betray) ? this.ents[p.ck] : null; } // 협동 구간에서는 출발점의 합류 대포가 그 일을 한다
    stepCheck(p) {
      if (!p.gr) return; const l = this.lvl, E = this.ents, now = p.ck >= 0 ? E[p.ck].s : -1;
      for (const i of l.checks) {
        const e = E[i]; if (e.s <= now) continue;
        if (!l.gravity && abs(p.y + p.h - e.y - e.h) > 3 * T) continue;
        if (abs(cx(p) - cx(e)) < 44 || (p.s >= e.s && p.s < e.s + 8 * T)) { p.ck = i; if (i !== l.checks[0]) this.emit('check', cx(e), e.y, { i: p.i }); return; }
      }
    }
    left(e, p) { const n = p.i ? e.n1 : e.n0; return n === undefined ? 99 : n; }
    spend(e, i) { if (i >= 0 && e.n0 !== undefined) { if (i) e.n1--; else e.n0--; } }
    // ── ON/OFF 스위치 ──
    bump(o, by) { // o가 스위치에 부딪혔나
      if (!this.lvl.sw.length || this.onT > 0 || this.flipCd > 0) return; let b = null, bd = 40;
      for (const i of this.lvl.sw) { const e = this.ents[i], d = abs(cx(o) - cx(e)); if (hitR(o, e.x - 5, e.y - 5, e.w + 10, e.h + 10) && d < bd) { bd = d; b = e; } }
      if (!b) return; if (by >= 0 && this.left(b, this.players[by]) <= 0) { b.cd = 0.2; this.emit('empty', cx(b), b.y, { i: by }); return; }
      this.spend(b, by); b.cd = 0.2; this.onT = 0.4; this.onBy = by; this.emit('swhit', cx(b), b.y, { i: by, on: !this.on });
    }
    toggle() {
      this.on = !this.on; this.onT = 0; this.flipCd = 0.3; const by = this.onBy;
      for (const q of this.players) { if (by !== q.i) this.credit(q, by); if (this.free(q) && this.solidAt(q.x, q.y, q.w, q.h)) this.unstick(q); }
      for (const e of this.ents) if ((e.k === 'mon' || e.k === 'bomb' || e.k === 'fake' || e.k === 'boulder') && e.st !== 'gone' && e.st !== 'held' && this.solidAt(e.x, e.y, e.w, e.h)) this.unstick(e);
      this.emit('onoff', 0, 0, { on: this.on, i: by });
    }

    // ── 충돌 ──────────────────────────────────────────
    tile(c, r) {
      const l = this.lvl;
      if (c < 0 || c >= l.w) return SOLID;
      if (r < 0 || r >= l.h) return 0;
      const t = l.grid[r * l.w + c];
      return t < ONB ? t : (t === ONB) === this.on ? SOLID : 0;
    }
    solidAt(x, y, w, h) {
      const c0 = Math.floor(x / T), c1 = Math.floor((x + w - 0.01) / T), r0 = Math.floor(y / T), r1 = Math.floor((y + h - 0.01) / T);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (this.tile(c, r) === SOLID) return true;
      const E = this.ents, S = this.lvl.sol;
      for (let k = 0; k < S.length; k++) { const e = E[S[k]]; if (e.on && e.k === 'door' && x < e.x + e.w && x + w > e.x && y < e.y + e.h && y + h > e.y) return true; }
      return false;
    }
    moveX(p, dx) {
      if (!dx) return 0;
      p.x += dx;
      const r0 = Math.floor(p.y / T), r1 = Math.floor((p.y + p.h - 0.01) / T);
      let hit = 0;
      const c = dx > 0 ? Math.floor((p.x + p.w - 0.01) / T) : Math.floor(p.x / T);
      for (let r = r0; r <= r1; r++) if (this.tile(c, r) === SOLID) { p.x = dx > 0 ? c * T - p.w : (c + 1) * T; hit = sign(dx); break; }
      const E = this.ents, S = this.lvl.sol;
      for (let k = 0; k < S.length; k++) {
        const e = E[S[k]];
        if (e.on && e.k === 'door' && hitR(p, e.x, e.y, e.w, e.h)) { p.x = dx > 0 ? e.x - p.w : e.x + e.w; hit = sign(dx); }
      }
      return hit;
    }
    // 반환: 0 없음, 1 바닥에 닿음(중력 방향), 2 머리 부딪힘
    moveY(p, dy) {
      const g = this.g, prevT = p.y, prevB = p.y + p.h;
      p.on = -1; p.ride = -1;
      p.y += dy;
      const dn = dy > 0 || (dy === 0 && g > 0);
      const c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + p.w - 0.01) / T);
      let res = 0;
      const r = dn ? Math.floor((p.y + p.h - 0.01) / T) : Math.floor(p.y / T);
      for (let c = c0; c <= c1; c++) {
        const t = this.tile(c, r);
        if (t === SOLID || (t === ONEWAY && g > 0 && dn && prevB <= r * T + 0.02) || (t === ONEWAY && g < 0 && !dn && prevT >= (r + 1) * T - 0.02)) {
          p.y = dn ? r * T - p.h : (r + 1) * T; res = (dn === g > 0) ? 1 : 2; break;
        }
      }
      const E = this.ents, S = this.lvl.sol;
      for (let k = 0; k < S.length; k++) {
        const e = E[S[k]];
        // 문만 완전히 막히고, 다리·부서지는 발판은 디딜 때만 막힌다
        if (e.on && hitR(p, e.x, e.y, e.w, e.h) && (e.k === 'door' || (dn === g > 0 && (dn ? prevB <= e.y + 0.02 : prevT >= e.y + e.h - 0.02)))) {
          p.y = dn ? e.y - p.h : e.y + e.h; res = (dn === g > 0) ? 1 : 2; p.on = S[k];
        }
      }
      if (g > 0 && dn) for (let k = 0; k < this.mv.length; k++) {
        const m = this.mv[k];
        if (p.x < m.x + m.w && p.x + p.w > m.x && prevB <= max(m.y, m.py) + 3 && p.y + p.h >= m.y) { p.y = m.y - p.h; res = 1; p.ride = k; }
      }
      return res;
    }
    carry(p) {
      if (p.ride < 0) return;
      const m = this.mv[p.ride];
      if (m.x !== m.px) this.moveX(p, m.x - m.px);
      p.y += m.y - m.py;
    }
    // 몸이 벽에 끼었으면 가장 가까운 빈자리로
    unstick(p) {
      if (!this.solidAt(p.x, p.y, p.w, p.h)) return true;
      const x = p.x, y = p.y;
      for (let d = 4; d <= 72; d += 4) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]])
        if (!this.solidAt(x + a * d, y + b * d, p.w, p.h)) { p.x = x + a * d; p.y = y + b * d; return true; }
      return false;
    }

    // ── 상태 변화 ─────────────────────────────────────
    other(p) { return this.players[1 - p.i]; }
    credit(q, by) { if (by >= 0 && by !== q.i) { q.hit = by; q.hitT = 4; } }
    free(p) { return !(p.dead > 0) && p.heldBy < 0 && p.can < 0 && p.ex < 0; }
    dropHold(p) {
      if (p.hk === 1) { const q = this.players[p.hi]; q.heldBy = -1; q.esc = 0; this.settle(q, p); }
      if (p.hk === 2) { const e = this.ents[p.hi]; e.st = e.k === 'mon' ? 'fly' : 'fly'; e.by = p.i; e.vx = 0; e.vy = 0; }
      p.hk = 0; p.hi = -1;
    }
    settle(q, p) {
      if (this.solidAt(q.x, q.y, q.w, q.h)) { q.x = p.x + (p.w - q.w) / 2; q.y = this.g > 0 ? p.y + p.h - q.h : p.y; }
      this.unstick(q);
    }
    kill(p, why, by) {
      if (p.dead > 0 || p.inv > 0 || p.ex >= 0 || this.win >= 0) return false;
      if (p.shield > 0 && why !== 'void') {
        p.shield = 0; p.inv = 1; this.emit('shieldpop', cx(p), cy(p), { i: p.i });
        if (p.heldBy >= 0) this.escape(p);
        p.vy = -560 * this.g; p.hop = false; p.gr = false; return false;
      }
      if (by === undefined || by < 0) by = p.heldBy >= 0 ? p.heldBy : p.hitT > 0 ? p.hit : -1;
      if (p.heldBy >= 0) { const h = this.players[p.heldBy]; h.hk = 0; h.hi = -1; p.heldBy = -1; }
      if (p.can >= 0) { this.ents[p.can].load = -1; p.can = -1; }
      this.dropHold(p);
      const left = this.lvl.len - p.s, near = left < this.lvl.len * NEAR_GOAL && p.s > this.lvl.len * 0.5, sv = this.saved(p), lose = max(0, p.s - (sv ? sv.s : 0));
      p.deaths++; p.lost += lose; if (near) p.near++;
      if (by >= 0 && by !== p.i) this.players[by].kills++;
      this.emit('die', cx(p), cy(p), { i: p.i, why, by, near, left, lose, ck: !!sv && p.ck !== this.lvl.checks[0] });
      p.dead = 0.8; p.vx = p.vy = 0; p.item = ''; p.giant = p.rev = p.frozen = p.stun = p.tumble = p.shot = p.phase = p.dash = p.hook = p.buf = 0;
      if (this.char(p).boom) this.boom(cx(p), cy(p), 96, p.i);
      return true;
    }
    respawn(p) {
      p.dead = 0; this.place(p); p.inv = 1.5; p.gr = false; p.coy = 0; p.hitT = 0; p.imm = 0; p.on = p.ride = -1; p.cd = 0; p.hcd = 0; p.shield = 0;
      this.emit('spawn', cx(p), cy(p), { i: p.i });
      const l = this.lvl;
      if (l.rise) { // 살아난 자리와 상대 중 아래쪽 사람 밑까지만 빠진다
        const q = this.other(p), low = max(p.y + p.h, q && !(q.dead > 0) ? q.y + q.h : -1e9); this.drainTo = min(l.rise.y0, low + l.rise.y0 - l.start.y); if (this.lavaY < this.drainTo) this.drain = 1;
      }
      if (l.chase) {
        if (this.betray) this.lavaX = min(this.lavaX, max(l.chase.x0, p.x - 620));
        else { const q = this.rejoin(p); this.lavaX = min(this.lavaX, q.x - 620); }
      }
    }
    escape(p) {
      const h = this.players[p.heldBy]; if (!h) return;
      p.heldBy = -1; p.esc = 0; h.hk = 0; h.hi = -1; this.settle(p, h);
      p.vy = -430 * this.g; p.vx = -h.face * 150; p.hop = false; p.gr = false; p.imm = 1; h.stun = max(h.stun, 0.32); h.hcd = 0.6;
      this.emit('escape', cx(p), cy(p), { i: p.i });
    }
    knock(p, vx, vy, t, by) {
      if (!this.free(p) || p.inv > 0 || p.phase > 0) return false;
      if (p.shield > 0 && by !== p.i) { p.shield = 0; this.emit('shieldpop', cx(p), cy(p), { i: p.i }); return false; }
      this.dropHold(p);
      p.vx = vx; p.vy = vy; p.tumble = t; p.hop = false; p.gr = false; p.coy = 0; p.dash = 0; this.credit(p, by); return true;
    }
    boom(x, y, r, by) {
      this.emit('boom', x, y, { r });
      for (const p of this.players) {
        const dx = max(p.x - x, 0, x - p.x - p.w), dy = max(p.y - y, 0, y - p.y - p.h);
        if (dx * dx + dy * dy < r * r && p.phase <= 0 && p.can < 0) this.kill(p, 'bomb', by);
      }
      for (const e of this.ents) {
        if (e.k === 'mon' && e.st !== 'gone' && Math.hypot(cx(e) - x, cy(e) - y) < r) { if (e.st === 'held') { const h = this.players[e.by]; h.hk = 0; h.hi = -1; } e.st = 'gone'; e.t = 6; this.emit('puff', cx(e), cy(e)); }
        else if (e.k === 'bomb' && e.st === 'fly' && e.t > 0.12 && Math.hypot(cx(e) - x, cy(e) - y) < r) e.t = 0.1;
        else if (e.k === 'fake' && Math.hypot(cx(e) - x, cy(e) - y) < r && e.st === 'on') { e.st = 'lit'; e.t = 0.12; }
      }
    }

    // ── 원격 방해 ─────────────────────────────────────
    ready(e) { return TRAPS[e.k] && e.st === 'idle' && !(e.cd > 0); }
    // 상대 앞 13칸 안에 쓸 함정이 있으면 그 번호, 없으면 -1 (그때는 하늘에서 바위를 떨어뜨린다)
    pickTrap(p) {
      const q = this.other(p); if (!q || q.dead > 0 || q.ex >= 0) return -1;
      let bi = -1, bv = 1e9; const E = this.ents;
      for (const i of this.lvl.traps) {
        const e = E[i]; if (!this.ready(e)) continue;
        const d = e.s - q.s; if (d < -50 || d > 13 * T) continue; // 너무 멀면 방해가 안 된다
        const v = abs(d - 110); if (v < bv) { bv = v; bi = i; }
      }
      return bi;
    }
    skySpot(p) { // 상대가 0.9초 뒤쯤 있을 자리의 머리 위
      const q = this.other(p); if (!q || q.dead > 0 || q.ex >= 0) return null;
      const l = this.lvl, R = l.route, s = min(l.len - 40, q.s + (abs(q.vx) > 60 ? 175 : 50)); let i = 1; while (i < R.length - 1 && R[i].s < s) i++;
      const a = R[i - 1], b = R[i], k = (s - a.s) / (b.s - a.s || 1), x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, g = this.g;
      let yy = y; for (let h = 0; h < (l.gravity ? 2 : 6); h++) { if (this.solidAt(x - 24, yy - T * g - 24, 48, 48)) break; yy -= T * g; }
      return { x, y: yy, dir: sign(a.x - b.x) || 1 };
    }
    skyRock(p) {
      const o = this.skySpot(p); if (!o) return false;
      const e = { k: 'boulder', x: o.x - 24, y: o.y - 24, w: 48, h: 48, vx: 0, vy: 0, st: 'warn', t: 0.6, cd: 0, by: p.i, s: 0, on: false, hx: o.x - 24, hy: o.y - 24, dir: o.dir, auto: false, land: 0, sky: true };
      const k = this.ents.findIndex(b => b.sky && b.st === 'gone'); if (k < 0) this.ents.push(e); else this.ents[k] = e;
      this.unstick(e); p.traps++; this.emit('warn', o.x, o.y, { by: p.i, k: 'sky' }); return true;
    }
    fire(i, by, fast) {
      const e = this.ents[i]; if (!e || !this.ready(e)) return false;
      e.st = 'warn'; e.t = fast ? 0.3 : 0.5; e.by = by; if (by >= 0) this.players[by].traps++;
      this.emit('warn', e.x + (e.w || 0) / 2, e.y, { by, k: e.k }); return true;
    }

    // ── 손: 잡기 / 던지기 / 레버 ──────────────────────
    canGrab(p, q) { return q && q !== p && this.free(q) && q.inv <= 0 && q.imm <= 0 && q.phase <= 0 && !q.big && q.dash <= 0; }
    near(p, e, r) { return abs(cx(p) - (e.x + (e.w || 0) / 2)) < r && abs(cy(p) - (e.y + (e.h || 0) / 2)) < r + 6; }
    // 지금 손 키를 누르면 뭐가 되는지 (화면 안내에도 쓴다)
    handTarget(p) {
      const q = this.other(p), reach = p.big ? 44 : 30;
      const bx = p.face > 0 ? p.x + p.w * 0.4 : p.x + p.w * 0.6 - reach - p.w * 0;
      if (q && this.canGrab(p, q) && hitR(q, bx, p.y - 10, reach, p.h + 20)) return { t: 'p' };
      let best = null, bd = 1e9; const E = this.ents;
      for (let i = 0; i < E.length; i++) {
        const e = E[i]; let t = null, r = 30;
        if (e.k === 'mon' && (e.st === 'walk' || e.st === 'stun')) { t = 'e'; r = 46; if (sign(cx(e) - cx(p)) !== p.face && e.st === 'walk') continue; }
        else if (e.k === 'bspot' && e.t <= 0) t = 'b';
        else if (e.k === 'bomb' && e.st === 'fly') { t = 'e'; r = 34; }
        else if (e.k === 'fake' && e.st === 'on' && e.by === p.i) t = 'e';
        else if ((e.k === 'lever' || e.k === 'station') && e.cd <= 0) { t = 'l'; if (!q && e.k === 'station') continue; }
        else if (e.k === 'gsw' && this.flipCd <= 0) { t = 'g'; r = 34; }
        else if (e.k === 'cannon' && e.load < 0 && e.cd <= 0) { t = 'c'; r = 36; }
        if (t && this.near(p, e, r)) { const no = t === 'l' && this.left(e, p) <= 0, d = abs(cx(p) - e.x - e.w / 2) + abs(cy(p) - e.y - e.h / 2) + (no ? 1000 : 0); if (d < bd) { bd = d; best = { t, i, k: e.k, no }; } }
      }
      return best;
    }
    hand(p) {
      if (p.hk) { this.throwIt(p); return; }
      if (p.hcd > 0) return;
      const h = this.handTarget(p);
      p.hcd = 0.22;
      if (!h) { this.emit('whiff', cx(p) + p.face * 18, cy(p), { i: p.i }); return; }
      if (h.t === 'p') {
        const q = this.other(p);
        if (q.shield > 0) { q.shield = 0; p.stun = 0.4; p.vx = -p.face * 260; this.emit('shieldpop', cx(q), cy(q), { i: q.i }); return; }
        this.dropHold(q); p.hk = 1; p.hi = q.i; p.holdT = 0; q.heldBy = p.i; q.esc = 0; q.vx = q.vy = 0; q.tumble = q.stun = q.hook = 0; q.ride = -1; this.credit(q, p.i);
        this.emit('grab', cx(q), cy(q), { i: p.i }); return;
      }
      const e = this.ents[h.i];
      if (h.t === 'b') {
        e.t = 5; let k = this.ents.findIndex(b => b.k === 'bomb' && b.st === 'gone');
        const b = { k: 'bomb', x: p.x, y: p.y, w: 20, h: 20, vx: 0, vy: 0, st: 'held', t: 2.6, by: p.i, s: 0 };
        if (k < 0) k = this.ents.push(b) - 1; else this.ents[k] = b;
        p.hk = 2; p.hi = k; this.emit('fuse', cx(p), p.y, { i: p.i });
      } else if (h.t === 'e') { e.st = 'held'; e.by = p.i; p.hk = 2; p.hi = h.i; this.emit('grab', cx(e), cy(e), { i: p.i }); }
      else if (h.no) this.emit('empty', cx(e), e.y, { i: p.i });
      else if (h.t === 'l') {
        const tr = e.k === 'lever' ? e.link : this.pickTrap(p);
        if (tr >= 0 ? this.fire(tr, p.i, e.k === 'lever') : e.k === 'station' && this.skyRock(p)) { this.spend(e, p.i); e.cd = e.k === 'lever' ? 2.2 : 3.2; this.emit('lever', cx(e), cy(e), { i: p.i, k: e.k }); }
        else this.emit('nope', cx(e), e.y, { i: p.i });
      } else if (h.t === 'g') this.flip(p.i, e);
      else if (h.t === 'c') { this.loadCannon(e, h.i, p, 0); }
    }
    flip(by, e) {
      this.g = -this.g; this.flipCd = 1.2;
      for (const q of this.players) { q.gr = false; q.coy = 0; q.hop = false; q.on = q.ride = -1; if (by !== q.i) this.credit(q, by); }
      this.emit('flip', cx(e), cy(e), { by });
    }
    loadCannon(e, i, p, mode) {
      this.dropHold(p); p.can = i; p.vx = p.vy = 0; p.tumble = p.stun = p.shot = p.hook = 0; e.load = p.i; e.mode = mode; e.t = 0.6;
      this.emit('load', cx(e), cy(e), { i: p.i });
    }
    throwIt(p) {
      const c = this.char(p), g = this.g, up = p.pj, pow = c.thr * (p.big ? 1.25 : 1);
      if (p.hk === 1) {
        const q = this.players[p.hi]; q.heldBy = -1; q.esc = 0; this.settle(q, p);
        const kb = 1 + (this.char(q).kb - 1) * 0.5;
        q.vx = (up ? 170 : 560 * pow) * p.face * kb + p.vx * 0.35;
        q.vy = (up ? -780 * Math.sqrt(pow) : -330) * g;
        q.tumble = 0.55; q.imm = 0.9; q.hop = false; q.gr = false; q.coy = 0; this.credit(q, p.i); p.throws++;
        this.emit('throw', cx(q), cy(q), { i: p.i, big: pow > 1.2 });
      } else {
        const e = this.ents[p.hi], pw = 0.6 + 0.4 * c.thr;
        e.vx = (up ? 120 : e.k === 'fake' ? 60 : 540 * pw) * p.face + p.vx * 0.35; e.vy = (up ? -760 : e.k === 'fake' ? -80 : -260) * g; e.by = p.i;
        e.st = 'fly'; if (e.k === 'mon') e.t = 0; if (e.k === 'fake') { e.st = 'on'; e.arm = 1; }
        e.x = p.x + (p.w - e.w) / 2 + p.face * 4;
        if (this.solidAt(e.x, e.y, e.w, e.h)) { e.x = p.x; e.y = p.y; }
        this.emit('throw', cx(e), cy(e), { i: p.i });
      }
      p.hk = 0; p.hi = -1; p.hcd = 0.3;
    }

    // ── 기술 / 아이템 ─────────────────────────────────
    special(p) {
      if (p.item) { this.useItem(p); return; }
      const c = this.char(p); if (!c.skill || p.cd > 0) return;
      if (c.skill === 'dash') { if (p.hk) return; p.dash = 0.15; p.vy = 0; p.cd = c.cd; this.emit('dash', cx(p), cy(p), { i: p.i }); }
      else if (c.skill === 'phase') { p.phase = 1; p.cd = c.cd; this.emit('phase', cx(p), cy(p), { i: p.i }); }
      else if (c.skill === 'pull') {
        const q = this.other(p); p.cd = c.cd; this.emit('pull', cx(p), cy(p), { i: p.i });
        const pull = (o, r) => { const dx = cx(p) - cx(o), dy = cy(p) - cy(o), d = Math.hypot(dx, dy) || 1; return d < r ? [dx / d, dy / d, d] : null; };
        if (q) { const v = pull(q, 320); if (v) { const k = 380 + v[2] * 1.2; this.knock(q, v[0] * k * this.char(q).kb, v[1] * k * 0.7 - 160 * this.g, 0.3, p.i); } }
        for (const e of this.ents) if (e.k === 'bomb' && e.st === 'fly' || e.k === 'mon' && e.st !== 'gone' && e.st !== 'held') { const v = pull(e, 320); if (v) { e.vx = v[0] * 420; e.vy = v[1] * 420 - 200 * this.g; e.by = p.i; if (e.k === 'mon') { e.st = 'fly'; e.t = 0; } } }
      }
    }
    useItem(p) {
      const q = this.other(p), it = p.item, d = q ? Math.hypot(cx(q) - cx(p), cy(q) - cy(p)) : 1e9;
      if ((it === 'hook' || it === 'ice') && (d > 560 || !this.free(q) || q.inv > 0)) { this.emit('far', cx(p), p.y, { i: p.i }); return; }
      if ((it === 'swap' || it === 'rev') && (!q || q.dead > 0 || q.ex >= 0 || (it === 'swap' && (this.swapBy >= 0 || !this.free(q) || !this.free(p))))) { this.emit('far', cx(p), p.y, { i: p.i }); return; }
      if (it === 'fake' && p.hk) return;
      p.item = '';
      this.emit('use', cx(p), cy(p), { i: p.i, it });
      if (it === 'hook' || it === 'ice') {
        const v = it === 'hook' ? 980 : 760, dx = cx(q) + q.vx * d / v * 0.6 - cx(p), dy = cy(q) - cy(p), m = Math.hypot(dx, dy) || 1;
        this.proj.push({ k: it, x: cx(p), y: cy(p), vx: dx / m * v, vy: dy / m * v, by: p.i, t: 0.75 }); p.face = sign(dx) || p.face;
      } else if (it === 'swap') { this.swapBy = p.i; this.swapT = 0.8; }
      else if (it === 'giant') p.giant = 6;
      else if (it === 'shield') p.shield = 10;
      else if (it === 'rev') { if (q.shield > 0) { q.shield = 0; this.emit('shieldpop', cx(q), cy(q), { i: q.i }); } else { q.rev = 5; this.emit('rev', cx(q), cy(q), { i: q.i }); } }
      else if (it === 'fake') this.ents.push({ k: 'fake', x: cx(p) - 13 - p.face * 26, y: this.g > 0 ? p.y + p.h - 26 : p.y, w: 26, h: 26, vx: 0, vy: 0, st: 'on', by: p.i, arm: 0.9, t: 0, s: 0 }), this.unstick(this.ents[this.ents.length - 1]);
    }
    roll(p) {
      const q = this.other(p), d = q ? (q.s - p.s) / this.lvl.len : 0, b = max(0, d), a = max(0, -d);
      const w = { hook: 2.4 + 2 * b, swap: d > 0.06 ? 0.8 + 6 * b : 0, ice: 2.2 + 2 * b, giant: 1.5 + 4 * b, shield: 2.4 + a, fake: 2 + 5 * a, rev: 1.6 + 3 * b };
      if (a > 0.12) { w.hook *= 0.5; w.ice *= 0.5; w.giant *= 0.4; w.rev *= 0.5; }
      let sum = 0; for (const k in w) sum += w[k];
      let r = this.rand() * sum; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'shield';
    }
    setBig(p, on) {
      const w = on ? GW : PW, h = on ? GH : PH, o = { x: p.x, y: p.y, w: p.w, h: p.h };
      const nx = p.x + (p.w - w) / 2, ny = this.g > 0 ? p.y + p.h - h : p.y;
      for (const dx of [0, 4, -4, 8, -8]) if (!this.solidAt(nx + dx, ny, w, h)) { p.x = nx + dx; p.y = ny; p.w = w; p.h = h; p.big = on; return; }
      if (!on) { p.w = w; p.h = h; p.big = false; this.unstick(p); } else Object.assign(p, o);
    }

    // ── 플레이어 한 틱 ────────────────────────────────
    stepPlayer(p, I) {
      const c = this.char(p), g = this.g, lvl = this.lvl;
      const eL = I.l && !p.pl, eR = I.r && !p.pr, eJ = I.j && !p.pj, eH = I.h && !p.ph, eS = I.s && !p.ps, relJ = !I.j && p.pj; void relJ;
      p.pl = I.l; p.pr = I.r; p.pj = I.j; p.ph = I.h; p.ps = I.s;
      const mash = eL + eR + eJ + eH + eS;
      for (const k of ['inv', 'stun', 'tumble', 'shot', 'rev', 'shield', 'phase', 'dash', 'cd', 'imm', 'hcd', 'buf', 'coy', 'lock', 'hitT', 'pushed', 'hook']) if (p[k] > 0) p[k] = max(0, p[k] - DT);
      if (p.dead > 0) { p.dead -= DT; if (p.dead <= 0) this.respawn(p); return; }
      if (p.giant > 0) { p.giant -= DT; if (!p.big) this.setBig(p, true); if (p.giant <= 0) { p.giant = 0; this.setBig(p, false); } }
      if (p.ex >= 0) {
        p.ex += DT / 1.5; const k = min(1, p.ex);
        p.x = p.ex0 + (p.ex1 - p.ex0) * k; p.y = p.ey0 + (p.ey1 - p.ey0) * k - Math.sin(k * Math.PI) * 300; p.vx = p.vy = 0;
        if (k >= 1) { p.ex = -1; p.inv = 1.2; p.gr = false; this.emit('land', cx(p), p.y + p.h, { i: p.i }); }
        return;
      }
      if (p.can >= 0) return;
      if (p.heldBy >= 0) {
        if (eS && c.skill === 'phase' && p.cd <= 0) { p.phase = 1; p.cd = c.cd; this.emit('phase', cx(p), cy(p), { i: p.i }); this.escape(p); return; }
        p.esc += mash * c.esc / 12 + DT * 0.2 * c.esc;
        if (mash) this.emit('mash', cx(p), cy(p), { i: p.i });
        if (p.esc >= 1) this.escape(p);
        return;
      }
      if (p.hk) p.holdT += DT;
      if (p.frozen > 0) { p.frozen -= DT + mash * 0.07; if (p.frozen <= 0) { p.frozen = 0; p.imm = max(p.imm, 0.5); this.emit('thaw', cx(p), cy(p), { i: p.i }); } }

      const dir = (I.r - I.l) * (p.rev > 0 ? -1 : 1), able = p.stun <= 0 && p.tumble <= 0 && p.frozen <= 0;
      const ctrl = able && p.dash <= 0 && p.lock <= 0;
      if (ctrl && dir) p.face = dir;
      if (eJ) p.buf = 0.11;
      if (able) { if (eH) this.hand(p); if (eS) this.special(p); if (p.can >= 0) return; }

      this.carry(p);
      if (p.gr) { p.coy = 0.09; p.dj = 1; p.clT = 0; p.wj = 0; }
      const mx = c.run * (p.hk ? (p.hk === 1 ? 0.8 : 0.95) : 1);
      let tgt = (ctrl ? dir : 0) * mx + (lvl.wind && !(p.inv > 0) ? this.wind * (p.gr ? 45 : 75) : 0), acc;
      const ice = lvl.ice;
      if (p.frozen > 0) { acc = p.gr ? 160 : 60; tgt = 0; }
      else if (p.tumble > 0 || p.stun > 0) acc = p.gr ? 1300 : 70;
      else if (p.gr) acc = dir && ctrl ? (ice ? 820 : 2700) : ice ? 260 : p.pushed > 0 ? 800 : 2900;
      else acc = dir && ctrl ? 1850 : 620;
      if (able && sign(p.vx) === sign(tgt) && abs(p.vx) > abs(tgt)) acc = p.gr ? (ice ? 200 : 1100) : 320;
      if (p.lock <= 0) p.vx = appr(p.vx, tgt, acc * DT);

      // 도마뱀 벽 붙기
      let wall = 0;
      if (c.wall && !p.gr && able && dir && p.dash <= 0 && this.solidAt(p.x + dir * 2, p.y + 4, p.w, p.h - 8)) wall = dir;
      p.wl = wall && p.vy * g >= 0 ? wall : 0;
      if (p.buf > 0 && able) {
        if (p.coy > 0) {
          p.vy = -c.jump * g * (p.hk === 1 ? 0.92 : 1) * (p.big ? 1.06 : 1); p.coy = 0; p.buf = 0; p.gr = false; p.hop = true; p.ride = -1; p.on = -1;
          this.emit('jump', cx(p), g > 0 ? p.y + p.h : p.y, { i: p.i });
        } else if (wall && p.wj < 3) {
          p.vy = -640 * g; p.vx = -wall * 250; p.lock = 0.13; p.buf = 0; p.hop = true; p.wj++; p.clT = 0; p.face = -wall; this.emit('wjump', cx(p), cy(p), { i: p.i });
        } else if (c.dbl && p.dj > 0 && !(p.hk === 1)) {
          p.vy = -c.dbl * g; p.dj = 0; p.buf = 0; p.hop = true; this.emit('djump', cx(p), cy(p), { i: p.i });
        }
      }
      const up = p.vy * g < 0;
      p.vy += (up ? (p.hop && !I.j ? GRAV_CUT : GRAV_UP) : GRAV_DN) * g * DT;
      if (!up) p.hop = false;
      if (p.vy * g > FALL) p.vy = FALL * g;
      if (p.wl) { if (p.clT < 1.4) { p.clT += DT; p.vy = 0; } else p.vy = 80 * g; }
      if (p.dash > 0) { p.vx = p.face * 640; p.vy = 0; }
      if (p.hook > 0) this.reel(p);

      const vx0 = p.vx, wasG = p.gr, vy0 = p.vy;
      const hx = this.moveX(p, p.vx * DT);
      if (hx) { if (p.tumble > 0 && abs(vx0) > 380) { p.vx = -vx0 * 0.35; p.shot = 0; this.emit('slam', cx(p) + hx * 12, cy(p), { i: p.i }); } else p.vx = 0; }
      const ly = this.moveY(p, p.vy * DT);
      if (ly === 2 || (p.tumble > 0 && (hx || ly))) this.bump(p, p.tumble > 0 && p.hitT > 0 ? p.hit : p.i); // 머리로 받거나, 던져져서 부딪히거나
      if (ly === 1) {
        if (!wasG) this.emit('land', cx(p), g > 0 ? p.y + p.h : p.y, { i: p.i, v: abs(vy0) });
        p.gr = true; p.vy = 0; p.hop = false; if (p.shot > 0) { p.shot = 0; p.tumble = min(p.tumble, 0.15); }
        if (p.on >= 0) { const e = this.ents[p.on]; if (e.k === 'crumble' && e.st === 'idle') { e.st = 'warn'; e.t = 0.42; this.emit('crack', e.x + 16, e.y); } }
      } else { p.gr = false; if (ly === 2) { p.vy = 0; p.hop = false; } }
      if (p.gr) for (const s of lvl.springs) if (hitR(p, s.x - 13, s.y - 12, 26, 14)) { p.vy = -s.v * g; p.gr = false; p.coy = 0; p.hop = false; p.dj = 1; this.emit('spring', s.x, s.y, { i: p.i }); break; }
    }
    reel(p) {
      const h = this.players[p.hit]; if (!h || h.dead > 0) { p.hook = 0; return; }
      const dx = cx(h) + h.face * 26 - cx(p), dy = cy(h) - cy(p), d = Math.hypot(dx, dy) || 1;
      if (d < 34) { p.hook = 0; p.vx *= 0.2; p.vy *= 0.2; p.tumble = 0.25; return; }
      p.vx = dx / d * 820; p.vy = dy / d * 820; p.tumble = 0.2;
    }

    // ── 두 사람 몸싸움 ────────────────────────────────
    pair() {
      const [a, b] = this.players; if (!b || !this.free(a) || !this.free(b) || a.phase > 0 || b.phase > 0 || a.hook > 0 || b.hook > 0) return;
      if (!hitR(a, b.x, b.y, b.w, b.h)) return;
      const g = this.g, ox = min(a.x + a.w - b.x, b.x + b.w - a.x), oy = min(a.y + a.h - b.y, b.y + b.h - a.y);
      const U = cy(a) * g < cy(b) * g ? a : b, D = U === a ? b : a;
      if (oy < 17 && (U.vy - D.vy) * g > 60 && ox > 3) { // 밟기
        U.y = g > 0 ? D.y - U.h : D.y + D.h; this.unstick(U);
        U.vy = -(U.pj ? 690 : 460) * g; U.hop = U.pj; U.gr = false; U.dj = 1; U.wj = 0;
        if (D.inv <= 0) {
          this.credit(D, U.i);
          if (U.big && !D.big) this.kill(D, 'stomp', U.i);
          else if (D.shield <= 0) { D.stun = max(D.stun, 0.3); D.vy = max(D.vy * g, 200) * g; if (D.hk) this.dropHold(D); }
        }
        this.emit('stomp', cx(D), g > 0 ? D.y : D.y + D.h, { i: U.i }); return;
      }
      const s = sign(cx(b) - cx(a)) || 1, m = p => this.char(p).mass * (p.big ? 3 : 1), ma = m(a), mb = m(b), M = ma + mb;
      const rel = (a.vx - b.vx) * s, da = a.dash > 0, db = b.dash > 0;
      this.moveX(a, -s * ox * mb / M); this.moveX(b, s * ox * ma / M);
      const o2 = min(a.x + a.w - b.x, b.x + b.w - a.x);
      if (o2 > 0.01 && hitR(a, b.x, b.y, b.w, b.h)) { this.moveX(a, -s * o2); if (hitR(a, b.x, b.y, b.w, b.h)) this.moveX(b, s * o2); }
      if (rel <= 0) return;
      if (rel > 330 || da || db || a.big !== b.big) {
        const kick = (p, d, mo, by, soft) => {
          if (p.inv > 0) return; const k = min(620, max(rel, 330)) * mo / M * 1.7 * this.char(p).kb * (soft ? 0.45 : 1);
          if (k > 90) this.knock(p, d * k, -(soft ? 60 : 190) * g, soft ? 0.08 : 0.26, by);
        };
        const av = abs(a.vx), bv = abs(b.vx); a.dash = b.dash = 0;
        kick(b, s, ma, a.i, bv > av && !da || (b.big && !a.big)); kick(a, -s, mb, b.i, av >= bv && !db || (a.big && !b.big));
        this.emit('bump', (cx(a) + cx(b)) / 2, cy(a), {});
      } else {
        const v = (ma * a.vx + mb * b.vx) / M; a.vx = b.vx = v;
        if (a.gr && b.gr) { (abs(a.vx) > 1 && a.pr !== a.pl ? b : a).pushed = 0.06; if (a.pr !== a.pl) b.pushed = 0.06; if (b.pr !== b.pl) a.pushed = 0.06; }
        if (a.pr !== a.pl) this.credit(b, a.i); if (b.pr !== b.pl) this.credit(a, b.i);
      }
    }

    // ── 함정에 닿았나 ─────────────────────────────────
    hazards(p) {
      if (p.dead > 0 || p.ex >= 0 || p.can >= 0) return;
      const l = this.lvl, m = this.margin, x0 = p.x + 4 - m, x1 = p.x + p.w - 4 + m, y0 = p.y + 2 - m, y1 = p.y + p.h - 2 + m;
      if (p.y > l.h * T + 60 || p.y + p.h < -260) { this.kill(p, 'void'); return; }
      if (this.drain <= 0 && l.rise && p.y + p.h > this.lavaY + 8) { this.kill(p, 'lava'); return; }
      if (l.chase && p.x < this.lavaX - 10 && p.x > l.chase.safe) { this.kill(p, 'lava'); return; }
      const c0 = Math.floor(x0 / T), c1 = Math.floor(x1 / T), r0 = Math.floor(y0 / T), r1 = Math.floor(y1 / T);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const t = this.tile(c, r); if (t < SPU) continue;
        const tx = c * T, ty = r * T;
        if (t === LAVA) { if (y1 > ty + 10) { this.kill(p, 'lava'); return; } }
        else if (t === SPU) { if (y1 > ty + 13 && x1 > tx + 4 && x0 < tx + 28) { this.kill(p, 'spike'); return; } }
        else if (t === SPD) { if (y0 < ty + 19 && x1 > tx + 4 && x0 < tx + 28) { this.kill(p, 'spike'); return; } }
      }
      if (p.phase > 0) return;
      for (const o of l.timed) if (x1 > o.x + 4 && x0 < o.x + o.w - 4 && (o.g > 0 ? y1 > o.y - o.h + 6 && y0 < o.y : y0 < o.y + o.h - 6 && y1 > o.y) && timed(o, this.t) === 2) { this.kill(p, o.fire ? 'fire' : 'spike'); return; }
      for (const s of l.saws) {
        sawPos(s, this.t, tmp); const dx = max(x0 - tmp.x, 0, tmp.x - x1), dy = max(y0 - tmp.y, 0, tmp.y - y1), r = s.r - 4;
        if (dx * dx + dy * dy < r * r) { this.kill(p, 'saw'); return; }
      }
    }

    // ── 물건들 ────────────────────────────────────────
    stepEnts() {
      const g = this.g, E = this.ents, P = this.players;
      for (let i = 0; i < E.length; i++) {
        const e = E[i];
        if (e.cd > 0) e.cd -= DT;
        switch (e.k) {
          case 'bridge':
            if (e.st === 'idle') break;
            e.t -= DT;
            if (e.st === 'warn' && e.t <= 0) { e.st = 'off'; e.on = false; e.t = 2.6; for (const p of P) if (p.on === i) this.credit(p, e.by); this.emit('bridge', e.x + e.w / 2, e.y, { by: e.by }); }
            else if (e.st === 'off') {
              for (const p of P) if (p.x < e.x + e.w && p.x + p.w > e.x && p.y + p.h > e.y - 8 && p.y < e.y + 260) this.credit(p, e.by);
              if (e.t <= 0 && !P.some(p => hitR(p, e.x, e.y - 2, e.w, e.h + 4))) { e.st = 'idle'; e.on = true; e.cd = 1; }
            }
            break;
          case 'crumble':
            if (e.st === 'idle') break;
            e.t -= DT;
            if (e.st === 'warn' && e.t <= 0) { e.st = 'off'; e.on = false; e.t = 2.2; this.emit('puff', e.x + 16, e.y + 8); }
            else if (e.st === 'off' && e.t <= 0 && !P.some(p => hitR(p, e.x, e.y, e.w, e.h))) { e.st = 'idle'; e.on = true; }
            break;
          case 'pop':
            if (e.st === 'idle') break;
            e.t -= DT;
            if (e.st === 'warn' && e.t <= 0) { e.st = 'up'; e.t = 1; this.emit('spikeup', e.x + e.w / 2, e.y); }
            else if (e.st === 'up') { if (e.t <= 0) { e.st = 'idle'; e.cd = 1; } for (const p of P) if (p.phase <= 0 && p.x + p.w > e.x + 3 && p.x < e.x + e.w - 3 && (e.g > 0 ? p.y + p.h > e.y - 20 && p.y < e.y : p.y < e.y + 20 && p.y + p.h > e.y)) this.kill(p, 'spike', e.by); }
            break;
          case 'boulder': this.stepBoulder(e, P, g); break;
          case 'mon': this.stepMon(e, i, P, g); break;
          case 'bspot': if (e.t > 0) e.t -= DT; break;
          case 'bomb':
            if (e.st === 'gone') break;
            e.t -= DT;
            if (e.st === 'held') { const h = P[e.by]; e.x = cx(h) - e.w / 2; e.y = g > 0 ? h.y - e.h : h.y + h.h; }
            else {
              this.phys(e, 0.45);
              for (const p of P) if ((p.i !== e.by || e.t < 1.9) && this.free(p) && p.phase <= 0 && Math.hypot(e.vx, e.vy) > 200 && hitR(p, e.x, e.y, e.w, e.h)) e.t = 0;
            }
            if (e.t <= 0) { if (e.st === 'held') { const h = P[e.by]; h.hk = 0; h.hi = -1; } e.st = 'gone'; this.boom(cx(e), cy(e), 80, e.by); }
            break;
          case 'fake':
            if (e.st === 'gone') break;
            if (e.arm > 0) e.arm -= DT;
            if (e.st === 'held') { const h = P[e.by]; e.x = cx(h) - 13; e.y = g > 0 ? h.y - e.h : h.y + h.h; break; }
            this.phys(e, 0);
            if (e.st === 'lit') { e.t -= DT; if (e.t <= 0) { e.st = 'gone'; this.boom(cx(e), cy(e), 78, e.by); } }
            else if (e.arm <= 0) for (const p of P) if (this.free(p) && p.phase <= 0 && hitR(p, e.x, e.y, e.w, e.h)) { e.st = 'lit'; e.t = 0.16; this.emit('trick', cx(e), e.y, { i: p.i }); break; }
            if (e.y > this.lvl.h * T + 100) e.st = 'gone';
            break;
          case 'box':
            if (e.t > 0) { e.t -= DT; break; }
            for (const p of P) if (this.free(p) && !p.item && hitR(p, e.x - 2, e.y - 2, e.w + 4, e.h + 4)) { p.item = this.roll(p); e.t = 8; this.emit('box', cx(e), cy(e), { i: p.i, it: p.item }); break; }
            break;
          case 'cannon':
            if (e.load >= 0) {
              const p = P[e.load]; p.x = cx(e) - p.w / 2; p.y = cy(e) - p.h / 2; p.vx = p.vy = 0; e.t -= DT;
              if (e.t <= 0) {
                e.load = -1; e.cd = 0.8; p.can = -1; const f = e.mode ? -e.dir : e.dir;
                p.vx = f * (e.mode ? 900 : e.vx); p.vy = -(e.mode ? 420 : e.vy) * g; p.tumble = 0.7; p.shot = 1.2; p.gr = false; p.imm = 0.8; p.face = f; this.unstick(p);
                this.emit('cannon', cx(e), cy(e), { i: p.i, f });
              }
            } else if (e.cd <= 0) for (const p of P) if (this.free(p) && p.tumble > 0 && p.phase <= 0 && hitR(p, e.x - 4, e.y - 6, e.w + 8, e.h + 6)) { this.loadCannon(e, i, p, p.hitT > 0 ? 1 : 0); break; }
            break;
          case 'express':
            if (this.betray) break;
            for (const p of P) if (this.free(p) && p.ex < 0 && hitR(p, e.x, e.y, e.w, e.h)) {
              const q = this.rejoin(p); this.dropHold(p); p.ex = 0; p.ex0 = p.x; p.ey0 = p.y; p.ex1 = q.x - p.w / 2; p.ey1 = q.y - p.h; this.emit('cannon', cx(e), cy(e), { i: p.i, f: 1 }); }
            break;
        }
      }
    }
    phys(e, bounce) {
      const g = this.g; e.vy += GRAV_UP * g * DT; if (abs(e.vy) > 900) e.vy = 900 * sign(e.vy);
      const v = Math.hypot(e.vx, e.vy), hx = this.moveX(e, e.vx * DT); if (hx) e.vx *= -(bounce || 0.2);
      const r = this.moveY(e, e.vy * DT); if ((hx || r) && v > 150) this.bump(e, e.by);
      if (r) { e.vy = abs(e.vy) > 160 ? -e.vy * bounce : 0; if (r === 1) e.vx = appr(e.vx, 0, 700 * DT); }
      return r;
    }
    stepBoulder(e, P, g) {
      if (e.st === 'idle') {
        if (e.auto) for (const p of P) if (this.free(p) && p.inv <= 0 && abs(cx(p) - cx(e)) < 74 && p.y > e.y && p.y - e.y < 330) { e.st = 'warn'; e.t = 0.4; e.by = -1; break; }
        return;
      }
      e.t -= DT;
      if (e.st === 'warn') { if (e.t <= 0) { e.st = 'roll'; e.t = 3.4; e.vx = 0; e.vy = 40 * g; e.land = 0; this.emit('rock', cx(e), cy(e)); } return; }
      if (e.st === 'gone') { if (e.t <= 0 && !e.sky) { e.st = 'idle'; e.x = e.hx; e.y = e.hy; e.cd = 0.5; e.by = -1; } return; }
      e.vy += GRAV_DN * g * DT; if (abs(e.vy) > 820) e.vy = 820 * sign(e.vy);
      if (this.moveX(e, e.vx * DT)) { e.vx = 0; if (e.t > 0.5) e.t = 0.5; }
      const r = this.moveY(e, e.vy * DT);
      if (r === 1) { if (!e.land) { e.land = 1; this.emit('quake', cx(e), cy(e)); } e.vy = 0; e.vx = appr(e.vx, e.dir * 250, 900 * DT); }
      const spd = Math.hypot(e.vx, e.vy);
      for (const p of P) if (this.free(p) && p.phase <= 0 && spd > 60 && hitR(p, e.x + 5, e.y + 5, e.w - 10, e.h - 10)) this.kill(p, 'rock', e.by);
      for (const q of this.ents) if (q.k === 'mon' && (q.st === 'walk' || q.st === 'stun') && hitR(q, e.x, e.y, e.w, e.h)) { q.st = 'gone'; q.t = 6; this.emit('puff', cx(q), cy(q)); }
      if (e.t <= 0 || e.y > this.lvl.h * T + 80 || e.y < -200) { if (e.y < this.lvl.h * T) this.emit('puff', cx(e), cy(e), { big: 1 }); e.st = 'gone'; e.t = 3; e.x = e.hx; e.y = e.hy; }
    }
    stepMon(e, i, P, g) {
      if (e.st === 'gone') { e.t -= DT; if (e.t <= 0) { e.st = 'walk'; e.x = e.hx; e.y = e.hy; e.vx = e.vy = 0; this.emit('puff', cx(e), cy(e)); } return; }
      if (e.st === 'held') { const h = P[e.by]; e.x = cx(h) - e.w / 2; e.y = g > 0 ? h.y - e.h : h.y + h.h; return; }
      if (e.st === 'fly') {
        e.t += DT; const r = this.phys(e, 0.2);
        for (const p of P) if ((p.i !== e.by || e.t > 0.5) && this.free(p) && p.phase <= 0 && e.t < 3 && hitR(p, e.x, e.y, e.w, e.h)) { this.kill(p, 'mon', e.by === p.i ? -1 : e.by); e.vx *= -0.4; e.vy = -250 * g; }
        if (r === 1 && e.t > 0.15 && abs(e.vx) < 60) { e.st = 'stun'; e.t = 1.2; }
        this.monHaz(e); return;
      }
      if (e.st === 'stun') { e.t -= DT; this.phys(e, 0); if (e.t <= 0) { e.st = 'walk'; e.hx2 = e.x; } this.monHaz(e); return; }
      // 걷기
      e.vy += GRAV_UP * g * DT; const c = e.dir > 0 ? Math.floor((e.x + e.w + 2) / T) : Math.floor((e.x - 2) / T);
      const fr = g > 0 ? Math.floor((e.y + e.h + 6) / T) : Math.floor((e.y - 6) / T), br = Math.floor(cy(e) / T);
      if (e.gr) { const f = this.tile(c, fr); if (!(f === SOLID || f === ONEWAY) || this.tile(c, br) >= SPU || abs(e.x + e.dir * 2 - e.hx) > e.range && sign(e.x - e.hx) === e.dir) e.dir = -e.dir; }
      if (this.moveX(e, e.dir * 58 * DT)) e.dir = -e.dir;
      const r = this.moveY(e, e.vy * DT); e.gr = r === 1; if (r) e.vy = 0; this.monHaz(e);
      for (const p of P) {
        if (!this.free(p) || p.phase > 0 || !hitR(p, e.x + 3 - this.margin, e.y + 3, e.w - 6 + this.margin * 2, e.h - 3)) continue;
        if (p.vy * g > 40 && (g > 0 ? p.y + p.h < e.y + 15 : p.y > e.y + e.h - 15)) { p.vy = -(p.pj ? 640 : 420) * g; p.hop = p.pj; p.dj = 1; e.st = 'stun'; e.t = 3; this.emit('stomp', cx(e), e.y, { i: p.i }); }
        else if (p.big) { e.st = 'gone'; e.t = 6; this.emit('puff', cx(e), cy(e)); }
        else if (p.inv <= 0) this.kill(p, 'mon');
      }
    }
    monHaz(e) {
      const t = this.tile(Math.floor(cx(e) / T), Math.floor(cy(e) / T));
      if (t >= SPU || e.y > this.lvl.h * T + 80 || e.y < -300 || (this.lvl.rise && e.y > this.lavaY)) { e.st = 'gone'; e.t = 6; this.emit('puff', cx(e), cy(e)); }
    }
    stepProj() {
      const Pj = this.proj;
      for (let k = Pj.length - 1; k >= 0; k--) {
        const b = Pj[k], q = this.players[1 - b.by]; b.t -= DT; let end = b.t <= 0;
        for (let s = 0; s < 2 && !end; s++) {
          b.x += b.vx * DT / 2; b.y += b.vy * DT / 2;
          if (b.k === 'ice' && this.tile(Math.floor(b.x / T), Math.floor(b.y / T)) === SOLID) { end = true; this.emit('puff', b.x, b.y); break; }
          if (this.free(q) && q.phase <= 0 && q.inv <= 0 && hitR(q, b.x - 12, b.y - 12, 24, 24)) {
            end = true;
            if (q.shield > 0) { q.shield = 0; this.emit('shieldpop', cx(q), cy(q), { i: q.i }); }
            else if (b.k === 'hook') { if (this.knock(q, 0, 0, 0.2, b.by)) { q.hook = 0.75; this.emit('hooked', b.x, b.y, { i: q.i }); } }
            else { this.dropHold(q); q.frozen = 1.9; q.dash = 0; this.credit(q, b.by); this.emit('freeze', cx(q), cy(q), { i: q.i }); }
          }
        }
        if (end) Pj.splice(k, 1);
      }
    }

    // ── 협동 맵 ───────────────────────────────────────
    rejoin(p) { // 살아 있는 짝 바로 뒤의 합류 지점
      const pts = this.lvl.coop.points, q = this.other(p); let b = pts[min(this.cp, pts.length - 1)];
      if (q && !(q.dead > 0) && q.ex < 0) for (const o of pts) if (o.s <= q.s + 40 && o.s >= b.s) b = o;
      return b;
    }
    stepCoop() {
      const co = this.lvl.coop, P = this.players, E = this.ents, L = this.latched, alive = P.filter(p => this.free(p));
      const two = alive.length > 1, D = two ? abs(cx(P[0]) - cx(P[1])) : 1e9;
      const press = pl => alive.findIndex(p => p.gr && abs(cx(p) - pl.x) < 30 && abs(p.y + p.h - pl.y) < 6);
      const past = x => P.length > 1 && P.every(p => this.free(p) && cx(p) > x);
      co.gates.forEach((q, i) => {
        const e = q.ent >= 0 ? E[q.ent] : null; let lat = L[i] || this.betray;
        if (q.k === 'twin') {
          const a = press(q.a), b = press(q.b); q.pa = a >= 0; q.pb = b >= 0;
          e.la = a >= 0; e.lb = b >= 0;
          if (!lat && a >= 0 && b >= 0 && a !== b) lat = true;
          if (lat && e.on) { e.on = false; this.emit('gate', e.x, e.y + e.h / 2, { last: !!q.last }); }
          if (lat && q.last && !this.betray) { this.betray = true; this.emit('betray', e.x, e.y); }
        } else if (q.k === 'relay') {
          const a = press(q.a) >= 0, b = press(q.b) >= 0; e.la = a; e.lb = b;
          if (a || b) e.t = 0.35; else if (e.t > 0) e.t -= DT;
          if (!lat && past(e.x + e.w)) lat = true;
          const open = lat || e.t > 0; if (open && e.on) this.emit('gate', e.x, e.y + e.h / 2, {});
          if (open) e.on = false; else if (!e.on && !P.some(p => hitR(p, e.x, e.y, e.w, e.h))) e.on = true;
        } else if (q.k === 'bond') {
          if (!lat && past(e.x + e.w)) lat = true;
          if (lat || (two && D < q.dist)) { if (!e.on && !P.some(p => hitR(p, e.x, e.y, e.w, e.h))) { e.on = true; this.emit('bond', e.x + e.w / 2, e.y); } e.t = 0.3; }
          else { e.t -= DT; if (e.t <= 0 && e.on) { e.on = false; } }
        } else if (q.k === 'lift') {
          const m = this.mv[q.mv], n = P.filter(p => this.free(p) && cx(p) > m.x - 6 && cx(p) < m.x + m.w + 6 && p.y + p.h < m.y + 6 && p.y + p.h > m.y - 150).length;
          if (!lat && n === 2 && m.k >= 1) lat = true;
          const up = lat ? n >= 1 : n === 2;
          m.k = min(1, max(0, m.k + (up ? 1 : n ? 0 : lat ? -1.5 : -1) * DT / 2)); m.n = n;
        }
        if (lat && !L[i]) { L[i] = true; if (q.pt > this.cp) this.cp = q.pt; }
      });
    }

    // ── 전체 한 틱 ────────────────────────────────────
    step(inp) {
      this.ev.length = 0; if (this.win >= 0) return;
      this.t++; const l = this.lvl, P = this.players;
      if (this.flipCd > 0) this.flipCd -= DT;
      if (l.wind) { const u = (this.t * DT) % 13; this.wind = u < 5 ? 1 : u < 6.5 ? 0 : u < 11.5 ? -1 : 0; }
      for (let k = 0; k < this.mv.length; k++) {
        const m = this.mv[k], d = l.movers[k]; m.px = m.x; m.py = m.y;
        if (d.lift) m.y = d.y0 + d.dy * m.k; else { moverPos(d, this.t, tmp); m.x = tmp.x; m.y = tmp.y; }
      }
      if (l.rise) {
        const low = max(...P.map(p => p.dead > 0 ? -1e9 : p.y + p.h));
        if (this.drain > 0) { this.lavaY += 2600 * DT; if (this.lavaY >= this.drainTo) { this.lavaY = this.drainTo; this.drain = 0; } }
        else this.lavaY -= (low > 0 && this.lavaY - low > 420 ? l.rise.fast : l.rise.v) * DT;
      }
      if (l.chase) {
        const rear = min(...P.map(p => p.dead > 0 || p.ex >= 0 || p.x < l.chase.safe ? 1e9 : p.x));
        if (rear < 1e9) this.lavaX += (rear - this.lavaX > 700 ? l.chase.fast : l.chase.v) * DT;
      }
      if (l.coop) this.stepCoop();
      if (this.onT > 0) { this.onT -= DT; if (this.onT <= 0) this.toggle(); }
      for (const p of P) this.stepPlayer(p, inp[p.i]);
      this.pair();
      for (const p of P) if (p.hk === 1) { const q = P[p.hi]; q.x = cx(p) - q.w / 2; q.y = this.g > 0 ? p.y - q.h : p.y + p.h; q.vx = p.vx; q.vy = 0; q.gr = false; q.ride = q.on = -1; }
      this.stepEnts(); this.stepProj();
      if (this.swapBy >= 0) {
        this.swapT -= DT; const [a, b] = P;
        if (a.dead > 0 || b.dead > 0) this.swapBy = -1;
        else if (this.swapT <= 0) {
          const u = P[this.swapBy], v = this.other(u); this.swapBy = -1;
          if (v.shield > 0) { v.shield = 0; this.emit('shieldpop', cx(v), cy(v), { i: v.i }); }
          else {
            for (const p of P) { if (p.can >= 0) { this.ents[p.can].load = -1; p.can = -1; } if (p.heldBy >= 0) this.escape(p); this.dropHold(p); if (p.big) { p.giant = 0; this.setBig(p, false); } }
            const x = a.x, y = a.y, vx = a.vx, vy = a.vy; a.x = b.x; a.y = b.y; a.vx = b.vx; a.vy = b.vy; b.x = x; b.y = y; b.vx = vx; b.vy = vy;
            for (const p of P) { p.gr = false; p.ride = p.on = -1; p.ex = -1; this.unstick(p); this.emit('swapped', cx(p), cy(p), { i: p.i }); }
            this.credit(v, u.i);
          }
        }
      }
      for (const p of P) {
        this.hazards(p);
        if (!(p.dead > 0) && p.ex < 0) { p.s = l.progress(cx(p), cy(p), p.s); if (p.s > p.best) p.best = p.s; this.stepCheck(p); }
      }
      for (const p of P) if (this.win < 0 && this.free(p) && hitR(p, l.goal.x - 22, l.goal.y - 84, 44, 84)) { this.win = p.i; this.emit('win', l.goal.x, l.goal.y, { i: p.i }); }
    }
  }
  G.World = World;
  G.NEAR_GOAL = NEAR_GOAL;
})(globalThis.Game = globalThis.Game || {});
