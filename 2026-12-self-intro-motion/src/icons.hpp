// icons.hpp — 손으로 좌표를 적어 만든 선 그림들.
// 작은 경로 언어: M L C Q Z(SVG와 같음), O cx cy rx ry(타원), ~ x y x y … ;(점들을 지나는 곡선)
#pragma once
#include "shape.hpp"
#include <sstream>

namespace icon {
inline Strokes path(const std::string& d) {
  Strokes out; std::istringstream in(d); std::string t; V2 cur, start; Stroke s;
  auto num = [&] { double v; in >> v; return v; };
  auto pt = [&] { double x = num(), y = num(); return V2{x, y}; };
  auto flush = [&] { if (s.p.size() > 1) out.push_back(s); s = {}; };
  auto bez = [&](V2 a, V2 b, V2 c, V2 e) { for (int i = 1; i <= 24; i++) { double u = i / 24.0, v = 1 - u; s.p.push_back(a * (v * v * v) + b * (3 * v * v * u) + c * (3 * v * u * u) + e * (u * u * u)); } };
  char cmd = 0;
  while (in >> t) {
    if (std::isalpha((unsigned char)t[0]) || t[0] == '~') cmd = t[0];
    else { for (auto it = t.rbegin(); it != t.rend(); ++it) in.putback(*it); }
    if (cmd == 'M') { flush(); cur = start = pt(); s.p.push_back(cur); cmd = 'L'; }
    else if (cmd == 'L') { cur = pt(); s.p.push_back(cur); }
    else if (cmd == 'C') { V2 b = pt(), c = pt(), e = pt(); bez(cur, b, c, e); cur = e; }
    else if (cmd == 'Q') { V2 q = pt(), e = pt(); bez(cur, cur + (q - cur) * (2 / 3.), e + (q - e) * (2 / 3.), e); cur = e; }
    else if (cmd == 'Z') { s.p.push_back(start); cur = start; flush(); }
    else if (cmd == 'O') { flush(); V2 c = pt(), r = pt(); out.push_back(arc(c.x, c.y, r.x, r.y, -90, 270)); }
    else if (cmd == '~') { flush(); std::vector<V2> q; double x, y; while (in >> x >> y) q.push_back({x, y}); in.clear(); in >> t; out.push_back(curve(q)); }
  }
  flush(); return out;
}
inline Strokes mirror(Strokes s, double cx) { auto r = s; for (auto k : s) { for (auto& p : k.p) p.x = 2 * cx - p.x; r.push_back(k); } return r; }
inline Strokes cat(Strokes a, const Strokes& b) { a.insert(a.end(), b.begin(), b.end()); return a; }
inline Strokes flip(Strokes s) { return xform(s, 1, -1); }   // y 아래 → 위
inline Stroke polar(double cx, double cy, const std::function<double(double)>& r, int n = 360, double a0 = 90) {
  Stroke s; for (int i = 0; i <= n; i++) { double a = (a0 + 360.0 * i / n) * PI / 180; double q = r(a); s.p.push_back({cx + q * std::cos(a), cy + q * std::sin(a)}); } return s;
}

inline Strokes raw(const std::string& n) {
  if (n == "cat") return cat(path("M 22 52 L 19 12 Q 30 16 40 27 Q 50 24 60 27 Q 70 16 81 12 L 78 52 C 81 74 66 85 50 85 C 34 85 19 74 22 52 Z M 46 62 L 54 62 L 50 67 Z M 41 71 Q 49 77 50 67 Q 51 77 59 71"),
                              mirror(path("O 37 50 3.4 5.2 M 3 55 L 27 61 M 26 68 L 4 73"), 50));
  if (n == "bug") return cat(path("O 50 59 24 30 M 50 29 L 50 89 M 33 36 Q 34 18 50 18 Q 66 18 67 36"),
                             mirror(path("M 28 46 L 12 38 L 6 46 M 26 60 L 5 62 M 28 73 L 13 80 L 9 92 M 43 19 Q 40 8 29 6 O 38 52 4 4 O 39 70 4 4"), 50));
  if (n == "cup") return path("M 14 42 L 20 82 Q 22 92 32 92 L 60 92 Q 70 92 72 82 L 78 42 Z M 77 50 C 98 46 98 74 73 74 M 34 32 C 26 24 42 18 34 8 M 47 32 C 39 24 55 18 47 8 M 60 32 C 52 24 68 18 60 8");
  if (n == "whale") return path("M 6 56 C 6 32 40 22 62 36 C 74 44 84 46 88 36 C 86 26 78 24 72 18 C 84 14 92 18 94 26 C 97 17 106 13 116 16 C 113 26 104 28 100 36 C 100 66 76 82 46 82 C 22 82 6 74 6 56 Z M 8 63 C 24 74 46 72 60 62 O 28 52 2.4 2.4 M 58 70 C 62 80 74 80 78 72 M 36 24 Q 36 12 25 9 M 36 24 Q 36 12 47 9");
  if (n == "flower") { Strokes s; s.push_back(polar(50, 36, [](double a) { return 15 + 15 * std::pow(std::abs(std::cos(3 * (a - PI / 2))), .55); })); s.push_back(arc(50, 36, 8, 8, -90, 270)); return cat(s, path("M 50 62 L 50 112 M 50 98 C 34 100 26 92 24 80 C 38 78 48 86 50 98 M 50 106 C 66 108 74 100 76 88 C 62 86 52 94 50 106")); }
  if (n == "umbrella") return path("M 6 54 C 8 24 28 12 50 12 C 72 12 92 24 94 54 Q 83 44 72 54 Q 61 44 50 54 Q 39 44 28 54 Q 17 44 6 54 M 50 12 L 50 5 M 50 54 L 50 84 Q 50 94 59 94 Q 68 94 68 84 M 28 54 C 30 34 38 20 50 12 C 62 20 70 34 72 54");
  if (n == "star") { Stroke s; for (int i = 0; i <= 10; i++) { double a = (-90 + 36 * i) * PI / 180, r = i % 2 ? 20 : 48; s.p.push_back({50 + r * std::cos(a), 50 + r * std::sin(a)}); } return {s}; }
  if (n == "heart") return path("M 50 86 C 16 62 4 44 10 28 C 18 8 42 10 50 30 C 58 10 82 8 90 28 C 96 44 84 62 50 86 Z");
  if (n == "fish") return path("M 6 50 C 22 24 54 20 74 48 L 94 28 L 94 72 L 74 52 C 54 80 22 76 6 50 Z O 26 45 3 3 M 42 34 Q 52 50 42 66");
  if (n == "moon") return path("M 62 8 C 34 8 14 28 14 52 C 14 76 34 94 58 92 C 72 91 82 84 88 74 C 60 80 40 60 44 36 C 46 24 52 14 62 8 Z");
  if (n == "house") return path("M 8 48 L 50 10 L 92 48 M 20 40 L 20 90 L 80 90 L 80 40 M 42 90 L 42 64 L 58 64 L 58 90 M 66 26 L 66 12 L 76 12 L 76 34");
  if (n == "key") return path("O 28 50 18 18 O 28 50 7 7 M 46 50 L 94 50 L 94 66 M 80 50 L 80 62");
  if (n == "bird") return path("M 6 40 L 20 34 C 24 20 44 18 48 34 C 62 36 78 44 96 34 C 92 62 68 78 46 74 C 28 72 18 58 20 42 Z O 31 33 2.6 2.6 M 42 48 C 52 60 66 60 76 50 M 42 74 L 40 90 M 54 74 L 54 90");
  if (n == "tree") return path("M 50 6 L 24 38 L 38 38 L 16 66 L 84 66 L 62 38 L 76 38 Z M 44 66 L 44 92 L 56 92 L 56 66");
  if (n == "bolt") return path("M 58 4 L 18 56 L 46 56 L 38 96 L 82 40 L 54 40 Z");
  if (n == "note") return path("M 32 78 L 32 16 L 82 8 L 82 70 M 32 32 L 82 24 O 21 80 12 9 O 71 72 12 9");
  if (n == "eye") return path("M 4 50 Q 50 6 96 50 Q 50 94 4 50 Z O 50 50 17 17 O 50 50 6 6");
  if (n == "cloud") return path("M 24 76 C 4 76 2 50 22 48 C 20 26 50 18 58 38 C 76 28 92 44 82 54 C 98 58 94 76 78 76 Z");
  if (n == "smile") return path("O 50 50 44 44 O 35 40 3.4 5 O 65 40 3.4 5 M 28 60 Q 50 84 72 60");
  if (n == "rocket") return path("M 50 4 C 72 20 74 48 66 72 L 34 72 C 26 48 28 20 50 4 Z O 50 38 9 9 M 32 52 L 14 74 L 34 72 M 68 52 L 86 74 L 66 72 M 42 80 L 50 98 L 58 80");
  if (n == "brace") return path("M 38 8 C 20 8 26 26 26 38 C 26 48 20 50 12 50 C 20 50 26 52 26 62 C 26 74 20 92 38 92 M 62 92 C 80 92 74 74 74 62 C 74 52 80 50 88 50 C 80 50 74 48 74 38 C 74 26 80 8 62 8");
  if (n == "spiral") { Stroke s; for (int i = 0; i <= 260; i++) { double a = i * .09, r = 3 + i * .165; s.p.push_back({50 + r * std::cos(a), 50 + r * std::sin(a)}); } return {s}; }
  if (n == "mush") return path("M 6 52 C 8 18 34 8 50 8 C 66 8 92 18 94 52 Z M 36 52 C 40 66 36 78 32 90 L 68 90 C 64 78 60 66 64 52 O 34 34 6 6 O 60 26 6 6 O 72 42 4 4");
  if (n == "apple") return path("M 50 28 C 38 18 12 22 12 52 C 12 78 32 96 50 88 C 68 96 88 78 88 52 C 88 22 62 18 50 28 Z M 50 28 Q 50 14 58 6 M 54 16 Q 66 4 78 12 Q 68 22 54 16");
  if (n == "gear") { Stroke s; for (int i = 0; i <= 32; i++) { double a = (i / 2 * 2 + (i % 2) * 1.0) * 11.25 * PI / 180; double r = (i / 2) % 2 ? 34 : 46; s.p.push_back({50 + r * std::cos(a), 50 + r * std::sin(a)}); } return {s, arc(50, 50, 14, 14, 0, 360)}; }
  if (n == "leaf") return path("M 14 88 C 6 40 40 10 90 10 C 92 60 60 94 14 88 Z M 6 96 C 30 70 52 48 76 26 M 40 62 L 40 40 M 40 62 L 62 62");
  if (n == "bfly") return cat(path("M 50 26 L 50 82"), mirror(path("M 50 44 C 36 8 4 8 8 34 C 10 50 32 54 50 50 C 26 54 14 66 22 80 C 32 94 48 78 50 60 M 50 26 Q 46 14 36 10"), 50));
  return {circle(50, 50, 45)};
}
inline ShapeP get(const std::string& n) {
  static std::map<std::string, ShapeP> c; auto& e = c[n]; if (!e) e = makeShape(normalize(flip(raw(n)))); return e;
}

// ── 귀 ────────────────────────────────────────────────────────
// 다섯 획. 원점은 귓구멍. 단위는 바깥 윤곽 높이의 절반이 약 1.
inline const std::vector<std::vector<V2>>& earPts() {
  static const std::vector<std::vector<V2>> e = {
    // 0 바깥 귓바퀴 → 귓불 (물음표의 갈고리가 될 획)
    {{30, 58}, {24, 44}, {25, 27}, {35, 12}, {52, 5}, {70, 8}, {84, 21}, {89, 40}, {86, 60}, {77, 78}, {69, 94}, {62, 111}, {50, 122}, {38, 119}, {32, 108}, {32, 97}},
    // 1 귓바퀴 안쪽 테
    {{49, 68}, {40, 60}, {35, 47}, {36, 32}, {45, 20}, {57, 17}, {69, 22}, {77, 35}, {77, 50}, {71, 66}},
    // 2 맞둘레(Y자)
    {{47, 38}, {56, 40}, {64, 48}, {67, 60}, {64, 74}, {57, 86}, {48, 93}},
    // 3 귀구슬 → 맞구슬
    {{31, 66}, {38, 71}, {41, 79}, {38, 87}, {40, 95}, {48, 97}, {55, 92}},
    // 4 귓구멍 (물음표의 점이 될 획)
    {{46.5, 78}, {49, 74.5}, {51.5, 78}, {49, 81.5}}};
  return e;
}
constexpr double EAR_CX = 49, EAR_CY = 78, EAR_S = 59;
inline Strokes earStroke(int i) {
  Stroke s = curve(earPts()[i], i == 4); for (auto& p : s.p) p = {(p.x - EAR_CX) / EAR_S, -(p.y - EAR_CY) / EAR_S};
  if (i != 4) { auto r = s.p; for (int k = (int)r.size() - 2; k >= 0; k--) s.p.push_back(r[k]); }  // 갔다가 되돌아온다: 귀선이 없다
  return {s};
}
}  // namespace icon
