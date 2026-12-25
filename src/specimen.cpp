// 글자체 견본을 PPM으로 뽑아 눈으로 확인하는 도구
#include "hangul.hpp"
#include <cstdio>
int main(int, char** v) {
    Layer L; Plates P;
    const char* rows[] = {"너는누구야나는네말다음에오는말", "도구거울메아리앵무새계산기책사람", "비서친구유령기계사전지도목소리빛", "뷁뚫꽮훿퀡쀍젊흙읽괜찮쌍힣가각갂", "0123456789ABCDEFU+,?->"};
    float ws[] = {.125f, .19f, .06f, .125f, .1f};
    float y = 30; int i = 0;
    for (auto r : rows) { drawText(L, r, T(40, y) * S(i == 4 ? 100 : 112) * S(.98f), ws[i]); y += 132; i++; }
    drawText(L, "말", T(40, y) * S(330), .21f); drawText(L, "네", T(400, y) * S(330), .13f); drawText(L, "를", T(760, y) * S(330), .21f); drawText(L, "앵", T(1120, y) * S(330), .02f); drawText(L, "외", T(1480, y) * S(330), .17f);
    P.apply(0, L, ADD);
    FILE* f = fopen(v[1], "wb"); fprintf(f, "P5\n%d %d\n255\n", W, H);
    for (float c : P.c[0]) fputc(int(255 - 235 * c), f);
    fclose(f);
}
