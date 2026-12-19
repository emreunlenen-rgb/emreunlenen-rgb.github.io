window.TALAS = window.TALAS || {};

// TALAŞ Ultra-Lüks Akustik Atölye Ses Motoru (Harici dosya gerektirmez)
// Stereo ahşap oda yankısı (ConvolverNode), modal ahşap rezonansı (1 / 2.76 / 5.40),
// yumuşak stüdyo kompresörü ve doğal enstrümantal tınılarla sentezlenir.
window.TALAS.ses = (function(){
 const PREF_KEY = 'talas.ses.1';
 let enabled = true;
 let ac = null;
 let dryBus = null;
 let wetBus = null;
 let noiseBuf = null;

 try{
  const saved = localStorage.getItem(PREF_KEY);
  if(saved === '0') enabled = false;
 }catch(_){}

 // Sıcak ahşap atölye odası dürtü yanıtı (stereo algorithmic reverb IR)
 function buildWoodRoomIR(ctx){
  const dur = 0.62;
  const len = Math.floor(ctx.sampleRate * dur);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for(let ch = 0; ch < 2; ch++){
   const data = ir.getChannelData(ch);
   let lp = 0;
   for(let i = 0; i < len; i++){
    const t = i / len;
    const white = Math.random() * 2 - 1;
    // Ahşap yüzey emilimi: tizleri zamanla yumuşatan tek kutuplu alçak geçiren
    const damp = 0.14 + (1 - t) * 0.24;
    lp = lp + damp * (white - lp);
    // Erken yansıma parıltısı + ipeksi üstel sönüm
    const early = (i === Math.floor(ctx.sampleRate * (0.011 + ch * 0.004)) || i === Math.floor(ctx.sampleRate * (0.023 + ch * 0.005))) ? 0.45 : 0;
    const env = Math.pow(1 - t, 2.8);
    data[i] = lp * env * 0.65 + early * 0.3;
   }
  }
  return ir;
 }

 // Pembe/kahverengi ağırlıklı doğal gürültü tamponu (dijital tıslamayı önler)
 function buildPinkNoise(ctx){
  const len = ctx.sampleRate * 1.5;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
  for(let i = 0; i < len; i++){
   const w = Math.random() * 2 - 1;
   b0 = 0.997 * b0 + w * 0.029;
   b1 = 0.985 * b1 + w * 0.032;
   b2 = 0.950 * b2 + w * 0.048;
   b3 = 0.850 * b3 + w * 0.095;
   d[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + w * 0.09) * 1.6));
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
    master.gain.value = 0.92;

    // Stüdyo sıcaklık filtresi (sert >6.8 kHz dijital parlamayı yumuşatır)
    const warmth = ac.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 6800;
    warmth.Q.value = 0.5;

    // Kadife dinamik kontrol (kompresör)
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;

    dryBus = ac.createGain();
    dryBus.gain.value = 0.84;

    const conv = ac.createConvolver();
    conv.buffer = buildWoodRoomIR(ac);
    wetBus = ac.createGain();
    wetBus.gain.value = 0.28;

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
  if(ac.state === 'suspended'){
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

 // Gerçek masif ahşap modal vuruş sentezi (gül/meşe bloğu doğal harmonikleri: 1.0 · 2.76 · 5.40)
 function woodResonance(baseHz, decay, gainVal, delay, pan, hardness){
  const ctx = ensureStudio();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const hard = hardness || 0.6;
  const partials = [
   { mult: 1.0,  amp: 1.0,            dec: decay },
   { mult: 2.76, amp: 0.36 * hard,    dec: decay * 0.42 },
   { mult: 5.40, amp: 0.14 * hard,    dec: decay * 0.18 }
  ];
  partials.forEach(p => {
   const osc = ctx.createOscillator();
   const g = ctx.createGain();
   osc.type = 'sine';
   osc.frequency.setValueAtTime(baseHz * p.mult * 1.03, t0);
   osc.frequency.exponentialRampToValueAtTime(Math.max(30, baseHz * p.mult), t0 + 0.018);
   g.gain.setValueAtTime(0.0001, t0);
   g.gain.linearRampToValueAtTime((gainVal || 0.16) * p.amp, t0 + 0.0025);
   g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dec);
   osc.connect(g);
   routeNode(ctx, g, 0.35, pan);
   osc.start(t0);
   osc.stop(t0 + p.dec + 0.03);
  });

  // 5 ms ahşap temas tıklaması (transient)
  if(noiseBuf){
   const src = ctx.createBufferSource();
   src.buffer = noiseBuf;
   const flt = ctx.createBiquadFilter();
   flt.type = 'bandpass';
   flt.frequency.setValueAtTime(Math.min(4200, baseHz * 4.5 + 800), t0);
   flt.Q.value = 1.6;
   const ng = ctx.createGain();
   ng.gain.setValueAtTime((gainVal || 0.14) * 0.55 * hard, t0);
   ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.014);
   src.connect(flt);
   flt.connect(ng);
   routeNode(ctx, ng, 0.22, pan);
   src.start(t0, Math.random() * 0.6, 0.02);
  }
 }

 // Sıcak akustik tel / marimba tınısı (konser gitarı ve ahşap çan karakteri)
 function acousticPluck(freq, dur, gainVal, delay, pan){
  const ctx = ensureStudio();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const harmonics = [
   { m: 1, a: 1.00, d: dur },
   { m: 2, a: 0.34, d: dur * 0.62 },
   { m: 3, a: 0.11, d: dur * 0.38 },
   { m: 4, a: 0.04, d: dur * 0.22 }
  ];
  harmonics.forEach(h => {
   const osc = ctx.createOscillator();
   const g = ctx.createGain();
   osc.type = 'sine';
   osc.frequency.setValueAtTime(freq * h.m, t0);
   g.gain.setValueAtTime(0.0001, t0);
   g.gain.linearRampToValueAtTime((gainVal || 0.09) * h.a, t0 + 0.006);
   g.gain.exponentialRampToValueAtTime(0.0001, t0 + h.d);
   osc.connect(g);
   routeNode(ctx, g, 0.68, pan);
   osc.start(t0);
   osc.stop(t0 + h.d + 0.04);
  });
 }

 // Yumuşak filtrelenmiş doğal lif/hava akışı (testere, planya, freze, matkap)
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
  if(fEnd && fEnd !== fStart){
   flt.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), t0 + dur);
  }
  flt.Q.value = q || 1.2;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gainVal || 0.12, t0 + Math.min(0.045, dur * 0.22));
  g.gain.setValueAtTime((gainVal || 0.12) * 0.85, t0 + dur * 0.68);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  src.connect(flt);
  flt.connect(g);
  routeNode(ctx, g, 0.34, pan);
  src.start(t0, Math.random() * 0.5, dur + 0.03);
 }

 // Yumuşak alt-harmonik motor gövdesi (keskin sawtooth olmadan ipeksi devir hissi)
 function warmMotor(fStart, fEnd, dur, gainVal, delay){
  const ctx = ensureStudio();
  if(!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  [1, 2].forEach((mult, idx) => {
   const osc = ctx.createOscillator();
   const lp = ctx.createBiquadFilter();
   const g = ctx.createGain();
   osc.type = 'sine';
   osc.frequency.setValueAtTime(fStart * mult, t0);
   osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd * mult), t0 + dur);
   lp.type = 'lowpass';
   lp.frequency.value = 650;
   g.gain.setValueAtTime(0.0001, t0);
   g.gain.linearRampToValueAtTime((gainVal || 0.05) * (idx ? 0.35 : 1), t0 + 0.04);
   g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
   osc.connect(lp);
   lp.connect(g);
   routeNode(ctx, g, 0.25, 0);
   osc.start(t0);
   osc.stop(t0 + dur + 0.03);
  });
 }

 function play(kind, intensity){
  if(!enabled) return;
  const v = typeof intensity === 'number' ? Math.max(0.15, Math.min(1, intensity)) : 0.7;

  if(kind === 'tick'){
   // Lüks mekanik kadran / ince gül ağacı dokunuşu
   woodResonance(960, 0.042, 0.075, 0, 0, 0.55);
  }else if(kind === 'pick'){
   // Ahşap parçayı tezgâhtan kaldırma dokunuşu
   woodResonance(210, 0.085, 0.11, 0, -0.06, 0.48);
   woodResonance(315, 0.065, 0.055, 0.018, 0.06, 0.35);
  }else if(kind === 'thud'){
   // Gerçek yer çekimiyle masif tezgâha düşüş (ağırlıklı ahşap gövde rezonansı)
   woodResonance(88 + v * 28, 0.18, 0.12 + v * 0.16, 0, (Math.random() - 0.5) * 0.18, 0.4 + v * 0.45);
   woodResonance(165 + v * 45, 0.11, 0.07 + v * 0.08, 0.005, 0, 0.65);
  }else if(kind === 'cut'){
   // Hassas Japon testeresi / kaliteli kabin testeresi lif geçişi + parça ayrılma tıkı
   shapedNoise(0.28, 1250, 2100, 1.35, 0.16, 0, -0.05);
   shapedNoise(0.22, 620, 480, 0.9, 0.10, 0.02, 0.05);
   warmMotor(138, 108, 0.26, 0.055, 0);
   woodResonance(265, 0.12, 0.14, 0.22, 0.12, 0.72);
  }else if(kind === 'plane'){
   // İpeksi el planyası kıvrık talaş sıyırma fısıltısı
   shapedNoise(0.36, 1500, 2850, 0.85, 0.15, 0, -0.1);
   shapedNoise(0.26, 2600, 1650, 1.1, 0.08, 0.12, 0.12);
   woodResonance(195, 0.11, 0.06, 0.02, 0, 0.32);
  }else if(kind === 'drill'){
   // Stoperli dik matkap: tok tork girişi + ahşap talaş sesi + stoper duruş tıkı
   warmMotor(165, 122, 0.26, 0.06, 0);
   shapedNoise(0.24, 780, 1180, 1.8, 0.12, 0.01, 0);
   woodResonance(420, 0.065, 0.09, 0.23, 0, 0.65);
  }else if(kind === 'router'){
   // Hassas dik freze: yumuşak yüksek devirli hava akışı (cızırtısız) + kanal dokusu
   warmMotor(290, 235, 0.34, 0.045, 0);
   shapedNoise(0.34, 1950, 2450, 1.9, 0.11, 0, 0);
   shapedNoise(0.24, 980, 740, 1.2, 0.07, 0.06, 0.08);
  }else if(kind === 'snap'){
   // Lüks geçme / kavela oturma: tok ahşap klik + zarif armonik parlama
   woodResonance(248, 0.11, 0.16, 0, 0, 0.75);
   acousticPluck(587.33, 0.28, 0.055, 0.025, -0.14); // D5
   acousticPluck(880.00, 0.34, 0.042, 0.048, 0.14);  // A5
  }else if(kind === 'ok'){
   // Zarif akustik onay (D5 → A5 sıcak konser gitarı armoniği)
   acousticPluck(587.33, 0.36, 0.075, 0, -0.12);     // D5
   acousticPluck(880.00, 0.48, 0.070, 0.085, 0.12);  // A5
  }else if(kind === 'fanfare'){
   // Ultra-lüks tamamlama akoru (Re majör 9 akustik arpej: D4 · A4 · E5 · F#5)
   acousticPluck(293.66, 0.85, 0.080, 0.00, -0.24);  // D4
   acousticPluck(440.00, 0.78, 0.072, 0.09, -0.08);  // A4
   acousticPluck(659.25, 0.82, 0.068, 0.18, 0.08);   // E5
   acousticPluck(739.99, 0.96, 0.072, 0.27, 0.24);   // F#5
  }else if(kind === 'err'){
   // Sakin, tok gül ağacı çift-vuruş uyarısı (asla rahatsız edici bip değil)
   woodResonance(148, 0.11, 0.14, 0, -0.08, 0.42);
   woodResonance(118, 0.14, 0.13, 0.085, 0.08, 0.36);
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
