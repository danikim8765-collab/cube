// 레이스 규칙과 물리. 화면과 소리를 전혀 모르기 때문에 Node에서 그대로 돌려 볼 수 있다.
const VMAX = 372, ACC = 268, BRK = 560, LAT = 640, MINR = 26;
const PIT_LIMIT = 138;
const JUMP_PEN = 3, RULE_PEN = 20;
const AID = { drsV: 0.26, drsA: 0.4, slipV: 0.1, slipA: 0.18 };   // 뒤차가 받는 도움: 최고 속도와 가속 증가율

const COMPOUNDS = {
  S: { key: 'S', name: '소프트', grip: 1.10, life: 0.42, color: '#f0353f' },
  M: { key: 'M', name: '미디엄', grip: 1.035, life: 0.62, color: '#ffc91f' },
  H: { key: 'H', name: '하드', grip: 0.985, life: 0.88, color: '#f4f4f6' },
};
const COMP_KEYS = ['S', 'M', 'H'];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// 마모(0~1)에 따른 접지력. 70%부터 급격히 떨어진다.
function wearGrip(w) {
  const c = Math.max(0, w - 0.7) / 0.3;
  return 1 - 0.115 * w - 0.25 * Math.pow(c, 1.5);
}

class Race {
  constructor(track, opt = {}) {
    this.track = track;
    this.laps = opt.laps || 12;
    this.assist = opt.assist !== false;
    this.rand = opt.rand || Math.random;
    this.time = 0;                    // 레이스 시계 (소등 순간이 0)
    this.phase = 'grid'; this.phaseT = 0;
    this.lights = 0;
    this.hold = 0.6 + this.rand() * 1.9;
    this.events = [];
    this.fastest = null;
    this.firstFinish = null;
    this.over = false;
    this.leader = 0;
    this.leadChanges = 0;
    this.gap = 0;
    this.wearUnit = 1 / (this.laps * track.L);
    const flip = opt.flip ? -1 : 1;
    this.cars = [0, 1].map(i => {
      const d = (i === 0 ? -17 : 17) * flip;
      // 첫 코너 바깥쪽 자리는 불리해서 그만큼 앞에 세운다 (실제 F1의 엇갈린 그리드)
      const outer = d * track.firstTurn < 0, s = -26 - (outer ? 0 : opt.stagger ?? track.def.stagger), p = track.at(s, d);
      const comp = (opt.start && opt.start[i]) || 'M';
      return {
        i, x: p.x, y: p.y, a: p.a, vx: 0, vy: 0, v: 0, lat: 0, steer: 0,
        s, d, prog: s, idx: Math.round((s + track.L) / track.h) % track.N,
        mode: 'race', thr: 0, brk: 0, off: false, slide: 0, wall: 0,
        tyre: { comp, wear: 0 }, used: [comp], stints: [{ comp, from: 0, to: null }],
        ers: 0.5, ersOn: false,
        drs: 'off',                   // off | ready | armed | open
        drsZone: -1, slip: 0,
        box: false, pit: null, stops: [], pen: 0, penWhy: [],
        lap: 0, lapStart: 0, laps: [], best: null, react: null, jumped: false, held: true, moved: 0,
        pass: new Float64Array(Math.ceil(track.L / 16) + 1).fill(-99),
        trace: [], finish: null, total: null, boost: 0, prev: {},
      };
    });
  }

  emit(type, car, data) { this.events.push(Object.assign({ type, car: car ? car.i : -1 }, data)); }
  drain() { const e = this.events; this.events = []; return e; }
  other(c) { return this.cars[1 - c.i]; }

  step(dt, inputs) {
    this.phaseT += dt;
    if (this.phase === 'grid') {
      if (this.phaseT > 2.6) { this.phase = 'lights'; this.phaseT = 0; }
    } else if (this.phase === 'lights') {
      const n = Math.min(5, Math.floor(this.phaseT / 0.85));
      if (n > this.lights) { this.lights = n; this.emit('light', null, { n }); }
      if (this.phaseT > 5 * 0.85 + this.hold) {
        this.phase = 'race'; this.phaseT = 0; this.lights = 0; this.time = 0;
        this.emit('go');
      }
    } else this.time += dt;

    for (const c of this.cars) {
      const raw = inputs[c.i], inp = { ...raw };
      const edge = k => !!raw[k] && !c.prev[k];
      const E = { ers: edge('ers'), drs: edge('drs'), pit: edge('pit'), left: edge('left'), right: edge('right') };
      this.preStart(c, inp);
      if (this.phase === 'race' && c.mode === 'race') this.buttons(c, E);
      if (c.mode === 'pit') this.pitStep(c, E, dt);
      else {
        const use = c.mode === 'cool' ? autopilot(this.track, c, 0.45) : inp;
        this.drive(c, use, dt);
      }
      c.prev = { ...raw };
    }
    if (this.phase === 'race') {
      this.collide();
      this.standings(dt);
      this.finishCheck();
    }
  }

  // 소등 전 규칙: 신호 전에 누르고 있던 가속은 무시하고, 새로 누르면 부정 출발
  preStart(c, inp) {
    if (this.phase === 'race') {
      if (c.held && (!inp.up || c.jumped)) c.held = false;
      if (c.held && this.time > 0.6) { c.held = false; c.react = 0.6; }   // 미리 누르고 있던 사람은 늦게 출발
      if (c.react === null && inp.up && !c.held && !c.jumped) {
        c.react = this.time;
        c.boost = c.react < 0.22 ? 0.9 : c.react < 0.34 ? 0.45 : 0;
        this.emit('react', c, { t: c.react });
      }
      if (c.held) inp.up = false;
      return;
    }
    if (this.phase === 'grid') { inp.up = inp.down = inp.left = inp.right = false; return; }
    if (!inp.up) c.held = false;
    if (inp.up && !c.held && !c.jumped) {
      c.jumped = true; c.pen += JUMP_PEN; c.penWhy.push(['부정 출발', JUMP_PEN]);
      this.emit('jump', c);
    }
    inp.left = inp.right = false;
    if (c.jumped && c.moved > 16) inp.up = false, inp.down = c.v > 2;
    if (!c.jumped) inp.up = false, inp.down = false;
  }

  buttons(c, E) {
    if (E.ers) {
      if (c.ersOn) c.ersOn = false;
      else if (c.ers > 0.06) { c.ersOn = true; this.emit('ers', c); }
      else this.emit('empty', c);
    }
    if (E.drs) {
      if (c.drs === 'open') { c.drs = 'off'; this.emit('drsClose', c); }
      else if (c.drs === 'ready') c.drs = 'armed';
      else if (c.drs === 'armed') c.drs = 'ready';
      else this.emit('noDrs', c);
    }
    if (E.pit) {
      if (c.lap >= this.laps) this.emit('noPit', c);         // 마지막 바퀴에는 결승선이 먼저라 소용없다
      else { c.box = !c.box; this.emit(c.box ? 'box' : 'unbox', c); }
    }
  }

  grip(c) { return COMPOUNDS[c.tyre.comp].grip * wearGrip(c.tyre.wear); }

  drive(c, inp, dt) {
    const tr = this.track, g = this.grip(c);
    const cs = Math.cos(c.a), sn = Math.sin(c.a);
    let v = c.vx * cs + c.vy * sn, lat = -c.vx * sn + c.vy * cs;

    const want = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    const rate = (want === 0 || want * c.steer < 0 ? 11 : 6.5) * dt;
    c.steer += clamp(want - c.steer, -rate, rate);

    const off = c.off, thr = inp.up ? 1 : 0, brk = inp.down ? 1 : 0;
    c.thr = thr; c.brk = brk && v > 5 ? 1 : 0;

    // ERS
    let boost = 0;
    if (c.ersOn && c.mode === 'race' && this.phase === 'race') {
      if (thr && v > 40) { c.ers -= dt / 4.6; boost = 1; }
      if (c.ers <= 0) { c.ers = 0; c.ersOn = false; this.emit('ersOut', c); }
    }
    const trailing = this.leader !== c.i;
    const help = !trailing || this.gap < 0.05 ? 1 : this.gap > 2.5 ? 1.7 : 1.3;
    if (!boost && this.phase === 'race') c.ers = Math.min(1, c.ers + dt * help * (0.021 + (brk && v > 90 ? 0.15 : 0)));

    if (c.boost > 0 && this.phase === 'race') c.boost -= dt;
    const vmax = VMAX * (1 + (c.drs === 'open' ? AID.drsV : 0) + boost * 0.085 + c.slip * AID.slipV) * (off ? 0.42 : 1);
    if (brk) {
      if (v > 4) v = Math.max(0, v - BRK * (0.55 + 0.45 * g) * (off ? 0.55 : 1) * dt);
      else v = Math.max(-55, v - 130 * dt);
    } else if (thr) {
      const trac = 0.62 + 0.38 * g;
      let acc = ACC * trac * (1 + boost * 0.42 + (c.drs === 'open' ? AID.drsA : 0) + c.slip * AID.slipA + (c.boost > 0 ? 0.45 : 0));
      const q = v / vmax;
      acc *= q > 1 ? -(q * q - 1) * 3.2 : (1 - q * q * q);
      if (off && q > 1) acc -= 330;
      v += acc * dt;
    } else v -= Math.sign(v) * Math.min(Math.abs(v), (46 + 60 * (v / VMAX) ** 2 + (off ? 200 : 0)) * dt);

    // 조향: 그 속도에서 타이어가 버티는 만큼만 돈다. 과속이면 자연스럽게 바깥으로 밀린다.
    const av = Math.abs(v);
    const maxYaw = Math.min(LAT * g * (off ? 0.75 : 1) / Math.max(av, 1), av / MINR);
    let yaw = c.steer * maxYaw * Math.sign(v || 1);
    // 조향 보조: 손을 떼면 트랙 방향으로 살짝 맞추고, 이미 많이 꺾인 쪽으로는 덜 꺾는다
    const P = tr.at(c.s + 10 + av * 0.13), ta = Math.atan2(P.ty, P.tx), err = wrapA(ta - c.a);
    if (this.assist && v > 60 && Math.abs(err) < 1.5) {
      if (want === 0) { if (Math.abs(err) < 0.6) yaw += err * (Math.abs(tr.K[c.idx]) < 1 / 700 ? 2.8 : 1.5); }
      else {
        const over = -err * want;                    // 트랙 방향보다 조향 쪽으로 넘어간 각도
        if (over > 0.16) yaw *= Math.max(0.12, 1 - (over - 0.16) / 0.34);
      }
    }
    c.a = wrapA(c.a + yaw * dt);

    const cs2 = Math.cos(c.a), sn2 = Math.sin(c.a);
    let wx = v * cs - lat * sn, wy = v * sn + lat * cs;
    v = wx * cs2 + wy * sn2; lat = -wx * sn2 + wy * cs2;
    const l2 = lat * Math.exp(-dt * 8.5 * g * (off ? 0.6 : 1));
    v += Math.abs(lat - l2) * 0.45 * Math.sign(v || 1) * (Math.abs(lat) / (Math.abs(v) + Math.abs(lat) + 1));
    lat = l2;
    c.vx = v * cs2 - lat * sn2; c.vy = v * sn2 + lat * cs2;
    c.x += c.vx * dt; c.y += c.vy * dt; c.v = v; c.lat = lat; c.moved += Math.abs(v) * dt;
    c.slide = clamp((Math.abs(lat) - 34) / 40, 0, 1);

    this.locate(c);

    // 마모
    if (this.phase === 'race' && c.mode === 'race' && v > 20) {
      const co = COMPOUNDS[c.tyre.comp];
      const load = 0.62 + 0.62 * Math.abs(c.steer) * Math.min(1, v / 190) + 0.5 * c.slide + (brk ? 0.35 : 0) + (off ? 0.5 : 0);
      const was = c.tyre.wear;
      c.tyre.wear = Math.min(1, was + v * dt * this.wearUnit / co.life * load * tr.def.wear * 1.06);
      if (was < 0.7 && c.tyre.wear >= 0.7) this.emit('worn', c);
    }
    if (this.phase === 'race' && c.mode === 'race') this.crossings(c);
  }

  // 중심선에서 현재 위치 찾기. 앞뒤 가까운 점만 봐서 옆 구간으로 튀지 않는다.
  locate(c) {
    const tr = this.track, N = tr.N;
    let bi = c.idx, bd = 1e9;
    for (let k = -9; k <= 9; k++) {
      const i = (c.idx + k + N) % N, d = (c.x - tr.X[i]) ** 2 + (c.y - tr.Y[i]) ** 2;
      if (d < bd) { bd = d; bi = i; }
    }
    c.idx = bi;
    const dx = c.x - tr.X[bi], dy = c.y - tr.Y[bi], tx = tr.TX[bi], ty = tr.TY[bi];
    let s = bi * tr.h + clamp(dx * tx + dy * ty, -tr.h, tr.h), d = -dx * ty + dy * tx;
    const k = tr.K[bi];
    let lim = HW + RUNOFF - 9;
    if (k * d > 0) lim = Math.min(lim, 1 / Math.abs(k) - 10);   // 헤어핀 안쪽
    if (Math.abs(d) > lim) {
      const over = Math.abs(d) - lim, sg = Math.sign(d);
      c.x += ty * over * sg; c.y -= tx * over * sg; d = lim * sg;
      const vn = (-c.vx * ty + c.vy * tx) * sg;
      if (vn > 0) {
        if (vn > 45 && c.wall <= 0) this.emit('wall', c, { v: vn });
        c.vx += ty * vn * sg * 1.25; c.vy -= tx * vn * sg * 1.25;
        const f = 1 - Math.min(0.5, vn / 420); c.vx *= f; c.vy *= f;
        c.wall = 0.35;
        const ta = Math.atan2(ty, tx) - sg * 0.06, er = wrapA(ta - c.a);
        if (Math.abs(er) < 1.4) c.a = wrapA(c.a + er * 0.22);
      }
    }
    c.wall -= 1 / 120;
    let ds = s - c.s; ds -= Math.round(ds / tr.L) * tr.L;
    const old = c.prog;
    c.prog += ds; c.s = s; c.d = d; c.ds = ds; c.oldProg = old;
    c.off = Math.abs(d) > HW + 3;
    this.mark(c);
  }

  mark(c) {
    if (this.phase !== 'race') return;
    const b = Math.floor((((c.prog % this.track.L) + this.track.L) % this.track.L) / 16);
    c.pass[b] = this.time;
    const t = Math.floor(c.prog / 16);
    if (t >= 0) while (c.trace.length <= t) c.trace.push(this.time);
  }

  crossed(c, s) {   // 이번 스텝에 s 지점을 앞으로 지났는가
    if (!(c.prog > c.oldProg)) return false;
    const L = this.track.L;
    return Math.floor((c.prog - s) / L) > Math.floor((c.oldProg - s) / L);
  }

  crossings(c) {
    const tr = this.track;
    this.lapLine(c);
    if (c.mode !== 'race') return;
    // DRS 판정
    tr.drs.forEach((z, zi) => {
      if (this.crossed(c, z.det)) {
        const o = this.other(c), b = Math.floor(z.det / 16), g = this.time - o.pass[b];
        const ok = c.prog > tr.L * 0.6 && o.mode === 'race' && g > 0.02 && g < 1.0;
        c.drsZone = zi;
        if (ok) { if (c.drs !== 'armed') c.drs = 'ready'; this.emit('drsReady', c); } else c.drs = 'off';
      }
    });
    if (c.drs !== 'off' && c.drsZone >= 0) {
      const z = tr.drs[c.drsZone], rel = (((c.s - z.from) % tr.L) + tr.L) % tr.L, inz = rel < z.len;
      if (c.drs === 'armed' && inz && !c.brk) { c.drs = 'open'; this.emit('drsOpen', c); }
      else if (c.drs === 'open' && (!inz || c.brk || c.off)) { c.drs = 'off'; this.emit('drsClose', c); }
      else if (!inz && rel < tr.L - 300) c.drs = 'off';
    }
    // 피트 입구
    if (c.box && this.crossed(c, tr.pit.from % tr.L)) this.enterPit(c);
  }

  lapLine(c) {
    const n = Math.floor(c.prog / this.track.L);
    if (n > c.lap - 1 && c.prog >= 0) {
      if (c.lap > 0) {
        const t = this.time - c.lapStart;
        c.laps.push(t);
        if (c.best === null || t < c.best) c.best = t;
        if (this.fastest === null || t < this.fastest.t) {
          const first = this.fastest === null; this.fastest = { t, car: c.i };
          if (!first && c.lap > 2) this.emit('fastest', c, { t });
        }
      }
      c.lap = n + 1; c.lapStart = this.time;
      if (n >= this.laps) { this.finishCar(c); return; }
      this.emit('lap', c, { lap: c.lap });
      if (c.lap === this.laps) { c.box = false; this.emit('last', c); }
    }
  }

  finishCar(c) {
    c.finish = this.time; c.lap = this.laps;
    c.stints[c.stints.length - 1].to = this.laps;
    if (new Set(c.used).size < 2) { c.pen += RULE_PEN; c.penWhy.push(['타이어 두 종류 미사용', RULE_PEN]); }
    c.total = c.finish + c.pen;
    c.ersOn = false; c.drs = 'off'; c.box = false;
    if (c.mode === 'race') c.mode = 'cool';
    if (this.firstFinish === null) this.firstFinish = this.time;
    this.emit('finish', c, { t: c.finish });
  }

  finishCheck() {
    if (this.over || this.firstFinish === null) return;
    const late = this.cars.find(c => c.finish === null);
    if (late && this.time - this.firstFinish > 25) {
      late.est = true;
      const left = this.laps * this.track.L - late.prog;
      this.finishCar(late);
      late.finish += left / 250; late.total += left / 250;
    }
    if (this.cars.every(c => c.finish !== null)) {
      this.over = true;
      const [a, b] = this.cars;
      this.winner = a.total <= b.total ? 0 : 1;
      this.emit('over', this.cars[this.winner]);
    }
  }

  standings(dt) {
    const [a, b] = this.cars;
    // 슬립스트림
    for (const c of this.cars) {
      const o = this.other(c); let t = 0;
      if (c.mode === 'race' && o.mode === 'race' && c.v > 150) {
        const dx = o.x - c.x, dy = o.y - c.y, f = dx * Math.cos(c.a) + dy * Math.sin(c.a), sd = Math.abs(-dx * Math.sin(c.a) + dy * Math.cos(c.a));
        if (f > 26 && f < 210 && sd < 20 && Math.cos(c.a - o.a) > 0.92) t = 1 - Math.max(0, f - 90) / 120;
      }
      c.slip += clamp(t - c.slip, -dt * 1.4, dt * 2.2);
    }
    if (this.over) return;
    const lead = a.finish !== null || b.finish !== null
      ? ((a.finish ?? 1e9) <= (b.finish ?? 1e9) ? 0 : 1)
      : (Math.abs(a.prog - b.prog) < 16 ? this.leader : a.prog > b.prog ? 0 : 1);
    if (lead !== this.leader) {
      this.leader = lead;
      if (this.time > 1.5) { this.leadChanges++; this.emit('lead', this.cars[lead], { pit: this.cars[1 - lead].mode === 'pit' }); }
    }
    const L = this.cars[lead], T = this.cars[1 - lead];
    const i = Math.floor(Math.max(0, T.prog) / 16), t0 = L.trace[i];
    this.gap = T.finish !== null && L.finish !== null ? T.finish - L.finish : t0 === undefined ? 0 : Math.max(0, this.time - t0);
  }

  collide() {
    const [a, b] = this.cars;
    if (a.mode !== 'race' || b.mode !== 'race') return;      // 피트 안이거나 완주한 차는 부딪히지 않는다
    if (Math.hypot(a.x - b.x, a.y - b.y) > 50) return;
    const off = [-13, 0, 13], R = 19;
    let best = null;
    for (const i of off) for (const j of off) {
      const ax = a.x + Math.cos(a.a) * i, ay = a.y + Math.sin(a.a) * i, bx = b.x + Math.cos(b.a) * j, by = b.y + Math.sin(b.a) * j;
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01, pen = R - d;
      if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: dx / d, ny: dy / d };
    }
    if (!best) return;
    const { pen, nx, ny } = best;
    a.x -= nx * pen / 2; a.y -= ny * pen / 2; b.x += nx * pen / 2; b.y += ny * pen / 2;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel > 0) {
      const j = rel * 0.62;
      a.vx -= nx * j; a.vy -= ny * j; b.vx += nx * j; b.vy += ny * j;
      // 뒤에서 박은 쪽이 속도를 더 잃는다
      const ha = Math.cos(a.a) * nx + Math.sin(a.a) * ny, hb = -(Math.cos(b.a) * nx + Math.sin(b.a) * ny);
      const hitter = ha > 0.7 && ha > hb ? a : hb > 0.7 ? b : null;
      if (hitter && rel > 25) { const f = 1 - Math.min(0.22, rel / 500); hitter.vx *= f; hitter.vy *= f; }
      if (rel > 28) this.emit('bump', hitter || a, { v: rel, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    }
  }

  // ---------- 피트 ----------
  bestNext(c) {
    const left = 1 - Math.max(0, c.prog) / (this.laps * this.track.L), need = new Set(c.used).size < 2;
    const ok = COMP_KEYS.filter(k => !need || k !== c.used[0]);
    return ok.find(k => COMPOUNDS[k].life >= left * 1.02) || ok[ok.length - 1];
  }

  enterPit(c) {
    c.mode = 'pit'; c.box = false; c.ersOn = false; c.drs = 'off'; c.slip = 0;
    const zone = 0.36 + this.rand() * 0.34;
    c.pit = { u: 0, d0: c.d, stage: 'in', v: Math.max(60, c.v), sel: this.bestNext(c), t: 0, zone, bar: 0, result: null, need: null, at: this.time, from: c.tyre.comp, kind: Math.floor(this.rand() * 4), wheel: Math.floor(this.rand() * 2) };
    this.emit('pitIn', c);
  }

  // 타이밍 바: 0.12초 뒤 출발해서 0.72초에 한 번 지나가고 되돌아온다
  static barAt(t) { const q = (t - 0.12) / 0.72; return q <= 0 ? 0 : q <= 1 ? q : q <= 2 ? 2 - q : 0; }

  pitStep(c, E, dt) {
    const tr = this.track, p = tr.pit, q = c.pit, box = p.box[c.i], o = this.other(c);
    c.brk = 0; c.thr = 0; c.off = false; c.slide = 0;
    if (q.stage !== 'stop') {
      let vt = q.u < p.limB ? PIT_LIMIT : 330;
      if (q.stage === 'in') vt = Math.min(vt, Math.sqrt(2 * 330 * Math.max(0, box - q.u)) + 3);
      if (o.mode === 'pit' && o.pit.stage !== 'stop' && o.pit.u > q.u && o.pit.u - q.u < 62) vt = Math.min(vt, o.pit.v * 0.96);
      if (q.v > vt) { q.v = Math.max(vt, q.v - 720 * dt); c.brk = q.u < 160 ? 1 : 0; } else { q.v = Math.min(vt, q.v + 235 * dt); c.thr = 1; }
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
        q.bar = Race.barAt(q.t);
        const miss = q.t > 1.62;
        if (((E.ers || E.pit) && q.t > 0.12) || miss) {
          const e = miss ? 1 : Math.abs(q.bar - q.zone);
          q.result = e < 0.075 ? 'perfect' : e < 0.19 ? 'good' : 'miss';
          q.need = q.result === 'perfect' ? 2.0 : q.result === 'good' ? 2.7 : 3.9;
          q.press = q.t; q.late = miss;
          this.emit('pitHit', c, { result: q.result, need: q.need, kind: q.kind });
        }
      }
      if (q.result && q.t >= q.need) {
        c.tyre = { comp: q.sel, wear: 0 };
        c.used.push(q.sel);
        const at = Math.max(0, c.prog) / tr.L;
        c.stints[c.stints.length - 1].to = at; c.stints.push({ comp: q.sel, from: at, to: null });
        c.stops.push({ t: q.need, result: q.result, lap: c.lap, from: q.from, to: q.sel });
        q.stage = 'out'; this.emit('pitGo', c, { t: q.need, result: q.result });
      }
    }
    const s = p.from - tr.L + q.u, d = tr.pitOffset(q.u, q.d0, c.i), P = tr.at(s, d), Q = tr.at(s + 3, tr.pitOffset(q.u + 3, q.d0, c.i));
    c.x = P.x; c.y = P.y;
    if (q.v > 1) c.a = Math.atan2(Q.y - P.y, Q.x - P.x);
    c.steer = 0; c.v = q.v; c.vx = Math.cos(c.a) * q.v; c.vy = Math.sin(c.a) * q.v;
    const sn = ((s % tr.L) + tr.L) % tr.L;
    let ds = sn - c.s; ds -= Math.round(ds / tr.L) * tr.L;
    c.oldProg = c.prog; c.prog += ds; c.s = sn; c.d = d; c.idx = Math.round(sn / tr.h) % tr.N;
    this.mark(c);
    if (c.finish === null) this.lapLine(c);
    if (q.u >= p.len) {
      c.mode = c.finish !== null ? 'cool' : 'race';
      c.stops.length && (c.stops[c.stops.length - 1].lane = this.time - q.at);
      c.pit = null; this.emit('pitOut', c);
    }
  }
}

// 중심선을 따라가는 단순 운전사. 완주 뒤 서행과 자동 시험에 쓴다.
function autopilot(tr, c, pace = 1, line = 0, grip = 1) {
  const look = 34 + Math.max(0, c.v) * 0.2, P = tr.at(c.s + look, line);
  const err = wrapA(Math.atan2(P.y - c.y, P.x - c.x) - c.a);
  let brake = false, lift = false;
  const v = Math.max(1, c.v);
  for (let q = 0; q < 330; q += 10) {
    const k = Math.abs(tr.kAt(c.s + q)); if (k < 1 / 900) continue;
    const vc = Math.sqrt(LAT * grip / k) * 0.965 * pace, ok = Math.sqrt(vc * vc + 2 * 500 * Math.max(0, q - 8));
    if (v > ok * 1.03) brake = true; else if (v > ok) lift = true;
  }
  if (pace < 1 && v > VMAX * pace) lift = true;
  const dead = 0.028;
  return { up: !brake && !lift, down: brake, left: err < -dead, right: err > dead };
}

if (typeof module !== 'undefined') module.exports = { Race, autopilot, COMPOUNDS, COMP_KEYS, wearGrip, VMAX, PIT_LIMIT };
