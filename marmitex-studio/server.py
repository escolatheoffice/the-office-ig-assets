#!/usr/bin/env python3
"""Miss Marmitex Studio 2.0 — servidor local (Python stdlib + Pillow + NumPy + FFmpeg).
Rodar:  python3 server.py   →  http://localhost:8765
Nenhuma API externa, nenhuma chave: tudo é processamento audiovisual local."""
import io
import json
import mimetypes
import os
import re
import shutil
import threading
import time
import traceback
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from queue import Queue
from urllib.parse import parse_qs, urlparse

from PIL import Image, ImageOps

from engine import build, music
from engine.styles import BRAND, FORMATS, STYLES, SUGGESTIONS

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ.get("STUDIO_DATA", os.path.join(ROOT, "data"))
WEB = os.path.join(ROOT, "web")
D_UP, D_WORK, D_VID, D_CRE, D_BRAND = [os.path.join(DATA, x) for x in ("uploads", "work", "videos", "creations", "brand")]
for d in (D_UP, D_WORK, D_VID, D_CRE, D_BRAND):
    os.makedirs(d, exist_ok=True)

ALLOWED = {"jpg", "jpeg", "png", "webp"}
MAX_UPLOAD = 30 * 1024 * 1024
ID_RE = re.compile(r"^[a-f0-9]{12}$")
DURATIONS = (15, 30, 45, 60)
LOCK = threading.Lock()
JOBS = {}          # job_id -> dict
HOLDERS = {}       # job_id -> {"p": Popen, "cancel": bool}
QUEUE = Queue()


def new_id():
    return uuid.uuid4().hex[:12]


def jread(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def jwrite(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False)
    os.replace(tmp, path)


def clip(s, n=120):
    return str(s or "").strip()[:n]


# ------------------------------------------------------------------ fotos
def save_upload(name, data):
    ext = (name.rsplit(".", 1)[-1] if "." in name else "").lower()
    if ext not in ALLOWED:
        raise ValueError("Formato não aceito. Use JPG, JPEG, PNG ou WEBP.")
    if len(data) > MAX_UPLOAD:
        raise ValueError("Arquivo maior que 30 MB.")
    try:
        im = Image.open(io.BytesIO(data))
        im.verify()
        im = Image.open(io.BytesIO(data))
        w, h = ImageOps.exif_transpose(im).size
    except Exception:
        raise ValueError("Não foi possível ler a imagem.")
    if min(w, h) < 200:
        raise ValueError("Imagem muito pequena (mínimo 200 px).")
    pid = new_id()
    with open(os.path.join(D_UP, f"{pid}.{ext}"), "wb") as f:  # original preservado byte a byte
        f.write(data)
    th = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    th.thumbnail((420, 420))
    th.save(os.path.join(D_UP, f"{pid}_t.jpg"), "JPEG", quality=85)
    return dict(id=pid, name=clip(name, 80), w=w, h=h)


def photo_path(pid):
    if not ID_RE.match(pid or ""):
        return None
    for e in ALLOWED:
        p = os.path.join(D_UP, f"{pid}.{e}")
        if os.path.exists(p):
            return p
    return None


# ------------------------------------------------------------------ criações
def creations():
    out = []
    for f in os.listdir(D_CRE):
        if f.endswith(".json"):
            c = jread(os.path.join(D_CRE, f))
            if c:
                out.append(c)
    out.sort(key=lambda c: c.get("created", 0), reverse=True)
    return out


def storage():
    def size(d):
        t = 0
        for r, _, fs in os.walk(d):
            for f in fs:
                try:
                    t += os.path.getsize(os.path.join(r, f))
                except OSError:
                    pass
        return t
    return dict(videos=size(D_VID), photos=size(D_UP), temp=size(D_WORK), total=size(D_VID) + size(D_UP) + size(D_WORK),
                count=len([c for c in creations() if c.get("status") == "done"]))


def cleanup(force_orphans=False):
    """Remove temporários, falhas e fotos órfãs."""
    for d in os.listdir(D_WORK):
        jid = d
        if jid not in JOBS or JOBS[jid]["status"] in ("done", "error", "canceled"):
            shutil.rmtree(os.path.join(D_WORK, d), ignore_errors=True)
    used = set()
    for c in creations():
        for p in c.get("photos", []):
            used.add(p["id"])
    for f in os.listdir(D_UP):
        pid = f.split(".")[0].replace("_t", "")
        if pid in used:
            continue
        p = os.path.join(D_UP, f)
        if force_orphans or time.time() - os.path.getmtime(p) > 24 * 3600:
            try:
                os.remove(p)
            except OSError:
                pass


def delete_creation(cid):
    if not ID_RE.match(cid):
        return False
    for ext in ("mp4", "jpg"):
        try:
            os.remove(os.path.join(D_VID, f"{cid}.{ext}"))
        except OSError:
            pass
    try:
        os.remove(os.path.join(D_CRE, f"{cid}.json"))
    except OSError:
        pass
    cleanup(force_orphans=True)
    return True


# ------------------------------------------------------------------ renderização em segundo plano
def worker():
    while True:
        jid = QUEUE.get()
        job = JOBS.get(jid)
        if not job or job["status"] == "canceled":
            continue
        holder = HOLDERS[jid]
        cre_path = os.path.join(D_CRE, f"{job['creation']}.json")
        cre = jread(cre_path)
        job["status"], job["message"] = "running", "Preparando fotografias"
        t0 = time.time()
        try:
            spec = dict(photos=[photo_path(p["id"]) for p in cre["photos"]], style=cre["style"], format=cre["format"],
                        duration=cre["duration"], texts=cre["texts"], music=cre["music"], volume=cre["volume"], mute=cre["mute"])
            out = os.path.join(D_VID, f"{cre['id']}.mp4")

            def prog(p):
                job["progress"] = round(min(0.99, p), 4)
                job["message"] = "Compondo cenas e animações" if p < .6 else "Exportando MP4 (H.264 + AAC)"
                job["eta"] = None if p < .03 else round((time.time() - t0) * (1 - p) / p)
            build.render_video(spec, os.path.join(D_WORK, jid), out, D_BRAND, DATA, prog, holder)
            build.make_thumb(out, os.path.join(D_VID, f"{cre['id']}.jpg"))
            cre.update(status="done", size=os.path.getsize(out), seconds=round(time.time() - t0))
            jwrite(cre_path, cre)
            job.update(status="done", progress=1.0, message="Pronto!", eta=0)
        except InterruptedError:
            job.update(status="canceled", message="Cancelado")
            delete_creation(cre["id"])
        except Exception as e:  # erro tratado: mensagem amigável + detalhe técnico
            traceback.print_exc()
            job.update(status="error", message="Não foi possível criar o vídeo.", detail=str(e)[:600])
            cre.update(status="error", error=str(e)[:300])
            jwrite(cre_path, cre)
            try:
                os.remove(os.path.join(D_VID, f"{cre['id']}.mp4"))
            except OSError:
                pass
        finally:
            shutil.rmtree(os.path.join(D_WORK, jid), ignore_errors=True)


def start_jobs(body):
    ids = body.get("photos") or []
    if not (1 <= len(ids) <= 10):
        raise ValueError("Envie de 1 a 10 fotografias.")
    photos = []
    for pid in ids:
        if not photo_path(pid):
            raise ValueError("Uma das fotografias não foi encontrada. Envie novamente.")
        meta = jread(os.path.join(D_UP, f"{pid}.json"), {}) if False else {}
        photos.append(dict(id=pid, name=""))
    styles = body.get("styles") or [body.get("style")]
    for s in styles:
        if s not in STYLES:
            raise ValueError("Estilo inválido.")
    fmt = body.get("format", "9:16")
    dur = int(body.get("duration", 30))
    if fmt not in FORMATS or dur not in DURATIONS:
        raise ValueError("Formato ou duração inválidos.")
    t = body.get("texts") or {}
    texts = {k: clip(t.get(k), 90 if k != "headline" else 70) for k in ("headline", "dish", "price", "promo", "custom")}
    mus = body.get("music") or "auto"
    vol = max(0.0, min(1.0, float(body.get("volume", 0.8))))
    started = []
    group = new_id()
    with LOCK:
        busy = sum(1 for j in JOBS.values() if j["status"] in ("queued", "running"))
        if busy + len(styles) > 6:
            raise ValueError("Já existem vídeos demais na fila. Aguarde terminar.")
        for s in styles:
            cid, jid = new_id(), new_id()
            track = STYLES[s]["track"] if mus == "auto" or mus not in music.TRACKS else mus
            cre = dict(id=cid, group=group, created=time.time(), status="queued", style=s, format=fmt, duration=dur,
                       texts=texts, music=track, volume=vol, mute=bool(body.get("mute")), photos=photos)
            jwrite(os.path.join(D_CRE, f"{cid}.json"), cre)
            JOBS[jid] = dict(id=jid, creation=cid, style=s, status="queued", progress=0.0, message="Na fila", eta=None)
            HOLDERS[jid] = {}
            QUEUE.put(jid)
            started.append(JOBS[jid])
    return started


def cancel_job(jid):
    job, h = JOBS.get(jid), HOLDERS.get(jid)
    if not job or job["status"] in ("done", "error", "canceled"):
        return False
    h["cancel"] = True
    if job["status"] == "queued":
        job.update(status="canceled", message="Cancelado")
        delete_creation(job["creation"])
    elif h.get("p"):
        try:
            h["p"].kill()
        except OSError:
            pass
    return True


# ------------------------------------------------------------------ HTTP
class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "MarmitexStudio/2.0"

    def log_message(self, *a):
        pass

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError):
            pass

    def _json(self, obj, code=200):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def _err(self, msg, code=400):
        self._json(dict(error=msg), code)

    def _body(self, limit=MAX_UPLOAD):
        n = int(self.headers.get("Content-Length") or 0)
        if n > limit:
            raise ValueError("Arquivo muito grande.")
        return self.rfile.read(n)

    def _file(self, path, ctype=None, download_name=None, cache=False):
        if not path or not os.path.isfile(path):
            return self._err("Não encontrado", 404)
        size = os.path.getsize(path)
        ctype = ctype or mimetypes.guess_type(path)[0] or "application/octet-stream"
        start, end, code = 0, size - 1, 200
        rng = self.headers.get("Range")
        if rng:
            m = re.match(r"bytes=(\d*)-(\d*)", rng)
            if m:
                if m.group(1):
                    start = int(m.group(1))
                    end = int(m.group(2)) if m.group(2) else size - 1
                else:
                    start = max(0, size - int(m.group(2)))
                end = min(end, size - 1)
                code = 206
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        if code == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        if download_name:
            self.send_header("Content-Disposition", f'attachment; filename="{download_name}"')
        self.send_header("Cache-Control", "public, max-age=3600" if cache else "no-cache")
        self.end_headers()
        try:
            with open(path, "rb") as f:
                f.seek(start)
                left = end - start + 1
                while left > 0:
                    chunk = f.read(min(1 << 20, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    # ---- GET
    def do_GET(self):
        u = urlparse(self.path)
        p = u.path
        if p == "/api/config":
            return self._json(dict(
                styles=[dict(id=k, label=v["label"], desc=v["desc"], track=v["track"]) for k, v in STYLES.items()],
                formats=[dict(id=k, w=v[0], h=v[1]) for k, v in FORMATS.items()], durations=list(DURATIONS),
                music=[dict(id=k, name=v["name"], mood=v["mood"], bpm=v["bpm"], url=f"/music/{k}.m4a") for k, v in music.TRACKS.items()],
                suggestions=SUGGESTIONS, brand=BRAND, storage=storage(), logo=os.path.exists(os.path.join(D_BRAND, "logo.png")),
                mascot=os.path.exists(os.path.join(D_BRAND, "mascot.png")), v=int(time.time())))
        if p == "/api/creations":
            return self._json(creations())
        if p == "/api/jobs":
            return self._json(list(JOBS.values())[-20:])
        m = re.match(r"^/api/job/([a-f0-9]{12})$", p)
        if m:
            j = JOBS.get(m.group(1))
            return self._json(j) if j else self._err("Não encontrado", 404)
        m = re.match(r"^/photo/([a-f0-9]{12})(_t)?$", p)
        if m:
            return self._file(os.path.join(D_UP, m.group(1) + "_t.jpg") if m.group(2) else photo_path(m.group(1)), cache=True)
        m = re.match(r"^/video/([a-f0-9]{12})\.(mp4|jpg)$", p)
        if m:
            q = parse_qs(u.query)
            name = None
            if m.group(2) == "mp4" and q.get("dl"):
                c = jread(os.path.join(D_CRE, m.group(1) + ".json"), {})
                name = f"miss-marmitex-{c.get('style', 'video')}-{c.get('format', '').replace(':', 'x')}-{c.get('duration', '')}s.mp4"
            return self._file(os.path.join(D_VID, f"{m.group(1)}.{m.group(2)}"), download_name=name)
        m = re.match(r"^/music/(\w+)\.m4a$", p)
        if m and m.group(1) in music.TRACKS:
            return self._file(os.path.join(DATA, "music", m.group(1) + ".m4a"), "audio/mp4", cache=True)
        m = re.match(r"^/brand/(logo|mascot)\.png$", p)
        if m:
            return self._file(os.path.join(D_BRAND, m.group(1) + ".png"))
        # estáticos
        rel = "index.html" if p in ("/", "") else os.path.normpath(p.lstrip("/"))
        full = os.path.abspath(os.path.join(WEB, rel))
        if not full.startswith(WEB + os.sep) and full != WEB:
            return self._err("Não encontrado", 404)
        return self._file(full)

    # ---- PUT / POST
    def do_PUT(self):
        u = urlparse(self.path)
        try:
            if u.path == "/api/upload":
                name = parse_qs(u.query).get("name", ["foto.jpg"])[0]
                return self._json(save_upload(name, self._body()))
            m = re.match(r"^/api/brand/(logo|mascot)$", u.path)
            if m:
                data = self._body()
                im = Image.open(io.BytesIO(data))
                im.load()
                im = ImageOps.exif_transpose(im).convert("RGBA")
                if max(im.size) > 2400:
                    im.thumbnail((2400, 2400), Image.LANCZOS)
                im.save(os.path.join(D_BRAND, m.group(1) + ".png"))
                return self._json(dict(ok=True))
        except ValueError as e:
            return self._err(str(e))
        except Exception:
            return self._err("Imagem inválida.")
        self._err("Não encontrado", 404)

    def do_POST(self):
        p = urlparse(self.path).path
        try:
            if p == "/api/render":
                body = json.loads(self._body(1 << 20) or b"{}")
                return self._json(start_jobs(body))
            m = re.match(r"^/api/job/([a-f0-9]{12})/cancel$", p)
            if m:
                return self._json(dict(ok=cancel_job(m.group(1))))
            if p == "/api/cleanup":
                cleanup(force_orphans=True)
                return self._json(storage())
        except (ValueError, KeyError, TypeError) as e:
            return self._err(str(e) or "Pedido inválido.")
        self._err("Não encontrado", 404)

    def do_DELETE(self):
        p = urlparse(self.path).path
        m = re.match(r"^/api/creation/([a-f0-9]{12})$", p)
        if m:
            return self._json(dict(ok=delete_creation(m.group(1))))
        m = re.match(r"^/api/brand/(logo|mascot)$", p)
        if m:
            try:
                os.remove(os.path.join(D_BRAND, m.group(1) + ".png"))
            except OSError:
                pass
            return self._json(dict(ok=True))
        self._err("Não encontrado", 404)


def main():
    dflt = os.path.join(ROOT, 'brand_default', 'logo.png')
    if os.path.exists(dflt) and not os.path.exists(os.path.join(D_BRAND, 'logo.png')):
        shutil.copy(dflt, os.path.join(D_BRAND, 'logo.png'))
    port = int(os.environ.get("PORT", 8765))
    music.ensure_library(DATA)
    # recupera estado: criações interrompidas viram erro; limpa temporários
    for c in creations():
        if c.get("status") in ("queued", "running"):
            c["status"] = "error"
            c["error"] = "Interrompido (servidor reiniciado)"
            jwrite(os.path.join(D_CRE, c["id"] + ".json"), c)
    cleanup()
    threading.Thread(target=worker, daemon=True).start()
    srv = ThreadingHTTPServer(("0.0.0.0", port), H)
    srv.daemon_threads = True
    print(f"Miss Marmitex Studio 2.0 em http://localhost:{port}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
