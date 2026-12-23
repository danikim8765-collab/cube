// 위에서 본 F1 차. 길이 46, 폭 20 단위로 그리며 +x가 앞이다. 메뉴에서는 10배쯤 키워 쓴다.
const logoPath = {};
function drawTyre(g, x, y, l, w, a, color, wear) {
  g.save(); g.translate(x, y); g.rotate(a);
  const r = Math.min(1.3, w * 0.3);
  g.fillStyle = '#17171c'; g.beginPath(); g.roundRect(-l / 2, -w / 2, l, w, r); g.fill();
  const m = g.createLinearGradient(-l / 2, 0, l / 2, 0);
  m.addColorStop(0, 'rgba(255,255,255,0)'); m.addColorStop(.5, 'rgba(255,255,255,.17)'); m.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = m; g.fillRect(-l / 2 + .4, -w / 2 + .5, l - .8, w - 1);
  g.fillStyle = color; const t = w * 0.13;
  g.fillRect(-l / 2 + r, -w / 2 + .35, l - 2 * r, t); g.fillRect(-l / 2 + r, w / 2 - .35 - t, l - 2 * r, t);
  if (wear > 0.35) {           // 닳으면 허옇게 일어난다
    g.fillStyle = `rgba(196,188,180,${(wear - 0.35) * 0.75})`;
    for (let i = 0; i < 5; i++) g.fillRect(-l / 2 + 1 + i * (l - 2) / 5, -w * .24 + (i % 2) * w * .2, l * .13, w * .22);
  }
  g.restore();
}

function drawCar(g, o) {
  const t = o.team, col = COMPOUNDS[o.comp].color, wear = o.wear || 0, big = o.big;
  const P = f => { g.beginPath(); f(); };
  // 서스펜션
  g.strokeStyle = '#22222a'; g.lineWidth = .55; g.lineCap = 'round';
  P(() => { for (const s of [-1, 1]) { g.moveTo(9.5, s * 1.6); g.lineTo(13.6, s * 7); g.moveTo(14.8, s * 1.4); g.lineTo(13.8, s * 7); g.moveTo(-11, s * 2); g.lineTo(-14.6, s * 7); g.moveTo(-17, s * 1.5); g.lineTo(-14.8, s * 7); } }); g.stroke();
  // 앞날개
  g.fillStyle = t.c3;
  P(() => { g.moveTo(22.6, -1.5); g.lineTo(20.4, -9.6); g.lineTo(17.6, -9.6); g.lineTo(18.6, -1.4); g.lineTo(18.6, 1.4); g.lineTo(17.6, 9.6); g.lineTo(20.4, 9.6); g.lineTo(22.6, 1.5); g.closePath(); }); g.fill();
  g.fillStyle = t.c;
  P(() => { for (const s of [-1, 1]) { g.moveTo(22.9, s * 1.2); g.lineTo(20.9, s * 9.6); g.lineTo(19.7, s * 9.6); g.lineTo(20.9, s * 1.2); g.closePath(); } }); g.fill();
  g.strokeStyle = t.c2; g.lineWidth = .4; P(() => { for (const s of [-1, 1]) { g.moveTo(19.3, s * 2.2); g.lineTo(18.3, s * 9.2); } }); g.stroke();
  g.fillStyle = t.c2; g.fillRect(17.3, -10.1, 4, .8); g.fillRect(17.3, 9.3, 4, .8);
  // 바닥
  g.fillStyle = '#1d1d25';
  P(() => { g.moveTo(8.5, -3); g.lineTo(5, -7.4); g.lineTo(-10.5, -7.6); g.lineTo(-17.5, -4.6); g.lineTo(-19, -4.6); g.lineTo(-19, 4.6); g.lineTo(-17.5, 4.6); g.lineTo(-10.5, 7.6); g.lineTo(5, 7.4); g.lineTo(8.5, 3); g.closePath(); }); g.fill();
  // 바퀴
  const st = (o.steer || 0) * 0.34;
  drawTyre(g, 13.8, -8, 7.8, 3.9, st, col, wear); drawTyre(g, 13.8, 8, 7.8, 3.9, st, col, wear);
  drawTyre(g, -14.6, -7.9, 8.6, 4.8, 0, col, wear); drawTyre(g, -14.6, 7.9, 8.6, 4.8, 0, col, wear);
  // 차체
  const body = () => {
    g.moveTo(21.6, -1.1); g.quadraticCurveTo(22.7, 0, 21.6, 1.1);
    g.lineTo(9, 2.5); g.lineTo(6.2, 3.1); g.quadraticCurveTo(4.8, 6.5, 1.5, 6.7);
    g.quadraticCurveTo(-5, 6.6, -9.5, 3.6); g.quadraticCurveTo(-13, 2, -19, 1.5); g.lineTo(-19, -1.5);
    g.quadraticCurveTo(-13, -2, -9.5, -3.6); g.quadraticCurveTo(-5, -6.6, 1.5, -6.7);
    g.quadraticCurveTo(4.8, -6.5, 6.2, -3.1); g.lineTo(9, -2.5); g.closePath();
  };
  g.fillStyle = t.c; P(body); g.fill();
  g.save(); P(body); g.clip();
  // 팀별 무늬
  g.fillStyle = t.c2;
  if (t.style === 'arrow') { P(() => { g.moveTo(22, 0); g.lineTo(9, -1.3); g.lineTo(5.5, -2.5); g.lineTo(-6, -8); g.lineTo(-10, -8); g.lineTo(3.5, 0); g.lineTo(-10, 8); g.lineTo(-6, 8); g.lineTo(5.5, 2.5); g.lineTo(9, 1.3); g.closePath(); }); g.fill(); }
  if (t.style === 'split') { g.fillRect(-20, .1, 45, 9); g.fillStyle = t.c; g.fillRect(-20, 1.7, 45, .8); }
  if (t.style === 'band') { g.fillRect(-7, -9, 3, 18); g.fillRect(-2.6, -9, 1.2, 18); g.fillRect(14.5, -4, 2.2, 8); P(() => { g.moveTo(-20, -.7); g.lineTo(-7, -1); g.lineTo(-7, 1); g.lineTo(-20, .7); }); g.fill(); }
  if (t.style === 'wave') { for (const s of [-1, 1]) { P(() => { g.moveTo(7, s * 7); g.bezierCurveTo(2, s * 2.6, -3, s * 7, -9, s * 2); g.lineTo(-9, s * 3.3); g.bezierCurveTo(-3, s * 8.4, 2, s * 4.2, 6, s * 8); }); g.fill(); } P(() => { g.moveTo(22, 0); g.lineTo(11, -1.2); g.lineTo(11, 1.2); }); g.fill(); }
  // 아래쪽 그늘, 위쪽 밝은 모서리
  g.fillStyle = 'rgba(10,8,40,.2)'; P(() => { g.moveTo(22, .9); g.lineTo(6, 2); g.quadraticCurveTo(3, 4.6, -4, 4.4); g.lineTo(-20, .8); g.lineTo(-20, 9); g.lineTo(22, 9); }); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; P(() => { g.moveTo(21, -1); g.lineTo(6, -2.7); g.quadraticCurveTo(4, -6, 1, -6.2); g.quadraticCurveTo(-5, -6, -9, -3.5); g.lineTo(-9, -8); g.lineTo(21, -8); }); g.fill();
  g.restore();
  // 사이드포드 흡입구
  g.fillStyle = '#12121a'; P(() => { for (const s of [-1, 1]) { g.moveTo(5.6, s * 3.5); g.lineTo(4.2, s * 6); g.lineTo(3.2, s * 6.1); g.lineTo(4.4, s * 3.4); g.closePath(); } }); g.fill();
  // 엔진 덮개
  g.fillStyle = t.c3; P(() => { g.moveTo(-1, -1.5); g.quadraticCurveTo(-8, -1.3, -18.5, -.45); g.lineTo(-18.5, .45); g.quadraticCurveTo(-8, 1.3, -1, 1.5); g.closePath(); }); g.fill();
  // 조종석, 헬멧, 헤일로
  g.fillStyle = '#101018'; P(() => g.ellipse(2.3, 0, 4.3, 2.2, 0, 0, 7)); g.fill();
  g.fillStyle = o.helmet || t.c2; P(() => g.arc(1.4, 0, 1.9, 0, 7)); g.fill();
  g.fillStyle = t.c3; P(() => { g.arc(1.4, 0, 1.9, -.75, .75); g.closePath(); }); g.fill();
  if (big) { g.fillStyle = 'rgba(255,255,255,.55)'; P(() => g.arc(.8, -.8, .5, 0, 7)); g.fill(); }
  g.strokeStyle = '#2b2b36'; g.lineWidth = .75; P(() => { g.moveTo(-.6, -2.5); g.quadraticCurveTo(4.6, -2.8, 5.4, 0); g.quadraticCurveTo(4.6, 2.8, -.6, 2.5); g.moveTo(5.4, 0); g.lineTo(7, 0); }); g.stroke();
  // 거울
  g.fillStyle = t.c3; g.fillRect(4.6, -5, .9, 1.5); g.fillRect(4.6, 3.5, .9, 1.5);
  // 뒷날개. DRS가 열리면 날개가 얇아지며 틈이 보인다
  g.fillStyle = '#14141c'; g.fillRect(-23, -8.8, 5, 17.6);
  g.fillStyle = t.c3; g.fillRect(-19.3, -8.8, 1.4, 17.6);
  if (o.drs) { g.fillStyle = '#42e07a'; g.fillRect(-21.3, -8, 1.1, 16); g.fillStyle = t.c; g.fillRect(-23, -8.6, .9, 17.2); }
  else { g.fillStyle = t.c; g.fillRect(-23, -8.6, 3.3, 17.2); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-23, -8.6, .6, 17.2); }
  g.fillStyle = t.c2; g.fillRect(-23.2, -9.5, 5.6, .9); g.fillRect(-23.2, 8.6, 5.6, .9);
  if (big) {
    g.save(); g.translate(-21.3, 0); g.rotate(-Math.PI / 2); g.scale(.125, .125); g.translate(-12, -12);
    g.fillStyle = t.id === 'yuja' ? t.c2 : '#fff'; if (!o.drs) g.fill(logoPath[t.id] ||= new Path2D(t.logo), 'evenodd'); g.restore();
    g.save(); g.translate(12.5, 0); g.rotate(Math.PI / 2); g.fillStyle = t.style === 'band' ? t.ink : t.c3; g.font = '2.600px "Black Han Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.num, 0, .1); g.restore();
  }
  // 후미등
  g.fillStyle = o.ers ? '#5ff2ff' : o.brk ? '#ff3b30' : '#8c1a1a'; g.fillRect(-23.8, -.9, 1.2, 1.8);
}
