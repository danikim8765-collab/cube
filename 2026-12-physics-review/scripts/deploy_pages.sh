#!/usr/bin/env bash
# site/ 를 GitHub Pages(큐브 코치 브랜치)의 physics/ 폴더로 복사해 올린다.
# 주소: https://danikim8765-collab.github.io/cube/physics/
# 큐브 코치(루트)와 국어(korean/)는 건드리지 않는다.
set -euo pipefail
BR=ccr-3beb404a-5b4l80
DIR=physics
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
git -C "$ROOT" fetch -q origin "$BR"
git -C "$ROOT" worktree add -q "$TMP" FETCH_HEAD
rm -rf "$TMP/$DIR" && mkdir -p "$TMP/$DIR"
cp -r "$ROOT/site/." "$TMP/$DIR/"
sed -i 's#<meta name="viewport"#<meta name="robots" content="noindex, nofollow">\n<meta name="viewport"#' "$TMP/$DIR/index.html"
git -C "$TMP" add -A "$DIR"
if git -C "$TMP" diff --cached --quiet; then echo "바뀐 것 없음"; else
  git -C "$TMP" commit -qm "물리 시험 복습 사이트 갱신"
  git -C "$TMP" push origin HEAD:"$BR"
fi
git -C "$ROOT" worktree remove --force "$TMP"
