// 소리는 모두 코드로 만든다. 1P는 왼쪽, 2P는 오른쪽에서 들린다.
class Sound {
  constructor() { this.on = true; this.ready = false; }
  start() {
    if (this.ready) { this.ac.resume?.(); return; }
    const AC = self.AudioContext || self.webkitAudioContext; if (!AC) return;
    try {
      const ac = this.ac = new AC(); this.ready = true;
      this.master = ac.createGain(); this.master.gain.value = this.on ? .75 : 0;
      const comp = ac.createDynamicsCompressor(); this.master.connect(comp); comp.connect(ac.destination);
      const n = this.noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.eng = [0, 1].map(i => {
        const pan = this.pan(i ? .55 : -.55), g = ac.createGain(), f = ac.createBiquadFilter(), sh = ac.createWaveShaper();
        g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 1.2;
        const c = new Float32Array(257); for (let k = 0; k < 257; k++) { const x = k / 128 - 1; c[k] = Math.tanh(x * 2.4); } sh.curve = c;
        const os = [['sawtooth', 1, .34], ['sawtooth', 1.502, .16], ['square', .5, .2], ['triangle', 2.01, .14]].map(([t, r, v]) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = t; o.detune.value = i ? 9 : -9; q.gain.value = v; o.connect(q); q.connect(sh); o.start(); return [o, r]; });
        sh.connect(f); f.connect(g); g.connect(pan);
        const sk = ac.createBufferSource(), sf = ac.createBiquadFilter(), sg = ac.createGain(); sk.buffer = n; sk.loop = true; sf.type = 'bandpass'; sf.frequency.value = i ? 1500 : 1350; sf.Q.value = 5; sg.gain.value = 0; sk.connect(sf); sf.connect(sg); sg.connect(pan); sk.start();
        return { os, g, f, sg, gear: 1, rpm: .3 };
      });
      const cr = ac.createBufferSource(), cf = ac.createBiquadFilter(); this.crowd = ac.createGain(); cr.buffer = n; cr.loop = true; cr.playbackRate.value = .6; cf.type = 'bandpass'; cf.frequency.value = 620; cf.Q.value = .6; this.crowd.gain.value = 0; cr.connect(cf); cf.connect(this.crowd); this.crowd.connect(this.master); cr.start();
    } catch (e) { this.ready = false; }
  }
  pan(v) { const a = this.ac; if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = v; p.connect(this.master); return p; } return this.master; }
  toggle(v) { this.on = v ?? !this.on; if (this.ready) this.master.gain.setTargetAtTime(this.on ? .75 : 0, this.ac.currentTime, .03); return this.on; }
  tone(f, dur, { type = 'square', v = .16, to, at = 0, pan = 0 } = {}) {
    if (!this.ready) return; const a = this.ac, t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(pan ? this.pan(pan) : this.master); o.start(t); o.stop(t + dur + .02);
  }
  noise(dur, { f = 1800, q = 1, v = .3, to, at = 0, pan = 0, type = 'bandpass' } = {}) {
    if (!this.ready) return; const a = this.ac, t = a.currentTime + at, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(g); g.connect(pan ? this.pan(pan) : this.master); s.start(t, Math.random() * .8); s.stop(t + dur + .02);
  }
  gun(p, at = 0) { this.noise(.24, { f: 2600, to: 3800, q: 4, v: .32, at, pan: p }); this.tone(170, .24, { type: 'sawtooth', v: .11, to: 260, at, pan: p }); }
  update(race, active, dt) {
    if (!this.ready) return; const t = this.ac.currentTime;
    race && race.cars.forEach((c, i) => {
      const e = this.eng[i], v = Math.max(0, c.v), stop = c.mode === 'pit' && c.pit.stage === 'stop';
      const gears = [0, 62, 118, 172, 226, 284, 345, 520]; let G = 1; while (G < 7 && v > gears[G]) G++;
      const lo = gears[G - 1], hi = gears[G]; let rpm = .36 + .62 * ((v - lo * .55) / (hi - lo * .55)); if (v < 8) rpm = race.phase === 'lights' ? .3 + race.lights * .06 + Math.random() * .05 : .22; if (stop) rpm = .25 + (c.pit.result ? .2 * Math.abs(Math.sin(t * 9)) : 0);
      e.rpm += (rpm - e.rpm) * Math.min(1, dt * 16); const f = 62 + e.rpm * 176;
      for (const [o, r] of e.os) o.frequency.setTargetAtTime(f * r, t, .012);
      e.f.frequency.setTargetAtTime(500 + e.rpm * (c.thr ? 3000 : 1000) + (c.ersOn ? 1200 : 0), t, .03);
      e.g.gain.setTargetAtTime(active ? (c.thr ? .17 : .085) * (c.mode === 'cool' ? .5 : 1) : 0, t, .05);
      e.sg.gain.setTargetAtTime(active && !c.off ? Math.max(Math.min(1, c.slide) * .3, c.brk && v > 180 ? .06 : 0) : 0, t, .04);
    });
    if (!active) this.eng.forEach(e => { e.g.gain.setTargetAtTime(0, t, .05); e.sg.gain.setTargetAtTime(0, t, .05); });
    this.crowd.gain.setTargetAtTime(active ? .028 + (this.cheer = Math.max(0, (this.cheer || 0) - dt * .35)) * .17 : 0, t, .15);
  }
  event(e) {
    const p = e.car === 0 ? -.5 : e.car === 1 ? .5 : 0;
    switch (e.type) {
      case 'light': this.tone(440, .22, { v: .2 }); break;
      case 'go': this.tone(880, .65, { v: .2 }); this.cheer = 1; break;
      case 'jump': case 'noDrs': case 'noPit': case 'empty': this.tone(150, .22, { v: .13, pan: p }); break;
      case 'ers': this.tone(320, .35, { type: 'sawtooth', to: 1500, v: .1, pan: p }); break;
      case 'drsReady': this.tone(1180, .07, { v: .1, pan: p }); this.tone(1570, .1, { v: .1, at: .08, pan: p }); break;
      case 'drsOpen': this.noise(.3, { f: 900, to: 5000, v: .22, pan: p }); this.tone(1960, .1, { v: .08, pan: p }); break;
      case 'box': this.tone(740, .1, { type: 'triangle', v: .25, pan: p }); this.tone(560, .16, { type: 'triangle', v: .25, at: .11, pan: p }); break;
      case 'unbox': this.tone(560, .12, { type: 'triangle', v: .2, pan: p }); break;
      case 'worn': this.tone(300, .12, { v: .1, pan: p }); this.tone(300, .12, { v: .1, at: .18, pan: p }); break;
      case 'sel': this.tone(920, .05, { type: 'triangle', v: .2, pan: p }); break;
      case 'derail': this.noise(.7, { f: 1900, to: 700, q: 6, v: .5, pan: p }); this.noise(.9, { f: 500, to: 160, q: .7, v: .4, type: 'lowpass', at: .12, pan: p }); this.tone(620, .8, { type: 'sine', v: .14, to: 180, at: .1, pan: p }); break;
      case 'crash': this.noise(.3, { f: 420, q: .7, v: .65, type: 'lowpass', pan: p }); this.noise(.12, { f: 2600, q: 2, v: .25, pan: p }); break;
      case 'back': this.tone(520, .07, { type: 'triangle', v: .22, pan: p }); this.tone(780, .1, { type: 'triangle', v: .22, at: .08, pan: p }); break;
      case 'pitStop': this.gun(p); this.gun(p, .05); this.noise(.12, { f: 260, v: .35, type: 'lowpass', pan: p }); break;
      case 'pitHit':
        if (e.result === 'perfect') { [784, 1047, 1319].forEach((f, i) => this.tone(f, .12, { type: 'triangle', v: .24, at: i * .07, pan: p })); this.gun(p, .3); this.cheer = .8; }
        else if (e.result === 'good') { this.tone(660, .14, { type: 'triangle', v: .22, pan: p }); this.gun(p, .45); this.gun(p, .95); }
        else {
          this.tone(392, .16, { type: 'sawtooth', v: .12, pan: p }); this.tone(330, .16, { type: 'sawtooth', v: .12, at: .17, pan: p }); this.tone(262, .42, { type: 'sawtooth', v: .12, to: 180, at: .34, pan: p });
          if (e.kind === 0) [.15, .42, .62, .78].forEach((a, i) => this.tone(130, .1, { type: 'sine', v: .5 - i * .1, to: 70, at: a, pan: p }));
          if (e.kind === 1) { for (let i = 0; i < 6; i++) this.noise(.06, { f: 3400, q: 5, v: .3, at: i * .08, pan: p }); this.tone(500, .5, { type: 'sine', v: .2, to: 1300, at: .5, pan: p }); }
          if (e.kind === 2) this.noise(.5, { f: 700, q: 1, v: .7, to: 120, at: .22, pan: p });
          if (e.kind === 3) { this.tone(180, .16, { type: 'sine', v: .55, to: 60, at: .3, pan: p }); this.tone(400, .7, { type: 'sine', v: .16, to: 1200, at: .35, pan: p }); }
          this.gun(p, 2);
        } break;
      case 'pitGo': this.noise(.35, { f: 500, to: 2600, v: .25, pan: p }); break;
      case 'lead': this.cheer = 1; break;
      case 'fastest': [988, 1319].forEach((f, i) => this.tone(f, .1, { type: 'triangle', v: .18, at: i * .09, pan: p })); break;
      case 'last': [880, 880].forEach((f, i) => this.tone(f, .1, { type: 'triangle', v: .16, at: i * .15 })); break;
      case 'finish': this.cheer = 1.6; [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .16, { type: 'triangle', v: .22, at: i * .1 })); break;
      case 'over': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, .2, { type: 'triangle', v: .2, at: .5 + i * .13 })); break;
    }
  }
}
