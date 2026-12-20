window.TALAS = window.TALAS || {};

// TALAŞ · Sesli Usta Asistanı (Web Speech API: tr-TR Sesli Komut + Sesli Anlatım)
// Atölyede eller doluyken "sıradaki parça", "tekrarla", "tamam/uygula", "önceki", "sustur"
// komutlarıyla 3B ekranda parçayı gösterir ve parça numarası, ölçü ve açılarını sesli okur.
window.TALAS.sesliUsta = (function(){
 'use strict';

 const STYLE_ID = 'talas-voice-usta-css';
 let recognition = null;
 let listening = false;
 let activeCtx = null; // { getPartInfo, nextPart, prevPart, triggerAction, containerEl }
 let hideTimer = null;

 function esc(v){
  return String(v === null || v === undefined ? '' : v)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;')
   .replace(/'/g, '&#39;');
 }

 function ensureStyles(){
  if(typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const st = document.createElement('style');
  st.id = STYLE_ID;
  st.textContent = [
   '.vu-card{position:absolute;top:48px;right:12px;z-index:26;width:min(330px,calc(100% - 24px));background:rgba(16,29,24,.95);color:#f5f0e2;border:2px solid #f5bc55;border-radius:11px;padding:10px 12px;box-shadow:0 10px 26px rgba(0,0,0,.48);backdrop-filter:blur(6px);display:flex;flex-direction:column;gap:6px}',
   '.vu-card[hidden]{display:none!important}',
   '.vu-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font:700 11px monospace;color:#ffd27d;text-transform:uppercase}',
   '.vu-title{font:700 14.5px/1.25 Georgia,serif;color:#fff}',
   '.vu-dims{font:700 13px/1.4 ui-monospace,Consolas,monospace;color:#8ff0bc;background:#111d18;padding:6px 8px;border-radius:6px;border:1px solid #355446}',
   '.vu-angles{font:600 12px/1.35 system-ui,sans-serif;color:#ffe0a3}',
   '.vu-note{font-size:12px;color:#c9d8cf;line-height:1.35}',
   '.vu-btns{display:flex;gap:6px;flex-wrap:wrap}',
   '.vu-btns button{flex:1;padding:5px 8px;font-size:11.5px;font-weight:700;border-radius:6px;background:#26372f;color:#f5eedc;border:1px solid #4c665a}',
   '.vu-btns button:hover{background:#f5bc55;color:#14241e;border-color:#f5bc55}',
   '.vu-mic-on{background:#b8381d!important;color:#fff!important;border-color:#f0785a!important;animation:vuPulse 1.4s ease-in-out infinite}',
   '@keyframes vuPulse{0%,100%{box-shadow:0 0 0 0 rgba(240,120,90,.55)}50%{box-shadow:0 0 0 6px rgba(240,120,90,0)}}',
   '@media(prefers-reduced-motion:reduce){.vu-mic-on{animation:none!important}}',
   '@media(max-width:640px){.vu-card{top:42px;left:10px;right:10px;width:auto}}'
  ].join('\n');
  document.head.appendChild(st);
 }

 function supportsSpeech(){
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
 }

 function supportsRecognition(){
  return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
 }

 function pickTurkishVoice(){
  if(!supportsSpeech()) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return voices.find(v => /^tr(-TR)?$/i.test(v.lang)) || voices.find(v => /turk/i.test(v.name || '')) || null;
 }

 function stopSpeaking(){
  if(supportsSpeech()){
   try{ window.speechSynthesis.cancel(); }catch(_){}
  }
 }

 function speak(text){
  if(!text || !supportsSpeech()) return false;
  try{
   window.speechSynthesis.cancel();
   const u = new SpeechSynthesisUtterance(String(text));
   u.lang = 'tr-TR';
   const a11yRate = window.TALAS && window.TALAS.erisilebilirlik ? Number(window.TALAS.erisilebilirlik.get().voiceRate) : 0.98;
   u.rate = Number.isFinite(a11yRate) && a11yRate >= 0.6 && a11yRate <= 1.5 ? a11yRate : 0.98;
   u.pitch = 1.0;
   const v = pickTurkishVoice();
   if(v) u.voice = v;
   window.speechSynthesis.speak(u);
   return true;
  }catch(_){
   return false;
  }
 }

 function formatPartSpeech(info){
  if(!info) return 'Şu anda okunacak aktif parça bilgisi bulunamadı.';
  const parts = [];
  if(info.prefix) parts.push(info.prefix);
  const codeTxt = info.code ? (info.code + ' numaralı ') : '';
  parts.push(codeTxt + (info.name || 'parça') + (info.qty ? (', ' + info.qty + ' adet') : '') + '.');
  const dims = [];
  if(info.length) dims.push('Boyu ' + info.length + ' milimetre');
  if(info.width) dims.push('eni ' + info.width + ' milimetre');
  if(info.thickness) dims.push('kalınlığı ' + info.thickness + ' milimetre');
  if(dims.length) parts.push(dims.join(', ') + '.');
  if(info.angleL || info.angleR){
   const aL = String(info.angleL || '90°').replace('°', ' derece');
   const aR = String(info.angleR || info.angleL || '90°').replace('°', ' derece');
   if(aL === aR) parts.push('İki uç açısı ' + aL + '.');
   else parts.push('Sol uç ' + aL + ', sağ uç ' + aR + '.');
  }
  if(info.hint) parts.push(info.hint);
  return parts.join(' ');
 }

 function renderVisualCard(info, statusLabel){
  ensureStyles();
  if(!activeCtx || !activeCtx.containerEl) return;
  let card = activeCtx.containerEl.querySelector('#vu-live-card');
  if(!card){
   card = document.createElement('div');
   card.id = 'vu-live-card';
   card.className = 'vu-card';
   card.setAttribute('role', 'status');
   card.setAttribute('aria-live', 'polite');
   activeCtx.containerEl.appendChild(card);
  }
  card.hidden = false;
  const dimsLine = [
   info && info.length ? ('Boy: ' + info.length + ' mm') : null,
   info && info.width ? ('En: ' + info.width + ' mm') : null,
   info && info.thickness ? ('Kal: ' + info.thickness + ' mm') : null
  ].filter(Boolean).join(' · ') || 'Ölçü bilgisi ekranda';
  const angLine = info && (info.angleL || info.angleR)
   ? ('📐 Açı: Sol ' + (info.angleL || '90°') + ' / Sağ ' + (info.angleR || info.angleL || '90°'))
   : '';

  card.innerHTML =
   '<div class="vu-top"><span>🎙 Sesli Usta · ' + esc(statusLabel || (listening ? 'Dinliyor' : 'Hazır')) + '</span><button type="button" id="vu-close" style="padding:2px 6px;font-size:11px;border:none;background:transparent;color:#ffd27d">✕</button></div>' +
   '<div class="vu-title">' + esc((info && info.code ? info.code + ' · ' : '') + (info && info.name ? info.name : 'Sıradaki Adım')) + (info && info.qty ? (' (' + info.qty + ' adet)') : '') + '</div>' +
   '<div class="vu-dims">' + esc(dimsLine) + '</div>' +
   (angLine ? '<div class="vu-angles">' + esc(angLine) + '</div>' : '') +
   (info && info.hint ? '<div class="vu-note">' + esc(info.hint) + '</div>' : '') +
   '<div class="vu-btns">' +
    '<button type="button" id="vu-prev">◀ Önceki</button>' +
    '<button type="button" id="vu-repeat">🔊 Tekrar Oku</button>' +
    '<button type="button" id="vu-next">Sıradaki ▶</button>' +
   '</div>';

  const cBtn = card.querySelector('#vu-close');
  if(cBtn) cBtn.onclick = () => { stopSpeaking(); card.hidden = true; };
  const pBtn = card.querySelector('#vu-prev');
  if(pBtn) pBtn.onclick = () => handleCommand('önceki parça');
  const rBtn = card.querySelector('#vu-repeat');
  if(rBtn) rBtn.onclick = () => handleCommand('tekrarla');
  const nBtn = card.querySelector('#vu-next');
  if(nBtn) nBtn.onclick = () => handleCommand('sıradaki parça');

  if(hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
   if(card && !listening) card.hidden = true;
  }, 14000);
 }

 function parseCommand(raw){
  const t = String(raw || '').toLocaleLowerCase('tr-TR').trim();
  if(!t) return 'unknown';
  if(/sustur|sessiz|kapat|dur\b|sus\b/.test(t)) return 'stop';
  if(/sıradaki|sonraki|ileri|hangi parça|ne yapacağ|devam|geç\b|başla/.test(t)) return 'next';
  if(/önceki|geri/.test(t)) return 'prev';
  if(/tamam|yaptım|uygula|kestim|onayla|bitir/.test(t)) return 'action';
  if(/tekrar|oku|ölçü|açı|kaç milim|boyu kaç|numara/.test(t)) return 'repeat';
  return 'unknown';
 }

 function handleCommand(raw){
  if(!activeCtx) return { ok: false, intent: 'none' };
  const intent = parseCommand(raw);
  if(intent === 'stop'){
   stopSpeaking();
   if(listening) stopListening();
   return { ok: true, intent };
  }
  if(intent === 'next'){
   const info = typeof activeCtx.nextPart === 'function' ? activeCtx.nextPart() : (activeCtx.getPartInfo ? activeCtx.getPartInfo() : null);
   const msg = formatPartSpeech(Object.assign({ prefix: 'Sıradaki parça' }, info || {}));
   renderVisualCard(info, 'Sıradaki Parça');
   speak(msg);
   return { ok: true, intent, info, spoken: msg };
  }
  if(intent === 'prev'){
   const info = typeof activeCtx.prevPart === 'function' ? activeCtx.prevPart() : (activeCtx.getPartInfo ? activeCtx.getPartInfo() : null);
   const msg = formatPartSpeech(Object.assign({ prefix: 'Önceki parça' }, info || {}));
   renderVisualCard(info, 'Önceki Parça');
   speak(msg);
   return { ok: true, intent, info, spoken: msg };
  }
  if(intent === 'action'){
   const res = typeof activeCtx.triggerAction === 'function' ? activeCtx.triggerAction() : null;
   const info = activeCtx.getPartInfo ? activeCtx.getPartInfo() : null;
   const msg = (res && res.spoken) ? res.spoken : ('Uygulandı. ' + formatPartSpeech(info));
   renderVisualCard(info, 'Uygulandı');
   speak(msg);
   return { ok: true, intent, info, spoken: msg };
  }
  if(intent === 'repeat'){
   const info = activeCtx.getPartInfo ? activeCtx.getPartInfo() : null;
   const msg = formatPartSpeech(info);
   renderVisualCard(info, 'Ölçü & Açı');
   speak(msg);
   return { ok: true, intent, info, spoken: msg };
  }
  return { ok: false, intent: 'unknown' };
 }

 function updateMicButtons(){
  document.querySelectorAll('[data-vu-mic]').forEach(btn => {
   btn.classList.toggle('vu-mic-on', listening);
   btn.setAttribute('aria-pressed', String(listening));
   btn.textContent = listening ? '🎙 Dinliyor…' : '🎤 Sesli Usta';
  });
 }

 function stopListening(){
  listening = false;
  if(recognition){
   try{ recognition.onend = null; recognition.stop(); }catch(_){}
   recognition = null;
  }
  updateMicButtons();
 }

 function startListening(){
  if(!supportsRecognition()){
   // Mikrofon tanıma desteklenmiyorsa yine de aktif parçayı görsel + sesli oku!
   const info = activeCtx && activeCtx.getPartInfo ? activeCtx.getPartInfo() : null;
   renderVisualCard(info, 'Tarayıcı sesli komutu desteklemiyor — dokunarak dinle');
   speak(formatPartSpeech(info));
   return false;
  }
  stopListening();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = 'tr-TR';
  recognition.continuous = true;
  recognition.interimResults = false;
  listening = true;
  updateMicButtons();

  const initInfo = activeCtx && activeCtx.getPartInfo ? activeCtx.getPartInfo() : null;
  renderVisualCard(initInfo, 'Dinliyor · “Sıradaki parça” de');
  speak('Sesli usta hazır. Sıradaki parça, tekrarla veya uygula diyebilirsin.');

  recognition.onresult = e => {
   const last = e.results && e.results[e.results.length - 1];
   const transcript = last && last[0] ? last[0].transcript : '';
   if(transcript) handleCommand(transcript);
  };
  recognition.onerror = () => {
   stopListening();
  };
  recognition.onend = () => {
   if(listening && recognition){
    try{ recognition.start(); }catch(_){ stopListening(); }
   }
  };
  try{
   recognition.start();
   return true;
  }catch(_){
   stopListening();
   return false;
  }
 }

 function toggleListening(){
  if(listening){ stopListening(); stopSpeaking(); return false; }
  return startListening();
 }

 function attach(ctx){
  ensureStyles();
  activeCtx = ctx || null;
  updateMicButtons();
 }

 function detach(){
  stopListening();
  stopSpeaking();
  if(hideTimer){ clearTimeout(hideTimer); hideTimer = null; }
  activeCtx = null;
 }

 function speakCurrent(){
  return handleCommand('tekrarla');
 }

 return {
  attach,
  detach,
  toggleListening,
  startListening,
  stopListening,
  speakCurrent,
  speak,
  stopSpeaking,
  handleCommand,
  parseCommand,
  formatPartSpeech,
  isListening: () => listening,
  supportsSpeech,
  supportsRecognition
 };
})();
