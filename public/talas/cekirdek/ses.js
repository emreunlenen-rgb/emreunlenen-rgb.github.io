window.TALAS = window.TALAS || {};

// Harici dosya gerektirmeyen prosedurel Web Audio atolye ses motoru (talaş/testere, matkap, ahsap oturma, olcum)
window.TALAS.ses = (function(){
 const PREF_KEY = 'talas.ses.1';
 let enabled = true;
 let ac = null;

 try{
  const saved = localStorage.getItem(PREF_KEY);
  if(saved === '0') enabled = false;
 }catch(_){}

 function ensureCtx(){
  if(!enabled) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if(!Ctx) return null;
  if(!ac){
   try{ ac = new Ctx(); }catch(_){ return null; }
  }
  if(ac.state === 'suspended'){
   try{ ac.resume(); }catch(_){}
  }
  return ac;
 }

 function tone(freq, dur, type, gainVal, delay, endFreq){
  const ctx = ensureCtx();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if(endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gainVal || 0.08, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
 }

 function noiseBurst(dur, filterFreq, q, gainVal, delay){
  const ctx = ensureCtx();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for(let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const flt = ctx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(filterFreq || 1400, t0);
  flt.Q.setValueAtTime(q || 1.4, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(ctx.destination);
  src.start(t0);
 }

 function play(kind){
  if(!enabled) return;
  if(kind === 'cut'){
   noiseBurst(0.22, 1650, 1.8, 0.14, 0);
   tone(190, 0.16, 'sawtooth', 0.04, 0, 110);
   tone(420, 0.07, 'triangle', 0.05, 0.16, 260);
  }else if(kind === 'drill'){
   noiseBurst(0.18, 950, 2.2, 0.1, 0);
   tone(280, 0.16, 'triangle', 0.05, 0, 210);
   tone(760, 0.05, 'sine', 0.04, 0.15);
  }else if(kind === 'plane'){
   // Planya talas siyirma sesi
   noiseBurst(0.28, 2200, 0.9, 0.11, 0);
   tone(320, 0.22, 'sine', 0.03, 0, 180);
  }else if(kind === 'router'){
   // Yuksek devirli freze bicagi sesi
   noiseBurst(0.26, 2600, 2.6, 0.1, 0);
   tone(540, 0.24, 'sawtooth', 0.032, 0, 480);
  }else if(kind === 'snap'){
   // Sicak ahsap oturma tiklamasi
   tone(240, 0.08, 'triangle', 0.11, 0, 130);
   tone(520, 0.07, 'sine', 0.06, 0.03, 660);
  }else if(kind === 'tick'){
   tone(880, 0.04, 'sine', 0.04, 0, 720);
  }else if(kind === 'ok'){
   tone(523.25, 0.11, 'triangle', 0.08, 0);
   tone(659.25, 0.14, 'triangle', 0.08, 0.09);
  }else if(kind === 'fanfare'){
   tone(523.25, 0.12, 'triangle', 0.08, 0);
   tone(659.25, 0.12, 'triangle', 0.08, 0.09);
   tone(783.99, 0.22, 'triangle', 0.09, 0.18);
  }else if(kind === 'err'){
   tone(190, 0.13, 'triangle', 0.08, 0, 140);
  }
 }

 function isEnabled(){ return enabled; }

 function toggle(){
  enabled = !enabled;
  try{ localStorage.setItem(PREF_KEY, enabled ? '1' : '0'); }catch(_){}
  if(enabled) play('tick');
  return enabled;
 }

 return { play, isEnabled, toggle };
})();
