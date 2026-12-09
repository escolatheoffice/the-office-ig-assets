"""Direção de arte: cada estilo tem ritmo, composição, tipografia e animações próprios."""
from dataclasses import dataclass, field

from PIL import Image, ImageDraw

from . import gfx
from .gfx import BLK, BROWN, CREAM, RED, RED_D, WHT, YEL, text_img
from .scene import Scene

BRAND = dict(name="MISS MARMITEX", since="Desde 2021", city="Itaquaquecetuba/SP", days="Segunda a sábado",
             hours="11h às 15h30", mode="Delivery ou retirada", insta="@miss_marmitex", whats="(11) 96838-1068")

SUGGESTIONS = [
    "Hoje é dia de comer bem!",
    "Sua fome merece essa delícia!",
    "Bateu a fome? Chama a Miss Marmitex!",
    "Seu almoço está esperando por você!",
    "Comida caprichada e feita com carinho!",
]

FORMATS = {"9:16": (1080, 1920), "4:5": (1080, 1350), "16:9": (1920, 1080)}

# bpm vem da trilha; parâmetros de ritmo por estilo
STYLES = {
    "gourmet": dict(label="Gourmet Premium", track="dourado", intro=3.0, end=5.0, target=6, min_beats=4, weights=[1],
                    trans=["fade", "fadeblack", "fade", "fadegrays"], tr=1.0, sfx=None,
                    desc="Sofisticado, movimentos suaves, tipografia elegante"),
    "oferta": dict(label="Oferta Explosiva", track="oferta", intro=1.6, end=5.0, target=6, min_beats=4, weights=[1],
                   trans=["slideleft", "circleopen", "wipeleft", "slideup", "zoomin", "wiperight"], tr=0.3, sfx="whoosh",
                   desc="Amarelo e vermelho, preço em destaque, chamadas fortes"),
    "reels": dict(label="Reels Dinâmico", track="reels", intro=0.0, end=4.6, target=3, min_beats=2, weights=[2, 1, 1, 2, 1, 1],
                  trans=["slideleft", "fadewhite", "zoomin", "slideup", "hlslice", "fadewhite"], tr=0.2, sfx="hit",
                  desc="Cortes rápidos, zoom, texto animado no ritmo"),
    "caseira": dict(label="Comida Caseira", track="casa", intro=2.8, end=5.0, target=6, min_beats=4, weights=[1],
                    trans=["fade", "smoothleft", "fade", "smoothright"], tr=0.8, sfx=None,
                    desc="Acolhedor, xadrez vermelho, estilo cartão de receita"),
    "propaganda": dict(label="Propaganda Completa", track="chamada", intro=4.0, end=5.0, target=6, min_beats=4, weights=[1],
                       trans=["wipeleft", "slideleft", "fade", "wiperight"], tr=0.5, sfx="whoosh",
                       desc="Marca, fotos, informações comerciais e WhatsApp"),
}


@dataclass
class Ctx:
    W: int
    H: int
    frames: int
    tmp: str
    brand_dir: str
    style: str
    kind: str                 # intro | photo | info | end
    idx: int = 0              # índice entre cenas de foto
    variant: int = 0          # repetição da mesma foto -> enquadramento diferente
    photo: str = ""
    psize: tuple = (1, 1)
    t_cut: float = 0.0        # instante (local) da batida que inicia a cena
    caption: str = ""
    texts: dict = field(default_factory=dict)
    info_i: int = 0
    t_start: float = 0.0      # posição absoluta da cena na timeline (para barra de progresso)
    total_s: float = 1.0
    beat: float = 0.5

    def __post_init__(self):
        W, H = self.W, self.H
        self.ori = "l" if W > H else ("f" if H / W < 1.5 else "p")
        self.u = (H if self.ori == "l" else W) / 1080.0
        if self.ori == "p":
            self.safe = (60, 230, W - 60, H - 360)
        elif self.ori == "f":
            self.safe = (60, 70, W - 60, H - 90)
        else:
            self.safe = (110, 70, W - 110, H - 70)
        self.dur = self.frames / 30.0

    @property
    def tc(self):
        return self.t_cut

    def S(self, v):
        return int(round(v * self.u))

    def price(self):
        p = (self.texts.get("price") or "").strip()
        if not p:
            return ""
        return p if p.upper().startswith("R$") else "R$ " + p


# ---------------------------------------------------------------- helpers
def _move(c, big=False):
    """Movimentos de câmera variados por cena; repetições usam enquadramentos mais fechados."""
    i = c.idx + c.variant * 3
    k = i % 6
    if c.variant:
        foc = [(.3, .35), (.7, .4), (.5, .7), (.35, .65), (.65, .6), (.5, .35)][i % 6]
        return dict(z0=1.35, z1=1.6, x0=foc[0], x1=foc[0] + (.1 if k % 2 else -.1), y0=foc[1], y1=foc[1])
    opts = [
        dict(z0=1.0, z1=1.16, x0=.5, x1=.5, y0=.5, y1=.5),                      # push-in
        dict(z0=1.14, z1=1.14, x0=.2, x1=.8, y0=.5, y1=.5),                     # pan →
        dict(z0=1.2, z1=1.0, x0=.5, x1=.5, y0=.5, y1=.5),                       # pull-out
        dict(z0=1.14, z1=1.14, x0=.8, x1=.2, y0=.5, y1=.5),                     # pan ←
        dict(z0=1.0, z1=1.2, x0=.4, x1=.6, y0=.6, y1=.4),                       # push diag
        dict(z0=1.12, z1=1.12, x0=.5, x1=.5, y0=.15, y1=.85),                   # tilt
    ]
    m = dict(opts[k])
    if big:
        m["z1"] = m["z0"] + (m["z1"] - m["z0"]) * 1.7
    return m


def _logo(c, **kw):
    kw.setdefault("light_bg", c.style == "caseira")
    return gfx.logo(c.brand_dir, **kw)


def _stack(items, gap, cx, y):
    """items: lista de imagens; retorna [(img, x, y)] empilhadas centralizadas em cx."""
    out = []
    for im in items:
        out.append((im, cx - im.width // 2, y))
        y += im.height + gap
    return out


def _tag(c):
    return BRAND["name"]


def _headline_lines(c):
    return c.caption or SUGGESTIONS[0]


def _info_rows(c, color=WHT, accent=YEL, size=46, left=False):
    rows = [("moto", BRAND["mode"]), ("clock", f'{BRAND["days"]} · {BRAND["hours"]}'),
            ("pin", BRAND["city"]), ("insta", BRAND["insta"]), ("phone", BRAND["whats"])]
    out = []
    for ic, tx in rows:
        t = text_img(tx, "mont", c.S(size), color, wght=700, pad=2)
        icn = gfx.icon(ic, c.S(size + 6), accent)
        im = Image.new("RGBA", (icn.width + c.S(18) + t.width, max(icn.height, t.height)), (0, 0, 0, 0))
        im.alpha_composite(icn, (0, (im.height - icn.height) // 2))
        im.alpha_composite(t, (icn.width + c.S(18) - 2, (im.height - t.height) // 2))
        out.append(im)
    return out


# ---------------------------------------------------------------- encerramento (todos os estilos)
def end_card(c):
    W, H, tc = c.W, c.H, c.tc
    sc = Scene(W, H, c.frames, c.tmp)
    dark = c.style == "gourmet"
    cream = c.style == "caseira"
    if dark:
        sc.solid("0x0e0c0b")
    elif cream:
        sc.image_bg(gfx.gingham(W, H, c.S(70), RED, CREAM, .22))
    else:
        sc.image_bg(gfx.rays(W, H, RED, RED_D, YEL, 22, .30))
    fg = BLK if cream else WHT
    acc = RED if cream else YEL
    logo_w = c.S(640) if c.ori != "l" else c.S(560)
    logo = _logo(c, width=logo_w)
    desde = gfx.pill(BRAND["since"].upper(), "mont", c.S(34), RED if not dark else BLK, YEL, wght=800, spacing=c.S(5))
    peca = gfx.pill("PEÇA AGORA!", "anton", c.S(112), RED if not cream else WHT, YEL if not cream else RED,
                    padx=c.S(70), pady=c.S(22), spacing=c.S(3), outline=BLK, ow=c.S(5))
    rows = _info_rows(c, fg, acc, 42)
    x0, y0, x1, y1 = c.safe
    if c.ori == "l":
        lx = (x0 + (W // 2 - c.S(40))) // 2 + c.S(40)
        rx = W // 2 + c.S(160)
        left = [logo, desde, peca]
        tot = sum(i.height for i in left) + c.S(60)
        yy = (H - tot) // 2
        for k, (im, x, y) in enumerate(_stack(left, c.S(30), lx, yy)):
            sc.layer(im, x=x, y=y, t=tc + .15 + k * .25, d=.5, kind="pop" if k != 1 else "fade")
        tot = sum(i.height for i in rows) + c.S(40) * (len(rows) - 1)
        yy = (H - tot) // 2
        for k, im in enumerate(rows):
            sc.layer(im, x=rx, y=yy, t=tc + .7 + k * .18, d=.45, kind="left", slide=c.S(90))
            yy += im.height + c.S(40)
    else:
        mascot = gfx.mascot(c.brand_dir, c.S(380))
        items = [logo, desde]
        gap = c.S(26)
        yy = y0 + c.S(10 if c.ori == "p" else -20)
        if c.ori == "f":
            yy = c.S(70)
        for k, (im, x, y) in enumerate(_stack(items, gap, W // 2, yy)):
            sc.layer(im, x=x, y=y, t=tc + .1 + k * .2, d=.5, kind="pop" if k == 0 else "fade")
        yy = yy + logo.height + desde.height + gap * 2 + c.S(30 if c.ori == "p" else 10)
        sc.layer(peca, x=(W - peca.width) // 2, y=yy, t=tc + .75, d=.55, kind="pop")
        yy += peca.height + c.S(40 if c.ori == "p" else 20)
        avail = y1 - yy
        gapr = max(c.S(18), min(c.S(44), (avail - sum(i.height for i in rows)) // max(1, len(rows) - 1)))
        for k, im in enumerate(rows):
            sc.layer(im, x=(W - im.width) // 2, y=yy, t=tc + 1.2 + k * .18, d=.45, kind="up", slide=c.S(60))
            yy += im.height + gapr
        if mascot is not None and c.ori == "p":
            sc.layer(mascot, x=W - mascot.width - c.S(20), y=H - mascot.height - c.S(60), t=tc + 1.0, d=.6, kind="up", slide=c.S(200))
    return sc


# ---------------------------------------------------------------- GOURMET PREMIUM
def gourmet(c):
    W, H, tc = c.W, c.H, c.tc
    if c.kind == "end":
        return end_card(c)
    sc = Scene(W, H, c.frames, c.tmp)
    if c.kind == "intro":
        sc.solid("0x0e0c0b")
        logo = _logo(c, width=c.S(620))
        sc.layer(logo, cx=W // 2, cy=H // 2 - c.S(30), t=.4, d=1.2, kind="fade")
        ln = Image.new("RGBA", (c.S(260), 4), YEL + (255,))
        sc.layer(ln, cx=W // 2, cy=H // 2 + logo.height // 2 + c.S(40), t=1.0, d=.8, kind="fade")
        t = text_img(BRAND["since"].upper() + "  ·  " + BRAND["city"].upper(), "mont", c.S(30), YEL, wght=600, spacing=c.S(7), pad=2)
        sc.layer(t, cx=W // 2, cy=H // 2 + logo.height // 2 + c.S(100), t=1.3, d=.9, kind="up", slide=c.S(24))
        return sc
    sc.solid("0x000000")
    sc.photo(c.photo, c.psize, (0, 0, W, H), "auto", .3, _move(c), "io")
    sc.layer(gfx.vgrad(W, int(H * .55), 0, .82, power=1.5), x=0, y=H - int(H * .55), t=tc, d=.8, kind="fade")
    sc.layer(gfx.frame_lines(W, H, c.S(34)), x=0, y=0, t=tc + .2, d=1.0, kind="fade")
    lg = _logo(c, height=c.S(84))
    sc.layer(lg, cx=W // 2 if c.ori != "l" else c.safe[0] + lg.width // 2, cy=c.safe[1] - (c.S(110) if c.ori == "p" else c.S(10)) + c.S(60), t=tc + .3, d=.9, kind="fade")
    left = c.ori == "l"
    al = "left" if left else "center"
    mw = int(W * (.5 if left else .84))
    items = []
    eye = (c.texts.get("dish") or "").strip() or BRAND["name"]
    items.append(text_img(eye, "mont", c.S(30), YEL, wght=700, spacing=c.S(8), upper=True, pad=2, maxw=mw, align=al))
    items.append(Image.new("RGBA", (c.S(110), 4), YEL + (255,)))
    items.append(text_img(c.caption, "playi", c.S(78), WHT, wght=500, maxw=mw, align=al, lh=1.12, max_lines=3,
                          shadow=(0, 4, 8, 150)))
    if c.price():
        items.append(text_img(c.price(), "play", c.S(70), YEL, wght=700, pad=2, shadow=(0, 3, 6, 140)))
    gap = c.S(20)
    tot = sum(i.height for i in items) + gap * (len(items) - 1)
    yb = (H - c.S(150) if c.ori == "p" else H - c.S(110)) if not left else H - c.S(130)
    y = yb - tot
    for k, im in enumerate(items):
        x = (c.safe[0] if left else (W - im.width) // 2)
        if k == 1 and not left:
            x = (W - im.width) // 2
        sc.layer(im, x=x, y=y, t=tc + .45 + k * .28, d=.9, kind="up", slide=c.S(36))
        y += im.height + gap
    return sc


# ---------------------------------------------------------------- OFERTA EXPLOSIVA
def _burst_label(c):
    if c.price():
        p = c.price().replace("R$", "").strip()
        return [("R$", "mont", c.S(58)), (p, "anton", c.S(150 if len(p) <= 5 else 110))]
    promo = (c.texts.get("promo") or "").strip()
    if promo:
        return [(promo.upper(), "anton", c.S(64 if len(promo) < 12 else 48))]
    return [("DELIVERY", "anton", c.S(60)), ("OU RETIRADA", "anton", c.S(46))]


def oferta(c):
    W, H, tc = c.W, c.H, c.tc
    if c.kind == "end":
        return end_card(c)
    sc = Scene(W, H, c.frames, c.tmp)
    sc.image_bg(gfx.rays(W, H, RED, RED_D, YEL, 22, .34 if c.ori == "p" else .4))
    land = c.ori == "l"
    if c.kind == "intro":
        promo = (c.texts.get("promo") or "").strip()
        t1 = text_img(promo or "OFERTA", "anton", c.S(260 if len(promo or "OFERTA") < 9 else 150), YEL, stroke=c.S(10), stroke_fill=BLK,
                      upper=True, align="center", maxw=int(W * .9), shadow=(0, 8, 10, 180))
        sc.layer(t1, cx=W // 2, cy=H // 2 - c.S(40), t=.05, d=.5, kind="pop")
        t2 = gfx.pill("EXPLOSIVA!", "anton", c.S(100), WHT, BLK, padx=c.S(46), pady=c.S(12), spacing=c.S(4)) if not promo else \
            gfx.pill(BRAND["name"], "anton", c.S(90), WHT, BLK, padx=c.S(46), pady=c.S(12), spacing=c.S(4))
        sc.layer(t2, cx=W // 2, cy=H // 2 + c.S(170), t=.35, d=.45, kind="pop")
        return sc
    # área da foto
    if land:
        box = (c.S(90), c.S(90), int(W * .56), H - c.S(180))
    else:
        top = int(H * (.30 if c.ori == "p" else .30))
        bottom = int(H * (.80 if c.ori == "p" else .88))
        box = (c.S(70), top, W - c.S(140), bottom - top)
    bx, by, bw, bh = box
    sh, m = gfx.shadow_card(bw, bh, c.S(46), 22, 140, 16)
    sc.layer(sh, x=bx - m, y=by - m, t=tc, d=.25, kind="fade")
    mk = gfx.mask_rr(bw, bh, c.S(44))
    sc.photo(c.photo, c.psize, box, "auto", .3, _move(c), "io", mask=mk)
    ring = gfx.rrect(bw, bh, c.S(44), (0, 0, 0, 0), outline=WHT, ow=c.S(12))
    sc.layer(ring, x=bx, y=by, t=tc, d=.2, kind="fade")
    # título
    if land:
        tx, tw = int(W * .64), int(W * .31)
        head = text_img(c.caption, "anton", c.S(92), WHT, stroke=c.S(7), stroke_fill=BLK, upper=True, maxw=tw, align="left",
                        shadow=(0, 6, 8, 160), max_lines=4)
        sc.layer(head, x=tx - c.S(20), y=c.S(150), t=tc + .05, d=.5, kind="pop", pop_scale=1.0)
    else:
        head = text_img(c.caption, "anton", c.S(122 if c.ori == "p" else 100), WHT, stroke=c.S(8), stroke_fill=BLK, upper=True,
                        maxw=int(W * .92), align="center", shadow=(0, 6, 8, 160), max_lines=3)
        sc.layer(head, cx=W // 2, cy=(c.safe[1] + top) // 2 + (c.S(10) if c.ori == "p" else -c.S(10)), t=tc + .05, d=.5, kind="pop")
    # selo de preço
    bd = gfx.starburst(c.S(380 if not land else 340), _burst_label(c))
    bcx, bcy = (bx + bw - c.S(150), by + c.S(120)) if not land else (int(W * .80), int(H * .62))
    sc.layer(bd, cx=bcx, cy=bcy, t=tc + .45, d=.5, kind="pop")
    # nome do prato
    dish = (c.texts.get("dish") or "").strip()
    if dish:
        dp = gfx.pill(dish.upper(), "anton", c.S(54), BLK, YEL, spacing=c.S(2), outline=BLK, ow=c.S(4))
        pos = (bx + bw // 2 - dp.width // 2 + 0, by + bh - dp.height // 2 - c.S(6)) if not land else (int(W * .64) - c.S(10), int(H * .80))
        sc.layer(dp, x=pos[0], y=pos[1], t=tc + .6, d=.5, kind="up", slide=c.S(50))
    # faixa rolante
    if not land:
        th = c.S(104)
        tk, per = gfx.ticker("PEÇA AGORA   ·   DELIVERY OU RETIRADA   ·   " + BRAND["whats"], th, "anton", c.S(54), WHT, BLK, W)
        sc.layer(tk, x=0, y=int(H * (.855 if c.ori == "p" else .915)), t=0, kind="none", scroll=(c.S(240), per))
    else:
        th = c.S(90)
        tk, per = gfx.ticker("PEÇA AGORA   ·   DELIVERY OU RETIRADA   ·   " + BRAND["whats"], th, "anton", c.S(46), WHT, BLK, W)
        sc.layer(tk, x=0, y=H - th, t=0, kind="none", scroll=(c.S(240), per))
    return sc


# ---------------------------------------------------------------- REELS DINÂMICO
def reels(c):
    W, H, tc = c.W, c.H, c.tc
    if c.kind == "end":
        sc = end_card(c)
        return sc
    sc = Scene(W, H, c.frames, c.tmp)
    sc.solid("0x000000")
    dirn = 1 if c.idx % 2 == 0 else -1
    mv = _move(c, big=True)
    mv.update(z0=1.0 if dirn > 0 else 1.28, z1=1.28 if dirn > 0 else 1.0)
    mv["x0"], mv["x1"] = (.35, .65) if dirn > 0 else (.65, .35)
    sc.photo(c.photo, c.psize, (0, 0, W, H), "auto", .4, mv, "out")
    sc.layer(gfx.vgrad(W, int(H * .5), 0, .7, power=1.6), x=0, y=H - int(H * .5), t=0, d=.1, kind="none")
    # barra de progresso (tempo real do vídeo)
    a, b = c.t_start / c.total_s, (c.t_start + c.dur) / c.total_s
    sc.raw(f"drawbox=x=0:y={c.S(18)}:w='iw*({a:.4f}+({b - a:.4f})*t/{c.dur:.3f})':h={c.S(10)}:color=0xFFC400:t=fill")
    # texto cinético: palavras entram na batida
    words = c.caption.upper().replace("!", "").replace("?", "").split()
    half = max(1, (len(words) + 1) // 2)
    l1, l2 = " ".join(words[:half]), " ".join(words[half:])
    size = c.S(150 if c.ori != "l" else 120)
    mw = int(W * .92)
    t1 = text_img(l1, "anton", size, WHT, stroke=c.S(7), stroke_fill=BLK, maxw=mw, align="center", shadow=(0, 6, 8, 170), max_lines=2)
    tcx = W // 2
    ty = H - c.S(560 if c.ori == "p" else 420) if c.ori != "l" else int(H * .62)
    sc.layer(t1, cx=tcx, cy=ty, t=tc + .02, d=.28, kind="pop")
    if l2:
        fs = int(size * .86)
        while gfx.F("anton", fs).getlength(l2) > W * .8 and fs > 40:
            fs = int(fs * .93)
        t2 = gfx.pill(l2, "anton", fs, BLK, YEL, padx=c.S(34), pady=c.S(8), outline=BLK, ow=c.S(4))
        sc.layer(t2, cx=tcx, cy=ty + t1.height // 2 + t2.height // 2 - c.S(10), t=tc + .02 + c.beat * .5, d=.28, kind="pop")
    if c.price():
        bd = gfx.starburst(c.S(300), [(c.price().replace("R$", "").strip(), "anton", c.S(100 if len(c.price()) < 9 else 80))] if False else
                           [("R$", "mont", c.S(44)), (c.price().replace("R$", "").strip(), "anton", c.S(110))])
        sc.layer(bd, cx=W - c.S(200), cy=c.safe[1] + c.S(80), t=tc + c.beat, d=.4, kind="pop")
    elif c.idx % 2 == 0:
        st = gfx.pill("PEÇA AGORA!", "anton", c.S(60), WHT, RED, outline=BLK, ow=c.S(4))
        sc.layer(st, cx=W - st.width // 2 - c.S(50), cy=c.safe[1] + c.S(60), t=tc + c.beat, d=.4, kind="pop")
    return sc


# ---------------------------------------------------------------- COMIDA CASEIRA
def caseira(c):
    W, H, tc = c.W, c.H, c.tc
    if c.kind == "end":
        return end_card(c)
    sc = Scene(W, H, c.frames, c.tmp)
    sc.image_bg(gfx.gingham(W, H, c.S(70), RED, CREAM, .24))
    if c.kind == "intro":
        lg = _logo(c, width=c.S(700))
        card = gfx.rrect(lg.width + c.S(120), lg.height + c.S(120), c.S(40), CREAM + (255,), outline=RED, ow=c.S(8))
        sh, m = gfx.shadow_card(card.width, card.height, c.S(40), 22, 120)
        sc.layer(sh, cx=W // 2, cy=H // 2 - c.S(120), t=.3, d=.8, kind="fade")
        sc.layer(card, cx=W // 2, cy=H // 2 - c.S(120), t=.3, d=.8, kind="pop")
        sc.layer(lg, cx=W // 2, cy=H // 2 - c.S(120), t=.5, d=.8, kind="fade")
        hand = text_img(SUGGESTIONS[4], "hand", c.S(84), RED_D, maxw=int(W * .8), align="center", lh=1.0)
        sc.layer(hand, cx=W // 2, cy=H // 2 + card.height // 2 - c.S(20), t=1.2, d=.9, kind="up", slide=c.S(30))
        return sc
    land = c.ori == "l"
    # cartão estilo polaroide
    if land:
        cw, ch = int(W * .44), int(H * .86)
    else:
        cw, ch = int(W * .86), int(H * (.50 if c.ori == "p" else .64))
    pad = c.S(26)
    pw, ph = cw - pad * 2, ch - pad * 2 - c.S(70 if not land else 40)
    card = gfx.rrect(cw, ch, c.S(30), (255, 252, 244, 255))
    shd, m = gfx.shadow_card(cw, ch, c.S(30), 26, 130)
    cx = int(W * .5) if not land else int(W * .30)
    cy = int(H * (.43 if c.ori == "p" else .47)) if not land else H // 2
    # compõe cartão + foto num único sub-quadro girando levemente (foto só rotaciona, nunca deforma)
    sway = (-2.2, 1.0) if c.idx % 2 == 0 else (2.2, -1.0)
    # base: sombra e cartão rotacionados juntos
    full = Image.new("RGBA", (cw + m * 2, ch + m * 2), (0, 0, 0, 0))
    full.alpha_composite(shd, (0, 0))
    full.alpha_composite(card, (m, m))
    sc.sway(full, cx, cy, tc, sway[0], sway[1], t=tc, d=.6)
    # foto: translada sob a mesma rotação via sub-render
    sub = Scene(pw, ph, c.frames, c.tmp)
    sub.solid("0xfffcf4")
    mk = gfx.mask_rr(pw, ph, c.S(16))
    sub.photo(c.photo, c.psize, (0, 0, pw, ph), "auto", .28, _move(c), "io", mask=mk)
    clip = f"{c.tmp}/sub_{c.idx}_{c.variant}_{c.kind}.mp4"
    sub.render(clip)
    # foto-cartão como vídeo: entra como entrada extra do cenário principal com rotação
    i = sc._add_input(["-i", clip])
    import math
    diag = int(math.hypot(pw, ph)) // 2 * 2 + 2
    lb = sc._lbl()
    a = f"({sway[0]}+({sway[1]}-({sway[0]}))*clip(t/{c.dur:.3f},0,1))*PI/180"
    sc.f.append(f"[{i}:v]format=rgba,fade=t=in:st={tc:.3f}:d=0.6:alpha=1,rotate=a='{a}':c=none:ow={diag}:oh={diag}[{lb}]")
    nx = sc._lbl()
    off_y = -(c.S(35) if not land else c.S(20)) + 0
    # a foto fica deslocada em relação ao centro do cartão -> gira em torno do centro do cartão
    r = f"(({sway[0]}+({sway[1]}-({sway[0]}))*clip(t/{c.dur:.3f},0,1))*PI/180)"
    ox = 0
    sc.f.append(f"[{sc.cur}][{lb}]overlay=x='{cx}-overlay_w/2+({off_y})*sin({r})':y='{cy}-overlay_h/2+({off_y})*cos({r})':format=auto:eof_action=pass[{nx}]")
    sc.cur = nx
    # fita adesiva
    tape = gfx.rrect(c.S(220), c.S(64), c.S(8), YEL + (205,))
    sc.layer(tape, cx=cx, cy=cy - ch // 2 - c.S(6), t=tc + .4, d=.4, kind="fade")
    # legenda manuscrita
    if land:
        tx = int(W * .72)
        items = []
        dish = (c.texts.get("dish") or "").strip()
        if dish:
            items.append(text_img(dish, "mont", c.S(46), RED, wght=800, maxw=int(W * .4), align="left", upper=True, spacing=c.S(3)))
        items.append(text_img(c.caption, "hand", c.S(104), BROWN, maxw=int(W * .42), align="left", lh=.98, max_lines=3))
        if c.price():
            items.append(gfx.pill(c.price(), "anton", c.S(80), WHT, RED, spacing=c.S(2)))
        tot = sum(i.height for i in items) + c.S(24) * (len(items) - 1)
        y = (H - tot) // 2
        for k, im in enumerate(items):
            sc.layer(im, x=int(W * .54), y=y, t=tc + .6 + k * .3, d=.7, kind="left", slide=c.S(70))
            y += im.height + c.S(24)
        return sc
    cap_y = cy + ch // 2 + c.S(52)
    items = []
    dish = (c.texts.get("dish") or "").strip()
    if dish:
        items.append(text_img(dish, "mont", c.S(40), RED, wght=800, maxw=int(W * .88), align="center", upper=True, spacing=c.S(3)))
    items.append(text_img(c.caption, "hand", c.S(100 if c.ori == "p" else 84), BROWN, maxw=int(W * .88), align="center", lh=.96, max_lines=3))
    y = cap_y
    for k, im in enumerate(items):
        sc.layer(im, x=(W - im.width) // 2, y=y, t=tc + .6 + k * .3, d=.7, kind="up", slide=c.S(40))
        y += im.height + c.S(6)
    if c.price():
        pr = gfx.pill(c.price(), "anton", c.S(78), WHT, RED, spacing=c.S(2), outline=BLK, ow=c.S(4))
        sc.layer(pr, cx=cx + cw // 2 - c.S(190), cy=cy + ch // 2 - c.S(10), t=tc + 1.0, d=.5, kind="pop")
    return sc


# ---------------------------------------------------------------- PROPAGANDA COMPLETA
INFO_CARDS = [("moto", BRAND["mode"].upper(), "Peça pelo WhatsApp " + BRAND["whats"]),
              ("clock", BRAND["days"].upper(), BRAND["hours"]),
              ("pin", BRAND["city"].upper(), BRAND["since"])]


def propaganda(c):
    W, H, tc = c.W, c.H, c.tc
    if c.kind == "end":
        return end_card(c)
    sc = Scene(W, H, c.frames, c.tmp)
    land = c.ori == "l"
    if c.kind == "intro":
        sc.image_bg(gfx.rays(W, H, YEL, (255, 214, 64), RED, 22, .45))
        lg = _logo(c, width=c.S(760 if not land else 620), light_bg=True)
        sc.layer(lg, cx=W // 2 if not land else int(W * .38), cy=H // 2 - c.S(80), t=.2, d=.7, kind="pop")
        rb = gfx.pill(BRAND["since"].upper() + "  ·  " + BRAND["city"].upper(), "mont", c.S(34), WHT, RED, wght=800, spacing=c.S(4),
                      outline=BLK, ow=c.S(4))
        sc.layer(rb, cx=W // 2 if not land else int(W * .38), cy=H // 2 + lg.height // 2 + c.S(10), t=.9, d=.5, kind="up", slide=c.S(40))
        mas = gfx.mascot(c.brand_dir, c.S(620 if not land else 760))
        if mas is not None:
            if land:
                sc.layer(mas, x=int(W * .62), y=H - mas.height - c.S(20), t=.7, d=.7, kind="left", slide=c.S(300))
            else:
                sc.layer(mas, x=W - mas.width - c.S(10), y=H - mas.height - c.S(240), t=.7, d=.7, kind="up", slide=c.S(300))
        return sc
    if c.kind == "info":
        sc.image_bg(gfx.rays(W, H, RED, RED_D, YEL, 22, .45))
        ic, big, sub = INFO_CARDS[c.info_i % len(INFO_CARDS)]
        icn = gfx.icon(ic, c.S(190), YEL)
        disc = gfx.rrect(c.S(280), c.S(280), c.S(140), BLK + (255,), outline=YEL, ow=c.S(8))
        disc.alpha_composite(icn, ((disc.width - icn.width) // 2, (disc.height - icn.height) // 2))
        sc.layer(disc, cx=W // 2, cy=H // 2 - c.S(200), t=tc + .05, d=.5, kind="pop")
        t1 = text_img(big, "anton", c.S(130), WHT, stroke=c.S(7), stroke_fill=BLK, maxw=int(W * .88), align="center", max_lines=3,
                      shadow=(0, 6, 8, 160))
        sc.layer(t1, cx=W // 2, cy=H // 2 + c.S(40), t=tc + .25, d=.5, kind="up", slide=c.S(60))
        t2 = gfx.pill(sub, "mont", c.S(44), BLK, YEL, wght=800)
        sc.layer(t2, cx=W // 2, cy=H // 2 + c.S(40) + t1.height // 2 + c.S(60), t=tc + .5, d=.5, kind="up", slide=c.S(40))
        return sc
    sc.solid("0x000000")
    sc.photo(c.photo, c.psize, (0, 0, W, H), "auto", .3, _move(c), "io")
    # logotipo + faixa vermelha inferior com os dados do prato
    lg = _logo(c, height=c.S(110))
    plate = gfx.rrect(lg.width + c.S(50), lg.height + c.S(26), c.S(26), (16, 14, 14, 205))
    plate.alpha_composite(lg, (c.S(25), c.S(13)))
    lx = c.safe[0] if not land else c.S(70)
    sc.layer(plate, x=lx, y=c.safe[1] - (c.S(120) if c.ori == "p" else 0) + c.S(40 if c.ori == "p" else 0), t=tc + .1, d=.5, kind="down", slide=c.S(80))
    bh = c.S(330 if not land else 250)
    bar = Image.new("RGBA", (W, bh), RED + (255,))
    ImageDraw.Draw(bar).rectangle([0, 0, W, c.S(10)], fill=YEL + (255,))
    by = H - bh - (c.S(250) if c.ori == "p" else 0)
    sc.layer(bar, x=0, y=by, t=tc, d=.45, kind="up", slide=bh)
    dish = (c.texts.get("dish") or "").strip()
    tw = int(W * (.62 if (c.price() and not land) else .9)) if not land else int(W * .6)
    head = text_img(dish or c.caption, "anton", c.S(78 if not land else 70), WHT, upper=bool(dish), maxw=tw, align="left", max_lines=2, lh=1.02, pad=2)
    sub = text_img(c.caption if dish else BRAND["mode"] + " · " + BRAND["days"] + " · " + BRAND["hours"], "mont", c.S(36), YEL,
                   wght=700, maxw=tw, align="left", max_lines=2, pad=2)
    px = c.safe[0] if not land else c.S(70)
    yy = by + c.S(34)
    sc.layer(head, x=px - 2, y=yy, t=tc + .3, d=.6, kind="left", slide=c.S(80))
    sc.layer(sub, x=px - 2, y=yy + head.height + c.S(8), t=tc + .5, d=.6, kind="left", slide=c.S(80))
    if c.price():
        p = c.price().replace("R$", "").strip()
        bd = gfx.starburst(c.S(300), [("R$", "mont", c.S(44)), (p, "anton", c.S(112 if len(p) <= 5 else 84))])
        sc.layer(bd, cx=W - c.S(200) if not land else int(W * .85), cy=by + c.S(30), t=tc + .6, d=.5, kind="pop")
    return sc


BUILDERS = dict(gourmet=gourmet, oferta=oferta, reels=reels, caseira=caseira, propaganda=propaganda)
