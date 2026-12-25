// voice.hpp — 목소리 하나. 귀와 눈이 같은 함수를 나눠 쓴다.
//   render(v, s, n) 이 돌려주는 z = x + iy 를
//     synth.hpp 는 x→왼쪽, y→오른쪽 스피커로 보내고
//     film.hpp 는 (x, y) 위치에 빛을 찍는다.
//   그래서 크기 = 음량, 모양 = 음색, 회전 = 좌우 이동, 점 = 침묵이다.
#pragma once
#include "shape.hpp"

constexpr int TICK = 200;                      // 조종값은 960 Hz 로 굽는다
constexpr double TPS = double(SRX) / TICK;

struct Ctl {
  float size = 0;            // 크기 = 음량
  float bw = NL - 1;         // 배음의 수 = 또렷함 = 밝기
  float f = 220, f2 = 220;   // 음높이 (f2 는 리사주에서 오른쪽 귀)
  float sx = 1, sy = 1;      // 가로만 / 세로만 = 왼쪽 귀만 / 오른쪽 귀만
  float rot = 0;             // 회전(라디안)
  float px = 0, py = 0;      // 화면 위치 = 직류 성분 = 귀에는 안 들린다
  float lum = 1;             // 빛의 세기
  float gain = 1;            // 믹서 페이더(소리만)
  float gl = 1, gr = 1;      // 좌우 균형(소리만)
  float bright = 1;          // 어택의 밝기(소리만)
  float aux = 0;             // 리사주의 주기 / 색 물들임
};
struct Key { double t; ShapeP s; double mt; };   // t 에 mt 초 동안 s 로 변한다
enum Kind { TABLE, LISS };
enum Style { BEAM, BOLD, SLICES, HIDDEN };

struct Voice {
  Kind kind = TABLE; Style style = BEAM; int scene = 0, id = 0;
  double t0 = 0, t1 = 0;
  std::vector<Key> keys;
  std::function<void(double, Ctl&)> fn;
  // 소리
  float ag = .1f, send = .2f, dry = .5f, dryLP = 1800; char32_t vowel = 0; bool ducked = false;
  // 빛
  RGB col{1, 1, 1}, tint{1, 1, 1}; float width = 1.3f, earMix = 0; bool split = false; int layer = 0;
  // 구운 값
  int64_t k0 = 0; std::vector<Ctl> c; std::vector<double> ph, ph2;

  void bake() {
    k0 = (int64_t)std::floor(t0 * TPS); int n = (int)(std::ceil(t1 * TPS) - k0) + 2; c.resize(n); ph.resize(n); ph2.resize(n);
    for (int i = 0; i < n; i++) { Ctl k; fn((k0 + i) / TPS, k); c[i] = k; if (i) { ph[i] = ph[i - 1] + (c[i - 1].f + k.f) * .5 / TPS; ph2[i] = ph2[i - 1] + (c[i - 1].f2 + k.f2) * .5 / TPS; } }
  }
  bool alive(double t) const { return t >= t0 && t < t1; }
  Ctl at(double t) const {
    double u = t * TPS - k0; int i = std::clamp((int)std::floor(u), 0, (int)c.size() - 2); float f = (float)clamp01(u - i); Ctl r; const float *a = &c[i].size, *b = &c[i + 1].size; float* o = &r.size;
    for (size_t k = 0; k < sizeof(Ctl) / 4; k++) o[k] = a[k] + (b[k] - a[k]) * f; return r;
  }
  void shapes(double t, const Shape*& A, const Shape*& B, float& m) const {
    int k = 0; while (k + 1 < (int)keys.size() && t >= keys[k + 1].t + 1e-6) k++;
    B = keys[k].s.get(); A = k ? keys[k - 1].s.get() : B; m = k ? (float)easeIO(seg(t, keys[k].t, keys[k].t + keys[k].mt), 3) : 1.f;
  }
};

inline cf look(const Shape& s, float bw, int i, float f) {
  int l = std::clamp((int)bw, 0, NL - 2); float g = std::clamp(bw - l, 0.f, 1.f); const cf *a = s.lev[l].data(), *b = s.lev[l + 1].data();
  cf p = a[i] + (a[i + 1] - a[i]) * f; if (g <= 0) return p; cf q = b[i] + (b[i + 1] - b[i]) * f; return p + (q - p) * g;
}

// 192 kHz 샘플 s0..s0+n 을 계산한다. pos 를 주면 화면 위치도 돌려준다.
inline void render(const Voice& v, int64_t s0, int n, cf* out, cf* pos = nullptr, float* pen = nullptr, Ctl* ctl = nullptr) {
  for (int i = 0; i < n;) {
    int64_t s = s0 + i; int64_t k = s / TICK; int j = int(k - v.k0); int m = std::min<int64_t>(n - i, (k + 1) * TICK - s);
    if (j < 0 || j + 1 >= (int)v.c.size()) { for (int q = 0; q < m; q++) { out[i + q] = 0; if (pos) pos[i + q] = 0; if (pen) pen[i + q] = 0; } i += m; continue; }
    const Ctl &a = v.c[j], &b = v.c[j + 1]; const Shape *A = nullptr, *B = nullptr; float mo = 1, mo2 = 1;
    if (v.kind == TABLE) { const Shape *A2, *B2; v.shapes(k / TPS, A, B, mo); v.shapes((k + 1) / TPS - 1e-7, A2, B2, mo2); if (B2 != B) mo2 = mo; }
    double d1 = v.ph[j + 1] - v.ph[j], d2 = v.ph2[j + 1] - v.ph2[j];
    double e1 = (b.f - a.f) * .5 / TPS, e2 = (b.f2 - a.f2) * .5 / TPS;
    for (int q = 0; q < m; q++) {
      float t = float(s + q - k * TICK) / TICK; double w = t * (1 - t);
      double p1 = v.ph[j] + d1 * t - e1 * w; float sz = a.size + (b.size - a.size) * t, r = a.rot + (b.rot - a.rot) * t;
      cf z;
      if (v.kind == LISS) { double p2 = v.ph2[j] + d2 * t - e2 * w; z = {(float)std::cos(TAU * p1), (float)std::sin(TAU * p2)}; if (pen) pen[i + q] = 1; }
      else {
        p1 -= std::floor(p1); float u = float(p1 * TN); int ix = std::min(TN - 1, (int)u); u -= ix; float bw = a.bw + (b.bw - a.bw) * t, M = mo + (mo2 - mo) * t;
        z = look(*B, bw, ix, u); if (M < 1 && A != B) z = look(*A, bw, ix, u) * (1 - M) + z * M;
        if (pen) pen[i + q] = (M < .5f && A ? A : B)->pen[ix];
      }
      z = {z.real() * (a.sx + (b.sx - a.sx) * t), z.imag() * (a.sy + (b.sy - a.sy) * t)};
      if (r != 0) z *= cf(std::cos(r), std::sin(r));
      out[i + q] = z * sz; if (pos) pos[i + q] = {a.px + (b.px - a.px) * t, a.py + (b.py - a.py) * t};
    }
    if (ctl && i == 0) *ctl = a;
    i += m;
  }
}
// 어느 순간의 모양 한 바퀴 (굵은 선·잔상용)
struct Pt { V2 p; float pen; };
inline void cycle(const Voice& v, double t, int M, std::vector<Pt>& o, bool withPos = true) {
  Ctl k = v.at(t); const Shape *A, *B; float m; v.shapes(t, A, B, m); o.resize(M + 1); cf R(std::cos(k.rot), std::sin(k.rot));
  for (int i = 0; i <= M; i++) {
    double u = double(i % M) * TN / M; int ix = (int)u; float f = float(u - ix); cf z = look(*B, k.bw, ix, f); if (m < 1 && A != B) z = look(*A, k.bw, ix, f) * (1 - m) + z * m;
    z = cf(z.real() * k.sx, z.imag() * k.sy) * R * k.size; if (withPos) z += cf(k.px, k.py); o[i] = {{z.real(), z.imag()}, k.bw < 8 ? 1.f : (m < .5f ? A : B)->pen[ix]};   // 배음이 적을 때는 매끈한 고리 하나
  }
}
