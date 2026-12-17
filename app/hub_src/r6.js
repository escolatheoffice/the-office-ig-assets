(() => {
const $ = id => document.getElementById('r6_' + id);
if (!$('cv')) return;
const W = 1080, H = 1920, D = 3.4, N = 5, T = D * N;
const NEON = '#D4FF1F', CLARO = '#C3F5A3', BG = '#060706';
const TIT = "'Unbounded','Archivo Black',sans-serif", TXT = "'Figtree',Archivo,sans-serif";
const RODAPE = '@escolatheoffice • Arujá e Itaquaquecetuba';
const FECH = { titulo: 'Na The Office você aprende isso *na prática*', apoio: 'Meta Ads + Sites com IA', apoio2: 'Escola presencial • Inauguração em 2027', cta: 'Comenta EU QUERO' };
const HASHTAGS = '#MetaAds #TrafegoPago #MarketingDigital #Aruja #Itaquaquecetuba #Microempreendedor #LojaOnline #SitesComIA';
const SOBRE = 'Na The Office você aprende tráfego pago no Meta Ads e criação de sites com IA na prática. É uma escola presencial, com turmas pequenas e professor ao seu lado. Inauguração em 2027, para Arujá e Itaquaquecetuba.';
const CTA = 'Quer entrar na lista de interessados? Comenta EU QUERO 👇';
const ROTEIROS = __ROTEIROS__;
const FOTOS = Array.from({ length: 20 }, (_, i) => `reels-img/${String(i + 1).padStart(2, '0')}.jpg`);
const CAMPOS = ['c1r', 'c1t', 'c1a', 'c2r', 'c2t', 'c2a', 'c3r', 'c3t', 'c3a', 'c4r', 'c4t', 'p1', 'p2', 'p3'];
const cv = $('cv'), ctx = cv.getContext('2d');
const clamp = x => Math.max(0, Math.min(1, x));
const eo = p => 1 - Math.pow(1 - p, 3);
const eb = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const semEmoji = s => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s{2,}/g, ' ').trim();
const store = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch(e){} } };

// ---------- fotos ----------
const imgs = FOTOS.map(src => { const im = new Image(); im.src = src; return im; });
let sel = [];               // indice da foto de cada cena
function recentes(){ try { return JSON.parse(store.get('r6-fotos-recentes') || '[]'); } catch(e){ return []; } }
function sortearFotos(){
  const rec = recentes().slice(0, 10), livres = FOTOS.map((_, i) => i).filter(i => !rec.includes(i));
  const pool = (livres.length >= N ? livres : FOTOS.map((_, i) => i)).sort(() => Math.random() - .5);
  sel = pool.slice(0, N); salvarFotos(); thumbs();
}
function trocarUma(k){
  const usadas = new Set(sel), op = FOTOS.map((_, i) => i).filter(i => !usadas.has(i));
  sel[k] = op[Math.floor(Math.random() * op.length)]; salvarFotos(); thumbs(); irPara(k);
}
function salvarFotos(){ store.set('r6-fotos', JSON.stringify(sel)); }
function marcarFotosUsadas(){ const r = [...sel, ...recentes().filter(i => !sel.includes(i))].slice(0, 15); store.set('r6-fotos-recentes', JSON.stringify(r)); }
function thumbs(){
  const box = $('thumbs'); box.textContent = '';
  sel.forEach((fi, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'r6thumb'; b.title = `Trocar a foto da cena ${k + 1}`;
    const im = document.createElement('img'); im.src = FOTOS[fi]; im.alt = ''; im.loading = 'lazy';
    const s = document.createElement('span'); s.textContent = `Cena ${k + 1}`;
    b.append(im, s); b.onclick = () => trocarUma(k); box.append(b);
  });
  box.classList.toggle('off', !$('fotos').checked);
}
$('trocar').onclick = sortearFotos;
$('fotos').onchange = () => { store.set('r6-usar-fotos', $('fotos').checked ? '1' : '0'); thumbs(); };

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
  const v = id => semEmoji($(id).value);
  return [
    { tipo: 'texto', rot: v('c1r'), tit: v('c1t'), ap: v('c1a') },
    { tipo: 'texto', rot: v('c2r'), tit: v('c2t'), ap: v('c2a') },
    { tipo: 'texto', rot: v('c3r'), tit: v('c3t'), ap: v('c3a') },
    { tipo: 'passos', rot: v('c4r'), tit: v('c4t'), passos: [v('p1'), v('p2'), v('p3')] },
    { tipo: 'fech', rot: '', tit: FECH.titulo, ap: FECH.apoio, ap2: FECH.apoio2, cta: FECH.cta },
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
        const ar = wrap(c.ap, af, 0, CW); items.push({ k: 'ap', y, rows: ar, font: af, lh: alh }); y += ar.length * alh;
        if (c.tipo === 'fech'){
          y += 14; let s2 = 42; ctx.font = `700 ${s2}px ${TXT}`; while (ctx.measureText(c.ap2).width > CW && s2 > 28){ s2 -= 2; ctx.font = `700 ${s2}px ${TXT}`; }
          items.push({ k: 'ap', y, rows: [[{ t: c.ap2, x: 0 }]], font: `700 ${s2}px ${TXT}`, lh: s2 * 1.25 }); y += s2 * 1.25;
          y += 56; ctx.font = `800 46px ${TIT}`; const cw = sw(c.cta, -1) + 92;
          items.push({ k: 'cta', y, w: cw, h: 46 * 1.2 + 52, text: c.cta }); y += 46 * 1.2 + 52;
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
}
function drawRows(it, color, emColor){
  ctx.font = it.font; ctx.textBaseline = 'top';
  it.rows.forEach((row, r) => row.forEach(tk => { ctx.fillStyle = tk.em ? emColor : color; ds(tk.t, X0 + (it.xo || 0) + tk.x, it.y + r * it.lh + (it.size ? (it.lh - it.size) / 2 : 0), it.ls || 0); }));
}

// ---------- fundo: foto com zoom lento + camada escura (ou fundo preto) ----------
function foto(k, lt, alpha){
  const im = imgs[sel[k]]; if (!im || !im.complete || !im.naturalWidth) return false;
  const z = 1.02 + .06 * clamp(lt / (D + .3)), w = W * z, h = H * z;
  ctx.globalAlpha = alpha; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); ctx.globalAlpha = 1; return true;
}
function fundo(t, idx, lt){
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  if ($('fotos').checked && sel.length === N){
    if (idx > 0 && lt < .3){ foto(idx - 1, lt + D, 1); foto(idx, lt, eo(lt / .3)); } else foto(idx, lt, 1);
    ctx.fillStyle = 'rgba(6,7,6,.66)'; ctx.fillRect(0, 0, W, H);
    let g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(6,7,6,.75)'); g.addColorStop(1, 'rgba(6,7,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
    g = ctx.createLinearGradient(0, 1250, 0, H); g.addColorStop(0, 'rgba(6,7,6,0)'); g.addColorStop(1, 'rgba(6,7,6,.92)'); ctx.fillStyle = g; ctx.fillRect(0, 1250, W, H - 1250);
    g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(6,7,6,.35)'); g.addColorStop(.75, 'rgba(6,7,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    ctx.strokeStyle = 'rgba(212,255,31,.0225)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 1; x < W; x += 90){ ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 1; y < H; y += 90){ ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
  }
  const g = ctx.createRadialGradient(910, 170, 0, 910, 170, 550); g.addColorStop(0, 'rgba(212,255,31,.16)'); g.addColorStop(.65, 'rgba(212,255,31,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function render(t){
  t = Math.max(0, Math.min(T, t || 0));
  const idx = Math.min(N - 1, Math.floor(t / D)), lt = t - idx * D;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.textAlign = 'left';
  fundo(t, idx, lt);
  ctx.font = `800 34px ${TIT}`; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; let x = ds('THE ', 90, 238, -.5); ctx.fillStyle = NEON; ds('OFFICE', x, 238, -.5);
  for (let i = 0; i < N; i++){
    const bx = 90 + i * 74; ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(bx, 300, 64, 8, 4); ctx.fill();
    const f = i < idx ? 1 : i > idx ? 0 : clamp(lt / D); if (f > 0){ ctx.fillStyle = NEON; ctx.beginPath(); ctx.roundRect(bx, 300, 64 * f, 8, 4); ctx.fill(); }
  }
  const sp = eb(clamp(t / .6)), sy = (1 - sp) * 60 - Math.abs(Math.sin(t * 3.2)) * 12, ss = .6 + .4 * sp;
  ctx.save(); ctx.globalAlpha = clamp(t / .3); ctx.translate(921, 271 + sy); ctx.scale(ss, ss);
  ctx.shadowColor = 'rgba(212,255,31,.55)'; ctx.shadowBlur = 22; ctx.strokeStyle = NEON; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(0, 37); ctx.lineTo(0, -35); ctx.moveTo(-31, -5); ctx.lineTo(0, -36); ctx.lineTo(31, -5); ctx.stroke(); ctx.restore();
  const c = S[idx], out = idx === N - 1 ? 0 : clamp((lt - (D - .28)) / .28);
  ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(0, -50 * eo(out));
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = $('fotos').checked ? 24 : 0;
  if (c.rot){
    const p = eo(clamp(lt / .35)); ctx.save(); ctx.globalAlpha *= p; ctx.translate(-40 * (1 - p), 0);
    ctx.fillStyle = NEON; ctx.beginPath(); ctx.roundRect(90, 427, 46, 6, 3); ctx.fill();
    ctx.font = `800 30px ${TXT}`; ctx.textBaseline = 'middle'; ds(c.rot.toUpperCase(), 152, 431, 4); ctx.restore();
  }
  const step = c.tipo === 'passos' ? .32 : .16;
  c.items.forEach((it, k) => {
    const s0 = .12 + k * step, p = clamp((lt - s0) / .45); if (p <= 0) return;
    ctx.save();
    if (it.k === 'bar'){ ctx.fillStyle = NEON; ctx.beginPath(); ctx.roundRect(90, it.y, 120 * eo(p), 10, 5); ctx.fill(); ctx.restore(); return; }
    if (it.k === 'cta'){
      const q = eb(p), sc = p < 1 ? .7 + .3 * q : 1 + .035 * Math.sin((lt - s0 - .45) * 6);
      ctx.globalAlpha *= clamp(p * 2); ctx.translate(90 + it.w / 2, it.y + it.h / 2); ctx.scale(sc, sc);
      ctx.shadowColor = 'rgba(212,255,31,.45)'; ctx.shadowBlur = 44; ctx.fillStyle = NEON; ctx.beginPath(); ctx.roundRect(-it.w / 2, -it.h / 2, it.w, it.h, it.h / 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = BG; ctx.font = `800 46px ${TIT}`; ctx.textBaseline = 'middle'; ds(it.text, -it.w / 2 + 46, 2, -1); ctx.restore(); return;
    }
    ctx.globalAlpha *= eo(p); ctx.translate(0, 60 * (1 - eo(p)));
    if (it.k === 'tit') drawRows(it, '#fff', NEON);
    else if (it.k === 'ap') drawRows(it, CLARO, CLARO);
    else if (it.k === 'passo'){
      ctx.save(); ctx.shadowBlur = 0; ctx.fillStyle = NEON; ctx.beginPath(); ctx.arc(128, it.y + 38, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = BG; ctx.font = `900 40px ${TIT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(it.n), 128, it.y + 40); ctx.restore();
      drawRows({ ...it, xo: 104, y: it.y + 6 }, CLARO, CLARO);
    }
    ctx.restore();
  });
  ctx.restore();
  const lg = ctx.createLinearGradient(90, 0, 990, 0); lg.addColorStop(0, NEON); lg.addColorStop(1, 'rgba(212,255,31,0)');
  ctx.fillStyle = lg; ctx.fillRect(90, 1468, 900, 3);
  ctx.fillStyle = NEON; ctx.font = `800 38px ${TXT}`; ctx.textBaseline = 'top'; ds(RODAPE, 90, 1493, .3);
  const fo = clamp((t - (T - .35)) / .35); if (fo > 0){ ctx.globalAlpha = fo; ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// ---------- previa ----------
let playing = true, t0 = performance.now(), paused = 0, recording = null;
const cur = () => playing ? ((performance.now() - t0) / 1000) % T : paused;
const jump = $('jump');
for (let i = 0; i < N; i++){ const b = document.createElement('button'); b.type = 'button'; b.textContent = `Cena ${i + 1}`; b.onclick = () => irPara(i); jump.append(b); }
function irPara(k){ setPlay(false); paused = k * D + D - .45; $('seek').value = paused; }
function loop(){
  if (!recording && cv.offsetParent !== null){
    const t = cur(); render(t); if (playing) $('seek').value = t; $('time').textContent = `${t.toFixed(1)} / ${T}s`;
    const idx = Math.min(N - 1, Math.floor(t / D)); [...jump.children].forEach((b, i) => b.classList.toggle('on', i === idx));
  }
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
let atual = null, meus = [];
function legendaDe(r){
  const pergunta = r.c[0][1].replace(/\*/g, '').replace(/\?*$/, '?');
  return `${pergunta} ${r.emoji || '👇'}\n\n${r.p1}\n\n${r.p2}\n\n${SOBRE}\n\n${CTA}`;
}
function aplicar(r, legenda, tags){
  const vals = [...r.c[0], ...r.c[1], ...r.c[2], r.passos[0], r.passos[1], ...r.passos[2]];
  CAMPOS.forEach((k, i) => { $(k).value = vals[i] || ''; });
  $('leg').value = legenda != null ? legenda : legendaDe(r); $('tags').value = tags || HASHTAGS;
  atual = r.id; marcarChips(); layout(); salvarRascunho(); contar(); setPlay(true); t0 = performance.now();
}
function chip(r, box){
  const b = document.createElement('button'); b.type = 'button'; b.className = 'r6chip'; b.dataset.id = r.id; b.textContent = r.nome;
  b.onclick = () => r.campos ? aplicarSalvo(r) : aplicar(r); box.append(b);
}
function marcarChips(){ document.querySelectorAll('#r6 .r6chip').forEach(b => b.classList.toggle('on', b.dataset.id === atual)); }
ROTEIROS.forEach(r => chip(r, $('lista')));
$('aleatorio').onclick = () => { const op = [...ROTEIROS, ...meus].filter(r => r.id !== atual); const r = op[Math.floor(Math.random() * op.length)]; r.campos ? aplicarSalvo(r) : aplicar(r); };
function aplicarSalvo(r){
  CAMPOS.forEach(k => { $(k).value = r.campos[k] || ''; });
  $('leg').value = r.legenda || ''; $('tags').value = r.tags || HASHTAGS;
  atual = r.id; marcarChips(); layout(); salvarRascunho(); contar(); setPlay(true); t0 = performance.now();
}
function renderMeus(){
  const box = $('meus'); box.textContent = '';
  if (!meus.length) return;
  const t = document.createElement('p'); t.className = 'tit'; t.textContent = 'Seus roteiros'; box.append(t);
  meus.forEach(r => chip(r, box)); marcarChips();
}

// abas: prontos | IA
document.querySelectorAll('#r6 .r6seg button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#r6 .r6seg button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
  $('prontos').hidden = b.dataset.m !== 'prontos'; $('iabox').hidden = b.dataset.m !== 'ia';
  if (b.dataset.m === 'ia') $('tema').focus();
});

// rascunho local
function salvarRascunho(){ const o = { atual, leg: $('leg').value, tags: $('tags').value }; CAMPOS.forEach(k => o[k] = $(k).value); store.set('r6-rascunho', JSON.stringify(o)); }
function contar(){ const n = ($('leg').value + '\n\n' + $('tags').value).length; $('cnt').textContent = `${n}/2200`; $('cnt').style.color = n > 2200 ? 'var(--danger)' : ''; }
[...CAMPOS, 'leg', 'tags'].forEach(k => $(k).addEventListener('input', () => { if (CAMPOS.includes(k)){ atual = null; marcarChips(); if (!recording) layout(); } salvarRascunho(); contar(); }));

// ---------- copiar ----------
function textoCenas(){
  const c = cenas(), tira = s => s.replace(/\*/g, '');
  return [`Cena 1 (gancho)\n${c[0].rot}\n${tira(c[0].tit)}\n${c[0].ap}`, `Cena 2 (o erro)\n${c[1].rot}\n${tira(c[1].tit)}\n${c[1].ap}`,
    `Cena 3 (por que trava)\n${c[2].rot}\n${tira(c[2].tit)}\n${c[2].ap}`, `Cena 4 (solução)\n${c[3].rot}\n${tira(c[3].tit)}\n1. ${c[3].passos[0]}\n2. ${c[3].passos[1]}\n3. ${c[3].passos[2]}`,
    `Cena 5 (fechamento)\n${tira(FECH.titulo)}\n${FECH.apoio}\n${FECH.apoio2}\n${FECH.cta}`].join('\n\n');
}
const tudo = () => ($('leg').value.trim() + '\n\n' + $('tags').value.trim()).trim();
document.querySelectorAll('#r6 [data-r6copy]').forEach(b => b.onclick = async () => {
  const k = b.dataset.r6copy, txt = k === 'tudo' ? tudo() : k === 'leg' ? $('leg').value.trim() : k === 'tags' ? $('tags').value.trim() : textoCenas();
  const orig = b.dataset.label || (b.dataset.label = b.textContent);
  try { await navigator.clipboard.writeText(txt); b.textContent = 'Copiado!'; b.classList.add('ok'); }
  catch(e){ const el = k === 'tags' ? $('tags') : $('leg'); el.focus(); el.select(); b.textContent = 'Selecionado: copie com Ctrl+C'; }
  setTimeout(() => { b.textContent = orig; b.classList.remove('ok'); }, 1600);
});

// ---------- IA, banco e downloads ----------
let sample = null, downloads = null, db = null;
function semIA(){ $('ia').disabled = true; $('iamsg').textContent = 'Escrever com IA só funciona com o hub aberto no claude.ai. Use um roteiro pronto ou edite os textos das cenas.'; }
if (window.claude && window.claude.use){
  window.claude.use('sample').then(s => { sample = s; if (!s) semIA(); }).catch(semIA);
  window.claude.use('downloads').then(d => { downloads = d; }).catch(() => {});
  window.claude.use('db').then(d => {
    db = d; if (!d) return;
    d.collection('roteiros').onSnapshot(snap => {
      meus = snap.docs.map(x => ({ id: 'meu-' + x.id, ...x.data() })).filter(r => r && r.campos && typeof r.nome === 'string').sort((a, b) => (b.em || 0) - (a.em || 0)).slice(0, 30);
      renderMeus();
    }, () => {});
  }).catch(() => {});
} else semIA();

$('salvar').onclick = async () => {
  if (!db){ $('salvomsg').textContent = 'Salvar roteiros só funciona com o hub aberto no claude.ai.'; return; }
  const nome = (semEmoji($('tema').value) || $('c2t').value.replace(/\*/g, '') || 'Meu roteiro').slice(0, 60);
  const campos = {}; CAMPOS.forEach(k => campos[k] = $(k).value.slice(0, 200));
  try { const ref = await db.collection('roteiros').add({ nome, campos, legenda: $('leg').value.slice(0, 2200), tags: $('tags').value.slice(0, 400), em: Date.now() }); atual = 'meu-' + ref.id; $('salvomsg').textContent = `Salvo em "Seus roteiros": ${nome}`; }
  catch(e){ $('salvomsg').textContent = e && e.code === 'quota_exceeded' ? 'O banco de dados está cheio.' : 'Não consegui salvar agora. Só quem pode editar o hub salva roteiros.'; }
};

const PROMPT = tema => `Você é o gerador de Reels da escola The Office.
Contexto: escola presencial com inauguração em 2027; cursos de campanhas de tráfego pago no Meta Ads e criação de sites com IA para empresas; público: lojas, microempreendedores e empresas de Arujá e Itaquaquecetuba e pessoas que querem aprender marketing digital na prática; diferencial: turmas pequenas e professor ao lado do aluno.

Tema deste Reels: ${tema}

Escreva as cenas 1 a 4 (a cena 5 é fixa):
1. Gancho com a dor do dono de negócio, em forma de PERGUNTA (máx. 60 caracteres) + apoio curto (máx. 40).
2. O erro principal, frase curta e direta (máx. 45) + apoio (máx. 50).
3. Por que isso trava o resultado, linguagem simples, sem jargão: frase (máx. 45) + explicação (máx. 90).
4. A solução: título (máx. 40) + exatamente 3 passos que a pessoa aplica hoje (máx. 55 caracteres cada).
Rótulos curtos em maiúsculas por cena (ex.: LOJA DE ROUPA, O ERRO, POR QUE ISSO TRAVA, FAÇA HOJE).
Marque entre *asteriscos* 1 a 3 palavras de destaque em cada título.

Regras: fale com uma pessoa só (dono de loja ou microempreendedor); uma ideia por cena; frases curtas; português do Brasil; use exemplo de negócio local quando der (loja de roupa, beleza, alimentação, serviços); NÃO use emoji nas cenas; não prometa resultado garantido, faturamento ou número de alunos; não invente endereço, data exata de inauguração, preço ou desconto.

Escreva também 2 parágrafos curtos para a legenda: p1 explica o erro, p2 explica a solução. E 1 emoji que combine com o gancho.

Responda só com JSON: {"c1":{"rotulo":"","titulo":"","apoio":""},"c2":{"rotulo":"","titulo":"","apoio":""},"c3":{"rotulo":"","titulo":"","apoio":""},"c4":{"rotulo":"","titulo":"","passos":["","",""]},"p1":"","p2":"","emoji":""}`;
$('ia').onclick = async () => {
  if (!sample) return semIA();
  const tema = $('tema').value.trim();
  if (!tema){ $('iamsg').textContent = 'Escreva o tema do Reels primeiro.'; $('tema').focus(); return; }
  $('ia').disabled = true; $('iamsg').textContent = 'Escrevendo as cenas e a legenda…';
  try {
    const r = await sample.json(PROMPT(tema), { modelTier: 'default', cache: false });
    const g = (o, k) => semEmoji(o && o[k]).slice(0, 140);
    const c4 = r.c4 || {}, ps = (Array.isArray(c4.passos) ? c4.passos : []).map(p => semEmoji(p).replace(/^\d+[.)-]\s*/, '').slice(0, 120));
    const rot = { id: 'ia-' + Date.now(), nome: tema, emoji: String(r.emoji || '👇').slice(0, 4),
      c: ['c1', 'c2', 'c3'].map(k => [g(r[k], 'rotulo').toUpperCase(), g(r[k], 'titulo'), g(r[k], 'apoio')]),
      passos: [g(c4, 'rotulo').toUpperCase() || 'FAÇA HOJE', g(c4, 'titulo'), [ps[0] || '', ps[1] || '', ps[2] || '']],
      p1: String(r.p1 || '').trim().slice(0, 600), p2: String(r.p2 || '').trim().slice(0, 600) };
    if (!rot.c[0][1]) throw { code: 'vazio' };
    aplicar(rot); atual = null; marcarChips();
    $('iamsg').textContent = 'Pronto. Confira a prévia; os textos podem ser ajustados em "Ver e editar os textos das cenas".';
  } catch(e){
    const c = e && e.code;
    $('iamsg').textContent = c === 'not_granted' ? 'Permissão para usar o Claude negada nesta página.' : c === 'rate_limited' ? 'Muitos pedidos seguidos. Espere um pouco e tente de novo.' : 'Não consegui escrever agora. Tente de novo.';
    if (c === 'not_granted') return;
  }
  $('ia').disabled = false;
};

// ---------- gravar e baixar ----------
const slug = s => String(s || 'reels').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'reels';
const hoje = () => new Date().toISOString().slice(0, 10);
const nomeBase = () => `${hoje()}-${slug(($('c2t').value || $('tema').value).replace(/\*/g, ''))}`;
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
    marcarFotosUsadas();
    if (db) db.collection('usos').add({ tipo: 'reel5', roteiro: atual || 'editado', fotos: sel.map(i => i + 1), em: Date.now() }).catch(() => {});
    setPlay(true);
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
  if (!downloads){ $(alvo).textContent = 'Baixar só funciona com o hub aberto no claude.ai.'; return false; }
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
$('fotos').checked = store.get('r6-usar-fotos') !== '0';
try { const f = JSON.parse(store.get('r6-fotos') || 'null'); if (Array.isArray(f) && f.length === N && f.every(i => i >= 0 && i < FOTOS.length)){ sel = f; thumbs(); } else sortearFotos(); } catch(e){ sortearFotos(); }
let rasc = null; try { rasc = JSON.parse(store.get('r6-rascunho') || 'null'); } catch(e){}
if (rasc && rasc.c1t){ CAMPOS.forEach(k => { $(k).value = rasc[k] || ''; }); $('leg').value = rasc.leg || ''; $('tags').value = rasc.tags || HASHTAGS; atual = rasc.atual || null; marcarChips(); }
else aplicar(ROTEIROS[0]);
contar();
const fontes = document.fonts ? Promise.all([document.fonts.load(`800 82px Unbounded`), document.fonts.load(`700 50px Figtree`), document.fonts.load(`800 38px Figtree`)]).catch(() => {}) : Promise.resolve();
layout(); fontes.then(layout);
requestAnimationFrame(loop);
})();
