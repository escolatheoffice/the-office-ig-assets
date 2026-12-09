(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const api = (p, o) => fetch(p, o).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Erro de conexão'); return j; });
const S = { cfg: null, photos: [], style: 'gourmet', fmt: '9:16', dur: 30, headline: '', music: 'auto', jobs: [], poll: null, step: 1 };
const STYLE_NAMES = {};

function toast(m, ms = 3200) { const t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), ms); }
const fmtBytes = b => b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';

// ---------------------------------------------------------------- navegação
function go(v) {
  $$('.view').forEach(e => e.classList.add('hidden'));
  $('#v-' + v).classList.remove('hidden');
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  if (v === 'gallery') loadGallery();
  if (v === 'brand') loadBrand();
  if (v === 'home') loadConfig(true);
  scrollTo(0, 0);
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); } });
$('#goHome').onclick = () => go('home');

function step(n) {
  S.step = n;
  for (let i = 1; i <= 4; i++) $('#s' + i).classList.toggle('hidden', i !== n);
  $$('#steps li').forEach(li => { const s = +li.dataset.s; li.classList.toggle('on', s === n); li.classList.toggle('done', s < n); });
  scrollTo(0, 0);
}
$$('[data-back]').forEach(b => b.onclick = () => step(+b.dataset.back));

// ---------------------------------------------------------------- config
async function loadConfig() {
  S.cfg = await api('/api/config');
  $('#logoWarn').classList.toggle('hidden', S.cfg.logo);
  const v = S.cfg.v;
  if (S.cfg.logo) { $('#markLogo').innerHTML = `<img src="/brand/logo.png?v=${v}" alt="Miss Marmitex" style="height:34px;display:block">`; }
  return S.cfg;
}

// ---------------------------------------------------------------- 1. fotos
function renderPhotos() {
  const g = $('#photoGrid'); g.innerHTML = '';
  S.photos.forEach((p, i) => {
    const d = document.createElement('div'); d.className = 'ph' + (p.up ? ' up' : '');
    d.innerHTML = `<img src="${p.thumb}" alt=""><span class="n">${i + 1}</span><button class="x" aria-label="Remover">×</button>` +
      `<div class="mv"><button aria-label="Mover para trás">‹</button><button aria-label="Mover para frente">›</button></div>`;
    const [x, l, r] = [$('.x', d), ...$$('.mv button', d)];
    x.onclick = () => { S.photos.splice(i, 1); renderPhotos(); };
    l.onclick = () => { if (i > 0) { [S.photos[i - 1], S.photos[i]] = [S.photos[i], S.photos[i - 1]]; renderPhotos(); } };
    r.onclick = () => { if (i < S.photos.length - 1) { [S.photos[i + 1], S.photos[i]] = [S.photos[i], S.photos[i + 1]]; renderPhotos(); } };
    g.appendChild(d);
  });
  $('#photoCount').textContent = S.photos.length + '/10';
  $('#to2').disabled = !S.photos.length || S.photos.some(p => p.up);
  $('#addBtn').disabled = S.photos.length >= 10;
}
async function addFiles(files) {
  files = [...files].filter(f => /\.(jpe?g|png|webp)$/i.test(f.name) || /^image\/(jpeg|png|webp)$/.test(f.type));
  if (!files.length) return toast('Use fotos JPG, PNG ou WEBP.');
  const room = 10 - S.photos.length;
  if (files.length > room) toast('Máximo de 10 fotos. Algumas foram ignoradas.');
  for (const f of files.slice(0, room)) {
    const tmp = { id: null, thumb: URL.createObjectURL(f), up: true }; S.photos.push(tmp); renderPhotos();
    try {
      const r = await fetch('/api/upload?name=' + encodeURIComponent(f.name), { method: 'PUT', body: f });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      Object.assign(tmp, { id: j.id, thumb: '/photo/' + j.id + '_t', up: false });
    } catch (e) { S.photos.splice(S.photos.indexOf(tmp), 1); toast(f.name + ': ' + e.message); }
    renderPhotos();
  }
}
$('#addBtn').onclick = () => $('#file').click();
$('#file').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
const drop = $('#drop');
['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
$('#to2').onclick = () => step(2);

// ---------------------------------------------------------------- 2. estilo
function renderStyles() {
  const l = $('#styleList'); l.innerHTML = '';
  S.cfg.styles.forEach(s => {
    STYLE_NAMES[s.id] = s.label;
    const b = document.createElement('button'); b.className = 'sty' + (S.style === s.id ? ' on' : '');
    b.innerHTML = `<div class="sw ${s.id}">${s.label.split(' ')[0]}</div><div><strong>${s.label}</strong><span>${s.desc}</span></div>`;
    b.onclick = () => { S.style = s.id; renderStyles(); };
    l.appendChild(b);
  });
}
$('#to3').onclick = () => { S.three = false; $('#createBtn').textContent = 'CRIAR VÍDEO'; step(3); };
$('#make3').onclick = () => { S.three = true; step(3); $('#createBtn').textContent = 'CRIAR 3 VERSÕES'; };

// ---------------------------------------------------------------- 3. ajustes
function renderSettings() {
  const c = $('#chips'); c.innerHTML = '';
  S.cfg.suggestions.forEach(t => {
    const b = document.createElement('button'); b.className = 'chip'; b.textContent = t;
    b.onclick = () => { $('#t_headline').value = t; chipSync(); };
    c.appendChild(b);
  });
  if (!$('#t_headline').value) $('#t_headline').value = S.cfg.suggestions[0];
  chipSync();
  const seg = (el, items, cur, fn) => { el.innerHTML = ''; items.forEach(i => { const b = document.createElement('button'); b.innerHTML = i.html; b.className = i.v == cur ? 'on' : ''; b.onclick = () => { fn(i.v); seg(el, items, i.v, fn); }; el.appendChild(b); }); };
  seg($('#fmtSeg'), S.cfg.formats.map(f => ({ v: f.id, html: f.id + `<small>${f.id === '9:16' ? 'Reels/Stories' : f.id === '4:5' ? 'Feed' : 'Horizontal'} ${f.w}×${f.h}</small>` })), S.fmt, v => S.fmt = v);
  seg($('#durSeg'), S.cfg.durations.map(d => ({ v: d, html: d + 's' })), S.dur, v => S.dur = v);
  const ms = $('#musicSel'); ms.innerHTML = '<option value="auto">Automática (combina com o estilo)</option>' + S.cfg.music.map(m => `<option value="${m.id}">${m.name} — ${m.mood}</option>`).join('');
}
function chipSync() { $$('#chips .chip').forEach(c => c.classList.toggle('on', c.textContent === $('#t_headline').value)); }
$('#t_headline').oninput = chipSync;
$('#vol').oninput = e => $('#volv').textContent = e.target.value + '%';
$('#mute').onchange = e => { $('#vol').disabled = e.target.checked; $('#musicSel').disabled = e.target.checked; };
$('#playMusic').onclick = () => {
  const a = $('#aud'); if (!a.paused) { a.pause(); $('#playMusic').textContent = '▶ Ouvir'; return; }
  let id = $('#musicSel').value; if (id === 'auto') id = S.cfg.styles.find(s => s.id === S.style).track;
  a.src = '/music/' + id + '.m4a'; a.volume = $('#vol').value / 100; a.play(); $('#playMusic').textContent = '❚❚ Parar';
  a.onended = () => $('#playMusic').textContent = '▶ Ouvir';
};

$('#createBtn').onclick = async () => {
  $('#aud').pause();
  const body = {
    photos: S.photos.map(p => p.id), styles: S.three ? ['gourmet', 'oferta', 'reels'] : [S.style], format: S.fmt, duration: S.dur,
    texts: { headline: $('#t_headline').value, dish: $('#t_dish').value, price: $('#t_price').value, promo: $('#t_promo').value, custom: $('#t_custom').value },
    music: $('#musicSel').value, volume: $('#vol').value / 100, mute: $('#mute').checked,
  };
  try {
    S.jobs = await api('/api/render', { method: 'POST', body: JSON.stringify(body) });
    S.three = false; step(4); $('#s4title').textContent = S.jobs.length > 1 ? 'Criando suas 3 versões…' : 'Criando seu vídeo…'; renderJobs(); pollJobs();
  } catch (e) { toast(e.message); }
};

// ---------------------------------------------------------------- 4. criação (progresso real)
function renderJobs() {
  const box = $('#jobs');
  S.jobs.forEach(j => {
    let el = $('#job-' + j.id);
    if (!el) { el = document.createElement('div'); el.className = 'job'; el.id = 'job-' + j.id; box.appendChild(el); }
    const name = STYLE_NAMES[j.style] || j.style;
    if (j.status === 'done') {
      if (el.dataset.done) return; el.dataset.done = 1;
      el.innerHTML = `<h3>${name} · pronto ✔</h3><video src="/video/${j.creation}.mp4" controls playsinline poster="/video/${j.creation}.jpg"></video>` +
        `<div class="row"><a class="btn red" href="/video/${j.creation}.mp4?dl=1" download>⬇ Baixar MP4</a><button class="btn ghost" data-reuse="${j.creation}">Refazer com outro estilo</button></div>`;
      return;
    }
    const cancelable = j.status === 'queued' || j.status === 'running';
    const pct = Math.round((j.progress || 0) * 100);
    el.innerHTML = `<h3>${name}</h3>` +
      (j.status === 'error' ? `<p class="err">${j.message}</p><p class="hint">${(j.detail || '').slice(0, 200)}</p>` :
        j.status === 'canceled' ? `<p class="hint">Cancelado.</p>` :
          `<div class="bar"><i style="width:${pct}%"></i></div><div class="meta"><span>${j.message} — ${pct}%</span><span>${j.eta ? '≈ ' + j.eta + 's restantes' : ''}</span></div>`) +
      (cancelable ? `<div class="row"><button class="btn ghost sm" data-cancel="${j.id}">Cancelar</button></div>` : '');
  });
}
function pollJobs() {
  clearInterval(S.poll);
  S.poll = setInterval(async () => {
    try {
      S.jobs = await Promise.all(S.jobs.map(j => ['done', 'error', 'canceled'].includes(j.status) ? j : api('/api/job/' + j.id)));
      renderJobs();
      if (S.jobs.every(j => ['done', 'error', 'canceled'].includes(j.status))) { clearInterval(S.poll); if (S.jobs.some(j => j.status === 'done')) toast('Vídeo pronto! 🎉'); }
    } catch (e) { /* servidor ocupado: tenta de novo */ }
  }, 800);
}
$('#jobs').addEventListener('click', async e => {
  const c = e.target.closest('[data-cancel]'); if (c) { await api('/api/job/' + c.dataset.cancel + '/cancel', { method: 'POST' }); }
  const r = e.target.closest('[data-reuse]'); if (r) reuse(r.dataset.reuse, true);
});
$('#newBtn').onclick = () => { S.photos = []; renderPhotos(); step(1); };

// ---------------------------------------------------------------- galeria
async function loadGallery() {
  await loadConfig();
  const [list, cfg] = [await api('/api/creations'), S.cfg];
  const st = cfg.storage;
  $('#store').innerHTML = `<span>Armazenamento: <b>${fmtBytes(st.total)}</b> (vídeos ${fmtBytes(st.videos)} · fotos ${fmtBytes(st.photos)} · temporários ${fmtBytes(st.temp)})</span><button class="btn ghost sm" id="clean">Limpar temporários</button>`;
  $('#clean').onclick = async () => { await api('/api/cleanup', { method: 'POST' }); toast('Arquivos temporários removidos.'); loadGallery(); };
  const g = $('#gal'); g.innerHTML = '';
  const ok = list.filter(c => c.status === 'done');
  if (!ok.length) { g.innerHTML = '<div class="empty">Nenhum vídeo ainda.<br>Crie o primeiro em “Criar vídeo”.</div>'; return; }
  ok.forEach(c => {
    const d = document.createElement('div'); d.className = 'gi';
    d.innerHTML = `<div class="th" data-play="${c.id}"><img src="/video/${c.id}.jpg" alt=""><span class="pl">▶</span></div>` +
      `<div class="bd"><b>${STYLE_NAMES[c.style] || c.style}</b>${c.format} · ${c.duration}s · ${fmtBytes(c.size || 0)}<br>${new Date(c.created * 1000).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</div>` +
      `<div class="ac"><a href="/video/${c.id}.mp4?dl=1" download>Baixar</a><button data-reuse="${c.id}">Reutilizar</button><button data-del="${c.id}">Excluir</button></div>`;
    g.appendChild(d);
  });
}
$('#gal').addEventListener('click', async e => {
  const p = e.target.closest('[data-play]'); if (p) return play(p.dataset.play);
  const d = e.target.closest('[data-del]'); if (d && confirm('Excluir este vídeo?')) { await api('/api/creation/' + d.dataset.del, { method: 'DELETE' }); loadGallery(); }
  const r = e.target.closest('[data-reuse]'); if (r) reuse(r.dataset.reuse);
});
function play(id) {
  const v = $('#mv'); v.src = '/video/' + id + '.mp4'; $('#modal').classList.remove('hidden'); v.play().catch(() => { });
  $('#mb').innerHTML = `<a class="btn red" href="/video/${id}.mp4?dl=1" download>⬇ Baixar</a>`;
}
$('#mx').onclick = () => { $('#mv').pause(); $('#modal').classList.add('hidden'); };
async function reuse(id) {
  const list = await api('/api/creations'); const c = list.find(x => x.id === id); if (!c) return;
  S.photos = c.photos.map(p => ({ id: p.id, thumb: '/photo/' + p.id + '_t', up: false }));
  Object.assign(S, { style: c.style, fmt: c.format, dur: c.duration });
  await loadConfig(); renderPhotos(); renderStyles(); renderSettings();
  const t = c.texts || {};
  $('#t_headline').value = t.headline || ''; $('#t_dish').value = t.dish || ''; $('#t_price').value = t.price || ''; $('#t_promo').value = t.promo || ''; $('#t_custom').value = t.custom || ''; chipSync();
  $('#mute').checked = c.mute; $('#vol').value = Math.round(c.volume * 100); $('#volv').textContent = $('#vol').value + '%';
  go('create'); step(2); toast('Projeto carregado: troque o estilo ou ajuste e crie de novo.');
}

// ---------------------------------------------------------------- marca
async function loadBrand() {
  const c = await loadConfig(), v = c.v;
  const show = (img, fb, btn, on, url) => { img.classList.toggle('hidden', !on); fb.classList.toggle('hidden', on); btn.classList.toggle('hidden', !on); if (on) img.src = url + '?v=' + v; };
  show($('#logoImg'), $('#logoFallback'), $('#logoDel'), c.logo, '/brand/logo.png');
  show($('#masImg'), $('#masFallback'), $('#masDel'), c.mascot, '/brand/mascot.png');
  const b = c.brand;
  $('#info').innerHTML = `<b>${b.name}</b> — ${b.since}<br>${b.city}<br>${b.days}, ${b.hours}<br>${b.mode}<br>Instagram: ${b.insta}<br>WhatsApp: ${b.whats}`;
}
function uploader(btn, file, kind) {
  $(btn).onclick = () => $(file).click();
  $(file).onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { await api('/api/brand/' + kind, { method: 'PUT', body: f }); toast('Enviado!'); loadBrand(); } catch (err) { toast(err.message); }
  };
}
uploader('#logoUp', '#logoFile', 'logo'); uploader('#masUp', '#masFile', 'mascot');
$('#logoDel').onclick = async () => { await api('/api/brand/logo', { method: 'DELETE' }); loadBrand(); };
$('#masDel').onclick = async () => { await api('/api/brand/mascot', { method: 'DELETE' }); loadBrand(); };

// ---------------------------------------------------------------- início
document.addEventListener('click', e => { if (e.target.closest('[data-go="create"]') && S.cfg) { renderStyles(); renderSettings(); step(S.step === 4 ? 4 : S.step); } });
(async () => { await loadConfig(); renderStyles(); renderSettings(); renderPhotos(); step(1); go('home'); })();
})();
