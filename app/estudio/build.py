"""Monta app/estudio/index.html (Estudio de Reels) a partir de src/."""
import os, json
H = os.path.dirname(os.path.abspath(__file__))
rot = json.load(open(os.path.join(H, '..', 'hub_src', 'roteiros.json'), encoding='utf-8'))
js = open(os.path.join(H, 'src', 'app.js'), encoding='utf-8').read().replace('__ROTEIROS__', json.dumps(rot, ensure_ascii=False).replace('<', '\\u003c'))
page = open(os.path.join(H, 'src', 'page.html'), encoding='utf-8').read().replace('__JS__', js)
open(os.path.join(H, 'index.html'), 'w', encoding='utf-8').write(page)
print('ok', len(page))
