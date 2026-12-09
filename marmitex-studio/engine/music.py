"""Biblioteca de trilhas ORIGINAIS sintetizadas por código (sem amostras de terceiros):
livres de direitos autorais, uso comercial liberado. Cada trilha tem BPM fixo — os cortes do vídeo caem na batida."""
import os
import subprocess
import wave

import numpy as np

SR = 44100

TRACKS = {
    "dourado": dict(name="Jantar Dourado", mood="Elegante e suave", bpm=78, style="gourmet"),
    "oferta": dict(name="Oferta Quente", mood="Groove forte e comercial", bpm=118, style="oferta"),
    "reels": dict(name="Pique Reels", mood="Batida rápida e moderna", bpm=126, style="reels"),
    "casa": dict(name="Sabor de Casa", mood="Acolhedora e acústica", bpm=92, style="caseira"),
    "chamada": dict(name="Chamada Completa", mood="Brilhante e institucional", bpm=108, style="propaganda"),
}
LEN = 64.0


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def _env(n, a, d, s, r):
    e = np.ones(n)
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    a = min(a, n)
    if a:
        e[:a] = np.linspace(0, 1, a)
    dd = min(d, n - a)
    if dd > 0:
        e[a:a + dd] = np.linspace(1, s, dd)
        e[a + dd:] = s
    r = min(r, n)
    if r:
        e[n - r:] *= np.linspace(1, 0, r)
    return e


def tone(freq, dur, harm=(1, .5, .25, .12), a=.005, d=.25, s=.2, r=.05, vib=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    ph = 2 * np.pi * freq * t
    if vib:
        ph = ph + vib * np.sin(2 * np.pi * 5 * t)
    y = sum(h * np.sin(ph * (i + 1)) for i, h in enumerate(harm))
    return y * _env(n, a, d, s, r) / max(1e-6, sum(harm))


def saw(freq, dur, a=.01, d=.2, s=.6, r=.05, nh=10):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * freq * k * t) / k for k in range(1, nh + 1) if freq * k < 9000)
    return y * _env(n, a, d, s, r) * 0.55


def kick(dur=.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 1.0


def noise(n, seed):
    return np.random.RandomState(seed).uniform(-1, 1, n)


def hat(dur=.06, seed=1, open_=False):
    n = int((dur * (4 if open_ else 1)) * SR)
    x = noise(n, seed)
    x = np.diff(x, prepend=0)
    return x * np.exp(-np.arange(n) / SR * (22 if open_ else 70)) * 0.5


def clap(seed=3):
    n = int(.22 * SR)
    x = noise(n, seed)
    x = np.diff(x, prepend=0)
    t = np.arange(n) / SR
    e = np.exp(-t * 22) + .7 * np.exp(-((t - .012) ** 2) * 9000) + .5 * np.exp(-((t - .024) ** 2) * 9000)
    return x * e * 0.55


def _put(buf, x, at, g=1.0, pan=0.0):
    i = int(at * SR)
    if i >= buf.shape[0]:
        return
    x = x[: buf.shape[0] - i]
    buf[i:i + len(x), 0] += x * g * (1 - max(0, pan))
    buf[i:i + len(x), 1] += x * g * (1 + min(0, pan))


def _echo(buf, delay, fb=.35, mix=.4, taps=4):
    out = buf.copy()
    d = int(delay * SR)
    for k in range(1, taps + 1):
        out[d * k:] += buf[:-d * k] * mix * (fb ** (k - 1))
    return out


# acordes (raiz MIDI + intervalos) por progressão: lista de 4 compassos que se repete
PROG = {
    "dourado": [(57, (0, 3, 7, 10)), (53, (0, 4, 7, 11)), (48, (0, 4, 7, 11)), (55, (0, 4, 7, 10))],
    "oferta": [(57, (0, 3, 7)), (62, (0, 3, 7)), (55, (0, 4, 7)), (60, (0, 4, 7))],
    "reels": [(57, (0, 3, 7)), (53, (0, 4, 7)), (60, (0, 4, 7)), (55, (0, 4, 7))],
    "casa": [(48, (0, 4, 7)), (55, (0, 4, 7)), (57, (0, 3, 7)), (53, (0, 4, 7))],
    "chamada": [(60, (0, 4, 7)), (55, (0, 4, 7)), (57, (0, 3, 7)), (53, (0, 4, 7))],
}


def synth(key):
    bpm = TRACKS[key]["bpm"]
    b = 60.0 / bpm
    bar = 4 * b
    nbars = int(np.ceil(LEN / bar))
    n = int((nbars * bar + 2) * SR)
    buf = np.zeros((n, 2))
    prog = PROG[key]
    for bi in range(nbars):
        t0 = bi * bar
        root, iv = prog[bi % 4]
        chord = [root + 12 + i for i in iv]
        intro = bi < 2  # entrada gradual
        # ---------- camada harmônica
        if key == "dourado":
            for m in chord:
                _put(buf, tone(hz(m), bar * 1.05, (1, .3, .15), a=.6, d=1, s=.8, r=.8, vib=.4), t0, .16, pan=(m % 5 - 2) * .2)
            for k in range(8):
                m = chord[k % len(chord)] + (12 if k % 4 > 1 else 24)
                _put(buf, tone(hz(m), 1.4, (1, .45, .2, .1), a=.004, d=.5, s=0, r=.3), t0 + k * b / 2, .19 if not intro else .11, pan=(k % 3 - 1) * .3)
            _put(buf, tone(hz(root - 12), bar, (1, .4), a=.05, d=.3, s=.7, r=.3), t0, .34)
            if bi >= 2:
                _put(buf, kick(), t0, .32)
                for k in (1, 3):
                    _put(buf, hat(), t0 + k * b + b / 2, .22)
        elif key == "oferta":
            for k in range(4):
                _put(buf, kick(), t0 + k * b, .78)
                _put(buf, hat(seed=k), t0 + k * b + b / 2, .32)
                _put(buf, hat(.05, 9 + k), t0 + k * b + b / 4 * 3, .16)
            for k in (1, 3):
                _put(buf, clap(k), t0 + k * b, .55)
            pat = [0, 0, 12, 0, 7, 0, 10, 12]
            for k, o in enumerate(pat):
                _put(buf, saw(hz(root - 12 + o), b / 2 * .85, d=.1, s=.4), t0 + k * b / 2, .42)
            for k in (0, 1.5, 2.5, 3):
                for m in chord:
                    _put(buf, saw(hz(m), b * .35, d=.08, s=.3, nh=6), t0 + k * b, .1, pan=.2)
        elif key == "reels":
            for k in range(4):
                _put(buf, kick(), t0 + k * b, .85)
                _put(buf, hat(.05, k), t0 + k * b + b / 2, .38)
            for k in range(16):
                _put(buf, hat(.03, 20 + k), t0 + k * b / 4, .1 + .05 * (k % 2))
            for k in (1, 3):
                _put(buf, clap(k + 4), t0 + k * b, .6)
            for k in range(8):
                _put(buf, saw(hz(root - 12 + (0 if k % 4 else 7)), b / 2 * .7, d=.08, s=.3), t0 + k * b / 2, .4 * (0.5 if k % 2 else 1))
            arp = [chord[i % 3] + 12 for i in (0, 1, 2, 1, 0, 2, 1, 2)]
            for k, m in enumerate(arp):
                _put(buf, tone(hz(m), .3, (1, .5, .3, .2), a=.002, d=.15, s=0, r=.05), t0 + k * b / 2, .2, pan=(k % 2 - .5) * .5)
        elif key == "casa":
            for k in range(8):
                m = chord[[0, 1, 2, 1, 0, 2, 1, 2][k]] + (12 if k in (2, 5, 7) else 0)
                _put(buf, tone(hz(m), 1.1, (1, .65, .4, .25, .12), a=.002, d=.35, s=0, r=.1), t0 + k * b / 2, .3, pan=(k % 3 - 1) * .25)
            _put(buf, tone(hz(root - 12), b * 1.7, (1, .5, .2), a=.01, d=.5, s=.1, r=.1), t0, .42)
            _put(buf, tone(hz(root - 5), b * 1.6, (1, .5, .2), a=.01, d=.5, s=.1, r=.1), t0 + 2 * b, .36)
            for k in range(8):
                _put(buf, hat(.05, 40 + k), t0 + k * b / 2 + (b / 4 if k % 2 else 0), .2)
            if bi >= 2:
                _put(buf, kick(.3), t0, .35)
                _put(buf, kick(.3), t0 + 2 * b, .28)
        else:  # chamada
            for m in chord:
                _put(buf, saw(hz(m), bar * 1.0, a=.2, d=1, s=.6, r=.4, nh=5), t0, .06, pan=(m % 5 - 2) * .2)
            for k in range(8):
                m = chord[[0, 1, 2, 1, 2, 1, 0, 1][k]] + 12
                _put(buf, tone(hz(m), .6, (1, .5, .3, .15), a=.003, d=.2, s=.05, r=.1), t0 + k * b / 2, .22)
            _put(buf, tone(hz(root - 12), b * 2, (1, .5), a=.02, d=.4, s=.5, r=.1), t0, .4)
            _put(buf, tone(hz(root - 12), b * 2, (1, .5), a=.02, d=.4, s=.5, r=.1), t0 + 2 * b, .4)
            for k in range(4):
                _put(buf, kick(.3), t0 + k * b, .55)
            for k in (1, 3):
                _put(buf, clap(k + 8), t0 + k * b, .38)
            for k in range(8):
                _put(buf, hat(.04, 60 + k), t0 + k * b / 2 + b / 4, .18)
    buf = _echo(buf, b * .75, .4, .22, 3)
    buf = buf[: int(LEN * SR)]
    pk = np.max(np.abs(buf)) or 1
    return np.clip(buf / pk * 0.9, -1, 1)


def sfx():
    """Efeitos sonoros: whoosh, hit (impacto) e ding final."""
    n = int(.55 * SR)
    t = np.arange(n) / SR
    w = noise(n, 5)
    # varredura de ruído (filtro passa-baixa móvel via média)
    k = 40
    sm = np.convolve(w, np.ones(k) / k, mode="same")
    whoosh = (w * .35 + sm * 1.2) * np.sin(np.pi * np.clip(t / .55, 0, 1)) ** 2 * 0.6
    hit = kick(.5) * .9
    h = hat(.08, 11) * .3
    hit[:len(h)] += h
    d1 = tone(1318.5, 1.6, (1, .35, .12), a=.002, d=.9, s=0, r=.2) * .5
    d2 = tone(1975.5, 1.4, (1, .2), a=.002, d=.7, s=0, r=.2) * .3
    ding = d1.copy()
    ding[:len(d2)] += d2
    return {"whoosh": whoosh, "hit": hit, "ding": ding}


def mix_audio(path_wav, key, total_s, cuts, sfx_kind, volume=0.8, fade_out=2.0):
    """Gera o áudio final: música em loop até total_s + efeitos nos cortes. Grava WAV estéreo."""
    src = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "music", f"{key}.npy")
    music = np.load(src)
    n = int(total_s * SR)
    reps = int(np.ceil(n / len(music)))
    y = np.tile(music, (reps, 1))[:n].copy() * volume
    fi, fo = int(.4 * SR), int(fade_out * SR)
    y[:fi] *= np.linspace(0, 1, fi)[:, None]
    y[-fo:] *= np.linspace(1, 0, fo)[:, None]
    fx = sfx()
    if sfx_kind:
        for c in cuts:
            i = int(c * SR)
            x = fx[sfx_kind][: n - i] if i < n else None
            if x is not None and len(x):
                y[i:i + len(x)] += (x * volume * .45)[:, None]
    ding = fx["ding"]
    i = int(max(0, total_s - 4.2) * SR)
    seg = ding[: n - i]
    y[i:i + len(seg)] += (seg * volume * .5)[:, None]
    y = np.clip(y, -1, 1)
    with wave.open(path_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((y * 32767).astype("<i2").tobytes())


def ensure_library(data_dir):
    d = os.path.join(data_dir, "music")
    os.makedirs(d, exist_ok=True)
    for k in TRACKS:
        npy = os.path.join(d, f"{k}.npy")
        m4a = os.path.join(d, f"{k}.m4a")
        if os.path.exists(npy) and os.path.exists(m4a):
            continue
        y = synth(k)
        np.save(npy, y.astype("float32"))
        w = os.path.join(d, f"{k}.wav")
        with wave.open(w, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes((y * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-c:a", "aac", "-b:a", "128k", m4a], check=True)
        os.remove(w)
