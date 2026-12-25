// 사용법:  portrait audio out.wav | portrait video [a b] > raw.rgb | portrait frame out_%04d.ppm n1 n2 …
#include "film.hpp"
#include "synth.hpp"
int main(int c, char** v) {
  std::string m = c > 1 ? v[1] : ""; Score S; S.compose(); fprintf(stderr, "voices: %zu, hits: %zu\n", S.v.size(), S.hits.size());
  if (m == "audio") { Synth y(S); y.run(); y.writeWav(v[2]); return 0; }
  Film film(S); Canvas::kernel(1);
  if (m == "frame") {
    std::vector<int> f; for (int i = 3; i < c; i++) { int a, b, s = 1; if (sscanf(v[i], "%d-%d:%d", &a, &b, &s) >= 2) for (int k = a; k <= b; k += s) f.push_back(k); else f.push_back(atoi(v[i])); }
    parallel((int)f.size(), [&](int i) { static thread_local Canvas cv; std::vector<uint8_t> o(W * H * 3); film.frame(f[i], cv); cv.resolve(o.data(), f[i]); char nm[512]; snprintf(nm, 512, v[2], f[i]); writePPM(nm, o); }); return 0;
  }
  if (m == "video") {
    int a = c > 3 ? atoi(v[2]) : 0, b = c > 3 ? atoi(v[3]) : FRAMES, B = nThreads() * 4; std::vector<std::unique_ptr<Canvas>> cv(nThreads()); for (auto& p : cv) p.reset(new Canvas); std::vector<std::vector<uint8_t>> o(B, std::vector<uint8_t>(W * H * 3));
    for (int s = a; s < b; s += B) {
      int n = std::min(B, b - s); std::atomic<int> k{0}; std::vector<std::thread> th; for (int w = 0; w < nThreads(); w++) th.emplace_back([&, w] { for (int i; (i = k++) < n;) { film.frame(s + i, *cv[w]); cv[w]->resolve(o[i].data(), s + i); } }); for (auto& t : th) t.join();
      for (int i = 0; i < n; i++) if (fwrite(o[i].data(), 1, o[i].size(), stdout) != o[i].size()) { fprintf(stderr, "write error\n"); return 1; } fprintf(stderr, "\r  frame %d / %d", s + n, b);
    }
    fprintf(stderr, "\n"); return 0;
  }
  fprintf(stderr, "usage: portrait audio|video|frame …\n"); return 1;
}
