// score.hpp — 악보이자 콘티. 112.5 BPM: 한 박 = 16프레임, 한 마디 = 64프레임, 16분음표 = 4프레임.
// 모든 시각은 프레임 번호로 적는다. 여기 적힌 Voice 가 곧 소리이고 곧 그림이다.
#pragma once
#include "hangul.hpp"
#include "icons.hpp"
#include "voice.hpp"

// ── 색 ──
// 왼쪽 귀 = 다홍, 오른쪽 귀 = 청록. 두 빛을 더하면 흰색이 된다.
const RGB EAR_L{1.00f, .26f, .09f}, EAR_R{.05f, .74f, .95f}, WHITE{1.0f, .97f, .92f};
const RGB INK = hex(0x0E0D12), CRM = hex(0xF7F0E1), VER = hex(0xFF4B2B), YEL = hex(0xFFC31F), PNK = hex(0xFF9DBB), GRN = hex(0x0FA36B), BLU = hex(0x2350E6), CYA = hex(0x35C4D6);

enum HitType { KICK, CLAP, HAT, IMPACT, RISER, SUBDROP, SPARK };
struct Hit { double t; HitType type; float vel; uint32_t seed; double dur = 0; };

struct Pair { int on; const char* word; int ans, end; const char* icon; RGB bg1, ink1, bg2, ink2; double ex, ey; std::vector<double> chord; std::vector<double> mel; };
struct Stage { int f0, f1, nx, ny; };

struct Score {
  std::vector<Voice> v; std::vector<Hit> hits;
  std::vector<std::pair<double, double>> mutes;      // 완전한 침묵
  std::vector<Pair> pairs; std::vector<Stage> stages;
  std::vector<double> kicks;                          // 다른 소리를 눌러 주는 박

  struct Slot { char32_t c; double x; int i; };
  static std::vector<Slot> layout(const std::string& s, double adv, double space) {
    std::vector<Slot> o; double x = 0; int i = 0;
    for (char32_t c : hangul::u32(s)) { if (c == U' ') { x += space; continue; } double w = c == U'?' ? adv * .72 : adv; o.push_back({c, x + w / 2, i++}); x += w; }
    for (auto& k : o) k.x -= x / 2; return o;
  }
  Voice& add(int scene, int id, double f0, double f1) { v.emplace_back(); Voice& a = v.back(); a.scene = scene; a.id = id; a.t0 = F(f0); a.t1 = F(f1); return a; }
  // 말하듯이: 첫소리는 또렷하고 뒤는 가라앉는다
  static void voiceEnv(Ctl& k, double u, double hold = .40) { k.gain = hold + (1.05 - hold) * std::exp(-std::max(0., u) * 6.5); k.bright = .45 + 1.9 * std::exp(-std::max(0., u) * 9); }
  static double glide(double a, double b, double x) { return a * std::pow(b / a, clamp01(x)); }

  // ── 0. 점, 그리고 첫 고백 ──
  void sayIntro() {
    { Voice& a = add(0, 100, 0, 26); a.kind = LISS; a.ag = .10; a.send = .5; a.split = true;     // 첫 핑: 원이 줄어들어 점이 된다
      a.fn = [](double t, Ctl& k) { k.size = .62 * std::exp(-t * 7.5) * seg(t, 0, .004); k.f = k.f2 = midi(86); k.aux = 1 / midi(86); k.lum = 1.1 * std::exp(-t * 1.5); }; }
    const double em = .148, adv = .325, sp = .17;
    auto line = [&](const std::string& s, std::vector<int> on, std::vector<double> note, int out0, int out1, int scene, bool flatten) {
      for (auto& q : layout(s, adv, sp)) {
        double t0 = F(on[q.i]), n = note[q.i], x = q.x, a0 = F(out0), a1 = F(out1); int i = q.i;
        Voice& a = add(scene, i, on[q.i], out1 + 1); a.keys = {{t0, hangul::glyph(q.c), 0}}; a.vowel = q.c; a.ag = 1.25; a.send = .42; a.split = true; a.width = 1.6;
        a.fn = [=](double t, Ctl& k) {
          double u = t - t0, c = seg(t, a0, a1);
          k.size = em * spring(u, 3.0, 9); k.bw = lerp(0, 15, easeOut(u / .20, 2.4)); k.f = midi(n) * std::pow(2, -.35 * std::exp(-u * 26));
          double e = easeOut(u / .22, 4); k.px = x * e; k.lum = lerp(1.6, 1.0, seg(u, 0, .25));
          k.f *= 1 + .0035 * std::sin(TAU * 5.1 * t + i) * smooth(u * 3); voiceEnv(k, u);
          if (!flatten) { double z = easeIn(c, 3); k.size *= 1 - z; k.px *= 1 - z; k.f *= std::pow(2, -.6 * z); k.bw = lerp(k.bw, 1, z); }
          else {                      // 글자가 납작해진다 = 오른쪽 귀가 꺼진다
            double z = easeIO(c, 3); k.sy = 1 - z; k.sx = 1 + z * 6; k.px = x * (1 - z); k.f = glide(k.f, 220, z); k.bw = lerp(k.bw, 0, z); k.lum *= 1 - .75 * z; k.gain *= 1 - .7 * z;
          }
        };
      }
    };
    line("나는 들을 수 없다", {24, 28, 40, 44, 48, 60, 64}, {57, 60, 62, 60, 57, 55, 50}, 80, 88, 0, false);
    line("그래서 그린다", {96, 100, 104, 116, 120, 124}, {50, 53, 57, 60, 64, 62}, 144, 158, 1, true);
    mutes.push_back({F(87.4), F(95.7)});
  }

  // ── 1. 규칙: 가로는 왼쪽 귀, 세로는 오른쪽 귀 ──
  // ── 2. 두 귀 사이의 거리: 옥타브 → 5도 → 4도 → … → 유니즌 ──
  struct Step { int fr; double L, R, T; };
  std::vector<Step> ladder = {{224, 220, 220, 1 / 220.}, {240, 220, 440, 1 / 220.}, {256, 440 * 2 / 3., 440, 3 / 440.}, {272, 330, 440, 1 / 110.}, {280, 352, 440, 1 / 88.}, {288, 440 * 5 / 6., 440, 6 / 440.}, {296, 440 * 8 / 9., 440, 9 / 440.}, {304, 412.5, 440, 1 / 27.5}, {309, 440, 440, 1 / 440.}};
  void duo() {
    Voice& a = add(2, 0, 150, 314); a.kind = LISS; a.style = BEAM; a.ag = .20; a.send = .035; a.width = 1.7; a.earMix = 1; a.dry = 1; a.dryLP = 20000;
    auto lad = ladder;
    a.fn = [=](double t, Ctl& k) {
      double fr = t * FPS;
      double sx = 1.62 * spring(t - F(150), 1.9, 9), sy = 0, rot = 0;
      double turn = easeIO(seg(fr, 188, 197), 3); rot = PI / 2 * turn; sx = lerp(sx, .84, turn);
      sy = .84 * spring(t - F(222), 1.6, 9) * (fr >= 222);
      int i = 0; while (i + 1 < (int)lad.size() && fr >= lad[i + 1].fr) i++;
      double L = lad[i].L, R = lad[i].R; k.aux = lad[i].T;
      if (i) { double e = easeIO(seg(fr, lad[i].fr, lad[i].fr + 2.5), 2); L = glide(lad[i - 1].L, L, e); R = glide(lad[i - 1].R, R, e); if (e < 1) k.aux = 1 / 30.; double u = t - F(lad[i].fr); double dip = .22 * std::exp(-u * 13) * (1 - std::exp(-u * 110)); sx *= 1 - dip; sy *= 1 - dip; }
      double out = easeIn(seg(fr, 306, 313), 2.2); sx *= 1 - out; sy *= 1 - out;
      k.size = 1; k.sx = sx; k.sy = sy; k.rot = rot; k.gain = fr < 188 ? .42 : fr < 224 ? lerp(.42, .72, seg(fr, 188, 197)) : lerp(.72, 1.0, seg(fr, 232, 306)); k.f = R + (fr > 238 ? .55 : 0); k.f2 = L; k.lum = (1.0 + .5 * std::exp(-std::max(0., t - F(150)) * 6)) * (i && fr < lad[i].fr + 2.5 ? .74 : 1);   // 음이 미끄러지는 두 프레임은 선이 촘촘해지므로 그만큼 어둡게(깜빡임 방지)
    };
    // 귀 이름표
    auto label = [&](const std::string& s, int on, int off, double x, double y, std::vector<double> note, int id) {
      for (auto& q : layout(s, .188, .09)) {
        double t0 = F(on + 4 * q.i), a0 = F(off), n = note[q.i], X = x + q.x; int i = q.i;
        Voice& b = add(2, id + i, on + 4 * q.i, off + 8); b.keys = {{t0, hangul::glyph(q.c), 0}}; b.vowel = q.c; b.ag = 1.1; b.send = .03; b.split = true; b.width = 1.3;
        b.fn = [=](double t, Ctl& k) { double u = t - t0, c = easeIn(seg(t, a0, a0 + F(7)), 2); k.size = .086 * spring(u, 3, 9) * (1 - c); voiceEnv(k, u, .3); k.bw = lerp(0, 15, easeOut(u / .16, 2.4)); k.f = midi(n); k.px = X; k.py = y; k.lum = 1.0; (id < 20 ? k.gr : k.gl) = 0; };      // 이름표도 그 귀에서만 들린다
      }
    };
    label("왼쪽 귀", 164, 186, -1.30, .20, {57, 60, 64}, 10);
    label("오른쪽 귀", 196, 214, .56, .70, {57, 60, 62, 64}, 20);
    hits.push_back({F(294), RISER, .62, 5, F(18)});
    mutes.push_back({F(312.6), F(319.6)});
  }

  // ── 3. 부르면 모양이 된다 ──
  void montage() {
    pairs = {
      {320, "고양이", 336, 352, "cat", VER, CRM, YEL, INK, .7, -.7, {38, 50, 57, 65}, {62, 65, 69}},
      {352, "버그", 368, 384, "bug", BLU, CRM, PNK, INK, -.7, -.7, {38, 50, 60, 65}, {60, 65}},
      {384, "봄", 388, 400, "flower", GRN, CRM, CRM, INK, .7, -.7, {34, 46, 53, 62}, {65}},
      {400, "비", 404, 416, "umbrella", YEL, INK, BLU, CRM, -.7, -.7, {34, 46, 57, 65}, {69}},
      {416, "달", 420, 432, "moon", CRM, INK, INK, YEL, .7, -.7, {36, 48, 55, 64}, {67}},
      {432, "새", 436, 448, "bird", PNK, INK, VER, CRM, -.7, -.7, {33, 45, 55, 61}, {73}}};
    int id = 0;
    for (auto& p : pairs) {
      double A = F(p.ans), E = F(p.end); bool solo = hangul::u32(p.word).size() == 1; auto sl = layout(p.word, .70, .2); int n = (int)sl.size(); auto ic = icon::get(p.icon); bool fast = p.end - p.ans < 14; double wsz = solo ? .46 : .30;
      double isz = std::string(p.icon) == "whale" ? .80 : .68;
      for (int j = 0; j < 4; j++) {      // 네 목소리: 앞의 것들은 음절에서 그림으로, 나머지는 그림에서 태어난다
        bool born = j < n; double on = born ? F(p.on + 4 * j) : A; double x = born ? sl[j].x : 0; double n0 = born ? p.mel[j] : p.chord[(j + 0) % 4]; double n1 = p.chord[j];
        Voice& a = add(3, id * 10 + j, on * FPS, p.end + 7); a.style = born || j == 0 ? BOLD : HIDDEN; a.layer = id;
        if (born) a.keys = {{on, hangul::glyph(sl[j].c), 0}, {A, ic, F(4)}}; else a.keys = {{A, ic, 0}};
        a.vowel = born ? sl[j].c : 0; a.ag = j == 0 ? .52 : .30; a.send = .12; a.dry = .9; a.dryLP = j == 0 ? 2200 : 6500;
        a.fn = [=](double t, Ctl& k) {
          double u = t - on, w = t - A;
          double m = born ? easeIO(seg(w, 0, F(4)), 3) : 1;
          int hit = w < F(8) ? 0 : (w < F(12) || fast) ? 1 : 2; double ws = std::max(0., w) - (hit == 0 ? 0 : hit == 1 ? F(8) : F(12)), pop = hit ? .11 : .22;      // 16분음표에 다시 친다
          double s0 = wsz * spring(u, 3.4, solo ? 16 : 10), s1 = isz * (born ? 1 : 1) * (1 + pop * std::exp(-ws * 9) * std::sin(std::min(1.0, ws * 9) * PI));
          k.size = lerp(s0, s1, m); k.px = x * (1 - m); k.bw = w < 0 ? lerp(1, 15, easeOut(u / .10, 2)) : w < F(2) ? lerp(15, 2, w / F(2)) : lerp(2, 15, easeOut((w - F(2)) / F(3.4), 2));      // 배음을 줄여 둥글게 녹였다가 다시 편다
          k.f = w < 0 ? midi(n0) * std::pow(2, -.4 * std::exp(-u * 40)) : midi(n0) * std::pow(2, (n1 - n0) / 12 * easeOut(w / .05, 2) + (hit == 2 && j < 2 ? 1 : 0));
          k.bright = .7 + 1.4 * std::exp(-(w < 0 ? u : ws) * 10); k.gain = (w < 0 ? .27 / wsz : (hit ? .72 : 1) * std::exp(-ws * 4.2)) * (1 - seg(t, E - F(1), E + F(.6)));
          if (w < 0) k.gain *= std::exp(-std::max(0., u) * 1.5);
        };
      }
      id++;
    }
    // 타일: 부르는 사람이 많아진다
    stages = {{448, 464, 3, 2}, {464, 480, 6, 3}, {480, 512, 8, 4}};
    static const char* names[] = {"star", "heart", "fish", "moon", "house", "key", "bird", "tree", "bolt", "note", "eye", "cloud", "smile", "rocket", "brace", "spiral", "mush", "apple", "gear", "leaf", "bfly", "cat", "cup", "flower"};
    static const double sc[] = {50, 53, 57, 60, 62, 64, 65, 69, 72, 74, 76, 77, 81, 84};
    for (int g = 0; g < 3; g++) {
      Stage S = stages[g]; int N = S.nx * S.ny;
      for (int j = 0; j < N; j++) {
        int cx = j % S.nx, cy = j / S.nx; double x = ((cx + .5) / S.nx - .5) * 2 * W / H, y = (.5 - (cy + .5) / S.ny) * 2, cell = std::min(2.0 * W / H / S.nx, 2.0 / S.ny) * .33;
        Voice& a = add(4 + g, j, S.f0, S.f1 + 2); a.style = BOLD; a.ag = .80 / std::sqrt((double)N) * (g == 0 ? .5 : g == 1 ? .9 : 1.1); a.send = .22; a.dry = .8; a.dryLP = 5200; int ns = (S.f1 - S.f0) / 4;
        for (int q = 0; q < ns; q++) a.keys.push_back({F(S.f0 + 4 * q), icon::get(names[(j * 7 + q * 5 + g * 3 + cy) % 24]), F(.9)});
        double nt = sc[(cx * 3 + cy * 2 + g) % 14]; int f0 = S.f0; double kill = g == 2 ? F(496 + 13 * rnd(j, 9)) : 1e9; double T1 = F(S.f1);
        a.fn = [=](double t, Ctl& k) {
          double u = t - F(f0); int q = (int)std::floor(u / F(4) + 1e-6); double w = u - q * F(4); int up = (q * 3 + cx) % 4;
          k.size = cell * (1 - .45 * std::exp(-w * 34)); k.px = x; k.py = y; k.f = midi(nt + (up == 3 ? 12 : up == 1 ? 5 : 0)); k.bw = q || g ? lerp(3, 15, easeOut(w / F(1.6), 2)) : 15; k.bright = .6 + 1.6 * std::exp(-w * 20);
          k.gain = (.25 / cell) * std::exp(-w * 9) * (1 - seg(t, T1 - F(.5), T1)); double d = easeIn(seg(t, kill, kill + F(4)), 2); k.size *= 1 - d; k.f *= std::pow(2, -1.5 * d); k.lum = 1 - d; k.aux = float(q);
        };
      }
    }
    for (int b = 0; b < 12; b++) { hits.push_back({F(320 + 16 * b), KICK, b >= 11 ? .75f : 1.f, uint32_t(b)}); kicks.push_back(F(320 + 16 * b)); if (b & 1) hits.push_back({F(320 + 16 * b), CLAP, .8, uint32_t(100 + b)}); }
    for (int q = 0; q < 44; q++) if (q % 4) hits.push_back({F(320 + 4 * q), HAT, q % 4 == 2 ? .8f : .42f, uint32_t(200 + q)});
    hits.push_back({F(320), IMPACT, .55, 900});
  }

  // ── 4. 사람들의 말 ──
  struct Word { double x, y, s, t; std::vector<char32_t> c; int col; };
  std::vector<Word> words;
  static V2 earPoint(double u, double scale) {        // 귀의 네 획을 길이대로 이어 붙인 위의 한 점 (0..1)
    static std::vector<V2> P; static std::vector<double> L;
    if (P.empty()) { double acc = 0; for (int i = 0; i < 4; i++) { auto s = icon::earStroke(i)[0].p; int n = (int)s.size() / 2; for (int k = 0; k <= n; k++) { if (k) acc += len(s[k] - s[k - 1]); P.push_back(s[k]); L.push_back(acc); } } }
    double d = u * L.back(); size_t k = std::upper_bound(L.begin(), L.end(), d) - L.begin(); k = std::clamp<size_t>(k, 1, L.size() - 1); double f = clamp01((d - L[k - 1]) / std::max(1e-9, L[k] - L[k - 1])); V2 p = P[k - 1] + (P[k] - P[k - 1]) * f; return p * scale;
  }
  static constexpr double ES = .80, EX = -.10, EY = -.21;       // 귀의 크기와 귓구멍 위치
  void crowd() {
    static const char* W_[] = {"엄마", "왜", "밥 먹었어", "안녕", "사랑해", "미안", "고마워", "잘 자", "괜찮아", "보고 싶어", "어디야", "꿈", "봄", "별", "집", "우리", "첫눈", "다시", "천천히", "응", "아니", "같이", "처음", "마지막", "비밀", "여기", "언제", "누구", "그냥", "진짜", "하나 둘 셋", "옛날에", "할머니", "나도", "힘내", "또 봐", "조심해", "맛있다", "춥다", "웃겨", "몰라", "알겠어", "기다려", "축하해", "그래도", "너", "숨", "바다", "이름", "노래", "울지 마", "어서 와", "글쎄", "맞아", "있잖아", "거짓말", "좋아", "싫어", "배고파", "아파", "약속", "빨리", "그때", "내일", "어제", "오늘", "늦었다", "고양이", "편지", "답장", "질문", "이야기"};
    int NW = 72; Rng r(20261);
    for (int i = 0; i < NW; i++) {
      Word w; auto u = hangul::u32(W_[i]); for (auto c : u) if (c != U' ') w.c.push_back(c);
      double best = -1; for (int k = 0; k < 80; k++) { double x, y; do { x = (r.f() * 2 - 1) * 1.62; y = (r.f() * 2 - 1) * .90; } while (std::abs(y) < .235 + .02 && std::abs(x) < 1.62); double d = 9; for (auto& o : words) { double ax = std::max(0., std::abs(o.x - x) - (o.c.size() * o.s + w.c.size() * .045) * 1.08), ay = std::max(0., std::abs(o.y - y) - o.s * 1.2); d = std::min(d, std::hypot(ax, ay * 1.5)); } if (d > best) best = d, w.x = x, w.y = y; }
      w.s = i < 50 ? .032 + .042 * std::pow(r.f(), 1.6) : .017 + .009 * r.f(); w.t = i < 10 ? 512 + i * 1.8 : 522 + 62 * std::pow((i - 10) / double(NW - 10), .70); w.col = int(r.f() * 6); words.push_back(w);
    }
    int total = 0; for (auto& w : words) total += (int)w.c.size(); int n = 0;
    static const RGB cols[] = {hex(0xFF6A45), hex(0xFFC31F), hex(0xFF9DBB), hex(0x35D0A0), hex(0x6FA0FF), hex(0x5FDDEE)};
    static const double chord[] = {38, 45, 50, 54, 57, 62, 64, 66, 69, 74, 78, 81};
    for (int i = 0; i < NW; i++) {
      Word& w = words[i]; double voice = 45 + 19 * rnd(i, 3), wd = w.c.size(); double rate = 3.2 + 1.6 * rnd(i, 5), again = 26 + 22 * rnd(i, 6);
      for (size_t j = 0; j < w.c.size(); j++, n++) {
        double t0 = F(w.t + j * rate), X = w.x + (j - (wd - 1) / 2) * w.s * 2.15, Y = w.y, s = w.s, nt = voice + 7 * rnd(i, j, 1) - 3 - (j + 1 == w.c.size() ? 2 : 0), depth = .5 + s * 9; double u01 = (n + .5) / total; V2 e = earPoint(u01, ES); e.x += EX; e.y += EY; double target = chord[hash32(n * 77 + 5) % 12]; int seed = n; double lag = rnd(n, 8) * 8;
        Voice& a = add(7, n, t0 * FPS, 664); a.keys = {{t0, hangul::glyph(w.c[j]), 0}}; a.vowel = w.c[j]; a.ag = .62; a.send = .45; a.col = cols[w.col]; a.width = .95; a.dry = .25; a.dryLP = 1500;
        a.fn = [=](double t, Ctl& k) {
          double u = t - t0, fr = t * FPS; double rep = std::fmod(u, F(again)); double sp = std::exp(-rep * 5.5);                  // 되풀이해 중얼거린다
          double talk = .62 + .38 * sp; double push = 1 + .10 * depth * (t - F(512)) * .5;
          double c = easeIO(seg(fr, 588 + lag, 628 + lag * .6), 3.2);
          double x = X * push, y = Y * push;
          if (c > 0) { double ang = 1.9 * std::sin(PI * c) * (.6 + .4 * rnd(seed, 2)); V2 q{lerp(x, e.x, c) - EX, lerp(y, e.y, c) - EY}; x = EX + q.x * std::cos(ang) - q.y * std::sin(ang); y = EY + q.x * std::sin(ang) + q.y * std::cos(ang); }
          k.px = x; k.py = y; k.size = lerp(s * push * spring(u, 3, 9) * talk, .0245, c); double inhale = smooth(seg(fr, 633.5, 637)) * (1 - seg(fr, 640, 641)); k.size *= 1 - .45 * inhale; k.bw = lerp(0, 14, easeOut(u / .12, 2));
          double vib = std::pow(2, (.9 * std::sin(TAU * (2.1 + rnd(seed, 4)) * t + seed) * (1 - c)) / 12); double sf = midi(nt) * std::pow(2, .25 * sp - .1) * vib;
          k.f = glide(sf, midi(target), easeIO(seg(fr, 588, 638), 2.2));
          double hit = seg(fr, 640, 660); k.lum = lerp((.5 + .55 * sp) * (s < .03 ? .75 : 1), 1.5, c) * (1 - easeOut(hit, 2)); k.size *= 1 - .7 * hit; if (fr >= 652) k.lum = 0;
          k.bright = .6 + .9 * sp; k.gain = lerp(.075 / (s + .02) * (.22 + .85 * sp) * lerp(.55, 1, seg(fr, 512, 585)), 1.5, c) * (1 + .7 * c) * (1 - .93 * inhale) * (1 - smooth(seg(fr, 640, 648)));
        };
      }
    }
    const double em = .122, adv = .268, sp = .13; std::vector<int> on = {528, 532, 540, 544, 548, 552, 560, 564, 568}; std::vector<double> nt = {62, 57, 65, 64, 62, 60, 62, 64, 69};
    for (auto& q : layout("전부 사람에게 배웠다", adv, sp)) {
      double t0 = F(on[q.i]), x = q.x, n0 = nt[q.i]; V2 e = earPoint((q.i + .5) / 9, ES); e.x += EX; e.y += EY; int i = q.i;
      Voice& a = add(7, 1000 + i, on[i], 652); a.keys = {{t0, hangul::glyph(q.c), 0}}; a.vowel = q.c; a.ag = 1.35; a.send = .4; a.split = true; a.width = 1.6; a.layer = 1;
      a.fn = [=](double t, Ctl& k) {
        double u = t - t0, c = easeIO(seg(t, F(592 + i), F(631)), 3); k.size = lerp(em * spring(u, 3, 9), .028, c); k.bw = lerp(0, 15, easeOut(u / .16, 2.4)); double y = 0, xx = x * easeOut(u / .18 + .4, 3);
        double ang = 1.4 * std::sin(PI * c); V2 z{lerp(xx, e.x, c) - EX, lerp(y, e.y, c) - EY}; k.px = EX * smooth(c * 3) + (z.x + EX * (1 - smooth(c * 3))) * std::cos(ang) - z.y * std::sin(ang); k.py = EY * 1 + (z.x) * std::sin(ang) + z.y * std::cos(ang);
        k.f = glide(midi(n0) * std::pow(2, -.3 * std::exp(-u * 28)), midi(n0 + (i % 3 == 0 ? 0 : i % 3 == 1 ? 4 : -3)), c); voiceEnv(k, u, .42); double inhale = smooth(seg(t, F(633.5), F(637))) * (1 - seg(t, F(640), F(641))); k.size *= 1 - .45 * inhale; k.lum = 1.25 * (1 - seg(t, F(640), F(650))); k.gain *= (1 + 1.4 * c) * (1 - .93 * inhale) * (1 - smooth(seg(t, F(640), F(648))));
      };
    }
    hits.push_back({F(586), RISER, .62, 6, F(50)});
  }

  // ── 5. 귀 ──
  static constexpr double E2X = .80, E2S = .71;                 // 두 귀로 펼쳐졌을 때
  static double part2(double t) { return easeIO(seg(t, F(704), F(716)), 3); }
  // side: +1 오른쪽 귀, -1 왼쪽 귀. 왼쪽 귀는 책장을 넘기듯 뒤집히며 펼쳐진다.
  static void place(Ctl& k, double t, int side) { double m = part2(t); k.px = lerp(EX, E2X * side, m); k.sx = side > 0 ? 1 : 1 - 2 * m; k.py = lerp(EY, EY + .03, m); }
  void ear() {
    struct S { double n[3]; float ag; };
    static const S st[] = {{{50, 55, 57}, .30f}, {{57, 59, 64}, .24f}, {{66, 62, 62}, .22f}, {{62, 67, 69}, .22f}, {{69, 71, 73}, .9f}};
    for (int i = 0; i < 5; i++) for (int side : {1, -1}) for (int o = 0; o < (i < 2 ? 3 : 2); o++) {
      double from = side > 0 ? 640 : 704; Voice& a = add(8, i * 10 + o + (side < 0 ? 100 : 0), from, 752); a.keys = {{F(640), makeShapeCached(i), 0}}; a.style = o ? HIDDEN : BEAM;
      a.ag = .66f * st[i].ag * (o == 0 ? 1.f : i < 2 ? .8f : .45f) * (side < 0 ? .8f : 1); a.send = .4; a.width = i == 0 ? 2.4 : 1.9; a.earMix = .55; a.tint = side > 0 ? EAR_R : EAR_L; a.dry = .8; a.dryLP = 2600; a.ducked = true; if (i < 4 && o == 0) a.vowel = U'아';
      double oct = o == 0 ? 0 : o == 1 ? (i < 2 ? -12 : 12) : 12.05; const double* n = st[i].n;
      a.fn = [=](double t, Ctl& k) {
        double fr = t * FPS, u = t - F(640), m = part2(t); double p = 0, since = 9; for (int b : {640, 672, 704, 736}) if (fr >= b) p = std::exp(-(fr - b) / 5.0), since = (fr - b) / FPS;
        k.size = lerp(ES, E2S, m) * (1 + .06 * p) * (.55 + .45 * spring(u, 2.4, 8)); k.bw = lerp(2, 15, easeOut(u / .22, 2)); place(k, t, side); double nn = fr < 704 ? n[0] : fr < 736 ? n[1] : n[2];
        k.f = midi(nn + oct) * (1 + .003 * std::sin(TAU * 5.3 * t + i + side)); k.lum = 1.15 + 1.6 * std::exp(-u * 7) + .4 * p; k.gain = seg(t, F(640), F(640.3)) * (.58 + .55 * std::exp(-since * 3.2)) * (1 - seg(fr, 751.3, 752)); k.bright = .8 + 1.6 * std::exp(-since * 5);
        k.aux = m * .92; k.gl = 1.3; k.gr = .82; (side > 0 ? k.gl : k.gr) *= 1 - .65 * m;      // 귀는 세로로 길어서 그대로 두면 오른쪽이 크다
        if (side < 0) k.gain *= m;
      };
    }
    // 물결: 큰 소리가 귀로 들어가며 작아진다. 음이 사그라드는 것과 고리가 줄어드는 것은 같은 일이다.
    static const double mel[] = {74, 81, 78, 76, 74, 69, 78, 81, 86, 81, 78, 76, 74, 76, 78, 81, 79, 83, 79, 74, 71, 74, 79, 83, 81, 76, 73, 76};
    auto contour = earContour(); static const RGB rc[] = {VER, YEL, CYA, PNK, GRN, hex(0x4C7BFF)}, rl[] = {VER, YEL, PNK}, rr[] = {CYA, GRN, hex(0x4C7BFF)};
    for (int q = 0; q < 27; q++) {
      double t0 = F(640 + 4 * q); int side = q & 1 ? -1 : 1; bool two = q >= 16; Voice& a = add(8, 200 + q, 640 + 4 * q, 752); a.keys = {{t0, contour, 0}}; a.ag = .215; a.send = .5; a.col = !two ? rc[q % 6] : side < 0 ? rl[(q / 2) % 3] : rr[(q / 2) % 3]; a.width = 1.5; a.dry = 1; a.dryLP = 9000; double nt = mel[q];
      a.fn = [=](double t, Ctl& k) { double u = t - t0; k.size = (two ? 2.0 : 2.55) * std::exp(-u * 2.5) * seg(u, -.001, .012); k.bw = lerp(12, 0, seg(u, 0, .9)); k.f = midi(nt); place(k, t, side); k.lum = 1.75 * smooth(seg(u, 0, .10)) * (1 - .78 * smooth(seg(u, .35, 1.1))); k.gain = std::exp(-u * 2.2) * (1 - seg(t, F(751.3), F(752))); double m = part2(t); k.gl = 1.25; k.gr = .85; (side > 0 ? k.gl : k.gr) *= 1 - .85 * m; };
    }
    for (int b : {640, 672, 704, 736}) { hits.push_back({F(b), KICK, b == 640 ? 1.f : .85f, uint32_t(700 + b)}); kicks.push_back(F(b)); }
    for (int b : {656, 688, 720}) hits.push_back({F(b), CLAP, .5f, uint32_t(800 + b)});
    for (int q = 2; q < 28; q++) if (q % 4) hits.push_back({F(640 + 4 * q), HAT, q % 4 == 2 ? .62f : .36f, uint32_t(400 + q)});
    hits.push_back({F(640), IMPACT, 1.0, 901}); hits.push_back({F(704), IMPACT, .4, 902});
  }
  static ShapeP makeShapeCached(int i) { static std::map<int, ShapeP> m; auto& e = m[i]; if (!e) e = makeShape(icon::earStroke(i)); return e; }
  static ShapeP earContour() {   // 바깥 윤곽만 닫은 곡선
    static ShapeP s; if (s) return s; auto p = icon::earPts()[0]; p.push_back({33, 82}); p.push_back({36, 72}); Stroke k = curve(p, true); for (auto& q : k.p) q = {(q.x - icon::EAR_CX) / icon::EAR_S, -(q.y - icon::EAR_CY) / icon::EAR_S}; return s = makeShape({k});
  }

  // ── 6. 귀는 물음표가 된다 ──
  static ShapeP qmark(int part) {
    static std::map<int, ShapeP> m; auto& e = m[part]; if (e) return e; auto s = hangul::syllable(U'?'); Stroke k = s[part];
    if (part == 0) { auto r = k.p; for (int i = (int)r.size() - 2; i >= 0; i--) k.p.push_back(r[i]); } return e = makeShape({k});
  }
  void ask() {
    const double em = .235, adv = .515; auto sl = layout("들리나요?", adv, .1); double qx = sl.back().x; const double q0 = 752, q1 = 768, dotX = qx, dotY = (.92 - 1.84 * .95) * em;
    // 다홍 귀와 청록 귀가 한 물음표로 겹쳐 흰빛이 된다
    for (int side : {1, -1}) for (int part = 0; part < 2; part++) {
      Voice& a = add(9, 100 + part + (side < 0 ? 10 : 0), q0, 900); a.keys = {{0, makeShapeCached(part ? 4 : 0), 0}, {F(q0), qmark(part), F(q1 - q0)}}; a.ag = (part ? .5 : .62) * .55; a.send = .35; a.col = side > 0 ? EAR_R : EAR_L; a.width = 2.0; a.dry = .7; a.dryLP = 2600;
      a.fn = [=](double t, Ctl& k) {
        double fr = t * FPS + (side < 0 ? -.8 : 0), m = easeIO(seg(fr, q0, q1), 3), up = easeIO(seg(fr, 808, 824), 2), out = easeIO(seg(fr, 850, 868), 2.5);      // 두 귀의 시간차
        k.size = lerp(E2S, em, m) * (1 + .22 * std::exp(-std::pow((fr - 818) / 6, 2.0))); k.px = lerp(E2X * side, qx, m); k.py = lerp(EY + .03, 0, m); k.sx = side > 0 ? 1 : lerp(-1, 1, m);
        k.f = part ? glide(midi(81), midi(74), m) : glide(midi(57), midi(69), m); k.f *= std::pow(2, 5 / 12. * up) * (side > 0 ? 1.0012 : .9988); k.lum = 1.15; k.gain = lerp(.55, 1.25, m) * (1 + .7 * std::exp(-std::pow((fr - 816) / 7, 2.0))); (side > 0 ? k.gl : k.gr) = lerp(.35, 1, m);
        if (part == 0) { k.px = lerp(k.px, dotX, out); k.py = lerp(k.py, dotY, out); k.size *= 1 - out; k.bw = lerp(15, 1, out); }
        else { double c = easeIO(seg(fr, 860, 882), 3); k.lum = lerp(1.15, 2.6 + .8 * smooth(seg(fr, 868, 880)), m) * (t * FPS < 893.5); k.px = lerp(k.px, 0, c); k.py = lerp(k.py, -dotY, c); k.gain *= 1 - easeIO(seg(fr, 852, 868), 2); }
      };
    }
    std::vector<int> on = {784, 790, 796, 804}; std::vector<double> nt = {62, 64, 62, 69};
    for (auto& q : sl) if (q.c != U'?') {
      double t0 = F(on[q.i]), x = q.x, n0 = nt[q.i]; int i = q.i;
      Voice& a = add(9, i, on[i], 876); a.keys = {{t0, hangul::glyph(q.c), 0}}; a.vowel = q.c; a.ag = .72; a.send = .42; a.earMix = .5; a.width = 2.0;
      a.fn = [=](double t, Ctl& k) {
        double u = t - t0, fr = t * FPS; k.size = em * spring(u, 2.6, 8); k.bw = lerp(0, 15, easeOut(u / .22, 2.4)); k.px = x; double rise = i == 3 ? 5 * easeIO(seg(fr, 808, 824), 2) : 0;       // 끝을 올린다
        k.f = midi(n0 + rise) * std::pow(2, -.35 * std::exp(-u * 24)) * (1 + .004 * std::sin(TAU * 5 * t + i) * smooth(u * 2)); k.lum = lerp(2.0, 1.35, seg(u, 0, .3));
        double o = seg(fr, 842 + i * 4, 860 + i * 4); k.size *= 1 - easeIO(o, 2.2); k.bw = lerp(k.bw, 2, easeIn(o, 2)); voiceEnv(k, u, i == 3 ? .75 : .5);
      };
    }
  }

  void compose() {
    sayIntro(); duo(); montage(); crowd(); ear(); ask();
    parallel((int)v.size(), [&](int i) { v[i].bake(); });
  }
};
