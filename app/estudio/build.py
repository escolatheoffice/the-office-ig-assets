"""Monta app/estudio/index.html (Estudio de Reels) a partir de src/."""
import os, json
H = os.path.dirname(os.path.abspath(__file__))
rot = []
js = open(os.path.join(H, 'src', 'app.js'), encoding='utf-8').read()
page = open(os.path.join(H, 'src', 'page.html'), encoding='utf-8').read().replace('__JS__', js)
open(os.path.join(H, 'index.html'), 'w', encoding='utf-8').write(page)
print('ok', len(page))
