"""Gerador de Reels "5 cenas" da The Office (formato padrao para Instagram/TikTok).

Formato: 1080x1920, 5 cenas de texto (3,4 s cada = 17 s), fundo preto, texto principal branco
em negrito (Unbounded), apoio em verde claro (Figtree), detalhes em verde neon, seta neon para
cima no canto superior direito e rodape fixo "@escolatheoffice • Aruja e Itaquaquecetuba".
Audio silencioso (para colocar um audio em alta no Instagram). Sem emoji dentro do video.

Uso:
  python3 templates/gen_reel_cenas.py reels/AAAA-MM-DD-tema/roteiro.json
Gera, na mesma pasta do roteiro: reel.mp4 e cena-1.png ... cena-5.png

Roteiro (JSON):
{
  "cenas": [
    {"tipo": "gancho",     "rotulo": "...", "titulo": "...?", "apoio": "..."},
    {"tipo": "texto",      "rotulo": "O ERRO", "titulo": "...", "apoio": "..."},
    {"tipo": "texto",      "rotulo": "POR QUE ISSO TRAVA", "titulo": "...", "apoio": "..."},
    {"tipo": "passos",     "rotulo": "FACA HOJE", "titulo": "...", "passos": ["...", "...", "..."]},
    {"tipo": "fechamento", "titulo": "...", "apoio": "...", "apoio2": "...", "cta": "..."}
  ],
  "duracao_cena": 3.4
}
Em "titulo", *palavra* fica em verde neon.
"""
import os, sys, json, html, shutil, subprocess
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(BASE, "fonts", "fonts.css")
W, H, FPS = 1080, 1920, 30
RODAPE = "@escolatheoffice • Arujá e Itaquaquecetuba"

NEON = "#D4FF1F"      # detalhes (verde neon da marca)
CLARO = "#C3F5A3"     # texto de apoio (verde claro)
BG = "#060706"


def fmt(t):
    out, on = [], False
    for part in html.escape(t).split("*"):
        out.append(f"<em>{part}</em>" if on else part); on = not on
    return "".join(out)


def cena_html(i, c):
    tipo = c.get("tipo", "texto")
    rot = f"<div class='rot'><i></i>{html.escape(c['rotulo'])}</div>" if c.get("rotulo") else ""
    if tipo == "passos":
        itens = "".join(f"<li class='anim'><b>{n}</b><span>{html.escape(p)}</span></li>"
                        for n, p in enumerate(c["passos"], 1))
        corpo = f"<h1 class='anim tit sm'>{fmt(c['titulo'])}</h1><ol>{itens}</ol>"
    elif tipo == "fechamento":
        corpo = (f"<h1 class='anim tit'>{fmt(c['titulo'])}</h1>"
                 f"<div class='bar anim'></div>"
                 f"<p class='anim ap big'>{html.escape(c['apoio'])}</p>"
                 f"<p class='anim ap sm'>{html.escape(c['apoio2'])}</p>"
                 f"<div class='cta anim'>{html.escape(c['cta'])}</div>")
    else:
        corpo = (f"<h1 class='anim tit'>{fmt(c['titulo'])}</h1>"
                 f"<div class='bar anim'></div>"
                 f"<p class='anim ap'>{html.escape(c['apoio'])}</p>")
    return f"<section class='cena {tipo}' id='c{i}'>{rot}<div class='corpo'>{corpo}</div></section>"


CSS = """
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:%(W)dpx;height:%(H)dpx;overflow:hidden;background:%(BG)s}
body{position:relative;color:#fff;font-family:'Figtree',sans-serif}
#glow{position:absolute;right:-380px;top:-380px;width:1100px;height:1100px;border-radius:50%%;
  background:radial-gradient(circle,rgba(212,255,31,.16),rgba(212,255,31,0) 65%%)}
#grid{position:absolute;inset:0;opacity:.5;
  background-image:linear-gradient(rgba(212,255,31,.045) 2px,transparent 2px),linear-gradient(90deg,rgba(212,255,31,.045) 2px,transparent 2px);
  background-size:90px 90px}
/* topo: marca + progresso + seta */
#marca{position:absolute;left:90px;top:236px;font:800 34px 'Unbounded';letter-spacing:-.5px}
#marca span{color:%(NEON)s}
#prog{position:absolute;left:90px;top:300px;display:flex;gap:10px}
#prog i{display:block;width:64px;height:8px;border-radius:8px;background:rgba(255,255,255,.14);overflow:hidden}
#prog i b{display:block;height:100%%;width:0;background:%(NEON)s}
#seta{position:absolute;right:84px;top:196px;width:150px;height:150px;filter:drop-shadow(0 0 22px rgba(212,255,31,.55))}
/* cenas */
.cena{position:absolute;left:90px;right:170px;top:380px;bottom:470px;display:flex;flex-direction:column;justify-content:center;opacity:0}
.rot{position:absolute;top:30px;left:0;display:flex;align-items:center;gap:16px;font:800 30px 'Figtree';letter-spacing:4px;color:%(NEON)s}
.rot i{display:block;width:46px;height:6px;background:%(NEON)s;border-radius:6px}
.tit{font:800 82px/1.08 'Unbounded';letter-spacing:-2px;color:#fff}
.tit.sm{font-size:64px}
.tit em{font-style:normal;color:%(NEON)s}
.bar{width:120px;height:10px;border-radius:10px;background:%(NEON)s;margin:46px 0 40px}
.ap{font:700 50px/1.25 'Figtree';color:%(CLARO)s}
.ap.big{font-size:56px;color:%(CLARO)s;margin-bottom:14px}
.ap.sm{font-size:42px;white-space:nowrap}
ol{list-style:none;margin-top:52px;display:flex;flex-direction:column;gap:34px}
ol li{display:flex;gap:28px;align-items:flex-start}
ol li b{flex:none;width:76px;height:76px;border-radius:50%%;background:%(NEON)s;color:%(BG)s;font:900 40px/76px 'Unbounded';text-align:center}
ol li span{font:700 46px/1.22 'Figtree';color:%(CLARO)s;padding-top:6px}
.cta{display:table;margin-top:56px;padding:26px 46px;border-radius:999px;background:%(NEON)s;color:%(BG)s;font:800 46px 'Unbounded';letter-spacing:-1px;box-shadow:0 0 44px rgba(212,255,31,.45)}
/* rodape */
#rodape{position:absolute;left:90px;right:90px;top:1468px;display:flex;flex-direction:column;gap:22px}
#rodape i{display:block;height:3px;background:linear-gradient(90deg,%(NEON)s,rgba(212,255,31,0))}
#rodape p{font:800 38px 'Figtree';color:%(NEON)s;letter-spacing:.3px}
#fade{position:absolute;inset:0;background:%(BG)s;opacity:0}
"""

SETA = ("<svg id='seta' viewBox='0 0 150 150'><circle cx='75' cy='75' r='68' fill='none' stroke='%s' stroke-width='6'/>"
        "<path d='M75 112 V40 M44 70 L75 39 L106 70' fill='none' stroke='%s' stroke-width='13' stroke-linecap='round' stroke-linejoin='round'/></svg>")

JS = r"""
const D = __DUR__, N = __N__;
const clamp = x => Math.max(0, Math.min(1, x));
const eo = p => 1 - Math.pow(1 - p, 3);
const eb = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
// ajusta o titulo para caber
document.querySelectorAll('.cena').forEach(c => {
  const t = c.querySelector('.tit'); let s = parseFloat(getComputedStyle(t).fontSize);
  c.style.opacity = 1;
  while (c.querySelector('.corpo').scrollHeight > c.clientHeight - 90 && s > 40){ s -= 2; t.style.fontSize = s + 'px'; }
  c.style.opacity = 0;
});
function renderFrame(t){
  const idx = Math.min(N - 1, Math.floor(t / D)), lt = t - idx * D;
  document.querySelectorAll('.cena').forEach((c, i) => {
    if (i !== idx){ c.style.opacity = 0; return; }
    const out = clamp((lt - (D - .28)) / .28);          // saida rapida
    c.style.opacity = 1 - (i === N - 1 ? 0 : out);
    c.style.transform = `translateY(${-50 * eo(out)}px)`;
    const rot = c.querySelector('.rot');
    if (rot){ const p = eo(clamp(lt / .35)); rot.style.opacity = p; rot.style.transform = `translateX(${-40 * (1 - p)}px)`; }
    c.querySelectorAll('.anim').forEach((el, k) => {
      const s0 = .12 + k * (c.classList.contains('passos') ? .32 : .16), p = clamp((lt - s0) / .45);
      if (el.classList.contains('bar')){ el.style.width = (120 * eo(p)) + 'px'; el.style.opacity = p > 0 ? 1 : 0; return; }
      if (el.classList.contains('cta')){ const q = eb(p); el.style.opacity = clamp(p * 2); el.style.transform = `scale(${.7 + .3 * q})`;
        if (p >= 1) el.style.transform = `scale(${1 + .035 * Math.sin((lt - s0 - .45) * 6)})`; return; }
      el.style.opacity = eo(p); el.style.transform = `translateY(${60 * (1 - eo(p))}px)`;
    });
  });
  // seta: entra e fica "subindo" de leve
  const seta = document.getElementById('seta'), sp = eb(clamp(t / .6));
  seta.style.opacity = clamp(t / .3); seta.style.transform = `translateY(${(1 - sp) * 60 - Math.abs(Math.sin(t * 3.2)) * 12}px) scale(${.6 + .4 * sp})`;
  // progresso por cena
  document.querySelectorAll('#prog i b').forEach((b, i) => { b.style.width = (i < idx ? 100 : i > idx ? 0 : 100 * clamp(lt / D)) + '%'; });
  // fade final
  document.getElementById('fade').style.opacity = clamp((t - (N * D - .35)) / .35);
}
window.renderFrame = renderFrame;
"""


def build_html(cenas, dur):
    css = CSS % dict(W=W, H=H, BG=BG, NEON=NEON, CLARO=CLARO)
    prog = "".join("<i><b></b></i>" for _ in cenas)
    body = (f"<div id='grid'></div><div id='glow'></div>"
            f"<div id='marca'>THE <span>OFFICE</span></div><div id='prog'>{prog}</div>"
            + SETA % (NEON, NEON)
            + "".join(cena_html(i, c) for i, c in enumerate(cenas))
            + f"<div id='rodape'><i></i><p>{html.escape(RODAPE)}</p></div><div id='fade'></div>")
    js = JS.replace("__DUR__", str(dur)).replace("__N__", str(len(cenas)))
    return (f"<!DOCTYPE html><html><head><meta charset='utf-8'><link rel='stylesheet' href='file://{FONTS}'>"
            f"<style>{css}</style></head><body>{body}<script>{js}</script></body></html>")


def render(roteiro_path):
    spec = json.load(open(roteiro_path, encoding="utf-8"))
    cenas, dur = spec["cenas"], float(spec.get("duracao_cena", 3.4))
    assert len(cenas) == 5, "o formato pede 5 cenas"
    out_dir = os.path.dirname(os.path.abspath(roteiro_path))
    frames = os.path.join(out_dir, "_frames"); shutil.rmtree(frames, ignore_errors=True); os.makedirs(frames)
    page_path = os.path.join(out_dir, "_reel.html"); open(page_path, "w", encoding="utf-8").write(build_html(cenas, dur))
    total = int(round(len(cenas) * dur * FPS))
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": W, "height": H})
        pg.goto("file://" + page_path); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
        faltando = pg.evaluate("['Unbounded','Figtree'].filter(f => !document.fonts.check(`800 40px '${f}'`))")
        if faltando: raise SystemExit(f"fonte nao carregou: {faltando}")
        for i in range(total):
            pg.evaluate(f"renderFrame({i / FPS})")
            pg.screenshot(path=os.path.join(frames, f"f_{i:05d}.png"))
        for i in range(len(cenas)):      # imagem de cada cena, com tudo ja na tela
            pg.evaluate(f"renderFrame({i * dur + dur - 0.45})")
            pg.screenshot(path=os.path.join(out_dir, f"cena-{i + 1}.png"))
        b.close()
    os.remove(page_path)
    mp4 = os.path.join(out_dir, "reel.mp4")
    subprocess.run(["ffmpeg", "-y", "-framerate", str(FPS), "-i", os.path.join(frames, "f_%05d.png"),
                    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100", "-shortest",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS),
                    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", mp4], check=True, capture_output=True)
    shutil.rmtree(frames)
    return mp4


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    print("ok:", render(sys.argv[1]))
