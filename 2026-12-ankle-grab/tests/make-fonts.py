"""게임에 쓰인 글자만 골라 Google Fonts에서 받아 css/fonts.css에 심는다. (인터넷 없이도 글꼴이 나오게)
글을 고쳤으면 다시 실행: python3 tests/make-fonts.py"""
import base64, pathlib, re, urllib.parse, urllib.request
root = pathlib.Path(__file__).resolve().parent.parent
text = ''.join((root / p).read_text('utf-8') for p in ['index.html', 'js/config.js', 'js/levels.js', 'js/main.js', 'js/render.js', 'js/builder.js'])
chars = ''.join(sorted(set(c for c in text if c.isprintable()) | set(map(chr, range(32, 127))) | set('이가은는을를←→↑↓')))
url = 'https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=Gowun+Dodum&display=swap&text=' + urllib.parse.quote(chars)
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'})).read()
css = get(url).decode()
css = re.sub(r'url\((https://[^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode(get(m[1])).decode() + ')', css)
css = re.sub(r'\s*unicode-range:[^;]+;', '', css)
(root / 'css/fonts.css').write_text('/* Bagel Fat One, Gowun Dodum: SIL Open Font License 1.1. tests/make-fonts.py가 만든 파일 */\n' + css, 'utf-8')
print(len(chars), '글자', (root / 'css/fonts.css').stat().st_size, 'bytes', css.count('data:font'))
