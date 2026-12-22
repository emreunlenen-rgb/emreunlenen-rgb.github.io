window.TALAS = window.TALAS || {};

// TALAŞ V2 · Dijital Usta (Push-to-Talk Sesli Rehber + Metin Alternatifi + Kaynak Gösterme)
// KURAL: Mikrofon izni ASLA otomatik istenmez; yalnızca kullanıcı açıkça "🎙 Bas-Konuş" düğmesine bastığında istenir.
window.TALAS.sesliUsta = (function(){
 'use strict';

 let activeContext = null;
 let listening = false;
 let recognition = null;
 let panelOpen = false;
 let lastReply = '';

 function supportsSpeech(){
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
 }

 function supportsRecognition(){
  return typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
 }

 function speak(text){
  if(!supportsSpeech() || !text) return;
  try{
   window.speechSynthesis.cancel();
   const u = new SpeechSynthesisUtterance(String(text));
   u.lang = 'tr-TR';
   u.rate = 1.0;
   window.speechSynthesis.speak(u);
  }catch(_){}
 }

 function stopSpeaking(){
  if(supportsSpeech()){ try{ window.speechSynthesis.cancel(); }catch(_){} }
 }

 function formatPartSpeech(p){
  if(!p) return 'Aktif parça seçili değil.';
  const aL = String(p.angleL || '90°').replace('°', ' derece');
  const aR = String(p.angleR || '90°').replace('°', ' derece');
  return 'Parça ' + (p.code || '') + ', ' + (p.name || '') + '. Adet ' + (p.qty || 1) +
   '. Boy ' + (p.length || 0) + ' milimetre, en ' + (p.width || 0) + ' milimetre, kalınlık ' + (p.thickness || 18) +
   ' milimetre. Sol açı ' + aL + ', sağ açı ' + aR + '.';
 }

 function parseCommand(raw){
  const t = String(raw || '').toLowerCase().trim();
  if(/sıradaki|sonraki|ileri/.test(t)) return 'next';
  if(/önceki|geri/.test(t)) return 'prev';
  if(/tamam|uyguladım|bitti|onayla/.test(t)) return 'action';
  if(/tekrar|oku|söyle/.test(t)) return 'repeat';
  return 'question';
 }

 function handleCommand(raw){
  const cmd = parseCommand(raw);
  if(activeContext){
   if(cmd === 'next' && typeof activeContext.onNext === 'function'){
    const r = activeContext.onNext();
    if(r && r.spoken){ lastReply = r.spoken; speak(r.spoken); }
    return { cmd, spoken: lastReply };
   }
   if(cmd === 'prev' && typeof activeContext.onPrev === 'function'){
    const r = activeContext.onPrev();
    if(r && r.spoken){ lastReply = r.spoken; speak(r.spoken); }
    return { cmd, spoken: lastReply };
   }
   if(cmd === 'action' && typeof activeContext.onAction === 'function'){
    const r = activeContext.onAction();
    if(r && r.spoken){ lastReply = r.spoken; speak(r.spoken); }
    return { cmd, spoken: lastReply };
   }
  }
  const part = (activeContext && typeof activeContext.getCurrentPart === 'function') ? activeContext.getCurrentPart() : null;
  const ctx = {
   title: activeContext && activeContext.title,
   part,
   machineRunning: activeContext && typeof activeContext.isMachineRunning === 'function' ? activeContext.isMachineRunning() : false
  };
  const res = window.TALAS.aiKopru ? window.TALAS.aiKopru.askTutor(raw, ctx) : { ok: true, answer: formatPartSpeech(part), source: 'Proje Verisi' };
  lastReply = res.answer;
  renderCard(res.answer, res.source);
  speak(res.answer);
  return { cmd, answer: res.answer, source: res.source };
 }

 function ensureCard(){
  let card = document.getElementById('vu-live-card');
  if(!card){
   card = document.createElement('section');
   card.id = 'vu-live-card';
   card.setAttribute('aria-live', 'polite');
   card.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:900;width:min(360px,92vw);background:#1b231e;color:#f4f0e8;border:1px solid #d5a15f;border-radius:12px;padding:12px 14px;box-shadow:0 16px 36px rgba(0,0,0,.38);font-size:13px';
   document.body.appendChild(card);
  }
  return card;
 }

 function renderCard(answerText, sourceText){
  const card = ensureCard();
  panelOpen = true;
  const part = (activeContext && typeof activeContext.getCurrentPart === 'function') ? activeContext.getCurrentPart() : null;
  const head = part ? ((part.code || '') + ' · ' + (part.name || '')) : 'Dijital Usta · Bağlamlı Rehber';
  card.innerHTML =
   '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">' +
    '<strong style="color:#f5d48c">🎙 Dijital Usta</strong>' +
    '<button type="button" id="vu-close-btn" style="padding:3px 8px;font-size:12px;background:#2b362f;color:#f4f0e8;border:1px solid #4c5e53;border-radius:6px">Kapat ×</button>' +
   '</div>' +
   '<div style="font-size:12px;color:#b8c7be;margin-bottom:6px">' + head + '</div>' +
   '<div id="vu-answer-box" style="background:#121815;border:1px solid #35443b;border-radius:8px;padding:8px 10px;margin-bottom:8px;line-height:1.45">' +
    (answerText || 'Sıradaki parça, açı, ölçü veya hata kurtarma hakkında yazabilir ya da Bas-Konuş ile sorabilirsin.') +
    (sourceText ? '<div style="margin-top:5px;font-size:11px;color:#d5a15f">Kaynak: ' + sourceText + '</div>' : '') +
   '</div>' +
   '<form id="vu-ask-form" style="display:flex;gap:6px;margin-bottom:6px">' +
    '<input id="vu-ask-input" placeholder="Örn: Dördüncü parçanın sağ açısı kaç?" style="flex:1;padding:6px 8px;font-size:12.5px;background:#253029;color:#fff;border:1px solid #4c5e53;border-radius:6px;margin:0">' +
    '<button type="submit" style="padding:6px 10px;font-size:12.5px;background:#52634F;color:#fff;border:none;border-radius:6px">Sor</button>' +
   '</form>' +
   '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
    '<button type="button" id="vu-ptt-btn" style="padding:5px 9px;font-size:12px;background:#d5a15f;color:#1b1610;border:none;border-radius:6px;font-weight:700">' + (listening ? '⏹ Dinlemeyi Durdur' : '🎙 Bas-Konuş (Mikrofon)') + '</button>' +
    '<button type="button" id="vu-repeat-btn" style="padding:5px 9px;font-size:12px;background:#2b362f;color:#f4f0e8;border:1px solid #4c5e53;border-radius:6px">🔊 Tekrar Oku</button>' +
    '<button type="button" id="vu-stop-btn" style="padding:5px 9px;font-size:12px;background:#2b362f;color:#f4f0e8;border:1px solid #4c5e53;border-radius:6px">⏹ Sesi Durdur</button>' +
   '</div>';

  card.querySelector('#vu-close-btn').addEventListener('click', () => { stopListening(); stopSpeaking(); card.remove(); panelOpen = false; });
  card.querySelector('#vu-ask-form').addEventListener('submit', e => {
   e.preventDefault();
   const inp = card.querySelector('#vu-ask-input');
   if(inp && inp.value.trim()) handleCommand(inp.value.trim());
  });
  card.querySelector('#vu-ptt-btn').addEventListener('click', () => {
   if(listening) stopListening(); else startListening();
  });
  card.querySelector('#vu-repeat-btn').addEventListener('click', () => speakCurrent());
  card.querySelector('#vu-stop-btn').addEventListener('click', () => stopSpeaking());
 }

 function startListening(){
  if(!supportsRecognition()){
   renderCard('Bu tarayıcıda ses tanıma desteklenmiyor; yukarıdaki metin kutusundan Dijital Usta\'ya yazarak sorabilirsin.', 'Metin Alternatifi');
   return false;
  }
  try{
   const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
   recognition = new SR();
   recognition.lang = 'tr-TR';
   recognition.interimResults = false;
   recognition.maxAlternatives = 1;
   listening = true;
   renderCard('Dinliyorum… Sorunu söyle (ör. "sıradaki parça", "açı kaç", "yanlış kestim").', 'Push-to-Talk Aktif');
   recognition.onresult = ev => {
    listening = false;
    const text = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
    if(text) handleCommand(text);
   };
   recognition.onerror = () => {
    listening = false;
    renderCard('Mikrofon izni alınamadı veya ses algılanamadı. Metin kutusuyla devam edebilirsin.', 'Mikrofon Durumu');
   };
   recognition.onend = () => { listening = false; };
   recognition.start();
   return true;
  }catch(_){
   listening = false;
   return false;
  }
 }

 function stopListening(){
  listening = false;
  if(recognition){ try{ recognition.stop(); }catch(_){} recognition = null; }
 }

 function toggleListening(){
  if(panelOpen){
   const card = document.getElementById('vu-live-card');
   if(card) card.remove();
   panelOpen = false;
   stopListening();
   stopSpeaking();
  }else{
   renderCard();
  }
 }

 function speakCurrent(){
  const part = (activeContext && typeof activeContext.getCurrentPart === 'function') ? activeContext.getCurrentPart() : null;
  const txt = part ? formatPartSpeech(part) : (lastReply || 'Dijital Usta hazır.');
  renderCard(txt, activeContext ? activeContext.title : 'Dijital Usta');
  speak(txt);
 }

 function attach(ctx){ activeContext = ctx || null; }
 function detach(){
  stopListening();
  stopSpeaking();
  activeContext = null;
  const card = document.getElementById('vu-live-card');
  if(card) card.remove();
  panelOpen = false;
 }

 function renderButtonHtml(micId, readId){
  return '<button type="button" class="btn-dark" id="' + (micId || 'ws-voice-mic') + '">🎙 Dijital Usta</button>' +
   (readId ? '<button type="button" class="btn-dark" id="' + readId + '">🔊 Oku</button>' : '');
 }

 return {
  attach,
  detach,
  renderButtonHtml,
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
  isComingSoon: () => false,
  supportsSpeech,
  supportsRecognition
 };
})();
