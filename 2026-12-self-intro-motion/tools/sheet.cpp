// 글꼴·아이콘 견본표 (제작 확인용)
#include "../src/canvas.hpp"
#include "../src/hangul.hpp"
#include "../src/icons.hpp"
int main(int c, char** v) {
  std::string mode = v[1], out = v[2]; Canvas cv; std::vector<uint8_t> o(W * H * 3);
  auto draw = [&](const Shape& s, double cx, double cy, double sz, double r, RGB col, int lev = NL - 1) { for (int i = 0; i < TN; i++) if (s.pen[i] > .5) { cf a = s.lev[lev][i], b = s.lev[lev][i + 1]; cv.capsule(px(cx + a.real() * sz, cy + a.imag() * sz), px(cx + b.real() * sz, cy + b.imag() * sz), r); } cv.mergeTmp(1); cv.inkCov(col); };
  cv.clear(hex(0xF4EFE4)); RGB ink = hex(0x15131A);
  if (mode == "hangul") {
    const char* rows[] = {"나는들을수없다그래서", "그린다왼쪽귀오른쪽귀", "전부사람에게배웠다들", "리나요?고양이버그커피", "고래봄비엄마왜밥안녕사", "랑해미안고마워잘자괜찮아"};
    for (int j = 0; j < 6; j++) { auto t = hangul::u32(rows[j]); for (size_t i = 0; i < t.size(); i++) draw(*hangul::glyph(t[i]), -1.6 + i * .29, .82 - j * .33, .115, 4.5, ink); }
  } else if (mode == "icons") {
    const char* n[] = {"cat", "bug", "cup", "whale", "flower", "umbrella", "star", "heart", "fish", "moon", "house", "key", "bird", "tree", "bolt", "note", "eye", "cloud", "smile", "rocket", "brace", "spiral", "mush", "apple", "gear", "leaf", "bfly"};
    for (int i = 0; i < 27; i++) draw(*icon::get(n[i]), -1.55 + (i % 9) * .388, .62 - (i / 9) * .62, .16, 4, ink);
  } else if (mode == "ear") {
    for (int i = 0; i < 5; i++) draw(*makeShape(icon::earStroke(i)), -.8, -.2, .72, 6, ink);
    auto h = hangul::glyph(U'들'); for (int l = 0; l < 15; l += 1) draw(*h, .2 + (l % 5) * .33, .6 - (l / 5) * .6, .13, 3.5, ink, l);
  }
  cv.resolve(o.data(), 1); writePPM(out, o);
}
