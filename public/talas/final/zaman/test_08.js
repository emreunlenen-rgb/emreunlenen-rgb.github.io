window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 08 Doğrulama Test Paketi (Süre Simülasyonu ve Gerçek Zaman Kaydı)
window.TALAS.final.tests.p08 = function(opts){
 const S = window.TALAS.final.sozlesme;
 const Z = window.TALAS.final.zaman;
 const O = window.TALAS.final.ornekler;
 const SM = window.TALAS.pdf && window.TALAS.pdf.sureMotoru;

 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 try{
  assert(!!S && !!Z, 'sozlesme ve zaman modülleri window.TALAS.final altında yüklü');
  assert(!!SM, 'TALAS.pdf.sureMotoru temel motoru erişilebilir ve sarmalanabiliyor');
  assert(
   Z.SCENARIOS.iyimser.factor === 0.8 &&
   Z.SCENARIOS.tipik.factor === 1.0 &&
   Z.SCENARIOS.temkinli.factor === 1.35,
   '3 senaryo çarpanı doğru: iyimser=0.8×, tipik=1.0×, temkinli=1.35×'
  );

  // =========================================================================
  // 1. KANONİK PARALEL SÜRE TESTİ (30 kişi-dk işçilik, 45 dk geçen süre — ASLA 60 dk DEĞİL!)
  // =========================================================================
  const canonicalOps = [
   S.createOperation({ id: 'prep', title: 'Ön hazırlık', category: 'prova', predecessors: [], workerIds: ['W1'], setupMin: 0, activeMin: 10, passiveMin: 0 }),
   S.createOperation({ id: 'wait', title: 'Tutkal kür bekleme (pasif)', category: 'bekleme', predecessors: ['prep'], workerIds: ['W1'], setupMin: 0, activeMin: 0, passiveMin: 30 }),
   S.createOperation({ id: 'indep', title: 'Bağımsız aktif ara iş', category: 'montaj', predecessors: ['prep'], workerIds: ['W1'], setupMin: 0, activeMin: 15, passiveMin: 0 }),
   S.createOperation({ id: 'final', title: 'Son kalite kontrol', category: 'prova', predecessors: ['wait', 'indep'], workerIds: ['W1'], setupMin: 0, activeMin: 5, passiveMin: 0 })
  ];

  const canRes = Z.scheduleOperations(canonicalOps, { scenario: 'tipik' });
  assert(canRes.laborMin === 30 && canRes.iscilikKisiDk === 30, 'Kanonik paralel test: işçilik tam 30 kişi-dakika (10 + 15 + 5)');
  assert(canRes.elapsedMin === 45 && canRes.elapsedMin !== 60, 'Kanonik paralel test: geçen süre tam 45 dk (10 + max(30, 15) + 5), ASLA 60 dk değil');
  assert(canRes.passiveWaitMin === 30 && canRes.hasMissingDurations === false, 'Kanonik paralel test: pasif bekleme 30 dk ve eksik süre yok');

  const barPrep = canRes.timeline.find(b => b.id === 'prep');
  const barWait = canRes.timeline.find(b => b.id === 'wait');
  const barIndep = canRes.timeline.find(b => b.id === 'indep');
  const barFinal = canRes.timeline.find(b => b.id === 'final');
  assert(
   barPrep.startMin === 0 && barPrep.endMin === 10 &&
   barWait.startMin === 10 && barWait.endMin === 40 &&
   barIndep.startMin === 10 && barIndep.endMin === 25 &&
   barFinal.startMin === 40 && barFinal.endMin === 45,
   'Kanonik paralel test: zaman çubukları tam yerleşti (prep 0-10, wait 10-40, indep 10-25, final 40-45)'
  );
  assert(canRes.darbogaz && canRes.darbogaz.opId === 'wait' && canRes.darbogaz.durationMin === 30, 'Kanonik paralel test: darboğaz doğru tespit edildi (wait · 30 dk)');
  assert(
   canRes.kritikZincirIds.join('>') === 'prep>wait>final' && canRes.kritikZincir.length === 3,
   'Kanonik paralel test: kritik zincir prep → wait → final olarak hesaplandı'
  );

  // Aynı işçi iki aktif işte çakışmamalı; farklı işçiler paralel çalışabilmeli; aynı makine çakışmamalı
  const contentionOps = [
   S.createOperation({ id: 'c1', title: 'Aktif iş 1', predecessors: [], workerIds: ['W1'], machineIds: ['testere'], activeMin: 10, machineMin: 10 }),
   S.createOperation({ id: 'c2', title: 'Aktif iş 2 (aynı işçi)', predecessors: [], workerIds: ['W1'], activeMin: 12 }),
   S.createOperation({ id: 'c3', title: 'Aktif iş 3 (farklı işçi, aynı makine)', predecessors: [], workerIds: ['W2'], machineIds: ['testere'], activeMin: 8, machineMin: 8 }),
   S.createOperation({ id: 'c4', title: 'Aktif iş 4 (farklı işçi, bağımsız)', predecessors: [], workerIds: ['W2'], activeMin: 6 })
  ];
  const contRes = Z.scheduleOperations(contentionOps, { scenario: 'tipik' });
  const c1 = contRes.timeline.find(b => b.id === 'c1');
  const c2 = contRes.timeline.find(b => b.id === 'c2');
  const c3 = contRes.timeline.find(b => b.id === 'c3');
  const noW1Overlap = (c1.endMin <= c2.startMin) || (c2.endMin <= c1.startMin);
  const noMachOverlap = (c1.endMin <= c3.startMin) || (c3.endMin <= c1.startMin);
  assert(noW1Overlap, 'Kaynak kısıtı: aynı işçi (W1) eşzamanlı iki aktif işe atanmadı');
  assert(noMachOverlap, 'Kaynak kısıtı: aynı makine (testere) farklı işçilerle bile eşzamanlı çakışmadı');

  // =========================================================================
  // 2. AYNI PROJE ÜZERİNDE HAZIR MONTAJ (kutu_montaji) vs SIFIRDAN ÜRETİM KARŞILAŞTIRMASI
  // =========================================================================
  const tezgahProj = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  const cmpTezgah = Z.compareModes(tezgahProj);
  assert(
   cmpTezgah.projectId === tezgahProj.id &&
   cmpTezgah.kutu_montaji.mode === 'kutu_montaji' &&
   cmpTezgah.sifirdan_uretim.mode === 'sifirdan_uretim',
   'Karşılaştırma (Tezgâh): aynı proje üzerinde hem kutu_montaji hem sifirdan_uretim çalıştı'
  );
  assert(
   cmpTezgah.kutu_montaji.tipik.elapsedMin < cmpTezgah.sifirdan_uretim.tipik.elapsedMin &&
   cmpTezgah.diff.fasterMode === 'kutu_montaji' &&
   cmpTezgah.diff.timeSavedMin > 0,
   'Karşılaştırma (Tezgâh): hazır montaj (' + cmpTezgah.kutu_montaji.tipik.elapsedMin + ' dk) sıfırdan üretimden (' + cmpTezgah.sifirdan_uretim.tipik.elapsedMin + ' dk) belirgin biçimde hızlı'
  );
  assert(
   cmpTezgah.kutu_montaji.tipik.breakdown.machineMin === 0 &&
   cmpTezgah.sifirdan_uretim.tipik.breakdown.machineMin > 0 &&
   cmpTezgah.sifirdan_uretim.tipik.breakdown.passiveWaitMin === 180,
   'Karşılaştırma (Tezgâh): hazır montajda makine kesim süresi 0 dk, sıfırdan üretimde makine ve 180 dk pasif kür süresi mevcut'
  );

  // Örnek A (operasyonları boş raf projesi — TALAS.pdf.sureMotoru.buildShelfSteps sarmalaması)
  const rafProj = O.createOrnekARaf({ isTrial: true });
  const cmpRaf = Z.compareModes(rafProj);
  assert(
   cmpRaf.kutu_montaji.operationCount >= 5 &&
   cmpRaf.sifirdan_uretim.operationCount >= 8 &&
   cmpRaf.kutu_montaji.tipik.elapsedMin < cmpRaf.sifirdan_uretim.tipik.elapsedMin,
   'Karşılaştırma (Örnek A Raf · sureMotoru sarmalı): hazır montaj (' + cmpRaf.kutu_montaji.tipik.elapsedMin + ' dk) < sıfırdan üretim (' + cmpRaf.sifirdan_uretim.tipik.elapsedMin + ' dk)'
  );
  // Geriye donuk legacy sureMotoru adaptoru testi
  const legacyRes = Z.runLegacySureMotoru(canonicalOps, { toplamIsci: 1, scenario: 'tipik' });
  assert(legacyRes && legacyRes.iscilikKisiDk === 30 && legacyRes.gecenSureDk === 45, 'runLegacySureMotoru köprüsü TALAS.pdf.sureMotoru.schedule ile uyumlu (30 kişi-dk, 45 dk)');

  // =========================================================================
  // 3. 6 AYRI ZAMAN KATEGORİSİ VE PARTİ BAŞINA TEK KURULUM KURALI
  // =========================================================================
  const catOps = [
   Object.assign(
    S.createOperation({ id: 'cat-1', title: 'Parti kesimi (5 adet)', predecessors: [], workerIds: ['W1'], machineIds: ['panel_ebatlama'], setupMin: 12, activeMin: 0, machineMin: 15 }),
    { unitActiveMin: 4, quantity: 5 } // setup=12 (1 kez!), active=4*5=20, machine=15, labor=32
   ),
   Object.assign(
    S.createOperation({ id: 'cat-2', title: 'Dış fason CNC delme beklemesi', predecessors: ['cat-1'], workerIds: [], setupMin: 0, activeMin: 0, passiveMin: 0 }),
    { outsourcedMin: 90 } // outsourced=90
   ),
   S.createOperation({ id: 'cat-3', title: 'Tutkal kür bekleme', predecessors: ['cat-2'], workerIds: [], setupMin: 0, activeMin: 0, passiveMin: 45 }), // passive=45
   Object.assign(
    S.createOperation({ id: 'cat-4', title: 'Hata düzeltme ve yeniden zımpara', predecessors: ['cat-3'], workerIds: ['W1'], setupMin: 0, activeMin: 6, passiveMin: 0 }),
    { reworkMin: 9 } // active=6, rework=9, labor=15
   )
  ];

  const catRes = Z.scheduleOperations(catOps, { scenario: 'tipik' });
  const bd = catRes.breakdown;
  assert(bd.setupMin === 12, '6 kategori · setupMin: parti başına YALNIZ 1 kez sayıldı (12 dk, 5×12=60 değil)');
  assert(bd.laborMin === 47, '6 kategori · laborMin: toplam aktif işçilik 47 kişi-dk ((12+20) + (6+9))');
  assert(bd.machineMin === 15, '6 kategori · machineMin: makine kullanım süresi 15 dk');
  assert(bd.passiveWaitMin === 45, '6 kategori · passiveWaitMin: pasif bekleme 45 dk');
  assert(bd.reworkMin === 9, '6 kategori · reworkMin: tekrar / düzeltme süresi 9 dk');
  assert(bd.outsourcedMin === 90, '6 kategori · outsourcedMin: dış hizmet teslim beklemesi 90 dk');
  assert(catRes.elapsedMin === 32 + 90 + 45 + 15, '6 kategori · toplam geçen süre 182 dk tam sayı olarak hesaplandı');

  // =========================================================================
  // 4. 3 SENARYO (0.8× / 1.0× / 1.35×) + İYİMSERDE KÜR SÜRESİNİN KISALTILMAMASI + TAM SAYI DAKİKA
  // =========================================================================
  const scenRes = Z.runScenarios(canonicalOps);
  assert(
   scenRes.iyimser.elapsedMin === 42 &&
   scenRes.tipik.elapsedMin === 45 &&
   scenRes.temkinli.elapsedMin === 51,
   '3 senaryo (kanonik DAG): iyimser=42 dk < tipik=45 dk < temkinli=51 dk'
  );
  assert(
   scenRes.iyimser.passiveWaitMin === 30 &&
   scenRes.tipik.passiveWaitMin === 30 &&
   scenRes.temkinli.passiveWaitMin === 30,
   'Kimyasal kür koruma kuralı: 30 dk pasif kür süresi iyimser (0.8×) senaryoda ASLA 24 dk\'ya kısaltılmadı'
  );

  // Tezgah projesinde de 180 dk tutkal+yag kuru iyimser modda kisalmamali
  const tzSim = Z.simulateProject(tezgahProj);
  assert(
   tzSim.iyimser.passiveWaitMin === 180 &&
   tzSim.tipik.passiveWaitMin === 180 &&
   tzSim.iyimser.elapsedMin < tzSim.tipik.elapsedMin &&
   tzSim.tipik.elapsedMin < tzSim.temkinli.elapsedMin,
   'Tezgâh 3 senaryo: 180 dk pasif kür iyimserde korundu; toplam süre iyimser < tipik < temkinli'
  );

  // Tum senaryolarda ondalik dakika karmasasi yok — hepsi tam sayi dakika!
  const allBarsInteger = ['iyimser', 'tipik', 'temkinli'].every(k =>
   tzSim[k].timeline.every(b =>
    Number.isInteger(b.startMin) &&
    Number.isInteger(b.endMin) &&
    Number.isInteger(b.durationMin) &&
    Number.isInteger(b.laborMin) &&
    Number.isInteger(b.passiveWaitMin)
   )
  );
  assert(allBarsInteger, 'Zaman çubukları: tüm senaryolarda startMin, endMin, durationMin, laborMin tam sayı dakika');

  // =========================================================================
  // 5. BİLİNMEYEN SÜRE KATI KURALI (null / undefined ASLA 0 SAYILMAZ!)
  // =========================================================================
  const unkOps = [
   S.createOperation({ id: 'u1', title: 'Ölçme (bilinen)', predecessors: [], workerIds: ['W1'], setupMin: 0, activeMin: 10, passiveMin: 0 }),
   S.createOperation({ id: 'u2', title: 'Özel oyma (süresi belirsiz)', predecessors: ['u1'], workerIds: ['W1'], setupMin: null, activeMin: null, passiveMin: null }),
   S.createOperation({ id: 'u3', title: 'Son montaj (bilinen)', predecessors: ['u2'], workerIds: ['W1'], setupMin: 0, activeMin: 15, passiveMin: 0 })
  ];
  const unkRes = Z.scheduleOperations(unkOps, { scenario: 'tipik' });
  const u2Bar = unkRes.timeline.find(b => b.id === 'u2');
  assert(unkRes.hasMissingDurations === true, 'Bilinmeyen süre: hasMissingDurations === true');
  assert(unkRes.missingTimeOps.length === 1 && unkRes.missingTimeOps[0].id === 'u2', 'Bilinmeyen süre: missingTimeOps[] içinde u2 listelendi');
  assert(unkRes.knownTotalMin === 25, 'Bilinmeyen süre: knownTotalMin yalnızca bilinen işlemlerden 25 dk (10 + 15)');
  assert(unkRes.elapsedMin === null, 'Bilinmeyen süre: gerçek toplam elapsedMin = null (bilinmeyen işlem 0 sayılıp 25 dk uydurulmadı!)');
  assert(u2Bar && u2Bar.missing === true && u2Bar.durationMin === null && u2Bar.startMin === null, 'Bilinmeyen süre: u2 çubuğu missing=true ve durationMin=null (ASLA 0 değil)');

  // Örnek B (ölçeksiz fotoğraf) da bilinmeyen süreleri dürüstçe raporlamalı
  const fotoProj = O.createOrnekBKitaplikFoto({ isTrial: true });
  const fotoSim = Z.simulateProject(fotoProj);
  assert(
   fotoSim.hasMissingDurations === true &&
   fotoSim.missingTimeOps.length >= 2 &&
   fotoSim.elapsedMin === null,
   'Örnek B (ölçeksiz fotoğraf): süre uydurulmadı, hasMissingDurations=true ve elapsedMin=null döndü'
  );

  // =========================================================================
  // 6. GERÇEK KRONOMETRE (DURAKLATMA HARİÇ) VE TAHMİN-GERÇEKLEŞEN KAYDI
  // =========================================================================
  const sw = Z.createStopwatch();
  const T0 = 1700000000000;
  const MIN = 60000;

  sw.start('op-tz-1', T0, 'Büyük levha kaba kesimi');
  // 12 dk calisti
  sw.pause(T0 + 12 * MIN);
  assert(sw.getElapsedMinutes(T0 + 25 * MIN) === 12 && sw.getPausedMinutes(T0 + 25 * MIN) === 13, 'Kronometre: duraklatma sırasında aktif süre 12 dk\'da sabit kaldı, duraklatma 13 dk ölçüldü');
  // Toplam 20 dk duraklatma sonunda devam et (T0 + 32 dk)
  sw.resume(T0 + 32 * MIN);
  // 8 dk daha calisti (T0 + 40 dk) -> ikinci kez duraklat
  sw.pause(T0 + 40 * MIN);
  // 5 dk daha duraklatmada kalip duraklatma halindeyken stop() (T0 + 45 dk)
  const stopRes = sw.stop(T0 + 45 * MIN);

  assert(
   stopRes.actualMin === 20 &&
   stopRes.pausedMin === 25 &&
   stopRes.totalWallMs === 45 * MIN &&
   stopRes.pauseCount === 2,
   'Kronometre: 2 duraklatma aralığı (20 + 5 = 25 dk) tamamen hariç tutuldu; net aktif 20 dk, duvar saati 45 dk'
  );

  // Tahmin vs gerceklesen kaydi -> project.timeline.actualLogs[]
  // op-tz-1 tahmini: setup 10 + active 20 = 30 dk
  const rec1 = Z.recordActualDuration(tezgahProj, 'op-tz-1', stopRes.actualMin, stopRes.pausedMin, { nowMs: T0 + 45 * MIN });
  assert(
   rec1.ok === true &&
   rec1.entry.predictedMin === 30 &&
   rec1.entry.actualMin === 20 &&
   rec1.entry.pausedMin === 25 &&
   rec1.entry.diffMin === -10 &&
   rec1.entry.ratio === 0.67 &&
   /hızlı/i.test(rec1.entry.note) &&
   /25 dk/i.test(rec1.entry.note),
   'Tahmin vs Gerçekleşen (hızlı): predicted=30, actual=20, paused=25, diff=-10, ratio=0.67 ve Türkçe not oluşturuldu'
  );

  // stopAndRecord() ile tahminden uzun suren kayit (op-tz-2 tahmini: setup 8 + active 25 = 33 dk; gerceklesen 42 dk)
  sw.start('op-tz-2', T0 + 50 * MIN);
  sw.pause(T0 + 70 * MIN); // 20 dk aktif
  sw.resume(T0 + 80 * MIN); // 10 dk duraklatma
  const sr2 = sw.stopAndRecord(tezgahProj, {}, T0 + 102 * MIN); // +22 dk aktif => toplam 42 dk aktif, 10 dk duraklatma
  assert(
   sr2.stopped.actualMin === 42 &&
   sr2.stopped.pausedMin === 10 &&
   sr2.recorded.ok === true &&
   sr2.recorded.entry.predictedMin === 33 &&
   sr2.recorded.entry.diffMin === 9 &&
   sr2.recorded.entry.ratio === 1.27 &&
   /uzun/i.test(sr2.recorded.entry.note),
   'stopAndRecord (uzun): op-tz-2 predicted=33, actual=42, paused=10, diff=+9, ratio=1.27 kaydedildi'
  );

  assert(
   Array.isArray(tezgahProj.timeline.actualLogs) &&
   tezgahProj.timeline.actualLogs.length === 2 &&
   tezgahProj.timeline.actualSummary.totalPredictedMin === 63 &&
   tezgahProj.timeline.actualSummary.totalActualMin === 62 &&
   tezgahProj.timeline.actualSummary.totalPausedMin === 35,
   'project.timeline.actualLogs[] ve actualSummary 2 kaydı eksiksiz tuttu (tahmin 63, gerçek 62, duraklatma 35 dk)'
  );

  // Yeniden simulasyon calistirildiginda actualLogs[] korunmali!
  Z.simulateProject(tezgahProj);
  assert(
   tezgahProj.timeline.actualLogs.length === 2,
   'Yeniden simülasyon sonrası project.timeline.actualLogs[] kayıtları silinmeden korundu'
  );

  // Gecersiz / negatif actualMin reddi
  const badRec = Z.recordActualDuration(tezgahProj, 'op-tz-1', null, 0);
  assert(badRec.ok === false, 'recordActualDuration: null/geçersiz gerçekleşen süre reddedildi (0 uydurulmadı)');

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p08',
  name: 'Paket 08 · Süre Simülasyonu ve Gerçek Zaman Kaydı',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P08 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
