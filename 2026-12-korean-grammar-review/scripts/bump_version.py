"""사이트를 올리기 전에 버전을 하나 올린다: site/version.js (홈 맨 아래에 보인다).
실행: python3 scripts/bump_version.py  →  v1.0 → v1.1, 시각은 한국 시간으로 적는다.
"""
import datetime
import re
from pathlib import Path

F = Path(__file__).resolve().parent.parent / 'site' / 'version.js'
cur = re.search(r"v(\d+)\.(\d+)", F.read_text(encoding='utf-8')) if F.exists() else None
major, minor = (int(cur.group(1)), int(cur.group(2)) + 1) if cur else (1, 0)
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
ver, when = f'v{major}.{minor}', f'{now.month}월 {now.day}일 {now:%H:%M}'
F.write_text(f"/* scripts/bump_version.py가 고친다 */\nwindow.APP_VERSION = {{ v: '{ver}', at: '{when}' }};\n", encoding='utf-8')
print(ver, when)
