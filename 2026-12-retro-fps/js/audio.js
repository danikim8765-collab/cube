'use strict';
// 효과음과 배경음악을 모두 WebAudio로 합성한다.
const Sound = (() => {
  let ac, master, sfxBus, musBus, noiseBuf, song = null, step = 0, next = 0, timer = 0, vol = .7, musicOn = true;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); master.gain.value = vol;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.connect(master); musBus = ac.createGain(); musBus.gain.value = musicOn ? .5 : 0; musBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ac.currentTime + .1; timer = setInterval(schedule, 60);
  }
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(out, t, type, f0, f1, v, d, a = .004) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + a + .05); }
  function hiss(out, t, ft, f0, f1, v, d, q = 1, a = .002) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = ft; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); env(g, t, a, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .8); s.stop(t + d + a + .05); }
  function fm(out, t, f, ratio, idx, v, d) { const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(); c.frequency.value = f; m.frequency.value = f * ratio; mg.gain.setValueAtTime(f * idx, t); mg.gain.exponentialRampToValueAtTime(1, t + d); m.connect(mg); mg.connect(c.frequency); env(g, t, .004, v, d); c.connect(g); g.connect(out); c.start(t); m.start(t); c.stop(t + d + .1); m.stop(t + d + .1); }

  const fx = {
    swing: (o, t) => hiss(o, t, 'bandpass', 500, 1800, .35, .14, 2),
    clang: (o, t) => { fm(o, t, 420, 2.76, 3, .4, .3); hiss(o, t, 'highpass', 2000, 900, .3, .06); },
    rivet: (o, t) => { hiss(o, t, 'lowpass', 5200, 500, .75, .1); tone(o, t, 'square', 260, 70, .3, .07); fm(o, t + .02, 1500, 1.41, 2, .1, .09); },
    steam: (o, t) => { hiss(o, t, 'lowpass', 3800, 160, 1.3, .34); tone(o, t, 'sine', 130, 34, 1, .3); hiss(o, t + .28, 'highpass', 5200, 2400, .22, .34); tone(o, t + .58, 'square', 320, 210, .12, .05); tone(o, t + .72, 'square', 210, 330, .12, .05); },
    arc: (o, t) => { tone(o, t, 'sawtooth', 1700, 130, .3, .28); fm(o, t, 240, 7.1, 6, .35, .3); hiss(o, t, 'bandpass', 6000, 1800, .3, .2, 3); },
    boom: (o, t) => { hiss(o, t, 'lowpass', 2200, 70, 1.5, .8); tone(o, t, 'sine', 95, 26, 1.2, .65); },
    empty: (o, t) => tone(o, t, 'square', 1100, 700, .12, .03),
    hit: (o, t) => { hiss(o, t, 'bandpass', 1400, 400, .5, .09, 1.5); tone(o, t, 'triangle', 210, 90, .3, .09); },
    wall: (o, t) => fm(o, t, 1900 + Math.random() * 700, 1.7, 2, .08, .08),
    hurt: (o, t) => { tone(o, t, 'sawtooth', 190, 95, .4, .22); hiss(o, t, 'lowpass', 900, 200, .5, .16); },
    die: (o, t) => { tone(o, t, 'sawtooth', 220, 38, .5, 1.1); for (let i = 0; i < 6; i++) tone(o, t + .3 + i * .12, 'sine', 300 + i * 90, 700 + i * 80, .12, .08); },
    pick: (o, t) => { tone(o, t, 'triangle', 520, 520, .28, .07); tone(o, t + .06, 'triangle', 780, 780, .28, .12); },
    big: (o, t) => [392, 523, 659, 988].forEach((f, i) => fm(o, t + i * .07, f, 2, 1.4, .22, .35)),
    door: (o, t) => { hiss(o, t, 'bandpass', 320, 900, .6, .5, 2); tone(o, t, 'sawtooth', 55, 90, .28, .5); fm(o, t + .5, 170, 1.4, 3, .3, .2); },
    locked: (o, t) => { tone(o, t, 'square', 150, 140, .22, .09); tone(o, t + .13, 'square', 120, 110, .22, .13); },
    sw: (o, t) => { fm(o, t, 300, 3.3, 4, .35, .12); tone(o, t + .1, 'square', 440, 660, .15, .1); },
    lift: (o, t) => { tone(o, t, 'sawtooth', 46, 72, .35, 1); hiss(o, t, 'bandpass', 260, 420, .3, 1, 3); },
    secret: (o, t) => [659, 831, 988, 1319].forEach((f, i) => tone(o, t + i * .09, 'sine', f, f, .22, .4)),
    crabS: (o, t) => { for (let i = 0; i < 4; i++) hiss(o, t + i * .05, 'bandpass', 2600, 1500, .5, .03, 5); }, crabA: (o, t) => { hiss(o, t, 'bandpass', 3200, 900, .8, .07, 4); tone(o, t, 'square', 190, 80, .25, .08); }, crabD: (o, t) => { hiss(o, t, 'bandpass', 1900, 300, .9, .3, 2); fm(o, t, 160, 1.9, 5, .3, .3); },
    lampS: (o, t) => { tone(o, t, 'sawtooth', 88, 140, .35, .5, .08); fm(o, t, 130, .5, 5, .25, .6); }, lampA: (o, t) => { tone(o, t, 'sine', 300, 900, .3, .22); hiss(o, t, 'bandpass', 700, 2400, .35, .22, 3); }, lampD: (o, t) => { tone(o, t, 'sawtooth', 170, 42, .45, .7); hiss(o, t, 'lowpass', 1200, 150, .5, .5); },
    conchS: (o, t) => { tone(o, t, 'sawtooth', 146, 146, .28, .7, .1); tone(o, t, 'sawtooth', 219, 217, .2, .7, .1); }, conchA: (o, t) => { hiss(o, t, 'lowpass', 3000, 300, .7, .13); tone(o, t, 'triangle', 170, 60, .5, .12); }, conchD: (o, t) => { tone(o, t, 'sawtooth', 200, 50, .35, .9); fm(o, t + .2, 260, 1.6, 6, .4, .5); },
    jellyS: (o, t) => [880, 1174, 988].forEach((f, i) => tone(o, t + i * .11, 'sine', f, f * .97, .2, .25)), jellyA: (o, t) => { hiss(o, t, 'bandpass', 7000, 3000, .6, .22, 4); tone(o, t, 'sawtooth', 90, 120, .3, .22); }, jellyD: (o, t) => { tone(o, t, 'sine', 980, 120, .4, .5); hiss(o, t + .1, 'lowpass', 1500, 200, .5, .3); },
    bossS: (o, t) => { tone(o, t, 'sawtooth', 52, 38, .9, 1.8, .2); tone(o, t, 'sawtooth', 78, 55, .6, 1.8, .2); fm(o, t, 60, 1.5, 8, .5, 2); }, bossA: (o, t) => { tone(o, t, 'sawtooth', 140, 60, .5, .3); hiss(o, t, 'bandpass', 900, 2600, .5, .25, 2); }, bossD: (o, t) => { for (let i = 0; i < 6; i++) { hiss(o, t + i * .35, 'lowpass', 1800, 80, 1, .6); tone(o, t + i * .35, 'sine', 110 - i * 9, 26, .9, .5); } },
    tide: (o, t) => { hiss(o, t, 'lowpass', 200, 1500, .8, 1.8, 1, .5); tone(o, t, 'square', 330, 330, .12, .3); tone(o, t + .4, 'square', 330, 330, .12, .3); tone(o, t + .8, 'square', 330, 330, .12, .3); },
    step: (o, t) => hiss(o, t, 'lowpass', 420, 140, .22, .06), splash: (o, t) => hiss(o, t, 'bandpass', 900, 420, .3, .16, 1.4),
  };
  const lastAt = {};
  function play(name, v = 1, pan = 0) {
    if (!ac || !fx[name] || v < .02) return; const t = ac.currentTime; if (t - (lastAt[name] || -1) < .035) return; lastAt[name] = t;
    const g = ac.createGain(); g.gain.value = v * .55; let out = g; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.85, Math.min(.85, pan)); g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus); fx[name](out, t);
  }

  // 곡: 10박 단위의 조수처럼 밀려드는 리듬. 숫자는 음계의 몇 번째 음인지, '.'은 쉼표.
  const songs = [
    { bpm: 92, root: 36.7, sc: [0, 2, 3, 5, 7, 9, 10], bass: '0..0..4..3|0..0..2..1', bell: '7....9..8.|..11..7....|7..6....4.|....9..8..', kick: 'x..x..x...', tick: '.x.xx..x.x', pad: [0, 3] },
    { bpm: 124, root: 41.2, sc: [0, 1, 4, 5, 7, 8, 10], bass: '00.03.00.1|00.04.03.1|55.05.03.1|00.00.4431', bell: '..7...8...|......5.4.|..7.8.9...|7.........', kick: 'x.x..x.x..', tick: 'xxoxxxxoxo', pad: [0, 1] },
    { bpm: 138, root: 32.7, sc: [0, 2, 3, 6, 7, 8, 11], bass: '0.0.30.2.0|0.0.50.4.3|0.0.30.2.0|6.6.50.4.2', bell: '9.8.7.....|....11.9.8|9.8.7...4.|..........', kick: 'x.xx.x.xx.', tick: 'x.oxx.xoxx', pad: [0, 4] },
    { bpm: 70, root: 36.7, sc: [0, 2, 3, 5, 7, 9, 10], bass: '0.........|3.........', bell: '7...4...8.|..9....7..|4....6....|..........', kick: '..........', tick: '..........', pad: [0, 5] },
  ];
  const parse = s => s.split('|').map(r => { const o = []; for (let i = 0; i < r.length && o.length < 10; i++) { if (r[i] === '1' && r[i + 1] === '1' && r.length > 10) { o.push(11); i++; } else o.push(r[i] === '.' ? null : +r[i]); } return o; });
  songs.forEach(s => { s.B = parse(s.bass); s.L = parse(s.bell); });
  const hz = (s, n, oct) => s.root * 2 ** (oct + Math.floor(n / 7) + s.sc[((n % 7) + 7) % 7] / 12);
  function schedule() {
    if (!ac || !song) return; const s = song; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const t = next, i = step % 10, bar = Math.floor(step / 10), D = 30 / s.bpm, b = s.B[bar % s.B.length][i], l = s.L[bar % s.L.length][i], calm = bar % 16 < 4;
      if (b != null) { const f = hz(s, b, 1), o = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; q.type = 'lowpass'; q.Q.value = 6; q.frequency.setValueAtTime(700, t); q.frequency.exponentialRampToValueAtTime(120, t + D * 1.6); env(g, t, .006, .42, D * 1.8); o.connect(q); q.connect(g); g.connect(musBus); o.start(t); o.stop(t + D * 2.4); }
      if (l != null && !calm) { fm(musBus, t, hz(s, l, 3), 3.01, 1.6, .1, D * 4); fm(musBus, t + D * 1.5, hz(s, l, 3), 3.01, 1, .035, D * 3); }
      if (s.kick[i] === 'x') { tone(musBus, t, 'sine', 120, 38, .7, .17); hiss(musBus, t, 'lowpass', 900, 200, .12, .04); }
      if (s.tick[i] === 'x') hiss(musBus, t, 'highpass', 7000, 6000, .06, .035); if (s.tick[i] === 'o') { hiss(musBus, t, 'bandpass', 1500, 900, .3, .13, 1); fm(musBus, t, 310, 2.7, 3, .07, .12); }
      if (i === 0) { const n = s.pad[(bar >> 1) % 2]; for (const k of [0, 2, 4]) tone(musBus, t, 'triangle', hz(s, n + k, 2), hz(s, n + k, 2) * 1.004, .05, D * 9, D * 3); }
      step++; next += D;
    }
  }
  return {
    init, play,
    music(i) { const s = songs[i]; if (song !== s) { song = s; step = 0; if (ac) next = ac.currentTime + .15; } },
    setVol(v) { vol = v; if (master) master.gain.value = v; }, get musicOn() { return musicOn; },
    toggleMusic() { musicOn = !musicOn; if (musBus) musBus.gain.value = musicOn ? .5 : 0; return musicOn; },
    hush(q) { if (musBus) musBus.gain.setTargetAtTime(musicOn ? (q ? .18 : .5) : 0, ac.currentTime, .1); },
  };
})();
