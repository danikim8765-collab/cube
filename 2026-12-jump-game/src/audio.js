// 소리: 악보를 직접 짜서 브라우저가 바로 연주한다. 녹음 파일은 없다.
// lead/bass의 숫자는 음계의 몇 번째 음인지, '.'은 쉼, '-'는 앞 음을 늘인다.
const SONGS = [
  { bpm: 66, root: 45, scale: [0, 3, 5, 7, 10], lead: '7--.5-.4 ....6--. 8-.7.5-- ....4.3- 7--.9-.8 ..6---.. 5-.4.2-- ......5.', bass: '0-------0---3--- 2-------4------- 0-------0---3--- 1-------4---2---', lw: 'sine', bw: 'triangle', echo: .45, tick: 0 },
  { bpm: 82, root: 48, scale: [0, 2, 4, 5, 7, 9, 11], lead: '..4.6..5 4-..2... ..3.5..4 2-..1... ..4.6..8 7-6.5... 3.4.5..2 0---....', bass: '0--.0.4. 5--.5.2. 3--.3.0. 4--.4.6. 0--.0.4. 5--.5.7. 1--.1.4. 4--.4.4.', lw: 'triangle', bw: 'triangle', echo: .22, tick: 1 },
  { bpm: 104, root: 50, scale: [0, 2, 3, 5, 7, 8, 11], lead: '7.4.9. 8-.6.. 7.2.4. 3---.. 5.7.9. 11-.9.. 8.6.4. 7---..', bass: '0.4.4. 3.5.5. 0.4.4. 4.6.6. 3.5.5. 0.4.4. 4.6.6. 0.4.0.', lw: 'square', bw: 'triangle', echo: .3, tick: 2 },
  { bpm: 88, root: 53, scale: [0, 2, 4, 6, 7, 9, 11], lead: '4.6.8-.. 9.8.4-.. 3.5.7-.. 8---.... 11.9.8-. 6.8.4-.. 5.6.3-.. 4---....', bass: '0-4-7-4- 5-9-7-4- 1-5-8-5- 4-8-6-4- 0-4-7-4- 5-9-7-4- 3-7-5-3- 4-8-4-1-', lw: 'triangle', bw: 'sine', echo: .4, tick: 0 },
  { bpm: 112, root: 40, scale: [0, 1, 4, 5, 7, 8, 10], lead: '7..8.7.5 4--..... 5..7.5.4 2--..... 7..8.9.8 7.5.4... 3.4.5.2. 0---....', bass: '0.00.0.0 0.00.3.2 5.55.5.4 3.33.2.1 0.00.0.0 5.55.4.3 1.11.1.1 0.0.0...', lw: 'square', bw: 'triangle', echo: .28, tick: 1 },
  null,
  { bpm: 96, root: 55, scale: [0, 2, 4, 5, 7, 9, 10], lead: '4.4.6.7. 9-.7.6.4 5.5.7.8. 7---.... 9.9.8.7. 6-.4.3.2 4.6.5.3. 4---....', bass: '0..4..4. 0..4..4. 3..7..5. 0..4..2. 3..5..5. 0..4..4. 1..4..4. 0..0....', lw: 'square', bw: 'triangle', echo: .3, tick: 1 },
  { bpm: 126, root: 43, scale: [0, 2, 3, 5, 6, 7, 10], lead: '6.5.3.5. 7..6.... 9.7.6.5. 3-...... 6.5.3.2. 0..3.... 4.5.4.3. 0-......', bass: '0.5.3.5. 0.5.3.5. 3.5.6.5. 0.5.3.2. 0.5.3.5. 3.6.5.3. 1.4.5.4. 0.5.0...', lw: 'sine', bw: 'triangle', echo: .18, tick: 2 },
  { bpm: 78, root: 60, scale: [0, 2, 4, 7, 9], lead: '5.7.6.4. 5-..3... 6.8.7.5. 4---.... 7.6.8.9. 7-..5... 4.3.5.2. 5---....', bass: '0---3--- 2---4--- 1---3--- 2---.... 0---4--- 3---2--- 1---2--- 0---....', lw: 'triangle', bw: 'sine', echo: .5, tick: 0 },
  { bpm: 116, root: 52, scale: [0, 2, 4, 5, 7, 9, 11], lead: '7..4..7. 9.8.7... 5..3..5. 6.5.4... 7..4..7. 11.9.7.. 8.6.5.6. 7..7....', bass: '0...4... 0...4... 3...5... 4...1... 0...4... 5...4... 4...6... 0...0...', lw: 'triangle', bw: 'square', echo: .15, tick: 1 },
];
const Snd = {
  ac: null, music: true, sfx: true, song: -1, step: 0, next: 0,
  start() {
    if (this.ac) { this.ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const a = this.ac = new A(); this.out = a.createDynamicsCompressor(); this.out.connect(a.destination);
    this.mg = a.createGain(); this.mg.gain.value = this.music ? .5 : 0; this.mg.connect(this.out);
    this.lp = a.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 5200; this.lp.connect(this.mg);
    this.dl = a.createDelay(1); this.fb = a.createGain(); this.fb.gain.value = .35; this.dl.connect(this.fb); this.fb.connect(this.dl); this.dl.connect(this.lp);
    const n = this.noise = a.createBuffer(1, a.sampleRate * .5, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(() => this.tick(), 50);
  },
  play(n) { if (this.song === n) return; this.song = n; this.step = 0; if (this.ac) this.next = this.ac.currentTime + .15; },
  setMusic(v) { this.music = v; if (this.ac) this.mg.gain.setTargetAtTime(v ? .5 : 0, this.ac.currentTime, .1); },
  note(to, f, t, len, type, vol, send = 0) {
    const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(to);
    if (send) { const s = a.createGain(); s.gain.value = send; g.connect(s); s.connect(this.dl); } o.start(t); o.stop(t + len + .02);
  },
  hiss(to, t, len, f, vol) { const a = this.ac, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t); s.stop(t + len); },
  tick() {
    const s = SONGS[this.song], a = this.ac; if (!s || a.state !== 'running') return;
    const lead = s.L = s.L || s.lead.match(/\d\d(?=-)|[\d.\-]/g), bass = s.B = s.B || s.bass.match(/[\d.\-]/g), d = 30 / s.bpm;
    if (this.next < a.currentTime - 1) this.next = a.currentTime + .1;
    const hz = (deg, oct) => 440 * 2 ** ((s.root + 12 * (oct + Math.floor(deg / s.scale.length)) + s.scale[deg % s.scale.length] - 69) / 12);
    this.dl.delayTime.value = Math.min(.9, d * 1.5);
    while (this.next < a.currentTime + .2) {
      const n = this.step++, t = this.next; this.next += d;
      const held = (arr, i) => { let k = 1; while (k < 8 && arr[(i + k) % arr.length] === '-') k++; return k; };
      const x = lead[n % lead.length], b = bass[n % bass.length];
      if (+x >= 0 && !(Math.floor(n / lead.length) % 3 === 2 && n % 4)) this.note(this.lp, hz(+x, 1), t, d * held(lead, n) * 1.3 + .25, s.lw, s.lw === 'square' ? .055 : .15, s.echo);
      if (+b >= 0) this.note(this.lp, hz(+b, -1), t, d * held(bass, n) * 1.1 + .1, s.bw, .2);
      if (n % 8 === 0) [0, 2, 4].forEach(k => this.note(this.lp, hz((+bass[n % bass.length] || 0) + k, 0), t, d * 7, 'sine', .035, .2));
      if (s.tick === 1 && n % 2) this.hiss(this.lp, t, .05, 7000, .06);
      if (s.tick === 2) this.hiss(this.lp, t, .03, n % 2 ? 2600 : 1700, .16);
    }
  },
  fx(k, v = 0) {
    if (!this.ac || !this.sfx || this.ac.state !== 'running') return; const a = this.ac, t = a.currentTime, o = this.out;
    const sweep = (f0, f1, len, type, vol) => { const s = a.createOscillator(), g = a.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(g); g.connect(o); s.start(t); s.stop(t + len); };
    if (k === 'jump') sweep(190 + v * 80, 420 + v * 340, .16, 'square', .07);
    if (k === 'land') { sweep(150, 70, .09, 'triangle', .22); this.hiss(o, t, .05, 900, .1); }
    if (k === 'bonk') sweep(240, 110, .12, 'square', .08);
    if (k === 'splat') { sweep(200, 45, .35, 'sawtooth', .13); this.hiss(o, t, .25, 500, .4); }
    if (k === 'jet') { this.hiss(o, t, .28, 1500, .35); sweep(300, 700, .2, 'sine', .1); }
    if (k === 'hop') { sweep(330, 900, .15, 'square', .08); this.hiss(o, t, .12, 4200, .2); }
    if (k === 'hook') { this.hiss(o, t, .06, 2600, .3); sweep(500, 1100, .09, 'square', .06); }
    if (k === 'unhook') sweep(420, 760, .1, 'triangle', .14);
    if (k === 'rewind') { sweep(1200, 200, .16, 'sawtooth', .07); sweep(200, 900, .3, 'square', .05); }
    if (k === 'plane') this.hiss(o, t, .4, 3000, .22);
    if (k === 'slam') sweep(700, 160, .14, 'triangle', .16);
    if (k === 'boing') { sweep(130, 520, .22, 'sine', .28); this.hiss(o, t, .08, 400, .3); }
    if (k === 'swing') this.hiss(o, t, .1, 1200, .15);
    if (k === 'shove' || k === 'throw') { sweep(k === 'throw' ? 180 : 320, k === 'throw' ? 620 : 90, .18, 'sawtooth', .12); this.hiss(o, t, .1, 800, .35); }
    if (k === 'lift') sweep(260, 520, .12, 'triangle', .2);
    if (k === 'drop') sweep(420, 210, .1, 'triangle', .16);
    if (k === 'cling') { this.hiss(o, t, .08, 3200, .3); sweep(620, 480, .07, 'triangle', .1); }
    if (k === 'slow') sweep(900, 160, .5, 'triangle', .16);
    if (k === 'bubble') sweep(340, 980, .14, 'sine', .2);
    if (k === 'clear') [0, 4, 7, 12, 16].forEach((n, i) => this.note(o, 392 * 2 ** (n / 12), t + i * .12, .6, 'triangle', .16));
  },
};
