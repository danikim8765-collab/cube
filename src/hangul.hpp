// hangul.hpp — 글꼴 파일 없이 한글 11,172자를 규칙으로 조립하는 가변 굵기 글자체.
// 굵기 w(em)는 이 영상 전체에서 "확률"을 뜻한다.
#pragma once
#include "raster.hpp"

struct Stroke {
    enum K { HB, VB, RING, POLY } k;
    int part;               // 0 초성 1 중성 2 종성
    float x0, y0, x1, y1;   // 사각 획 / 고리의 바깥 상자
    float tx = 0, ty = 0;   // 고리 두께
    Poly p;                 // 사선·곡선 획
};
using Glyph = std::vector<Stroke>;
struct Rc { float x0, y0, x1, y1; float w() const { return x1 - x0; } float h() const { return y1 - y0; } };

inline Poly thick(const Poly& c, float w) {      // 중심선 → 두께 있는 다각형
    Poly l, r; int n = int(c.size());
    for (int i = 0; i < n; i++) {
        V2 d0 = i ? c[i] - c[i - 1] : c[1] - c[0], d1 = i < n - 1 ? c[i + 1] - c[i] : d0;
        d0 = d0 * (1 / len(d0)); d1 = d1 * (1 / len(d1));
        V2 t = d0 + d1; t = t * (1 / std::max(len(t), 1e-4f));
        float k = w / 2 / std::max(.35f, t.x * d0.x + t.y * d0.y);
        V2 nn{-t.y * k, t.x * k};
        l.push_back(c[i] + nn); r.push_back(c[i] - nn);
    }
    l.insert(l.end(), r.rbegin(), r.rend());
    return l;
}

struct Builder {
    Glyph g; int part = 0;
    void hb(float x0, float x1, float y, float t) { g.push_back({Stroke::HB, part, x0, y, x1, y + t, 0, 0, {}}); }
    void vb(float y0, float y1, float x, float t) { g.push_back({Stroke::VB, part, x, y0, x + t, y1, 0, 0, {}}); }
    void ring(Rc r, float tx, float ty) { g.push_back({Stroke::RING, part, r.x0, r.y0, r.x1, r.y1, std::min(tx, r.w() * .42f), std::min(ty, r.h() * .40f), {}}); }
    void poly(Poly p) {
        Stroke s{Stroke::POLY, part, 1e9, 1e9, -1e9, -1e9, 0, 0, std::move(p)};
        for (V2 v : s.p) { s.x0 = std::min(s.x0, v.x); s.x1 = std::max(s.x1, v.x); s.y0 = std::min(s.y0, v.y); s.y1 = std::max(s.y1, v.y); }
        g.push_back(std::move(s));
    }
    void legs(Rc r, float t) {                    // ㅅ
        float cx = (r.x0 + r.x1) / 2, hw = r.w() / 2, h = r.h();
        float d = std::min(t * std::sqrt(hw * hw * .7f + h * h) / h, hw * .86f), top = std::min(d, hw * .8f);
        float bend = r.y0 + h * .30f;
        poly({{cx - top / 2, r.y0}, {cx + top / 2, r.y0}, {cx + top / 2, bend}, {r.x0 + d * 1.02f, r.y1}, {r.x0, r.y1}, {cx - top / 2, bend}});
        poly({{cx - top / 2, r.y0}, {cx + top / 2, r.y0}, {cx + top / 2, bend}, {r.x1, r.y1}, {r.x1 - d * 1.02f, r.y1}, {cx - top / 2, bend}});
    }
    // 초성 번호 체계(0..18)로 자음 하나
    void cons(int c, Rc r, float wv, float wh, bool lean = false) {
        static const int nh[19] = {1, 1, 1, 2, 2, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 3, 2, 4};
        static const int nv[19] = {1, 2, 1, 1, 2, 2, 2, 2, 4, 2, 4, 2, 2, 4, 2, 1, 1, 2, 2};
        wh = std::min(wh, r.h() / (nh[c] + (nh[c] - 1) * .62f));
        wv = std::min(wv, r.w() / (nv[c] + (nv[c] - 1) * .72f));
        auto dbl = [&](int b) {
            float gap = std::max(.03f, wv * .42f), m = (r.w() - gap) / 2;
            cons(b, {r.x0, r.y0, r.x0 + m, r.y1}, wv, wh, lean); cons(b, {r.x1 - m, r.y0, r.x1, r.y1}, wv, wh, lean);
        };
        float xr = r.x1 - wv, yb = r.y1 - wh, ym = (r.y0 + r.y1 - wh) / 2;
        auto giyeok = [&] {
            if (lean) {
                float dx = r.w() * .52f; Poly o, in;
                hb(r.x0, r.x1, r.y0, wh);
                for (int i = 0; i <= 10; i++) { float t = i / 10.f, k = std::pow(t, 2.0f) * dx; o.push_back({r.x1 - k, lerp(r.y0, r.y1, t)}); in.push_back({r.x1 - wv * (1 + .12f * t) - k, lerp(r.y0, r.y1, t)}); }
                o.insert(o.end(), in.rbegin(), in.rend()); poly(o);
            } else { hb(r.x0, r.x1, r.y0, wh); vb(r.y0, r.y1, xr, wv); }
        };
        switch (c) {
        case 0: giyeok(); break;
        case 1: dbl(0); break;
        case 2: vb(r.y0, r.y1, r.x0, wv); hb(r.x0, r.x1, yb, wh); break;
        case 3: hb(r.x0, r.x1, r.y0, wh); vb(r.y0, r.y1, r.x0, wv); hb(r.x0, r.x1, yb, wh); break;
        case 4: dbl(3); break;
        case 5: hb(r.x0, r.x1, r.y0, wh); vb(r.y0, ym + wh, xr, wv); hb(r.x0, r.x1, ym, wh); vb(ym, r.y1, r.x0, wv); hb(r.x0, r.x1, yb, wh); break;
        case 6: hb(r.x0, r.x1, r.y0, wh); vb(r.y0, r.y1, r.x0, wv); vb(r.y0, r.y1, xr, wv); hb(r.x0, r.x1, yb, wh); break;
        case 7: vb(r.y0, r.y1, r.x0, wv); vb(r.y0, r.y1, xr, wv); hb(r.x0, r.x1, r.y0 + r.h() * .40f - wh * .3f, wh); hb(r.x0, r.x1, yb, wh); break;
        case 8: dbl(7); break;
        case 9: legs(r, wv); break;
        case 10: dbl(9); break;
        case 11: { float s = std::min(r.w(), r.h() * 1.22f); float cx = (r.x0 + r.x1) / 2; ring({cx - s / 2, r.y0, cx + s / 2, r.y1}, wv, wh); break; }
        case 12: hb(r.x0, r.x1, r.y0, wh); legs({r.x0, r.y0 + wh * .5f, r.x1, r.y1}, wv); break;
        case 13: dbl(12); break;
        case 14: { float g0 = std::max(wh * .45f, r.h() * .07f), t = r.y0 + wh + g0; float cx = (r.x0 + r.x1) / 2, q = r.w() * .24f;
            hb(cx - q, cx + q, r.y0, wh); hb(r.x0, r.x1, t, wh); legs({r.x0, t + wh * .5f, r.x1, r.y1}, wv); break; }
        case 15: giyeok(); hb(r.x0, r.x1 - wv * .5f - (lean ? r.w() * .10f : 0), r.y0 + r.h() * .46f - wh * .4f, wh); break;
        case 16: hb(r.x0, r.x1, r.y0, wh); vb(r.y0, r.y1, r.x0, wv); hb(r.x0, r.x1, ym, wh); hb(r.x0, r.x1, yb, wh); break;
        case 17: hb(r.x0, r.x1, r.y0, wh); vb(r.y0, r.y1, r.x0 + r.w() * .27f - wv / 2, wv); vb(r.y0, r.y1, r.x1 - r.w() * .27f - wv / 2, wv); hb(r.x0, r.x1, yb, wh); break;
        case 18: { float g0 = std::max(wh * .42f, r.h() * .055f), cx = (r.x0 + r.x1) / 2, q = r.w() * .22f, t = r.y0 + wh + g0, rt = t + wh + g0;
            hb(cx - q, cx + q, r.y0, wh); hb(r.x0, r.x1, t, wh);
            float s = std::min(r.w() * .86f, (r.y1 - rt) * 1.7f); ring({cx - s / 2, rt, cx + s / 2, r.y1}, wv, wh); break; }
        }
    }
};

// 종성 27개 → 자음 1~2개
inline const int* jongParts(int t) {
    static const int m[28][2] = {{-1,-1},{0,-1},{1,-1},{0,9},{2,-1},{2,12},{2,18},{3,-1},{5,-1},{5,0},{5,6},{5,7},{5,9},{5,16},{5,17},{5,18},
        {6,-1},{7,-1},{7,9},{9,-1},{10,-1},{11,-1},{12,-1},{14,-1},{15,-1},{16,-1},{17,-1},{18,-1}};
    return m[t];
}
// 가로 획이 많은 자음일수록 세로 공간을 더 준다
inline float consNeed(int c) { static const float n[19] = {.80f,.80f,.82f,1,1,1.3f,1,1.05f,1.05f,.95f,.95f,1.02f,1.06f,1.06f,1.3f,1,1.22f,1.02f,1.5f}; return c < 0 ? 0 : n[c]; }

inline Glyph syllable(int L, int V, int Tj, float w) {
    Builder b; const float M = .035f;
    float wv = w, wh = w * .88f;
    // 모음 분류
    enum { VERT, HORZ, MIX } type = (V <= 7 || V == 20) ? VERT : (V == 8 || V == 12 || V == 13 || V == 17 || V == 18) ? HORZ : MIX;
    const int* jp = jongParts(Tj);
    float jh = 0;
    if (Tj) { float n = std::max(consNeed(jp[0]), consNeed(jp[1])); jh = .335f * (.62f + .38f * n); }
    float yb = 1 - (Tj ? jh + .055f : 0);                    // 윗부분의 아래 경계
    float dense = Tj ? .86f : 1.f;
    wv *= Tj ? .95f : 1; wh *= dense;

    // 세로 모음: 줄기 수, 곁줄기
    auto vertical = [&](int v, float y0, float y1) -> float { // 반환: 모음이 차지한 왼쪽 경계
        b.part = 1;
        bool two = v == 1 || v == 3 || v == 5 || v == 7;       // ㅐㅒㅔㅖ
        float s = two ? std::min(wv, .128f) : std::min(wv, .2f), tk = .135f + s * .12f, h = y1 - y0;
        float ht = std::min(wh, h * .22f), mid = y0 + h * (Tj ? .50f : .46f) - ht / 2;
        float d = std::max(h * .115f, ht * .82f);
        auto ticks = [&](float x0, float x1, bool dbl) { if (dbl) { b.hb(x0, x1, mid - d, ht); b.hb(x0, x1, mid + d, ht); } else b.hb(x0, x1, mid, ht); };
        float R = 1 - M;
        switch (v) {
        case 20: b.vb(y0, y1, R - .05f - s, s); return R - .05f - s;
        case 0: case 2: { float x = R + .02f - tk - s; b.vb(y0, y1, x, s); ticks(x + s * .5f, R + .02f, v == 2); return x; }
        case 4: case 6: { float x = R - s - .015f; b.vb(y0, y1, x, s); ticks(x - tk, x + s * .5f, v == 6); return x - tk * .72f; }
        case 1: case 3: { float x2 = R - s, x1 = x2 - s - std::max(.085f, s * .62f); b.vb(y0 + .025f, y1 - .025f, x1, s); b.vb(y0, y1, x2, s); ticks(x1 + s * .5f, x2 + s * .5f, v == 3); return x1; }
        default: { float x2 = R - s, x1 = x2 - s - std::max(.055f, s * .48f); b.vb(y0 + .025f, y1 - .025f, x1, s); b.vb(y0, y1, x2, s); ticks(x1 - tk * .8f, x1 + s * .5f, v == 7); return x1 - tk * .62f; }
        }
    };
    // 가로 모음: 기둥(bar) 위/아래로 곁줄기. 반환: 초성이 쓸 수 있는 아래 경계
    auto horizontal = [&](int v, float x0, float x1, float y1, bool mix) -> float {
        b.part = 1;
        float t = std::min(wh, .19f), tv = std::min(wv, (x1 - x0) * .2f), tk = (Tj ? .085f : .15f), cx = (x0 + x1) / 2;
        float sp = std::max((x1 - x0) * .15f, tv * .85f);
        if (v == 8 || v == 12) { float y = y1 - t - (Tj ? .0f : .055f); b.hb(x0, x1, y, t);
            if (v == 8) b.vb(y - tk, y + t * .5f, cx - tv / 2, tv); else { b.vb(y - tk, y + t * .5f, cx - sp - tv / 2, tv); b.vb(y - tk, y + t * .5f, cx + sp - tv / 2, tv); }
            return y - tk * .86f; }
        if (v == 13 || v == 17) { float k = tk * (Tj ? 1.15f : 1.7f), y = y1 - k - t; b.hb(x0, x1, y, t);
            if (v == 13) b.vb(y + t * .5f, y1, cx - tv / 2 + (mix ? .02f : 0), tv); else { b.vb(y + t * .5f, y1, cx - sp - tv / 2, tv); b.vb(y + t * .5f, y1, cx + sp - tv / 2, tv); }
            return y; }
        float y = y1 - t - (Tj ? .01f : .10f); b.hb(x0, x1, y, t); return y;
    };

    if (type == VERT) {
        float x = vertical(V, 0, yb);
        b.part = 0;
        float gap = .035f + .02f * (1 - std::min(1.f, w / .2f));
        Rc r{M + .01f, Tj ? .015f : .085f, x - gap, Tj ? yb - .02f : .845f};
        if (L == 14 || L == 18) r.y0 -= Tj ? .015f : .06f;
        b.cons(L, r, wv, wh, L == 0 || L == 1 || L == 15);
    } else if (type == HORZ) {
        float y = horizontal(V, M - .015f, 1 - M + .015f, yb, false);
        b.part = 0;
        b.cons(L, {.135f, (L == 14 || L == 18) ? 0.f : (Tj ? .005f : .03f), .865f, y - (Tj ? .035f : .045f)}, wv, wh);
    } else {
        int hv = V <= 11 ? 8 : V <= 16 ? 13 : 18, vv = V == 9 ? 0 : V == 10 ? 1 : V == 14 ? 4 : V == 15 ? 5 : 20;
        bool two = vv == 1 || vv == 5; float sv = wv; if (two) wv = std::min(wv, .115f); else wv = std::min(wv, .16f);
        float x = vertical(vv, 0, yb); wv = std::min(sv, .16f);
        float save = wh; wh = std::min(wh, .15f);
        float xl = (vv == 4 || vv == 5) ? x + .03f : x - .025f;
        float y = horizontal(hv, M - .01f, xl, yb - (Tj ? .01f : .07f), true); (void)save;
        b.part = 0;
        b.cons(L, {M + .045f, (L == 14 || L == 18) ? .0f : .03f, x - .05f, y - .04f}, wv, wh);
    }
    if (Tj) {
        b.part = 2;
        Rc r{.15f, 1 - jh, 1 - M - .02f, 1};
        if (jp[1] < 0) b.cons(jp[0], r, wv, wh);
        else { float g = .045f + w * .15f, m = (r.w() + .06f - g) / 2; r.x0 -= .06f; b.cons(jp[0], {r.x0, r.y0, r.x0 + m, r.y1}, wv * .92f, wh); b.cons(jp[1], {r.x1 - m, r.y0, r.x1, r.y1}, wv * .92f, wh); }
    }
    return b.g;
}
inline Glyph hangul(uint32_t cp, float w) { int i = int(cp) - 0xAC00; return syllable(i / 588, i / 28 % 21, i % 28, w); }

inline Poly arcPts(float cx, float cy, float rx, float ry, float a0, float a1, int n = 24) {
    Poly p; for (int i = 0; i <= n; i++) { float t = lerp(a0, a1, i / float(n)); p.push_back({cx + rx * std::cos(t), cy + ry * std::sin(t)}); } return p;
}
// 숫자·기호 (필요한 것만). 높이 1, 폭 advance()
inline float advance(uint32_t c) { if (c == ' ') return .34f; if (c == ',' || c == '.') return .26f; if (c == '1') return .42f; if (c < 128) return .62f; return 1.f; }
inline Glyph latin(uint32_t c, float w) {
    Builder b; float t = w * .9f, h = w / 2, X = .54f, Y = 1; // 상자 [0,.54]x[0.12,1]
    float y0 = .12f, m = (y0 + Y) / 2, r = X / 2 - h;
    auto pl = [&](Poly p) { b.poly(thick(p, w)); };
    auto cat = [](Poly a, const Poly& c) { a.insert(a.end(), c.begin(), c.end()); return a; };
    switch (c) {
    case '0': b.ring({0, y0, X, Y}, w, t); break;
    case '1': b.vb(y0, Y, .22f, w); pl({{.02f, y0 + .2f}, {.22f + h, y0 + h * .9f}}); break;
    case '2': pl(cat(arcPts(X / 2, y0 + h + r, r, r, -PI * .95f, PI * .22f), {{h, Y - h}})); b.hb(0, X, Y - t, t); break;
    case '3': pl(arcPts(X / 2 - .02f, y0 + h + .2f, r, .2f, -PI * .85f, PI * .5f)); pl(arcPts(X / 2 - .02f, Y - h - .22f, r + .02f, .22f, -PI * .5f, PI * .85f)); break;
    case '4': b.vb(y0, Y, X - w - .06f, w); pl({{X - w, y0 + .02f}, {h * .8f, Y - .27f}}); b.hb(0, X + .02f, Y - .27f - t / 2, t); break;
    case '5': b.hb(.05f, X - .03f, y0, t); b.vb(y0, m, .05f, w); pl(arcPts(X / 2 - .01f, Y - h - .24f, r, .24f, -PI * .8f, PI * .85f)); break;
    case '6': b.ring({0, m - .1f, X, Y}, w, t); pl({{h * 1.1f, m + .16f}, {X * .72f, y0}}); break;
    case '7': b.hb(0, X, y0, t); pl({{X - h, y0 + t * .5f}, {.18f, Y}}); break;
    case '8': b.ring({.03f, y0, X - .03f, m + t * .3f}, w, t); b.ring({0, m - t * .5f, X, Y}, w, t); break;
    case '9': b.ring({0, y0, X, m + .1f}, w, t); pl({{X - h * 1.1f, m - .16f}, {X * .28f, Y}}); break;
    case 'A': pl({{h, Y}, {X / 2, y0 + .02f}, {X - h, Y}}); b.hb(.1f, X - .1f, Y - .32f, t); break;
    case 'B': b.vb(y0, Y, 0, w); b.hb(0, X * .6f, y0, t); b.hb(0, X * .6f, m - t / 2, t); b.hb(0, X * .6f, Y - t, t); pl(arcPts(X * .55f, (y0 + m) / 2, .16f, (m - y0) / 2 - h * .8f, -PI / 2, PI / 2)); pl(arcPts(X * .55f, (Y + m) / 2, .2f, (Y - m) / 2 - h * .8f, -PI / 2, PI / 2)); break;
    case 'C': pl(arcPts(X / 2 + .02f, m, r + .01f, (Y - y0) / 2 - h, -PI * .28f, -PI * 1.72f, 36)); break;
    case 'D': b.vb(y0, Y, 0, w); b.hb(0, .2f, y0, t); b.hb(0, .2f, Y - t, t); pl(arcPts(.18f, m, X - .18f - h, (Y - y0) / 2 - h, -PI / 2, PI / 2)); break;
    case 'E': b.vb(y0, Y, 0, w); b.hb(0, X - .04f, y0, t); b.hb(0, X - .08f, m - t / 2, t); b.hb(0, X - .04f, Y - t, t); break;
    case 'F': b.vb(y0, Y, 0, w); b.hb(0, X - .04f, y0, t); b.hb(0, X - .08f, m - t / 2, t); break;
    case 'U': { Poly p{{h, y0}}; p = cat(p, arcPts(X / 2, Y - r - h, r, r, PI, 0)); p.push_back({X - h, y0}); pl(p); break; }
    case '+': b.hb(.04f, X - .04f, m - t / 2, t); b.vb(m - .23f, m + .23f, X / 2 - h, w); break;
    case ',': b.vb(Y - w, Y + .1f, .05f, w); break;
    case '.': b.vb(Y - w, Y, .05f, w); break;
    case '-': b.hb(.06f, X - .06f, m - t / 2, t); break;
    case '>': pl({{.06f, m - .24f}, {X - .06f, m}, {.06f, m + .24f}}); break;
    case '?': { float R2 = .235f; pl(cat(arcPts(.29f, .02f + h + R2, R2, R2, -PI * .98f, PI * .30f, 28), {{.29f, .60f}, {.29f, .72f}})); b.vb(1 - w * 1.02f, 1, .29f - h, w); break; }
    }
    return b.g;
}
inline Glyph glyphOf(uint32_t c, float w) { return c >= 0xAC00 && c <= 0xD7A3 ? hangul(c, w) : latin(c, w); }

inline void drawStroke(Layer& L, const Stroke& s, const M3& m, float k = 1, int seg = 0) {
    if (s.k == Stroke::POLY) { V2 q[128]; int n = std::min<int>(128, int(s.p.size())); for (int i = 0; i < n; i++) q[i] = m(s.p[i]); L.fill(q, n, k); }
    else if (s.k == Stroke::RING) {
        V2 c{(s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2}; float rx = (s.x1 - s.x0) / 2, ry = (s.y1 - s.y0) / 2;
        L.ellipse(c, rx, ry, m, k, false, seg); if (rx > s.tx && ry > s.ty) L.ellipse(c, rx - s.tx, ry - s.ty, m, k, true, seg);
    } else L.rect(s.x0, s.y0, s.x1, s.y1, m, k);
}
inline void drawGlyph(Layer& L, const Glyph& g, const M3& m, float k = 1, int seg = 0) { for (auto& s : g) drawStroke(L, s, m, k, seg); }

inline std::vector<uint32_t> utf8(const char* s) {
    std::vector<uint32_t> r; const unsigned char* p = (const unsigned char*)s;
    while (*p) { if (*p < 0x80) r.push_back(*p++); else if (*p < 0xE0) { r.push_back((p[0] & 31) << 6 | (p[1] & 63)); p += 2; } else { r.push_back((p[0] & 15) << 12 | (p[1] & 63) << 6 | (p[2] & 63)); p += 3; } }
    return r;
}
inline float textWidth(const std::vector<uint32_t>& s) { float x = 0; for (auto c : s) x += advance(c); return x; }
inline void drawText(Layer& L, const char* str, const M3& m, float w, float k = 1) {
    float x = 0; for (auto c : utf8(str)) { if (c != ' ') drawGlyph(L, glyphOf(c, w), m * T(x, 0), k); x += advance(c); }
}
