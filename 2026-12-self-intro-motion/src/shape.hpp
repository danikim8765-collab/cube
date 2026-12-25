// shape.hpp — "모양 = 파형".
// 하나의 Shape는 닫힌 경로를 한 바퀴 도는 2048개의 복소수 z = x + iy 다.
//   x 를 왼쪽 스피커로, y 를 오른쪽 스피커로 보내면 그 모양의 '음색'이 된다.
//   배음을 하나씩 더할수록(대역폭 level↑) 타원이 원래 모양으로 또렷해지고, 소리도 똑같이 밝아진다.
#pragma once
#include "core.hpp"

constexpr int TN = 2048;
constexpr int NL = 16;
constexpr float LEVEL_H[NL] = {.30f, .8f, 1.4f, 2.2f, 3.3f, 5, 7, 10, 15, 22, 33, 50, 75, 110, 180, 1e9f};

struct Stroke { std::vector<V2> p; };
using Strokes = std::vector<Stroke>;

inline void fft(std::vector<std::complex<double>>& a, bool inv) {
  int n = (int)a.size();
  for (int i = 1, j = 0; i < n; i++) { int b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) std::swap(a[i], a[j]); }
  for (int L = 2; L <= n; L <<= 1) {
    double an = TAU / L * (inv ? 1 : -1);
    for (int i = 0; i < n; i += L) for (int k = 0; k < L / 2; k++) {
      auto w = std::polar(1.0, an * k); auto u = a[i + k], v = a[i + k + L / 2] * w; a[i + k] = u + v; a[i + k + L / 2] = u - v;
    }
  }
  if (inv) for (auto& x : a) x /= n;
}

struct Shape {
  std::vector<cf> lev[NL];
  std::vector<float> pen;     // 1 = 획, 0 = 펜을 든 이동(귀선)
  double length = 1;          // 획 길이의 합 (빛의 밝기 보정용)
};

// 획들을 순서대로 잇는다. 획 사이는 빠르게 건너뛴다(브라운관의 귀선처럼 희미하게 남는다).
inline std::shared_ptr<Shape> makeShape(const Strokes& st, double jumpSpeed = 14) {
  struct Seg { V2 a, b; double t; bool pen; };
  std::vector<Seg> sg; double L = 0;
  auto add = [&](V2 a, V2 b, bool pen) {
    double d = len(b - a); if (d < 1e-9) return;
    sg.push_back({a, b, pen ? d : d / jumpSpeed + .012, pen}); if (pen) L += d;
  };
  for (size_t i = 0; i < st.size(); i++) {
    for (size_t k = 1; k < st[i].p.size(); k++) add(st[i].p[k - 1], st[i].p[k], true);
    add(st[i].p.back(), st[(i + 1) % st.size()].p.front(), false);
  }
  double T = 0; for (auto& s : sg) T += s.t;
  auto sh = std::make_shared<Shape>(); sh->length = L; sh->pen.resize(TN);
  std::vector<std::complex<double>> z(TN);
  size_t k = 0; double acc = 0;
  for (int i = 0; i < TN; i++) {
    double u = T * i / TN;
    while (k + 1 < sg.size() && u >= acc + sg[k].t) acc += sg[k++].t;
    double f = clamp01((u - acc) / sg[k].t); if (!sg[k].pen) f = smooth(f);
    V2 p = sg[k].a + (sg[k].b - sg[k].a) * f; z[i] = {p.x, p.y}; sh->pen[i] = sg[k].pen;
  }
  auto Z = z; fft(Z, false);
  for (int l = 0; l < NL; l++) {
    sh->lev[l].resize(TN + 1);
    if (l == NL - 1) { for (int i = 0; i < TN; i++) sh->lev[l][i] = cf(z[i]); }
    else {
      auto Y = Z;
      for (int i = 0; i < TN; i++) {
        double f = std::abs(i <= TN / 2 ? i : i - TN); double q = std::max(0.0, f - 1) / LEVEL_H[l];
        Y[i] *= std::exp(-q * q);
      }
      fft(Y, true); for (int i = 0; i < TN; i++) sh->lev[l][i] = cf(Y[i]);
    }
    sh->lev[l][TN] = sh->lev[l][0];
  }
  sh->pen.push_back(sh->pen[0]);
  return sh;
}
using ShapeP = std::shared_ptr<Shape>;

// ── 획 만들기 도구 ─────────────────────────────────────────────
inline Stroke poly(std::vector<V2> p) { return {p}; }
inline Stroke arc(double cx, double cy, double rx, double ry, double a0, double a1, int n = 64) {
  Stroke s; for (int i = 0; i <= n; i++) { double a = (a0 + (a1 - a0) * i / n) * PI / 180; s.p.push_back({cx + rx * std::cos(a), cy + ry * std::sin(a)}); }
  return s;
}
inline Stroke circle(double cx, double cy, double r, double start = 90) { return arc(cx, cy, r, r, start, start + 360); }
// 점들을 지나는 부드러운 곡선(centripetal에 가까운 Catmull-Rom)
inline Stroke curve(const std::vector<V2>& q, bool closed = false, int n = 14) {
  Stroke s; int m = (int)q.size();
  auto at = [&](int i) { return closed ? q[((i % m) + m) % m] : q[std::clamp(i, 0, m - 1)]; };
  for (int i = 0; i < (closed ? m : m - 1); i++) {
    V2 a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    double t0 = 0, t1 = t0 + std::sqrt(len(b - a) + 1e-6), t2 = t1 + std::sqrt(len(c - b) + 1e-6), t3 = t2 + std::sqrt(len(d - c) + 1e-6);
    for (int k = 0; k < n; k++) {
      double t = t1 + (t2 - t1) * k / n;
      V2 A1 = a * ((t1 - t) / (t1 - t0)) + b * ((t - t0) / (t1 - t0)), A2 = b * ((t2 - t) / (t2 - t1)) + c * ((t - t1) / (t2 - t1)), A3 = c * ((t3 - t) / (t3 - t2)) + d * ((t - t2) / (t3 - t2));
      V2 B1 = A1 * ((t2 - t) / (t2 - t0)) + A2 * ((t - t0) / (t2 - t0)), B2 = A2 * ((t3 - t) / (t3 - t1)) + A3 * ((t - t1) / (t3 - t1));
      s.p.push_back(B1 * ((t2 - t) / (t2 - t1)) + B2 * ((t - t1) / (t2 - t1)));
    }
  }
  s.p.push_back(closed ? q[0] : q.back());
  return s;
}
inline Strokes xform(Strokes s, double sx, double sy, double ox = 0, double oy = 0) {
  for (auto& k : s) for (auto& p : k.p) p = {p.x * sx + ox, p.y * sy + oy};
  return s;
}
// 가운데 정렬 + 최대 반경 1로 맞춤
inline Strokes normalize(Strokes s, double r = 1) {
  double x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (auto& k : s) for (auto& p : k.p) { x0 = std::min(x0, p.x); x1 = std::max(x1, p.x); y0 = std::min(y0, p.y); y1 = std::max(y1, p.y); }
  double m = std::max(x1 - x0, y1 - y0) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (auto& k : s) for (auto& p : k.p) p = {(p.x - cx) / m * r, (p.y - cy) / m * r};
  return s;
}
