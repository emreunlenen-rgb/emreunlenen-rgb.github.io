window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 08: Süre Simülasyonu ve Gerçek Zaman Kaydı
// - TALAS.pdf.sureMotoru çekirdeğini TALAS.final.sozlesme Project sözleşmesi için sarmalar ve genişletir.
// - Aynı proje üzerinde "kutu_montaji" (hazır montaj) ile "sifirdan_uretim" (sıfırdan üretim) karşılaştırması yapar.
// - 6 zaman kategorisini ayrı tutar: setupMin, laborMin, machineMin, passiveWaitMin, reworkMin, outsourcedMin.
// - 3 senaryo çalıştırır: iyimser (0.8×), tipik (1.0×), temkinli (1.35×) — kimyasal/tutkal/yüzey kür (passiveMin)
//   iyimser senaryoda ASLA kısaltılmaz!
// - Bilinmeyen süreler (null / undefined) ASLA 0 sayılmaz; knownTotalMin, missingTimeOps[] ve hasMissingDurations döndürür.
// - Gerçek kronometre (duraklatma aralıklarını tamamen hariç tutar) ve tahmin-gerçekleşen kaydı (project.timeline.actualLogs[]).
window.TALAS.final.zaman = (function(){
 const S = window.TALAS.final.sozlesme;

 function getLegacyMotor(){
  return (window.TALAS && window.TALAS.pdf && window.TALAS.pdf.sureMotoru) || null;
 }

 const SCENARIOS = {
  iyimser: { id: 'iyimser', label: 'İyimser', factor: 0.8 },
  tipik: { id: 'tipik', label: 'Tipik', factor: 1.0 },
  temkinli: { id: 'temkinli', label: 'Temkinli', factor: 1.35 }
 };

 function parseNullableNum(val){
  if(val === null || val === undefined || val === '') return null;
  if(S && typeof S.parseDecimal === 'function') return S.parseDecimal(val);
  const n = Number(String(val).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
 }

 function toIntMin(val){
  if(val === null || val === undefined || !Number.isFinite(Number(val))) return null;
  return Math.max(0, Math.round(Number(val)));
 }

 function genId(prefix){
  return (prefix || 'zm') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
 }

 // Operasyonun bilinmeyen sureye sahip olup olmadigini kesin olarak belirler (null ASLA 0 sayilmaz!)
 function detectMissingDuration(op){
  if(!op || typeof op !== 'object'){
   return { missing: true, reason: 'Geçersiz işlem nesnesi', missingFields: ['activeMin'] };
  }
  if(op.missing === true || op.eksik === true || op.durationUnknown === true){
   return {
    missing: true,
    reason: op.missingReason || op.eksikNedeni || 'İşlem süresi doğrulanmadı (bilinmiyor)',
    missingFields: Array.isArray(op.missingFields) && op.missingFields.length ? op.missingFields.slice() : ['activeMin']
   };
  }

  const setup = parseNullableNum(op.setupMin !== undefined ? op.setupMin : op.kurulumDk);
  const unitActive = parseNullableNum(op.unitActiveMin !== undefined ? op.unitActiveMin : op.birimAktifDk);
  const active = parseNullableNum(op.activeMin);
  const passive = parseNullableNum(op.passiveMin !== undefined ? op.passiveMin : op.pasifBeklemeDk);
  const machine = parseNullableNum(op.machineMin !== undefined ? op.machineMin : op.otomatikMakineDk);
  const autoMachine = parseNullableNum(op.autoMachineMin !== undefined ? op.autoMachineMin : op.otomatikMakineDk);
  const rework = parseNullableNum(op.reworkMin !== undefined ? op.reworkMin : op.duzeltmeDk);
  const outsourced = parseNullableNum(op.outsourcedMin !== undefined ? op.outsourcedMin : op.disHizmetDk);

  const effectiveActive = unitActive !== null ? unitActive : active;

  // Tum sure alanlari null ise kesinlikle eksik!
  const allNull = setup === null && effectiveActive === null && passive === null &&
   machine === null && autoMachine === null && rework === null && outsourced === null;
  if(allNull){
   return {
    missing: true,
    reason: op.missingReason || op.eksikNedeni || 'Süre verisi girilmedi (null/belirsiz)',
    missingFields: ['activeMin']
   };
  }

  // Aktif sure bilinmiyor (null) VE baska pozitif bir sure kategorisi (pasif/makine/dis hizmet/duzeltme) yoksa eksik!
  const hasPositiveOther = (passive !== null && passive > 0) ||
   (machine !== null && machine > 0) ||
   (autoMachine !== null && autoMachine > 0) ||
   (outsourced !== null && outsourced > 0) ||
   (rework !== null && rework > 0);

  if(effectiveActive === null && !hasPositiveOther){
   return {
    missing: true,
    reason: op.missingReason || op.eksikNedeni || 'Aktif işlem süresi bilinmiyor (null)',
    missingFields: ['activeMin']
   };
  }

  // Negatif sure gecersizdir -> eksik isaretlenir
  const vals = [setup, effectiveActive, passive, machine, autoMachine, rework, outsourced];
  if(vals.some(v => v !== null && v < 0)){
   return {
    missing: true,
    reason: 'Negatif süre değeri geçersiz',
    missingFields: ['activeMin']
   };
  }

  return { missing: false, reason: null, missingFields: [] };
 }

 // Operasyonun ham ve senaryo carpanli 6 kategori surelerini hesaplar (tam sayi dakika!)
 function computeOperationDurations(op, factor){
  const f = Number.isFinite(Number(factor)) && Number(factor) > 0 ? Number(factor) : 1.0;
  const missCheck = detectMissingDuration(op);
  if(missCheck.missing){
   return {
    missing: true,
    missingReason: missCheck.reason,
    missingFields: missCheck.missingFields,
    setupMin: null,
    activeWorkMin: null,
    laborMin: null,
    machineMin: null,
    autoMachineMin: null,
    passiveWaitMin: null,
    reworkMin: null,
    outsourcedMin: null,
    workerSpanMin: null,
    machineSpanMin: null,
    durationMin: null,
    workerIds: [],
    machineIds: Array.isArray(op.machineIds) ? op.machineIds.slice() : []
   };
  }

  const qtyRaw = parseNullableNum(op.quantity !== undefined ? op.quantity : op.miktar);
  const quantity = (qtyRaw !== null && qtyRaw > 0) ? qtyRaw : 1;

  // Kurulum parti basina YALNIZ 1 kez sayilir (quantity ile carpilmaz!)
  const rawSetup = Math.max(0, parseNullableNum(op.setupMin !== undefined ? op.setupMin : op.kurulumDk) || 0);
  const unitActive = parseNullableNum(op.unitActiveMin !== undefined ? op.unitActiveMin : op.birimAktifDk);
  const rawActive = unitActive !== null
   ? Math.max(0, unitActive * quantity)
   : Math.max(0, parseNullableNum(op.activeMin) || 0);
  const rawRework = Math.max(0, parseNullableNum(op.reworkMin !== undefined ? op.reworkMin : op.duzeltmeDk) || 0);
  const rawPassive = Math.max(0, parseNullableNum(op.passiveMin !== undefined ? op.passiveMin : op.pasifBeklemeDk) || 0);
  const rawOutsourced = Math.max(0, parseNullableNum(op.outsourcedMin !== undefined ? op.outsourcedMin : op.disHizmetDk) || 0);
  const rawAutoMachine = Math.max(0, parseNullableNum(op.autoMachineMin !== undefined ? op.autoMachineMin : op.otomatikMakineDk) || 0);
  const rawMachine = op.machineMin !== undefined && op.machineMin !== null
   ? Math.max(0, parseNullableNum(op.machineMin) || 0)
   : rawAutoMachine;

  // Senaryo carpanlari:
  // - Kimyasal tutkal / yuzey kur beklemesi (passiveMin) iyimser senaryoda (f < 1) ASLA kisaltilmaz!
  // - Sabit teknik kur suresi (varsayilan cureFixed !== false) temkinli senaryoda da kural disi kisalmaz.
  let passiveFactor = 1.0;
  if(f < 1){
   passiveFactor = 1.0; // ASLA kisaltilmaz!
  }else if(op.cureFixed === false){
   passiveFactor = f;
  }else{
   passiveFactor = 1.0;
  }

  // Dis hizmet teslim suresi iyimser senaryoda kendiliginden kisalmaz; temkinli senaryoda uzayabilir
  const outsourcedFactor = f < 1 ? 1.0 : f;

  const setupMin = Math.round(rawSetup * f);
  const activeWorkMin = Math.round(rawActive * f);
  const reworkMin = Math.round(rawRework * f);
  const passiveWaitMin = Math.round(rawPassive * passiveFactor);
  const outsourcedMin = Math.round(rawOutsourced * outsourcedFactor);
  const autoMachineMin = Math.round(rawAutoMachine * f);
  const machineMin = Math.max(autoMachineMin, Math.round(rawMachine * f));

  // Isci gereksinimi: yalniz aktif iscilik (setup + active + rework > 0) varsa isci mesgul olur!
  // Pasif bekleme veya dis hizmet sirasinda isci SERBESTTIR!
  const workerSpanMin = setupMin + activeWorkMin + reworkMin;

  let workerIds = [];
  if(workerSpanMin > 0){
   if(Array.isArray(op.workerIds) && op.workerIds.length > 0){
    workerIds = op.workerIds.slice();
   }else if(Number(op.workerCount || op.isciSayisi) > 0){
    const n = Math.max(1, Math.round(Number(op.workerCount || op.isciSayisi)));
    for(let i = 1; i <= n; i++) workerIds.push('W' + i);
   }else{
    workerIds = ['W1'];
   }
  }

  const workerCount = workerIds.length;
  const laborMin = workerSpanMin * workerCount;

  // Makine listesi ve mesguliyet suresi
  const machineIds = Array.isArray(op.machineIds) && op.machineIds.length
   ? op.machineIds.slice()
   : (op.kaynak && op.kaynak !== 'Tezgâh / El' && op.kaynak !== 'tezgah' ? [op.kaynak] : []);

  const machineBlocksWait = !!(op.machineBlocksWait || op.makineMesgulBekleme);

  // Operasyonun toplam duvar saati (gecen) suresi:
  // - setupMin + max(activeWorkMin, attendedMachine) + reworkMin + autoMachineMin + passiveWaitMin + outsourcedMin
  const attendedMachine = Math.max(0, machineMin - autoMachineMin);
  const activePhaseMin = setupMin + Math.max(activeWorkMin, attendedMachine) + reworkMin;
  const machineSpanMin = (machineIds.length > 0 || machineMin > 0)
   ? (setupMin + Math.max(activeWorkMin, attendedMachine) + autoMachineMin + (machineBlocksWait ? passiveWaitMin : 0))
   : 0;
  const durationMin = activePhaseMin + autoMachineMin + passiveWaitMin + outsourcedMin;

  return {
   missing: false,
   missingReason: null,
   missingFields: [],
   setupMin,
   activeWorkMin,
   laborMin,
   machineMin,
   autoMachineMin,
   passiveWaitMin,
   reworkMin,
   outsourcedMin,
   workerSpanMin,
   machineSpanMin,
   durationMin,
   workerIds,
   machineIds,
   machineBlocksWait
  };
 }

 // Operasyon -> TALAS.pdf.sureMotoru adimi adaptoru (geriye donuk uyumluluk)
 function toSureMotoruStep(op){
  const miss = detectMissingDuration(op);
  const workers = Array.isArray(op.workerIds) ? op.workerIds.length : (op.isciSayisi !== undefined ? op.isciSayisi : 1);
  const hasActive = (parseNullableNum(op.setupMin) || 0) + (parseNullableNum(op.activeMin) || 0) + (parseNullableNum(op.reworkMin) || 0) > 0;
  return {
   id: op.id,
   ad: op.title || op.ad || op.id,
   onculer: Array.isArray(op.predecessors) ? op.predecessors.slice() : [],
   isciSayisi: hasActive ? Math.max(1, workers) : 0,
   kaynak: (Array.isArray(op.machineIds) && op.machineIds[0]) || op.kaynak || 'tezgah',
   makineMesgulBekleme: !!(op.machineBlocksWait || op.makineMesgulBekleme),
   kurulumDk: parseNullableNum(op.setupMin) || 0,
   miktar: parseNullableNum(op.quantity) || 1,
   birim: op.unit || 'adet',
   birimAktifDk: miss.missing ? null : (parseNullableNum(op.unitActiveMin) !== null ? parseNullableNum(op.unitActiveMin) : (parseNullableNum(op.activeMin) || 0)),
   otomatikMakineDk: miss.missing ? null : (parseNullableNum(op.autoMachineMin) !== null ? parseNullableNum(op.autoMachineMin) : 0),
   duzeltmeDk: parseNullableNum(op.reworkMin) || 0,
   pasifBeklemeDk: miss.missing ? null : (parseNullableNum(op.passiveMin) || 0),
   kaynakTipi: (parseNullableNum(op.passiveMin) || 0) > 0 ? 'teknik_foy' : (op.kaynakTipi || 'varsayim'),
   origin: op.origin || 'simulasyon_onerisi',
   durum: miss.missing ? 'eksik' : 'otomatik',
   eksik: miss.missing,
   eksikNedeni: miss.reason
  };
 }

 // TALAS.pdf.sureMotoru adimi -> final/sozlesme Operation adaptoru
 function fromSureMotoruStep(step){
  const qty = Number.isFinite(step.miktar) && step.miktar > 0 ? step.miktar : 1;
  const isMissing = !!(step.eksik || (step.birimAktifDk === null && step.otomatikMakineDk === null && step.pasifBeklemeDk === null));
  const activeTotal = isMissing ? null : Number((qty * (Number(step.birimAktifDk) || 0)).toFixed(2));
  const workers = [];
  const wc = Number(step.isciSayisi) || 0;
  for(let i = 1; i <= wc; i++) workers.push('W' + i);
  const machines = step.kaynak && step.kaynak !== 'tezgah' && step.kaynak !== 'duvar' && step.kaynak !== 'Tezgâh / El'
   ? [step.kaynak]
   : [];
  const poweredMachines = ['testere', 'matkap', 'freze', 'cnc', 'panel_ebatlama', 'gonye_testere'];
  const inferredMachineMin = isMissing
   ? null
   : (Number(step.otomatikMakineDk) > 0
      ? Number(step.otomatikMakineDk)
      : (machines.length && poweredMachines.includes(machines[0]) && activeTotal > 0 ? activeTotal : 0));

  const base = S && typeof S.createOperation === 'function'
   ? S.createOperation({
      id: step.id,
      title: step.ad,
      category: inferCategoryFromTitle(step.ad),
      predecessors: step.onculer || [],
      workerIds: workers,
      machineIds: machines,
      setupMin: isMissing ? null : (Number(step.kurulumDk) || 0),
      activeMin: activeTotal,
      passiveMin: isMissing ? null : (Number(step.pasifBeklemeDk) || 0),
      machineMin: inferredMachineMin,
      origin: step.origin || 'simulasyon_onerisi'
     })
   : {
      id: step.id,
      title: step.ad,
      category: inferCategoryFromTitle(step.ad),
      predecessors: (step.onculer || []).slice(),
      workerIds: workers,
      machineIds: machines,
      setupMin: isMissing ? null : (Number(step.kurulumDk) || 0),
      activeMin: activeTotal,
      passiveMin: isMissing ? null : (Number(step.pasifBeklemeDk) || 0),
      machineMin: inferredMachineMin,
      origin: step.origin || 'simulasyon_onerisi'
     };

  if(step.makineMesgulBekleme) base.machineBlocksWait = true;
  if(step.duzeltmeDk) base.reworkMin = Number(step.duzeltmeDk) || 0;
  if(isMissing){
   base.missing = true;
   base.missingReason = step.eksikNedeni || 'Süre verisi doğrulanmadı';
  }
  if(step.kaynakTipi === 'teknik_foy') base.cureFixed = true;
  return base;
 }

 function inferCategoryFromTitle(title){
  const t = String(title || '').toLowerCase();
  if(/kesim|testere|kanal|ebat/.test(t)) return 'kesim';
  if(/delik|delme|kavela/.test(t)) return 'delme';
  if(/bant|zımpara|zimpara|yağ|yag|boya|yüzey|yuzey/.test(t)) return 'yuzey';
  if(/kür|kur|bekle/.test(t)) return 'bekleme';
  if(/prova|kontrol|ölç|olc/.test(t)) return 'prova';
  if(/dış|dis|fason|teslim/.test(t)) return 'dis_hizmet';
  if(/montaj|birleştir|vida|sabitle|sıkma|sikma/.test(t)) return 'montaj';
  return 'genel';
 }

 // Kaynak takvimli DAG zamanlayici (isimli isciler + makineler + 6 zaman kategorisi + tam sayi dakika)
 function scheduleOperations(operations, opts){
  const options = opts || {};
  const ops = Array.isArray(operations) ? operations : [];
  const scenarioKey = options.scenario && SCENARIOS[options.scenario] ? options.scenario : 'tipik';
  const factor = options.factor !== undefined && Number.isFinite(Number(options.factor))
   ? Number(options.factor)
   : SCENARIOS[scenarioKey].factor;

  const enriched = ops.map((op, idx) => {
   const dur = computeOperationDurations(op, factor);
   return {
    index: idx,
    op,
    id: op.id || ('op-' + (idx + 1)),
    title: op.title || op.ad || ('İşlem ' + (idx + 1)),
    category: op.category || inferCategoryFromTitle(op.title || op.ad),
    predecessors: Array.isArray(op.predecessors) ? op.predecessors.slice() : [],
    origin: op.origin || 'simulasyon_onerisi',
    dur
   };
  });

  const byId = new Map();
  enriched.forEach(e => byId.set(e.id, e));

  const missingTimeOps = [];
  enriched.forEach(e => {
   if(e.dur.missing){
    missingTimeOps.push({
     id: e.id,
     title: e.title,
     category: e.category,
     reason: e.dur.missingReason,
     missingFields: e.dur.missingFields.slice()
    });
   }
  });
  const hasMissingDurations = missingTimeOps.length > 0;

  // Kaynak takvimleri: resourceId -> [{ start, end, opId }]
  const workerCalendar = {};
  const machineCalendar = {};

  function isResourceFree(cal, resId, start, end){
   if(end <= start) return true;
   const list = cal[resId];
   if(!list || !list.length) return true;
   for(let i = 0; i < list.length; i++){
    if(list[i].start < end && start < list[i].end) return false;
   }
   return true;
  }

  function reserveResource(cal, resId, start, end, opId){
   if(end <= start) return;
   if(!cal[resId]) cal[resId] = [];
   cal[resId].push({ start, end, opId });
  }

  function findEarliestStart(earliest, workerIds, workerSpan, machineIds, machineSpan){
   const candidates = new Set([earliest]);
   workerIds.forEach(w => {
    const list = workerCalendar[w] || [];
    for(let i = 0; i < list.length; i++){
     if(list[i].end >= earliest) candidates.add(list[i].end);
    }
   });
   machineIds.forEach(m => {
    const list = machineCalendar[m] || [];
    for(let i = 0; i < list.length; i++){
     if(list[i].end >= earliest) candidates.add(list[i].end);
    }
   });
   const sorted = Array.from(candidates).sort((a, b) => a - b);

   for(let i = 0; i < sorted.length; i++){
    const t = sorted[i];
    let ok = true;
    if(workerSpan > 0){
     for(let j = 0; j < workerIds.length; j++){
      if(!isResourceFree(workerCalendar, workerIds[j], t, t + workerSpan)){
       ok = false;
       break;
      }
     }
    }
    if(ok && machineSpan > 0){
     for(let j = 0; j < machineIds.length; j++){
      if(!isResourceFree(machineCalendar, machineIds[j], t, t + machineSpan)){
       ok = false;
       break;
      }
     }
    }
    if(ok) return t;
   }
   return sorted[sorted.length - 1] || earliest;
  }

  // Bilinen oncul bitis zamanini (eksik adimlardan gecerek gecisli olarak) bulur
  function getEffectivePredecessorEnd(predIds, completedMap, visited){
   let maxEnd = 0;
   const seen = visited || new Set();
   for(let i = 0; i < predIds.length; i++){
    const pid = predIds[i];
    if(seen.has(pid)) continue;
    seen.add(pid);
    const done = completedMap.get(pid);
    if(!done) continue;
    if(!done.missing && done.endMin !== null){
     if(done.endMin > maxEnd) maxEnd = done.endMin;
    }else if(done.missing){
     const inner = getEffectivePredecessorEnd(done.predecessors || [], completedMap, seen);
     if(inner > maxEnd) maxEnd = inner;
    }
   }
   return maxEnd;
  }

  const completed = new Map();
  const remaining = enriched.slice();
  const timeline = [];
  let hasCycle = false;
  const cycleOps = [];
  let guard = 0;
  const maxIter = enriched.length + 50;

  while(remaining.length && guard < maxIter){
   guard++;
   const ready = remaining.filter(item =>
    item.predecessors.every(pid => !byId.has(pid) || completed.has(pid))
   );
   if(!ready.length){
    hasCycle = true;
    cycleOps.push(remaining[0].id);
    ready.push(remaining[0]);
   }

   // Oncelik: en erken baslayabilen, sonra bilinen adimlar icinde en uzun sure (kritik yol onceligi), sonra tanim sirasi
   ready.sort((a, b) => {
    const ea = getEffectivePredecessorEnd(a.predecessors, completed);
    const eb = getEffectivePredecessorEnd(b.predecessors, completed);
    if(ea !== eb) return ea - eb;
    const da = a.dur.missing ? -1 : a.dur.durationMin;
    const db = b.dur.missing ? -1 : b.dur.durationMin;
    if(db !== da) return db - da;
    return a.index - b.index;
   });

   const cur = ready[0];
   remaining.splice(remaining.indexOf(cur), 1);

   if(cur.dur.missing){
    // Bilinmeyen sureli islem ASLA 0 dakika sayilmaz!
    const missingItem = {
     id: cur.id,
     title: cur.title,
     category: cur.category,
     origin: cur.origin,
     predecessors: cur.predecessors.slice(),
     workerIds: [],
     machineIds: cur.dur.machineIds.slice(),
     startMin: null,
     endMin: null,
     start: null,
     end: null,
     durationMin: null,
     setupMin: null,
     activeMin: null,
     laborMin: null,
     machineMin: null,
     passiveWaitMin: null,
     reworkMin: null,
     outsourcedMin: null,
     missing: true,
     missingReason: cur.dur.missingReason,
     dominantCategory: 'bilinmiyor'
    };
    completed.set(cur.id, missingItem);
    timeline.push(missingItem);
    continue;
   }

   const earliestPred = getEffectivePredecessorEnd(cur.predecessors, completed);
   const startMin = Math.round(findEarliestStart(
    earliestPred,
    cur.dur.workerIds,
    cur.dur.workerSpanMin,
    cur.dur.machineIds,
    cur.dur.machineSpanMin
   ));
   const endMin = startMin + cur.dur.durationMin;

   if(cur.dur.workerSpanMin > 0){
    cur.dur.workerIds.forEach(w => {
     reserveResource(workerCalendar, w, startMin, startMin + cur.dur.workerSpanMin, cur.id);
    });
   }
   if(cur.dur.machineSpanMin > 0){
    cur.dur.machineIds.forEach(m => {
     reserveResource(machineCalendar, m, startMin, startMin + cur.dur.machineSpanMin, cur.id);
    });
   }

   // Baskin kategori
   const catPairs = [
    ['passiveWaitMin', cur.dur.passiveWaitMin],
    ['outsourcedMin', cur.dur.outsourcedMin],
    ['activeMin', cur.dur.activeWorkMin],
    ['setupMin', cur.dur.setupMin],
    ['machineMin', cur.dur.machineMin],
    ['reworkMin', cur.dur.reworkMin]
   ];
   catPairs.sort((a, b) => b[1] - a[1]);
   const dominantCategory = catPairs[0][1] > 0 ? catPairs[0][0] : 'activeMin';

   const bar = {
    id: cur.id,
    title: cur.title,
    category: cur.category,
    origin: cur.origin,
    predecessors: cur.predecessors.slice(),
    workerIds: cur.dur.workerIds.slice(),
    machineIds: cur.dur.machineIds.slice(),
    startMin,
    endMin,
    start: startMin,
    end: endMin,
    durationMin: cur.dur.durationMin,
    setupMin: cur.dur.setupMin,
    activeMin: cur.dur.activeWorkMin,
    laborMin: cur.dur.laborMin,
    machineMin: cur.dur.machineMin,
    passiveWaitMin: cur.dur.passiveWaitMin,
    reworkMin: cur.dur.reworkMin,
    outsourcedMin: cur.dur.outsourcedMin,
    workerSpanMin: cur.dur.workerSpanMin,
    missing: false,
    dominantCategory
   };
   completed.set(cur.id, bar);
   timeline.push(bar);
  }

  // 6 ayri zaman kategorisi ozeti (yalniz bilinen islemlerden, tam sayi dakika)
  const knownBars = timeline.filter(b => !b.missing);
  const breakdown = {
   setupMin: knownBars.reduce((s, b) => s + b.setupMin, 0),
   laborMin: knownBars.reduce((s, b) => s + b.laborMin, 0),
   machineMin: knownBars.reduce((s, b) => s + b.machineMin, 0),
   passiveWaitMin: knownBars.reduce((s, b) => s + b.passiveWaitMin, 0),
   reworkMin: knownBars.reduce((s, b) => s + b.reworkMin, 0),
   outsourcedMin: knownBars.reduce((s, b) => s + b.outsourcedMin, 0)
  };

  const knownTotalMin = knownBars.length ? Math.max(...knownBars.map(b => b.endMin)) : 0;
  // Eksik sure varsa gercek toplam gecen sure bilinmiyor (null); bilinen kisim knownTotalMin icinde verilir!
  const elapsedMin = hasMissingDurations ? null : knownTotalMin;

  // Kaynak kullanimi (tam sayi dakika)
  const workerUtilization = {};
  Object.keys(workerCalendar).forEach(w => {
   const mins = workerCalendar[w].reduce((s, iv) => s + (iv.end - iv.start), 0);
   workerUtilization[w] = {
    busyMin: Math.round(mins),
    utilizationPct: knownTotalMin > 0 ? Math.round((mins / knownTotalMin) * 100) : 0
   };
  });
  const machineUtilization = {};
  Object.keys(machineCalendar).forEach(m => {
   const mins = machineCalendar[m].reduce((s, iv) => s + (iv.end - iv.start), 0);
   machineUtilization[m] = {
    busyMin: Math.round(mins),
    utilizationPct: knownTotalMin > 0 ? Math.round((mins / knownTotalMin) * 100) : 0
   };
  });

  // Kritik zincir (kritikZincir) — bilinen cubuklar uzerinden en gec biten adimdan geriye dogru
  const kritikZincirItems = [];
  if(knownBars.length){
   let node = knownBars.reduce((best, b) => (b.endMin > best.endMin ? b : best), knownBars[0]);
   const visited = new Set();
   while(node && !visited.has(node.id)){
    visited.add(node.id);
    kritikZincirItems.unshift(node);
    if(node.startMin <= 0) break;

    // 1) Oncul bagimliliklardan bitis zamani en yuksek olan bilinen onculu ara
    const directPreds = node.predecessors
     .map(pid => completed.get(pid))
     .filter(p => p && !p.missing && !visited.has(p.id));
    const tightPred = directPreds
     .filter(p => p.endMin === node.startMin)
     .sort((a, b) => b.durationMin - a.durationMin)[0];

    if(tightPred){
     node = tightPred;
     continue;
    }

    // 2) Kaynak cakismasi nedeniyle bekleten adimi ara (worker veya machine)
    let blocker = null;
    for(let i = 0; i < node.workerIds.length && !blocker; i++){
     const list = workerCalendar[node.workerIds[i]] || [];
     const hit = list.find(iv => iv.end === node.startMin && iv.opId !== node.id && !visited.has(iv.opId));
     if(hit) blocker = completed.get(hit.opId);
    }
    for(let i = 0; i < node.machineIds.length && !blocker; i++){
     const list = machineCalendar[node.machineIds[i]] || [];
     const hit = list.find(iv => iv.end === node.startMin && iv.opId !== node.id && !visited.has(iv.opId));
     if(hit) blocker = completed.get(hit.opId);
    }
    if(blocker && !blocker.missing){
     node = blocker;
     continue;
    }

    // 3) Yoksa en gec biten bilinen oncule git
    if(directPreds.length){
     node = directPreds.reduce((best, b) => (b.endMin > best.endMin ? b : best), directPreds[0]);
     continue;
    }
    break;
   }
  }

  const criticalIds = new Set(kritikZincirItems.map(b => b.id));
  const kritikZincir = kritikZincirItems.map(b => b.title + ' (' + b.durationMin + ' dk)');
  const kritikZincirIds = kritikZincirItems.map(b => b.id);

  // Darbogaz (en uzun bilinen islem; esitlikte kritik zincirdeki adima oncelik)
  const bottleneckBar = knownBars.reduce((best, b) => {
   if(!best) return b;
   if(b.durationMin > best.durationMin) return b;
   if(b.durationMin === best.durationMin && criticalIds.has(b.id) && !criticalIds.has(best.id)) return b;
   return best;
  }, null);

  const darbogaz = bottleneckBar ? {
   opId: bottleneckBar.id,
   title: bottleneckBar.title,
   durationMin: bottleneckBar.durationMin,
   dominantCategory: bottleneckBar.dominantCategory,
   onCriticalPath: criticalIds.has(bottleneckBar.id),
   label: bottleneckBar.title + ' (' + bottleneckBar.durationMin + ' dk)'
  } : null;

  return {
   scenario: scenarioKey,
   scenarioLabel: SCENARIOS[scenarioKey].label,
   factor,
   elapsedMin,
   knownTotalMin,
   gecenSureDk: elapsedMin,
   laborMin: breakdown.laborMin,
   iscilikKisiDk: breakdown.laborMin,
   setupMin: breakdown.setupMin,
   machineMin: breakdown.machineMin,
   passiveWaitMin: breakdown.passiveWaitMin,
   reworkMin: breakdown.reworkMin,
   outsourcedMin: breakdown.outsourcedMin,
   breakdown,
   darbogaz,
   darbogazText: darbogaz ? darbogaz.label : '—',
   kritikZincir,
   kritikZincirIds,
   workerUtilization,
   machineUtilization,
   hasMissingDurations,
   missingTimeOps,
   hasCycle,
   cycleOps,
   timeline
  };
 }

 // 3 senaryo: iyimser (0.8x), tipik (1.0x), temkinli (1.35x)
 function runScenarios(operations, opts){
  const baseOpts = opts || {};
  const iyimser = scheduleOperations(operations, Object.assign({}, baseOpts, { scenario: 'iyimser', factor: SCENARIOS.iyimser.factor }));
  const tipik = scheduleOperations(operations, Object.assign({}, baseOpts, { scenario: 'tipik', factor: SCENARIOS.tipik.factor }));
  const temkinli = scheduleOperations(operations, Object.assign({}, baseOpts, { scenario: 'temkinli', factor: SCENARIOS.temkinli.factor }));

  return {
   scenarios: { iyimser, tipik, temkinli },
   iyimser,
   tipik,
   temkinli,
   hasMissingDurations: tipik.hasMissingDurations,
   missingTimeOps: tipik.missingTimeOps,
   knownTotalMin: tipik.knownTotalMin
  };
 }

 // Proje parcalari ve olculerinden mod bazli (kutu_montaji vs sifirdan_uretim) operasyon listesi uretir
 function buildOperationsForMode(project, mode, opts){
  const p = project || {};
  const targetMode = mode === 'kutu_montaji' ? 'kutu_montaji' : 'sifirdan_uretim';
  const parts = Array.isArray(p.parts) ? p.parts : [];
  const totalPieceCount = parts.reduce((s, part) => s + Math.max(1, Math.round(Number(part.quantity) || 1)), 0) || 4;
  const measurements = p.measurements || {};

  // Olceksiz / tum ana olculeri bilinmeyen proje kontrolu (orn. Ornek B fotograf)
  const hasUnknownCriticalDims = !!(p.meta && p.meta.unscaledPhoto) ||
   (parts.length > 0 && parts.every(part =>
    part.netSizeMm && part.netSizeMm.length === null && part.netSizeMm.width === null
   ));

  function makeOp(cfg){
   const base = S && typeof S.createOperation === 'function' ? S.createOperation(cfg) : Object.assign({}, cfg);
   if(cfg.reworkMin !== undefined) base.reworkMin = parseNullableNum(cfg.reworkMin);
   if(cfg.outsourcedMin !== undefined) base.outsourcedMin = parseNullableNum(cfg.outsourcedMin);
   if(cfg.machineBlocksWait) base.machineBlocksWait = true;
   if(cfg.cureFixed !== undefined) base.cureFixed = cfg.cureFixed;
   if(cfg.missing) base.missing = true;
   if(cfg.missingReason) base.missingReason = cfg.missingReason;
   return base;
  }

  // Olceksiz projede gercekci sure uydurmak yerine eksik sureli operasyonlar don!
  if(hasUnknownCriticalDims && (!Array.isArray(p.operations) || !p.operations.length)){
   if(targetMode === 'kutu_montaji'){
    return [
     makeOp({ id: 'km-unk-1', title: 'Parça ve donanım kontrolü (ölçü doğrulanmadı)', category: 'prova', predecessors: [], workerIds: ['W1'], setupMin: null, activeMin: null, passiveMin: null, missing: true, missingReason: 'Proje ölçüleri belirsiz (ölçeksiz fotoğraf)' }),
     makeOp({ id: 'km-unk-2', title: 'Hazır gövde montajı (bağlantı türü belirsiz)', category: 'montaj', predecessors: ['km-unk-1'], workerIds: ['W1'], setupMin: null, activeMin: null, passiveMin: null, missing: true, missingReason: 'Gizli bağlantı türü doğrulanmadı' })
    ];
   }
   return [
    makeOp({ id: 'su-unk-1', title: 'Panel ebatlama ve kesim (ölçü belirsiz)', category: 'kesim', predecessors: [], workerIds: ['W1'], setupMin: null, activeMin: null, passiveMin: null, missing: true, missingReason: 'Proje ölçüleri belirsiz (ölçeksiz fotoğraf)' }),
    makeOp({ id: 'su-unk-2', title: 'Bağlantı delme ve montaj (bağlantı belirsiz)', category: 'montaj', predecessors: ['su-unk-1'], workerIds: ['W1'], setupMin: null, activeMin: null, passiveMin: null, missing: true, missingReason: 'Gizli bağlantı türü doğrulanmadı' })
   ];
  }

  // Eger raf sablonu ve legacy TALAS.pdf.sureMotoru yukluyse ve projede ozel operasyon yoksa, sureMotoru.buildShelfSteps sarmalanir!
  const SM = getLegacyMotor();
  if(p.templateId === 'raf' && (!Array.isArray(p.operations) || !p.operations.length) && SM && typeof SM.buildShelfSteps === 'function'){
   const legacyModel = {
    shelfMount: (p.meta && p.meta.shelfMount) || 'arada',
    measurements: {
     raf_adet: { value: (measurements.raf_adet && measurements.raf_adet.valueMm) || 3 },
     dis_en: { value: (measurements.dis_en && measurements.dis_en.valueMm) || 800 },
     dis_boy: { value: (measurements.dis_boy && measurements.dis_boy.valueMm) || 900 },
     kanal_derinligi: { value: (measurements.kanal_derinligi && measurements.kanal_derinligi.valueMm) || null }
    }
   };
   const legacySteps = SM.buildShelfSteps(legacyModel, targetMode);
   return legacySteps.map(fromSureMotoruStep);
  }

  // SIFIRDAN URETIM
  if(targetMode === 'sifirdan_uretim'){
   if(Array.isArray(p.operations) && p.operations.length > 0 && p.mode !== 'kutu_montaji'){
    return p.operations.map(op => Object.assign({}, op));
   }
   // Operasyon listesi bos olan genel projeler icin parca sayisindan sifirdan uretim plani turet
   const cutActive = Math.max(10, Math.round(totalPieceCount * 3));
   const drillActive = Math.max(8, Math.round(totalPieceCount * 2.5));
   const finishActive = Math.max(10, Math.round(totalPieceCount * 2));
   return [
    makeOp({ id: 'su-1', title: 'Malzeme hazırlığı, ölçme ve işaretleme', category: 'prova', predecessors: [], workerIds: ['W1'], setupMin: 5, activeMin: Math.max(6, totalPieceCount * 2), passiveMin: 0 }),
    makeOp({ id: 'su-2', title: 'Makine hazırlığı ve panel/profil kesimi', category: 'kesim', predecessors: ['su-1'], workerIds: ['W1'], machineIds: ['testere'], setupMin: 10, activeMin: cutActive, machineMin: Math.round(cutActive * 0.8), passiveMin: 0 }),
    makeOp({ id: 'su-3', title: 'Birleşim işaretleme ve kavela/kanal açma', category: 'delme', predecessors: ['su-2'], workerIds: ['W1'], machineIds: ['matkap'], setupMin: 8, activeMin: drillActive, machineMin: Math.round(drillActive * 0.6), passiveMin: 0 }),
    makeOp({ id: 'su-4', title: 'Zımpara ve kuru prova (gönye AC = BD)', category: 'prova', predecessors: ['su-3'], workerIds: ['W1'], setupMin: 4, activeMin: finishActive, passiveMin: 0 }),
    makeOp({ id: 'su-5', title: 'Tutkallı montaj ve mengene sıkma', category: 'montaj', predecessors: ['su-4'], workerIds: ['W1'], machineIds: ['mengene'], setupMin: 5, activeMin: Math.max(12, totalPieceCount * 2), passiveMin: 0 }),
    makeOp({ id: 'su-6', title: 'Tutkal kür bekleme (pasif — ürün föyü)', category: 'bekleme', predecessors: ['su-5'], workerIds: [], machineIds: ['mengene'], machineBlocksWait: true, setupMin: 0, activeMin: 0, passiveMin: 60, cureFixed: true }),
    makeOp({ id: 'su-7', title: 'Donanım ve bağlantı ön hazırlığı (beklemede paralel)', category: 'montaj', predecessors: ['su-5'], workerIds: ['W1'], setupMin: 0, activeMin: 12, passiveMin: 0 }),
    makeOp({ id: 'su-8', title: 'Yüzey koruma, yağlama ve son kalite kontrol', category: 'yuzey', predecessors: ['su-6', 'su-7'], workerIds: ['W1'], setupMin: 4, activeMin: 15, passiveMin: 30, cureFixed: true })
   ];
  }

  // KUTU MONTAJI (HAZIR MONTAJ): Ebatlama, kesim, delme ve tutkal kur beklemesi olmadan ayni projenin hazir kiti!
  if(Array.isArray(p.operations) && p.operations.length > 0 && p.mode === 'kutu_montaji'){
   return p.operations.map(op => Object.assign({}, op));
  }

  const checkActive = Math.max(4, Math.round(totalPieceCount * 0.8));
  const hardwareActive = Math.max(5, Math.round(totalPieceCount * 1.1));
  const dryFitActive = Math.max(6, Math.round(totalPieceCount * 1.3));
  const fastenActive = Math.max(8, Math.round(totalPieceCount * 1.5));

  return [
   makeOp({ id: 'km-1', title: 'Hazır parça ve bağlantı donanımı sayımı', category: 'prova', predecessors: [], workerIds: ['W1'], setupMin: 3, activeMin: checkActive, passiveMin: 0, origin: 'belge' }),
   makeOp({ id: 'km-2', title: 'Hazır deliklere kavela / minifiks / cıvata yerleştirme', category: 'montaj', predecessors: ['km-1'], workerIds: ['W1'], setupMin: 2, activeMin: hardwareActive, passiveMin: 0, origin: 'belge' }),
   makeOp({ id: 'km-3', title: 'Kuru prova ve gövde hizalama', category: 'prova', predecessors: ['km-2'], workerIds: ['W1'], setupMin: 0, activeMin: dryFitActive, passiveMin: 0, origin: 'belge' }),
   makeOp({ id: 'km-4', title: 'Bağlantı sıkma ve çapraz gönye kontrolü (AC = BD)', category: 'montaj', predecessors: ['km-3'], workerIds: ['W1'], setupMin: 2, activeMin: fastenActive, passiveMin: 0, origin: 'belge' }),
   makeOp({ id: 'km-5', title: 'Sabitleme, denge ayarı ve son kontrol', category: 'prova', predecessors: ['km-4'], workerIds: ['W1'], setupMin: 2, activeMin: 6, passiveMin: 0, origin: 'belge' })
  ];
 }

 // Tek proje simule eder ve (varsayilan olarak) project.timeline altina kaydeder (actualLogs korunur!)
 function simulateProject(project, opts){
  const options = opts || {};
  const mode = options.mode || (project && project.mode) || 'sifirdan_uretim';
  const operations = Array.isArray(options.operations)
   ? options.operations
   : buildOperationsForMode(project, mode, options);
  const res = runScenarios(operations, options);

  const output = {
   projectId: project ? project.id : null,
   mode,
   modeLabel: mode === 'kutu_montaji' ? 'Hazır Montaj (Kutu Montajı)' : 'Sıfırdan Üretim',
   operationCount: operations.length,
   iyimser: res.iyimser,
   tipik: res.tipik,
   temkinli: res.temkinli,
   scenarios: res.scenarios,
   elapsedMin: res.tipik.elapsedMin,
   knownTotalMin: res.tipik.knownTotalMin,
   laborMin: res.tipik.laborMin,
   breakdown: res.tipik.breakdown,
   darbogaz: res.tipik.darbogaz,
   darbogazText: res.tipik.darbogazText,
   kritikZincir: res.tipik.kritikZincir,
   kritikZincirIds: res.tipik.kritikZincirIds,
   timeline: res.tipik.timeline,
   hasMissingDurations: res.tipik.hasMissingDurations,
   missingTimeOps: res.tipik.missingTimeOps
  };

  if(project && options.mutate !== false){
   const prevLogs = project.timeline && Array.isArray(project.timeline.actualLogs)
    ? project.timeline.actualLogs
    : [];
   const prevSummary = project.timeline ? project.timeline.actualSummary : null;
   const prevComparison = project.timeline ? project.timeline.comparison : null;
   project.timeline = Object.assign({}, output, {
    actualLogs: prevLogs,
    actualSummary: prevSummary,
    comparison: prevComparison,
    updatedAt: new Date().toISOString()
   });
  }

  return output;
 }

 // AYNI proje uzerinde kutu_montaji vs sifirdan_uretim karsilastirmasi
 function compareModes(project, opts){
  const options = opts || {};
  const kutu = simulateProject(project, Object.assign({}, options, { mode: 'kutu_montaji', mutate: false }));
  const sifir = simulateProject(project, Object.assign({}, options, { mode: 'sifirdan_uretim', mutate: false }));

  const kutuElapsed = kutu.tipik.elapsedMin !== null ? kutu.tipik.elapsedMin : kutu.tipik.knownTotalMin;
  const sifirElapsed = sifir.tipik.elapsedMin !== null ? sifir.tipik.elapsedMin : sifir.tipik.knownTotalMin;

  const elapsedDiffMin = sifirElapsed - kutuElapsed;
  const laborDiffMin = sifir.tipik.laborMin - kutu.tipik.laborMin;
  const setupDiffMin = sifir.tipik.breakdown.setupMin - kutu.tipik.breakdown.setupMin;
  const machineDiffMin = sifir.tipik.breakdown.machineMin - kutu.tipik.breakdown.machineMin;
  const passiveDiffMin = sifir.tipik.breakdown.passiveWaitMin - kutu.tipik.breakdown.passiveWaitMin;

  let fasterMode = 'esit';
  if(kutuElapsed < sifirElapsed) fasterMode = 'kutu_montaji';
  else if(sifirElapsed < kutuElapsed) fasterMode = 'sifirdan_uretim';

  const maxElapsed = Math.max(kutuElapsed, sifirElapsed);
  const timeSavedMin = Math.abs(elapsedDiffMin);
  const timeSavedPct = maxElapsed > 0 ? Math.round((timeSavedMin / maxElapsed) * 100) : 0;

  const summaryText = (kutu.hasMissingDurations || sifir.hasMissingDurations)
   ? 'Bazı işlemlerin süresi bilinmiyor; karşılaştırma yalnızca bilinen süreler üzerinden kısmi olarak hesaplandı.'
   : (fasterMode === 'kutu_montaji'
    ? 'Hazır montaj (' + kutuElapsed + ' dk), sıfırdan üretime (' + sifirElapsed + ' dk) göre ' + timeSavedMin + ' dk (%' + timeSavedPct + ') daha hızlı.'
    : (fasterMode === 'sifirdan_uretim'
     ? 'Sıfırdan üretim (' + sifirElapsed + ' dk), hazır montaja (' + kutuElapsed + ' dk) göre ' + timeSavedMin + ' dk daha hızlı.'
     : 'İki mod eşit sürede (' + kutuElapsed + ' dk) tamamlanıyor.'));

  const comparison = {
   projectId: project ? project.id : null,
   projectTitle: project ? project.title : '',
   kutu_montaji: kutu,
   sifirdan_uretim: sifir,
   diff: {
    elapsedDiffMin,
    laborDiffMin,
    setupDiffMin,
    machineDiffMin,
    passiveDiffMin,
    fasterMode,
    timeSavedMin,
    timeSavedPct
   },
   hasMissingDurations: kutu.hasMissingDurations || sifir.hasMissingDurations,
   summaryText
  };

  if(project && options.mutate !== false){
   if(!project.timeline) project.timeline = { actualLogs: [] };
   if(!Array.isArray(project.timeline.actualLogs)) project.timeline.actualLogs = [];
   project.timeline.comparison = comparison;
  }

  return comparison;
 }

 // =========================================================================
 // GERCEK KRONOMETRE (duraklatma araliklarini tamamen haric tutar!)
 // =========================================================================
 function createStopwatch(opts){
  const cfg = opts || {};
  const SM = getLegacyMotor();
  const legacySw = SM && typeof SM.createStopwatch === 'function' ? SM.createStopwatch() : null;

  const state = {
   opId: cfg.opId || null,
   opTitle: cfg.opTitle || '',
   running: false,
   paused: false,
   stopped: false,
   startedAtMs: null,
   segmentStartMs: null,
   pausedAtMs: null,
   activeMs: 0,
   pausedMs: 0,
   pauseIntervals: [],
   logs: []
  };

  function now(nowMs){
   return (typeof nowMs === 'number' && Number.isFinite(nowMs)) ? nowMs : Date.now();
  }

  function start(opId, nowMs, opTitle){
   const t = now(nowMs);
   if(opId !== undefined && opId !== null) state.opId = opId;
   if(opTitle !== undefined && opTitle !== null) state.opTitle = opTitle;
   state.running = true;
   state.paused = false;
   state.stopped = false;
   state.startedAtMs = t;
   state.segmentStartMs = t;
   state.pausedAtMs = null;
   state.activeMs = 0;
   state.pausedMs = 0;
   state.pauseIntervals = [];
   if(legacySw && SM && SM.swStart) SM.swStart(legacySw, state.opId, t);
   return getState(t);
  }

  function pause(nowMs){
   const t = now(nowMs);
   if(!state.running || state.paused) return getState(t);
   state.activeMs += Math.max(0, t - state.segmentStartMs);
   state.paused = true;
   state.pausedAtMs = t;
   state.segmentStartMs = null;
   if(legacySw && SM && SM.swPause) SM.swPause(legacySw, t);
   return getState(t);
  }

  function resume(nowMs){
   const t = now(nowMs);
   if(!state.running || !state.paused) return getState(t);
   const pDur = Math.max(0, t - state.pausedAtMs);
   state.pausedMs += pDur;
   state.pauseIntervals.push({ startMs: state.pausedAtMs, endMs: t, durationMs: pDur });
   state.paused = false;
   state.pausedAtMs = null;
   state.segmentStartMs = t;
   if(legacySw && SM && SM.swResume) SM.swResume(legacySw, t);
   return getState(t);
  }

  function getElapsedMs(nowMs){
   const t = now(nowMs);
   if(state.running && !state.paused && state.segmentStartMs !== null){
    return state.activeMs + Math.max(0, t - state.segmentStartMs);
   }
   return state.activeMs;
  }

  function getPausedMs(nowMs){
   const t = now(nowMs);
   if(state.running && state.paused && state.pausedAtMs !== null){
    return state.pausedMs + Math.max(0, t - state.pausedAtMs);
   }
   return state.pausedMs;
  }

  function getElapsedSeconds(nowMs){
   return Math.round(getElapsedMs(nowMs) / 1000);
  }

  function getElapsedMinutes(nowMs){
   return Math.round(getElapsedMs(nowMs) / 60000);
  }

  function getPausedSeconds(nowMs){
   return Math.round(getPausedMs(nowMs) / 1000);
  }

  function getPausedMinutes(nowMs){
   return Math.round(getPausedMs(nowMs) / 60000);
  }

  function stop(nowMs){
   const t = now(nowMs);
   if(state.running){
    if(state.paused && state.pausedAtMs !== null){
     const pDur = Math.max(0, t - state.pausedAtMs);
     state.pausedMs += pDur;
     state.pauseIntervals.push({ startMs: state.pausedAtMs, endMs: t, durationMs: pDur });
     state.pausedAtMs = null;
    }else if(state.segmentStartMs !== null){
     state.activeMs += Math.max(0, t - state.segmentStartMs);
     state.segmentStartMs = null;
    }
    state.running = false;
    state.paused = false;
    state.stopped = true;
   }
   const result = {
    opId: state.opId,
    opTitle: state.opTitle,
    activeMs: state.activeMs,
    pausedMs: state.pausedMs,
    totalWallMs: state.activeMs + state.pausedMs,
    activeSec: Math.round(state.activeMs / 1000),
    pausedSec: Math.round(state.pausedMs / 1000),
    actualMin: Math.round(state.activeMs / 60000),
    pausedMin: Math.round(state.pausedMs / 60000),
    pauseCount: state.pauseIntervals.length,
    pauseIntervals: state.pauseIntervals.map(iv => Object.assign({}, iv)),
    stoppedAt: new Date(t).toISOString()
   };
   state.logs.push(result);
   return result;
  }

  function reset(){
   state.running = false;
   state.paused = false;
   state.stopped = false;
   state.startedAtMs = null;
   state.segmentStartMs = null;
   state.pausedAtMs = null;
   state.activeMs = 0;
   state.pausedMs = 0;
   state.pauseIntervals = [];
   return getState();
  }

  function getState(nowMs){
   const activeMs = getElapsedMs(nowMs);
   const pausedMs = getPausedMs(nowMs);
   return {
    opId: state.opId,
    opTitle: state.opTitle,
    running: state.running,
    paused: state.paused,
    stopped: state.stopped,
    activeMs,
    pausedMs,
    totalWallMs: activeMs + pausedMs,
    activeSec: Math.round(activeMs / 1000),
    pausedSec: Math.round(pausedMs / 1000),
    actualMin: Math.round(activeMs / 60000),
    pausedMin: Math.round(pausedMs / 60000),
    pauseCount: state.pauseIntervals.length
   };
  }

  function stopAndRecord(project, recordOpts, nowMs){
   const stopped = stop(nowMs);
   const rOpts = typeof recordOpts === 'number'
    ? { predictedMin: recordOpts, nowMs }
    : Object.assign({ nowMs }, recordOpts || {});
   if(!rOpts.opTitle && stopped.opTitle) rOpts.opTitle = stopped.opTitle;
   const recorded = recordActualDuration(project, stopped.opId, stopped.actualMin, stopped.pausedMin, rOpts);
   return { stopped, recorded };
  }

  return {
   start,
   pause,
   resume,
   stop,
   reset,
   getState,
   getElapsedMs,
   getElapsedSeconds,
   getElapsedMinutes,
   getPausedMs,
   getPausedSeconds,
   getPausedMinutes,
   stopAndRecord,
   get logs(){ return state.logs.slice(); }
  };
 }

 // Tahmin edilen sureyi proje zaman cizelgesinden veya operasyon listesinden bulur
 function findPredictedForOp(project, opId){
  if(!project || !opId) return { predictedMin: null, opTitle: '' };
  let bar = null;
  if(project.timeline){
   const list = (project.timeline.tipik && Array.isArray(project.timeline.tipik.timeline) && project.timeline.tipik.timeline) ||
    (Array.isArray(project.timeline.timeline) && project.timeline.timeline) ||
    [];
   bar = list.find(b => b.id === opId) || null;
  }
  if(bar){
   return {
    predictedMin: bar.missing ? null : bar.durationMin,
    opTitle: bar.title || opId
   };
  }
  const op = Array.isArray(project.operations) ? project.operations.find(o => o.id === opId) : null;
  if(op){
   const d = computeOperationDurations(op, 1.0);
   return {
    predictedMin: d.missing ? null : d.durationMin,
    opTitle: op.title || opId
   };
  }
  return { predictedMin: null, opTitle: opId };
 }

 // Tahmin vs Gerceklesen kaydini project.timeline.actualLogs[] icine yazar
 function recordActualDuration(project, opId, actualMin, pausedMin, opts){
  const options = opts || {};
  if(!project || typeof project !== 'object'){
   return { ok: false, error: 'Geçerli bir proje nesnesi gereklidir.' };
  }
  if(!opId){
   return { ok: false, error: 'İşlem kimliği (opId) gereklidir.' };
  }
  const parsedActual = parseNullableNum(actualMin);
  if(parsedActual === null || parsedActual < 0){
   return { ok: false, error: 'Gerçekleşen süre geçerli ve negatif olmayan bir sayı olmalıdır.' };
  }
  const parsedPaused = pausedMin === undefined || pausedMin === null ? 0 : parseNullableNum(pausedMin);
  const pausedInt = parsedPaused !== null && parsedPaused >= 0 ? Math.round(parsedPaused) : 0;
  const actualInt = Math.round(parsedActual);

  const found = findPredictedForOp(project, opId);
  const predictedRaw = options.predictedMin !== undefined
   ? parseNullableNum(options.predictedMin)
   : found.predictedMin;
  const predictedInt = predictedRaw !== null ? Math.round(predictedRaw) : null;
  const opTitle = options.opTitle || found.opTitle || opId;

  let diffMin = null;
  let ratio = null;
  let note = '';

  if(predictedInt !== null){
   diffMin = actualInt - predictedInt;
   ratio = predictedInt > 0 ? Number((actualInt / predictedInt).toFixed(2)) : (actualInt === 0 ? 1 : null);
   if(diffMin === 0){
    note = 'Tahminle birebir uyumlu (' + actualInt + ' dk).';
   }else if(diffMin > 0){
    const pct = ratio !== null ? Math.round((ratio - 1) * 100) : null;
    note = 'Tahminden ' + diffMin + ' dk daha uzun sürdü' + (pct !== null ? ' (%' + pct + ' fazla).' : '.');
   }else{
    const pct = ratio !== null ? Math.round((1 - ratio) * 100) : null;
    note = 'Tahminden ' + Math.abs(diffMin) + ' dk daha hızlı tamamlandı' + (pct !== null ? ' (%' + pct + ' hızlı).' : '.');
   }
  }else{
   note = 'Tahmin süresi bilinmiyordu; gerçekleşen ' + actualInt + ' dk ilk ölçüm olarak kaydedildi.';
  }

  if(pausedInt > 0){
   note += ' (Duraklatma: ' + pausedInt + ' dk hariç tutuldu.)';
  }

  if(!project.timeline || typeof project.timeline !== 'object'){
   project.timeline = {};
  }
  if(!Array.isArray(project.timeline.actualLogs)){
   project.timeline.actualLogs = [];
  }

  const entry = {
   id: genId('act'),
   opId,
   opTitle,
   predictedMin: predictedInt,
   actualMin: actualInt,
   pausedMin: pausedInt,
   diffMin,
   ratio,
   note,
   recordedAt: new Date(options.nowMs || Date.now()).toISOString()
  };

  project.timeline.actualLogs.push(entry);
  const summary = getActualSummary(project);
  project.timeline.actualSummary = summary;

  return {
   ok: true,
   entry,
   actualLogs: project.timeline.actualLogs,
   summary
  };
 }

 function getActualSummary(project){
  const logs = project && project.timeline && Array.isArray(project.timeline.actualLogs)
   ? project.timeline.actualLogs
   : [];
  const totalActualMin = logs.reduce((s, l) => s + (l.actualMin || 0), 0);
  const totalPausedMin = logs.reduce((s, l) => s + (l.pausedMin || 0), 0);
  const comparable = logs.filter(l => l.predictedMin !== null && l.predictedMin !== undefined);
  const totalPredictedMin = comparable.reduce((s, l) => s + l.predictedMin, 0);
  const totalComparableActualMin = comparable.reduce((s, l) => s + l.actualMin, 0);
  const diffMin = comparable.length ? (totalComparableActualMin - totalPredictedMin) : null;
  const ratio = (comparable.length && totalPredictedMin > 0)
   ? Number((totalComparableActualMin / totalPredictedMin).toFixed(2))
   : null;
  return {
   count: logs.length,
   comparableCount: comparable.length,
   totalPredictedMin: comparable.length ? totalPredictedMin : null,
   totalActualMin,
   totalPausedMin,
   diffMin,
   ratio
  };
 }

 // Geriye donuk uyumluluk: legacy TALAS.pdf.sureMotoru.schedule cagrisi
 function runLegacySureMotoru(operations, opts){
  const SM = getLegacyMotor();
  if(!SM || typeof SM.schedule !== 'function') return null;
  const steps = (operations || []).map(toSureMotoruStep);
  return SM.schedule(steps, opts || {});
 }

 return {
  SCENARIOS,
  detectMissingDuration,
  computeOperationDurations,
  toSureMotoruStep,
  fromSureMotoruStep,
  scheduleOperations,
  runScenarios,
  buildOperationsForMode,
  simulateProject,
  compareModes,
  createStopwatch,
  recordActualDuration,
  getActualSummary,
  runLegacySureMotoru
 };
})();
