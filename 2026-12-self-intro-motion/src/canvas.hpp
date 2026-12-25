// canvas.hpp — 그림 한 장. 빛(HDR 가산)과 면(덮어 칠하기)을 픽셀 단위로 직접 계산한다.
#pragma once
#include "core.hpp"

struct Canvas {
  std::vector<RGB> beam, base;
  std::vector<float> cov, tmp;      // 굵은 선 덮임 정도
  int bx0, by0, bx1, by1;           // tmp 사용 영역
  int cx0, cy0, cx1, cy1;           // cov 사용 영역
  Canvas() : beam(W * H), base(W * H), cov(W * H), tmp(W * H) { resetCov(); }
  void clear(RGB c) { std::fill(beam.begin(), beam.end(), RGB{}); std::fill(base.begin(), base.end(), c); }

  // ── 빛: 가우시안 점을 뿌린다 ──
  // 부분 픽셀 8단계, 반지름 R 커널을 미리 계산
  struct Kernel { int R; std::vector<float> k; float sigma; };
  static const Kernel& kernel(float sigma) {
    static std::vector<Kernel> ks = [] {
      std::vector<Kernel> v;
      for (int i = 0; i < 24; i++) {
        float s = .7f * std::pow(1.18f, i); int R = std::max(2, (int)std::ceil(s * 2.8f)); int D = 2 * R + 1;
        Kernel K{R, std::vector<float>(64 * D * D), s};
        for (int fy = 0; fy < 8; fy++) for (int fx = 0; fx < 8; fx++) {
          double sum = 0; float* p = &K.k[(fy * 8 + fx) * D * D];
          for (int y = -R; y <= R; y++) for (int x = -R; x <= R; x++) { double dx = x - (fx + .5) / 8 , dy = y - (fy + .5) / 8; double g = std::exp(-(dx * dx + dy * dy) / (2 * s * s)); p[(y + R) * D + x + R] = (float)g; sum += g; }
          for (int j = 0; j < D * D; j++) p[j] /= sum;
        }
        v.push_back(std::move(K));
      }
      return v;
    }();
    int i = std::clamp((int)std::lround(std::log(std::max(.7f, sigma) / .7f) / std::log(1.18f)), 0, 23);
    return ks[i];
  }
  inline void dot(const Kernel& K, double x, double y, RGB c) {   // x,y = 픽셀 좌표
    int ix = (int)std::floor(x), iy = (int)std::floor(y), R = K.R, D = 2 * R + 1;
    if (ix < -R || iy < -R || ix >= W + R || iy >= H + R) return;
    int fx = std::min(7, int((x - ix) * 8)), fy = std::min(7, int((y - iy) * 8));
    const float* p = &K.k[(fy * 8 + fx) * D * D];
    int y0 = std::max(-R, -iy), y1 = std::min(R, H - 1 - iy), x0 = std::max(-R, -ix), x1 = std::min(R, W - 1 - ix);
    for (int yy = y0; yy <= y1; yy++) {
      const float* q = p + (yy + R) * D + R; RGB* o = &beam[(iy + yy) * W + ix];
      for (int xx = x0; xx <= x1; xx++) { float k = q[xx]; o[xx].r += c.r * k; o[xx].g += c.g * k; o[xx].b += c.b * k; }
    }
  }
  // 선분: 에너지를 길이에 고르게 나눠 뿌린다. 빠르게 지나가면 옅고, 머물면 밝다.
  inline void line(const Kernel& K, V2 a, V2 b, RGB e) {
    double m = K.R + 2;
    if ((a.x < -m && b.x < -m) || (a.y < -m && b.y < -m) || (a.x > W + m && b.x > W + m) || (a.y > H + m && b.y > H + m)) return;
    double d = len(b - a), step = std::max(.75, K.sigma * .7); int n = std::max(1, std::min(4000, (int)std::ceil(d / step)));
    RGB c = e * (1.f / n);
    for (int i = 0; i < n; i++) dot(K, lerp(a.x, b.x, (i + .5) / n), lerp(a.y, b.y, (i + .5) / n), c);
  }

  // ── 면: 굵은 선 ──
  void resetCov() { std::fill(cov.begin(), cov.end(), 0.f); cx0 = W; cy0 = H; cx1 = cy1 = 0; resetTmp(); }
  void resetTmp() { bx0 = W; by0 = H; bx1 = by1 = 0; }
  void capsule(V2 a, V2 b, double r) {   // tmp 에 최대값으로
    int x0 = std::max(0, (int)std::floor(std::min(a.x, b.x) - r - 1)), x1 = std::min(W - 1, (int)std::ceil(std::max(a.x, b.x) + r + 1));
    int y0 = std::max(0, (int)std::floor(std::min(a.y, b.y) - r - 1)), y1 = std::min(H - 1, (int)std::ceil(std::max(a.y, b.y) + r + 1));
    if (x0 > x1 || y0 > y1) return;
    if (x0 < bx0 || x1 >= bx1 || y0 < by0 || y1 >= by1) { bx0 = std::min(bx0, x0); by0 = std::min(by0, y0); bx1 = std::max(bx1, x1 + 1); by1 = std::max(by1, y1 + 1); }
    double dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy + 1e-12;
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
      double px = x + .5 - a.x, py = y + .5 - a.y, t = clamp01((px * dx + py * dy) / L2), ex = px - t * dx, ey = py - t * dy;
      double q = r + .5 - std::sqrt(ex * ex + ey * ey); if (q <= 0) continue;
      float c = q > 1 ? 1.f : (float)q; float& o = tmp[y * W + x]; if (c > o) o = c;
    }
  }
  void mergeTmp(float w) {   // 부분 프레임 평균 = 모션 블러
    for (int y = by0; y < by1; y++) for (int x = bx0; x < bx1; x++) { float& t = tmp[y * W + x]; cov[y * W + x] += t * w; t = 0; }
    cx0 = std::min(cx0, bx0); cy0 = std::min(cy0, by0); cx1 = std::max(cx1, bx1); cy1 = std::max(cy1, by1); resetTmp();
  }
  void inkCov(RGB c, float alpha = 1) {   // cov 를 색으로 칠하고 비운다
    for (int y = cy0; y < cy1; y++) for (int x = cx0; x < cx1; x++) { float& a = cov[y * W + x]; if (a > 0) { RGB& o = base[y * W + x]; o = mix(o, c, std::min(1.f, a) * alpha); } a = 0; }
    cx0 = W; cy0 = H; cx1 = cy1 = 0;
  }
  void disc(V2 c, double r, RGB col, float alpha = 1) {
    int x0 = std::max(0, (int)std::floor(c.x - r - 1)), x1 = std::min(W - 1, (int)std::ceil(c.x + r + 1)), y0 = std::max(0, (int)std::floor(c.y - r - 1)), y1 = std::min(H - 1, (int)std::ceil(c.y + r + 1));
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { double q = r + .5 - std::hypot(x + .5 - c.x, y + .5 - c.y); if (q > 0) { RGB& o = base[y * W + x]; o = mix(o, col, float(std::min(1.0, q)) * alpha); } }
  }
  void rect(double x0, double y0, double x1, double y1, RGB col) {
    for (int y = std::max(0, (int)std::floor(y0)); y < std::min(H, (int)std::ceil(y1)); y++) for (int x = std::max(0, (int)std::floor(x0)); x < std::min(W, (int)std::ceil(x1)); x++) {
      double a = (std::min(x + 1., x1) - std::max((double)x, x0)) * (std::min(y + 1., y1) - std::max((double)y, y0)); if (a > 0) { RGB& o = base[y * W + x]; o = mix(o, col, (float)std::min(1., a)); } }
  }

  // ── 후처리 ──
  static void blurPass(std::vector<RGB>& a, int w, int h) {   // 1-4-6-4-1
    std::vector<RGB> b(a.size());
    auto cl = [](int v, int n) { return v < 0 ? 0 : v >= n ? n - 1 : v; };
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { const RGB* r = &a[y * w]; b[y * w + x] = (r[cl(x - 2, w)] + r[cl(x + 2, w)]) * .0625f + (r[cl(x - 1, w)] + r[cl(x + 1, w)]) * .25f + r[x] * .375f; }
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) a[y * w + x] = (b[cl(y - 2, h) * w + x] + b[cl(y + 2, h) * w + x]) * .0625f + (b[cl(y - 1, h) * w + x] + b[cl(y + 1, h) * w + x]) * .25f + b[y * w + x] * .375f;
  }
  // 번짐(bloom): 반씩 줄이며 흐리고 다시 더한다
  void bloom(float amount, float spread) {
    if (amount <= 0) return;
    std::vector<std::vector<RGB>> p; std::vector<int> ws, hs; int w = W, h = H; const std::vector<RGB>* src = &beam;
    for (int l = 0; l < 7; l++) {
      int nw = (w + 1) / 2, nh = (h + 1) / 2; std::vector<RGB> d(nw * nh);
      for (int y = 0; y < nh; y++) for (int x = 0; x < nw; x++) { int x1 = std::min(2 * x + 1, w - 1), y1 = std::min(2 * y + 1, h - 1); d[y * nw + x] = ((*src)[2 * y * w + 2 * x] + (*src)[2 * y * w + x1] + (*src)[y1 * w + 2 * x] + (*src)[y1 * w + x1]) * .25f; }
      blurPass(d, nw, nh); p.push_back(std::move(d)); ws.push_back(nw); hs.push_back(nh); w = nw; h = nh; src = &p.back();
    }
    for (int l = 6; l > 0; l--) {   // 위로 올라가며 합친다
      auto &lo = p[l], &hi = p[l - 1]; int lw = ws[l], lh = hs[l], hw = ws[l - 1], hh = hs[l - 1];
      for (int y = 0; y < hh; y++) for (int x = 0; x < hw; x++) hi[y * hw + x] = hi[y * hw + x] + sample(lo, lw, lh, (x + .5f) / 2 - .5f, (y + .5f) / 2 - .5f) * spread;
    }
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) beam[y * W + x] = beam[y * W + x] + sample(p[0], ws[0], hs[0], (x + .5f) / 2 - .5f, (y + .5f) / 2 - .5f) * amount;
  }
  static RGB sample(const std::vector<RGB>& a, int w, int h, float x, float y) {
    x = std::clamp(x, 0.f, w - 1.f); y = std::clamp(y, 0.f, h - 1.f); int ix = std::min((int)x, w - 2), iy = std::min((int)y, h - 2); float fx = x - ix, fy = y - iy; const RGB* p = &a[iy * w + ix];
    return (p[0] * (1 - fx) + p[1] * fx) * (1 - fy) + (p[w] * (1 - fx) + p[w + 1] * fx) * fy;
  }
  // 선형광 → sRGB 8비트. 빛은 1-e^(-x) 로 포화시키고, 띠가 지지 않게 삼각 디더를 섞는다.
  void resolve(uint8_t* out, uint32_t seed) const {
    static const std::vector<uint8_t> lut = [] { std::vector<uint8_t> l; return l; }();
    auto enc = [](float c) { c = c < 0 ? 0 : c > 1 ? 1 : c; return c <= .0031308f ? c * 12.92f : 1.055f * std::pow(c, 1 / 2.4f) - .055f; };
    Rng r(seed * 7919u + 13);
    for (int i = 0; i < W * H; i++) {
      RGB b = beam[i], s = base[i]; float v[3] = {1 - (1 - s.r) * std::exp(-b.r), 1 - (1 - s.g) * std::exp(-b.g), 1 - (1 - s.b) * std::exp(-b.b)};
      uint32_t q = r.u(); float d = ((q & 1023) + ((q >> 10) & 1023)) / 1023.f - 1.f;   // 세 채널에 같은 값: 휘도 잡음이라 압축 뒤에도 살아남는다
      for (int k = 0; k < 3; k++) out[i * 3 + k] = (uint8_t)std::clamp((int)std::lround(enc(v[k]) * 255 + d * 1.5f), 0, 255);
    }
  }
};
inline V2 px(double x, double y) { return {W / 2. + x * H / 2., H / 2. - y * H / 2.}; }   // 월드(세로 ±1) → 픽셀
inline V2 px(V2 p) { return px(p.x, p.y); }
inline void writePPM(const std::string& f, const std::vector<uint8_t>& d) { FILE* o = fopen(f.c_str(), "wb"); fprintf(o, "P6\n%d %d\n255\n", W, H); fwrite(d.data(), 1, d.size(), o); fclose(o); }
