window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

// Kaynak takvimli, bagimlilik (DAG) tabanli sure motoru, 3 senaryo ve kronometre.
// - Iscilik (kisi-dakika) = sum(aktif sure * isci sayisi)
// - Gecen sure: ayni kisi veya ayni makine eszamanli iki ise atanmaz; pasif beklemede bagimsiz isler ilerler.
// - Teknik urun foyu kur sureleri senaryo carpaniyla kisaltilmaz.
// - Eksik sureler sifir sayilmaz, ayri listelenir.
window.TALAS.pdf.sureMotoru = (function(){

 const SCENARIOS = {
  iyimser: { id: 'iyimser', label: 'İyimser', factor: 0.8 },
  tipik: { id: 'tipik', label: 'Tipik', factor: 1.0 },
  temkinli: { id: 'temkinli', label: 'Temkinli', factor: 1.3 }
 };

 function computeStepDurations(step, factor){
  const f = factor || 1.0;
  // Eksik sure kontrolu: hem aktif hem otomatik hem pasif null ise eksik isaretlenir
  if(step.eksik || (step.birimAktifDk === null && step.otomatikMakineDk === null && step.pasifBeklemeDk === null)){
   return { missing: true, aktifDk: 0, makineDk: 0, pasifDk: 0, toplamDk: 0, kisiDk: 0 };
  }
  const miktar = Number.isFinite(step.miktar) ? step.miktar : 1;
  const setup = Number(step.kurulumDk) || 0; // parti basina YALNIZ bir kez!
  const unitActive = Number(step.birimAktifDk) || 0;
  const autoMach = Number(step.otomatikMakineDk) || 0;
  const rework = Number(step.duzeltmeDk) || 0;
  const passiveRaw = Number(step.pasifBeklemeDk) || 0;

  // Teknik foy gerektiren pasif bekleme / kur suresi ASLA senaryo ile kisaltilmaz!
  const passiveFactor = (step.kaynakTipi === 'teknik_foy' && f < 1) ? 1.0 : (step.kaynakTipi === 'teknik_foy' ? 1.0 : f);

  const aktifDk = Number(((setup + miktar * unitActive + rework) * f).toFixed(2));
  const makineDk = Number((autoMach * f).toFixed(2));
  const pasifDk = Number((passiveRaw * passiveFactor).toFixed(2));
  const isci = Math.max(0, Number(step.isciSayisi) || 0);
  const kisiDk = Number((aktifDk * isci).toFixed(2));
  const toplamDk = Number((aktifDk + makineDk + pasifDk).toFixed(2));

  return { missing: false, aktifDk, makineDk, pasifDk, toplamDk, kisiDk };
 }

 // Kaynak takvimli DAG zamanlayici
 function schedule(steps, opts){
  const options = opts || {};
  const workerCount = Math.max(1, Number(options.toplamIsci) || 1);
  const factor = options.scenario ? (SCENARIOS[options.scenario] ? SCENARIOS[options.scenario].factor : 1) : (options.factor || 1);

  const missingSteps = [];
  const enriched = steps.map(s => {
   const d = computeStepDurations(s, factor);
   if(d.missing) missingSteps.push({ id: s.id, ad: s.ad, neden: s.eksikNedeni || 'Süre verisi doğrulanmadı' });
   return Object.assign({}, s, { _dur: d });
  });

  // Kaynak takvimi: aralik cakismasi kontrolu [start, end)
  const workerIntervals = []; // { start, end, count }
  const machineIntervals = {}; // machineId -> [{ start, end }]

  function workersBusyAt(t){
   let sum = 0;
   for(const iv of workerIntervals){
    if(iv.start <= t && t < iv.end) sum += iv.count;
   }
   return sum;
  }

  function machineBusyDuring(machId, start, end){
   if(!machId || end <= start) return false;
   const list = machineIntervals[machId] || [];
   return list.some(iv => iv.start < end && start < iv.end);
  }

  function workersAvailableDuring(start, end, needed){
   if(needed <= 0 || end <= start) return true;
   const checkPoints = [start];
   for(const iv of workerIntervals){
    if(iv.start > start && iv.start < end) checkPoints.push(iv.start);
   }
   for(const pt of checkPoints){
    if(workersBusyAt(pt) + needed > workerCount) return false;
   }
   return true;
  }

  function findEarliestStart(earliest, activeDur, machineDur, passiveDur, neededWorkers, machineId, machineBlocksWait){
   const activeEndDelta = activeDur;
   const machineSpan = activeDur + machineDur + (machineBlocksWait ? passiveDur : 0);

   // Aday baslangic zamanlari: earliest + mevcut tum aralik bitisleri
   const candidates = new Set([earliest]);
   for(const iv of workerIntervals) if(iv.end >= earliest) candidates.add(iv.end);
   if(machineId && machineIntervals[machineId]){
    for(const iv of machineIntervals[machineId]) if(iv.end >= earliest) candidates.add(iv.end);
   }
   const sorted = Array.from(candidates).sort((a, b) => a - b);

   for(const t of sorted){
    const wOk = workersAvailableDuring(t, t + activeEndDelta, neededWorkers);
    const mOk = !machineBusyDuring(machineId, t, t + machineSpan);
    if(wOk && mOk) return t;
   }
   return sorted[sorted.length - 1] || earliest;
  }

  const completed = new Map(); // id -> scheduled item
  const remaining = enriched.slice();
  const timeline = [];
  let guard = 0;

  while(remaining.length && guard < 500){
   guard++;
   // Onculleri tamamlanmis tum adimlari bul
   const ready = remaining.filter(s => (s.onculer || []).every(pid => completed.has(pid)));
   if(!ready.length){
    // Dongu veya eksik oncul varsa kalanlari sirayla ekle
    ready.push(remaining[0]);
   }
   // En erken baslayabilen ve en uzun toplam sureye sahip adimi sec (kritik yol onceligi)
   ready.sort((a, b) => {
    const ea = Math.max(0, ...(a.onculer || []).map(pid => completed.get(pid).end));
    const eb = Math.max(0, ...(b.onculer || []).map(pid => completed.get(pid).end));
    if(ea !== eb) return ea - eb;
    return b._dur.toplamDk - a._dur.toplamDk;
   });

   const step = ready[0];
   remaining.splice(remaining.indexOf(step), 1);

   const preds = (step.onculer || []).map(pid => completed.get(pid)).filter(Boolean);
   const earliestPred = preds.length ? Math.max(...preds.map(p => p.end)) : 0;
   const d = step._dur;
   const neededWorkers = d.aktifDk > 0 ? Math.min(workerCount, Math.max(1, Number(step.isciSayisi) || 1)) : 0;

   const start = findEarliestStart(
    earliestPred,
    d.aktifDk,
    d.makineDk,
    d.pasifDk,
    neededWorkers,
    step.kaynak || null,
    !!step.makineMesgulBekleme
   );
   const end = Number((start + d.toplamDk).toFixed(2));

   if(neededWorkers > 0 && d.aktifDk > 0){
    workerIntervals.push({ start, end: Number((start + d.aktifDk).toFixed(2)), count: neededWorkers });
   }
   if(step.kaynak){
    const mSpan = d.aktifDk + d.makineDk + (step.makineMesgulBekleme ? d.pasifDk : 0);
    if(mSpan > 0){
     if(!machineIntervals[step.kaynak]) machineIntervals[step.kaynak] = [];
     machineIntervals[step.kaynak].push({ start, end: Number((start + mSpan).toFixed(2)) });
    }
   }

   const item = {
    id: step.id,
    ad: step.ad,
    origin: step.origin || 'belge',
    durum: step.durum || 'otomatik',
    kaynak: step.kaynak || 'Tezgâh / El',
    kaynakTipi: step.kaynakTipi || 'varsayim',
    isciSayisi: step.isciSayisi || 0,
    onculer: step.onculer || [],
    start,
    end,
    aktifDk: d.aktifDk,
    makineDk: d.makineDk,
    pasifDk: d.pasifDk,
    kisiDk: d.kisiDk,
    toplamDk: d.toplamDk,
    missing: d.missing,
    makineMesgulBekleme: !!step.makineMesgulBekleme
   };
   completed.set(step.id, item);
   timeline.push(item);
  }

  const gecenSureDk = timeline.length ? Math.round(Math.max(...timeline.map(t => t.end))) : 0;
  const iscilikKisiDk = Math.round(timeline.reduce((s, t) => s + t.kisiDk, 0));
  const toplamPasifDk = Math.round(timeline.reduce((s, t) => s + t.pasifDk, 0));

  // Makine kullanim ozeti (tam sayi dakika)
  const makineKullanimi = {};
  Object.keys(machineIntervals).forEach(mid => {
   const mins = machineIntervals[mid].reduce((s, iv) => s + (iv.end - iv.start), 0);
   makineKullanimi[mid] = Math.round(mins);
  });

  // Kritik adim zinciri (tam sayi dakika)
  const kritikZincir = [];
  if(timeline.length){
   let cur = timeline.reduce((best, it) => (it.end > best.end ? it : best), timeline[0]);
   const visited = new Set();
   while(cur && !visited.has(cur.id)){
    visited.add(cur.id);
    kritikZincir.unshift(cur.ad + ' (' + Math.round(cur.toplamDk) + ' dk)');
    const predItems = cur.onculer.map(pid => completed.get(pid)).filter(Boolean);
    if(!predItems.length) break;
    cur = predItems.reduce((best, it) => (it.end > best.end ? it : best), predItems[0]);
   }
  }

  // Darbogaz tespiti (tam sayi dakika)
  const darbogazItem = timeline.reduce((best, it) => (!best || it.toplamDk > best.toplamDk ? it : best), null);

  return {
   iscilikKisiDk,
   gecenSureDk,
   toplamPasifDk,
   makineKullanimi,
   darbogaz: darbogazItem ? darbogazItem.ad + ' (' + Math.round(darbogazItem.toplamDk) + ' dk)' : '—',
   kritikZincir,
   eksikAdimlar: missingSteps,
   timeline
  };
 }

 // Parametrik raf modeli icin iki modun adim listelerini olusturur
 function buildShelfSteps(model, mode){
  const rafSayisi = (model && model.measurements.raf_adet.value) || 3;
  const toplamParca = 2 + rafSayisi;
  const disEnM = ((model && model.measurements.dis_en.value) || 800) / 1000;
  const disBoyM = ((model && model.measurements.dis_boy.value) || 900) / 1000;
  const kenarMetre = Number((2 * disBoyM + rafSayisi * disEnM).toFixed(2));
  const toplamDelik = rafSayisi * 4 * 2; // her rafta 4 kavela = 8 kor delik

  if(mode === 'kutu_montaji'){
   return [
    { id: 'km-1', ad: 'Parça ve donanım kontrolü', onculer: [], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 2, miktar: toplamParca, birim: 'adet', birimAktifDk: 0.6, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'belge', durum: 'otomatik' },
    { id: 'km-2', ad: 'Kavelaları hazır deliklere yerleştirme', onculer: ['km-1'], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 1, miktar: rafSayisi * 4, birim: 'adet', birimAktifDk: 0.35, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'belge', durum: 'otomatik' },
    { id: 'km-3', ad: 'Kuru prova ve gövde birleştirme', onculer: ['km-2'], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 0, miktar: rafSayisi, birim: 'adet', birimAktifDk: 2.5, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'belge', durum: 'otomatik' },
    { id: 'km-4', ad: 'Vida sıkma ve gönye ayarı', onculer: ['km-3'], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 1, miktar: 8, birim: 'adet', birimAktifDk: 0.7, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'belge', durum: 'otomatik' },
    { id: 'km-5', ad: 'Güvenlik: Duvara sabitleme (L-braket)', onculer: ['km-4'], isciSayisi: 1, kaynak: 'duvar', kurulumDk: 3, miktar: 2, birim: 'adet', birimAktifDk: 2.5, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'belge', durum: 'elle' },
    { id: 'km-6', ad: 'Son kalite kontrol ve temizlik', onculer: ['km-5'], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 0, miktar: 1, birim: 'adet', birimAktifDk: 3, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'belge', durum: 'otomatik' }
   ];
  }

  // Sifirdan uretim (kavramsal imalat senaryosu — eklenen adimlar 'simulasyon_onerisi' etiketlidir!)
  const steps = [
   { id: 'su-1', ad: 'Stok kontrolü, ölçme ve yerleşim planı', onculer: [], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 4, miktar: toplamParca, birim: 'adet', birimAktifDk: 1.5, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'simulasyon_onerisi', durum: 'otomatik' },
   { id: 'su-2', ad: 'Makine hazırlığı ve panel kesimi (kerf)', onculer: ['su-1'], isciSayisi: 1, kaynak: 'testere', kurulumDk: 8, miktar: toplamParca, birim: 'adet', birimAktifDk: 2.4, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'simulasyon_onerisi', durum: 'otomatik' },
   { id: 'su-3', ad: 'Kenar bantlama ve temizleme', onculer: ['su-2'], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 4, miktar: kenarMetre, birim: 'm', birimAktifDk: 2.8, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'simulasyon_onerisi', durum: 'elle' },
   { id: 'su-4', ad: 'İşaretleme ve kör delik delme', onculer: ['su-2'], isciSayisi: 1, kaynak: 'matkap', kurulumDk: 6, miktar: toplamDelik, birim: 'adet', birimAktifDk: 0.75, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'simulasyon_onerisi', durum: 'otomatik' },
   { id: 'su-5', ad: 'Zımpara ve kuru prova', onculer: ['su-3', 'su-4'], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 2, miktar: toplamParca, birim: 'adet', birimAktifDk: 2.2, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'simulasyon_onerisi', durum: 'otomatik' },
   { id: 'su-6', ad: 'Yüzey işlemi / tutkallı sıkma', onculer: ['su-5'], isciSayisi: 1, kaynak: 'mengene', kurulumDk: 3, miktar: 1, birim: 'adet', birimAktifDk: 12, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'simulasyon_onerisi', durum: 'elle' },
   { id: 'su-7', ad: 'Pasif kür / tutkal bekleme (ürün föyü)', onculer: ['su-6'], isciSayisi: 0, kaynak: 'mengene', makineMesgulBekleme: true, kurulumDk: 0, miktar: 1, birim: 'adet', birimAktifDk: 0, otomatikMakineDk: 0, pasifBeklemeDk: 45, kaynakTipi: 'teknik_foy', origin: 'simulasyon_onerisi', durum: 'gorsel' },
   { id: 'su-8', ad: 'Donanım ve braket ön hazırlığı (beklemede paralel)', onculer: ['su-6'], isciSayisi: 1, kaynak: 'tezgah', kurulumDk: 0, miktar: 1, birim: 'adet', birimAktifDk: 10, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'simulasyon_onerisi', durum: 'otomatik' },
   { id: 'su-9', ad: 'Güvenlik: Duvara sabitleme ve gönye son kontrol', onculer: ['su-7', 'su-8'], isciSayisi: 1, kaynak: 'duvar', kurulumDk: 2, miktar: 1, birim: 'adet', birimAktifDk: 8, otomatikMakineDk: 0, pasifBeklemeDk: 0, kaynakTipi: 'varsayim', origin: 'belge', durum: 'elle' }
  ];

  // Eger raf gecmeli secildiyse kanal acma adimi eklenir; delik derinligi bilinmiyorsa eksik adim olarak da isaretlenir
  if(model && model.shelfMount === 'gecmeli'){
   steps.splice(3, 0, {
    id: 'su-kanal',
    ad: 'Geçme kanalı açma (freze / testere)',
    onculer: ['su-2'],
    isciSayisi: 1,
    kaynak: 'testere',
    kurulumDk: 5,
    miktar: rafSayisi * 2,
    birim: 'adet',
    birimAktifDk: 2.0,
    otomatikMakineDk: 0,
    pasifBeklemeDk: 0,
    kaynakTipi: 'varsayim',
    origin: 'simulasyon_onerisi',
    durum: model.measurements.kanal_derinligi.value ? 'otomatik' : 'eksik',
    eksik: !model.measurements.kanal_derinligi.value,
    eksikNedeni: 'Kanal derinliği doğrulanmadı'
   });
  }

  return steps;
 }

 function runAllScenarios(steps, workerCount, equipFactor){
  const eq = Number.isFinite(equipFactor) && equipFactor > 0 ? equipFactor : 1;
  return {
   iyimser: schedule(steps, { toplamIsci: workerCount, factor: SCENARIOS.iyimser.factor * eq }),
   tipik: schedule(steps, { toplamIsci: workerCount, factor: SCENARIOS.tipik.factor * eq }),
   temkinli: schedule(steps, { toplamIsci: workerCount, factor: SCENARIOS.temkinli.factor * eq })
  };
 }

 // Kronometre (duraklatmalari haric tutar, tahmin vs gerceklesen karsilastirir)
 function createStopwatch(){
  return {
   running: false,
   paused: false,
   stepId: null,
   startedAt: 0,
   accumulatedMs: 0,
   logs: [] // { stepId, stepName, predictedMin, actualMin, savedAt }
  };
 }

 function swStart(sw, stepId, nowMs){
  const t = nowMs || Date.now();
  sw.stepId = stepId;
  sw.running = true;
  sw.paused = false;
  sw.startedAt = t;
  sw.accumulatedMs = 0;
  return sw;
 }

 function swPause(sw, nowMs){
  if(!sw.running || sw.paused) return sw;
  const t = nowMs || Date.now();
  sw.accumulatedMs += Math.max(0, t - sw.startedAt);
  sw.paused = true;
  return sw;
 }

 function swResume(sw, nowMs){
  if(!sw.running || !sw.paused) return sw;
  sw.startedAt = nowMs || Date.now();
  sw.paused = false;
  return sw;
 }

 function swElapsedSeconds(sw, nowMs){
  const t = nowMs || Date.now();
  const totalMs = sw.accumulatedMs + (sw.running && !sw.paused ? Math.max(0, t - sw.startedAt) : 0);
  return Math.round(totalMs / 1000);
 }

 function swElapsedMinutes(sw, nowMs){
  return Math.round(swElapsedSeconds(sw, nowMs) / 60);
 }

 function swFinish(sw, stepName, predictedMin, nowMs){
  const actualSec = swElapsedSeconds(sw, nowMs);
  const actualMin = Math.round(actualSec / 60);
  const pred = Math.round(Number(predictedMin) || 0);
  sw.running = false;
  sw.paused = false;
  const entry = {
   stepId: sw.stepId,
   stepName,
   predictedMin: pred,
   actualSec,
   actualMin,
   diffMin: actualMin - pred,
   savedAt: new Date(nowMs || Date.now()).toISOString()
  };
  sw.logs.push(entry);
  sw.accumulatedMs = 0;
  return entry;
 }

 return {
  SCENARIOS,
  schedule,
  buildShelfSteps,
  runAllScenarios,
  createStopwatch,
  swStart,
  swPause,
  swResume,
  swElapsedSeconds,
  swElapsedMinutes,
  swFinish
 };
})();
