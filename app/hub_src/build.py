import re, sys
import os, json
HERE=os.path.dirname(os.path.abspath(__file__))
APP=os.path.dirname(HERE)
OUT=os.path.join(APP,'hub_redes_anuncios.html')
studio=open(os.path.join(APP,'reel_studio_online.html')).read()
hub=open(os.path.join(HERE,'original.html')).read()

css=studio[studio.index('<style>')+7:studio.index('</style>')]
markup=studio[studio.index('<main>'):studio.index('</main>')+7]
js=studio[studio.index('<script>')+8:studio.rindex('</script>')]

# ---- CSS: escopo #rs ----
css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
def prefix_rules(block):
    out=[];i=0
    while i<len(block):
        if block[i].isspace(): i+=1; continue
        if block.startswith('@media',i):
            j=block.index('{',i); head=block[i:j]; depth=1; k=j+1
            while depth: depth+= {'{':1,'}':-1}.get(block[k],0); k+=1
            out.append(head+'{'+prefix_rules(block[j+1:k-1])+'}'); i=k; continue
        j=block.index('{',i); sel=block[i:j].strip(); k=block.index('}',j); body=block[j+1:k]
        sels=[]
        for s in sel.split(','):
            s=s.strip()
            if s in (':root','html,body','html','body'): sels.append('#rs')
            elif s=='*': sels.append('#rs, #rs *')
            elif s.startswith(':root'): sels.append('#rs')
            else: sels.append('#rs '+s)
        out.append(','.join(sels)+'{'+body+'}'); i=k+1
    return '\n'.join(out)
css=prefix_rules(css)
# body padding/gutter from studio not needed inside hub
css=css.replace('#rs{font:15px/1.45 var(--font);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:0 32px}','#rs{font:15px/1.45 var(--font);color:var(--text)}')
css+='\n#rs{background:transparent}\n#rs .card{display:block;transition:none;text-decoration:none}\n#rs .card:hover{transform:none;box-shadow:none;border-color:var(--line)}\n#rs h2{font-family:var(--font);color:var(--muted);text-transform:uppercase}\n#rs .bar{margin:12px 0 0}\n#rs main{padding-block:4px 8px}\n#rs h2::after{content:none}\n#rs label{display:inline;margin:0;color:var(--text)}\n#rs input,#rs textarea,#rs select{font:inherit}\n#rs .check{color:var(--text)}\n'

# ---- HTML: ids com prefixo rs_ ----
markup=re.sub(r'\b(id|for)="([^"]+)"',lambda m:f'{m.group(1)}="rs_{m.group(2)}"',markup)
markup=markup.replace('<img src="data:image/webp','<img alt="" src="data:image/webp')

# ---- JS: escopo proprio ----
assert js.count("const $ = id => document.getElementById(id);")==1
js=js.replace("const $ = id => document.getElementById(id);","const $ = id => document.getElementById('rs_' + id);")
js=js.replace("const cv = document.getElementById('cv')","const cv = document.getElementById('rs_cv')")
assert "getElementById('cv')" not in js
# nao renderiza a previa quando a aba nao esta visivel (economiza CPU)
old="""function loop(){
  if (!recording){"""
assert js.count(old)==1
js=js.replace(old,"""function loop(){
  if (!recording && cv.offsetParent !== null){""")
js='(() => {\n'+js+'\n})();\n'

r5css=open(os.path.join(HERE,'r6.css')).read(); r5html=open(os.path.join(HERE,'r6.html')).read()
r5js=open(os.path.join(HERE,'r6.js')).read().replace('__ROTEIROS__', json.dumps(json.load(open(os.path.join(HERE,'roteiros.json'))), ensure_ascii=False).replace('<','\\u003c'))
section=f'''
<!-- REELS / TIKTOK: padrao 5 cenas + Reel Studio (modelos animados) -->
<section class="sec-tab" id="t-reels">
<style>
#t-reels [hidden]{{display:none!important}}
{r5css}
{css}
</style>
<div class="rmode" id="rmode"><span>Formato</span><button type="button" data-m="r5" class="act">Reels 5 cenas</button><button type="button" data-m="rs">Modelos animados</button></div>
<div id="rm-r5">
{r5html}
</div>
<div id="rm-rs" hidden>
<div id="rs">
{markup}
</div>
</div>
</section>
'''
HUBCSS='''
/* refresh 2026-12: abas fixas com vidro, cartoes mais limpos */
nav.tabs{position:sticky;top:0;z-index:20;margin:0 -16px 18px;padding:10px 16px;background:rgba(7,8,7,.72);-webkit-backdrop-filter:blur(16px) saturate(150%);backdrop-filter:blur(16px) saturate(150%);border-bottom:1px solid rgba(255,255,255,.06)}
nav.tabs button{padding:9px 16px;font-size:14px;transition:background .18s,color .18s,border-color .18s}
nav.tabs button:hover{border-color:var(--lime);color:var(--txt)}
nav.tabs button:focus-visible,.btn:focus-visible{outline:3px solid var(--lime);outline-offset:2px}
.card,.panel{border-radius:18px}
.rmode{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;margin:0 0 6px}
.rmode span{font-size:12px;color:var(--mut);font-weight:600;margin-right:4px}
.rmode button{padding:5px 11px;font:600 12px Archivo,sans-serif;background:transparent;border:1px solid var(--line);color:var(--mut);border-radius:999px;cursor:pointer}\n.rmode button.act{background:var(--lime);color:#000;border-color:var(--lime)}
@supports not ((-webkit-backdrop-filter:blur(1px)) or (backdrop-filter:blur(1px))){nav.tabs{background:#070807}}
'''
TOGGLE='''<script>
(() => {
  const btns = document.querySelectorAll('#rmode button');
  const show = m => { btns.forEach(b => b.classList.toggle('act', b.dataset.m === m)); document.getElementById('rm-r5').hidden = m !== 'r5'; document.getElementById('rm-rs').hidden = m !== 'rs'; try { localStorage.setItem('hub-reels-modo', m); } catch(e){} };
  btns.forEach(b => b.onclick = () => show(b.dataset.m));
  let m = 'r5'; try { m = localStorage.getItem('hub-reels-modo') || 'r5'; } catch(e){}
  show(m === 'rs' ? 'rs' : 'r5');
})();
</script>'''
# ---- inserir no hub ----
def rep(a,b):
    global hub
    assert hub.count(a)==1,(a[:60],hub.count(a)); hub=hub.replace(a,b)
rep('<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&family=Archivo+Black&display=swap" rel="stylesheet">',
    '<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&family=Archivo+Black&display=swap" rel="stylesheet">\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800;900&family=Unbounded:wght@800;900&family=Figtree:wght@500;600;700;800&display=swap" rel="stylesheet">')
rep('  <button data-t="atalhos" class="act">Atalhos</button>','  <button data-t="reels" class="act">🎬 Reels</button>\n  <button data-t="atalhos">Atalhos</button>')
rep('<section class="sec-tab act" id="t-atalhos">','<section class="sec-tab" id="t-atalhos">')
rep('</style>\n</head>', HUBCSS+'\n</style>\n</head>')
rep('<!-- ATALHOS -->',section.replace('class="sec-tab" id="t-reels"','class="sec-tab act" id="t-reels"')+'\n<!-- ATALHOS -->')
rep('if(["atalhos","post","utm","whats","rotina","calc"].includes(h))showTab(h);','if(["atalhos","reels","post","utm","whats","rotina","calc"].includes(h))showTab(h);')
rep('</body>\n</html>','<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>\n<script>\n'+js+'</script>\n<script>\n'+r5js+'</script>\n'+TOGGLE+'\n</body>\n</html>')
open(OUT,'w').write(hub)
print('ok', OUT, len(hub))
print('ok', len(hub))
