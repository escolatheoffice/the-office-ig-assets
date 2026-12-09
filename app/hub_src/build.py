import re, sys
SP='/tmp/claude-0/-home-user-the-office-ig-assets/445b1223-75bc-5a91-a02d-de5832e5eb37/scratchpad'
studio=open('/home/user/the-office-ig-assets/app/reel_studio_online.html').read()
hub=open(f'{SP}/hub/original.html').read()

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

r5css=open(f'{SP}/hub/r5.css').read(); r5html=open(f'{SP}/hub/r5.html').read(); r5js=open(f'{SP}/hub/r5.js').read()
section=f'''
<!-- REELS / TIKTOK: padrao 5 cenas + Reel Studio (modelos animados) -->
<section class="sec-tab" id="t-reels">
<style>
#t-reels [hidden]{{display:none!important}}
{r5css}
{css}
</style>
<div class="rmode" id="rmode"><button type="button" data-m="r5" class="act">Reels 5 cenas (padrão)</button><button type="button" data-m="rs">Modelos animados (300)</button></div>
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
rep('  <button data-t="post">✨ Criar post</button>','  <button data-t="reels">🎬 Reels / TikTok</button>\n  <button data-t="post">✨ Criar post</button>')
rep('<!-- POST -->',section+'\n<!-- POST -->')
rep('if(["atalhos","post","utm","whats","rotina","calc"].includes(h))showTab(h);','if(["atalhos","reels","post","utm","whats","rotina","calc"].includes(h))showTab(h);')
rep('</body>\n</html>','<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>\n<script>\n'+js+'</script>\n<script>\n'+r5js+'</script>\n'+TOGGLE+'\n</body>\n</html>')
open(f'{SP}/hub/hub.html','w').write(hub)
print('ok', len(hub))
