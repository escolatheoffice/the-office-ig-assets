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
Layouts com FOTO REAL (precisam de arquivo de imagem local, não geram sozinhos):
  foto        — foto cheia (sala de aula, aluno estudando) + gradiente + frase por cima
                (--foto caminho/da/imagem.jpg)
  comparacao  — duas fotos lado a lado, "antes" (dessaturada) vs "depois" (viva)
                (--foto-antes caminho1.jpg --foto-depois caminho2.jpg)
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

def _hair_cap(cx, cy, r, hair):
    # meia-lua simples por cima da cabeça (cabelo), evita path complicado que podia sumir
    return f"<path d='M {cx-r} {cy} A {r} {r} 0 0 1 {cx+r} {cy} Z' fill='{hair}'/>"

def _seated_person(cx, desk_y, skin, hair, shirt):
    head_cy = desk_y - 150
    return ("".join([
        f"<rect x='{cx-45}' y='{desk_y-120}' width='90' height='130' rx='26' fill='{shirt}'/>",
        f"<circle cx='{cx}' cy='{head_cy}' r='34' fill='{skin}'/>",
        _hair_cap(cx, head_cy - 2, 35, hair),
    ]))

def _laptop(cx, desk_y):
    return ("".join([
        f"<rect x='{cx-36}' y='{desk_y-6}' width='72' height='8' rx='2' fill='#111'/>",
        f"<rect x='{cx-30}' y='{desk_y-46}' width='60' height='42' rx='4' fill='#0c0c0c' stroke='#2a2a2a' stroke-width='2'/>",
        f"<rect x='{cx-24}' y='{desk_y-40}' width='48' height='30' fill='#D4FF1F' opacity='.85'/>",
    ]))

def _standing_person(cx, ground_y, skin, hair, shirt):
    # braço esquerdo erguido apontando pro quadro (que fica à esquerda do instrutor)
    legs_top = ground_y - 170
    torso_top = legs_top - 150
    head_cy = torso_top - 36
    shoulder_x, shoulder_y = cx - 44, torso_top + 16
    return ("".join([
        f"<rect x='{cx-26}' y='{legs_top}' width='22' height='170' rx='10' fill='#1c1c1c'/>",
        f"<rect x='{cx+4}' y='{legs_top}' width='22' height='170' rx='10' fill='#1c1c1c'/>",
        f"<rect x='{cx+44}' y='{torso_top+30}' width='20' height='100' rx='10' fill='{shirt}'/>",
        f"<rect x='{cx-55}' y='{torso_top}' width='110' height='160' rx='28' fill='{shirt}'/>",
        f"<path d='M {cx-16} {torso_top} l 16 22 l 16 -22 z' fill='#000' opacity='.22'/>",
        f"<circle cx='{cx-5}' cy='{torso_top+44}' r='4' fill='#000' opacity='.3'/>",
        f"<circle cx='{cx-5}' cy='{torso_top+62}' r='4' fill='#000' opacity='.3'/>",
        f"<g transform='rotate(35 {shoulder_x} {shoulder_y})'>"
        f"<rect x='{shoulder_x-10}' y='{shoulder_y}' width='20' height='92' rx='10' fill='{shirt}'/></g>",
        f"<circle cx='{cx}' cy='{head_cy}' r='36' fill='{skin}'/>",
        _hair_cap(cx, head_cy - 2, 37, hair),
    ]))

def _whiteboard(x, y):
    return ("".join([
        f"<rect x='{x}' y='{y}' width='210' height='150' rx='10' fill='#141414' stroke='#2a2a2a' stroke-width='3'/>",
        f"<polyline points='{x+22},{y+118} {x+72},{y+76} {x+112},{y+96} {x+186},{y+24}' fill='none' "
        f"stroke='#D4FF1F' stroke-width='7' stroke-linecap='round' stroke-linejoin='round'/>",
    ]))

def _classroom_svg(x, y, w, h):
    vw, vh = 1000, 560
    ground_y, desk_y = 470, 410
    parts = [f"<rect x='0' y='{ground_y}' width='{vw}' height='{vh-ground_y}' fill='#101010'/>",
             f"<rect x='80' y='{desk_y}' width='560' height='34' rx='10' fill='#1c1c1c'/>"]
    students = [(190, "#caa37a", "#1a1208", "#3a3a3a"), (350, "#8a5a3b", "#241a12", "#2e2e2e"),
                (510, "#e8c39e", "#4a3420", "#333333")]
    for cx, skin, hair, shirt in students:
        parts.append(_seated_person(cx, desk_y, skin, hair, shirt))
        parts.append(_laptop(cx, desk_y))
    parts.append(_whiteboard(660, 120))
    parts.append(_standing_person(850, ground_y, "#caa37a", "#241a12", "#D4FF1F"))
    svg = (f"<svg viewBox='0 0 {vw} {vh}' width='{w}' height='{h}' "
           f"style='position:absolute;left:{x}px;top:{y}px' xmlns='http://www.w3.org/2000/svg'>"
           + "".join(parts) + "</svg>")
    return svg

def cena(fmtk, txt, tag, size, story_cta=None, **kw):
    """Ilustração vetorial (não é foto real) de sala de aula: alunos + instrutor de polo lime."""
    w, h = fmtk
    sq = w == h
    body = _grid_glow()
    scene_w = w - (120 if sq else 100)
    scene_h = int(scene_w * (0.56 if sq else 0.56))
    scene_x = (w - scene_w) // 2
    scene_y = 80 if sq else 110
    body += _classroom_svg(scene_x, scene_y, scene_w, scene_h)
    body += f"<div class='tag'>{tag}</div>" if tag else ""
    body += f"<div class='h' style='font-size:{size}px;bottom:{150 if sq else SAFE['txt_bot']}px'>{fmt(txt)}</div>"
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def foto(fmtk, txt, tag, size, story_cta=None, foto_path=None, foto_pos="center", **kw):
    w, h = fmtk
    body = ""
    if foto_path:
        body += (f"<img src='file://{os.path.abspath(foto_path)}' style='position:absolute;inset:0;"
                 f"width:100%;height:100%;object-fit:cover;object-position:{foto_pos};filter:saturate(1.05)'>")
    else:
        body += "<div style='position:absolute;inset:0;background:#1a1a1a'></div>"
    # véu lime bem sutil por cima pra integrar a identidade visual na foto (sem parecer filtro pesado)
    body += "<div style='position:absolute;inset:0;background:rgba(212,255,31,.06);mix-blend-mode:overlay'></div>"
    # gradiente escuro de cima (legibilidade da tag) e de baixo pra cima (legibilidade do texto)
    body += ("<div style='position:absolute;inset:0;background:"
             "linear-gradient(180deg, rgba(6,7,6,.55) 0%, rgba(6,7,6,0) 22%, rgba(6,7,6,0) 35%, "
             "rgba(6,7,6,.55) 62%, rgba(6,7,6,.96) 100%)'></div>")
    # barra lime fina no topo — selo de marca rápido de reconhecer na miniatura
    body += "<div style='position:absolute;left:0;right:0;top:0;height:8px;background:#D4FF1F'></div>"
    body += f"<div class='tag'>{tag}</div>" if tag else ""
    body += f"<div class='h' style='font-size:{size}px;bottom:{170 if w == h else SAFE['txt_bot']}px'>{fmt(txt)}</div>"
    body += MARK
    if story_cta: body += f"<div class='cta'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

def comparacao(fmtk, txt, tag, size, story_cta=None, foto_antes=None, foto_depois=None,
               foto_pos_antes="center", foto_pos_depois="center", **kw):
    w, h = fmtk
    sq = w == h
    vertical = sq  # quadrado: divide lado a lado (esquerda/direita); story: divide em cima/embaixo
    def half(path, label, dim_style, pos_style, label_pos, obj_pos):
        img = (f"<img src='file://{os.path.abspath(path)}' style='position:absolute;{pos_style};"
               f"width:{'50%' if vertical else '100%'};height:{'100%' if vertical else '50%'};"
               f"object-fit:cover;object-position:{obj_pos};{dim_style}'>") if path else (
               f"<div style='position:absolute;{pos_style};width:{'50%' if vertical else '100%'};"
               f"height:{'100%' if vertical else '50%'};background:#1a1a1a'></div>")
        return (img + f"<div style='position:absolute;{label_pos}"
                 f"font-weight:900;font-size:30px;letter-spacing:2px;color:#fff;"
                 f"background:rgba(6,7,6,.55);padding:8px 18px;border-radius:30px'>{label}</div>")
    body = ""
    if vertical:
        body += half(foto_antes, "ANTES", "filter:grayscale(1) brightness(.55)", "left:0;top:0", "top:36px;left:36px;", foto_pos_antes)
        body += half(foto_depois, "DEPOIS", "", "right:0;top:0", "top:36px;right:36px;", foto_pos_depois)
        body += ("<div style='position:absolute;left:50%;top:0;bottom:0;width:4px;"
                 "background:#D4FF1F;transform:translateX(-2px)'></div>")
    else:
        body += half(foto_antes, "ANTES", "filter:grayscale(1) brightness(.55)", "left:0;top:0", "top:36px;left:36px;", foto_pos_antes)
        body += half(foto_depois, "DEPOIS", "", "left:0;bottom:0", "bottom:36px;left:36px;", foto_pos_depois)
        body += ("<div style='position:absolute;left:0;right:0;top:50%;height:4px;"
                 "background:#D4FF1F;transform:translateY(-2px)'></div>")
    body += (f"<div class='tag' style='left:50%;transform:translateX(-50%);"
             f"top:{36 if vertical else 100}px'>{tag}</div>") if tag else ""
    body += (f"<div class='h' style='font-size:{size}px;left:{40 if sq else 96}px;right:{40 if sq else SAFE['padr']}px;"
             f"bottom:{40 if sq else 220}px;text-align:center;text-shadow:0 2px 20px rgba(0,0,0,.6)'>{fmt(txt)}</div>")
    if story_cta: body += f"<div class='cta' style='bottom:40px'>{story_cta}</div>"
    return page(w, h, "#060706", "#FFFFFF", "#D4FF1F", body)

LAYOUTS = dict(frase=frase, bloco=bloco, offi=offi, turma=turma,
               grade=grade, numero=numero, aspas=aspas, mockup=mockup,
               foto=foto, comparacao=comparacao, cena=cena)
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
                      grade=(128, 150), numero=(300, 340), aspas=(120, 144), mockup=(84, 100),
                      foto=(100, 118), comparacao=(56, 64), cena=(84, 96))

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
    ap.add_argument("--foto")
    ap.add_argument("--foto-antes")
    ap.add_argument("--foto-depois")
    ap.add_argument("--foto-pos", default="center", help="object-position do CSS, ex.: 'center 30%%'")
    ap.add_argument("--foto-pos-antes", default="center")
    ap.add_argument("--foto-pos-depois", default="center")
    a = ap.parse_args()
    if a.carousel:
        if not (2 <= len(a.slide) <= 4):
            sys.exit("--carousel precisa de 2 a 4 --slide")
        carousel(a.out, a.slide, a.tag)
        print("ok:", a.out)
        sys.exit()
    if not a.layout or not a.texto:
        sys.exit("--layout e --texto são obrigatórios (ou use --carousel)")
    if a.layout == "foto" and not a.foto:
        sys.exit("--layout foto precisa de --foto <caminho da imagem>")
    if a.layout == "comparacao" and not (a.foto_antes and a.foto_depois):
        sys.exit("--layout comparacao precisa de --foto-antes e --foto-depois")
    if a.tiktok:
        SAFE.update(SAFE_TIKTOK)
    fs, ss = DEFAULT_SIZES[a.layout]
    extra = {}
    if a.layout == "offi": extra = dict(pose=a.pose)
    elif a.layout == "foto": extra = dict(foto_path=a.foto, foto_pos=a.foto_pos)
    elif a.layout == "comparacao": extra = dict(foto_antes=a.foto_antes, foto_depois=a.foto_depois,
                                                 foto_pos_antes=a.foto_pos_antes, foto_pos_depois=a.foto_pos_depois)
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
