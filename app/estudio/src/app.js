(() => {
const $ = id => document.getElementById(id);
const W = 1080, H = 1920, D = 3.4, N = 5, T = D * N, BG = '#060706';
const TIT = "'Unbounded','Arial Black',sans-serif", TXT = "'Figtree',system-ui,sans-serif";
const FOTOS_PADRAO = Array.from({ length: 20 }, (_, i) => `reels-img/${String(i + 1).padStart(2, '0')}.jpg`);
const CAMPOS = ['c1r', 'c1t', 'c1a', 'c2r', 'c2t', 'c2a', 'c3r', 'c3t', 'c3a', 'c4r', 'c4t', 'p1', 'p2', 'p3'];
const GTA = { id: 'gta6', estilo: 'gamer', nome: 'GTA 6', marca: 'SEU CANAL', cor: '#FF3EA5',
  rodape: '@seuperfil • Notícias de GTA 6',
  contexto: 'Página de fã sobre GTA 6 (Grand Theft Auto VI, da Rockstar Games). Conteúdo: notícias, trailers, teorias, curiosidades e comparações. Público: jogadores brasileiros. Tom animado e direto. Não é página oficial: nunca falar como se fosse a Rockstar. Não inventar data de lançamento, preço, recursos do jogo ou vazamentos.',
  fech: { titulo: 'Quer mais de *GTA 6*?', apoio: 'Notícias, teorias e curiosidades', apoio2: 'Página de fã • Não oficial', cta: 'Segue o perfil' },
  sobre: 'Aqui você acompanha tudo sobre GTA 6: notícias, teorias e curiosidades. Página de fã, sem ligação com a Rockstar Games.',
  cta: 'E aí, o que você achou? Comenta aqui 👇',
  tags: '#GTA6 #GTAVI #GrandTheftAuto #RockstarGames #Games #Gamer #PS5 #XboxSeriesX',
  padrao: false, fotos: [] };
const NOVO = { estilo: 'gamer', nome: '', marca: '', cor: '#D4FF1F', rodape: '', contexto: '', fech: { titulo: '', apoio: '', apoio2: '', cta: 'Chama no direct' }, sobre: '', cta: 'Quer saber mais? Comenta QUERO 👇', tags: '', padrao: false, fotos: [] };
const cv = $('cv'), ctx = cv.getContext('2d');
const clamp = x => Math.max(0, Math.min(1, x));
const eo = p => 1 - Math.pow(1 - p, 3);
const eb = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const semEmoji = s => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s{2,}/g, ' ').trim();
const store = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch(e){} } };
const corValida = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#D4FF1F';
function rgb(c){ c = corValida(c); return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
function lum(c){ return rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); }
const rgba = (c, a) => `rgba(${rgb(c).join(',')},${a})`;
function mixBranco(c, k){ return '#' + rgb(c).map(v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join(''); }

// ---------- estado ----------
let db = null, assets = null, sample = null, downloads = null;
let projetos = [GTA], P = GTA, roteiros = [], atual = null, desejado = null;
let ACC = P.cor, CLARO = mixBranco(ACC, .55), ONACC = lum(ACC) > .45 ? BG : '#ffffff';
function aplicarCor(){
  ACC = corValida(P.cor); CLARO = mixBranco(ACC, .55); ONACC = lum(ACC) > .45 ? BG : '#ffffff';
  const r = document.documentElement.style; r.setProperty('--acc', ACC); r.setProperty('--acc-soft', rgba(ACC, .12)); r.setProperty('--on-acc', ONACC);
}

// ---------- fotos ----------
const cache = new Map();
function img(src){ if (!cache.has(src)){ const im = new Image(); im.src = src; cache.set(src, im); } return cache.get(src); }
const pool = () => [...(P.padrao !== false ? FOTOS_PADRAO : []), ...(P.fotos || []).map(id => '/_blob/' + id)];
let sel = [];
function recentes(){ try { return JSON.parse(store.get('est-fotos-rec-' + P.id) || '[]'); } catch(e){ return []; } }
function sortearFotos(){
  const todas = pool(); if (!todas.length){ sel = []; thumbs(); return; }
  const rec = recentes().slice(0, 10), livres = todas.filter(s => !rec.includes(s));
  const base = (livres.length >= N ? livres : todas).slice().sort(() => Math.random() - .5);
  sel = Array.from({ length: N }, (_, i) => base[i % base.length]); thumbs();
}
function trocarUma(k){
  const todas = pool(), op = todas.filter(s => !sel.includes(s));
  const lista = op.length ? op : todas; sel[k] = lista[Math.floor(Math.random() * lista.length)]; thumbs(); irPara(k);
}
function marcarFotosUsadas(){ store.set('est-fotos-rec-' + P.id, JSON.stringify([...new Set([...sel, ...recentes()])].slice(0, 15))); }
function thumbs(){
  const box = $('thumbs'); box.textContent = '';
  sel.forEach((src, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'thumb'; b.title = `Trocar a foto da cena ${k + 1}`;
    const im = document.createElement('img'); im.src = src; im.alt = ''; im.loading = 'lazy';
    const s = document.createElement('span'); s.textContent = `Cena ${k + 1}`;
    b.append(im, s); b.onclick = () => trocarUma(k); box.append(b);
  });
  const n = pool().length;
  $('fotosInfo').textContent = n ? `${n} fotos neste projeto. Toque numa foto para trocar só ela.` : 'Este projeto não tem fotos. Envie fotos em "Editar projeto" ou use o fundo escuro.';
  box.classList.toggle('off', !$('fotos').checked || !n);
}
$('trocar').onclick = sortearFotos;
$('fotos').onchange = thumbs;

// ---------- texto ----------
function sw(s, ls){ let w = 0; for (const ch of s) w += ctx.measureText(ch).width + ls; return s.length ? w - ls : 0; }
function ds(s, x, y, ls){ for (const ch of s){ ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + ls; } return x; }
function wrap(raw, font, ls, maxW){
  ctx.font = font; const toks = []; let em = false;
  String(raw).split('*').forEach(part => { part.split(/(\s+)/).forEach(w => { if (w) toks.push({ t: w, em, sp: /^\s+$/.test(w) }); }); em = !em; });
  const rows = [[]]; let x = 0; const spW = ctx.measureText(' ').width;
  toks.forEach(tk => {
    if (tk.sp){ if (x > 0) x += spW + ls; return; }
    const w = sw(tk.t, ls);
    if (x > 0 && x + w > maxW){ rows.push([]); x = 0; }
    rows[rows.length - 1].push({ ...tk, x }); x += w + ls;
  });
  return rows.filter(r => r.length);
}
function cenas(){
  const v = id => semEmoji($(id).value), f = P.fech || {};
  return [
    { tipo: 'texto', rot: v('c1r'), tit: v('c1t'), ap: v('c1a') },
    { tipo: 'texto', rot: v('c2r'), tit: v('c2t'), ap: v('c2a') },
    { tipo: 'texto', rot: v('c3r'), tit: v('c3t'), ap: v('c3a') },
    { tipo: 'passos', rot: v('c4r'), tit: v('c4t'), passos: [v('p1'), v('p2'), v('p3')] },
    { tipo: 'fech', rot: '', tit: semEmoji(f.titulo) || semEmoji(P.nome), ap: semEmoji(f.apoio), ap2: semEmoji(f.apoio2), cta: semEmoji(f.cta) },
  ];
}
const X0 = 90, CW = 820, TOP = 380, BOT = 1450;
let S = null;
function layout(){
  S = cenas().map(c => {
    let size = c.tipo === 'passos' ? 64 : 82, L;
    for (;;){
      const items = []; let y = 0;
      const tf = `800 ${size}px ${TIT}`, tls = -2 * size / 82, tlh = size * 1.08;
      const rows = wrap(c.tit, tf, tls, CW);
      items.push({ k: 'tit', y, rows, font: tf, ls: tls, lh: tlh, size }); y += rows.length * tlh;
      if (c.tipo === 'passos'){
        y += 52;
        c.passos.forEach((p, i) => {
          const pf = `700 46px ${TXT}`, pr = wrap(p, pf, 0, CW - 104), h = Math.max(76, pr.length * 46 * 1.22 + 6);
          items.push({ k: 'passo', n: i + 1, y, rows: pr, font: pf, lh: 46 * 1.22, h }); y += h + 34;
        });
        y -= 34;
      } else {
        y += 46; items.push({ k: 'bar', y }); y += 10 + 40;
        const big = c.tipo === 'fech', af = `700 ${big ? 56 : 50}px ${TXT}`, alh = (big ? 56 : 50) * 1.25;
        if (c.ap){ const ar = wrap(c.ap, af, 0, CW); items.push({ k: 'ap', y, rows: ar, font: af, lh: alh }); y += ar.length * alh; }
        if (c.tipo === 'fech'){
          if (c.ap2){ y += 14; let s2 = 42; ctx.font = `700 ${s2}px ${TXT}`; while (ctx.measureText(c.ap2).width > CW && s2 > 28){ s2 -= 2; ctx.font = `700 ${s2}px ${TXT}`; }
            items.push({ k: 'ap', y, rows: [[{ t: c.ap2, x: 0 }]], font: `700 ${s2}px ${TXT}`, lh: s2 * 1.25 }); y += s2 * 1.25; }
          if (c.cta){ y += 56; let cs = 46; ctx.font = `800 ${cs}px ${TIT}`; while (sw(c.cta, -1) + 92 > CW && cs > 28){ cs -= 2; ctx.font = `800 ${cs}px ${TIT}`; }
            const cw = sw(c.cta, -1) + 92; items.push({ k: 'cta', y, w: cw, h: cs * 1.2 + 52, text: c.cta, cs }); y += cs * 1.2 + 52; }
        }
      }
      L = { items, h: y };
      if (y <= (BOT - TOP) - 90 || size <= 40) break;
      size -= 2;
    }
    const off = TOP + ((BOT - TOP) - L.h) / 2;
    L.items.forEach(it => it.y += off);
    return { ...c, ...L };
  });
  $('fechTxt').textContent = [P.fech && P.fech.titulo, P.fech && P.fech.apoio, P.fech && P.fech.apoio2, P.fech && P.fech.cta].filter(Boolean).map(s => s.replace(/\*/g, '')).join(' · ') || 'Defina o fechamento em "Editar projeto".';
}
function drawRows(it, color, emColor){
  ctx.font = it.font; ctx.textBaseline = 'top';
  it.rows.forEach((row, r) => row.forEach(tk => { ctx.fillStyle = tk.em ? emColor : color; ds(tk.t, X0 + (it.xo || 0) + tk.x, it.y + r * it.lh + (it.size ? (it.lh - it.size) / 2 : 0), it.ls || 0); }));
}
function usarFotos(){ return $('fotos').checked && sel.length === N; }
function foto(k, lt, alpha){
  const im = img(sel[k]); if (!im.complete || !im.naturalWidth) return;
  const z = 1.02 + .06 * clamp(lt / (D + .3)), r = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z, w = im.naturalWidth * r, h = im.naturalHeight * r;
  ctx.globalAlpha = alpha; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); ctx.globalAlpha = 1;
}
function fundo(idx, lt){
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  if (usarFotos()){
    if (idx > 0 && lt < .3){ foto(idx - 1, lt + D, 1); foto(idx, lt, eo(lt / .3)); } else foto(idx, lt, 1);
    ctx.fillStyle = 'rgba(6,7,6,.66)'; ctx.fillRect(0, 0, W, H);
    let g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(6,7,6,.75)'); g.addColorStop(1, 'rgba(6,7,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
    g = ctx.createLinearGradient(0, 1250, 0, H); g.addColorStop(0, 'rgba(6,7,6,0)'); g.addColorStop(1, 'rgba(6,7,6,.92)'); ctx.fillStyle = g; ctx.fillRect(0, 1250, W, H - 1250);
    g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(6,7,6,.35)'); g.addColorStop(.75, 'rgba(6,7,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (gamer()){
    neon(idx, lt);
  } else {
    ctx.strokeStyle = rgba(ACC, .0225); ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 1; x < W; x += 90){ ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 1; y < H; y += 90){ ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
  }
  const g = ctx.createRadialGradient(910, 170, 0, 910, 170, 550); g.addColorStop(0, rgba(ACC, .16)); g.addColorStop(.65, rgba(ACC, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: (i * 397) % W, y: (i * 241) % 900, r: 1 + (i % 3), a: .25 + (i % 5) / 10 }));
function neon(idx, lt){
  const t = idx * D + lt, hz = 1180;
  let g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#0d0221'); g.addColorStop(.45, '#2a0845'); g.addColorStop(.8, '#6b1b66'); g.addColorStop(1, rgba(ACC, .9));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
  STARS.forEach(s => { ctx.globalAlpha = s.a * (.6 + .4 * Math.sin(t * 2 + s.x)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.r, s.r); }); ctx.globalAlpha = 1;
  const sy = hz - 60 + Math.sin(t * .5) * 6, sr = 300;
  ctx.save(); ctx.beginPath(); ctx.arc(540, sy, sr, Math.PI, 0); ctx.closePath(); ctx.clip();
  g = ctx.createLinearGradient(0, sy - sr, 0, sy); g.addColorStop(0, '#ffd36b'); g.addColorStop(.55, '#ff7b54'); g.addColorStop(1, ACC); ctx.fillStyle = g; ctx.fillRect(240, sy - sr, 600, sr);
  ctx.fillStyle = '#2a0845'; for (let i = 0; i < 7; i++){ const yy = sy - 150 + i * 26 + ((t * 18) % 26), hh = 4 + i * 2.2; ctx.fillRect(240, yy, 600, hh); }
  ctx.restore();
  ctx.save(); ctx.shadowColor = rgba(ACC, .9); ctx.shadowBlur = 60; ctx.fillStyle = rgba(ACC, .2); ctx.beginPath(); ctx.arc(540, sy, sr + 10, Math.PI, 0); ctx.fill(); ctx.restore();
  g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#1a0530'); g.addColorStop(1, '#05010c'); ctx.fillStyle = g; ctx.fillRect(0, hz, W, H - hz);
  ctx.strokeStyle = rgba(ACC, .55); ctx.lineWidth = 3; ctx.beginPath();
  for (let i = -12; i <= 12; i++){ ctx.moveTo(540 + i * 40, hz); ctx.lineTo(540 + i * 260, H); }
  const off = (t * .6) % 1;
  for (let k = 0; k < 14; k++){ const p = (k + off) / 14, y = hz + (H - hz) * p * p; ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  ctx.fillStyle = rgba(ACC, .9); ctx.fillRect(0, hz - 2, W, 4);
  ctx.fillStyle = 'rgba(6,2,14,.48)'; ctx.fillRect(0, 0, W, H);
  g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, 'rgba(6,2,14,.6)'); g.addColorStop(1, 'rgba(6,2,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 600);
}
function marca(){
  const txt = semEmoji(P.marca || P.nome || '').toUpperCase(); if (!txt) return;
  const parts = txt.split(' '), last = parts.length > 1 ? parts.pop() : '', first = parts.join(' ');
  let s = 34; ctx.font = `800 ${s}px ${TIT}`; while (sw(txt, -.5) > 640 && s > 20){ s -= 2; ctx.font = `800 ${s}px ${TIT}`; }
  ctx.textBaseline = 'top'; ctx.fillStyle = last ? '#fff' : ACC; let x = ds(first + (last ? ' ' : ''), 90, 238, -.5); if (last){ ctx.fillStyle = ACC; ds(last, x, 238, -.5); }
}
function render(t){
  t = Math.max(0, Math.min(T, t || 0));
  const idx = Math.min(N - 1, Math.floor(t / D)), lt = t - idx * D;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.textAlign = 'left';
  fundo(idx, lt); marca();
  for (let i = 0; i < N; i++){
    const bx = 90 + i * 74; ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(bx, 300, 64, 8, 4); ctx.fill();
    const f = i < idx ? 1 : i > idx ? 0 : clamp(lt / D); if (f > 0){ ctx.fillStyle = ACC; ctx.beginPath(); ctx.roundRect(bx, 300, 64 * f, 8, 4); ctx.fill(); }
  }
  const sp = eb(clamp(t / .6)), sy = (1 - sp) * 60 - Math.abs(Math.sin(t * 3.2)) * 12, ss = .6 + .4 * sp;
  ctx.save(); ctx.globalAlpha = clamp(t / .3); ctx.translate(921, 271 + sy); ctx.scale(ss, ss);
  ctx.shadowColor = rgba(ACC, .55); ctx.shadowBlur = 22; ctx.strokeStyle = ACC; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(0, 37); ctx.lineTo(0, -35); ctx.moveTo(-31, -5); ctx.lineTo(0, -36); ctx.lineTo(31, -5); ctx.stroke(); ctx.restore();
  const c = S[idx], out = idx === N - 1 ? 0 : clamp((lt - (D - .28)) / .28);
  ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(0, -50 * eo(out));
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = usarFotos() || gamer() ? 24 : 0;
  if (c.rot){
    const p = eo(clamp(lt / .35)); ctx.save(); ctx.globalAlpha *= p; ctx.translate(-40 * (1 - p), 0);
    ctx.fillStyle = ACC; ctx.beginPath(); ctx.roundRect(90, 427, 46, 6, 3); ctx.fill();
    ctx.font = `800 30px ${TXT}`; ctx.textBaseline = 'middle'; ds(c.rot.toUpperCase(), 152, 431, 4); ctx.restore();
  }
  const step = c.tipo === 'passos' ? .32 : .16;
  c.items.forEach((it, k) => {
    const s0 = .12 + k * step, p = clamp((lt - s0) / .45); if (p <= 0) return;
    ctx.save();
    if (it.k === 'bar'){ ctx.fillStyle = ACC; ctx.beginPath(); ctx.roundRect(90, it.y, 120 * eo(p), 10, 5); ctx.fill(); ctx.restore(); return; }
    if (it.k === 'cta'){
      const q = eb(p), sc = p < 1 ? .7 + .3 * q : 1 + .035 * Math.sin((lt - s0 - .45) * 6);
      ctx.globalAlpha *= clamp(p * 2); ctx.translate(90 + it.w / 2, it.y + it.h / 2); ctx.scale(sc, sc);
      ctx.shadowColor = rgba(ACC, .45); ctx.shadowBlur = 44; ctx.fillStyle = ACC; ctx.beginPath(); ctx.roundRect(-it.w / 2, -it.h / 2, it.w, it.h, it.h / 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = ONACC; ctx.font = `800 ${it.cs}px ${TIT}`; ctx.textBaseline = 'middle'; ds(it.text, -it.w / 2 + 46, 2, -1); ctx.restore(); return;
    }
    ctx.globalAlpha *= eo(p); ctx.translate(0, 60 * (1 - eo(p)));
    if (it.k === 'tit') drawRows(it, '#fff', ACC);
    else if (it.k === 'ap') drawRows(it, CLARO, CLARO);
    else if (it.k === 'passo'){
      ctx.save(); ctx.shadowBlur = 0; ctx.fillStyle = ACC; ctx.beginPath(); ctx.arc(128, it.y + 38, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ONACC; ctx.font = `900 40px ${TIT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(it.n), 128, it.y + 40); ctx.restore();
      drawRows({ ...it, xo: 104, y: it.y + 6 }, CLARO, CLARO);
    }
    ctx.restore();
  });
  ctx.restore();
  const rod = semEmoji(P.rodape);
  if (rod){
    const lg = ctx.createLinearGradient(90, 0, 990, 0); lg.addColorStop(0, ACC); lg.addColorStop(1, rgba(ACC, 0));
    ctx.fillStyle = lg; ctx.fillRect(90, 1468, 900, 3);
    let s = 38; ctx.font = `800 ${s}px ${TXT}`; while (sw(rod, .3) > 900 && s > 24){ s -= 2; ctx.font = `800 ${s}px ${TXT}`; }
    ctx.fillStyle = ACC; ctx.textBaseline = 'top'; ds(rod, 90, 1493, .3);
  }
  const fo = clamp((t - (T - .35)) / .35); if (fo > 0){ ctx.globalAlpha = fo; ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// ---------- previa ----------
let playing = true, t0 = performance.now(), paused = 0, recording = null;
const cur = () => playing ? ((performance.now() - t0) / 1000) % T : paused;
for (let i = 0; i < N; i++){ const b = document.createElement('button'); b.type = 'button'; b.textContent = `Cena ${i + 1}`; b.onclick = () => irPara(i); $('jump').append(b); }
function irPara(k){ setPlay(false); paused = k * D + D - .45; $('seek').value = paused; }
function loop(){
  if (!recording && S){ const t = cur(); render(t); if (playing) $('seek').value = t; $('time').textContent = `${t.toFixed(1)} / ${T}s`;
    const idx = Math.min(N - 1, Math.floor(t / D)); [...$('jump').children].forEach((b, i) => b.classList.toggle('on', i === idx)); }
  requestAnimationFrame(loop);
}
function setPlay(v){
  if (v === playing) return;
  if (!v){ paused = cur(); playing = false; $('play').textContent = '▶'; $('play').setAttribute('aria-label', 'Reproduzir'); }
  else { t0 = performance.now() - paused * 1000; playing = true; $('play').textContent = '❚❚'; $('play').setAttribute('aria-label', 'Pausar'); }
}
$('play').onclick = () => setPlay(!playing);
$('seek').oninput = () => { setPlay(false); paused = parseFloat($('seek').value); };

// ---------- roteiros ----------
function legenda(pergunta, emoji, p1, p2){
  return [`${pergunta.replace(/\*/g, '').replace(/\?*$/, '?')} ${emoji || '👇'}`, p1, p2, P.sobre, P.cta].filter(s => s && String(s).trim()).join('\n\n');
}
function preencher(campos, leg, tags, id){
  CAMPOS.forEach(k => { $(k).value = campos[k] || ''; });
  $('leg').value = leg || ''; $('tags').value = tags != null ? tags : (P.tags || '');
  atual = id || null; marcarChips(); layout(); rascunho(); contar(); setPlay(true); t0 = performance.now();
}
function chip(id, nome, fn, box){
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.id = id; b.textContent = nome; b.onclick = fn; box.append(b);
}
function marcarChips(){ document.querySelectorAll('#lista .chip, #meus .chip').forEach(b => b.classList.toggle('on', b.dataset.id === atual)); }
function listarRoteiros(){
  $('lista').textContent = ''; $('meus').textContent = '';
  const meus = roteiros.filter(r => r.projeto === P.id);
  if (meus.length){ const t = document.createElement('p'); t.className = 'tit'; t.textContent = 'Salvos neste projeto'; $('meus').append(t);
    meus.forEach(r => chip(r.id, r.nome, () => preencher(r.campos, r.legenda, r.tags, r.id), $('meus'))); }
  $('semRoteiros').hidden = !!meus.length;
  $('aleatorio').hidden = !meus.length;
  marcarChips();
}
$('aleatorio').onclick = () => {
  const ops = [...roteiros.filter(r => r.projeto === P.id).map(r => () => preencher(r.campos, r.legenda, r.tags, r.id))];
  if (ops.length) ops[Math.floor(Math.random() * ops.length)]();
};
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => modo(b.dataset.m));
function modo(m){
  document.querySelectorAll('.seg button').forEach(x => { x.classList.toggle('on', x.dataset.m === m); x.setAttribute('aria-selected', x.dataset.m === m); });
  $('iabox').hidden = m !== 'ia'; $('prontos').hidden = m !== 'prontos';
}
function rascunho(){ const o = { atual, leg: $('leg').value, tags: $('tags').value }; CAMPOS.forEach(k => o[k] = $(k).value); store.set('est-rasc-' + P.id, JSON.stringify(o)); }
function contar(){ const n = ($('leg').value + '\n\n' + $('tags').value).length; $('cnt').textContent = `${n}/2200`; $('cnt').style.color = n > 2200 ? 'var(--danger)' : ''; }
[...CAMPOS, 'leg', 'tags'].forEach(k => $(k).addEventListener('input', () => { if (CAMPOS.includes(k)){ atual = null; marcarChips(); if (!recording) layout(); } rascunho(); contar(); }));
const ROT = {
  gamer: ['Cena 1 · Gancho', 'Cena 2 · A informação', 'Cena 3 · Contexto / por que importa', 'Cena 4 · 3 pontos', 'Cena 5 · Fechamento do projeto'],
  negocio: ['Cena 1 · Gancho (pergunta)', 'Cena 2 · O problema', 'Cena 3 · Por que acontece', 'Cena 4 · Solução em 3 passos', 'Cena 5 · Fechamento do projeto'] };
const gamer = () => (P.estilo || 'gamer') === 'gamer';
function rotulos(){ ROT[gamer() ? 'gamer' : 'negocio'].forEach((t, i) => { const el = $('sc' + (i + 1)); if (el) el.textContent = t; }); $('formatos').hidden = !gamer(); }
function vazio(){
  if (gamer()) return { c1r: 'GTA 6', c1t: 'Escreva aqui o *gancho*', c1a: 'Ou peça para a IA escrever', c2r: 'NOTÍCIA', c2t: 'A informação *principal*', c2a: 'Em uma frase curta',
    c3r: 'O QUE MUDA', c3t: 'Por que isso importa', c3a: 'Uma ou duas frases simples.', c4r: 'FIQUE DE OLHO', c4t: '*3 pontos* para observar', p1: 'Primeiro ponto', p2: 'Segundo ponto', p3: 'Terceiro ponto' };
  const c = {}; CAMPOS.forEach(k => c[k] = '');
  Object.assign(c, { c1r: 'PARA VOCÊ', c1t: 'Escreva aqui a *pergunta* do gancho', c1a: 'Ou peça para a IA escrever', c2r: 'O PROBLEMA', c2t: 'O erro *mais comum*', c2a: 'Em uma frase curta',
    c3r: 'POR QUE ACONTECE', c3t: 'Explique de forma simples', c3a: 'Uma ou duas frases, sem jargão.', c4r: 'FAÇA HOJE', c4t: 'A solução em *3 passos*', p1: 'Primeiro passo', p2: 'Segundo passo', p3: 'Terceiro passo' });
  return c;
}

// ---------- copiar ----------
function textoCenas(){
  const c = cenas(), t = s => String(s || '').replace(/\*/g, '');
  return [`Cena 1 (gancho)\n${c[0].rot}\n${t(c[0].tit)}\n${c[0].ap}`, `Cena 2 (o problema)\n${c[1].rot}\n${t(c[1].tit)}\n${c[1].ap}`, `Cena 3 (por que acontece)\n${c[2].rot}\n${t(c[2].tit)}\n${c[2].ap}`,
    `Cena 4 (solução)\n${c[3].rot}\n${t(c[3].tit)}\n1. ${c[3].passos[0]}\n2. ${c[3].passos[1]}\n3. ${c[3].passos[2]}`, `Cena 5 (fechamento)\n${[t(c[4].tit), c[4].ap, c[4].ap2, c[4].cta].filter(Boolean).join('\n')}`].join('\n\n');
}
const tudo = () => [$('leg').value.trim(), $('tags').value.trim()].filter(Boolean).join('\n\n');
document.querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => {
  const k = b.dataset.cp, txt = k === 'tudo' ? tudo() : k === 'leg' ? $('leg').value.trim() : k === 'tags' ? $('tags').value.trim() : textoCenas();
  const orig = b.dataset.label || (b.dataset.label = b.textContent);
  try { await navigator.clipboard.writeText(txt); b.textContent = 'Copiado!'; b.classList.add('ok'); }
  catch(e){ const el = k === 'tags' ? $('tags') : $('leg'); el.focus(); el.select(); b.textContent = 'Selecionado: copie com Ctrl+C'; }
  setTimeout(() => { b.textContent = orig; b.classList.remove('ok'); }, 1600);
});

// ---------- projetos ----------
function preencherSelect(){
  const s = $('projeto'); s.textContent = '';
  projetos.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.nome || 'Sem nome'; s.append(o); });
  s.value = P.id;
}
function trocarProjeto(id){
  P = projetos.find(p => p.id === id) || projetos[0]; store.set('est-projeto', P.id);
  aplicarCor(); rotulos(); $('projNome').textContent = P.nome || 'Projeto'; preencherSelect(); listarRoteiros(); sortearFotos();
  $('fotos').checked = pool().length > 0; novas = new Set(); galeria();
  let r = null; try { r = JSON.parse(store.get('est-rasc-' + P.id) || 'null'); } catch(e){}
  if (r && r.c1t){ const c = {}; CAMPOS.forEach(k => c[k] = r[k]); preencher(c, r.leg, r.tags, r.atual); }
  else { preencher(vazio(), legenda('Escreva aqui a pergunta do gancho', '👇', '', ''), P.tags, null); modo('ia'); }
}
$('projeto').onchange = () => { desejado = null; trocarProjeto($('projeto').value); };

// painel de edicao
let editando = null, fotosEdit = [];
const F = ['nome', 'marca', 'rodape', 'ctx', 'ft', 'fa', 'fa2', 'fc', 'sobre', 'cta', 'tags'];
function abrir(p, novo){
  editando = novo ? null : p.id; const d = novo ? NOVO : p;
  $('pTitulo').textContent = novo ? 'Novo projeto' : 'Editar projeto';
  $('f_nome').value = d.nome || ''; $('f_marca').value = d.marca || ''; $('f_rodape').value = d.rodape || ''; $('f_ctx').value = d.contexto || '';
  $('f_ft').value = d.fech.titulo || ''; $('f_fa').value = d.fech.apoio || ''; $('f_fa2').value = d.fech.apoio2 || ''; $('f_fc').value = d.fech.cta || '';
  $('f_sobre').value = d.sobre || ''; $('f_cta').value = d.cta || ''; $('f_tags').value = d.tags || '';
  $('f_estilo').value = d.estilo || 'gamer';
  $('f_cor').value = corValida(d.cor); $('f_corTxt').value = corValida(d.cor); $('f_padrao').checked = d.padrao !== false;
  fotosEdit = [...(d.fotos || [])];
  $('f_del').hidden = novo || p.id === 'gta6'; $('f_msg').textContent = '';
  $('drawer').hidden = false; $('drawer').firstElementChild.scrollTop = 0; $('f_nome').focus({ preventScroll: true });
}
function fechar(){ $('drawer').hidden = true; }
$('novoProj').onclick = () => abrir(null, true);
$('editarProj').onclick = () => abrir(P, false);
$('f_cancel').onclick = fechar;
$('drawer').addEventListener('click', e => { if (e.target === $('drawer')) fechar(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('drawer').hidden) fechar(); });
$('f_cor').oninput = () => { $('f_corTxt').value = $('f_cor').value.toUpperCase(); };
$('f_corTxt').oninput = () => { if (/^#[0-9a-f]{6}$/i.test($('f_corTxt').value)) $('f_cor').value = $('f_corTxt').value; };
async function vertical(file){
  const bmp = await createImageBitmap(file), c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d'), r = Math.max(1080 / bmp.width, 1920 / bmp.height), w = bmp.width * r, h = bmp.height * r;
  g.drawImage(bmp, (1080 - w) / 2, (1920 - h) / 2, w, h);
  return new Promise(res => c.toBlob(res, 'image/jpeg', .84));
}
// ---------- enviar imagens (passo 2) ----------
const semId = p => { const o = { ...p }; delete o.id; return o; };
async function guardarProjeto(){
  const i = projetos.findIndex(p => p.id === P.id); if (i >= 0) projetos[i] = P;
  if (db) await db.collection('projetos').doc(P.id).set({ ...semId(P), em: Date.now() });
}
let novas = new Set();
function galeria(){
  const box = $('gal'); box.textContent = ''; const ids = P.fotos || [];
  $('galN').textContent = ids.length ? `${ids.length} ${ids.length === 1 ? 'imagem' : 'imagens'} neste projeto` : '';
  $('galDica').hidden = !ids.length;
  ids.forEach(id => {
    const d = document.createElement('div'); d.className = 'gi' + (novas.has(id) ? ' nova' : '');
    const u = document.createElement('button'); u.type = 'button'; u.className = 'use'; u.title = 'Usar na cena da prévia';
    const im = document.createElement('img'); im.src = '/_blob/' + id; im.alt = 'Imagem do projeto'; im.loading = 'lazy'; u.append(im);
    u.onclick = () => { const k = Math.min(N - 1, Math.floor(cur() / D)); if (!$('fotos').checked){ $('fotos').checked = true; } if (sel.length !== N) sortearFotos(); sel[k] = '/_blob/' + id; thumbs(); irPara(k); $('upmsg').textContent = `Imagem colocada na cena ${k + 1}.`; };
    const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Remover imagem do projeto');
    x.onclick = async () => {
      if (!x.classList.contains('sure')){ x.classList.add('sure'); x.textContent = 'Remover?'; setTimeout(() => { x.classList.remove('sure'); x.textContent = '×'; }, 2500); return; }
      P.fotos = (P.fotos || []).filter(f => f !== id); sel = sel.map(s => s === '/_blob/' + id ? null : s); if (sel.some(s => !s)) sortearFotos();
      try { await guardarProjeto(); if (assets) assets.delete(id).catch(() => {}); $('upmsg').textContent = 'Imagem removida.'; }
      catch(e){ $('upmsg').textContent = 'Não consegui remover agora.'; }
      galeria(); thumbs();
    };
    d.append(u, x); box.append(d);
  });
}
function podeEnviar(){
  $('drop').classList.toggle('off', !assets);
  if (!assets) $('upmsg').textContent = 'Envio de imagens disponível só para quem pode editar esta página, com ela aberta no claude.ai.';
}
async function enviar(lista){
  const files = [...lista].filter(f => /^image\/(jpeg|png|webp)$/.test(f.type));
  if (!assets){ podeEnviar(); return; }
  if (!files.length){ $('upmsg').textContent = 'Nenhuma imagem JPG, PNG ou WebP encontrada.'; return; }
  const lote = files.slice(0, 20), feitas = []; let erro = '';
  $('upbar').hidden = false; $('drop').classList.add('off');
  for (const [i, f] of lote.entries()){
    $('upmsg').textContent = `Enviando ${i + 1} de ${lote.length}…`; $('upbar').firstElementChild.style.width = (i / lote.length * 100) + '%';
    try { const b = await vertical(f); const r = await assets.upload(b, { type: 'image/jpeg' }); feitas.push(r.id); }
    catch(err){ erro = err && err.code === 'quota_exceeded' ? 'O espaço de arquivos está cheio.' : 'Alguma imagem não pôde ser enviada (arquivo grande demais ou formato não suportado).'; if (err && err.code === 'quota_exceeded') break; }
  }
  $('upbar').firstElementChild.style.width = '100%'; setTimeout(() => { $('upbar').hidden = true; }, 600); $('drop').classList.remove('off');
  if (feitas.length){
    P.fotos = [...feitas, ...(P.fotos || [])].slice(0, 80); feitas.forEach(id => novas.add(id));
    try { await guardarProjeto(); } catch(e){ erro = 'As imagens foram enviadas, mas não consegui salvar no projeto. Tente de novo.'; }
    $('fotos').checked = true;
    const novasSrc = feitas.map(id => '/_blob/' + id); sel = Array.from({ length: N }, (_, k) => novasSrc[k] || sel[k]).filter(Boolean); if (sel.length !== N) sortearFotos();
    thumbs(); galeria();
  }
  $('upmsg').textContent = (feitas.length ? `${feitas.length} ${feitas.length === 1 ? 'imagem enviada' : 'imagens enviadas'} e já usadas na prévia.` + (lote.length < files.length ? ' Só as 20 primeiras foram enviadas.' : '') : '') + (erro ? ' ' + erro : '');
}
$('arquivo').onchange = e => { enviar(e.target.files); e.target.value = ''; };
['dragenter', 'dragover'].forEach(ev => $('drop').addEventListener(ev, e => { e.preventDefault(); $('drop').classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => $('drop').addEventListener(ev, e => { e.preventDefault(); $('drop').classList.remove('over'); }));
$('drop').addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files) enviar(e.dataTransfer.files); });
document.addEventListener('paste', e => {
  if (!$('drawer').hidden) return; const t = e.target; if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) return;
  const files = [...(e.clipboardData ? e.clipboardData.files : [])]; if (files.length){ e.preventDefault(); enviar(files); }
});
$('f_save').onclick = async () => {
  const nome = $('f_nome').value.trim(); if (!nome){ $('f_msg').textContent = 'Dê um nome ao projeto.'; $('f_nome').focus(); return; }
  const dados = { estilo: $('f_estilo').value === 'negocio' ? 'negocio' : 'gamer', nome: nome.slice(0, 60), marca: $('f_marca').value.trim().slice(0, 40) || nome.slice(0, 40), rodape: $('f_rodape').value.trim().slice(0, 80),
    cor: corValida($('f_corTxt').value), contexto: $('f_ctx').value.trim().slice(0, 1500),
    fech: { titulo: $('f_ft').value.trim().slice(0, 80), apoio: $('f_fa').value.trim().slice(0, 60), apoio2: $('f_fa2').value.trim().slice(0, 70), cta: $('f_fc').value.trim().slice(0, 30) },
    sobre: $('f_sobre').value.trim().slice(0, 600), cta: $('f_cta').value.trim().slice(0, 140), tags: $('f_tags').value.trim().slice(0, 400),
    padrao: $('f_padrao').checked, fotos: fotosEdit.slice(0, 60), em: Date.now() };
  if (!db){ // sem banco: vale so nesta sessao
    const id = editando || 'local-' + Date.now(); const i = projetos.findIndex(p => p.id === id);
    if (i >= 0) projetos[i] = { ...projetos[i], ...dados }; else projetos.push({ id, ...dados });
    fechar(); trocarProjeto(id); return;
  }
  $('f_save').disabled = true;
  try {
    let id = editando;
    if (id) await db.collection('projetos').doc(id).set(dados); else id = (await db.collection('projetos').add(dados)).id;
    const i = projetos.findIndex(p => p.id === id); if (i >= 0) projetos[i] = { id, ...dados }; else projetos.push({ id, ...dados });
    fechar(); trocarProjeto(id);
  } catch(e){ $('f_msg').textContent = 'Não foi possível salvar. Só quem pode editar esta página salva projetos.'; }
  $('f_save').disabled = false;
};
$('f_del').onclick = async () => {
  const b = $('f_del'); if (!b.dataset.sure){ b.dataset.sure = '1'; b.textContent = 'Clique de novo para excluir'; return; }
  delete b.dataset.sure; b.textContent = 'Excluir projeto';
  if (db && editando){ try { await db.collection('projetos').doc(editando).delete(); } catch(e){ $('f_msg').textContent = 'Não foi possível excluir.'; return; } }
  projetos = projetos.filter(p => p.id !== editando); fechar(); trocarProjeto(projetos[0].id);
};

// ---------- banco, IA, downloads ----------
function semIA(){ $('ia').disabled = true; $('iamsg').textContent = 'Escrever com IA só funciona com a página aberta no claude.ai. Você pode editar os textos das cenas à mão.'; }
const valido = p => p && typeof p.nome === 'string' && p.fech && typeof p.fech === 'object';
if (window.claude && window.claude.use){
  window.claude.use('sample').then(s => { sample = s; if (!s) semIA(); }).catch(semIA);
  window.claude.use('downloads').then(d => { downloads = d; }).catch(() => {});
  window.claude.use('assets').then(a => { assets = a; podeEnviar(); }).catch(podeEnviar);
  window.claude.use('db').then(d => {
    db = d; if (!d) return;
    d.collection('projetos').onSnapshot(snap => {
      const lista = snap.docs.map(x => ({ id: x.id, ...x.data() })).filter(valido).sort((a, b) => (a.id === 'gta6' ? -1 : b.id === 'gta6' ? 1 : (a.nome || '').localeCompare(b.nome || '')));
      if (!lista.find(p => p.id === 'gta6')) lista.unshift(GTA);
      projetos = lista; const alvo = projetos.find(p => p.id === P.id) || projetos[0];
      if (desejado && P.id !== desejado && projetos.find(p => p.id === desejado) && !recording){ const d = desejado; desejado = null; trocarProjeto(d); return; }
      if (!recording && $('drawer').hidden){ P = alvo; aplicarCor(); layout(); galeria(); }
      preencherSelect();
    }, () => {});
    d.collection('roteiros').onSnapshot(snap => {
      roteiros = snap.docs.map(x => ({ id: 'r-' + x.id, ...x.data() })).filter(r => r && r.campos && typeof r.nome === 'string').sort((a, b) => (b.em || 0) - (a.em || 0)).slice(0, 200);
      listarRoteiros();
    }, () => {});
  }).catch(() => {});
} else semIA();

$('salvar').onclick = async () => {
  if (!db){ $('salvomsg').textContent = 'Salvar roteiros só funciona com a página aberta no claude.ai.'; return; }
  const nome = (semEmoji($('tema').value) || $('c2t').value.replace(/\*/g, '') || 'Roteiro').slice(0, 60);
  const campos = {}; CAMPOS.forEach(k => campos[k] = $(k).value.slice(0, 200));
  try { const ref = await db.collection('roteiros').add({ projeto: P.id, nome, campos, legenda: $('leg').value.slice(0, 2200), tags: $('tags').value.slice(0, 400), em: Date.now() });
    atual = 'r-' + ref.id; $('salvomsg').textContent = `Salvo em "${P.nome}": ${nome}`; }
  catch(e){ $('salvomsg').textContent = e && e.code === 'quota_exceeded' ? 'O banco de dados está cheio.' : 'Não consegui salvar agora.'; }
};

const FORMATOS = { noticia: 'Notícia: explique uma novidade de forma clara e empolgante.', teoria: 'Teoria: apresente uma teoria dos fãs, deixando claro que é teoria.',
  curiosidade: 'Curiosidade: mostre detalhes que pouca gente percebeu.', top3: 'Top 3: liste os 3 pontos mais importantes sobre o tema.',
  comparacao: 'Comparação: compare com o jogo anterior (GTA 5) ou com outro jogo, com base no que foi informado.', enquete: 'Opinião: provoque o público a escolher um lado e comentar.' };
let formato = 'noticia';
document.querySelectorAll('#formatos .chip').forEach(b => b.onclick = () => { formato = b.dataset.f; document.querySelectorAll('#formatos .chip').forEach(x => x.classList.toggle('on', x === b)); });
const PROMPT_GAMER = tema => `Você escreve roteiros de Reels de 5 cenas para a página de fã "${P.nome}".
Sobre a página: ${P.contexto || 'página de fã de games'}.
Formato: ${FORMATOS[formato]}
Tema e informações fornecidas pelo usuário: ${tema}

IMPORTANTE: você não conhece as notícias mais recentes. Use SOMENTE os fatos que estão no tema acima. Não invente datas, preços, nomes de personagens, locais, recursos do jogo, números ou vazamentos. O que não estiver confirmado no tema, apresente como teoria, rumor ou pergunta. Nunca fale como se a página fosse oficial ou fosse a Rockstar.

Escreva as cenas 1 a 4 (a cena 5 é o fechamento fixo):
1. Gancho forte: pergunta ou frase de impacto (máx. 60 caracteres) + apoio curto (máx. 40).
2. A informação principal (máx. 45) + apoio (máx. 50).
3. Contexto ou por que isso importa: frase (máx. 45) + explicação (máx. 90).
4. Título (máx. 40) + exatamente 3 pontos curtos (máx. 55 caracteres cada).
Rótulos curtos em maiúsculas por cena (ex.: GTA 6, NOTÍCIA, TEORIA, O QUE MUDA, FIQUE DE OLHO).
Marque entre *asteriscos* 1 a 3 palavras de destaque em cada título.
Regras: português do Brasil, tom animado e direto, frases curtas, NÃO use emoji nas cenas.
Escreva também 2 parágrafos curtos para a legenda (p1 resume a informação; p2 puxa conversa com uma pergunta para os comentários) e 1 emoji que combine com o gancho.

Responda só com JSON: {"c1":{"rotulo":"","titulo":"","apoio":""},"c2":{"rotulo":"","titulo":"","apoio":""},"c3":{"rotulo":"","titulo":"","apoio":""},"c4":{"rotulo":"","titulo":"","passos":["","",""]},"p1":"","p2":"","emoji":""}`;
const PROMPT = tema => gamer() ? PROMPT_GAMER(tema) : PROMPT_NEGOCIO(tema);
const PROMPT_NEGOCIO = tema => `Você escreve roteiros de Reels de 5 cenas para o negócio "${P.nome}".
Sobre o negócio (use isto, não invente nada além disto): ${P.contexto || 'não informado; seja genérico e útil'}.

Tema deste Reels: ${tema}

Escreva as cenas 1 a 4 (a cena 5 é o fechamento fixo do negócio):
1. Gancho com a dor do público, em forma de PERGUNTA (máx. 60 caracteres) + apoio curto (máx. 40).
2. O erro ou problema principal, frase curta e direta (máx. 45) + apoio (máx. 50).
3. Por que isso acontece, em linguagem simples, sem jargão: frase (máx. 45) + explicação (máx. 90).
4. A solução: título (máx. 40) + exatamente 3 passos que a pessoa aplica hoje (máx. 55 caracteres cada).
Rótulos curtos em maiúsculas por cena (ex.: PARA QUEM TEM LOJA, O ERRO, POR QUE ACONTECE, FAÇA HOJE).
Marque entre *asteriscos* 1 a 3 palavras de destaque em cada título.

Regras: fale com uma pessoa só; uma ideia por cena; frases curtas; português do Brasil; NÃO use emoji nas cenas; não prometa resultado garantido; não invente preço, desconto, endereço, datas, números ou depoimentos.
Escreva também 2 parágrafos curtos para a legenda (p1 explica o problema, p2 explica a solução) e 1 emoji que combine com o gancho.

Responda só com JSON: {"c1":{"rotulo":"","titulo":"","apoio":""},"c2":{"rotulo":"","titulo":"","apoio":""},"c3":{"rotulo":"","titulo":"","apoio":""},"c4":{"rotulo":"","titulo":"","passos":["","",""]},"p1":"","p2":"","emoji":""}`;
$('ia').onclick = async () => {
  if (!sample) return semIA();
  const tema = $('tema').value.trim();
  if (!tema){ $('iamsg').textContent = 'Escreva o tema do Reels primeiro.'; $('tema').focus(); return; }
  $('ia').disabled = true; $('iamsg').textContent = 'Escrevendo as cenas e a legenda…';
  try {
    const r = await sample.json(PROMPT(tema), { modelTier: 'default', cache: false });
    const g = (o, k) => semEmoji(o && o[k]).slice(0, 140), c4 = r.c4 || {};
    const ps = (Array.isArray(c4.passos) ? c4.passos : []).map(p => semEmoji(p).replace(/^\d+[.)-]\s*/, '').slice(0, 120));
    const c = {}; ['c1', 'c2', 'c3'].forEach(k => { c[k + 'r'] = g(r[k], 'rotulo').toUpperCase(); c[k + 't'] = g(r[k], 'titulo'); c[k + 'a'] = g(r[k], 'apoio'); });
    Object.assign(c, { c4r: g(c4, 'rotulo').toUpperCase() || (gamer() ? 'FIQUE DE OLHO' : 'FAÇA HOJE'), c4t: g(c4, 'titulo'), p1: ps[0] || '', p2: ps[1] || '', p3: ps[2] || '' });
    if (!c.c1t) throw { code: 'vazio' };
    preencher(c, legenda(c.c1t, String(r.emoji || '👇').slice(0, 4), String(r.p1 || '').trim().slice(0, 600), String(r.p2 || '').trim().slice(0, 600)), P.tags, null);
    $('iamsg').textContent = 'Pronto. Confira a prévia; ajuste os textos em "Ver e editar os textos das cenas" e salve se gostar.';
  } catch(e){
    const c = e && e.code;
    $('iamsg').textContent = c === 'not_granted' ? 'Permissão para usar o Claude negada nesta página.' : c === 'rate_limited' ? 'Muitos pedidos seguidos. Espere um pouco e tente de novo.' : 'Não consegui escrever agora. Tente de novo.';
    if (c === 'not_granted') return;
  }
  $('ia').disabled = false;
};

const slug = s => String(s || 'reels').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'reels';
const nomeBase = () => `${new Date().toISOString().slice(0, 10)}-${slug(P.nome)}-${slug(($('c2t').value || $('tema').value).replace(/\*/g, ''))}`;
function mime(){ return ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || ''; }
let blob = null, ext = 'mp4';
function msg(t, err){ $('msg').textContent = t; $('msg').style.color = err ? 'var(--danger)' : ''; }
$('gen').onclick = () => {
  if (recording) return;
  if (!window.MediaRecorder || !cv.captureStream){ msg('Este navegador não grava vídeo. Use Chrome, Edge ou Safari atualizados.', true); return; }
  layout(); const m = mime(); ext = m.includes('mp4') ? 'mp4' : 'webm';
  const stream = cv.captureStream(30), rec = new MediaRecorder(stream, m ? { mimeType: m, videoBitsPerSecond: 12e6 } : { videoBitsPerSecond: 12e6 }), chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    stream.getTracks().forEach(tr => tr.stop()); blob = new Blob(chunks, { type: m || 'video/webm' });
    recording = null; $('rec').hidden = true; $('gen').disabled = false; $('bar').firstElementChild.style.width = '100%';
    const v = $('video'); if (v.src) URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(blob); $('res').hidden = false;
    msg(`Vídeo pronto: ${(blob.size / 1e6).toFixed(1)} MB em ${ext.toUpperCase()}.` + (ext === 'webm' ? ' Este navegador grava em WebM; para MP4 use Chrome ou Safari.' : ''));
    marcarFotosUsadas(); setPlay(true);
  };
  $('gen').disabled = true; $('res').hidden = true; $('rec').hidden = false; $('bar').hidden = false; msg('Gravando… deixe esta aba aberta e visível.');
  let start = null; recording = rec; rec.start(500);
  (function step(now){
    if (recording !== rec) return; if (start === null) start = now;
    const t = Math.max(0, (now - start) / 1000);
    if (t >= T){ render(T - .001); setTimeout(() => rec.stop(), 120); return; }
    render(t); $('bar').firstElementChild.style.width = (t / T * 100) + '%'; $('seek').value = t; $('time').textContent = `${t.toFixed(1)} / ${T}s`;
    requestAnimationFrame(step);
  })(performance.now());
};
async function salvarArquivo(nome, data, alvo){
  if (!downloads){ $(alvo).textContent = 'Baixar só funciona com a página aberta no claude.ai.'; return false; }
  try { await downloads.save({ filename: nome, data }); return true; }
  catch(e){ $(alvo).textContent = e && e.code === 'declined' ? 'Download cancelado.' : e && e.code === 'rate_limited' ? 'Já existe um pedido de download aberto.' : 'Não foi possível baixar.'; return false; }
}
$('dl').onclick = async () => { if (blob && await salvarArquivo(`${nomeBase()}.${ext}`, blob, 'dlmsg')) $('dlmsg').textContent = 'Vídeo salvo.'; };
$('pngs').onclick = async () => {
  if (recording) return;
  if (!window.JSZip){ msg('Não consegui carregar o compactador. Recarregue a página.', true); return; }
  layout(); const zip = new JSZip();
  for (let i = 0; i < N; i++){ render(i * D + D - .45); zip.file(`cena-${i + 1}.png`, await new Promise(r => cv.toBlob(r, 'image/png'))); }
  zip.file('legenda.txt', tudo()); zip.file('cenas.txt', textoCenas());
  if (await salvarArquivo(`${nomeBase()}-cenas.zip`, await zip.generateAsync({ type: 'blob' }), 'msg')) msg('Imagens das 5 cenas, legenda e textos salvos (.zip).');
};

// ---------- inicio ----------
preencherSelect();
desejado = store.get('est-projeto'); trocarProjeto(desejado || 'gta6'); if (P.id === desejado) desejado = null;
const fontes = document.fonts ? Promise.all([document.fonts.load(`800 82px Unbounded`), document.fonts.load(`700 50px Figtree`), document.fonts.load(`800 38px Figtree`)]).catch(() => {}) : Promise.resolve();
fontes.then(layout);
requestAnimationFrame(loop);
})();
