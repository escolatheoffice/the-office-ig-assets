"""Padrão visual The Office — peças diretas, legíveis na miniatura do perfil.

Layouts de frase única (continuam no rodízio normal):
  frase  — fundo preto, frase gigante, 1 palavra-chave em verde
  bloco  — fundo verde-limão, frase gigante em preto (quebra o grid)
  offi   — Offi grande + frase curta (aceita --pose default|mirror|zoom|duo)
  turma  — CTA: TH1 / TH2 em destaque (dia + horário apenas)
Layouts novos (variam a estrutura, não só a cor, pra quebrar a monotonia do grid):
  grade  — como "frase", mas fundo com grid sutil + glow lime (textura dos Reels)
  numero — um dado/estatística gigante em lime + 1 linha de explicação embaixo
           (--texto "NÚMERO|explicação curta")
  aspas  — aspas decorativas gigantes atrás da frase (prova social, sem inventar nome)
  mockup — moldura de navegador com wireframe genérico ao lado da frase (sites/anúncio)
Regras: frase com no máx. ~8 palavras; *palavra* = destaque; | = quebra de linha.
Uso:
  python3 templates/gen_post.py --layout frase --texto "Anúncio bonito|não é anúncio|que *vende.*" \
      --tag "Tráfego pago" --out posts/AAAA-MM-DD-slot [--feed-size 128 --story-size 150]
Gera feed.png, story.png, feed.jpg e story.jpg na pasta --out.
TikTok: acrescente --tiktok → gera só post.png (1080×1920) com a zona segura do TikTok
(sem texto atrás dos botões da direita nem da legenda embaixo) e sem "Chama no direct".
Carrossel (2 a 4 slides, só feed 1080×1080, sem stories):
  python3 templates/gen_post.py --carousel --slide "Passo 1..." --slide "Passo 2..." \
      --slide "Passo 3..." --tag "Dica" --out posts/AAAA-MM-DD-slot
Gera slide1.jpg, slide2.jpg... na pasta --out (o último slide fecha com Offi + CTA).
Sem argumentos: gera os exemplos de todos os layouts em templates/out.
"""
import os, sys, html, argparse
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OFFI = os.path.join(os.path.dirname(BASE), "mascote", "offi.png")
OUT = os.path.join(BASE, "out")
# margens da peça vertical: story do Instagram (padrão) ou TikTok (--tiktok)
SAFE = dict(top=250, bot=300, padr=96, txt_bot=420)
SAFE_TIKTOK = dict(top=210, bot=470, padr=180, txt_bot=560)

CSS = """
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:%(w)dpx;height:%(h)dpx;overflow:hidden}
body{font-family:'Inter Display','Inter',sans-serif;position:relative;background:%(bg)s;color:%(fg)s}
.mark{position:absolute;left:%(pad)dpx;bottom:%(bot)dpx;font-weight:900;font-size:%(mk)dpx;letter-spacing:-.5px}
.mark span{color:%(acc)s}
.tag{position:absolute;left:%(pad)dpx;top:%(top)dpx;font-weight:800;font-size:%(tg)dpx;letter-spacing:3px;text-transform:uppercase;opacity:.55}
.h{position:absolute;left:%(pad)dpx;right:%(padr)dpx;font-weight:900;letter-spacing:-0.035em;line-height:.98}
.h em{font-style:normal;color:%(acc)s}
.cta{position:absolute;right:%(padr)dpx;bottom:%(bot)dpx;font-weight:800;font-size:%(mk)dpx;opacity:.6}
"""

def page(w, h, bg, fg, acc, body):
    pad = 80 if w == h else 96
    css = CSS % dict(w=w, h=h, bg=bg, fg=fg, acc=acc, pad=pad,
                     top=pad if w == h else SAFE["top"], bot=pad if w == h else SAFE["bot"],
                     padr=pad if w == h else SAFE["padr"],
                     mk=30 if w == h else 36, tg=22 if w == h else 26)
    return f"<!DOCTYPE html><html><head><meta charset='utf-8'><style>{css}</style></head><body>{body}</body></html>"

def fmt(text):
    # *palavra* vira destaque; | vira quebra de linha
    out, on = [], False
    for part in html.escape(text).split("*"):
        out.append(f"<em>{part}</em>" if on else part); on = not on
    return "".join(out).replace("|", "<br>")

MARK = "<div class='mark'>THE <span>OFFICE</span></div>"

def frase(fmtk, txt, tag, size, story_cta=None, **kw):
    w, h = fmtk
    body = f"<div class='tag'>{tag}</div>" if tag else ""
    body += f"<div class='h' style='font-size:{size}px;top:50%;transform:translateY(-55%)'>{fmt(txt)}</div>"
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def bloco(fmtk, txt, tag, size, story_cta=None, **kw):
    w, h = fmtk
    body = f"<div class='tag'>{tag}</div>" if tag else ""
    body += f"<div class='h' style='font-size:{size}px;top:50%;transform:translateY(-55%)'>{fmt(txt)}</div>"
    body += "<div class='mark'>THE OFFICE</div>"
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#D4FF1F", "#060706", "#060706;text-decoration:underline;text-decoration-thickness:.08em;text-underline-offset:.08em", body)

OFFI_FILTERS = {
    "default": "drop-shadow(0 0 80px rgba(212,255,31,.25))",
    "mirror": "drop-shadow(0 0 80px rgba(212,255,31,.25))",
    "zoom": "drop-shadow(0 0 90px rgba(212,255,31,.3))",
    "duo": "grayscale(1) brightness(1.15) sepia(1) hue-rotate(42deg) saturate(6) drop-shadow(0 0 90px rgba(212,255,31,.35))",
}

def offi(fmtk, txt, tag, size, story_cta=None, pose="default", **kw):
    w, h = fmtk
    sq = w == h
    img = 470 if sq else 640
    if pose == "zoom": img = int(img * 1.3)
    transform = "scaleX(-1)" if pose == "mirror" else ""
    filt = OFFI_FILTERS.get(pose, OFFI_FILTERS["default"])
    right = (20 if sq else 20) if pose == "zoom" else (40 if sq else 60)
    top = (-30 if sq else 120) if pose == "zoom" else (40 if sq else 220)
    body = f"<div class='tag'>{tag}</div>" if tag else ""
    body += (f"<img src='file://{OFFI}' style='position:absolute;right:{right}px;"
             f"top:{top}px;width:{img}px;filter:{filt}"
             f"{';transform:' + transform if transform else ''}'>")
    body += f"<div class='h' style='font-size:{size}px;bottom:{170 if sq else SAFE['txt_bot']}px'>{fmt(txt)}</div>"
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def turma(fmtk, txt, tag, size, story_cta=None, **kw):
    w, h = fmtk
    sq = w == h
    body = f"<div class='tag'>{tag}</div>" if tag else ""
    body += f"<div class='h' style='font-size:{size}px;top:{150 if sq else 300}px'>{fmt(txt)}</div>"
    rows = [("TH1", "Segunda · 9h às 12h"), ("TH2", "Terça · 14h às 17h")]
    top = 560 if sq else 1000
    for i, (t, d) in enumerate(rows):
        y = top + i * (150 if sq else 190)
        body += (f"<div style='position:absolute;left:{80 if sq else 96}px;right:{80 if sq else SAFE['padr']}px;top:{y}px;"
                 f"display:flex;align-items:baseline;gap:28px;border-top:3px solid #262626;padding-top:26px'>"
                 f"<span style='font-weight:900;font-size:{64 if sq else 80}px;color:#D4FF1F'>{t}</span>"
                 f"<span style='font-weight:800;font-size:{40 if sq else 48}px'>{d}</span></div>")
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def _grid_glow():
    return ("<div style='position:absolute;inset:0;"
            "background-image:linear-gradient(rgba(255,255,255,.055) 1px, transparent 1px),"
            "linear-gradient(90deg, rgba(255,255,255,.055) 1px, transparent 1px);"
            "background-size:54px 54px'></div>"
            "<div style='position:absolute;right:-220px;top:-220px;width:900px;height:900px;border-radius:50%;"
            "background:radial-gradient(circle, rgba(212,255,31,.38), transparent 70%);filter:blur(10px)'></div>")

def grade(fmtk, txt, tag, size, story_cta=None, **kw):
    w, h = fmtk
    body = _grid_glow()
    body += f"<div class='tag'>{tag}</div>" if tag else ""
    body += f"<div class='h' style='font-size:{size}px;top:50%;transform:translateY(-55%)'>{fmt(txt)}</div>"
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def numero(fmtk, txt, tag, size, story_cta=None, **kw):
    # --texto "NÚMERO|explicação curta"
    w, h = fmtk
    sq = w == h
    parts = txt.split("|", 1)
    num, rest = parts[0].strip(), (parts[1].strip() if len(parts) > 1 else "")
    top_num = (280 if sq else 520)
    cap_size = max(34, int(size * 0.22))
    top_cap = top_num + size + (10 if sq else 20)
    body = f"<div class='tag'>{tag}</div>" if tag else ""
    body += f"<div class='h' style='font-size:{size}px;top:{top_num}px;color:#D4FF1F'>{html.escape(num)}</div>"
    body += (f"<div class='h' style='font-size:{cap_size}px;top:{top_cap}px;font-weight:800;"
              f"line-height:1.25;opacity:.92'>{fmt(rest)}</div>")
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def aspas(fmtk, txt, tag, size, story_cta=None, **kw):
    w, h = fmtk
    sq = w == h
    qsize = 620 if sq else 720
    body = f"<div class='tag'>{tag}</div>" if tag else ""
    body += (f"<div style='position:absolute;left:{30 if sq else 36}px;top:{-120 if sq else -90}px;"
             f"font-size:{qsize}px;font-weight:900;color:#D4FF1F;opacity:.16;line-height:1;"
             f"font-family:Georgia,serif'>&ldquo;</div>")
    body += f"<div class='h' style='font-size:{size}px;top:50%;transform:translateY(-50%)'>{fmt(txt)}</div>"
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def mockup(fmtk, txt, tag, size, story_cta=None, **kw):
    w, h = fmtk
    sq = w == h
    mw, mh = (560, 400) if sq else (640, 440)
    mx = w - mw - (56 if sq else 70)
    my = 70 if sq else 340
    body = f"<div class='tag'>{tag}</div>" if tag else ""
    body += (f"<div style='position:absolute;left:{mx}px;top:{my}px;width:{mw}px;height:{mh}px;"
             f"background:#121212;border-radius:20px;border:2px solid #2a2a2a;overflow:hidden;"
             f"box-shadow:0 0 100px rgba(212,255,31,.18)'>"
             f"<div style='height:36px;background:#1c1c1c;display:flex;align-items:center;gap:9px;padding:0 16px'>"
             f"<span style='width:11px;height:11px;border-radius:50%;background:#3a3a3a'></span>"
             f"<span style='width:11px;height:11px;border-radius:50%;background:#3a3a3a'></span>"
             f"<span style='width:11px;height:11px;border-radius:50%;background:#3a3a3a'></span></div>"
             f"<div style='padding:28px'>"
             f"<div style='width:44%;height:22px;background:#D4FF1F;border-radius:5px;margin-bottom:22px'></div>"
             f"<div style='width:88%;height:16px;background:#333;border-radius:5px;margin-bottom:12px'></div>"
             f"<div style='width:70%;height:16px;background:#333;border-radius:5px;margin-bottom:12px'></div>"
             f"<div style='width:55%;height:16px;background:#333;border-radius:5px;margin-bottom:26px'></div>"
             f"<div style='width:170px;height:46px;background:#D4FF1F;border-radius:9px'></div>"
             f"</div></div>")
    body += (f"<div class='h' style='font-size:{size}px;left:{40 if sq else 96}px;"
             f"right:{w - mx + (30 if sq else 50)}px;bottom:{170 if sq else SAFE['txt_bot']}px'>{fmt(txt)}</div>")
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

LAYOUTS = dict(frase=frase, bloco=bloco, offi=offi, turma=turma,
               grade=grade, numero=numero, aspas=aspas, mockup=mockup)
FEED, STORY = (1080, 1080), (1080, 1920)

def render(jobs, out_dir=None, names=None, tiktok=False):
    out = out_dir or OUT
    os.makedirs(out, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for job in jobs:
            name, layout, txt, tag, fsize, ssize = job[:6]
            extra = job[6] if len(job) > 6 else {}
            targets = ([(STORY, ssize, "post", None)] if tiktok else
                       [(FEED, fsize, "feed", None), (STORY, ssize, "story", "Chama no direct →")])
            for fmtk, size, suf, cta in targets:
                fname = suf if names == "simple" else f"{name}_{suf}"
                path = os.path.join(out, f"{fname}.html")
                open(path, "w").write(LAYOUTS[layout](fmtk, txt, tag, size, cta, **extra))
                pg = b.new_page(viewport={"width": fmtk[0], "height": fmtk[1]}, device_scale_factor=1)
                pg.goto("file://" + path); pg.wait_for_timeout(150)
                png = os.path.join(out, f"{fname}.png")
                pg.screenshot(path=png); pg.close(); os.remove(path)
                if names == "simple" and not tiktok:
                    from PIL import Image
                    Image.open(png).convert("RGB").save(os.path.join(out, f"{fname}.jpg"), "JPEG", quality=92)
        b.close()

def carousel(out_dir, texts, tag):
    """Gera um carrossel de 2 a 4 slides (só feed 1080x1080). O último slide fecha com Offi + CTA."""
    os.makedirs(out_dir, exist_ok=True)
    n = len(texts)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for i, txt in enumerate(texts, start=1):
            last = (i == n)
            slide_tag = f"{tag} · {i}/{n}" if tag else f"{i}/{n}"
            if last:
                body = offi(FEED, txt, slide_tag, DEFAULT_SIZES["offi"][0],
                            story_cta=None, pose="default")
            else:
                body = (grade if i % 2 == 0 else frase)(FEED, txt, slide_tag, DEFAULT_SIZES["frase"][0])
            path = os.path.join(out_dir, f"slide{i}.html")
            open(path, "w").write(body)
            pg = b.new_page(viewport={"width": FEED[0], "height": FEED[1]}, device_scale_factor=1)
            pg.goto("file://" + path); pg.wait_for_timeout(150)
            png = os.path.join(out_dir, f"slide{i}.png")
            pg.screenshot(path=png); pg.close(); os.remove(path)
            from PIL import Image
            Image.open(png).convert("RGB").save(os.path.join(out_dir, f"slide{i}.jpg"), "JPEG", quality=92)
        b.close()

DEFAULT_SIZES = dict(frase=(128, 150), bloco=(128, 150), offi=(100, 128), turma=(118, 150),
                      grade=(128, 150), numero=(300, 340), aspas=(120, 144), mockup=(84, 100))

if __name__ == "__main__" and len(sys.argv) > 1:
    ap = argparse.ArgumentParser()
    ap.add_argument("--layout", choices=list(LAYOUTS))
    ap.add_argument("--texto")
    ap.add_argument("--tag", default="")
    ap.add_argument("--out", required=True)
    ap.add_argument("--feed-size", type=int)
    ap.add_argument("--story-size", type=int)
    ap.add_argument("--tiktok", action="store_true")
    ap.add_argument("--pose", default="default", choices=list(OFFI_FILTERS))
    ap.add_argument("--carousel", action="store_true")
    ap.add_argument("--slide", action="append", default=[])
    a = ap.parse_args()
    if a.carousel:
        if not (2 <= len(a.slide) <= 4):
            sys.exit("--carousel precisa de 2 a 4 --slide")
        carousel(a.out, a.slide, a.tag)
        print("ok:", a.out)
        sys.exit()
    if not a.layout or not a.texto:
        sys.exit("--layout e --texto são obrigatórios (ou use --carousel)")
    if a.tiktok:
        SAFE.update(SAFE_TIKTOK)
    fs, ss = DEFAULT_SIZES[a.layout]
    extra = dict(pose=a.pose) if a.layout == "offi" else {}
    render([("post", a.layout, a.texto, a.tag, a.feed_size or fs, a.story_size or ss, extra)],
           a.out, "simple", a.tiktok)
    print("ok:", a.out)
elif __name__ == "__main__":
    render([
        ("01_trafego", "frase", "Anúncio bonito|não é anúncio|que *vende.*", "Tráfego pago", 128, 150),
        ("02_presencial", "bloco", "Aqui o professor|sabe o seu|nome.", "Presencial", 136, 160),
        ("03_sites", "offi", "A IA faz o site.|Você faz ele|*vender.*", "Sites com IA", 100, 128),
        ("04_cta", "turma", "Turmas 2027|*abertas.*", "Matrículas", 118, 150),
        ("05_grade", "grade", "Quem anuncia|*e* cria o site|vale o dobro.", "Mercado", 128, 150),
        ("06_numero", "numero", "73%|das escolas que anunciam|*não têm* site profissional.", "Mercado", 300, 340),
        ("07_aspas", "aspas", "Ninguém aprende|*sozinho* aqui.", "Comunidade", 120, 144),
        ("08_mockup", "mockup", "A IA monta.|Você só|*publica.*", "Sites com IA", 84, 100),
        ("09_offi_zoom", "offi", "Toda dúvida|vira resposta|*na hora.*", "Presencial", 96, 118, dict(pose="zoom")),
        ("10_offi_duo", "offi", "O futuro do seu|negócio começa|*aqui.*", "Bastidores", 100, 128, dict(pose="duo")),
    ])
    print("ok")
