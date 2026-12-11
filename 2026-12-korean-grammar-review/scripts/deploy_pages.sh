#!/usr/bin/env bash
# site/ 를 GitHub Pages(큐브 코치 브랜치)의 korean/ 폴더로 복사해 올린다.
# 주소: https://danikim8765-collab.github.io/cube/korean/
set -euo pipefail
BR=ccr-3beb404a-5b4l80
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
git -C "$ROOT" fetch -q origin "$BR"
git -C "$ROOT" worktree add -q "$TMP" FETCH_HEAD
rm -rf "$TMP/korean" && mkdir -p "$TMP/korean"
cp -r "$ROOT/site/." "$TMP/korean/"
sed -i 's#<meta name="viewport"#<meta name="robots" content="noindex, nofollow">\n<meta name="viewport"#' "$TMP/korean/index.html"
git -C "$TMP" add -A korean
if git -C "$TMP" diff --cached --quiet; then echo "바뀐 것 없음"; else
  git -C "$TMP" commit -qm "국어 기말 복습 사이트 갱신"
  git -C "$TMP" push origin HEAD:"$BR"
fi
git -C "$ROOT" worktree remove --force "$TMP"
