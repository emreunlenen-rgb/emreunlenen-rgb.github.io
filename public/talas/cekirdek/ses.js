window.TALAS = window.TALAS || {};

// TALAŞ · Sonik Marka Kimliği ve Akustik Atölye Ses Motoru
// Tek olay tablosu, ayrı fiziksel/bildirim/rehber kanalları, ses yığılması koruması ve
// Re4 – La4 – Fa#4 – Re5 (1:1:1:3) Marimba marka motifi.
window.TALAS.ses = (function(){
 'use strict';

 const PREF_KEY = 'talas.ses.1';
 const CH_KEY = 'talas.ses.kanallar.1';

 // Marka Marimba Motifi: Re4 (293.66) · La4 (440.00) · Fa#4 (369.99) · Re5 (587.33), süre oranı 1:1:1:3
 const BRAND_MOTIF = [
  { note: 'Re4', freq: 293.66, ratio: 1 },
  { note: 'La4', freq: 440.00, ratio: 1 },
  { note: 'Fa#4', freq: 369.99, ratio: 1 },
  { note: 'Re5', freq: 587.33, ratio: 3 }
 ];

 // Tek Olay Tablosu (tüm play() çağrıları burada eşlenir)
 const EVENT_TABLE = {
  tick:    { channel: 'physical',     cooldownMs: 45 },
  pick:    { channel: 'physical',     cooldownMs: 65 },
  thud:    { channel: 'physical',     cooldownMs: 80 },
  cut:     { channel: 'physical',     cooldownMs: 140 },
  plane:   { channel: 'physical',     cooldownMs: 140 },
  drill:   { channel: 'physical',     cooldownMs: 140 },
  router:  { channel: 'physical',     cooldownMs: 140 },
  snap:    { channel: 'notification', cooldownMs: 90 },  // Birleşim: Re4–La4 (tam beşli)
  ok:      { channel: 'notification', cooldownMs: 90 },  // Doğru işlem: Re4–Fa#4 (konsonant)
  err:     { channel: 'notification', cooldownMs: 110 }, // Hatalı işlem: Mi4–Fa4 (kısa, yumuşak disonant)
  fanfare: { channel: 'notification', cooldownMs: 250 }, // Ürün bitişi: tam marka motifi (1:1:1:3)
  safety:  { channel: 'guide',        cooldownMs: 160 }  // Güvenlik uyarısı: iki woodblock vuruşu
 };

 let enabled = true;
 let channels = { physical: true, notification: true, guide: true };
 let ac = null;
 let dryBus = null;
 let wetBus = null;
 let noiseBuf = null;
 let unlocked = false;
 const lastPlayedAt = {};

 try{
  const saved = localStorage.getItem(PREF_KEY);
  if(saved === '0') enabled = false;
  const chRaw = JSON.parse(localStorage.getItem(CH_KEY) || 'null');
  if(chRaw && typeof chRaw === 'object'){
   channels = Object.assign(channels, chRaw);
  }
 }catch(_){}

 function saveChannels(){
  try{ localStorage.setItem(CH_KEY, JSON.stringify(channels)); }catch(_){}
 }

 // İlk kullanıcı etkileşiminden sonra sesi aç
 function markUserGesture(){
  unlocked = true;
  if(ac && ac.state === 'suspended'){
   try{ ac.resume(); }catch(_){}
  }
 }
 if(typeof window !== 'undefined'){
  window.addEventListener('pointerdown', markUserGesture, { once: true, passive: true });
  window.addEventListener('keydown', markUserGesture, { once: true, passive: true });
 }

 function buildWoodRoomIR(ctx){
  const dur = 0.52;
  const len = Math.floor(ctx.sampleRate * dur);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for(let ch = 0; ch < 2; ch++){
   const data = ir.getChannelData(ch);
   let lp = 0;
   for(let i = 0; i < len; i++){
    const t = i / len;
    const white = Math.random() * 2 - 1;
    lp = lp + (0.14 + (1 - t) * 0.22) * (white - lp);
    data[i] = lp * Math.pow(1 - t, 2.8) * 0.6;
   }
  }
  return ir;
 }

 function buildPinkNoise(ctx){
  const len = ctx.sampleRate * 1.2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for(let i = 0; i < len; i++){
   const w = Math.random() * 2 - 1;
   b0 = 0.997 * b0 + w * 0.029;
   b1 = 0.985 * b1 + w * 0.032;
   b2 = 0.950 * b2 + w * 0.048;
   d[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.09) * 1.6));
  }
  return buf;
 }

 function ensureStudio(){
  if(!enabled) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if(!Ctx) return null;
  if(!ac){
   try{
    ac = new Ctx();
    const master = ac.createGain();
    master.gain.value = 0.9;
    const warmth = ac.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 6600;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3.0;

    dryBus = ac.createGain();
    dryBus.gain.value = 0.86;
    const conv = ac.createConvolver();
    conv.buffer = buildWoodRoomIR(ac);
    wetBus = ac.createGain();
    wetBus.gain.value = 0.24;

    dryBus.connect(warmth);
    wetBus.connect(conv);
    conv.connect(warmth);
    warmth.connect(comp);
    comp.connect(master);
    master.connect(ac.destination);
    noiseBuf = buildPinkNoise(ac);
   }catch(_){
    ac = null;
    return null;
   }
  }
  if(ac.state === 'suspended' && unlocked){
   try{ ac.resume(); }catch(_){}
  }
  return ac;
 }

 function routeNode(ctx, node, wetAmt, panVal){
  let out = node;
  if(typeof ctx.createStereoPanner === 'function' && panVal){
   const p = ctx.createStereoPanner();
   p.pan.value = Math.max(-0.8, Math.min(0.8, panVal));
   node.connect(p);
   out = p;
  }
  out.connect(dryBus);
  if(wetAmt > 0){
   const send = ctx.createGain();
   send.gain.value = wetAmt;
   out.connect(send);
   send.connect(wetBus);
  }
 }

 // Woodblock / ahşap rezonans vuruşu (1.0 · 2.76 · 5.40)
 function woodResonance(baseHz, decay, gainVal, delay, pan, hardness){
  const ctx = ensureStudio();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const hard = hardness || 0.6;
  [{ mult: 1.0, amp: 1.0, dec: decay }, { mult: 2.76, amp: 0.34 * hard, dec: decay * 0.4 }, { mult: 5.4, amp: 0.12 * hard, dec: decay * 0.18 }].forEach(p => {
   const osc = ctx.createOscillator();
   const g = ctx.createGain();
   osc.type = 'sine';
   osc.frequency.setValueAtTime(baseHz * p.mult * 1.02, t0);
   osc.frequency.exponentialRampToValueAtTime(Math.max(30, baseHz * p.mult), t0 + 0.015);
   g.gain.setValueAtTime(0.0001, t0);
   g.gain.linearRampToValueAtTime((gainVal || 0.15) * p.amp, t0 + 0.0025);
   g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dec);
   osc.connect(g);
   routeNode(ctx, g, 0.3, pan);
   osc.start(t0);
   osc.stop(t0 + p.dec + 0.03);
  });
 }

 // Marimba / ksilofon bar tınısı (1.0 temel + 4.0 karakteristik marimba üst tonu)
 function marimbaNote(freq, dur, gainVal, delay, pan){
  const ctx = ensureStudio();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  [{ m: 1.0, a: 1.0, d: dur }, { m: 4.0, a: 0.24, d: dur * 0.32 }, { m: 9.2, a: 0.06, d: dur * 0.12 }].forEach(h => {
   const osc = ctx.createOscillator();
   const g = ctx.createGain();
   osc.type = 'sine';
   osc.frequency.setValueAtTime(freq * h.m, t0);
   g.gain.setValueAtTime(0.0001, t0);
   g.gain.linearRampToValueAtTime((gainVal || 0.11) * h.a, t0 + 0.004);
   g.gain.exponentialRampToValueAtTime(0.0001, t0 + h.d);
   osc.connect(g);
   routeNode(ctx, g, 0.45, pan);
   osc.start(t0);
   osc.stop(t0 + h.d + 0.03);
  });
 }

 function shapedNoise(dur, fStart, fEnd, q, gainVal, delay, pan){
  const ctx = ensureStudio();
  if(!ctx || !noiseBuf) return;
  const t0 = ctx.currentTime + (delay || 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const flt = ctx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(fStart, t0);
  if(fEnd && fEnd !== fStart) flt.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), t0 + dur);
  flt.Q.value = q || 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gainVal || 0.12, t0 + Math.min(0.04, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt); flt.connect(g);
  routeNode(ctx, g, 0.3, pan);
  src.start(t0, Math.random() * 0.4, dur + 0.03);
 }

 function warmMotor(fStart, fEnd, dur, gainVal, delay){
  const ctx = ensureStudio();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(fStart, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gainVal || 0.05, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  routeNode(ctx, g, 0.2, 0);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
 }

 function play(kind, intensity){
  if(!enabled) return false;
  const spec = EVENT_TABLE[kind];
  if(!spec) return false;
  if(!channels[spec.channel]) return false;

  // Ses yığılması önleme (anti-stacking debounce)
  const now = performance.now ? performance.now() : Date.now();
  if(lastPlayedAt[kind] && (now - lastPlayedAt[kind]) < spec.cooldownMs) return false;
  lastPlayedAt[kind] = now;

  const v = typeof intensity === 'number' ? Math.max(0.15, Math.min(1, intensity)) : 0.7;

  if(kind === 'tick'){
   woodResonance(940, 0.04, 0.07, 0, 0, 0.55);
  }else if(kind === 'pick'){
   woodResonance(210, 0.08, 0.10, 0, -0.05, 0.48);
  }else if(kind === 'thud'){
   woodResonance(92 + v * 26, 0.16, 0.12 + v * 0.14, 0, 0, 0.5);
  }else if(kind === 'cut'){
   shapedNoise(0.32, 1250, 2100, 1.35, 0.15, 0, -0.05);
   warmMotor(138, 108, 0.30, 0.055, 0);
   woodResonance(265, 0.11, 0.13, 0.26, 0.10, 0.72);
  }else if(kind === 'plane'){
   shapedNoise(0.34, 1500, 2800, 0.85, 0.14, 0, -0.08);
   woodResonance(195, 0.10, 0.06, 0.02, 0, 0.32);
  }else if(kind === 'drill'){
   warmMotor(165, 122, 0.26, 0.058, 0);
   shapedNoise(0.24, 780, 1180, 1.8, 0.11, 0.01, 0);
   woodResonance(420, 0.06, 0.08, 0.22, 0, 0.65);
  }else if(kind === 'router'){
   warmMotor(290, 235, 0.32, 0.045, 0);
   shapedNoise(0.32, 1950, 2450, 1.9, 0.10, 0, 0);
  }else if(kind === 'ok'){
   // Doğru işlem: konsonant Re4 – Fa#4
   marimbaNote(293.66, 0.28, 0.11, 0.00, -0.10);
   marimbaNote(369.99, 0.38, 0.11, 0.10, 0.10);
  }else if(kind === 'snap'){
   // Başarılı montaj / birleşim: tam beşli Re4 – La4
   woodResonance(250, 0.08, 0.12, 0, 0, 0.7);
   marimbaNote(293.66, 0.26, 0.09, 0.02, -0.12);
   marimbaNote(440.00, 0.38, 0.10, 0.11, 0.12);
  }else if(kind === 'err'){
   // Hatalı işlem: kısa ve yumuşak hafif disonant Mi4 – Fa4
   marimbaNote(329.63, 0.16, 0.09, 0.00, -0.08);
   marimbaNote(349.23, 0.20, 0.085, 0.09, 0.08);
  }else if(kind === 'fanfare'){
   // Tamamlanan üretim: tam marka motifi Re4 – La4 – Fa#4 – Re5 (süre oranı 1 : 1 : 1 : 3)
   const unit = 0.14;
   let t = 0;
   BRAND_MOTIF.forEach((m, idx) => {
    const dur = unit * m.ratio * 2.2;
    marimbaNote(m.freq, dur, idx === 3 ? 0.12 : 0.10, t, (idx - 1.5) * 0.12);
    t += unit * m.ratio;
   });
  }else if(kind === 'safety'){
   // Güvenlik uyarısı: belirgin iki woodblock vuruşu
   woodResonance(780, 0.085, 0.18, 0.00, -0.08, 0.85);
   woodResonance(920, 0.095, 0.19, 0.13, 0.08, 0.88);
  }
  return true;
 }

 function isEnabled(){ return enabled; }

 function toggle(){
  enabled = !enabled;
  try{ localStorage.setItem(PREF_KEY, enabled ? '1' : '0'); }catch(_){}
  if(enabled){ unlocked = true; play('tick'); }
  return enabled;
 }

 function setChannel(ch, on){
  if(!(ch in channels)) return false;
  channels[ch] = !!on;
  saveChannels();
  return true;
 }

 function getChannels(){
  return Object.assign({}, channels);
 }

 return {
  EVENT_TABLE,
  BRAND_MOTIF,
  play,
  isEnabled,
  toggle,
  setChannel,
  getChannels
 };
})();
