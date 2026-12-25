// synth.hpp — 악보의 목소리들을 소리로. 샘플도 외부 음원도 없다.
#pragma once
#include "score.hpp"

struct Stereo { std::vector<float> l, r; explicit Stereo(size_t n = 0) : l(n), r(n) {} };
constexpr int NS = SR * FRAMES / FPS;   // 1,440,000 샘플 = 정확히 30초

// 모음마다 다른 공명(포먼트) 주파수: 글자의 가운뎃소리에 맞춰 입 모양을 흉내 낸다
struct Vow { double f[3], g[3]; };
inline Vow vowelOf(char32_t v) {
  switch (v) {
    case U'ㅏ': case U'ㅑ': case U'ㅘ': return {{830, 1350, 2700}, {1, .75, .32}};
    case U'ㅓ': case U'ㅕ': case U'ㅝ': return {{610, 1010, 2650}, {1, .7, .28}};
    case U'ㅗ': case U'ㅛ': return {{420, 780, 2600}, {1, .6, .18}};
    case U'ㅜ': case U'ㅠ': return {{360, 760, 2500}, {1, .45, .15}};
    case U'ㅡ': return {{400, 1380, 2500}, {1, .5, .25}};
    case U'ㅣ': case U'ㅢ': case U'ㅟ': return {{300, 2250, 2950}, {1, .6, .45}};
    default: return {{540, 1950, 2700}, {1, .62, .36}};   // ㅐ ㅔ ㅚ ㅞ …
  }
}
inline Vow onset(char32_t v) {   // 이중모음은 다른 입 모양에서 미끄러져 들어온다
  switch (v) { case U'ㅑ': case U'ㅕ': case U'ㅛ': case U'ㅠ': return vowelOf(U'ㅣ'); case U'ㅘ': case U'ㅙ': return vowelOf(U'ㅗ'); case U'ㅝ': case U'ㅟ': case U'ㅞ': return vowelOf(U'ㅜ'); default: return vowelOf(v); }
}
struct SVF {   // 상태변수 대역통과 필터
  double a = 0, b = 0, g = 0, k = 1, a1 = 0;
  void set(double f, double Q, double sr) { g = std::tan(PI * std::min(f, sr * .45) / sr); k = 1 / Q; a1 = 1 / (1 + g * (g + k)); }
  double bp(double x) { double v3 = x - b, v1 = a1 * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return v1 * k; }
  double lp(double x) { double v3 = x - b, v1 = a1 * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return v2; }
  double hp(double x) { double v3 = x - b, v1 = a1 * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return x - k * v1 - v2; }
};

struct Synth {
  const Score& S; Stereo dry{NS}, wet{NS}, drums{NS}, out{NS};
  explicit Synth(const Score& s) : S(s) {}

  static const std::vector<float>& fir() {   // 192→48 kHz 솎아내기용 저역통과
    static std::vector<float> h = [] { int N = 161; std::vector<float> k(N); double s = 0; for (int i = 0; i < N; i++) { double x = i - (N - 1) / 2., fc = 21500. / SRX, w = .42 - .5 * std::cos(TAU * i / (N - 1)) + .08 * std::cos(2 * TAU * i / (N - 1)); double v = x == 0 ? 2 * fc : std::sin(TAU * fc * x) / (PI * x); k[i] = float(v * w); s += k[i]; } for (auto& v : k) v /= s; return k; }();
    return h;
  }
  void voice(const Voice& v, Stereo& D, Stereo& R) const {
    int64_t n0 = std::max<int64_t>(0, (int64_t)(v.t0 * SR) - 32), n1 = std::min<int64_t>(NS, (int64_t)(v.t1 * SR) + 64); int n = int(n1 - n0); if (n <= 0) return;
    const auto& h = fir(); int HN = (int)h.size(), pad = HN / 2; std::vector<cf> z(n * OS + HN); render(v, n0 * OS - pad, (int)z.size(), z.data());
    SVF F1[3][2], lp[2]; Vow va = vowelOf(U'ㅏ'), vb = va; bool fm = v.vowel >= 0xAC00 && v.vowel <= 0xD7A3; if (fm) { char32_t j = hangul::JUNG[hangul::split(v.vowel).jung]; va = onset(j); vb = vowelOf(j); }
    for (int c = 0; c < 2; c++) lp[c].set(std::min<double>(v.dryLP, 20000), .6, SRX);
    double lift[3]; for (int f = 0; f < 3; f++) lift[f] = std::pow(std::max(500., vb.f[f]) / 500, 1.05);   // 획의 배음은 위로 갈수록 약해지므로 높은 공명을 들어 올린다
    double mx = 0, my = 0;  // 모양의 무게중심(직류)은 귀에 들리지 않으므로 뺀다
    float mg = 1, ml = 1, mr = 1;
    for (size_t i = 0; i < z.size(); i++) {
      if (i % TICK == 0) {
        double t = double(n0 * OS - pad + (int64_t)i) / SRX; Ctl k = v.at(std::max(t, v.t0)); mg = k.gain; ml = k.gl; mr = k.gr; if (v.dryLP < 19000) for (int c = 0; c < 2; c++) lp[c].set(std::clamp<double>(v.dryLP * k.bright, 60, 20000), .6, SRX);
        if (fm) { double e = smooth(seg(t, v.t0 + .02, v.t0 + .16)); for (int f = 0; f < 3; f++) for (int c = 0; c < 2; c++) F1[f][c].set(lerp(va.f[f], vb.f[f], e), f == 0 ? 6 : f == 1 ? 8 : 9, SRX); }
      }
      double x = z[i].real(), y = z[i].imag(); if (v.kind == TABLE) { mx += (x - mx) * .0002; my += (y - my) * .0002; x -= mx; y -= my; }
      double ox = v.dryLP < 19000 ? lp[0].lp(x) * v.dry : x * v.dry, oy = v.dryLP < 19000 ? lp[1].lp(y) * v.dry : y * v.dry;
      if (fm) for (int f = 0; f < 3; f++) { double g = vb.g[f] * 1.35 * lift[f]; ox += F1[f][0].bp(x) * g; oy += F1[f][1].bp(y) * g; }
      z[i] = cf(float(ox * mg * v.ag * ml), float(oy * mg * v.ag * mr));
    }
    for (int i = 0; i < n; i++) {
      double l = 0, r = 0; const cf* q = &z[i * OS]; for (int k = 0; k < HN; k++) { l += q[k].real() * h[k]; r += q[k].imag() * h[k]; }
      double t = double(n0 + i) / SR, e = clamp01((v.t1 - t) / .004);
      double d = v.ducked || v.scene >= 3 && v.scene <= 6 ? duck(t) : 1; l *= e * d; r *= e * d;
      D.l[n0 + i] += float(l); D.r[n0 + i] += float(r); R.l[n0 + i] += float(l * v.send); R.r[n0 + i] += float(r * v.send);
    }
  }
  double duck(double t) const { double d = 1; for (double k : S.kicks) if (t >= k && t < k + .4) d = 1 - .72 * std::exp(-(t - k) * 11); return d; }

  // 북과 잡음. 잡음은 (왼쪽, 오른쪽) 난수 쌍이고, 화면에서는 같은 난수가 먼지의 좌표가 된다.
  void hit(const Hit& h) {
    int64_t n0 = std::llround(h.t * SR); Rng r(h.seed + 1); auto put = [&](int64_t i, double l, double rr, double sd) { if (i >= 0 && i < NS) { drums.l[i] += float(l); drums.r[i] += float(rr); wet.l[i] += float(l * sd); wet.r[i] += float(rr * sd); } };
    if (h.type == KICK) { double p = 0; for (int i = 0; i < SR * .42; i++) { double t = double(i) / SR, f = 49 + 130 * std::exp(-t * 34) + 900 * std::exp(-t * 320); p += f / SR; double e = std::exp(-t * 8.6) * clamp01((.42 - t) / .05), x = std::tanh(1.7 * std::sin(TAU * p) * e) * .62 * h.vel; put(n0 + i, x, x, .02); } }
    else if (h.type == CLAP) { SVF a[2]; for (auto& q : a) q.set(1450, 1.1, SR); SVF b[2]; for (auto& q : b) q.set(700, .7, SR); for (int i = 0; i < SR * .30; i++) { double t = double(i) / SR, e = 0; for (double d : {0., .010, .021}) if (t >= d) e = std::max(e, std::exp(-(t - d) * 160)); e = std::max(e, t > .021 ? .55 * std::exp(-(t - .021) * 17) : 0); double l = b[0].hp(a[0].bp(r.n())), q = b[1].hp(a[1].bp(r.n())); put(n0 + i, l * e * .92 * h.vel, q * e * .92 * h.vel, .28); } }
    else if (h.type == HAT) { SVF a[2]; for (auto& q : a) q.set(8200, .8, SR); double dk = h.vel > .6 ? 34 : 75; for (int i = 0; i < SR * .16; i++) { double t = double(i) / SR, e = std::exp(-t * dk) * std::min(1., t * 3000); double l = a[0].hp(r.n()), q = a[1].hp(r.n()); put(n0 + i, l * e * .19 * h.vel, q * e * .19 * h.vel, .12); } }
    else if (h.type == IMPACT) { SVF a[2]; double p = 0; for (int i = 0; i < SR * 2.4; i++) { double t = double(i) / SR; if (i % 32 == 0) for (auto& q : a) q.set(260 + 7800 * std::exp(-t * 3.2), .6, SR); double e = std::exp(-t * 2.6) * std::min(1., t * 900); double l = a[0].lp(r.n()), q = a[1].lp(r.n()); double f = 36.7 + 26 * std::exp(-t * 9); p += f / SR; double s = std::sin(TAU * p) * std::exp(-t * 1.9) * .42 * h.vel; put(n0 + i, l * e * .30 * h.vel + s, q * e * .30 * h.vel + s, .22); } }
    else if (h.type == RISER) { SVF a[2]; int N = int(h.dur * SR); for (int i = 0; i < N; i++) { double u = double(i) / N, t = double(i) / SR; if (i % 32 == 0) for (auto& q : a) q.set(300 * std::pow(28, u), 1.4, SR); double e = std::pow(u, 2.4) * clamp01((h.dur - t) / .012); double l = a[0].bp(r.n()), q = a[1].bp(r.n()); put(n0 + i, l * e * .34 * h.vel, q * e * .34 * h.vel, .3); } }
  }

  bool muted(double t, double& g) const { g = 1; for (auto& m : S.mutes) { g = std::min(g, 1 - smooth(seg(t, m.first - .012, m.first)) * (t < m.second ? 1 : 0)); } return g < .5; }

  // 잔향: 8줄 되먹임 지연망(FDN). 침묵 구간에서는 되먹임을 끊어 완전히 비운다.
  void reverb() {
    const int L[8] = {1433, 1811, 2153, 2539, 2927, 3371, 3847, 4297}; std::vector<double> buf[8]; int pos[8] = {}; double lp[8] = {}; for (int i = 0; i < 8; i++) buf[i].assign(L[i], 0);
    std::vector<double> ap[4]; const int AL[4] = {223, 367, 491, 647}; int ai[4] = {}; for (int i = 0; i < 4; i++) ap[i].assign(AL[i], 0); int pre = 720; double hx = 0, hy = 0;
    for (int n = 0; n < NS; n++) {
      double t = double(n) / SR, g; muted(t, g); double T60 = t > 25 ? 1.5 : 2.3; double cut = seg(t, F(752), F(752) + .03) * (1 - seg(t, F(754.5), F(755.5))); cut = std::max(cut, seg(t, F(152), F(158)) * (1 - seg(t, F(161), F(162))));
      double il = n >= pre ? wet.l[n - pre] : 0, ir = n >= pre ? wet.r[n - pre] : 0; double xin[2] = {il, ir};
      for (int c = 0; c < 2; c++) for (int k = 0; k < 2; k++) { int q = c * 2 + k; double d = ap[q][ai[q]], v = xin[c] - .6 * d; ap[q][ai[q]] = v; ai[q] = (ai[q] + 1) % AL[q]; xin[c] = d + .6 * v; }
      double o[8], s = 0; for (int i = 0; i < 8; i++) { double y = buf[i][pos[i]]; lp[i] += (y - lp[i]) * .42; o[i] = lp[i]; s += o[i]; }
      double wl = 0, wr = 0; for (int i = 0; i < 8; i++) { (i & 1 ? wr : wl) += o[i] * ((i >> 1) & 1 ? -1 : 1); double fb = std::pow(10, -3.0 * L[i] / SR / T60) * g * (1 - cut); buf[i][pos[i]] = (o[i] - s * .25) * fb + (i & 1 ? xin[1] : xin[0]) * .5 * g; pos[i] = (pos[i] + 1) % L[i]; }
      hx += (wl - hx) * .02; hy += (wr - hy) * .02;   // 저역은 덜어 낸다
      out.l[n] = float(dry.l[n] + drums.l[n] + (wl - hx) * .62); out.r[n] = float(dry.r[n] + drums.r[n] + (wr - hy) * .62);
    }
  }

  // ── 라우드니스 (ITU-R BS.1770) ──
  static double lufs(const Stereo& a) {
    auto kw = [](const std::vector<float>& x) {
      std::vector<double> y(x.size()); double b[2][3] = {{1.53512485958697, -2.69169618940638, 1.19839281085285}, {1, -2, 1}}, c[2][2] = {{-1.69065929318241, .73248077421585}, {-1.99004745483398, .99007225036621}}; double s[2][2] = {};
      for (size_t i = 0; i < x.size(); i++) { double v = x[i]; for (int k = 0; k < 2; k++) { double w = v - c[k][0] * s[k][0] - c[k][1] * s[k][1]; v = b[k][0] * w + b[k][1] * s[k][0] + b[k][2] * s[k][1]; s[k][1] = s[k][0]; s[k][0] = w; } y[i] = v; } return y; };
    auto l = kw(a.l), r = kw(a.r); std::vector<double> p; int B = SR * 2 / 5, H_ = SR / 10; for (int i = 0; i + B <= (int)l.size(); i += H_) { double s = 0; for (int k = 0; k < B; k++) s += l[i + k] * l[i + k] + r[i + k] * r[i + k]; p.push_back(s / B); }
    auto gate = [&](double th) { double s = 0; int n = 0; for (double q : p) if (-.691 + 10 * std::log10(q + 1e-15) > th) s += q, n++; return n ? s / n : 1e-15; }; double g1 = gate(-70), th = -.691 + 10 * std::log10(g1) - 10; return -.691 + 10 * std::log10(gate(th));
  }
  static double truePeak(const std::vector<float>& x, size_t i) {   // 4배 보간 정점
    static const std::vector<std::vector<double>> h = [] { std::vector<std::vector<double>> k(4, std::vector<double>(24)); for (int p = 0; p < 4; p++) for (int n = 0; n < 24; n++) { double t = n - 11.5 + .5 - p / 4.0 , w = .5 + .5 * std::cos(PI * t / 12.5); k[p][n] = (std::abs(t) < 1e-9 ? 1 : std::sin(PI * t) / (PI * t)) * w; } return k; }();
    double m = 0; for (int p = 0; p < 4; p++) { double s = 0; for (int n = 0; n < 24; n++) { int64_t j = (int64_t)i + n - 11; if (j >= 0 && j < (int64_t)x.size()) s += x[j] * h[p][n]; } m = std::max(m, std::abs(s)); } return m;
  }

  void master() {
    // 저역은 가운데로(110 Hz 아래 모노), 들리지 않는 초저역 제거
    { SVF h[2], x[2]; for (int c = 0; c < 2; c++) { h[c].set(24, .7, SR); x[c].set(105, .6, SR); }
      for (int i = 0; i < NS; i++) { double l = h[0].hp(out.l[i]), r = h[1].hp(out.r[i]); double sd = (l - r) * .5, m = (l + r) * .5; bool lit = i >= F(150) * SR && i < F(313) * SR; double s2 = x[0].lp(sd); if (!lit) sd -= s2; out.l[i] = float(m + sd); out.r[i] = float(m - sd); } }
    for (int i = 0; i < NS; i++) { double g; muted(double(i) / SR, g); double e = clamp01((NS - 1 - i) / (SR * .12)); out.l[i] *= g * e; out.r[i] *= g * e; }
    // 부드러운 압축
    { double env = 0; for (int i = 0; i < NS; i++) { double p = std::max(std::abs(out.l[i]), std::abs(out.r[i])); env += (p - env) * (p > env ? .004 : .00012); double db = 20 * std::log10(env + 1e-9), over = db + 13; double g = over > 0 ? std::pow(10, -over * .28 / 20) : 1; out.l[i] *= g; out.r[i] *= g; } }
    Stereo src = out; double gain = std::pow(10, (-14 - lufs(out)) / 20);
    for (int it = 0; it < 7; it++) {     // -14 LUFS 에 맞을 때까지: 게인 → 리미터 → 다시 측정
      const double ceil_ = std::pow(10, -1.6 / 20); int LA = 144; std::vector<float> g(NS, 1.f);
      Stereo t(NS); for (int i = 0; i < NS; i++) { t.l[i] = float(src.l[i] * gain); t.r[i] = float(src.r[i] * gain); }
      parallel(64, [&](int c) { for (int i = int(int64_t(NS) * c / 64); i < int64_t(NS) * (c + 1) / 64; i++) { double p = std::max(truePeak(t.l, i), truePeak(t.r, i)); if (p > ceil_) g[i] = float(ceil_ / p); } });
      std::vector<float> m(NS); { std::vector<int> dq; size_t hd = 0; for (int i = 0; i < NS + LA; i++) { if (i < NS) { while (dq.size() > hd && g[dq.back()] >= g[i]) dq.pop_back(); dq.push_back(i); } int o = i - LA; if (o >= 0) { while (dq[hd] < o - LA) hd++; m[o] = g[dq[hd]]; } } }
      double acc = 0; std::vector<double> cum(NS + 1); for (int i = 0; i < NS; i++) cum[i + 1] = cum[i] + m[i]; double rel = 1; (void)acc;
      for (int i = 0; i < NS; i++) { int a = std::max(0, i - LA), b = std::min(NS, i + LA + 1); double s = std::min<double>((cum[b] - cum[a]) / (b - a), 1); rel = std::min(s, rel + (1 - rel) * .00035); out.l[i] = float(t.l[i] * rel); out.r[i] = float(t.r[i] * rel); }
      double L = lufs(out); fprintf(stderr, "  mastering %d: %.2f LUFS (gain %.2f dB)\n", it, L, 20 * std::log10(gain)); if (std::abs(L + 14) < .03) break; gain *= std::pow(10, (-14 - L) / 20);
    }
  }
  void run() {
    const int G = 8; std::vector<Stereo> D(G, Stereo(NS)), R(G, Stereo(NS)); parallel(G, [&](int g) { for (size_t i = g; i < S.v.size(); i += G) voice(S.v[i], D[g], R[g]); });
    for (int g = 0; g < G; g++) for (int i = 0; i < NS; i++) { dry.l[i] += D[g].l[i]; dry.r[i] += D[g].r[i]; wet.l[i] += R[g].l[i]; wet.r[i] += R[g].r[i]; }
    for (auto& h : S.hits) hit(h);
    reverb(); master();
  }
  void writeWav(const std::string& f) const {   // 32비트 부동소수 WAV
    FILE* o = fopen(f.c_str(), "wb"); uint32_t bytes = NS * 8; auto u32 = [&](uint32_t v) { fwrite(&v, 4, 1, o); }; auto u16 = [&](uint16_t v) { fwrite(&v, 2, 1, o); };
    fwrite("RIFF", 1, 4, o); u32(36 + bytes); fwrite("WAVEfmt ", 1, 8, o); u32(16); u16(3); u16(2); u32(SR); u32(SR * 8); u16(8); u16(32); fwrite("data", 1, 4, o); u32(bytes); std::vector<float> b(NS * 2); for (int i = 0; i < NS; i++) b[2 * i] = out.l[i], b[2 * i + 1] = out.r[i]; fwrite(b.data(), 4, b.size(), o); fclose(o);
  }
};
