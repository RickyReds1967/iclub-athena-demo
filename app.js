import { DEMO, DEMO_FALLBACK } from './demo-answers.js';

const CFG = window.ICLUB_CONFIG;
const $ = (id) => document.getElementById(id);
const LS_KEY = 'iclubAthenaDemo.v1';
const stats = { speakCalls: 0, lipsync3d: 0, mouth2dFrames: 0, cards: 0, errors: [] };
window.athena = { stats };

// ---------------- Impostazioni ----------------
function loadSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) {}
  const d = CFG.defaults;
  return {
    provider: s.provider || d.provider,
    openaiKey: s.openaiKey || '', anthropicKey: s.anthropicKey || '',
    openaiModel: s.openaiModel || d.openaiModel, anthropicModel: s.anthropicModel || d.anthropicModel,
    voice: s.voice || d.voice, avatarMode: s.avatarMode || CFG.avatar.mode,
    avatarImage: s.avatarImage || '', mouth: s.mouth || null
  };
}
let S = loadSettings();
function saveSettings() { localStorage.setItem(LS_KEY, JSON.stringify(S)); }

// ---------------- Brand ----------------
function applyBrand() {
  const logo = $('logo');
  logo.src = CFG.brand.logo;
  logo.onerror = () => { logo.replaceWith(Object.assign(document.createElement('strong'), { textContent: CFG.brand.logoFallbackText, style: 'font-family:var(--font-heading);font-size:26px;color:var(--brand-primary)' })); };
  $('brandTagline').textContent = CFG.brand.tagline;
  $('assistantName').textContent = CFG.assistant.name;
}
function updateBadge() {
  const b = $('modeBadge');
  const live = S.provider !== 'demo' && ((S.provider === 'openai' && S.openaiKey) || (S.provider === 'anthropic' && S.anthropicKey));
  b.textContent = live ? (S.provider === 'openai' ? 'AI attiva: OpenAI' : 'AI attiva: Claude') : 'Modalità demo';
  b.classList.toggle('live', !!live);
}

// ---------------- Audio context condiviso ----------------
let audioCtx = null;
function getCtx() {
  if (avatar3d.head) return avatar3d.head.audioCtx;
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}
async function unlockAudio() { try { await getCtx().resume(); } catch (e) {} }

// ---------------- Stima tempi parole ----------------
const MS_PER_CHAR = 1000 / 14.5;
function estimateDuration(text) { return Math.max(700, text.length * MS_PER_CHAR); }
function wordTimings(text, totalMs) {
  const words = text.split(/\s+/).filter(Boolean);
  const weights = words.map(w => w.length + 1.5 + (/[,;:]$/.test(w) ? 3 : 0) + (/[.!?]$/.test(w) ? 4 : 0));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  let t = 0; const wtimes = [], wdurations = [];
  weights.forEach(w => { const d = (w / sum) * totalMs; wtimes.push(t); wdurations.push(d * 0.85); t += d; });
  return { words: words.map(w => w.replace(/[^\p{L}\p{N}']/gu, '')), wtimes, wdurations };
}

// ---------------- Avatar 3D (TalkingHead) ----------------
const avatar3d = {
  head: null, ready: false,
  async init() {
    $('avatarLoading').classList.remove('hidden');
    $('avatarLoading').textContent = 'Caricamento avatar 3D…';
    try {
      const { TalkingHead } = await import('talkinghead');
      const m = CFG.avatar.model3d;
      this.head = new TalkingHead($('avatar3d'), {
        ttsEndpoint: '', lipsyncModules: [m.lipsyncLang], lipsyncLang: m.lipsyncLang,
        cameraView: 'upper', cameraRotateEnable: false, cameraZoomEnable: false, cameraPanEnable: false,
        modelFPS: 30, mixerGainSpeech: 3, avatarIdleEyeContact: 0.6, avatarSpeakingEyeContact: 0.8
      });
      await this.head.showAvatar({ url: m.url, body: m.body, avatarMood: 'happy', lipsyncLang: m.lipsyncLang });
      this.ready = true;
      $('avatarLoading').classList.add('hidden');
      return true;
    } catch (e) {
      console.warn('Avatar 3D non disponibile, passo al 2D', e);
      stats.errors.push('3d:' + e.message);
      $('avatarLoading').classList.add('hidden');
      return false;
    }
  },
  // item: {text, buffer|null, durationMs}
  play(item, onStarted) {
    return new Promise((resolve) => {
      const h = this.head;
      const dur = item.buffer ? item.buffer.duration * 1000 : item.durationMs;
      let audio = item.buffer;
      if (!audio) { const sr = h.audioCtx.sampleRate; audio = h.audioCtx.createBuffer(1, Math.ceil(sr * dur / 1000), sr); }
      const tm = wordTimings(item.text, dur);
      h.speakAudio({ audio, ...tm }, { lipsyncLang: CFG.avatar.model3d.lipsyncLang });
      stats.lipsync3d += tm.words.length;
      h.speakMarker(() => resolve());
      onStarted && onStarted();
      setTimeout(resolve, dur + 4000); // sicurezza
    });
  },
  stop() { try { this.head && this.head.stopSpeaking(); } catch (e) {} }
};

// ---------------- Avatar 2D (immagine + bocca) ----------------
const avatar2d = {
  raf: null, src: null, cur: 0,
  init() {
    const img = $('avatarImg'); const src = S.avatarImage || CFG.avatar.image2d.url;
    img.onload = () => { if (img.naturalWidth) $('imgWrap').style.aspectRatio = img.naturalWidth + '/' + img.naturalHeight; };
    img.src = src;
    $('jaw').style.backgroundImage = `url("${src}")`;
    this.layoutMouth();
  },
  layoutMouth() {
    const m = Object.assign({}, CFG.avatar.image2d.mouth, S.mouth || {});
    const j = CFG.avatar.image2d.jaw;
    const el = $('mouth');
    Object.assign(el.style, { left: m.x + '%', top: m.y + '%', width: m.w + '%', height: `calc(var(--open) * ${j.drop * 1.3}% + 0.4%)` });
    const jaw = $('jaw');
    const mask = `linear-gradient(to bottom, transparent ${m.y - 0.2}%, #000 ${m.y + 0.5}%), radial-gradient(ellipse ${j.w / 2}% ${j.h}% at ${m.x}% ${m.y}%, #000 62%, transparent 100%)`;
    jaw.style.webkitMaskImage = mask; jaw.style.maskImage = mask;
    jaw.style.webkitMaskComposite = 'source-in'; jaw.style.maskComposite = 'intersect';
    $('imgWrap').style.setProperty('--drop', j.drop + '%');
  },
  setOpen(v, smooth = true) {
    v = Math.max(0, Math.min(1, v));
    this.cur = smooth ? this.cur + (v - this.cur) * 0.45 : v;
    $('imgWrap').style.setProperty('--open', this.cur.toFixed(3)); stats.mouth2dFrames++;
  },
  play(item, onStarted) {
    return new Promise((resolve) => {
      cancelAnimationFrame(this.raf);
      if (item.buffer && !item.external) {
        const ctx = getCtx();
        const src = ctx.createBufferSource(); src.buffer = item.buffer;
        const an = ctx.createAnalyser(); an.fftSize = 512;
        src.connect(an); an.connect(ctx.destination);
        const data = new Uint8Array(an.fftSize);
        const loop = () => {
          an.getByteTimeDomainData(data);
          let s = 0; for (const x of data) { const v = (x - 128) / 128; s += v * v; }
          this.setOpen(Math.min(1, Math.max(0, Math.sqrt(s / data.length) * 7 - 0.05)));
          this.raf = requestAnimationFrame(loop);
        };
        src.onended = () => { cancelAnimationFrame(this.raf); this.setOpen(0, false); this.src = null; resolve(); };
        this.src = src; src.start(); loop(); onStarted && onStarted();
      } else {
        // Voce del browser: animazione stimata dal testo
        const dur = item.durationMs; const txt = item.text.toLowerCase(); const t0 = performance.now();
        const loop = () => {
          const p = (performance.now() - t0) / dur;
          if (p >= 1) { this.setOpen(0, false); return; }
          const ch = txt[Math.floor(p * txt.length)] || ' ';
          let v = 0.1;
          if ('aàeèéoò'.includes(ch)) v = 0.9; else if ('iìuù'.includes(ch)) v = 0.45;
          else if ('mbp'.includes(ch)) v = 0.0; else if ('fv'.includes(ch)) v = 0.15; else if (/[a-z]/.test(ch)) v = 0.3;
          else if (/[,.;:!?]/.test(ch)) v = 0.0;
          this.setOpen(v * (0.85 + Math.random() * 0.25));
          this.raf = requestAnimationFrame(loop);
        };
        loop(); onStarted && onStarted();
        this.timer = setTimeout(() => { cancelAnimationFrame(this.raf); this.setOpen(0, false); resolve(); }, dur);
      }
    });
  },
  stop() { cancelAnimationFrame(this.raf); clearTimeout(this.timer); try { this.src && this.src.stop(); } catch (e) {} this.setOpen(0, false); }
};

let mode = '3d';
const avatar = () => (mode === '3d' && avatar3d.ready ? avatar3d : avatar2d);

async function setupAvatar() {
  mode = S.avatarMode;
  avatar2d.init();
  if (mode === '3d') {
    $('avatar2d').classList.add('hidden'); $('avatar3d').classList.remove('hidden');
    if (!avatar3d.ready) { const ok = await avatar3d.init(); if (!ok) mode = '2d'; }
  }
  if (mode === '2d') {
    $('avatar3d').classList.add('hidden'); $('avatar2d').classList.remove('hidden');
    $('avatarLoading').classList.add('hidden');
  }
}

// ---------------- Voce (TTS) ----------------
let itVoice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter(v => /^it/i.test(v.lang));
  itVoice = vs.find(v => /google/i.test(v.name)) || vs.find(v => /elsa|isabella|alice|federica|natural/i.test(v.name)) || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

async function openaiTTS(text, signal) {
  const body = { model: CFG.defaults.openaiTtsModel, voice: CFG.defaults.openaiVoice, input: text, response_format: 'mp3',
    instructions: "Parla in italiano, con tono caldo, chiaro e professionale, ritmo da docente in aula." };
  let r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', signal,
    headers: { 'Authorization': 'Bearer ' + S.openaiKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { // ripiego su tts-1
    delete body.instructions; body.model = 'tts-1';
    r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', signal,
      headers: { 'Authorization': 'Bearer ' + S.openaiKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }
  if (!r.ok) throw new Error('Voce OpenAI: errore ' + r.status);
  return await getCtx().decodeAudioData(await r.arrayBuffer());
}

function speakBrowser(text, token) {
  return new Promise((resolve) => {
    const est = estimateDuration(text);
    let started = false, done = false, animP = null;
    const finish = () => { if (done) return; done = true; resolve(); };
    const startAnim = () => { if (started || token.cancelled) return; started = true; animP = avatar().play({ text, buffer: null, durationMs: est }); };
    if (!('speechSynthesis' in window) || !itVoice && speechSynthesis.getVoices().length === 0) {
      // nessuna voce disponibile: solo animazione
      startAnim(); setTimeout(finish, est); return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT'; if (itVoice) u.voice = itVoice; u.rate = 1.02; u.pitch = 1.05;
    u.onstart = startAnim;
    u.onend = () => { if (!token.cancelled && avatar() === avatar3d) setTimeout(() => avatar3d.stop(), 150); finish(); };
    u.onerror = () => { startAnim(); setTimeout(finish, est); };
    speechSynthesis.speak(u);
    setTimeout(() => { if (!started) { startAnim(); } }, 1500);
    setTimeout(finish, est + 8000);
  });
}

// Coda frasi: parla man mano che arrivano (streaming)
class SpeechQueue {
  constructor() { this.items = []; this.running = false; this.token = { cancelled: false }; this.idleResolvers = []; }
  push(text) {
    text = text.trim(); if (!text) return;
    const item = { text };
    if (S.voice === 'openai' && S.openaiKey) {
      this.ctrl = this.ctrl || new AbortController();
      item.bufferP = openaiTTS(text, this.ctrl.signal).catch(e => { stats.errors.push(e.message); return null; });
    }
    this.items.push(item); this.run();
  }
  async run() {
    if (this.running) return; this.running = true;
    const token = this.token;
    setSpeaking(true);
    while (this.items.length && !token.cancelled) {
      const it = this.items.shift(); stats.speakCalls++;
      if (it.bufferP) {
        const buf = await it.bufferP; if (token.cancelled) break;
        if (buf) { await avatar().play({ text: it.text, buffer: buf }); continue; }
      }
      await speakBrowser(it.text, token);
    }
    this.running = false; setSpeaking(false);
    if (!this.items.length) { this.idleResolvers.forEach(r => r()); this.idleResolvers = []; }
  }
  stop() {
    this.token.cancelled = true; this.token = { cancelled: false }; this.items = [];
    if (this.ctrl) { this.ctrl.abort(); this.ctrl = null; }
    try { speechSynthesis.cancel(); } catch (e) {}
    avatar3d.stop(); avatar2d.stop(); this.running = false; setSpeaking(false);
  }
}
const speech = new SpeechQueue();
function setSpeaking(on) { $('avatarBox').classList.toggle('speaking', on); }

// ---------------- Schede ----------------
const ICONS = {
  concetto: '<path d="M9 21h6v-1H9v1Zm3-19a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"/>',
  esempio: '<path d="M3 21V9l5 3V9l5 3V9l5 3V4h3v17H3Zm4-3h2v-2H7v2Zm4 0h2v-2h-2v2Zm4 0h2v-2h-2v2Z"/>',
  passo: '<path d="M4 11h11.2l-4.6-4.6L12 5l7 7-7 7-1.4-1.4 4.6-4.6H4v-2Z"/>',
  attenzione: '<path d="M1 21h22L12 2 1 21Zm12-3h-2v-2h2v2Zm0-4h-2v-4h2v4Z"/>',
  dato: '<path d="M4 20h16v2H4v-2Zm1-8h3v6H5v-6Zm5-5h3v11h-3V7Zm5 3h3v8h-3v-8Z"/>'
};
const KIND_LABEL = { concetto: 'Concetto chiave', esempio: 'Esempio per PMI', passo: 'Prossimo passo', attenzione: 'Attenzione', dato: 'Da sapere' };
function addCard(kind, title, text) {
  kind = (kind || '').toLowerCase().trim(); if (!ICONS[kind]) kind = 'concetto';
  const el = document.createElement('article'); el.className = 'card ' + kind;
  el.innerHTML = `<div class="head"><div class="ico"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">${ICONS[kind]}</svg></div><div><div class="kind"></div><h3></h3></div></div><p></p>`;
  el.querySelector('.kind').textContent = KIND_LABEL[kind];
  el.querySelector('h3').textContent = title || '';
  el.querySelector('p').textContent = text || '';
  $('cards').querySelector('.thinking')?.remove();
  $('cards').appendChild(el); stats.cards++;
}
function showThinking() { $('cards').innerHTML = '<div class="thinking"><span></span><span></span><span></span></div>'; }
function showError(msg) { $('cards').querySelector('.thinking')?.remove(); const d = document.createElement('div'); d.className = 'error-card'; d.textContent = msg; $('cards').appendChild(d); }

// ---------------- Parser output strutturato ----------------
class StreamParser {
  constructor() { this.full = ''; this.spoken = 0; this.cardsDone = 0; }
  voceText(done) {
    let t = this.full; const ci = t.search(/(^|\n)\s*CARD\s*:/i);
    let v = ci >= 0 ? t.slice(0, ci) : t;
    v = v.replace(/^\s*VOCE\s*:\s*/i, '');
    return { v, closed: ci >= 0 || done };
  }
  feed(chunk, done = false) {
    this.full += chunk;
    const { v, closed } = this.voceText(done);
    let rest = v.slice(this.spoken);
    for (;;) {
      const m = rest.match(/^[\s\S]*?[.!?…]+(?=\s)/);
      if (m && m[0].trim().length > 0) { speech.push(m[0]); this.spoken += m[0].length; rest = rest.slice(m[0].length); }
      else break;
    }
    if (closed && rest.trim()) { speech.push(rest); this.spoken += rest.length; }
    const lines = this.full.split('\n'); if (!done) lines.pop();
    const cardLines = lines.filter(l => /^\s*CARD\s*:/i.test(l));
    while (this.cardsDone < cardLines.length) {
      const parts = cardLines[this.cardsDone].replace(/^\s*CARD\s*:\s*/i, '').split('|').map(s => s.trim().replace(/\*\*/g, ''));
      if (parts.length >= 3) addCard(parts[0], parts[1], parts.slice(2).join(' | '));
      else if (parts[0]) addCard('concetto', '', parts.join(' '));
      this.cardsDone++;
    }
  }
}

const SYSTEM = `Sei Athena, assistente AI di iClub, Scuola Italiana dell'Intelligenza Applicata. Stai parlando in aula davanti a imprenditori e manager di PMI.
Rispondi sempre in italiano, in modo breve e concreto, con esempi da PMI. Niente emoji, niente markdown. Non inventare dati, numeri, norme, nomi o clienti: se non sei sicuro, dillo. Gli esempi sono ipotetici e vanno introdotti con "Ipotesi:".
Formato OBBLIGATORIO, esattamente cosi:
VOCE: <testo parlato naturale, 2-4 frasi, massimo 70 parole, senza elenchi>
CARD: <tipo> | <titolo di massimo 5 parole> | <testo di massimo 30 parole>
Scrivi da 2 a 5 righe CARD, una per riga. Tipi ammessi: concetto, esempio, passo, attenzione, dato. Includi di norma un concetto, un esempio per PMI e un passo successivo.`;

async function* sse(resp) {
  const reader = resp.body.getReader(); const dec = new TextDecoder(); let buf = '';
  for (;;) {
    const { value, done } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line.startsWith('data:')) yield line.slice(5).trim(); }
  }
}

let ctrl = null;
async function askLLM(q, parser) {
  ctrl = new AbortController();
  let resp;
  if (S.provider === 'openai') {
    resp = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: ctrl.signal,
      headers: { 'Authorization': 'Bearer ' + S.openaiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: S.openaiModel, stream: true, temperature: 0.5, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: q }] }) });
  } else {
    resp = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctrl.signal,
      headers: { 'x-api-key': S.anthropicKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' },
      body: JSON.stringify({ model: S.anthropicModel, max_tokens: 900, stream: true, system: SYSTEM, messages: [{ role: 'user', content: q }] }) });
  }
  if (!resp.ok) { let t = ''; try { t = (await resp.json()).error?.message || ''; } catch (e) {} throw new Error(`Errore ${resp.status} dal fornitore AI. ${t}`); }
  for await (const data of sse(resp)) {
    if (data === '[DONE]') break;
    try {
      const j = JSON.parse(data);
      const piece = S.provider === 'openai' ? (j.choices?.[0]?.delta?.content || '') : (j.type === 'content_block_delta' ? (j.delta?.text || '') : '');
      if (piece) parser.feed(piece);
    } catch (e) {}
  }
  parser.feed('', true);
}

function matchDemo(q) {
  const s = q.toLowerCase();
  let best = null, score = 0;
  for (const d of DEMO) {
    if (d.q.toLowerCase() === s) return d;
    const sc = d.keys.filter(k => s.includes(k)).length;
    if (sc > score) { score = sc; best = d; }
  }
  return best || DEMO_FALLBACK;
}
async function playDemo(q) {
  const d = matchDemo(q);
  await new Promise(r => setTimeout(r, 600));
  const parser = new StreamParser();
  parser.feed('VOCE: ' + d.voce + '\n', false);
  for (const c of d.cards) { await new Promise(r => setTimeout(r, 900)); if (busyToken.cancelled) return; parser.feed('CARD: ' + c.join(' | ') + '\n'); }
  parser.feed('', true);
}

let busyToken = { cancelled: false };
async function ask(q) {
  q = (q || '').trim(); if (!q) return;
  stopAll(); busyToken = { cancelled: false };
  await unlockAudio();
  $('qText').textContent = q; document.querySelector('.q-label').textContent = 'Domanda';
  showThinking();
  const live = (S.provider === 'openai' && S.openaiKey) || (S.provider === 'anthropic' && S.anthropicKey);
  try {
    if (live) await askLLM(q, new StreamParser()); else await playDemo(q);
  } catch (e) {
    if (e.name === 'AbortError') return;
    console.warn(e); stats.errors.push(e.message);
    showError(e.message + ' Passo alle risposte demo.');
    await playDemo(q);
  }
}
function stopAll() { busyToken.cancelled = true; if (ctrl) ctrl.abort(); ctrl = null; speech.stop(); }

// ---------------- Dettatura ----------------
function setupMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const btn = $('btnMic');
  if (!SR) { btn.disabled = true; btn.style.opacity = .4; $('micHint').textContent = 'Dettatura non supportata in questo browser: usa Google Chrome.'; return; }
  const rec = new SR(); rec.lang = 'it-IT'; rec.interimResults = true; rec.continuous = false;
  let on = false, finalText = '';
  rec.onstart = () => { on = true; finalText = ''; btn.classList.add('on'); $('micHint').textContent = 'Ti ascolto… parla pure.'; };
  rec.onresult = (ev) => {
    let interim = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript; }
    $('question').value = (finalText + ' ' + interim).trim();
  };
  rec.onerror = (e) => { $('micHint').textContent = e.error === 'not-allowed' ? 'Microfono bloccato: consenti l\'accesso dall\'icona nella barra degli indirizzi.' : 'Dettatura: ' + e.error; };
  rec.onend = () => { on = false; btn.classList.remove('on'); if (finalText.trim()) { $('micHint').textContent = ''; ask(finalText); } else if (!$('micHint').textContent.startsWith('Micro')) $('micHint').textContent = ''; };
  btn.onclick = () => { if (on) { rec.stop(); return; } stopAll(); unlockAudio(); try { rec.start(); } catch (e) {} };
}

// ---------------- Pannello impostazioni ----------------
function openSettings() {
  $('setProvider').value = S.provider; $('setOpenaiKey').value = S.openaiKey; $('setAnthropicKey').value = S.anthropicKey;
  $('setOpenaiModel').value = S.openaiModel; $('setAnthropicModel').value = S.anthropicModel; $('setVoice').value = S.voice;
  $('setAvatarMode').value = S.avatarMode;
  const m = Object.assign({}, CFG.avatar.image2d.mouth, S.mouth || {}); $('setMouth').value = `${m.x}, ${m.y}, ${m.w}`;
  $('settings').classList.remove('hidden');
}
function readSettingsForm() {
  S.provider = $('setProvider').value; S.openaiKey = $('setOpenaiKey').value.trim(); S.anthropicKey = $('setAnthropicKey').value.trim();
  S.openaiModel = $('setOpenaiModel').value.trim() || CFG.defaults.openaiModel; S.anthropicModel = $('setAnthropicModel').value.trim() || CFG.defaults.anthropicModel;
  S.voice = $('setVoice').value;
  const mm = $('setMouth').value.split(',').map(x => parseFloat(x));
  if (mm.length >= 3 && mm.every(x => !isNaN(x))) S.mouth = { x: mm[0], y: mm[1], w: mm[2] };
}
async function saveFromForm() {
  readSettingsForm();
  const newMode = $('setAvatarMode').value; const modeChanged = newMode !== S.avatarMode; S.avatarMode = newMode;
  const f = $('setAvatarFile').files[0];
  if (f) {
    S.avatarImage = await new Promise(res => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); const k = Math.min(1, 800 / Math.max(img.width, img.height)); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.88)); }; img.src = URL.createObjectURL(f); });
    S.avatarMode = '2d';
  }
  try { saveSettings(); } catch (e) { alert('Immagine troppo grande per essere salvata nel browser.'); }
  $('settings').classList.add('hidden'); updateBadge();
  avatar2d.init();
  if (modeChanged || f) { stopAll(); await setupAvatar(); }
}

// ---------------- Avvio ----------------
function init() {
  applyBrand(); updateBadge();
  DEMO.forEach(d => { const b = document.createElement('button'); b.textContent = d.q; b.onclick = () => { $('question').value = d.q; ask(d.q); }; $('quick').appendChild(b); });
  $('btnAsk').onclick = () => ask($('question').value);
  $('question').addEventListener('keydown', e => { if (e.key === 'Enter') ask($('question').value); });
  $('btnStop').onclick = stopAll;
  $('btnSettings').onclick = openSettings;
  $('settings').addEventListener('click', e => { if (e.target.id === 'settings') $('settings').classList.add('hidden'); });
  $('btnSaveSettings').onclick = saveFromForm;
  $('btnClearKeys').onclick = () => { S.openaiKey = ''; S.anthropicKey = ''; S.provider = 'demo'; saveSettings(); openSettings(); updateBadge(); };
  $('btnTestVoice').onclick = async () => { readSettingsForm(); await unlockAudio(); stopAll(); speech.push('Ciao, sono Athena, l\'assistente di iClub. Mi senti bene?'); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('settings').classList.add('hidden'); stopAll(); } });
  setupMic();
  setupAvatar();
}
window.athena.ask = ask; window.athena.settings = () => S; window.athena.avatar3d = avatar3d;
init();
