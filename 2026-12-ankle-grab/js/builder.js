// 맵 제작 도구. 거북이처럼 앞으로 걸어가며 바닥과 함정을 깐다. 걸어간 자취가 그대로 '진행도'가 된다.
// 좌표 단위는 타일(32px). this.y는 바닥 윗면이 있는 행.
(function (G) {
  'use strict';
  const T = 32, { SOLID, ONEWAY, SPU, SPD, LAVA, ONB, OFFB } = G.TILE;

  class Builder {
    constructor(opt) {
      this.o = opt; this.c = new Map(); this.deepCols = []; this.x = 0; this.y = 0; this.d = opt.dir || 1;
      this.ents = []; this.movers = []; this.saws = []; this.timedL = []; this.springs = []; this.route = []; this.signs = [];
      this.trap = -1; this.wantLink = []; this.start = null; this.goalP = null; this.coop = opt.coop ? { gates: [], points: [] } : null;
      this.deep = !!opt.deep;
      this.mark();
    }
    set(x, y, t) { this.c.set(x + ',' + y, t); }
    get(x, y) { return this.c.get(x + ',' + y) || 0; }
    mark(x, y) { this.route.push([(x === undefined ? this.x : x), (y === undefined ? this.y : y)]); return this; }
    col(x, y) { this.set(x, y, SOLID); if (this.o.thick) this.set(x, y + 1, SOLID); if (this.deep) this.deepCols.push([x, y]); }
    each(n, f) { for (let i = 0; i < n; i++) { if (this.o.span && (this.x < this.o.span[0] || this.x > this.o.span[1])) throw new Error(`${this.o.id}: x=${this.x}, y=${this.y} 가 맵 폭을 벗어남`); f(this.x, i); this.x += this.d; } this.mark(this.x - this.d); return this; }
    left(n) { return this.d > 0 ? this.x - n : this.x + 1; } // 방금 지나온 n칸의 왼쪽 열
    ent(k, x, y, w, h, o) { const e = Object.assign({ k, x, y, w, h, vx: 0, vy: 0, st: 'idle', t: 0, cd: 0, by: -1, s: 0, on: false }, o); this.ents.push(e); return this.ents.length - 1; }
    newTrap(i) { this.trap = i; for (const l of this.wantLink) this.ents[l].link = i; this.wantLink = []; return i; }

    // ── 바닥 ──
    go(n) { return this.each(n, x => this.col(x, this.y)); }
    to(c) { return this.go(Math.max(0, (c - this.x) * this.d + 1)); }
    up(h) { this.y -= h; return this; }
    down(h) { this.y += h; return this; }
    gap(n, kind) { // 빈칸. kind: 'lava' | 'spike' | 없음(아래층으로 떨어짐)
      return this.each(n, x => { if (kind) this.pitCol(x, kind); });
    }
    pitCol(x, kind) {
      const q = this.o.pit || 4; this.set(x, this.y + q, kind === 'lava' ? LAVA : SPU); this.set(x, this.y + q + 1, SOLID);
      if (this.deep) this.deepCols.push([x, this.y + q + 1]);
    }
    sp(n) { return this.each(n, x => { this.col(x, this.y); this.set(x, this.y - 1, SPU); }); }
    tsp(n, per, on, ph) { const r = this.go(n); this.timedL.push({ x: this.left(n) * T, y: this.y * T, w: n * T, h: 24, g: 1, per: per || 2.4, on: on || 0.9, ph: ph || 0 }); return r; }
    jet(per, on, ph, h) { this.go(1); this.timedL.push({ x: this.left(1) * T, y: this.y * T, w: T, h: (h || 4) * T, g: 1, per: per || 2.6, on: on || 1, ph: ph || 0, fire: 1 }); return this; }
    pop(n) { this.go(n); this.newTrap(this.ent('pop', this.left(n) * T, this.y * T, n * T, 0, { g: 1 })); return this; }
    bridge(n, kind) { this.gap(n, kind); this.newTrap(this.ent('bridge', this.left(n) * T, this.y * T, n * T, 14, { on: true })); return this; }
    crumble(n, kind) { return this.each(n, x => { if (kind) this.pitCol(x, kind); this.ent('crumble', x * T, this.y * T, T, 16, { on: true }); }); }
    mover(gap, w, per, kind, ph) { // 틈을 좌우로 오가는 발판
      this.gap(gap, kind); const L = this.left(gap);
      this.movers.push({ x0: L * T, y0: this.y * T, dx: (gap - w) * T, dy: 0, w: w * T, per: per || 4, ph: ph || 0 }); return this;
    }
    hop(gap, dy, w, kind, o) { // 공중 발판 하나
      this.x += this.d * gap; this.y += dy; o = o || {};
      if (kind === 'mv') { const L = this.d > 0 ? this.x : this.x - w + 1; this.movers.push({ x0: L * T, y0: this.y * T, dx: (o.dx || 0) * T, dy: (o.dy || 0) * T, w: w * T, per: o.per || 4, ph: o.ph || 0 }); this.x += this.d * w; return this.mark(this.x - this.d * Math.ceil(w / 2)); }
      if (kind === 'c') { return this.each(w, x => this.ent('crumble', x * T, this.y * T, T, 16, { on: true })); }
      return this.each(w, x => this.set(x, this.y, kind === 's' ? SOLID : ONEWAY));
    }
    tail(n, k) { if (k === 'pop') this.newTrap(this.ent('pop', this.left(n) * T, this.y * T, n * T, 0, { g: 1 })); return this; } // 방금 놓은 발판 끝 n칸에 숨은 가시
    slab(n) { this.gap(n); this.newTrap(this.ent('bridge', this.left(n) * T, this.y * T, n * T, 14, { on: true })); return this; } // 공중 다리
    turn() { this.d = -this.d; this.x += this.d; return this; }
    // ── 방금 지나온 바닥 위에 놓기 (b칸 뒤) ──
    at(b) { return this.x - this.d * (b || 1); }
    put(k, b, o) {
      const x = this.at(b) * T + T / 2, y = this.y * T; o = o || {};
      if (k === 'lever') { const i = this.ent('lever', x - 10, y - 26, 20, 26, { link: -1 }); if (o.next) this.wantLink.push(i); else this.ents[i].link = this.trap; }
      else if (k === 'station') this.ent('station', x - 14, y - 40, 28, 40, { dir: this.d });
      else if (k === 'bomb') this.ent('bspot', x - 12, y - 24, 24, 24);
      else if (k === 'box') this.ent('box', x - 13, y - 26 - (o.h || 0) * T, 26, 26);
      else if (k === 'mon') this.ent('mon', x - 14, y - 24, 28, 24, { st: 'walk', dir: -this.d, hx: x - 14, hy: y - 24, range: (o.r || 3) * T, gr: false });
      else if (k === 'cannon') this.ent('cannon', x - 20, y - 34, 40, 34, { dir: this.d, load: -1, vx: o.vx || 640, vy: o.vy || 660, mode: 0 });
      else if (k === 'boulder') { const h = o.h || 6, i = this.ent('boulder', x - 24, y - h * T, 48, 48, { hx: x - 24, hy: y - h * T, dir: -this.d, auto: !!o.auto, land: 0 }); if (!o.auto) this.newTrap(i); }
      else if (k === 'saw') this.saws.push({ x: x, y: y - (o.h === undefined ? 1 : o.h) * T, dx: (o.dx || 0) * T, dy: (o.dy || 0) * T, r: o.r || 24, per: o.per || 3, ph: o.ph || 0 });
      else if (k === 'spring') this.springs.push({ x, y, v: o.v || 1130 });
      else if (k === 'gsw') { this.ent('gsw', x - 12, y - 32, 24, 32, { g: 1 }); }
      else if (k === 'sign') this.signs.push({ x, y, text: o.text });
      return this;
    }
    start_() { this.start = { x: this.at(4) * T, y: this.y * T }; return this; }
    goal(b) { const x = this.at(b || 2); this.goalP = { x: x * T + T / 2, y: this.y * T }; return this; }
    // 방금 지나온 n칸 위에 천장. h = 바닥과 천장 사이 칸 수
    ceil(n, h, spike, thick) { const L = this.left(n); for (let i = 0; i < n; i++) { for (let k = 0; k < (thick || 1); k++) this.set(L + i, this.y - h - 1 - k, SOLID); if (spike) this.set(L + i, this.y - h, SPD); } return this; }
    fill(x0, y0, x1, y1, t) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, t === undefined ? SOLID : t); return this; }

    // ── 지그재그 층 올라가기 (폭 8칸) ──
    climb(kind, H) {
      H = H || 9; const x0 = this.x, y0 = this.y, d = this.d, P = (a, b, dy) => { for (let i = a; i <= b; i++) this.set(x0 + d * i, y0 - dy, ONEWAY); };
      this.go(8); this.route.pop(); const X = a => x0 + d * a;
      if (kind === 'lift') {
        const L = d > 0 ? x0 + 4 : x0 - 6; this.movers.push({ x0: L * T, y0: y0 * T - 8, dx: 0, dy: -(H - 2.4) * T, w: 3 * T, per: 5, ph: 0 });
        this.mark(X(5), y0); this.mark(X(5), y0 - H);
      } else if (kind === 'spring') {
        this.springs.push({ x: X(5) * T + T / 2, y: y0 * T, v: 1190 }); this.mark(X(5), y0); this.mark(X(5), y0 - H);
      } else { P(5, 7, 2); P(1, 3, 4); P(4, 7, 6); this.mark(X(6), y0); this.mark(X(6), y0 - 2); this.mark(X(2), y0 - 4); this.mark(X(5), y0 - 6); this.mark(X(5), y0 - H); }
      this.y = y0 - H; this.d = -d; this.x = X(7);
      for (let i = 0; i < 8; i++) { this.set(this.x, this.y, ONEWAY); this.x += this.d; }
      return this.mark(this.x - this.d);
    }

    // ── 협동 관문 ──
    pillar(k, o) { // 문 하나 + 넘어갈 수 없게 위로 높은 기둥
      this.go(1); const x = this.at(1), e = this.ent('door', x * T + 4, (this.y - 6) * T, T - 8, 6 * T, { on: true, la: false, lb: false });
      this.fill(x, this.y - 26, x, this.y - 7); this.coop.gates.push(Object.assign({ k, ent: e }, o)); return this;
    }
    point(b) { this.coop.points.push({ x: this.at(b || 1), y: this.y, s: 0 }); return this; }
    twin(last) { this.go(10); const a = { x: this.at(7), y: this.y }, q = { x: this.at(2), y: this.y }; this.pillar('twin', { a, b: q, last: !!last, pt: this.coop.points.length }); this.go(4); return this.point(2); }
    relay() { this.go(7); const a = { x: this.at(3), y: this.y }; this.pillar('relay', { a, pt: this.coop.points.length }); const g = this.coop.gates[this.coop.gates.length - 1]; this.go(7); g.b = { x: this.at(4), y: this.y }; return this.point(2); }
    bond(n, dist) { this.go(3); this.gap(n, 'lava'); const e = this.ent('bond', this.left(n) * T, this.y * T, n * T, 14, { on: false }); this.coop.gates.push({ k: 'bond', ent: e, dist: dist * T, pt: this.coop.points.length }); this.go(5); return this.point(2); }
    lift(h) { this.go(3); this.y++; this.go(5); this.y--; this.movers.push({ x0: this.left(5) * T, y0: this.y * T, dx: 0, dy: -h * T, w: 5 * T, per: 1, ph: 0, lift: 1 }); this.coop.gates.push({ k: 'lift', ent: -1, mv: this.movers.length - 1, pt: this.coop.points.length }); this.route.pop(); this.mark(this.at(2), this.y); this.y -= h; this.mark(this.at(2), this.y); this.go(5); return this.point(2); }

    // ── ON/OFF ── A는 ON일 때만, B는 OFF일 때만 있는 블록
    strip(s, kind) { return this.each(s.length, (x, i) => { if (kind) this.pitCol(x, kind); if (s[i] !== '.') this.set(x, this.y, s[i] === 'A' ? ONB : OFFB); }); }
    osw(b, h) { const x = this.at(b), y = this.y - (h || 4); this.set(x, y, SOLID); this.ent('osw', x * T, y * T, T, T); return this; } // 머리로 받는 스위치
    wall(c) { this.go(6); const L = i => this.at(6 - i), t = c === 'A' ? ONB : OFFB; for (let i = 0; i < 6; i++) for (let h = 1; h <= (i < 2 ? 2 : i === 3 || i === 4 ? 5 : 0); h++) this.set(L(i), this.y - h, t); return this; } // 디딤대 딸린 5칸 벽

    // ── 뒤집힌 방: 바닥과 천장이 짝으로 깔린 복도 ──
    room(n, o) { // o.f / o.c: 바닥/천장에 붙는 것 'sp' 가시, 'gap' 구멍, 숫자면 그 높이의 벽
      o = o || {}; const H = 9;
      for (let i = 0; i < n; i++) {
        const x = this.x, y = this.y, c = y - H;
        if (o.f !== 'gap') { this.set(x, y, SOLID); this.set(x, y + 1, SOLID); } if (o.c !== 'gap') { this.set(x, c, SOLID); this.set(x, c - 1, SOLID); }
        if (o.f === 'sp') this.set(x, y - 1, SPU); if (o.c === 'sp') this.set(x, c + 1, SPD);
        if (o.f > 0) for (let k = 1; k <= o.f; k++) this.set(x, y - k, SOLID);
        if (o.c > 0) for (let k = 1; k <= o.c; k++) this.set(x, c + k, SOLID);
        this.x += this.d;
      }
      return this.mark(this.x - this.d, this.y - 4);
    }
    sw(b) { const x = this.at(b) * T + T / 2; this.ent('gsw', x - 12, this.y * T - 32, 24, 32, { g: 1 }); this.ent('gsw', x - 12, (this.y - 8) * T, 24, 32, { g: -1 }); return this; }
    popAt(n, g) { this.newTrap(this.ent('pop', this.left(n) * T, (g > 0 ? this.y : this.y - 8) * T, n * T, 0, { g })); return this; }
    tspAt(n, g, per, on, ph) { this.timedL.push({ x: this.left(n) * T, y: (g > 0 ? this.y : this.y - 8) * T, w: n * T, h: 24, g, per, on, ph: ph || 0 }); return this; }
    holeBridge(n, g) { this.room(n, g > 0 ? { f: 'gap' } : { c: 'gap' }); this.newTrap(this.ent('bridge', this.left(n) * T, (g > 0 ? this.y * T : (this.y - 8) * T - 14), n * T, 14, { on: true })); return this; }

    build() {
      const o = this.o; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const k of this.c.keys()) { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const px = o.padX === undefined ? 1 : o.padX, pt = o.padT || 8, pb = o.padB || (this.deep ? 4 : 1);
      const ox = px - x0, oy = pt - y0, w = x1 - x0 + 1 + px * 2, h = y1 - y0 + 1 + pt + pb;
      const grid = new Uint8Array(w * h);
      for (const [k, t] of this.c) { const [x, y] = k.split(',').map(Number); grid[(y + oy) * w + x + ox] = t; }
      for (const [x, y] of this.deepCols) for (let r = y + oy + 1; r < h; r++) { const i = r * w + x + ox; if (!grid[i]) grid[i] = SOLID; }
      if (o.walls) for (let r = 0; r < h; r++) { grid[r * w] = SOLID; grid[r * w + w - 1] = SOLID; }
      const DX = ox * T, DY = oy * T, mv = (a, xs, ys) => { for (const e of a) { for (const k of xs) if (e[k] !== undefined) e[k] += DX; for (const k of ys) if (e[k] !== undefined) e[k] += DY; } };
      mv(this.ents, ['x', 'hx'], ['y', 'hy']); mv(this.movers, ['x0'], ['y0']); mv(this.saws, ['x'], ['y']); mv(this.timedL, ['x'], ['y']); mv(this.springs, ['x'], ['y']); mv(this.signs, ['x'], ['y']);
      mv([this.start, this.goalP], ['x'], ['y']);
      // 진행도 = 경로 꺾은선 위의 거리
      const R = []; let s = 0;
      for (const [x, y] of this.route) {
        const q = { x: (x + ox) * T + T / 2, y: (y + oy) * T - 14, s: 0 }, l = R[R.length - 1];
        if (l && l.x === q.x && l.y === q.y) continue;
        if (l) s += Math.hypot(q.x - l.x, q.y - l.y); q.s = s; R.push(q);
      }
      const gp = this.goalP;
      const lvl = {
        id: o.id, name: o.name, desc: o.desc, tip: o.tip, theme: o.theme, w, h, grid, start: this.start, goal: gp, dir0: o.dir || 1, route: R, len: s,
        ents: this.ents, movers: this.movers, saws: this.saws, timed: this.timedL, springs: this.springs, signs: this.signs,
        ice: !!o.ice, wind: !!o.wind, dark: !!o.dark, gravity: !!o.gravity, rise: o.rise ? Object.assign({}, o.rise) : null, chase: o.chase ? Object.assign({}, o.chase) : null, coop: this.coop, sol: [], traps: [], checks: [], sw: [],
        progress(x, y, hint) {
          let bd = 1e18, bs = 0;
          for (let i = 1; i < R.length; i++) {
            const a = R[i - 1], b = R[i], dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
            let k = ((x - a.x) * dx + (y - a.y) * dy) / L; k = k < 0 ? 0 : k > 1 ? 1 : k;
            const ex = x - a.x - dx * k, ey = y - a.y - dy * k, S = a.s + (b.s - a.s) * k, d = ex * ex + ey * ey + (hint !== undefined && Math.abs(S - hint) > 400 ? 3000 : 0);
            if (d < bd) { bd = d; bs = S; }
          }
          return bs;
        }
      };
      lvl.len = lvl.progress(gp.x, gp.y - 14);
      this.ents.forEach((e, i) => {
        if (e.k === 'bridge' || e.k === 'crumble' || e.k === 'door' || e.k === 'bond') lvl.sol.push(i);
        if (e.k === 'bridge' || e.k === 'pop' || e.k === 'boulder') lvl.traps.push(i);
        if (e.k === 'station') lvl.checks.push(i); if (e.k === 'osw') lvl.sw.push(i);
        const yy = e.k === 'boulder' ? e.y + 150 : e.k === 'station' ? e.y + 26 : e.y - 14; e.s = lvl.progress(e.x + e.w / 2, yy);
      });
      if (lvl.rise) lvl.rise.y0 = this.start.y + (o.rise.below || 9) * T;
      if (lvl.chase) { lvl.chase.safe = (o.chase.safeCol + ox) * T; lvl.chase.x0 = lvl.chase.safe - 260; }
      if (this.coop) {
        for (const p of this.coop.points) { p.x = (p.x + ox) * T + T / 2; p.y = (p.y + oy) * T; p.s = lvl.progress(p.x, p.y - 14); }
        for (const q of this.coop.gates) for (const k of ['a', 'b']) if (q[k]) { q[k].x = (q[k].x + ox) * T + T / 2; q[k].y = (q[k].y + oy) * T; }
      }
      return lvl;
    }
  }
  G.Builder = Builder;
})(globalThis.Game = globalThis.Game || {});
