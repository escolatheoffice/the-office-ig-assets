"""Linha de montagem: planejamento de ritmo (batidas), render por cena, transições, áudio e exportação H.264/AAC."""
import os
import shutil
import subprocess

from PIL import Image, ImageCms, ImageOps

from . import music
from .scene import FPS, run_ffmpeg
from .styles import BUILDERS, FORMATS, STYLES, SUGGESTIONS, Ctx

MAX_SIDE = 3200


def prep_photo(src, dst):
    """Cópia de trabalho (orientação EXIF corrigida, sRGB). O arquivo original nunca é modificado.
    Retorna (largura, altura)."""
    im = Image.open(src)
    icc = im.info.get("icc_profile")
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", im.size, (255, 255, 255))
        im = im.convert("RGBA")
        bg.paste(im, mask=im.getchannel("A"))
        im = bg
    im = im.convert("RGB") if icc is None else im.convert("RGB")
    if icc:
        try:
            import io
            srgb = ImageCms.createProfile("sRGB")
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), srgb, outputMode="RGB")
        except Exception:
            pass
    if max(im.size) > MAX_SIDE:
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    im.save(dst, "JPEG", quality=96, subsampling=0)
    return im.size


def plan(style, D, n_photos, bpm):
    """Linha do tempo em quadros. Cortes caem nas batidas da trilha."""
    st = STYLES[style]
    b = 60.0 / bpm
    bf = b * FPS
    total = D * FPS
    intro_s, end_s = st["intro"], st["end"]
    if D <= 15:
        intro_s, end_s = min(intro_s, 1.6 if style != "propaganda" else 2.4), min(end_s, 3.8)
    intro_b = round(intro_s / b) if intro_s > 0 else 0
    intro_f = round(intro_b * bf)
    end_f = round(end_s * FPS)
    mid_b = max(2, round((total - intro_f - end_f) / bf))
    n_info = 0
    if style == "propaganda":
        n_info = 0 if D <= 15 else (1 if D <= 30 else 2)
    tb = st["target"]
    n = max(1, round(mid_b / tb))
    n = max(n, min(n_photos, mid_b // st["min_beats"]))
    n = min(n, mid_b // max(1, st["min_beats"] - 1) or 1)
    n = max(1, n)
    kinds = ["photo"] * n
    for k in range(n_info):  # intercala cartões de informação
        kinds.insert(min(len(kinds), 2 + k * 3), "info")
    m = len(kinds)
    wts = [st["weights"][i % len(st["weights"])] for i in range(m)]
    tw = sum(wts)
    beats, acc, prev = [], 0.0, 0
    for w in wts:
        acc += mid_b * w / tw
        cur = max(prev + 1, round(acc))
        beats.append(cur - prev)
        prev = cur
    # ajusta soma
    diff = mid_b - sum(beats)
    beats[-1] = max(1, beats[-1] + diff)
    cuts = [0]
    scenes = []
    if intro_f:
        scenes.append(dict(kind="intro"))
        cuts.append(intro_f)
    cum = intro_b
    for kd, nb in zip(kinds, beats):
        scenes.append(dict(kind=kd))
        cum += nb
        cuts.append(round(cum * bf))
    scenes.append(dict(kind="end"))
    cuts.append(total)
    # garante fim com pelo menos 2.5s
    while cuts[-1] - cuts[-2] < 2.5 * FPS and len(scenes) > 2:
        # funde último cartão na cena anterior
        scenes.pop(-2)
        cuts.pop(-2)
    pi = ii = 0
    for sc in scenes:
        if sc["kind"] == "photo":
            sc["pi"] = pi % n_photos
            sc["variant"] = pi // n_photos
            sc["idx"] = pi
            pi += 1
        elif sc["kind"] == "info":
            sc["info_i"] = ii
            ii += 1
    trans = st["trans"]
    trf = []
    for i in range(len(scenes) - 1):
        d1, d2 = cuts[i + 1] - cuts[i], cuts[i + 2] - cuts[i + 1]
        t = int(round(st["tr"] * FPS / 2)) * 2
        t = max(2, min(t, int((min(d1, d2) * .5) // 2) * 2))
        trf.append(t)
    for i, sc in enumerate(scenes):
        sc["cut"] = cuts[i]
        sc["cut_end"] = cuts[i + 1]
        sc["trp"] = trf[i - 1] if i > 0 else 0
        sc["trn"] = trf[i] if i < len(trf) else 0
        sc["start"] = cuts[i] - sc["trp"] // 2
        sc["end"] = cuts[i + 1] + sc["trn"] // 2
        sc["xf"] = trans[i % len(trans)]
    return scenes


def captions_for(texts):
    head = (texts.get("headline") or "").strip()
    lst = []
    if head:
        lst.append(head)
    cust = (texts.get("custom") or "").strip()
    if cust:
        lst.append(cust)
    promo = (texts.get("promo") or "").strip()
    for s in SUGGESTIONS:
        if s not in lst:
            lst.append(s)
    return lst


def render_video(job, work_dir, out_path, brand_dir, data_dir, on_progress, holder):
    """job: dict(photos=[caminhos originais], style, format, duration, texts, music, volume, mute)."""
    style = job["style"]
    W, H = FORMATS[job["format"]]
    D = int(job["duration"])
    st = STYLES[style]
    track = job.get("music") or st["track"]
    bpm = music.TRACKS[track if track in music.TRACKS else st["track"]]["bpm"]
    if track not in music.TRACKS:
        track = st["track"]
    os.makedirs(work_dir, exist_ok=True)
    photos = []
    for i, src in enumerate(job["photos"]):
        dst = os.path.join(work_dir, f"photo{i}.jpg")
        size = prep_photo(src, dst)
        photos.append((dst, size))
    scenes = plan(style, D, len(photos), bpm)
    texts = job.get("texts", {})
    caps = captions_for(texts)
    builder = BUILDERS[style]
    total_f = D * FPS
    sum_f = sum(s["end"] - s["start"] for s in scenes)
    final_w = 0.55 * total_f
    done_f = 0
    clips = []
    for i, s in enumerate(scenes):
        if holder.get("cancel"):
            raise InterruptedError("cancelado")
        frames = s["end"] - s["start"]
        c = Ctx(W=W, H=H, frames=frames, tmp=work_dir, brand_dir=brand_dir, style=style, kind=s["kind"],
                idx=s.get("idx", 0), variant=s.get("variant", 0), t_cut=s["trp"] / 2 / FPS, texts=texts,
                info_i=s.get("info_i", 0), t_start=s["cut"] / FPS, total_s=D, beat=60.0 / bpm)
        if s["kind"] == "photo":
            c.photo, c.psize = photos[s["pi"]]
            c.caption = caps[s["idx"] % len(caps)]
        sc = builder(c)
        clip = os.path.join(work_dir, f"scene{i}.mp4")
        base = done_f
        sc.render(clip, lambda p, base=base, frames=frames: on_progress((base + p * frames) / (sum_f + final_w)), holder)
        done_f += frames
        clips.append(clip)
        for f in os.listdir(work_dir):  # libera PNGs temporários da cena
            if f.startswith("g") and f.endswith(".png") or f.startswith("sub_"):
                try:
                    os.remove(os.path.join(work_dir, f))
                except OSError:
                    pass
    # ---- áudio (música + efeitos sincronizados aos cortes)
    cuts_s = [s["cut"] / FPS for s in scenes[1:]]
    wav = os.path.join(work_dir, "mix.wav")
    if job.get("mute"):
        audio_args = ["-f", "lavfi", "-t", str(D), "-i", "anullsrc=r=44100:cl=stereo"]
    else:
        music.mix_audio(wav, track, D, cuts_s, st["sfx"], volume=float(job.get("volume", 0.8)))
        audio_args = ["-i", wav]
    # ---- montagem com transições
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-nostats", "-progress", "pipe:1"]
    for c_ in clips:
        cmd += ["-i", c_]
    cmd += audio_args
    parts = []
    for i in range(len(clips)):
        parts.append(f"[{i}:v]setpts=PTS-STARTPTS,fps={FPS},format=yuv420p[c{i}]")
    cur = "c0"
    for i in range(1, len(clips)):
        prev = scenes[i - 1]
        off = (scenes[i]["cut"] - scenes[i]["trp"] // 2) / FPS
        nxt = f"x{i}"
        parts.append(f"[{cur}][c{i}]xfade=transition={prev['xf']}:duration={scenes[i]['trp'] / FPS:.4f}:offset={off:.4f}[{nxt}]")
        cur = nxt
    parts.append(f"[{cur}]format=yuv420p[v]")
    cmd += ["-filter_complex", ";".join(parts), "-map", "[v]", "-map", f"{len(clips)}:a",
            "-t", str(D), "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-profile:v", "high", "-level", "4.1",
            "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", "60", "-movflags", "+faststart",
            "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-shortest", out_path]
    run_ffmpeg(cmd, total_f, lambda p: on_progress((sum_f + p * final_w) / (sum_f + final_w)), holder)
    shutil.rmtree(work_dir, ignore_errors=True)
    return out_path


def make_thumb(video, jpg, at=2.5):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(at), "-i", video, "-frames:v", "1", "-vf", "scale=360:-2", jpg], check=False)
