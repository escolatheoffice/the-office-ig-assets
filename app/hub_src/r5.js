(() => {
const $ = id => document.getElementById('r5_' + id);
const W = 1080, H = 1920, D = 3.4, N = 5, T = D * N;
const NEON = '#D4FF1F', CLARO = '#C3F5A3', BG = '#060706';
const TIT = "'Unbounded','Archivo Black',sans-serif", TXT = "'Figtree',Archivo,sans-serif";
const RODAPE = '@escolatheoffice • Arujá e Itaquaquecetuba';
const FECH = { titulo: 'Na The Office você aprende isso *na prática*', apoio: 'Meta Ads + Sites com IA', apoio2: 'Escola presencial • Inauguração em 2027', cta: 'Comenta EU QUERO' };
const HASHTAGS = '#MetaAds #TrafegoPago #MarketingDigital #Aruja #Itaquaquecetuba #Microempreendedor #LojaOnline #SitesComIA';
const cv = $('cv'), ctx = cv.getContext('2d');
const clamp = x => Math.max(0, Math.min(1, x));
const eo = p => 1 - Math.pow(1 - p, 3);
const eb = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const semEmoji = s => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s{2,}/g, ' ').trim();
const store = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch(e){} } };

// ---- texto: letter-spacing manual + quebra de linha com *destaque* ----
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

// ---- layout de cada cena (posicoes calculadas uma vez) ----
let S = null;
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
  it.rows.forEach((row, r) => row.forEach(tk => { ctx.fillStyle = tk.em ? emColor : color; ds(tk.t, X0 + (it.xo || 0) + tk.x, it.y + r * it.lh + (it.lh - (it.size || 0) * 1.0) / 2 * (it.size ? 1 : 0), it.ls || 0); }));
}

function render(t){
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.textAlign = 'left';
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  // grade + brilho
  ctx.strokeStyle = 'rgba(212,255,31,.0225)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = 1; x < W; x += 90){ ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 1; y < H; y += 90){ ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
  const g = ctx.createRadialGradient(910, 170, 0, 910, 170, 550); g.addColorStop(0, 'rgba(212,255,31,.16)'); g.addColorStop(.65, 'rgba(212,255,31,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // marca
  ctx.font = `800 34px ${TIT}`; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; let x = ds('THE ', 90, 238, -.5); ctx.fillStyle = NEON; ds('OFFICE', x, 238, -.5);
  // progresso
  t = Math.max(0, Math.min(T, t || 0));
  const idx = Math.min(N - 1, Math.floor(t / D)), lt = t - idx * D;
  for (let i = 0; i < N; i++){
    const bx = 90 + i * 74; ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.roundRect(bx, 300, 64, 8, 4); ctx.fill();
    const f = i < idx ? 1 : i > idx ? 0 : clamp(lt / D); if (f > 0){ ctx.fillStyle = NEON; ctx.beginPath(); ctx.roundRect(bx, 300, 64 * f, 8, 4); ctx.fill(); }
  }
  // seta neon para cima
  const sp = eb(clamp(t / .6)), sy = (1 - sp) * 60 - Math.abs(Math.sin(t * 3.2)) * 12, ss = .6 + .4 * sp;
  ctx.save(); ctx.globalAlpha = clamp(t / .3); ctx.translate(921, 271 + sy); ctx.scale(ss, ss);
  ctx.shadowColor = 'rgba(212,255,31,.55)'; ctx.shadowBlur = 22; ctx.strokeStyle = NEON; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(0, 37); ctx.lineTo(0, -35); ctx.moveTo(-31, -5); ctx.lineTo(0, -36); ctx.lineTo(31, -5); ctx.stroke(); ctx.restore();
  // cena atual
  const c = S[idx], out = idx === N - 1 ? 0 : clamp((lt - (D - .28)) / .28);
  ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(0, -50 * eo(out));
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
      ctx.fillStyle = NEON; ctx.beginPath(); ctx.arc(128, it.y + 38, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = BG; ctx.font = `900 40px ${TIT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(it.n), 128, it.y + 40); ctx.textAlign = 'left';
      drawRows({ ...it, xo: 104, y: it.y + 6 }, CLARO, CLARO);
    }
    ctx.restore();
  });
  ctx.restore();
  // rodape
  const lg = ctx.createLinearGradient(90, 0, 990, 0); lg.addColorStop(0, NEON); lg.addColorStop(1, 'rgba(212,255,31,0)');
  ctx.fillStyle = lg; ctx.fillRect(90, 1468, 900, 3);
  ctx.fillStyle = NEON; ctx.font = `800 38px ${TXT}`; ctx.textBaseline = 'top'; ds(RODAPE, 90, 1493, .3);
  // fade final
  const fo = clamp((t - (T - .35)) / .35); if (fo > 0){ ctx.globalAlpha = fo; ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// ---- previa ----
let playing = true, t0 = performance.now(), paused = 0, recording = null;
const cur = () => playing ? ((performance.now() - t0) / 1000) % T : paused;
function loop(){
  if (!recording && cv.offsetParent !== null){ const t = cur(); render(t); if (playing) $('seek').value = t; $('time').textContent = `${t.toFixed(1)} / ${T}s`; }
  requestAnimationFrame(loop);
}
function setPlay(v){
  if (v === playing) return;
  if (!v){ paused = cur(); playing = false; $('play').textContent = '▶'; $('play').setAttribute('aria-label', 'Reproduzir'); }
  else { t0 = performance.now() - paused * 1000; playing = true; $('play').textContent = '❚❚'; $('play').setAttribute('aria-label', 'Pausar'); }
}
$('play').onclick = () => setPlay(!playing);
$('seek').oninput = () => { setPlay(false); paused = parseFloat($('seek').value); };

const CAMPOS = ['tema', 'c1r', 'c1t', 'c1a', 'c2r', 'c2t', 'c2a', 'c3r', 'c3t', 'c3a', 'c4r', 'c4t', 'p1', 'p2', 'p3', 'leg'];
try { const s = JSON.parse(store.get('hub-r5') || 'null'); if (s) CAMPOS.forEach(k => { if (s[k] != null) $(k).value = s[k]; }); } catch(e){}
function salvar(){ const o = {}; CAMPOS.forEach(k => o[k] = $(k).value); store.set('hub-r5', JSON.stringify(o)); }
function contar(){ const n = $('leg').value.length; $('cnt').textContent = `${n}/2200`; $('cnt').style.color = n > 2200 ? '#ff7a6e' : ''; }
CAMPOS.forEach(k => $(k).addEventListener('input', () => { if (!recording) layout(); salvar(); contar(); }));

// ---- legenda no formato da escola ----
function legendaBase(){
  const s = cenas(), tira = x => x.replace(/\*/g, '');
  const pergunta = tira(s[0].tit).replace(/\?*$/, '?');
  const passos = s[3].passos.map(p => p.charAt(0).toLowerCase() + p.slice(1).replace(/\.$/, ''));
  return `${pergunta} 🤔\n\n${tira(s[1].tit).replace(/\.$/, '')}: esse é um erro comum. ${tira(s[2].tit).replace(/\.$/, '')}. ${tira(s[2].ap)}\n\n${tira(s[3].tit).replace(/\.$/, '')}: ${passos[0]}; ${passos[1]}; ${passos[2]}.\n\nNa The Office você aprende tráfego pago no Meta Ads e criação de sites com IA na prática. É uma escola presencial, com turmas pequenas e professor ao seu lado. Inauguração em 2027, para Arujá e Itaquaquecetuba.\n\nQuer entrar na lista de interessados? Comenta EU QUERO 👇\n\n${HASHTAGS}`;
}
$('legbase').onclick = () => { $('leg').value = legendaBase(); salvar(); contar(); };
if (!$('leg').value.trim()) $('leg').value = legendaBase();
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('leg').value); $('copy').textContent = 'Copiado!'; }
  catch(e){ $('leg').focus(); $('leg').select(); $('copy').textContent = 'Selecionado: copie com Ctrl+C'; }
  setTimeout(() => $('copy').textContent = 'Copiar legenda', 1800);
};

// ---- IA: escreve as 5 cenas + legenda a partir do tema ----
let sample = null, downloads = null, db = null;
if (window.claude && window.claude.use){
  window.claude.use('sample').then(s => { sample = s; if (!s) semIA(); }).catch(semIA);
  window.claude.use('downloads').then(d => { downloads = d; }).catch(() => {});
  window.claude.use('db').then(d => { db = d; }).catch(() => {});
} else semIA();
function semIA(){ $('ia').disabled = true; $('iamsg').textContent = 'Escrever com IA só funciona com o hub aberto no claude.ai. Você pode preencher as cenas à mão.'; }
const PROMPT = tema => `Você é o gerador de Reels da escola The Office.
Contexto: escola presencial com inauguração em 2027; cursos de campanhas de tráfego pago no Meta Ads e criação de sites com IA para empresas; público: lojas, microempreendedores e empresas de Arujá e Itaquaquecetuba e pessoas que querem aprender marketing digital na prática; diferencial: turmas pequenas e professor ao lado do aluno.

Tema deste Reels: ${tema}

Escreva as cenas 1 a 4 de um Reels (a cena 5 é fixa):
1. Gancho com a dor do dono de negócio, em forma de PERGUNTA (máx. 60 caracteres) + frase de apoio curta (máx. 40).
2. O erro ou problema principal, frase curta e direta (máx. 45) + apoio (máx. 50).
3. Por que isso trava o resultado, em linguagem simples, sem jargão: frase principal (máx. 45) + explicação (máx. 90).
4. A solução prática: título (máx. 40) + exatamente 3 passos que a pessoa aplica hoje (cada um com máx. 55 caracteres).
Rótulos curtos em maiúsculas para cada cena (ex.: DONO DE LOJA, O ERRO, POR QUE ISSO TRAVA, FAÇA HOJE).
Em cada título, marque entre *asteriscos* as 1 a 3 palavras de destaque (vão em verde neon).

Regras: fale com uma pessoa só (dono de loja ou microempreendedor); uma ideia por cena; frases curtas; português do Brasil; use exemplo de negócio local quando der (loja de roupa, beleza, alimentação, serviços); NÃO use emoji nas cenas; não prometa resultado garantido, faturamento ou número de alunos; não invente endereço, data exata de inauguração, preço ou desconto.

Também escreva a legenda do Instagram neste formato exato:
- primeira linha: a pergunta do gancho + 1 emoji;
- 2 parágrafos curtos explicando o erro e a solução;
- 1 parágrafo sobre a The Office: tráfego pago e sites com IA na prática, escola presencial, turmas pequenas, inauguração em 2027, Arujá e Itaquaquecetuba;
- a linha: Quer entrar na lista de interessados? Comenta EU QUERO 👇
- a linha de hashtags: ${HASHTAGS}

Responda só com JSON: {"c1":{"rotulo":"","titulo":"","apoio":""},"c2":{"rotulo":"","titulo":"","apoio":""},"c3":{"rotulo":"","titulo":"","apoio":""},"c4":{"rotulo":"","titulo":"","passos":["","",""]},"legenda":""}`;
$('ia').onclick = async () => {
  if (!sample) return semIA();
  const tema = $('tema').value.trim();
  if (!tema){ $('iamsg').textContent = 'Escreva o tema do Reels primeiro.'; $('tema').focus(); return; }
  $('ia').disabled = true; $('iamsg').textContent = 'Escrevendo as cenas e a legenda…';
  try {
    const r = await sample.json(PROMPT(tema), { modelTier: 'default', cache: false });
    const put = (id, v) => { if (typeof v === 'string' && v.trim()) $(id).value = semEmoji(v).slice(0, 140); };
    ['c1', 'c2', 'c3'].forEach(k => { const c = r && r[k] || {}; put(k + 'r', String(c.rotulo || '').toUpperCase()); put(k + 't', c.titulo); put(k + 'a', c.apoio); });
    const c4 = r && r.c4 || {}; put('c4r', String(c4.rotulo || '').toUpperCase()); put('c4t', c4.titulo);
    (Array.isArray(c4.passos) ? c4.passos : []).slice(0, 3).forEach((p, i) => put('p' + (i + 1), String(p).replace(/^\s*\d+[.)-]\s*/, '')));
    $('leg').value = typeof r.legenda === 'string' && r.legenda.trim() ? r.legenda.trim().slice(0, 2200) : legendaBase();
    if (!$('leg').value.includes('#MetaAds')) $('leg').value += '\n\n' + HASHTAGS;
    layout(); salvar(); contar(); setPlay(true);
    $('iamsg').textContent = 'Pronto. Revise as cenas e a legenda; tudo pode ser editado.';
  } catch(e){
    const c = e && e.code;
    $('iamsg').textContent = c === 'not_granted' ? 'Permissão para usar o Claude negada nesta página.' : c === 'rate_limited' ? 'Muitos pedidos seguidos. Espere um pouco e tente de novo.' : 'Não consegui escrever agora. Tente de novo.';
    if (c === 'not_granted'){ return; }
  }
  $('ia').disabled = false;
};

// ---- gravacao do MP4 ----
const slug = s => String(s || 'reels').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'reels';
const hoje = () => new Date().toISOString().slice(0, 10);
function mime(){ return ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || ''; }
let blob = null, ext = 'mp4';
function msg(t, err){ $('msg').textContent = t; $('msg').style.color = err ? '#ff7a6e' : ''; }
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
    msg(`Pronto: ${(blob.size / 1e6).toFixed(1)} MB em ${ext.toUpperCase()}.` + (ext === 'webm' ? ' Este navegador grava em WebM; para MP4 use Chrome ou Safari.' : ''));
    if (db) db.collection('usos').add({ tipo: 'reel5', tema: $('tema').value.slice(0, 120), em: Date.now() }).catch(() => {});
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
$('dl').onclick = async () => { if (blob && await salvarArquivo(`${hoje()}-${slug($('tema').value)}.${ext}`, blob, 'dlmsg')) $('dlmsg').textContent = 'Vídeo salvo.'; };
// imagens das 5 cenas num .zip
$('pngs').onclick = async () => {
  if (recording) return;
  if (!window.JSZip){ msg('Não consegui carregar o compactador de imagens. Recarregue a página.', true); return; }
  layout(); const zip = new JSZip(), base = `${hoje()}-${slug($('tema').value)}`;
  for (let i = 0; i < N; i++){
    render(i * D + D - .45);
    const b = await new Promise(r => cv.toBlob(r, 'image/png')); zip.file(`cena-${i + 1}.png`, b);
  }
  zip.file('legenda.txt', $('leg').value);
  const z = await zip.generateAsync({ type: 'blob' });
  if (await salvarArquivo(`${base}-cenas.zip`, z, 'msg')) msg('Imagens das 5 cenas e legenda salvas (.zip).');
};

contar();
const fontes = document.fonts ? Promise.all([document.fonts.load(`800 82px Unbounded`), document.fonts.load(`700 50px Figtree`), document.fonts.load(`800 38px Figtree`)]).catch(() => {}) : Promise.resolve();
layout(); fontes.then(layout);
requestAnimationFrame(loop);
})();
