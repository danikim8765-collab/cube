U('w3', {
  notes: [
    { h: '도플러 효과' },
    { p: '음원이나 관찰자가 움직이면 관찰자가 측정하는 진동수가 달라진다. **서로 가까워지면 진동수가 커지고(높은 소리), 멀어지면 작아진다.**' },
    { ex: R`$$f' = f \cdot \frac{v \pm v_{\text{관찰자}}}{v \mp v_{\text{음원}}}$$
      가까워지는 쪽이면 분자는 $+$, 분모는 $-$` },

    { h: '누가 움직이느냐' },
    { table: [['', '파장', '진동수'],
              ['음원이 움직임', R`앞쪽 $\lambda = \frac{v - v_s}{f}$로 짧아짐, 뒤쪽은 길어짐`, R`$f' = f \cdot \frac{v}{v \mp v_s}$`],
              ['관찰자가 움직임', '변하지 않음', R`$f' = f \cdot \frac{v \pm v_o}{v}$`]] },
    { list: [R`음원 공식 유도: 한 주기 $T$ 동안 파면은 $vT$, 음원은 $v_sT$ 이동 → 앞쪽 파장 $\lambda = vT - v_sT$.`,
             '등속 운동이면 측정 진동수는 거리와 상관없이 **일정**하다.',
             R`음파의 속력 $v$는 매질(공기)이 정한다. 음원이 움직여도 $v$는 그대로다.`] },
    { warn: '측정기 둘이 **같은 속력으로 서로 반대 방향**이면, 둘 다 음원에 다가가거나 둘 다 멀어진다. 관찰자 쪽 인수가 같아서 비를 구할 때 약분된다 (43번).' },

    { h: '그래프에서 속력 읽기' },
    { list: ['거리–시간 그래프의 **기울기 = 속력**.', '거리가 줄어들면 접근, 늘어나면 멀어짐.', '같은 시간 동안 센 마루의 수는 측정한 진동수에 비례한다 (52번).'] },
  ],

  ox: [
    { id: 'w3-ox1', q: '음원이 관찰자에게 다가오면 관찰자가 측정하는 진동수는 커진다.', a: true, exp: '가까워지면 진동수↑.' },
    { id: 'w3-ox2', q: '관찰자만 음원을 향해 움직이면 관찰자가 측정하는 소리의 파장이 짧아진다.', a: false, exp: '관찰자가 움직이면 파장은 그대로, 파면을 만나는 빈도만 커진다.' },
    { id: 'w3-ox3', q: '음원이 움직이면 음원 앞쪽의 파장은 짧아진다.', a: true, exp: R`$\lambda = \frac{v - v_s}{f}$.` },
    { id: 'w3-ox4', q: '음원이 일정한 속력으로 다가오는 동안 측정 진동수는 점점 커진다.', a: false, exp: '속도가 일정하면 측정 진동수도 일정하다.' },
    { id: 'w3-ox5', q: R`정지한 관찰자에게 음원이 속력 $v_s$로 다가올 때 측정 진동수는 $f \cdot \frac{v}{v - v_s}$이다.`, a: true, exp: '음원 공식.' },
    { id: 'w3-ox6', q: '음파의 속력은 음원의 속력에 따라 달라진다.', a: false, exp: '매질이 정한다.' },
  ],

  cards: [
    { id: 'w3-c1', term: '도플러 효과 공식', def: R`$$f' = f \cdot \frac{v \pm v_{\text{관찰자}}}{v \mp v_{\text{음원}}}$$
      가까워지면 커지도록 부호 선택` },
    { id: 'w3-c2', term: '움직이는 음원 앞의 파장', def: R`$$\lambda = \frac{v - v_s}{f} = vT - v_sT$$` },
    { id: 'w3-c3', term: '등속 운동과 도플러', def: '속도가 일정하면 측정 진동수도 일정' },
  ],

  blanks: [
    { id: 'w3-b', title: '도플러 효과 빈칸', lines: [
      '# 도플러 효과',
      '- 음원과 관찰자가 가까워지면 측정 진동수가 {{커진다|증가한다}}.',
      '- 음원이 다가올 때 앞쪽 파장 λ = (v − {{vₛ|vs}})/f',
      '- 관찰자만 움직이면 소리의 {{파장}}은 변하지 않는다.',
      '- 등속 운동이면 측정 진동수는 {{일정하다|일정}}.',
    ] },
  ],

  quiz: [
    { id: 'w3-q38', type: 'mc', orig: true, no: '3단원 38번', img: 'w38',
      q: '다음은 영희가 도플러 효과에 대해 정리한 내용이다. (가)와 (나)에 들어갈 것으로 옳은 것은? (선택지는 (가), (나) 순서)',
      choices: [R`$vT - v_sT$, $\frac{1}{T} \cdot \frac{v}{v - v_s}$`, R`$vT - v_sT$, $\frac{1}{T} \cdot \frac{v - v_s}{v}$`, R`$v_sT - vT$, $\frac{1}{T} \cdot \frac{v}{v_s - v}$`, R`$v_sT - vT$, $\frac{1}{T} \cdot \frac{v_s - v}{v}$`, R`$vT + v_sT$, $\frac{1}{T} \cdot \frac{v + v_s}{v}$`], a: 1,
      exp: R`한 주기 동안 파면은 $vT$, 음원은 $v_sT$ 이동 → 앞쪽 파장 $\lambda = vT - v_sT$.
      $$f = \frac{v}{\lambda} = \frac{1}{T} \cdot \frac{v}{v - v_s}$$`,
      ex: '핵심: 음원이 움직이면 "파장"이 바뀐다.' },
    { id: 'w3-v38a', type: 'mc', no: '38번 변형',
      q: '38번에서 관찰자가 음원의 뒤쪽(음원이 멀어지는 쪽)에 있다면 측정한 파장은?',
      choices: [R`$vT - v_sT$`, R`$vT + v_sT$`, R`$vT$`, R`$v_sT$`], a: 2,
      exp: R`뒤쪽은 파면 사이가 벌어져 $\lambda = vT + v_sT$.` },
    { id: 'w3-v38b', type: 'mc', no: '38번 변형',
      q: R`음원은 정지해 있고 관찰자가 속력 $u$로 음원에 다가가면 측정 진동수는? (음원의 주기 $T$, 음속 $v$)`,
      choices: [R`$\frac{1}{T} \cdot \frac{v + u}{v}$`, R`$\frac{1}{T} \cdot \frac{v}{v - u}$`, R`$\frac{1}{T} \cdot \frac{v - u}{v}$`, R`$\frac{1}{T}$`], a: 1,
      exp: R`관찰자가 움직이면 파장은 그대로이고 파면을 만나는 빈도가 $\frac{v + u}{v}$배.` },

    { id: 'w3-q43', type: 'mc', orig: true, no: '3단원 43번', img: 'w43',
      q: R`그림은 속력이 같고 운동 방향은 서로 반대인 음파 측정기 A, B와 속력이 $v_s$인 음원 S가 $x$축상에서 각각 등속도 운동을 하는 것을 나타낸 것이다. A, B에서 측정한 음파의 진동수는 각각 $f_A$, $f_B$이고, $\frac{f_B}{f_A} = \frac{5}{6}$이다. $v_s$는? (단, S에서 발생하는 음파의 진동수는 일정하고, 음파의 속력은 $v$이다.)`,
      choices: [R`$\frac{v}{9}$`, R`$\frac{v}{11}$`, R`$\frac{v}{15}$`, R`$\frac{v}{19}$`, R`$\frac{v}{21}$`], a: 2,
      exp: R`A, B는 둘 다 S에 다가가거나 둘 다 멀어진다 → 관찰자 인수가 같아 약분 → $\frac{f_B}{f_A} = \frac{\lambda_A}{\lambda_B}$.
      $f_B < f_A$ → S는 A 쪽으로 이동: $\lambda_A = \frac{v - v_s}{f}$, $\lambda_B = \frac{v + v_s}{f}$.
      $$\frac{v - v_s}{v + v_s} = \frac{5}{6} \quad\Rightarrow\quad v = 11v_s \quad\Rightarrow\quad v_s = \frac{v}{11}$$`,
      ex: '그림에 화살표가 없다. "같은 속력, 반대 방향"이 약분의 힌트.' },
    { id: 'w3-v43a', type: 'mc', no: '43번 변형',
      q: R`43번에서 $\frac{f_B}{f_A} = \frac{3}{4}$이라면 $v_s$는?`,
      choices: [R`$\frac{v}{5}$`, R`$\frac{v}{7}$`, R`$\frac{v}{9}$`, R`$\frac{v}{11}$`, R`$\frac{v}{3}$`], a: 2,
      exp: R`$$\frac{v - v_s}{v + v_s} = \frac{3}{4} \quad\Rightarrow\quad 4v - 4v_s = 3v + 3v_s \quad\Rightarrow\quad v_s = \frac{v}{7}$$` },
    { id: 'w3-v43b', type: 'mc', no: '43번 변형',
      q: '43번에서 음원 S의 운동 방향은?',
      choices: [R`A 쪽 ($-x$방향)`, R`B 쪽 ($+x$방향)`, '알 수 없다'], a: 1,
      exp: R`$f_A > f_B$ → A 쪽 파장이 짧다 → S는 A를 향해 움직인다.` },

    { id: 'w3-q49', type: 'mc', orig: true, no: '3단원 49번', img: 'w49',
      q: R`그림 (가)는 수평면에서 정지해 있는 음파 측정기 S와 진동수가 각각 $f_0$, $\frac{4}{3}f_0$인 음파를 발생시키며 직선 운동을 하고 있는 음원 A, B를 나타낸 것이다. 그림 (나)는 (가)의 S로부터 A, B까지의 거리 $s_A$, $s_B$를 각각 시간 $t$에 따라 나타낸 것이다. $t = t_0$일 때 A, B가 발생시킨 음파를 S가 측정한 진동수는 $f_1$로 같고, $t = 3t_0$일 때 B가 발생시킨 음파를 S가 측정한 진동수는 $f_2$이다. $\frac{f_2}{f_1}$은? (단, S, A, B는 동일 직선상에 있고, 음속은 일정하다.)`,
      choices: [R`$\frac{25}{22}$`, R`$\frac{13}{11}$`, R`$\frac{27}{22}$`, R`$\frac{14}{11}$`, R`$\frac{29}{22}$`], a: 4,
      exp: R`$u = \frac{s_0}{t_0}$라 두면: A는 $4t_0$ 동안 $4s_0 \to s_0$, 접근 속력 $\frac{3}{4}u$. B는 $0 \sim 2t_0$ 멀어짐(속력 $u$), $2t_0$ 뒤 접근(속력 $\frac{u}{2}$).
      $t_0$에서: $f_0 \cdot \frac{v}{v - \frac{3}{4}u} = \frac{4}{3}f_0 \cdot \frac{v}{v + u}$ → $v = 6u$.
      $f_1 = \frac{8}{7}f_0$, $f_2 = \frac{4}{3}f_0 \cdot \frac{6}{5.5} = \frac{16}{11}f_0$
      $$\frac{f_2}{f_1} = \frac{16}{11} \times \frac{7}{8} = \frac{14}{11}$$`,
      ex: '핵심: 그래프 기울기 = 속력. 칸 수를 정확히 센다.' },
    { id: 'w3-v49a', type: 'short', no: '49번 변형',
      q: R`49번에서 음속 $v$는 $\frac{s_0}{t_0}$의 몇 배인가?`,
      a: ['6', '6배'], exp: R`$3(v + u) = 4\left(v - \frac{3}{4}u\right)$ → $3v + 3u = 4v - 3u$ → $v = 6u$.` },
    { id: 'w3-v49b', type: 'mc', no: '49번 변형',
      q: R`49번에서 $t = 3t_0$일 때 A의 소리를 S가 측정한 진동수는?`,
      choices: [R`$f_0$`, R`$\frac{8}{7}f_0$`, R`$\frac{16}{11}f_0$`, R`$\frac{6}{5}f_0$`], a: 2,
      exp: R`A는 계속 같은 속력으로 다가오므로 $t_0$일 때와 같은 $\frac{8}{7}f_0$. 등속이면 진동수 일정.` },

    { id: 'w3-q52', type: 'mc', orig: true, no: '3단원 52번', img: 'w52',
      q: R`그림 (가)는 경고음을 내는 비행기 A가 경고음을 내는 관제탑 B를 향해 등속 직선 운동을 하고 있는 것을 나타낸 것이다. A가 정지 상태에서 내는 경고음의 파장과 B가 내는 경고음의 파장은 $\lambda_0$으로 같다. 그림 (나)는 (가)에서 시간 $t$ 동안 A가 측정한 B의 경고음의 변위와 B가 측정한 A의 경고음의 변위를 나타낸 것으로, A가 측정한 마루의 개수는 $n_1$, B가 측정한 마루의 개수는 $n_2$이다. $T$는 B가 측정한 A의 경고음의 이웃한 마루 사이의 시간 간격이다. $T$ 동안 A의 이동 거리가 $\frac{1}{4}\lambda_0$일 때, $\frac{n_1}{n_2}$는? (단, 음파의 속력은 일정하다.)`,
      choices: [R`$\frac{1}{2}$`, R`$\frac{1}{3}$`, R`$\frac{2}{3}$`, R`$\frac{3}{4}$`, R`$\frac{4}{5}$`], a: 4,
      exp: R`A의 속력 $u$. A가 듣는 B(관찰자 접근): $f_1 = f_0 \cdot \frac{v + u}{v}$. B가 듣는 A(음원 접근): $f_2 = f_0 \cdot \frac{v}{v - u}$.
      $T = \frac{1}{f_2} = \frac{v - u}{v f_0}$, $uT = \frac{\lambda_0}{4} = \frac{v}{4f_0}$ → $u(v - u) = \frac{v^2}{4}$ → $u = \frac{v}{2}$.
      $$\frac{n_1}{n_2} = \frac{f_1}{f_2} = \frac{(v + u)(v - u)}{v^2} = \frac{3}{2} \times \frac{1}{2} = \frac{3}{4}$$`,
      ex: '같은 시간 동안 센 마루 수 ∝ 진동수.' },
    { id: 'w3-v52a', type: 'mc', no: '52번 변형',
      q: '52번에서 비행기 A의 속력은 음속의 몇 배인가?',
      choices: [R`$\frac{1}{4}$배`, R`$\frac{1}{3}$배`, R`$\frac{1}{2}$배`, R`$\frac{2}{3}$배`], a: 3,
      exp: R`$\frac{u}{v}\left(1 - \frac{u}{v}\right) = \frac{1}{4}$ → $\frac{u}{v} = \frac{1}{2}$.` },
    { id: 'w3-v52b', type: 'mc', no: '52번 변형',
      q: R`52번에서 A의 속력이 음속의 $\frac{1}{3}$이라면 $\frac{n_1}{n_2}$는?`,
      choices: [R`$\frac{2}{3}$`, R`$\frac{3}{4}$`, R`$\frac{8}{9}$`, R`$\frac{4}{3}$`], a: 3,
      exp: R`$\left(1 + \frac{1}{3}\right)\left(1 - \frac{1}{3}\right) = \frac{4}{3} \times \frac{2}{3} = \frac{8}{9}$.` },
  ],
});
