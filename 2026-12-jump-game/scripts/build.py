"""src/를 합쳐 index.html 하나로 만든다. 폰트는 게임에 나오는 글자만 남겨 넣는다.
사용법: python3 scripts/build.py  (글자를 새로 추가했으면 뒤에 Galmuri11.woff2 경로를 붙인다)"""
import base64, pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'src'
page = (src / 'page.html').read_text()
code = '\n'.join((src / f'{n}.js').read_text() for n in ['physics', 'levels', 'duo', 'art', 'audio', 'game'])
font = src / 'galmuri11-subset.woff2'
if len(sys.argv) > 1:
    chars = ''.join(sorted(set(page + code) | {chr(c) for c in range(32, 127)}))
    subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], f'--text={chars}', '--flavor=woff2', f'--output-file={font}'], check=True)
face = '@font-face{font-family:Galmuri11;src:url(data:font/woff2;base64,' + base64.b64encode(font.read_bytes()).decode() + ') format("woff2")}'
(root / 'index.html').write_text(page.replace('/*FONT*/', face).replace('/*CODE*/', code))
print('index.html', (root / 'index.html').stat().st_size // 1024, 'KB / 폰트', font.stat().st_size // 1024, 'KB')
