"""Gráficos 2D (Pillow) usados como camadas de composição: tipografia, selos, fundos, ícones.
Nunca toca nas fotografias: só gera elementos gráficos ao redor delas."""
import math
import os
from functools import lru_cache

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

FONT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "fonts")

YEL = (255, 196, 0)
YEL_L = (255, 224, 102)
RED = (214, 30, 30)
RED_D = (150, 14, 14)
BLK = (16, 14, 14)
WHT = (255, 255, 255)
CREAM = (255, 245, 221)
BROWN = (92, 40, 24)

FILES = {
    "anton": ("Anton-Regular.ttf", None),
    "mont": ("Montserrat.ttf", 700),
    "play": ("Playfair.ttf", 600),
    "playi": ("PlayfairItalic.ttf", 500),
    "hand": ("Caveat.ttf", 700),
}


@lru_cache(maxsize=128)
def F(name, size, wght=None):
    fn, dw = FILES[name]
    f = ImageFont.truetype(os.path.join(FONT_DIR, fn), int(size))
    w = wght or dw
    if w:
        try:
            f.set_variation_by_axes([w])
        except Exception:
            pass
    return f


def _adv(font, text, spacing):
    if not spacing:
        return font.getlength(text)
    return sum(font.getlength(c) + spacing for c in text) - spacing


def wrap(text, font, maxw, spacing=0):
    out = []
    for para in str(text).split("\n"):
        cur = ""
        for w in para.split():
            t = (cur + " " + w).strip()
            if _adv(font, t, spacing) <= maxw or not cur:
                cur = t
            else:
                out.append(cur)
                cur = w
        out.append(cur)
    return [l for l in out if l != ""] or [""]


def text_img(text, font, size, fill=WHT, wght=None, maxw=None, align="left", stroke=0,
             stroke_fill=BLK, shadow=None, spacing=0, lh=1.08, upper=False, pad=None, max_lines=None):
    """Renderiza texto em RGBA transparente. Retorna Image."""
    if upper:
        text = str(text).upper()
    f = F(font, size, wght)
    lines = wrap(text, f, maxw, spacing) if maxw else str(text).split("\n")
    if max_lines and len(lines) > max_lines:
        # reduz a fonte até caber
        s = size
        while len(lines) > max_lines and s > size * 0.55:
            s = int(s * 0.92)
            f = F(font, s, wght)
            lines = wrap(text, f, maxw, spacing)
        size = s
    asc, desc = f.getmetrics()
    line_h = int(size * lh)
    pad = pad if pad is not None else int(size * 0.35) + stroke + (shadow[2] * 2 if shadow else 0)
    widths = [_adv(f, l, spacing) for l in lines]
    w = int(max(widths)) + pad * 2
    h = line_h * (len(lines) - 1) + asc + desc + pad * 2
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    if shadow:
        sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        _draw_lines(sh, lines, f, widths, (0, 0, 0, shadow[3]), align, pad, line_h, spacing, 0, None, shadow[0], shadow[1])
        img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(shadow[2])))
    _draw_lines(img, lines, f, widths, fill, align, pad, line_h, spacing, stroke, stroke_fill, 0, 0)
    return img


def _draw_lines(img, lines, f, widths, fill, align, pad, line_h, spacing, stroke, stroke_fill, ox, oy):
    d = ImageDraw.Draw(img)
    W = img.width
    for i, l in enumerate(lines):
        lw = widths[i]
        x = pad if align == "left" else (W - lw) / 2 if align == "center" else W - pad - lw
        y = pad + i * line_h
        if spacing:
            cx = x
            for ch in l:
                d.text((cx + ox, y + oy), ch, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
                cx += f.getlength(ch) + spacing
        else:
            d.text((x + ox, y + oy), l, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)


def rrect(w, h, r, fill, outline=None, ow=0, ss=3):
    """Retângulo arredondado antialiased."""
    big = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    d.rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], r * ss, fill=fill, outline=outline, width=ow * ss)
    return big.resize((w, h), Image.LANCZOS)


def mask_rr(w, h, r, ss=3):
    big = Image.new("L", (w * ss, h * ss), 0)
    ImageDraw.Draw(big).rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], r * ss, fill=255)
    return big.resize((w, h), Image.LANCZOS)


def pill(text, font, size, fg, bg, padx=None, pady=None, wght=None, spacing=0, outline=None, ow=0, shadow=True):
    t = text_img(text, font, size, fg, wght=wght, spacing=spacing, pad=2)
    padx = padx if padx is not None else int(size * 0.7)
    pady = pady if pady is not None else int(size * 0.32)
    w, h = t.width + padx * 2, t.height + pady * 2
    m = 20 if shadow else 0
    out = Image.new("RGBA", (w + m * 2, h + m * 2), (0, 0, 0, 0))
    if shadow:
        sh = Image.new("RGBA", out.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([m, m + 8, m + w, m + h + 8], h // 2, fill=(0, 0, 0, 110))
        out = Image.alpha_composite(out, sh.filter(ImageFilter.GaussianBlur(10)))
    out.alpha_composite(rrect(w, h, h // 2, bg, outline, ow), (m, m))
    out.alpha_composite(t, (m + padx - 2, m + pady - 2))
    return out


def starburst(d, lines, fill=YEL, ink=RED, edge=BLK, points=18, rot=-8):
    """Selo de preço em estrela. lines = [(texto, fonte, tamanho)] empilhadas."""
    ss = 2
    S = d * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    cx = cy = S / 2
    R, r = S * 0.49, S * 0.41
    pts = []
    for i in range(points * 2):
        a = math.pi * i / points
        rad = R if i % 2 == 0 else r
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    dr.polygon(pts, fill=edge)
    R2, r2 = R * 0.95, r * 0.93
    pts = []
    for i in range(points * 2):
        a = math.pi * i / points
        rad = R2 if i % 2 == 0 else r2
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    dr.polygon(pts, fill=fill)
    img = img.resize((d, d), Image.LANCZOS)
    # texto
    imgs = [text_img(t, fn, sz, ink, pad=2, lh=1.0) for (t, fn, sz) in lines]
    tot = sum(i.height for i in imgs) - 4 * len(imgs)
    y = (d - tot) // 2
    for t in imgs:
        img.alpha_composite(t, ((d - t.width) // 2, y))
        y += t.height - 4
    sh = Image.new("RGBA", (d + 40, d + 40), (0, 0, 0, 0))
    sh.alpha_composite(Image.new("RGBA", (d, d), (0, 0, 0, 0)), (20, 20))
    big = Image.new("RGBA", (d + 40, d + 40), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (d, d), (0, 0, 0, 0))
    shadow.putalpha(img.getchannel("A").point(lambda v: int(v * 0.45)))
    sh2 = Image.new("RGBA", big.size, (0, 0, 0, 0))
    sh2.alpha_composite(shadow, (20, 28))
    sh2 = sh2.filter(ImageFilter.GaussianBlur(9))
    sh2.alpha_composite(img, (20, 20))
    return sh2.rotate(rot, resample=Image.BICUBIC, expand=True)


def vgrad(w, h, top_alpha, bot_alpha, color=(0, 0, 0), start=0.0, end=1.0, power=1.4):
    """Degradê vertical de transparência (para legibilidade de texto)."""
    col = Image.new("L", (1, h))
    px = col.load()
    for y in range(h):
        p = (y / max(1, h - 1) - start) / max(1e-6, end - start)
        p = min(1, max(0, p)) ** power
        px[0, y] = int(255 * (top_alpha + (bot_alpha - top_alpha) * p))
    a = col.resize((w, h))
    img = Image.new("RGBA", (w, h), color + (255,))
    img.putalpha(a)
    return img


def rays(w, h, c1=RED, c2=RED_D, ctr=YEL, n=22, cy=0.42):
    """Fundo de raios (estilo oferta)."""
    ss = 1
    img = Image.new("RGB", (w, h), c1)
    d = ImageDraw.Draw(img)
    cx, cyy = w / 2, h * cy
    R = math.hypot(w, h)
    for i in range(n):
        a0 = 2 * math.pi * i / n
        a1 = a0 + math.pi / n
        d.polygon([(cx, cyy), (cx + R * math.cos(a0), cyy + R * math.sin(a0)),
                   (cx + R * math.cos(a1), cyy + R * math.sin(a1))], fill=c2)
    glow = Image.new("L", (w, h), 0)
    gd = ImageDraw.Draw(glow)
    rr = max(w, h) * 0.55
    gd.ellipse([cx - rr, cyy - rr, cx + rr, cyy + rr], fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(max(w, h) * 0.18)).point(lambda v: int(v * 0.28))
    img.paste(Image.new("RGB", (w, h), ctr), (0, 0), glow)
    return img


def gingham(w, h, cell=64, c=RED, bg=CREAM, strength=0.30):
    img = Image.new("RGB", (w, h), bg)
    over = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    a = int(255 * strength)
    for x in range(0, w, cell * 2):
        d.rectangle([x, 0, x + cell - 1, h], fill=c + (a,))
    for y in range(0, h, cell * 2):
        d.rectangle([0, y, w, y + cell - 1], fill=c + (a,))
    img.paste(over, (0, 0), over)
    vg = Image.new("L", (w, h), 0)
    ImageDraw.Draw(vg).rectangle([0, 0, w, h], fill=0)
    return img


def shadow_card(w, h, r, blur=24, alpha=120, off=14):
    m = blur * 2
    img = Image.new("RGBA", (w + m * 2, h + m * 2), (0, 0, 0, 0))
    ImageDraw.Draw(img).rounded_rectangle([m, m + off, m + w, m + h + off], r, fill=(30, 10, 0, alpha))
    return img.filter(ImageFilter.GaussianBlur(blur)), m


def frame_lines(w, h, inset, color=YEL, width=3, corner=60):
    """Moldura fina com cantos (gourmet)."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([inset, inset, w - inset, h - inset], outline=color + (150,), width=max(1, width // 2))
    L = corner
    for (x, y, sx, sy) in [(inset, inset, 1, 1), (w - inset, inset, -1, 1), (inset, h - inset, 1, -1), (w - inset, h - inset, -1, -1)]:
        d.line([(x, y), (x + sx * L, y)], fill=color + (255,), width=width + 2)
        d.line([(x, y), (x, y + sy * L)], fill=color + (255,), width=width + 2)
    return img


def ticker(period_text, h, font, size, fg, bg, min_w):
    """Faixa para rolagem contínua: retorna (img com 2 períodos, largura do período)."""
    t = text_img(period_text, font, size, fg, pad=0, spacing=2)
    unit = t.width + int(size * 1.4)
    reps = max(1, math.ceil(min_w / unit) + 1)
    per = unit * reps
    img = Image.new("RGBA", (per * 2, h), bg + (255,))
    d = ImageDraw.Draw(img)
    for k in range(reps * 2):
        x = k * unit
        img.alpha_composite(t, (x, (h - t.height) // 2))
        # losango separador
        cx, cy, s = x + t.width + int(size * 0.7), h // 2, int(size * 0.22)
        d.polygon([(cx, cy - s), (cx + s, cy), (cx, cy + s), (cx - s, cy)], fill=YEL if bg != YEL else RED)
    return img, per


def icon(kind, s, color=YEL):
    ss = 4
    S = s * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    lw = max(2, S // 11)
    m = S * 0.12
    if kind == "clock":
        d.ellipse([m, m, S - m, S - m], outline=color, width=lw)
        d.line([(S / 2, S / 2), (S / 2, S * 0.26)], fill=color, width=lw)
        d.line([(S / 2, S / 2), (S * 0.68, S * 0.58)], fill=color, width=lw)
    elif kind == "pin":
        d.ellipse([S * 0.22, S * 0.1, S * 0.78, S * 0.66], outline=color, width=lw)
        d.polygon([(S * 0.3, S * 0.55), (S * 0.7, S * 0.55), (S * 0.5, S * 0.92)], fill=color)
        d.ellipse([S * 0.42, S * 0.3, S * 0.58, S * 0.46], fill=color)
    elif kind == "insta":
        d.rounded_rectangle([m, m, S - m, S - m], S * 0.26, outline=color, width=lw)
        d.ellipse([S * 0.3, S * 0.3, S * 0.7, S * 0.7], outline=color, width=lw)
        d.ellipse([S * 0.68, S * 0.2, S * 0.78, S * 0.3], fill=color)
    elif kind == "phone":
        d.rounded_rectangle([S * 0.27, m * 0.6, S * 0.73, S - m * 0.6], S * 0.1, outline=color, width=lw)
        d.line([(S * 0.42, S * 0.84), (S * 0.58, S * 0.84)], fill=color, width=lw)
    elif kind == "moto":
        d.ellipse([S * 0.04, S * 0.5, S * 0.4, S * 0.86], outline=color, width=lw)
        d.ellipse([S * 0.6, S * 0.5, S * 0.96, S * 0.86], outline=color, width=lw)
        d.line([(S * 0.22, S * 0.68), (S * 0.5, S * 0.4), (S * 0.78, S * 0.68)], fill=color, width=lw)
        d.rectangle([S * 0.36, S * 0.2, S * 0.62, S * 0.4], fill=color)
    return img.resize((s, s), Image.LANCZOS)


def sparkle(s, color=YEL):
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = s / 2
    d.polygon([(c, 0), (c * 1.18, c * 0.82), (s, c), (c * 1.18, c * 1.18), (c, s), (c * 0.82, c * 1.18), (0, c), (c * 0.82, c * 0.82)], fill=color)
    return img


# ------------------------------------------------------------------ marca
def wordmark(h, fg=WHT, accent=YEL):
    """Logotipo de reserva (somente enquanto o logotipo oficial não for enviado)."""
    a = text_img("MISS", "mont", int(h * 0.30), accent, wght=900, spacing=int(h * 0.12), pad=2)
    b = text_img("MARMITEX", "anton", int(h * 0.78), fg, pad=2, spacing=int(h * 0.02))
    w = max(a.width, b.width)
    img = Image.new("RGBA", (w, a.height + b.height - int(h * 0.05)), (0, 0, 0, 0))
    img.alpha_composite(a, ((w - a.width) // 2, 0))
    img.alpha_composite(b, ((w - b.width) // 2, a.height - int(h * 0.05)))
    return img


def logo(brand_dir, height=None, width=None, light_bg=False):
    """Logotipo oficial se existir (apenas redimensionado, sem alterar), senão wordmark."""
    p = os.path.join(brand_dir, "logo.png")
    if os.path.exists(p):
        im = Image.open(p).convert("RGBA")
    else:
        im = wordmark(400, BLK, RED) if light_bg else wordmark(400)
    if width:
        height = int(im.height * width / im.width)
    else:
        width = int(im.width * height / im.height)
    return im.resize((max(1, width), max(1, height)), Image.LANCZOS)


def mascot(brand_dir, height):
    p = os.path.join(brand_dir, "mascot.png")
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert("RGBA")
    return im.resize((int(im.width * height / im.height), height), Image.LANCZOS)
