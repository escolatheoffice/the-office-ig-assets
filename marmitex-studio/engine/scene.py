"""Construtor de cenas FFmpeg: fotografia com movimento de câmera + camadas animadas.
A fotografia é sempre apenas reenquadrada (zoom/pan) — nunca esticada, filtrada ou recolorida."""
import os
import subprocess
import itertools

FPS = 30
_uid = itertools.count()


def ease_expr(p, kind="io"):
    if kind == "lin":
        return p
    if kind == "out":
        return f"(1-pow(1-({p}),3))"
    return f"(0.5-0.5*cos(PI*({p})))"  # in-out suave


class Scene:
    def __init__(self, W, H, frames, tmp, fps=FPS):
        self.W, self.H, self.frames, self.fps, self.tmp = W, H, frames, fps, tmp
        self.dur = frames / fps
        self.inputs, self.f, self.cur = [], [], None
        self.k = 0

    # -------------------------------------------------------------- infra
    def _lbl(self):
        self.k += 1
        return f"s{self.k}"

    def _add_input(self, args):
        self.inputs.append(args)
        return len(self.inputs) - 1

    def _png(self, img):
        p = os.path.join(self.tmp, f"g{next(_uid)}.png")
        img.save(p)
        return p

    def _loop_input(self, path):
        return self._add_input(["-loop", "1", "-framerate", str(self.fps), "-t", f"{self.dur:.4f}", "-i", path])

    # -------------------------------------------------------------- base
    def solid(self, color="0x101010"):
        i = self._add_input(["-f", "lavfi", "-i", f"color=c={color}:s={self.W}x{self.H}:r={self.fps}:d={self.dur:.4f}"])
        lb = self._lbl()
        self.f.append(f"[{i}:v]format=rgb24[{lb}]")
        self.cur = lb

    def image_bg(self, img):
        """Fundo gráfico (PIL Image do tamanho do quadro)."""
        i = self._loop_input(self._png(img.convert("RGB")))
        lb = self._lbl()
        self.f.append(f"[{i}:v]format=rgb24[{lb}]")
        self.cur = lb

    # -------------------------------------------------------------- fotografia
    @staticmethod
    def cover_loss(pw, ph, bw, bh):
        sc = max(bw / pw, bh / ph)
        return 1 - (bw * bh) / (pw * sc * ph * sc)

    def photo(self, src, size, box, mode="auto", thr=0.22, move=None, ease="io", mask=None, bg_dark=0.5):
        """Compõe a foto na caixa box=(x,y,w,h). mode: cover | fit | auto.
        move = dict(z0,z1,x0,x1,y0,y1) com foco 0..1. Retorna modo usado."""
        pw, ph = size
        x, y, bw, bh = [int(v) for v in box]
        bw -= bw % 2
        bh -= bh % 2
        mv = dict(z0=1.0, z1=1.12, x0=.5, x1=.5, y0=.5, y1=.5)
        mv.update(move or {})
        loss = self.cover_loss(pw, ph, bw, bh)
        used = "cover" if (mode == "cover" or (mode == "auto" and loss <= thr)) else "fit"
        S = 2.0
        if used == "cover":
            fw, fh, fx, fy = bw, bh, x, y
        else:
            sc = min(bw / pw, bh / ph)
            fw, fh = int(pw * sc) // 2 * 2, int(ph * sc) // 2 * 2
            fx, fy = x + (bw - fw) // 2, y + (bh - fh) // 2
        iw, ih = int(fw * S) // 2 * 2, int(fh * S) // 2 * 2
        N = self.frames
        p = f"(on/{max(1, N - 1)})"
        e = ease_expr(p, ease)
        z = f"({mv['z0']}+({mv['z1']}-{mv['z0']})*{e})"
        px = f"({mv['x0']}+({mv['x1']}-{mv['x0']})*{e})"
        py = f"({mv['y0']}+({mv['y1']}-{mv['y0']})*{e})"
        inp = self._add_input(["-i", src])

        if used == "fit":
            # fundo complementar: a própria foto ampliada e desfocada (apenas preenchimento de moldura)
            bgl = self._lbl()
            self.f.append(
                f"[{inp}:v]split=2[a{bgl}][b{bgl}]")
            fgsrc, bgsrc = f"b{bgl}", f"a{bgl}"
            bgo = self._lbl()
            self.f.append(
                f"[{bgsrc}]scale={bw // 8 * 2}:{bh // 8 * 2}:force_original_aspect_ratio=increase,crop={bw // 8 * 2}:{bh // 8 * 2},"
                f"gblur=sigma=6,eq=brightness=-{bg_dark * 0.5:.2f},scale={bw}:{bh}:flags=bicubic,format=rgb24[{bgo}]")
            nxt = self._lbl()
            self.f.append(f"[{self.cur}][{bgo}]overlay={x}:{y}:format=auto[{nxt}]")
            self.cur = nxt
            src_lbl = fgsrc
        else:
            src_lbl = f"{inp}:v"

        pz = self._lbl()
        self.f.append(
            f"[{src_lbl}]scale={iw}:{ih}:force_original_aspect_ratio=increase:flags=lanczos,crop={iw}:{ih},"
            f"zoompan=z='{z}':x='(iw-iw/({z}))*{px}':y='(ih-ih/({z}))*{py}':d={N}:s={fw}x{fh}:fps={self.fps},"
            f"format=rgba[{pz}]")
        lbl = pz
        if mask is not None:
            mi = self._loop_input(self._png(mask.convert("L")))
            m2 = self._lbl()
            self.f.append(f"[{mi}:v]scale={fw}:{fh},format=gray[{m2}]")
            out = self._lbl()
            self.f.append(f"[{lbl}][{m2}]alphamerge[{out}]")
            lbl = out
        nxt = self._lbl()
        self.f.append(f"[{self.cur}][{lbl}]overlay={fx}:{fy}:format=auto:shortest=0[{nxt}]")
        self.cur = nxt
        return used

    # -------------------------------------------------------------- camadas
    def layer(self, img, x=None, y=None, cx=None, cy=None, t=0.0, d=0.45, kind="fade", out=None, dout=0.25,
              slide=60, pop_scale=1.0, scroll=None, hold_until=None):
        """Camada gráfica animada.
        kind: fade | up | down | left | right | pop | none. out: tempo de saída (fade)."""
        path = self._png(img)
        i = self._loop_input(path)
        w, h = img.size
        lb = self._lbl()
        chain = f"[{i}:v]format=rgba"
        if kind != "none":
            chain += f",fade=t=in:st={t:.3f}:d={min(d, 0.3) if kind in ('pop',) else d:.3f}:alpha=1"
        if out is not None:
            chain += f",fade=t=out:st={out:.3f}:d={dout:.3f}:alpha=1"
        end_t = (out + dout) if out is not None else 9999
        p = f"clip((t-{t:.3f})/{d:.3f},0,1)"
        ez = f"(1-pow(1-{p},3))"
        if kind == "pop":
            s = f"max(0.02,1+2.70158*pow({p}-1,3)+1.70158*pow({p}-1,2))*{pop_scale}"
            chain += f",scale=w='max(2,trunc(iw*{s}/2)*2)':h='max(2,trunc(ih*{s}/2)*2)':eval=frame"
        chain += f"[{lb}]"
        self.f.append(chain)
        # posição
        if cx is not None:
            X, Y = f"({cx}-overlay_w/2)", f"({cy}-overlay_h/2)"
        else:
            X, Y = f"({x})", f"({y})"
        if kind == "up":
            Y = f"({Y}+(1-{ez})*{slide})"
        elif kind == "down":
            Y = f"({Y}-(1-{ez})*{slide})"
        elif kind == "left":
            X = f"({X}+(1-{ez})*{slide})"
        elif kind == "right":
            X = f"({X}-(1-{ez})*{slide})"
        if scroll:
            X = f"(-mod(t*{scroll[0]},{scroll[1]}))"
        nxt = self._lbl()
        self.f.append(
            f"[{self.cur}][{lb}]overlay=x='{X}':y='{Y}':format=auto:eof_action=pass:enable='between(t,{t:.3f},{end_t:.3f})'[{nxt}]")
        self.cur = nxt

    def raw(self, fil):
        """Filtro simples sobre o fluxo atual, ex.: drawbox."""
        nxt = self._lbl()
        self.f.append(f"[{self.cur}]{fil}[{nxt}]")
        self.cur = nxt

    def sway(self, card, cx, cy, t0, a0, a1, t=0.0, d=0.5, out=None, dout=0.25):
        """Camada com rotação suave (cartão de foto) — gira o cartão inteiro, nunca deforma."""
        path = self._png(card)
        i = self._loop_input(path)
        w, h = card.size
        import math
        diag = int(math.hypot(w, h)) // 2 * 2 + 2
        lb = self._lbl()
        a = f"({a0}+({a1}-{a0})*clip(t/{self.dur:.3f},0,1))*PI/180"
        chain = (f"[{i}:v]format=rgba,fade=t=in:st={t:.3f}:d={d:.3f}:alpha=1")
        if out is not None:
            chain += f",fade=t=out:st={out:.3f}:d={dout:.3f}:alpha=1"
        chain += f",rotate=a='{a}':c=none:ow={diag}:oh={diag}[{lb}]"
        self.f.append(chain)
        nxt = self._lbl()
        self.f.append(f"[{self.cur}][{lb}]overlay=x='{cx}-overlay_w/2':y='{cy}-overlay_h/2':format=auto:eof_action=pass[{nxt}]")
        self.cur = nxt

    # -------------------------------------------------------------- render
    def render(self, out_path, on_progress=None, proc_holder=None):
        fg = ";".join(self.f) + f";[{self.cur}]format=yuv420p[vout]"
        cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-nostats", "-progress", "pipe:1"]
        for a in self.inputs:
            cmd += a
        cmd += ["-filter_complex", fg, "-map", "[vout]", "-frames:v", str(self.frames), "-r", str(self.fps),
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "13", "-pix_fmt", "yuv420p", "-an", out_path]
        return run_ffmpeg(cmd, self.frames, on_progress, proc_holder)


def run_ffmpeg(cmd, total_frames, on_progress=None, proc_holder=None):
    """Executa o ffmpeg lendo o progresso real (frames renderizados)."""
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc_holder is not None:
        proc_holder["p"] = p
    import threading
    err = []
    th = threading.Thread(target=lambda: err.append(p.stderr.read()), daemon=True)
    th.start()
    for line in p.stdout:
        if line.startswith("frame=") and on_progress:
            try:
                on_progress(min(1.0, int(line.split("=")[1]) / max(1, total_frames)))
            except ValueError:
                pass
    p.wait()
    th.join(timeout=2)
    if p.returncode != 0:
        e0 = err[0] if err else ""
        msg = e0[:700] + (" … " + e0[-500:] if len(e0) > 1200 else e0[700:])
        if proc_holder is not None and proc_holder.get("cancel"):
            raise InterruptedError("cancelado")
        raise RuntimeError("ffmpeg falhou: " + msg)
    return True
