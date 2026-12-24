// 레이스 규칙과 물리. 화면과 소리를 전혀 모르기 때문에 Node에서 그대로 돌려 볼 수 있다.
// 조작은 가속 키 하나다. 누르면 빨라지고, 떼면 브레이크가 걸린다. 방향은 트랙이 정한다.
const VMAX = 440, ACC = 235, DEC = 430, LAT = 500;    // 최고 속도, 가속, 감속, 코너에서 버티는 힘
const SLIP_FREE = 0.035, SLIP_RATE = 24;              // 제한 속도를 이만큼 넘기 전까지는 안전하고, 넘으면 이 빠르기로 미끄러진다
const STUN = 2.0, BACK = 0.35;                        // 탈선 뒤 멈춰 있는 시간, 트랙으로 돌아오는 시간
const PIT_LIMIT = 150, JUMP_PEN = 3, RULE_PEN = 20;
const AID = { drsV: 0.2, drsA: 0.35, slipV: 0.075, slipA: 0.16 };   // 뒤차가 받는 도움

const COMPOUNDS = {
  S: { key: 'S', name: '소프트', grip: 1.13, life: 0.42, color: '#f0353f' },
  M: { key: 'M', name: '미디엄', grip: 1.05, life: 0.62, color: '#ffc91f' },
  H: { key: 'H', name: '하드', grip: 0.985, life: 0.88, color: '#f4f4f6' },
};
const COMP_KEYS = ['S', 'M', 'H'];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// 마모(0~1)에 따른 접지력. 70%부터 급격히 떨어진다.
function wearGrip(w) { const c = Math.max(0, w - 0.7) / 0.3; return 1 - 0.13 * w - 0.27 * Math.pow(c, 1.5); }

// 그 자리에서 탈선하지 않고 돌 수 있는 속도
const limitAt = (tr, s, g) => Math.sqrt(LAT * g / Math.max(1e-5, Math.abs(tr.kAt(s))));
// 지금 떼면 앞의 모든 코너를 안전하게 돌 수 있는 최고 속도
function safeSpeed(tr, s, g, far = 460) {
  let m = 1e9; for (let q = 0; q <= far; q += 8) { const l = limitAt(tr, s + q, g); if (l < 900) m = Math.min(m, Math.sqrt(l * l + 2 * DEC * 0.95 * q)); } return m;
}

class Race {
  constructor(track, opt = {}) {
    this.track = track; this.laps = opt.laps || 10; this.rand = opt.rand || Math.random;
    this.time = 0; this.phase = 'grid'; this.phaseT = 0; this.lights = 0; this.hold = 0.6 + this.rand() * 1.9;
    this.events = []; this.fastest = null; this.firstFinish = null; this.over = false;
    this.leader = 0; this.leadChanges = 0; this.gap = 0; this.wearUnit = 1 / (this.laps * track.L);
    const flip = opt.flip ? -1 : 1;
    this.cars = [0, 1].map(i => {
      const comp = (opt.start && opt.start[i]) || 'M', s = -30;
      const c = {
        i, x: 0, y: 0, a: 0, v: 0, d: (i ? 19 : -19) * flip, s: s + track.L, prog: s, oldProg: s, yaw: 0,
        mode: 'race',                 // race | off(탈선) | pit | cool(완주 뒤 서행)
        thr: 0, brk: 0, slide: 0, off: null, falls: 0,
        tyre: { comp, wear: 0 }, used: [comp], stints: [{ comp, from: 0, to: null }],
        ers: 0.5, ersOn: false, drs: 'off', drsZone: -1, slip: 0,       // drs: off | ready | armed | open
        box: false, pit: null, stops: [], pen: 0, penWhy: [],
        lap: 0, lapStart: 0, laps: [], best: null, react: null, jumped: false, held: true, boost: 0,
        pass: new Float64Array(Math.ceil(track.L / 16) + 1).fill(-99), trace: [], finish: null, total: null, prev: {},
      };
      this.place(c); return c;
    });
  }
  emit(type, car, data) { this.events.push(Object.assign({ type, car: car ? car.i : -1 }, data)); }
  drain() { const e = this.events; this.events = []; return e; }
  other(c) { return this.cars[1 - c.i]; }
  grip(c) { return COMPOUNDS[c.tyre.comp].grip * wearGrip(c.tyre.wear); }
  place(c) { const p = this.track.at(c.s, c.d); c.x = p.x; c.y = p.y; c.a = p.a + c.yaw; }

  // inputs[i] = { go, ers, drs, pit, left, right }
  step(dt, inputs) {
    this.phaseT += dt;
    if (this.phase === 'grid') { if (this.phaseT > 2.4) { this.phase = 'lights'; this.phaseT = 0; } }
    else if (this.phase === 'lights') {
      const n = Math.min(5, Math.floor(this.phaseT / 0.85));
      if (n > this.lights) { this.lights = n; this.emit('light', null, { n }); }
      if (this.phaseT > 5 * 0.85 + this.hold) { this.phase = 'race'; this.phaseT = 0; this.lights = 0; this.time = 0; this.emit('go'); }
    } else this.time += dt;

    for (const c of this.cars) {
      const raw = inputs[c.i], edge = k => !!raw[k] && !c.prev[k];
      const E = { go: edge('go'), ers: edge('ers'), drs: edge('drs'), pit: edge('pit'), left: edge('left'), right: edge('right') };
      let go = this.preStart(c, !!raw.go);
      if (this.phase === 'race' && c.mode === 'race') this.buttons(c, E);
      if (c.mode === 'pit') this.pitStep(c, E, dt);
      else if (c.mode === 'off') this.offStep(c, dt);
      else { if (c.mode === 'cool') go = c.v < Math.min(VMAX * 0.42, safeSpeed(this.track, c.s, 0.8)); this.drive(c, go, dt); }
      c.prev = { ...raw };
    }
    if (this.phase === 'race') { this.standings(dt); this.finishCheck(); }
  }

  // 소등 전에 새로 누르면 부정 출발. 미리 계속 누르고 있던 사람은 늦게 출발한다
  preStart(c, go) {
    if (this.phase === 'race') {
      if (c.held && (!go || c.jumped)) c.held = false;
      if (c.held && this.time > 0.6) { c.held = false; c.react = 0.6; }
      if (c.react === null && go && !c.held && !c.jumped) {
        c.react = this.time; c.boost = c.react < 0.22 ? 0.9 : c.react < 0.34 ? 0.45 : 0; this.emit('react', c, { t: c.react });
      }
      return go && !c.held;
    }
    if (this.phase === 'lights') {
      if (!go) c.held = false;
      if (go && !c.held && !c.jumped) { c.jumped = true; c.pen += JUMP_PEN; c.penWhy.push(['부정 출발', JUMP_PEN]); this.emit('jump', c); }
    }
    return false;
  }

  buttons(c, E) {
    if (E.ers) {
      if (c.ersOn) c.ersOn = false;
      else if (c.ers > 0.06) { c.ersOn = true; this.emit('ers', c); } else this.emit('empty', c);
    }
    if (E.drs) {
      if (c.drs === 'open') { c.drs = 'off'; this.emit('drsClose', c); }
      else if (c.drs === 'ready') c.drs = 'armed'; else if (c.drs === 'armed') c.drs = 'ready'; else this.emit('noDrs', c);
    }
    if (E.pit) {
      if (c.lap >= this.laps) this.emit('noPit', c);
      else { c.box = !c.box; this.emit(c.box ? 'box' : 'unbox', c); }
    }
  }

  drive(c, go, dt) {
    const tr = this.track, g = this.grip(c), racing = this.phase === 'race' && c.mode === 'race';
    let v = c.v; c.thr = go ? 1 : 0; c.brk = !go && v > 30 ? 1 : 0;
    let boost = 0;
    if (c.ersOn && racing) { if (go) { c.ers -= dt / 4.4; boost = 1; } if (c.ers <= 0) { c.ers = 0; c.ersOn = false; this.emit('ersOut', c); } }
    if (!boost && racing) {
      const help = this.leader === c.i || this.gap < 0.05 ? 1 : this.gap > 2.5 ? 1.7 : 1.3;
      c.ers = Math.min(1, c.ers + dt * help * (0.02 + (c.brk && v > 110 ? 0.13 : 0)));
    }
    if (c.boost > 0 && this.phase === 'race') c.boost -= dt;
    const open = c.drs === 'open', vmax = VMAX * (1 + (open ? AID.drsV : 0) + boost * 0.09 + c.slip * AID.slipV);
    if (go) {
      const q = v / vmax; let acc = ACC * (0.7 + 0.3 * g) * (1 + boost * 0.45 + (open ? AID.drsA : 0) + c.slip * AID.slipA + (c.boost > 0 ? 0.5 : 0));
      acc *= q > 1 ? -(q * q - 1) * 3 : 1 - q * q * q; v += acc * dt;
    } else v = Math.max(0, v - DEC * (0.6 + 0.4 * g) * Math.min(1, 0.35 + v / 200) * dt);

    // 코너: 제한 속도를 조금 넘으면 미끄러지고, 많이 또는 오래 넘으면 탈선한다
    const lim = limitAt(tr, c.s, g), over = v / lim - 1;
    c.limit = lim; c.over = over;
    if (racing && over > SLIP_FREE) { c.slide += (over - SLIP_FREE) * SLIP_RATE * dt; v -= over * 260 * dt; }
    else c.slide = Math.max(0, c.slide - dt * 1.7);
    c.v = v;
    this.move(c, v * dt);
    // 옆 위치는 보기 좋으라고만 움직인다. 가까이 붙으면 두 줄로 나란히 달린다
    const o = this.other(c), gap = o.prog - c.prog, m = Math.abs(gap - Math.round(gap / tr.L) * tr.L);
    const beside = (o.mode === 'race' || o.mode === 'cool') && this.phase === 'race' ? clamp((170 - m) / 70, 0, 1) : 0;
    if (beside && !c.side) { c.side = c.d <= o.d ? -1 : 1; if (o.side === c.side) c.side = -o.side; } if (!beside) c.side = 0;
    const kd = Math.sign(tr.kAt(c.s)), want = this.phase === 'race' && this.time > 0.8 ? tr.lineAt(c.s) * (1 - beside) + (c.side || 0) * 18 * beside - kd * c.slide * 14 : c.d;
    const vd = clamp((want - c.d) * 3.2, -v * 0.22, v * 0.22); c.d += vd * dt;
    const yaw = Math.atan2(vd, Math.max(60, v)) + kd * Math.min(1, c.slide) * 0.55; c.yaw += (yaw - c.yaw) * Math.min(1, dt * 14);
    c.steer = clamp(tr.kAt(c.s + 20) * 90 - kd * c.slide * 1.2, -1, 1);
    this.place(c);
    if (!racing) return;
    const co = COMPOUNDS[c.tyre.comp], load = 0.55 + 0.75 * Math.min(1.3, (v / lim) ** 2) + 1.3 * Math.min(1, c.slide) + (c.brk ? 0.25 : 0), was = c.tyre.wear;
    c.tyre.wear = Math.min(1, was + v * dt * this.wearUnit / co.life * load * tr.def.wear * 1.05);
    if (was < 0.7 && c.tyre.wear >= 0.7) this.emit('worn', c);
    if (c.slide >= 1) this.derail(c); else this.crossings(c);
  }

  derail(c) {
    const p = this.track.at(c.s, c.d), kd = Math.sign(this.track.kAt(c.s)) || 1;
    c.falls++; c.mode = 'off'; c.ersOn = false; c.drs = 'off'; c.slip = 0; c.tyre.wear = Math.min(1, c.tyre.wear + 0.03);
    c.off = { t: 0, x: c.x, y: c.y, a: c.a, vx: Math.cos(p.a - kd * 0.12) * c.v, vy: Math.sin(p.a - kd * 0.12) * c.v, w: kd * (6 + this.rand() * 3), hit: false, dir: -kd, back: null };
    this.emit('derail', c, { v: c.v });
  }
  offStep(c, dt) {
    const o = c.off, tr = this.track; o.t += dt; c.thr = c.brk = 0; c.v = Math.hypot(o.vx, o.vy); this.move(c, 0);
    if (o.t < STUN) {
      o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt;
      const f = Math.exp(-dt * 2.7); o.vx *= f; o.vy *= f; o.w *= Math.exp(-dt * 2.2);
      // 벽: 가장 가까운 트랙 지점에서 너무 멀면 튕긴다
      let bi = 0, bd = 1e9; const i0 = Math.round(c.s / tr.h); for (let k = -60; k <= 60; k++) { const i = (i0 + k + tr.N) % tr.N, q = (o.x - tr.X[i]) ** 2 + (o.y - tr.Y[i]) ** 2; if (q < bd) { bd = q; bi = i; } }
      const dist = Math.sqrt(bd), lim = HW + RUNOFF - 20;
      if (dist > lim) { const nx = (o.x - tr.X[bi]) / dist, ny = (o.y - tr.Y[bi]) / dist, vn = o.vx * nx + o.vy * ny; o.x = tr.X[bi] + nx * lim; o.y = tr.Y[bi] + ny * lim; if (vn > 0) { o.vx -= nx * vn * 1.4; o.vy -= ny * vn * 1.4; if (!o.hit && vn > 25) { o.hit = true; o.w *= -0.6; this.emit('crash', c, { v: vn, x: o.x + nx * 18, y: o.y + ny * 18 }); } } }
      c.x = o.x; c.y = o.y; c.a = o.a;
    } else {
      o.back ||= { x: o.x, y: o.y, a: o.a }; const q = clamp((o.t - STUN) / BACK, 0, 1), e = q * q * (3 - 2 * q); c.d = 0; c.yaw = 0; this.place(c);
      const da = Math.atan2(Math.sin(c.a - o.back.a), Math.cos(c.a - o.back.a));
      c.x = o.back.x + (c.x - o.back.x) * e; c.y = o.back.y + (c.y - o.back.y) * e; c.a = o.back.a + da * e; c.v = 0;
      if (q >= 1) { c.mode = c.finish !== null ? 'cool' : 'race'; c.off = null; c.slide = 0; c.v = 60; this.emit('back', c); }
    }
  }

  move(c, ds) {
    const L = this.track.L; c.oldProg = c.prog; c.prog += ds; c.s = ((c.prog % L) + L) % L;
    if (this.phase !== 'race') return;
    c.pass[Math.floor(c.s / 16)] = this.time;
    const t = Math.floor(c.prog / 16); if (t >= 0) while (c.trace.length <= t) c.trace.push(this.time);
  }
  crossed(c, s) { const L = this.track.L; return Math.floor((c.prog - s) / L) > Math.floor((c.oldProg - s) / L); }

  crossings(c) {
    const tr = this.track; this.lapLine(c); if (c.mode !== 'race') return;
    tr.drs.forEach((z, zi) => {
      if (!this.crossed(c, z.det)) return;
      const o = this.other(c), g = this.time - o.pass[Math.floor(z.det / 16)], ok = c.prog > tr.L * 0.6 && o.mode === 'race' && g > 0.02 && g < 1.0;
      c.drsZone = zi; if (ok) { if (c.drs !== 'armed') c.drs = 'ready'; this.emit('drsReady', c); } else c.drs = 'off';
    });
    if (c.drs !== 'off' && c.drsZone >= 0) {
      const z = tr.drs[c.drsZone], rel = (((c.s - z.from) % tr.L) + tr.L) % tr.L, inz = rel < z.len;
      if (c.drs === 'armed' && inz && c.thr) { c.drs = 'open'; this.emit('drsOpen', c); }
      else if (c.drs === 'open' && (!inz || !c.thr)) { c.drs = 'off'; this.emit('drsClose', c); }
      else if (!inz && rel < tr.L - 400) c.drs = 'off';
    }
    if (c.box && this.crossed(c, tr.pit.from % tr.L)) this.enterPit(c);
  }

  lapLine(c) {
    const n = Math.floor(c.prog / this.track.L);
    if (n <= c.lap - 1 || c.prog < 0) return;
    if (c.lap > 0) {
      const t = this.time - c.lapStart; c.laps.push(t); if (c.best === null || t < c.best) c.best = t;
      if (this.fastest === null || t < this.fastest.t) { const first = this.fastest === null; this.fastest = { t, car: c.i }; if (!first && c.lap > 2) this.emit('fastest', c, { t }); }
    }
    c.lap = n + 1; c.lapStart = this.time;
    if (n >= this.laps) { this.finishCar(c); return; }
    this.emit('lap', c, { lap: c.lap });
    if (c.lap === this.laps) { c.box = false; this.emit('last', c); }
  }

  finishCar(c) {
    c.finish = this.time; c.lap = this.laps; c.stints[c.stints.length - 1].to = this.laps;
    if (new Set(c.used).size < 2) { c.pen += RULE_PEN; c.penWhy.push(['타이어 두 종류 미사용', RULE_PEN]); }
    c.total = c.finish + c.pen; c.ersOn = false; c.drs = 'off'; c.box = false; if (c.mode === 'race') c.mode = 'cool';
    if (this.firstFinish === null) this.firstFinish = this.time;
    this.emit('finish', c, { t: c.finish });
  }
  finishCheck() {
    if (this.over || this.firstFinish === null) return;
    const late = this.cars.find(c => c.finish === null);
    if (late && this.time - this.firstFinish > 25) { const left = this.laps * this.track.L - late.prog; this.finishCar(late); late.finish += left / 280; late.total += left / 280; }
    if (this.cars.every(c => c.finish !== null)) { this.over = true; const [a, b] = this.cars; this.winner = a.total <= b.total ? 0 : 1; this.emit('over', this.cars[this.winner]); }
  }

  standings(dt) {
    const [a, b] = this.cars, L0 = this.track.L;
    for (const c of this.cars) {          // 슬립스트림: 앞차 바로 뒤
      const o = this.other(c); let t = 0;
      if (c.mode === 'race' && o.mode === 'race' && c.v > 180) { let f = o.prog - c.prog; f -= Math.floor(f / L0) * L0; if (f > 24 && f < 250) t = 1 - Math.max(0, f - 110) / 140; }
      c.slip += clamp(t - c.slip, -dt * 1.4, dt * 2.2);
    }
    if (this.over) return;
    const lead = a.finish !== null || b.finish !== null ? ((a.finish ?? 1e9) <= (b.finish ?? 1e9) ? 0 : 1) : (Math.abs(a.prog - b.prog) < 16 ? this.leader : a.prog > b.prog ? 0 : 1);
    if (lead !== this.leader) { this.leader = lead; if (this.time > 1.5) { this.leadChanges++; this.emit('lead', this.cars[lead], { pit: this.cars[1 - lead].mode === 'pit' }); } }
    const L = this.cars[lead], T = this.cars[1 - lead], t0 = L.trace[Math.floor(Math.max(0, T.prog) / 16)];
    this.gap = T.finish !== null && L.finish !== null ? T.finish - L.finish : t0 === undefined ? 0 : Math.max(0, this.time - t0);
  }

  // ---------- 피트 ----------
  bestNext(c) {
    const left = 1 - Math.max(0, c.prog) / (this.laps * this.track.L), need = new Set(c.used).size < 2, ok = COMP_KEYS.filter(k => !need || k !== c.used[0]);
    return ok.find(k => COMPOUNDS[k].life >= left * 1.02) || ok[ok.length - 1];
  }
  enterPit(c) {
    c.mode = 'pit'; c.box = false; c.ersOn = false; c.drs = 'off'; c.slip = 0; c.slide = 0;
    c.pit = { u: 0, d0: c.d, stage: 'in', v: Math.max(60, c.v), sel: this.bestNext(c), t: 0, zone: 0.36 + this.rand() * 0.34, bar: 0, result: null, need: null, at: this.time, from: c.tyre.comp, kind: Math.floor(this.rand() * 4), wheel: Math.floor(this.rand() * 2) };
    this.emit('pitIn', c);
  }
  // 타이밍 바: 0.12초 뒤 출발해서 0.75초에 한 번 지나가고 되돌아온다
  static barAt(t) { const q = (t - 0.12) / 0.75; return q <= 0 ? 0 : q <= 1 ? q : q <= 2 ? 2 - q : 0; }
  pitStep(c, E, dt) {
    const tr = this.track, p = tr.pit, q = c.pit, box = p.box[c.i], o = this.other(c); c.brk = 0; c.thr = 0; c.slide = 0;
    if (q.stage !== 'stop') {
      let vt = q.u < p.limB ? PIT_LIMIT : 360;
      if (q.stage === 'in') vt = Math.min(vt, Math.sqrt(2 * 330 * Math.max(0, box - q.u)) + 3);
      if (o.mode === 'pit' && o.pit.stage !== 'stop' && o.pit.u > q.u && o.pit.u - q.u < 62) vt = Math.min(vt, o.pit.v * 0.96);
      if (q.v > vt) { q.v = Math.max(vt, q.v - 820 * dt); c.brk = q.u < 160 ? 1 : 0; } else { q.v = Math.min(vt, q.v + 240 * dt); c.thr = 1; }
      q.u += q.v * dt;
      if (q.stage === 'in') {
        const i = COMP_KEYS.indexOf(q.sel);
        if (E.left) { q.sel = COMP_KEYS[(i + 2) % 3]; this.emit('sel', c); }
        if (E.right) { q.sel = COMP_KEYS[(i + 1) % 3]; this.emit('sel', c); }
        if (q.u >= box - 0.6) { q.stage = 'stop'; q.t = 0; q.v = 0; q.u = box; this.emit('pitStop', c); }
      }
    } else {
      q.t += dt; q.v = 0;
      if (!q.result) {
        q.bar = Race.barAt(q.t); const miss = q.t > 1.68;
        if ((E.go && q.t > 0.12) || miss) {
          const e = miss ? 1 : Math.abs(q.bar - q.zone); q.result = e < 0.08 ? 'perfect' : e < 0.2 ? 'good' : 'miss';
          q.need = q.result === 'perfect' ? 2.0 : q.result === 'good' ? 2.7 : 3.9; q.press = q.t; q.late = miss;
          this.emit('pitHit', c, { result: q.result, need: q.need, kind: q.kind });
        }
      }
      if (q.result && q.t >= q.need) {
        c.tyre = { comp: q.sel, wear: 0 };
        if (c.finish === null) { c.used.push(q.sel); const at = Math.max(0, c.prog) / tr.L; c.stints[c.stints.length - 1].to = at; c.stints.push({ comp: q.sel, from: at, to: null }); }
        c.stops.push({ t: q.need, result: q.result, lap: c.lap, from: q.from, to: q.sel }); q.stage = 'out'; this.emit('pitGo', c, { t: q.need, result: q.result });
      }
    }
    const s = p.from - tr.L + q.u, sn = ((s % tr.L) + tr.L) % tr.L; let ds = sn - c.s; ds -= Math.round(ds / tr.L) * tr.L;
    const P = tr.at(s, tr.pitOffset(q.u, q.d0, c.i)), Q = tr.at(s + 3, tr.pitOffset(q.u + 3, q.d0, c.i));
    this.move(c, ds); c.d = tr.pitOffset(q.u, q.d0, c.i); c.x = P.x; c.y = P.y; if (q.v > 1) c.a = Math.atan2(Q.y - P.y, Q.x - P.x); c.steer = 0; c.v = q.v; c.yaw = 0;
    if (c.finish === null) this.lapLine(c);
    if (q.u >= p.len) { c.mode = c.finish !== null ? 'cool' : 'race'; if (c.stops.length) c.stops[c.stops.length - 1].lane = this.time - q.at; c.pit = null; this.emit('pitOut', c); }
  }
}
