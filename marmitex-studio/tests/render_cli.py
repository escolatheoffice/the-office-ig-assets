import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from engine import build, music
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
music.ensure_library(os.path.join(root, "data"))
style, fmt, dur, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
photos = sys.argv[5:]
job = dict(photos=photos, style=style, format=fmt, duration=dur, texts=dict(headline="Hoje é dia de comer bem!", dish="Marmita Executiva", price="25,90", promo="", custom=""), volume=0.8)
t = time.time(); last = [0]
def prog(p):
    if p - last[0] > .1: last[0] = p; print(f"{p:.0%}", end=" ", flush=True)
build.render_video(job, out + ".work", out, os.path.join(root, "data", "brand"), os.path.join(root, "data"), prog, {})
print("ok", round(time.time() - t, 1), "s")
