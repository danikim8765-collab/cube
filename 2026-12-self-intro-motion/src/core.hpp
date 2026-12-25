// core.hpp — 공용 수학, 결정적 난수, 스레드
#pragma once
#include <algorithm>
#include <atomic>
#include <cmath>
#include <complex>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <map>
#include <memory>
#include <string>
#include <thread>
#include <vector>

constexpr int W = 1920, H = 1080, FPS = 30, FRAMES = 900;
constexpr int SR = 48000;            // 최종 오디오
constexpr int OS = 4;                // 선과 소리는 4배(192 kHz)로 계산한다
constexpr int SRX = SR * OS;
constexpr int SPF = SR / FPS;        // 프레임당 1600 샘플
constexpr double PI = 3.14159265358979323846;
constexpr double TAU = 2 * PI;

using cf = std::complex<float>;
struct V2 { double x = 0, y = 0; };
inline V2 operator+(V2 a, V2 b) { return {a.x + b.x, a.y + b.y}; }
inline V2 operator-(V2 a, V2 b) { return {a.x - b.x, a.y - b.y}; }
inline V2 operator*(V2 a, double s) { return {a.x * s, a.y * s}; }
inline double len(V2 a) { return std::hypot(a.x, a.y); }

struct RGB { float r = 0, g = 0, b = 0; };
inline RGB operator*(RGB c, float s) { return {c.r * s, c.g * s, c.b * s}; }
inline RGB operator+(RGB a, RGB b) { return {a.r + b.r, a.g + b.g, a.b + b.b}; }

inline double clamp01(double x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
inline double lerp(double a, double b, double t) { return a + (b - a) * t; }
inline RGB mix(RGB a, RGB b, float t) { return a * (1 - t) + b * t; }
inline double seg(double t, double a, double b) { return b <= a ? (t >= a) : clamp01((t - a) / (b - a)); }
inline double smooth(double x) { x = clamp01(x); return x * x * (3 - 2 * x); }
inline double smoother(double x) { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); }
inline double easeOut(double x, double p = 3) { return 1 - std::pow(1 - clamp01(x), p); }
inline double easeIn(double x, double p = 3) { return std::pow(clamp01(x), p); }
inline double easeIO(double x, double p = 3) {
  x = clamp01(x);
  return x < .5 ? .5 * std::pow(2 * x, p) : 1 - .5 * std::pow(2 - 2 * x, p);
}
// 0→1, 살짝 넘쳤다가 돌아오는 스프링
inline double spring(double t, double freq = 3.2, double damp = 7) {
  if (t <= 0) return 0;
  return 1 - std::exp(-damp * t) * std::cos(TAU * freq * t);
}
constexpr double F(double frame) { return frame / FPS; }   // 프레임 → 초

inline uint32_t hash32(uint32_t x) {
  x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x;
}
inline double rnd(uint32_t a, uint32_t b = 0, uint32_t c = 0) {
  return hash32(a * 0x9E3779B1u ^ hash32(b * 0x85EBCA77u + 0x1234567u ^ hash32(c * 0xC2B2AE3Du + 77u))) / 4294967296.0;
}
struct Rng {   // xorshift: 어느 컴퓨터에서든 같은 값
  uint64_t s; explicit Rng(uint64_t seed) : s(seed * 0x9E3779B97F4A7C15ull + 0x1234567) {}
  uint32_t u() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return uint32_t(s >> 32); }
  double f() { return u() / 4294967296.0; }
  double n() { double a = f() + 1e-12, b = f(); return std::sqrt(-2 * std::log(a)) * std::cos(TAU * b); }
};

inline double midi(double m) { return 440.0 * std::pow(2.0, (m - 69) / 12.0); }

inline RGB hex(uint32_t h) {   // sRGB 16진수 → 선형광
  auto f = [](double c) { c /= 255; return float(c <= .04045 ? c / 12.92 : std::pow((c + .055) / 1.055, 2.4)); };
  return {f((h >> 16) & 255), f((h >> 8) & 255), f(h & 255)};
}

inline int nThreads() { int n = (int)std::thread::hardware_concurrency(); return n > 0 ? n : 4; }
inline void parallel(int n, const std::function<void(int)>& f) {
  std::atomic<int> k{0}; std::vector<std::thread> th;
  for (int i = 0; i < std::min(nThreads(), n); i++) th.emplace_back([&] { for (int j; (j = k++) < n;) f(j); });
  for (auto& t : th) t.join();
}
