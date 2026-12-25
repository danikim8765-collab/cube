// hangul.hpp — 직접 설계한 한글 획 글꼴.
// 글꼴 파일을 쓰지 않는다. 자모를 획으로 정의하고, 음절마다 초·중·종성 상자를 짜 맞춘다.
// 음절 하나 = 닫힌 경로 하나 = 음 하나.
#pragma once
#include "shape.hpp"

namespace hangul {
struct Box { double x0, y0, x1, y1; };   // 0..1, y는 아래로
inline Strokes put(const Strokes& s, Box b) { return xform(s, b.x1 - b.x0, b.y1 - b.y0, b.x0, b.y0); }
inline void append(Strokes& a, const Strokes& b) { a.insert(a.end(), b.begin(), b.end()); }

// 자음. side=true 면 오른쪽에 세로모음이 오는 자리(ㄱ·ㅋ의 다리가 왼쪽으로 흐른다)
inline Strokes cons(char32_t c, bool side) {
  auto L = [](std::vector<V2> p) { return poly(p); };
  Stroke giyeok = side ? Stroke{} : L({{.04, .08}, {.92, .08}, {.92, 1}});
  if (side) { giyeok.p = {{.04, .08}, {.92, .08}}; for (int i = 1; i <= 16; i++) { double t = i / 16.0; giyeok.p.push_back({lerp(lerp(.92, .90, t), lerp(.90, .22, t), t), lerp(lerp(.08, .62, t), lerp(.62, 1.0, t), t)}); } }
  // ㅅ의 두 다리: 꼭대기에서 바깥으로 휘어 내려간다
  auto legs = [](double top) { Stroke r; for (int s = -1; s <= 1; s += 2) for (int i = 0; i <= 16; i++) { double t = s < 0 ? 1 - i / 16.0 : i / 16.0; r.p.push_back({.5 + s * .5 * (.32 * t + .68 * t * t), lerp(top, 1, t)}); } return r; };
  auto two = [&](char32_t k) { Strokes r = put(cons(k, side), {0, 0, .42, 1}); append(r, put(cons(k, side), {.58, 0, 1, 1})); return r; };
  auto pair = [&](char32_t a, char32_t b) { Strokes r = put(cons(a, false), {0, 0, .43, 1}); append(r, put(cons(b, false), {.56, 0, 1, 1})); return r; };
  switch (c) {
    case U'ㄱ': return {giyeok};
    case U'ㄴ': return {L({{.08, 0}, {.08, .94}, {1, .94}})};
    case U'ㄷ': return {L({{.94, .06}, {.08, .06}, {.08, .94}, {1, .94}})};
    case U'ㄹ': return {L({{.06, .04}, {.92, .04}, {.92, .5}, {.08, .5}, {.08, .96}, {1, .96}})};
    case U'ㅁ': return {L({{.08, .06}, {.92, .06}, {.92, .94}, {.08, .94}, {.08, .06}})};
    case U'ㅂ': return {L({{.08, 0}, {.08, .94}, {.92, .94}, {.92, 0}}), L({{.92, .46}, {.08, .46}})};
    case U'ㅅ': return {legs(.04)};
    case U'ㅇ': return {arc(.5, .5, .48, .5, -90, 270)};
    case U'ㅈ': return {L({{.02, .06}, {.98, .06}}), legs(.06)};
    case U'ㅊ': return {L({{.32, 0}, {.68, 0}}), L({{.02, .26}, {.98, .26}}), legs(.26)};
    case U'ㅋ': { Strokes r{giyeok}; r.push_back(side ? L({{.80, .50}, {.06, .54}}) : L({{.92, .5}, {.04, .5}})); return r; }
    case U'ㅌ': return {L({{.94, .04}, {.08, .04}, {.08, .96}, {1, .96}}), L({{.92, .5}, {.08, .5}})};
    case U'ㅍ': return {L({{.02, .06}, {.98, .06}}), L({{.72, .06}, {.72, .94}}), L({{1, .94}, {0, .94}}), L({{.28, .94}, {.28, .06}})};
    case U'ㅎ': return {L({{.3, 0}, {.7, 0}}), L({{.98, .24}, {.02, .24}}), arc(.5, .7, .36, .29, -90, 270)};
    case U'ㄲ': return two(U'ㄱ'); case U'ㄸ': return two(U'ㄷ'); case U'ㅃ': return two(U'ㅂ');
    case U'ㅆ': return two(U'ㅅ'); case U'ㅉ': return two(U'ㅈ');
    case U'ㅄ': return pair(U'ㅂ', U'ㅅ'); case U'ㄶ': return pair(U'ㄴ', U'ㅎ'); case U'ㄺ': return pair(U'ㄹ', U'ㄱ');
    case U'ㄵ': return pair(U'ㄴ', U'ㅈ'); case U'ㅀ': return pair(U'ㄹ', U'ㅎ'); case U'ㄻ': return pair(U'ㄹ', U'ㅁ'); case U'ㄼ': return pair(U'ㄹ', U'ㅂ');
  }
  return {};
}

const char32_t CHO[] = U"ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const char32_t JUNG[] = U"ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const char32_t JONG[] = U" ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";

// 세로모음 부분: x는 기둥 위치
inline Strokes vert(char32_t v, double x, double y0, double y1, double out) {
  double m = lerp(y0, y1, .48), d = (y1 - y0) * .13; auto L = [](std::vector<V2> p) { return poly(p); };
  double in = .16;
  switch (v) {
    case U'ㅣ': return {L({{x, y0}, {x, y1}})};
    case U'ㅏ': return {L({{x, y0}, {x, y1}}), L({{x, m}, {x + out, m}})};
    case U'ㅑ': return {L({{x, y0}, {x, y1}}), L({{x, m + d}, {x + out, m + d}}), L({{x + out, m - d}, {x, m - d}})};
    case U'ㅓ': return {L({{x - in, m}, {x, m}}), L({{x, y0}, {x, y1}})};
    case U'ㅕ': return {L({{x - in, m - d}, {x, m - d}}), L({{x, m + d}, {x - in, m + d}}), L({{x, y0}, {x, y1}})};
    case U'ㅐ': return {L({{x - .10, y0 + .02}, {x - .10, y1}}), L({{x - .10, m}, {x + .10, m}}), L({{x + .10, y0}, {x + .10, y1}})};
    case U'ㅔ': return {L({{x - .10 - in, m}, {x - .08, m}}), L({{x - .08, y0 + .02}, {x - .08, y1}}), L({{x + .10, y0}, {x + .10, y1}})};
    case U'ㅖ': return {L({{x - .10 - in, m - d}, {x - .08, m - d}}), L({{x - .08, m + d}, {x - .10 - in, m + d}}), L({{x - .08, y0 + .02}, {x - .08, y1}}), L({{x + .10, y0}, {x + .10, y1}})};
    case U'ㅒ': return {L({{x - .10, y0 + .02}, {x - .10, y1}}), L({{x - .10, m - d}, {x + .10, m - d}}), L({{x + .10, m + d}, {x - .10, m + d}}), L({{x + .10, y0}, {x + .10, y1}})};
  }
  return {};
}
// 가로모음 부분: y는 가로획 위치
inline Strokes horiz(char32_t v, double x0, double x1, double y, double up, double dn) {
  double c = (x0 + x1) / 2, d = (x1 - x0) * .17; auto L = [](std::vector<V2> p) { return poly(p); };
  switch (v) {
    case U'ㅡ': return {L({{x0, y}, {x1, y}})};
    case U'ㅗ': return {L({{c, y - up}, {c, y}}), L({{x0, y}, {x1, y}})};
    case U'ㅛ': return {L({{c - d, y - up}, {c - d, y}}), L({{c + d, y}, {c + d, y - up}}), L({{x1, y}, {x0, y}})};
    case U'ㅜ': return {L({{x0, y}, {x1, y}}), L({{c, y}, {c, y + dn}})};
    case U'ㅠ': return {L({{x0, y}, {x1, y}}), L({{c + d, y}, {c + d, y + dn}}), L({{c - d, y + dn}, {c - d, y}})};
  }
  return {};
}

struct Syl { int cho, jung, jong; };
inline Syl split(char32_t c) { int s = int(c) - 0xAC00; return {s / 588, (s % 588) / 28, s % 28}; }

inline Strokes syllable(char32_t c) {
  Strokes out;
  if (c == U'?') {   // 물음표: 갈고리 + 점(작은 원)
    out.push_back(curve({{.24, .24}, {.30, .08}, {.50, 0}, {.72, .08}, {.78, .27}, {.66, .44}, {.52, .56}, {.50, .72}}));
    out.push_back(circle(.50, .95, .013));
  } else if (c >= 0xAC00 && c <= 0xD7A3) {
    Syl s = split(c); char32_t a = CHO[s.cho], v = JUNG[s.jung], z = s.jong ? JONG[s.jong] : 0;
    std::u32string sv = U"ㅏㅐㅑㅒㅓㅔㅕㅖㅣ", hv = U"ㅗㅛㅜㅠㅡ";
    bool inw = std::u32string(U"ㅓㅕ").find(v) != std::u32string::npos, dbl = std::u32string(U"ㅐㅒㅔㅖ").find(v) != std::u32string::npos;
    if (sv.find(v) != std::u32string::npos) {
      double cx = inw ? .52 : dbl ? .50 : .58; double vx = dbl ? .84 : .82;
      if (v == U'ㅔ' || v == U'ㅖ') { cx = .44; vx = .85; }
      if (!z) { append(out, put(cons(a, true), {.02, .13, cx, .80})); append(out, vert(v, vx, 0, 1, .18)); }
      else { append(out, put(cons(a, true), {.02, .04, cx, .47})); append(out, vert(v, vx, 0, .55, .18)); append(out, put(cons(z, false), {.18, .67, .86, 1})); }
    } else if (hv.find(v) != std::u32string::npos) {
      if (!z) {
        double y = v == U'ㅡ' ? .84 : (v == U'ㅗ' || v == U'ㅛ') ? .90 : .66;
        double cy = v == U'ㅡ' ? .58 : (v == U'ㅗ' || v == U'ㅛ') ? .54 : .47;
        append(out, put(cons(a, false), {.17, .02, .83, cy})); append(out, horiz(v, 0, 1, y, .22, .34));
      } else {
        bool dn = v == U'ㅜ' || v == U'ㅠ', up = v == U'ㅗ' || v == U'ㅛ';
        double y = dn ? .41 : up ? .50 : .485;
        append(out, put(cons(a, false), {.18, 0, .82, dn ? .27 : up ? .28 : .34})); append(out, horiz(v, 0, 1, y, .13, .15)); append(out, put(cons(z, false), {.18, dn ? .69 : .65, .84, 1}));
      }
    } else {
      static const std::map<char32_t, std::pair<char32_t, char32_t>> mixv = {{U'ㅘ', {U'ㅗ', U'ㅏ'}}, {U'ㅙ', {U'ㅗ', U'ㅐ'}}, {U'ㅚ', {U'ㅗ', U'ㅣ'}}, {U'ㅝ', {U'ㅜ', U'ㅓ'}}, {U'ㅞ', {U'ㅜ', U'ㅔ'}}, {U'ㅟ', {U'ㅜ', U'ㅣ'}}, {U'ㅢ', {U'ㅡ', U'ㅣ'}}};
      auto [h, w] = mixv.at(v); bool dn = h == U'ㅜ';
      if (!z) { append(out, put(cons(a, false), {.08, .05, .56, .45})); append(out, horiz(h, 0, .64, dn ? .62 : .78, .19, .32)); append(out, vert(w, .84, 0, 1, .16)); }
      else { append(out, put(cons(a, false), {.08, .02, .54, .26})); append(out, horiz(h, 0, .62, dn ? .39 : .48, .12, .16)); append(out, vert(w, .84, 0, .60, .16)); append(out, put(cons(z, false), {.20, .70, .86, 1})); }
    }
  }
  return xform(out, 1.84, -1.84, -.92, .92);   // 가운데 원점, y는 위로
}

inline std::u32string u32(const std::string& s) {
  std::u32string r;
  for (size_t i = 0; i < s.size();) {
    unsigned char c = s[i]; int n = c < 0x80 ? 1 : c < 0xE0 ? 2 : c < 0xF0 ? 3 : 4; char32_t v = n == 1 ? c : c & (0xFF >> (n + 1));
    for (int k = 1; k < n; k++) v = (v << 6) | (s[i + k] & 0x3F);
    r.push_back(v); i += n;
  }
  return r;
}
inline ShapeP glyph(char32_t c) {
  static std::map<char32_t, ShapeP> cache; auto& e = cache[c]; if (!e) e = makeShape(syllable(c)); return e;
}
}  // namespace hangul
