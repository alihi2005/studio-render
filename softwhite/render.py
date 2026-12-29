#!/usr/bin/env python3
"""python3 render.py scenario.json out.mp4 [fps]   (نیاز: playwright، chromium، ffmpeg)"""
import json, sys, shutil, subprocess, tempfile, pathlib
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).resolve().parent
data = json.load(open(sys.argv[1], encoding='utf-8'))
fps = int(sys.argv[3]) if len(sys.argv) > 3 else 30
assert data.get('scenes'), 'scenes is empty'
with tempfile.TemporaryDirectory() as d:
    d = pathlib.Path(d)
    shutil.copytree(here / 'fonts', d / 'fonts'); shutil.copy(here / 'template.html', d)
    (d / 'data.js').write_text('window.DATA=' + json.dumps(data) + ';', encoding='utf-8')
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
        g = b.new_page(viewport={'width': 1080, 'height': 1920}); errors = []
        g.on('pageerror', lambda e: errors.append(str(e)))
        g.goto((d / 'template.html').as_uri())
        g.evaluate('Promise.all([document.fonts.load("800 40px V","آ"),document.fonts.load("500 40px V","a")])')
        total = g.evaluate('window.DURATION')
        for i in range(round(total * fps)):
            g.evaluate(f'seek({i / fps})'); g.screenshot(path=str(d / f'{i:05d}.jpg'), type='jpeg', quality=92)
        b.close()
        assert not errors, errors
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', str(d / '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', sys.argv[2]], check=True)
print('done', sys.argv[2])
