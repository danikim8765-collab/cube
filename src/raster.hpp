// raster.hpp — 면적 누적 방식 벡터 래스터라이저와 "잉크 판" 3장.
// 외부 그래픽 라이브러리 없음. 모든 도형은 다각형이고, 커버리지는 해석적으로 정확하다.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

constexpr int W = 1920, H = 1080;
constexpr float PI = 3.14159265358979f;

struct V2 { float x = 0, y = 0; };
inline V2 operator+(V2 a, V2 b) { return {a.x + b.x, a.y + b.y}; }
inline V2 operator-(V2 a, V2 b) { return {a.x - b.x, a.y - b.y}; }
inline V2 operator*(V2 a, float s) { return {a.x * s, a.y * s}; }
inline float len(V2 a) { return std::sqrt(a.x * a.x + a.y * a.y); }
inline V2 lerp(V2 a, V2 b, float t) { return a + (b - a) * t; }
inline float lerp(float a, float b, float t) { return a + (b - a) * t; }
inline float clamp01(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

// 3x3 투영 변환 (이동·회전·크기·원근을 한 번에)
struct M3 {
    float m[9] = {1, 0, 0, 0, 1, 0, 0, 0, 1};
    V2 operator()(V2 p) const {
        float x = m[0] * p.x + m[1] * p.y + m[2], y = m[3] * p.x + m[4] * p.y + m[5];
        float w = m[6] * p.x + m[7] * p.y + m[8];
        if (w == 1) return {x, y};
        w = std::max(w, 1e-3f);
        return {x / w, y / w};
    }
    float wAt(V2 p) const { return m[6] * p.x + m[7] * p.y + m[8]; }
};
inline M3 operator*(const M3& a, const M3& b) {
    M3 r;
    for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) {
        float s = 0;
        for (int k = 0; k < 3; k++) s += a.m[i * 3 + k] * b.m[k * 3 + j];
        r.m[i * 3 + j] = s;
    }
    return r;
}
inline M3 T(float x, float y) { M3 r; r.m[2] = x; r.m[5] = y; return r; }
inline M3 S(float x, float y) { M3 r; r.m[0] = x; r.m[4] = y; return r; }
inline M3 S(float s) { return S(s, s); }
inline M3 R(float a) { M3 r; float c = std::cos(a), s = std::sin(a); r.m[0] = c; r.m[1] = -s; r.m[3] = s; r.m[4] = c; return r; }
inline M3 Shear(float kx) { M3 r; r.m[1] = kx; return r; }

using Poly = std::vector<V2>;

// 한 겹의 마스크. 선분마다 부호 있는 면적을 쌓고, 행 방향 누적합으로 커버리지를 얻는다.
struct Layer {
    static constexpr int ST = W + 2;
    std::vector<float> a;
    int y0 = H, y1 = 0;
    Layer() : a(size_t(ST) * H, 0.f) {}
    void clear() {
        if (y1 > y0) std::memset(&a[size_t(y0) * ST], 0, sizeof(float) * ST * (y1 - y0));
        y0 = H; y1 = 0;
    }
    void line(V2 p, V2 q, float k) {
        if (p.y == q.y) return;
        float dir = k;
        if (p.y > q.y) { std::swap(p, q); dir = -k; }
        if (q.y <= 0 || p.y >= H) return;
        float dxdy = (q.x - p.x) / (q.y - p.y);
        float x = p.x;
        if (p.y < 0) { x -= p.y * dxdy; p.y = 0; }
        int ys = int(p.y), ye = std::min(H, int(std::ceil(q.y)));
        y0 = std::min(y0, ys); y1 = std::max(y1, ye);
        for (int y = ys; y < ye; y++) {
            float* row = &a[size_t(y) * ST];
            float dy = std::min(float(y + 1), q.y) - std::max(float(y), p.y);
            float xn = x + dxdy * dy, d = dy * dir;
            float xa = std::min(x, xn), xb = std::max(x, xn);
            x = xn;
            xa = std::min(std::max(xa, 0.f), float(W)); xb = std::min(std::max(xb, 0.f), float(W));
            int i0 = int(xa); float x0f = float(i0);
            int i1 = int(std::ceil(xb));
            if (i1 <= i0 + 1) {
                float xm = 0.5f * (xa + xb) - x0f;
                row[i0] += d - d * xm; row[i0 + 1] += d * xm;
            } else {
                float s = 1.f / (xb - xa), xf = xa - x0f;
                float a0 = 0.5f * s * (1 - xf) * (1 - xf), xe = xb - float(i1) + 1, am = 0.5f * s * xe * xe;
                row[i0] += d * a0;
                if (i1 == i0 + 2) row[i0 + 1] += d * (1 - a0 - am);
                else {
                    float a1 = s * (1.5f - xf);
                    row[i0 + 1] += d * (a1 - a0);
                    for (int i = i0 + 2; i < i1 - 1; i++) row[i] += d * s;
                    float a2 = a1 + float(i1 - i0 - 3) * s;
                    row[i1 - 1] += d * (1 - a2 - am);
                }
                row[i1] += d * am;
            }
        }
    }
    // 바깥 윤곽은 항상 +, 구멍은 항상 - 로 방향을 맞춘다 → 겹친 획은 합집합이 된다.
    void fill(const V2* p, int n, float k = 1, bool hole = false) {
        if (n < 3) return;
        float ar = 0, xmin = 1e9, xmax = -1e9, ymin = 1e9, ymax = -1e9;
        for (int i = 0; i < n; i++) {
            const V2 &u = p[i], &v = p[(i + 1) % n];
            ar += u.x * v.y - v.x * u.y;
            xmin = std::min(xmin, u.x); xmax = std::max(xmax, u.x); ymin = std::min(ymin, u.y); ymax = std::max(ymax, u.y);
        }
        if (xmin >= W || xmax <= 0 || ymin >= H || ymax <= 0) return;
        float s = (ar > 0) != hole ? -k : k;
        for (int i = 0; i < n; i++) line(p[i], p[(i + 1) % n], s);
    }
    void fill(const Poly& p, float k = 1, bool hole = false) { fill(p.data(), int(p.size()), k, hole); }
    void rect(float x0, float yA, float x1, float yB, const M3& m = M3(), float k = 1) {
        V2 q[4] = {m({x0, yA}), m({x1, yA}), m({x1, yB}), m({x0, yB})};
        fill(q, 4, k);
    }
    void ellipse(V2 c, float rx, float ry, const M3& m = M3(), float k = 1, bool hole = false, int n = 0) {
        if (rx <= 0 || ry <= 0) return;
        if (!n) { float rs = len(m({c.x + rx, c.y}) - m(c)); n = std::clamp(int(6 + rs * .55f), 12, 220); }
        V2 q[224];
        for (int i = 0; i < n; i++) { float t = 2 * PI * i / n; q[i] = m({c.x + rx * std::cos(t), c.y + ry * std::sin(t)}); }
        fill(q, n, k, hole);
    }
    void ring(V2 c, float r, float w, const M3& m = M3(), float k = 1) {
        ellipse(c, r + w / 2, r + w / 2, m, k); if (r - w / 2 > 0) ellipse(c, r - w / 2, r - w / 2, m, k, true);
    }
};

enum Ink { PINK = 0, YEL = 1, BLU = 2 };
enum Op { ADD, KNOCK, XOR };

struct Plates {
    std::vector<float> c[3];
    Plates() { for (auto& v : c) v.assign(size_t(W) * H, 0.f); }
    void clear() { for (auto& v : c) std::memset(v.data(), 0, v.size() * sizeof(float)); }
    void flood(int p, float k) { std::fill(c[p].begin(), c[p].end(), k); }
    void apply(int p, const Layer& L, Op op, float k = 1) {
        for (int y = L.y0; y < L.y1; y++) {
            const float* a = &L.a[size_t(y) * Layer::ST];
            float* d = &c[p][size_t(y) * W];
            float s = 0;
            for (int x = 0; x < W; x++) {
                s += a[x];
                float m = std::min(std::max(s, 0.f), 1.f) * k, v = d[x];
                d[x] = op == ADD ? v + m - v * m : op == KNOCK ? v * (1 - m) : v + m - 2 * v * m;
            }
        }
    }
    // 연속 톤 f(x,y)를 각도를 준 망점으로 바꿔 찍는다.
    template <class F> void halftone(int p, float cell, float ang, F f, Op op = ADD, int ya = 0, int yb = H) {
        float ca = std::cos(ang) / cell, sa = std::sin(ang) / cell;
        for (int y = std::max(0, ya); y < std::min(H, yb); y++) {
            float* d = &c[p][size_t(y) * W];
            for (int x = 0; x < W; x++) {
                float tone = f(x + .5f, y + .5f);
                if (tone <= 0.004f) continue;
                float u = x * ca + y * sa, v = -x * sa + y * ca;
                u -= std::floor(u) + .5f; v -= std::floor(v) + .5f;
                float r = std::sqrt(u * u + v * v), rr = std::sqrt(clamp01(tone)) * .74f;
                float m = clamp01((rr - r) * cell + .5f), q = d[x];
                d[x] = op == ADD ? q + m - q * m : op == KNOCK ? q * (1 - m) : q + m - 2 * q * m;
            }
        }
    }
};
