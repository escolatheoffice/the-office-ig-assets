# Miss Marmitex Studio 2.0

Editor de vídeos publicitários (não gera nem altera imagens). Python + Pillow + NumPy + FFmpeg; sem APIs externas.

    pip install -r requirements.txt   # requer ffmpeg (libx264, aac) no PATH
    python3 server.py                 # http://localhost:8765

- Fotos: originais salvos byte a byte em `data/uploads`; o vídeo usa só zoom/pan/enquadramento (fundo desfocado quando o formato não coincide; nunca estica).
- 5 estilos, 3 formatos (1080x1920, 1080x1350, 1920x1080), 15/30/45/60 s, MP4 H.264 + AAC.
- Música: 5 trilhas originais sintetizadas por código (`engine/music.py`), livres de direitos; cortes caem na batida.
- Logotipo/mascote oficiais: enviar em "Identidade da marca" (usados sem alteração). Sem upload, usa um texto de reserva.
- Fila de render única (controle de memória), progresso real, cancelamento, limpeza de temporários (`/api/cleanup`).
- Testes: `tests/render_cli.py` (render por CLI) e `tests/e2e.js` (Playwright, celular).
