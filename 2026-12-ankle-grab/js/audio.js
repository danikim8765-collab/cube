// 소리. 파일 없이 그 자리에서 합성한다.
(function (G) {
  'use strict';
  let ac = null, out = null, mus = null, noise = null, on = true, song = null, next = 0, step = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ac = new C(); } catch (e) { return; }
    const cp = ac.createDynamicsCompressor(); cp.connect(ac.destination); out = ac.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(cp); mus = ac.createGain(); mus.gain.value = 0.34; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(f0, f1, dur, type, vol, at, dst) {
    if (!ac) return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(dst || out); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(dur, f0, f1, vol, type, at, dst) {
    if (!ac) return; const t = at || ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(dst || out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const last = {};
  const FX = {
    jump: e => tone(e.i ? 330 : 380, e.i ? 640 : 720, 0.13, 'square', 0.09), djump: () => tone(520, 1040, 0.15, 'square', 0.1), wjump: () => tone(420, 820, 0.12, 'square', 0.1),
    land: e => { if ((e.v || 0) > 380) hiss(0.07, 500, 120, 0.16); }, die: () => { tone(700, 70, 0.5, 'sawtooth', 0.2); tone(300, 40, 0.6, 'square', 0.12); hiss(0.25, 3000, 200, 0.25); },
    boom: () => { hiss(0.55, 1800, 60, 0.75); tone(130, 30, 0.5, 'sine', 0.6); }, grab: () => { tone(200, 420, 0.09, 'triangle', 0.3); }, throw: () => { hiss(0.22, 700, 3600, 0.25, 'bandpass'); tone(260, 700, 0.2, 'triangle', 0.22); }, whiff: () => hiss(0.08, 2400, 900, 0.09, 'bandpass'),
    escape: () => { tone(500, 1200, 0.16, 'triangle', 0.28); }, mash: () => tone(240 + Math.random() * 90, 180, 0.04, 'square', 0.07), stomp: () => { tone(240, 90, 0.12, 'square', 0.2); tone(520, 900, 0.1, 'triangle', 0.2); }, bump: () => { tone(150, 60, 0.12, 'sine', 0.45); hiss(0.06, 900, 200, 0.2); }, slam: () => { tone(120, 40, 0.16, 'sine', 0.5); hiss(0.1, 700, 100, 0.3); },
    box: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.11, 'square', 0.1, ac.currentTime + i * 0.055)), use: () => { tone(880, 1320, 0.14, 'triangle', 0.25); }, far: () => tone(200, 160, 0.12, 'square', 0.1), nope: () => tone(180, 140, 0.12, 'square', 0.1),
    lever: () => { tone(900, 500, 0.05, 'square', 0.14); tone(300, 200, 0.12, 'square', 0.12, ac.currentTime + 0.05); }, warn: () => { for (let i = 0; i < 3; i++) tone(1250, 1250, 0.05, 'square', 0.12, ac.currentTime + i * 0.09); }, spikeup: () => tone(300, 1800, 0.08, 'sawtooth', 0.16), bridge: () => { hiss(0.16, 1500, 200, 0.3); tone(220, 60, 0.25, 'square', 0.15); }, crack: () => hiss(0.1, 2600, 700, 0.14, 'bandpass'),
    rock: () => tone(90, 50, 0.3, 'sawtooth', 0.25), quake: () => { tone(80, 28, 0.35, 'sine', 0.7); hiss(0.25, 400, 60, 0.4); }, cannon: () => { hiss(0.35, 1200, 80, 0.7); tone(160, 40, 0.35, 'sine', 0.6); }, load: () => tone(140, 320, 0.4, 'triangle', 0.28), fuse: () => hiss(0.5, 5000, 3500, 0.08, 'highpass'),
    freeze: () => [1568, 2093, 2637].forEach((f, i) => tone(f, f * 0.98, 0.25, 'sine', 0.13, ac.currentTime + i * 0.04)), thaw: () => hiss(0.15, 5000, 1500, 0.2, 'highpass'), shieldpop: () => { tone(1200, 300, 0.25, 'triangle', 0.3); }, dash: () => hiss(0.16, 900, 4200, 0.28, 'bandpass'), pull: () => tone(120, 900, 0.3, 'sawtooth', 0.14), phase: () => { tone(900, 300, 0.4, 'sine', 0.2); }, hooked: () => tone(1500, 500, 0.12, 'square', 0.14),
    swapped: () => { tone(400, 1200, 0.18, 'triangle', 0.25); tone(1200, 400, 0.18, 'triangle', 0.25); }, rev: () => { tone(700, 350, 0.18, 'sine', 0.25); tone(350, 700, 0.18, 'sine', 0.25, ac.currentTime + 0.18); }, flip: () => { tone(200, 900, 0.3, 'triangle', 0.3); }, spring: () => tone(180, 1100, 0.24, 'triangle', 0.32), trick: () => tone(900, 200, 0.16, 'square', 0.16), spawn: () => tone(330, 660, 0.12, 'triangle', 0.16),
    check: () => [784, 1175].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.24, ac.currentTime + i * 0.08)), empty: () => { tone(170, 120, 0.1, 'square', 0.12); tone(150, 100, 0.12, 'square', 0.12, ac.currentTime + 0.11); }, swhit: e => tone(e.on ? 400 : 800, e.on ? 800 : 400, 0.1, 'square', 0.16), onoff: e => { tone(e.on ? 523 : 392, e.on ? 1047 : 196, 0.2, 'triangle', 0.32); hiss(0.08, 2400, 600, 0.18); },
    gate: () => [392, 523, 659].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.22, ac.currentTime + i * 0.08)), betray: () => [440, 415, 392, 311].forEach((f, i) => tone(f, f, 0.26, 'sawtooth', 0.15, ac.currentTime + i * 0.13)), near: () => [494, 466, 440, 415].forEach((f, i) => tone(f, i === 3 ? 380 : f, i === 3 ? 0.7 : 0.2, 'sawtooth', 0.16, ac.currentTime + 0.12 + i * 0.22)),
    win: () => [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => tone(f, f, i === 6 ? 0.6 : 0.16, 'square', 0.14, ac.currentTime + i * 0.11)), count: () => tone(523, 523, 0.13, 'square', 0.16), go: () => tone(1047, 1047, 0.4, 'square', 0.18), ui: () => tone(660, 720, 0.05, 'square', 0.08), ok: () => { tone(660, 660, 0.07, 'square', 0.1); tone(990, 990, 0.12, 'square', 0.1, ac.currentTime + 0.07); }
  };
  // 16박 반복 배경음. 맵마다 음계와 빠르기를 바꾼다.
  const SONGS = { menu: [0, 126, [0, 4, 7, 9, 12]], tower: [0, 142, [0, 4, 7, 9, 12]], hell: [-4, 150, [0, 3, 6, 7, 10]], betray: [2, 138, [0, 4, 7, 11, 12]], lava: [-2, 154, [0, 3, 7, 8, 12]], ice: [5, 132, [0, 2, 7, 9, 14]], dark: [-5, 108, [0, 3, 7, 10, 12]], flip: [3, 140, [0, 2, 4, 7, 11]], onoff: [1, 146, [0, 2, 4, 7, 9]] };
  const MEL = [[0, -1, 2, -1, 3, 2, -1, 1, 2, -1, 0, -1, 1, -1, 2, -1], [4, -1, 3, -1, 2, -1, 3, -1, 1, 2, -1, 0, -1, -1, 1, -1], [0, 0, -1, 2, -1, 2, 3, -1, 4, -1, 3, 2, -1, 1, -1, -1], [2, -1, 2, 1, -1, 0, -1, 1, 2, 3, -1, 4, -1, -1, -1, -1]], BASS = [0, 0, 5, 7];
  function music() {
    if (!ac || !song || !on) return; const [root, bpm, sc] = song, d = 60 / bpm / 2; if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.12) {
      const bar = (step >> 4) % 4, s = step % 16, f = n => 220 * Math.pow(2, (n + root) / 12), b = BASS[bar], m = MEL[(bar + (step >> 6)) % 4][s];
      if (s % 4 === 0) tone(f(b - 12), f(b - 12), d * 1.6, 'triangle', 0.5, next, mus); else if (s % 4 === 2) tone(f(b), f(b), d * 0.7, 'triangle', 0.26, next, mus);
      if (m >= 0) tone(f(sc[m] + 12), f(sc[m] + 12), d * 1.1, 'square', 0.12, next, mus); if (s % 8 === 4) hiss(0.09, 3000, 900, 0.22, 'bandpass', next, mus); if (s % 2 === 0) hiss(0.03, 9000, 7000, 0.07, 'highpass', next, mus); if (s % 8 === 0) tone(140, 45, 0.13, 'sine', 0.6, next, mus);
      next += d; step++;
    }
  }
  G.audio = { init, music, play(k, e) { if (!ac || !on || !FX[k]) return; const t = ac.currentTime; if (t - (last[k] || 0) < 0.03) return; last[k] = t; FX[k](e || {}); }, song(k) { song = SONGS[k] || null; step = 0; next = 0; }, mute(v) { on = !v; if (out) out.gain.value = on ? 0.5 : 0; }, get muted() { return !on; } };
})(globalThis.Game = globalThis.Game || {});
