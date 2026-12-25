// film.hpp — 같은 목소리들을 그림으로. 프레임 n 은 n/30 초부터 (n+1)/30 초까지의 소리를 그린 것이다.
#pragma once
#include "canvas.hpp"
#include "score.hpp"

struct Film {
  const Score& S; explicit Film(const Score& s) : S(s) {}

  // ── 빛으로 그리기: 실제 오디오 샘플(192 kHz)이 지나간 자리에 에너지를 뿌린다 ──
  void beam(Canvas& cv, const Voice& v, double te, RGB col, float lum, double back = 0) const {
    te -= back; if (te <= v.t0 + 1e-6) return; Ctl k = v.at(te); if (k.lum <= .002f || lum <= 0) return;
    double cyc = 1, T; if (v.kind == LISS) { double p = k.aux > 0 ? double(k.aux) : 1. / FPS; cyc = std::max(1., std::ceil(1. / FPS / p - 1e-6)); T = cyc * p; } else { cyc = std::max(1., std::ceil(double(k.f) / FPS)); T = cyc / k.f; }
    int n = std::max(8, (int)std::lround(T * SRX)); int64_t s1 = std::llround(te * SRX), s0 = s1 - n; int64_t sv = std::llround(v.t0 * SRX); if (s0 < sv) { int m = int(s1 - sv); if (m < 8) return; cyc *= double(m) / n; n = m; s0 = sv; }
    static thread_local std::vector<cf> z, p; static thread_local std::vector<float> pen; z.resize(n); p.resize(n); pen.resize(n); render(v, s0, n, z.data(), p.data(), pen.data());
    double L = 0; for (int i = 1; i < n; i++) if (pen[i] > .5f) L += std::abs(z[i] + p[i] - z[i - 1] - p[i - 1]); L *= H / 2.;
    const auto& K = Canvas::kernel(v.width); double E = k.lum * lum * 4.2 * K.sigma * std::max(L / cyc, 5.0 * double(K.sigma)) * smooth(L / cyc / 9) / n;   // 크기가 0이면 빛도 없다
    if (!(E > 0)) return; RGB base = col * float(E);
    V2 a = px(z[0].real() + p[0].real(), z[0].imag() + p[0].imag());
    for (int i = 1; i < n; i++) {
      V2 b = px(z[i].real() + p[i].real(), z[i].imag() + p[i].imag()); RGB e = base;
      if (v.earMix > 0) { double dx = std::abs(b.x - a.x), dy = std::abs(b.y - a.y), q = dx * dx / (dx * dx + dy * dy + 1e-9); q = lerp(q, smooth(q), .5); RGB d = EAR_L * float(q * 1.35) + EAR_R * float((1 - q) * 1.35); e = mix(base, d * float(E), v.earMix); }
      if (v.kind == TABLE) { if (k.aux > 0) e = mix(e, v.tint * float(E * 1.25), k.aux); if (pen[i] < .5f) e = e * .5f; }
      cv.line(K, a, b, e); a = b;
    }
  }
  // 흰 글자는 두 귀(다홍·청록)의 빛이 겹친 것. 움직일 때만 어긋나 보인다.
  void beamAuto(Canvas& cv, const Voice& v, double te, float lum = 1) const {
    if (v.split) { beam(cv, v, te, EAR_L, lum, 1. / FPS); beam(cv, v, te, EAR_R, lum, 0); } else beam(cv, v, te, v.col, lum);
  }
  void dot(Canvas& cv, double x, double y, double lum, double sigma = 2.6) const { const auto& K = Canvas::kernel((float)sigma); V2 p = px(x, y); float e = float(lum * 6.2 * K.sigma * K.sigma); cv.dot(K, p.x, p.y, WHITE * e); }

  // ── 굵은 선으로 그리기 ──
  void bold(Canvas& cv, const Voice& v, double te, double r, RGB col, V2 off = {}, int sub = 5, int M = 900, float alpha = 1) const {
    static thread_local std::vector<Pt> q; int used = 0; for (int k = 0; k < sub; k++) {
      double t = te - 1e-4 - (sub - 1 - k) * (.6 / FPS / sub); if (t < v.t0) continue; used++; cycle(v, t, M, q); double kr = r;
      for (int i = 0; i < M; i++) if (q[i].pen > .5f && q[i + 1].pen > .5f) { V2 a = px(q[i].p) , b = px(q[i + 1].p); cv.capsule(a + off, b + off, kr); }
      cv.mergeTmp(1.f / sub);
    }
    if (used) cv.inkCov(col, alpha);
  }

  // ── 리사주의 지난 모습들을 뒤로 밀어 입체로 ──
  void slices(Canvas& cv, const Voice& v, double te) const {
    double fr = te * FPS; double open = smooth(seg(fr, 238, 262)); if (open <= 0) return; const int N = 46; const auto& K = Canvas::kernel(1.0f);
    double yaw = (.55 * std::sin((fr - 238) * .034)) * open, pitch = .16 * std::sin((fr - 238) * .05) * open, end = 1 - seg(fr, 306, 312);
    for (int j = N; j >= 1; j--) {
      double t = te - j * .35 / FPS; if (t < F(236)) continue; Ctl c = v.at(t); double u = t * TPS - v.k0; int i = (int)u; double f = u - i, p1 = lerp(v.ph[i], v.ph[i + 1], f), p2 = lerp(v.ph2[i], v.ph2[i + 1], f); double T = c.aux; int M = std::clamp(int(T * SRX / 2), 240, 1400);
      double z0 = j * .075 * open, dim = std::pow(1 - j / double(N + 1), 1.5) * .105 * end; auto P = [&](int m) { double tt = -T * m / M; double x = std::cos(TAU * (p1 + c.f * tt)) * c.sx, y = std::sin(TAU * (p2 + c.f2 * tt)) * c.sy; double co = std::cos(c.rot), si = std::sin(c.rot); V2 q{x * co - y * si, x * si + y * co}; double X = q.x * std::cos(yaw) - z0 * std::sin(yaw), Z = q.x * std::sin(yaw) + z0 * std::cos(yaw); double Y = q.y * std::cos(pitch) + Z * std::sin(pitch); double s = 2.6 / (2.6 + Z); return px(X * s, Y * s); };
      std::vector<V2> q(M + 1); double L = 0; for (int m = 0; m <= M; m++) { q[m] = P(m); if (m) L += len(q[m] - q[m - 1]); } double E = dim * 4.2 * K.sigma * L / M;
      for (int m = 0; m < M; m++) { V2 d = q[m + 1] - q[m]; double w = d.x * d.x / (d.x * d.x + d.y * d.y + 1e-9); cv.line(K, q[m], q[m + 1], (EAR_L * float(w * 1.4) + EAR_R * float((1 - w) * 1.4)) * float(E)); }
    }
  }

  static RGB inkOn(RGB bg) { return bg.r * .3 + bg.g * .59 + bg.b * .11 > .33 ? INK : CRM; }

  void flat(Canvas& cv, int n, double te) const {   // 부르면 모양이 된다
    static const RGB band[] = {VER, YEL, GRN, BLU, PNK, CYA, CRM}; auto same = [](RGB a, RGB b) { return std::abs(a.r - b.r) + std::abs(a.g - b.g) + std::abs(a.b - b.b) < .05; };
    int c = 0; while (c + 1 < (int)S.pairs.size() && n >= S.pairs[c + 1].on) c++; const Pair& p = S.pairs[c];
    auto content = [&](int id, const Pair& q) {
      bool ans = n >= q.ans; double g = easeOut((n + 1 - q.ans) / 7., 2.5), len_ = std::hypot(q.ex, q.ey); const double r = ans ? lerp(10, 14, seg(n, q.ans, q.ans + 5)) : hangul::u32(q.word).size() == 1 ? 15 : 11; RGB bg = ans ? q.bg2 : q.bg1, ink = ans ? q.ink2 : q.ink1;
      std::vector<const Voice*> vs; for (auto& v : S.v) if (v.scene == 3 && v.layer == id && v.style == BOLD && te > v.t0 && te < v.t1) vs.push_back(&v);
      int J = ans ? 5 : 3; std::vector<RGB> bs; for (int i = 0; bs.size() < 5; i++) { RGB b = band[(i + id * 2 + (ans ? 1 : 4)) % 7]; if (!same(b, bg) && !same(b, ink)) bs.push_back(b); }
      for (int j = J; j >= 1; j--) for (auto* v : vs) { if (ans && v != vs[0] && n >= q.ans + 7) continue; double d = j * r * 1.9 * (ans ? g : .62 * easeOut((te - v->t0) * FPS / 6, 2)); double tb = te - j * .8 / FPS; if (tb <= v->t0) continue; bold(cv, *v, tb, r, bs[j - 1], {q.ex / len_ * d, -q.ey / len_ * d}, 1, 700); }
      for (auto* v : vs) { if (ans && v != vs[0] && n >= q.ans + 7) continue; bold(cv, *v, te, r, ink); }
    };
    auto flood = [&](V2 o, int f0, RGB col) { double u = (n + 1 - f0) / 5.; if (u <= 0) return; cv.disc(o, u >= 1 ? 3000 : 2250 * std::pow(clamp01(u), f0 == 320 ? .92 : 1.25), col); };
    if (c > 0 && n < p.on + 6) { cv.clear(S.pairs[c - 1].bg2); content(c - 1, S.pairs[c - 1]); } else cv.clear(INK);
    if (n < p.ans) { auto sl = Score::layout(p.word, .70, .2); flood(px(c == 0 ? 0 : sl[0].x, 0), p.on, p.bg1); }
    else { cv.clear(p.bg1); flood(px(0, 0), p.ans, p.bg2); }
    dustFlat(cv, n, te, n < p.ans ? p.ink1 : p.ink2);
    content(c, p);
  }
  void dustFlat(Canvas& cv, int n, double te, RGB ink) const {   // 하이햇·박수의 난수 = 점의 좌표
    for (auto& h : S.hits) if ((h.type == HAT || h.type == CLAP) && te > h.t && te < h.t + F(h.type == HAT ? 5 : 8)) {
      Rng r(h.seed + 1); double u = (te - h.t) / F(h.type == HAT ? 5 : 8); int N = h.type == HAT ? 16 : 46; double R = h.type == HAT ? 5 + 5 * h.vel : 9;
      for (int i = 0; i < N; i++) { double x = r.n(), y = r.n(); double q = std::hypot(x, y) + 1e-6; double rr = h.type == HAT ? 1 : (.95 + .35 * easeOut(u, 2)); double X = h.type == HAT ? x * .85 : x / q * rr * (1 + .12 * q) * 1.15, Y = h.type == HAT ? y * .5 : y / q * rr * (.78 + .1 * q); cv.disc(px(X, Y), R * (1 - u * u), ink); }
    }
  }

  void tiles(Canvas& cv, int n, double te) const {
    static const RGB pal[] = {VER, YEL, BLU, PNK, GRN, CRM, CYA, INK}; int g = n < 464 ? 0 : n < 480 ? 1 : 2; cv.clear(g == 0 ? S.pairs.back().bg2 : INK);
    if (g == 0 && n < 452) { }
    for (int s = std::max(0, g - 1); s <= g; s++) {
      if (s < g && n >= S.stages[g].f0 + 5) continue; const Stage& T = S.stages[s]; double grow = easeOut((n + 1 - T.f0) / 5., 2.6); double cw = double(W) / T.nx, ch = double(H) / T.ny;
      for (auto& v : S.v) if (v.scene == 4 + s) {
        int j = v.id, cx = j % T.nx, cy = j / T.nx; double tt = std::min(te, v.t1) - 1e-4; Ctl k = v.at(tt); int q = std::max(0, std::min((T.f1 - T.f0) / 4 - 1, (n - T.f0) / 4)); int qc = (q + (cx + 2 * cy) % 4) / 4; int ci = (cx * 3 + cy * 5 + qc + s) % 8;   // 색은 한 칸이 한 박에 한 번만 바뀐다(번쩍임 방지)
        RGB bg = pal[ci]; double sc = grow * (s == 2 ? k.lum : 1);
        V2 c{(cx + .5) * cw, (cy + .5) * ch}; if (sc > .002) cv.rect(c.x - cw / 2 * sc, c.y - ch / 2 * sc, c.x + cw / 2 * sc, c.y + ch / 2 * sc, bg);
        if (sc > .02 && te > v.t0) bold(cv, v, tt, std::max(1.6, k.size * H / 2 * .052), inkOn(bg), {}, 3, T.nx > 3 ? 420 : 700);
        if (s == 2 && k.lum < .999) dot(cv, (c.x - W / 2.) / (H / 2.), (H / 2. - c.y) / (H / 2.), 1.0 * (1 - k.lum), 2.0);
      }
    }
  }

  void crowd(Canvas& cv, int n, double te) const {
    double fr = te * FPS; // 타일이 남긴 점들
    const Stage& T = S.stages[2]; double f = 1 - seg(fr, 512, 530); if (f > 0) for (int j = 0; j < 32; j++) { double x = ((j % T.nx + .5) / T.nx - .5) * 2 * W / H, y = (.5 - (j / T.nx + .5) / T.ny) * 2; dot(cv, x, y, f, 2.0); }
    for (auto& v : S.v) if (v.scene == 7 && te > v.t0 && te - 1. / FPS < v.t1) {
      double c = seg(fr, 588, 640); if (v.split) { if (te < v.t1) beamAuto(cv, v, te); continue; } double tt = std::min(te, v.t1 - 1e-4); beam(cv, v, tt, v.col, 1.f);
      if (c > .05 && c < 1) for (int j = 1; j <= 5; j++) beam(cv, v, tt - j * .55 / FPS, v.col, .30f * std::pow(.72, j));   // 미끄러지는 음의 꼬리
    }
  }
  void dust(Canvas& cv, double te, const Hit& h, V2 o, double spread, double gain, int maxN) const {
    double u = (te - h.t) / h.dur; if (u <= 0 || u >= 1) return; Rng r(h.seed * 977u + uint32_t(te * FPS)); int N = int(maxN * u * u); double R = spread * (1.05 - u * .95); for (int i = 0; i < N; i++) { double x = r.n(), y = r.n(); const auto& K = Canvas::kernel(1.1f); V2 p = px(o.x + x * R, o.y + y * R * .8); float q = float(r.f()); cv.dot(K, p.x, p.y, mix(EAR_L, EAR_R, q) * float(gain * 9 * r.f())); }
  }

  void frame(int n, Canvas& cv) const {
    double te = double(n + 1) / FPS, fr = n + 1; cv.clear({}); RGB black = hex(0x050508);
    if (n < 320) {
      cv.clear(black);
      for (auto& v : S.v) if (v.scene <= 2 && te > v.t0 && te - 1. / FPS < v.t1) { if (te >= v.t1) continue; if (v.scene == 2 && v.id == 0) slices(cv, v, te); beamAuto(cv, v, te); }
      double d = n < 150 ? .85 + .25 * std::exp(-n / 5.) : 1 - seg(fr, 150, 158); if (n >= 24 && n < 80) d *= 1 - .75 * smooth(seg(fr, 24, 34)); if (n >= 96 && n < 158) d = 0; if (n >= 311) d = 1.15;
      if (d > 0) dot(cv, 0, 0, d);
      for (auto& h : S.hits) if (h.type == RISER && h.t < 11) dust(cv, te, h, {0, 0}, 1.1, .5, 1500);
      cv.bloom(.085f, .92f);
    } else if (n < 448) flat(cv, n, te);
    else if (n < 512) { tiles(cv, n, te); if (n >= 494) cv.bloom(.085f, .92f); }
    else if (n < 640) {
      cv.clear(black); crowd(cv, n, te); for (auto& h : S.hits) if (h.type == RISER && h.t > 11) dust(cv, te, h, {Score::EX, Score::EY}, 1.3, .5, 2600); cv.bloom(float(lerp(.075, .13, seg(fr, 600, 640))), .95f);
    } else if (n < 752) {
      cv.clear(black); double u = te - F(640);
      for (auto& v : S.v) if ((v.scene == 7 || v.scene == 8) && v.style != HIDDEN && te > v.t0 && te - 1e-4 < v.t1) { double tt = std::min(te, v.t1 - 1e-4); if (v.scene == 8 && v.id >= 200) { beam(cv, v, tt, v.col, 1); for (int j = 1; j <= 4; j++) beam(cv, v, tt - j * .5 / FPS, v.col, .42f * std::pow(.62, j)); } else beamAuto(cv, v, tt); }
      float fl = n == 640 ? 1.25f : n == 641 ? .09f : n == 642 ? .012f : 0; for (auto& p : cv.beam) p = p + WHITE * fl;
      { Rng r(4242); double e = std::exp(-u * 1.9); for (int i = 0; i < 900; i++) { double x = r.n(), y = r.n(), s = .25 + 1.5 * easeOut(u / 2.2, 2.4); const auto& K = Canvas::kernel(1.1f); double tw = .5 + .5 * std::sin(u * 20 * (1 + rnd(i)) + i); V2 p = px(Score::EX + x * s, Score::EY + y * s); cv.dot(K, p.x, p.y, mix(EAR_L, EAR_R, float(rnd(i, 3))) * float(6.5 * e * tw)); } }
      for (auto& h : S.hits) if (h.type == HAT && te > h.t && te < h.t + F(5)) { Rng r(h.seed + 1); double e = 1 - (te - h.t) / F(5); const auto& K = Canvas::kernel(1.5f); for (int i = 0; i < 60; i++) { double x = r.n(), y = r.n(); V2 p = px(x * .9, y * .5); cv.dot(K, p.x, p.y, mix(EAR_L, EAR_R, float(rnd(i, h.seed))) * float(22 * h.vel * e * e)); } }   // 하이햇의 난수 = 반짝임
      cv.bloom(.115f, .95f);
    } else {
      cv.clear(black); for (auto& v : S.v) if (v.scene == 9 && te > v.t0 && te - 1e-4 < v.t1) beamAuto(cv, v, std::min(te, v.t1 - 1e-4));
      if (n < 758) { for (auto& v : S.v) if (v.scene == 8 && v.style != HIDDEN && v.id != 0 && v.id != 100 && v.id != 40 && v.id != 140) beam(cv, v, F(752) - 1e-4, v.col, float(std::pow(.45, n - 751))); }
      cv.bloom(.095f, .93f);
    }
  }
};
