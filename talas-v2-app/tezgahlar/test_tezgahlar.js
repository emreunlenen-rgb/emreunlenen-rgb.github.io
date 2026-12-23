window.TALAS = window.TALAS || {};
window.TALAS.tezgahlar = window.TALAS.tezgahlar || {};

// TALAŞ · Tezgâhlar ve Atölye Kaynakları Doğrulama Test Paketi
window.TALAS.tezgahlar.runTests = function () {
 'use strict';

 const M = window.TALAS && window.TALAS.tezgahlar && window.TALAS.tezgahlar.motor;
 const passed = [];
 const failed = [];

 function assert(cond, label) {
  if (cond) {
   passed.push('✓ ' + label);
  } else {
   failed.push('✗ ' + label);
  }
 }

 // Test öncesi localStorage yedeği al ve sonunda geri yükle
 const backupKeys = [
  'talas.tezgah_atolye.1',
  'talas.ekipman.1',
  'talas.profil.1'
 ];
 const lsBackup = {};
 backupKeys.forEach(k => {
  try { lsBackup[k] = localStorage.getItem(k); } catch (_) { lsBackup[k] = null; }
 });

 try {
  assert(!!M && M.STORAGE_KEY === 'talas.tezgah_atolye.1', 'Motor yüklü ve STORAGE_KEY = talas.tezgah_atolye.1');

  // =========================================================================
  // 1. KİŞİSEL KAYIT İZOLASYONU (MATRIX ASLA OTOMATİK YAZILMAZ)
  // =========================================================================
  try { localStorage.removeItem(M.STORAGE_KEY); } catch (_) {}
  const freshUser = M.loadState();
  assert(freshUser.isExampleProfile === false && Object.keys(freshUser.stations).length === 0,
   'Boş kullanıcı profilinde MATRIX istasyonları otomatik eklenmiyor');
  assert(localStorage.getItem(M.STORAGE_KEY) === null,
   'loadState() yerel depolamaya MATRIX profilini otomatik yazmıyor');

  // Opt-in MATRIX örneği (persist: false varsayılan)
  const matrix = M.loadMatrixExampleProfile();
  assert(matrix.isExampleProfile === true && matrix.room.widthMm === 6000 && matrix.room.depthMm === 4000,
   'loadMatrixExampleProfile() 6000×4000 mm MATRIX STUDIO örnek profilini açık seçimle yüklüyor');
  assert(localStorage.getItem(M.STORAGE_KEY) === null,
   'loadMatrixExampleProfile() varsayılan olarak diğer kullanıcıların kaydının üzerine yazmıyor');

  // =========================================================================
  // 2. 8 MATRIX MODELİ (TZ-01..TZ-08), KOORDİNATLAR VE PARAMETRİK YAYILIM
  // =========================================================================
  const expectedCoords = {
   'TZ-01': [0, 0, 2400, 700],
   'TZ-02': [2500, 0, 2000, 500],
   'TZ-03': [4600, 0, 1400, 700],
   'TZ-04': [0, 1350, 800, 1200],
   'TZ-05': [5200, 1250, 800, 1050],
   'TZ-06': [5350, 2550, 650, 650],
   'TZ-07': [0, 3350, 1450, 650],
   'TZ-08': [2100, 1700, 1800, 850]
  };
  let all8Valid = true;
  let allStartDraft = true;
  let allEditableAnd3D = true;
  M.STATION_IDS.forEach(id => {
   const st = matrix.stations[id];
   const exp = expectedCoords[id];
   if (!st || st.layout.x !== exp[0] || st.layout.y !== exp[1] || st.footprintMm.width !== exp[2] || st.footprintMm.depth !== exp[3]) {
    all8Valid = false;
   }
   if (st.status !== 'taslak') allStartDraft = false;
   if (!Array.isArray(st.assemblySteps3D) || st.assemblySteps3D.length < 3 || !Array.isArray(st.parts) || st.parts.length === 0) {
    allEditableAnd3D = false;
   }
  });
  assert(all8Valid, 'Tüm 8 istasyon (TZ-01..TZ-08) doğru başlangıç koordinatı ve taban alanıyla yüklendi');
  assert(allStartDraft, 'Kalıcı istasyonların hiçbiri başlangıçta atolyemde_hazir varsayılmıyor (hepsi taslak)');
  assert(allEditableAnd3D, 'Tüm 8 model parça listesi ve 3B montaj adımlarıyla düzenlenebilir durumda');

  // TZ-03 özel MATRIX kuralları: 900 mm, 18 çam + 18 huş, 80×80 ayak, 50×100 kayıt, 18 çam alt tabla
  const tz03 = matrix.stations['TZ-03'];
  assert(tz03.footprintMm.height === 900 && tz03.measurements.ust_tabla_kalinlik.valueMm === 36 && tz03.measurements.ayak_boyu.valueMm === 864,
   'TZ-03 İ03 elektronik tezgâhı 900 mm hedef yükseklik, 18+18 mm üst tabla ve 864 mm ayak boyu doğru');

  // Parametrik değişiklik yayılımı (TZ-02 genişlik & kutu boyu -> parça, maliyet, süre güncellenir; doğrulanmış değer korunur)
  const tz02BeforeCost = matrix.stations['TZ-02'].estimatedCostTry;
  const tz02BeforeShelves = matrix.stations['TZ-02'].parts.find(p => p.code === 'TZ02-P02').qty;
  const rTz02 = M.recalcStation(matrix, 'TZ-02', { widthMm: 2600, boxWidthMm: 350 }, { fromUser: true });
  assert(rTz02.ok && matrix.stations['TZ-02'].footprintMm.width === 2600 &&
   matrix.stations['TZ-02'].parts.find(p => p.code === 'TZ02-P02').qty !== tz02BeforeShelves &&
   matrix.stations['TZ-02'].estimatedCostTry !== tz02BeforeCost,
   'Parametrik değişiklik (TZ-02) parça adedini, taban alanını ve tahmini maliyeti birlikte güncelliyor');

  // Kullanıcı doğruladığı ölçüyü dış/otomatik öneri ezemez
  const overwriteAttempt = M.recalcStation(matrix, 'TZ-02', { widthMm: 1800 }, { fromUser: false });
  assert(matrix.stations['TZ-02'].footprintMm.width === 2600 && overwriteAttempt.blockedFields.length === 1,
   'Kullanıcının doğruladığı ölçü (widthMm=2600) otomatik/dış öneri tarafından ezilemiyor');
  // Geri eski değere al
  M.recalcStation(matrix, 'TZ-02', { widthMm: 2000, boxWidthMm: 400 }, { fromUser: true });

  // =========================================================================
  // 3. EK EKİPMAN, GEÇİCİ İSTASYONLAR VE BİLİNMEYEN STOK
  // =========================================================================
  const portableIds = matrix.portableTools.map(t => t.id);
  assert(portableIds.includes('japon_ryoba_testere') && portableIds.includes('dasqua_dijital_kumpas') &&
   portableIds.includes('hands_minifix_aparati') && portableIds.includes('matkap') && portableIds.includes('iskenceler'),
   'MATRIX taşınabilir aletleri (Ryoba, Dasqua kumpas, Hands minifix, matkap, işkenceler) tanımlı');
  assert(matrix.portableTools.every(t => t.usableWithoutFixedStation === true && t.recommendedStorage.length > 0),
   'Taşınabilir aletler sabit istasyon olmadan kullanılabiliyor ve saklama yeri önerisi içeriyor');
  assert(matrix.temporaryStations.length === 2 &&
   matrix.temporaryStations.every(ts => ts.isTemporary === true && ts.isPermanent === false) &&
   !matrix.stations['gecici_testere_1'] && !matrix.stations['gecici_testere_2'],
   'İki geçici testere istasyonu kalıcı TZ-01..TZ-08 istasyonlarından kesin olarak ayrı tutuluyor');
  assert(matrix.stock.lumber.status === 'bilinmiyor' && matrix.stock.lumber.quantity === null &&
   matrix.stock.plywood.status === 'bilinmiyor' && matrix.stock.plywood.quantity === null,
   'Kereste ve kontrplak stok miktarları açıkça bilinmiyor (null) olarak işaretli');

  // =========================================================================
  // 4. EKSİK MAKİNE ÖLÇÜSÜ (TZ-01) VE TERS MONTAJ KALKANI (TZ-07)
  // =========================================================================
  assert(matrix.stations['TZ-01'].measurements.makine_tabla_yuksekligi.valueMm === null &&
   matrix.stations['TZ-01'].measurements.makine_tabla_yuksekligi.source === 'bilinmiyor' &&
   matrix.stations['TZ-01'].measurements.orta_tabla_kotu.valueMm === null &&
   matrix.stations['TZ-01'].unknowns.some(u => u.field === 'miterSawDeckHeightMm'),
   'TZ-01 gönye testere modeli/tabla yüksekliği bilinmiyorken orta tabla kotu uydurulmuyor (null/bilinmiyor)');

  M.recalcStation(matrix, 'TZ-01', { miterSawDeckHeightMm: 95, miterSawModel: 'Kullanıcı Doğrulamalı Model' }, { fromUser: true });
  assert(matrix.stations['TZ-01'].measurements.orta_tabla_kotu.valueMm === 805 &&
   matrix.stations['TZ-01'].measurements.orta_tabla_kotu.source === 'parametrik_hesap',
   'TZ-01 miterSawDeckHeightMm=95 girilince orta tabla kotu 805 mm (parametrik_hesap) olarak hesaplanıyor');

  // TZ-07 ters montaj kalkanı
  const badInvert = M.recalcStation(matrix, 'TZ-07', { routerInvertedMount: true }, { fromUser: true });
  assert(badInvert.ok === false && matrix.stations['TZ-07'].routerInvertedMountActive === false &&
   badInvert.blockedFields.some(b => b.field === 'routerInvertedMount'),
   'TZ-07 üretici uyumu doğrulanmadan Bosch POF 1200 AE ters montaj varsayımını engelliyor');

  // =========================================================================
  // 5. ODA PLANI: TAŞMA, ÇAKIŞMA, KİLİT, DÖNDÜRME, GERİ ALMA, GÜVENLİK DENETİMİ
  // =========================================================================
  const initVal = M.validateRoomLayout(matrix);
  assert(initVal.outOfBounds.length === 0 && initVal.collisions.length === 0,
   'MATRIX önerilen 6000×4000 yerleşiminde fiziksel taban taşması veya çakışması yok');
  assert(initVal.layoutSafe === false && initVal.unverifiedChecks.length === 6,
   'Doğrulanmamış kapı/pencere/malzeme/emiş/kılavuz/dolaşım denetimleri varken layoutSafe=false');

  // Fiziksel taban ile çalışma alanı ayrı
  const tz08Rects = M.getStationRects(matrix.stations['TZ-08']);
  assert(tz08Rects.workZoneRect.w > tz08Rects.footprintRect.w && tz08Rects.workZoneRect.d > tz08Rects.footprintRect.d,
   'Fiziksel taban alanı (footprintRect) ile çalışma alanı (workZoneRect) ayrı hesaplanıyor');

  // Oda dışına taşma testi
  const oobMove = M.moveStation(matrix, 'TZ-08', 5000, 1700);
  assert(oobMove.ok && oobMove.validation.outOfBounds.some(e => e.stationId === 'TZ-08' && e.type === 'oda_disina_tasma'),
   'Oda dışına taşma (oda_disina_tasma) doğru yakalanıyor');

  // Çakışma testi
  M.moveStation(matrix, 'TZ-08', 2500, 0); // TZ-02 ile çakışır
  const colVal = M.validateRoomLayout(matrix);
  assert(colVal.collisions.some(c => c.type === 'cakisma' && c.stations.includes('TZ-08') && c.stations.includes('TZ-02')),
   'İstasyon fiziksel taban çakışması (cakisma) doğru yakalanıyor');

  // Döndürme, kilitleme ve öneriye geri alma
  M.revertLayoutRecommendation(matrix, 'TZ-08');
  assert(matrix.stations['TZ-08'].layout.x === 2100 && matrix.stations['TZ-08'].layout.y === 1700,
   'revertLayoutRecommendation() TZ-08 koordinatlarını önerilen (2100, 1700) konumuna geri alıyor');

  M.rotateStation(matrix, 'TZ-08', 90);
  const rotRects = M.getStationRects(matrix.stations['TZ-08']);
  assert(rotRects.footprintRect.w === 850 && rotRects.footprintRect.d === 1800,
   'rotateStation(90°) taban en/derinlik boyutlarını doğru çeviriyor');
  M.undoLayoutChange(matrix);
  assert(matrix.stations['TZ-08'].layout.rotationDeg === 0, 'undoLayoutChange() son yerleşim değişikliğini geri alıyor');

  M.toggleLock(matrix, 'TZ-08', true);
  const lockedMove = M.moveStation(matrix, 'TZ-08', 100, 100);
  assert(lockedMove.ok === false && lockedMove.locked === true, 'Kilitli istasyon sürüklenemiyor/taşınamıyor');
  M.toggleLock(matrix, 'TZ-08', false);

  // =========================================================================
  // 6. KAYNAK DÖNGÜSÜ VE ÖZ-BAĞIMLILIK DENETİMİ
  // =========================================================================
  const selfCheck = M.canBuildStationWithoutSelf(matrix, 'TZ-08');
  assert(selfCheck.ok && selfCheck.noSelfDependency === true && selfCheck.hasCycle === false && selfCheck.availableSupports.length > 0,
   'İlk tezgâh TZ-08 kendi varlığına bağlı değil ve mevcut taşınabilir/geçici destekleri listeliyor');

  const syntheticCycle = M.detectResourceCycle({
   A: { buildDependencies: ['B'] },
   B: { buildDependencies: ['A'] }
  });
  assert(syntheticCycle.hasCycle === true && syntheticCycle.cycles.length > 0,
   'detectResourceCycle() yapay kaynak döngüsünü (A ↔ B) yakalıyor');

  // =========================================================================
  // 7. TAM TZ-08 → TT-02 UÇTAN UCA AKIŞI VE HAZIR DURUMU GERİ ALMA
  // =========================================================================
  const flowState = M.loadMatrixExampleProfile();
  const tt02 = M.SAMPLE_PRODUCTS['TT-02'];

  // Adım 1-2: Dijital prova tamamla + eğitim puanıyla hazır yapmaya çalış -> ENGELLENMELİ
  M.completeDigitalRehearsal(flowState, 'TZ-08');
  const tryDigitalReady = M.setStationStatus(flowState, 'TZ-08', 'atolyemde_hazir', { triggeredBy: 'dijital_montaj', userConfirmed: true });
  const tryXpReady = M.setStationStatus(flowState, 'TZ-08', 'atolyemde_hazir', { triggeredBy: 'egitim_puani', userConfirmed: true });
  const tryUnconfirmed = M.setStationStatus(flowState, 'TZ-08', 'atolyemde_hazir', {});
  assert(tryDigitalReady.ok === false && tryXpReady.ok === false && tryUnconfirmed.ok === false &&
   flowState.stations['TZ-08'].status === 'dijital_prova',
   'Dijital montaj, eğitim puanı veya onaysız çağrı TZ-08 istasyonunu atolyemde_hazir yapamıyor');

  // TT-02 açıldığında TZ-08 henüz hazır kaynaklarda görünmemeli
  const recBefore = M.recommendStationsForProduct(flowState, tt02);
  assert(!recBefore.readyStationIds.includes('TZ-08') &&
   recBefore.recommendations.find(r => r.operationId === 'op-montaj').selectedStationId === null,
   'Dijital prova sonrası TT-02 açıldığında TZ-08 henüz hazır kaynaklar arasında görünmüyor');

  // Adım 3-4: Kullanıcı "Gerçekte kurdum" onayı verir -> TT-02 TZ-08'i önerir
  const confirmed = M.setStationStatus(flowState, 'TZ-08', 'atolyemde_hazir', { userConfirmed: true });
  assert(confirmed.ok === true && flowState.stations['TZ-08'].status === 'atolyemde_hazir',
   'Kullanıcı fiziksel kurulumu doğrulayınca TZ-08 atolyemde_hazir oluyor');

  const recAfter = M.recommendStationsForProduct(flowState, tt02);
  const montajRec = recAfter.recommendations.find(r => r.operationId === 'op-montaj');
  assert(montajRec && montajRec.selectedStationId === 'TZ-08' &&
   montajRec.fitEvaluation && montajRec.fitEvaluation.fits === true &&
   montajRec.fitEvaluation.message === 'Tabure ve işkence alanı bu yüzeye sığıyor',
   'TT-02 (380×380×450 mm masif huş) için TZ-08 öneriliyor ve tam "Tabure ve işkence alanı bu yüzeye sığıyor" mesajı veriliyor');
  assert(recAfter.addedStationBuildCostTry === 0 && recAfter.addedStationBuildTimeMin === 0,
   'Hazır TZ-08 imalat maliyeti ve süresi TT-02 projesine yeniden eklenmiyor');

  // Eşzamanlı iş çakışması engeli (iki ürün aynı zaman diliminde TZ-08'e verilemez)
  const busySchedule = [{ jobId: 'PRJ-X', operationId: 'op-montaj', stationId: 'TZ-08', startMin: 30, endMin: 70 }];
  const recBusy = M.recommendStationsForProduct(flowState, tt02, { existingSchedule: busySchedule });
  assert(recBusy.recommendations.find(r => r.operationId === 'op-montaj').selectedStationId === null,
   'Aynı zaman diliminde (35-80 dk vs 30-70 dk) dolu olan TZ-08 ikinci işe çifte atanmıyor');

  const conflictRes = M.checkScheduleConflicts([
   { jobId: 'J1', stationId: 'TZ-08', startMin: 10, endMin: 50 },
   { jobId: 'J2', stationId: 'TZ-08', startMin: 40, endMin: 80 }
  ]);
  assert(conflictRes.hasConflict === true && conflictRes.conflicts.length === 1,
   'checkScheduleConflicts() çakışan zaman dilimlerini doğru tespit ediyor');

  // Hazır durumunu geri alma -> bağlı projeyi uyarır ama sessizce DEĞİŞTİRMEZ
  flowState.savedProjects.push({
   id: 'prj-tt02-1',
   title: 'TT-02 Üç Ayaklı Üçgen Tabure',
   assignedStations: ['TZ-08'],
   operations: [{ id: 'op-montaj', stationId: 'TZ-08' }]
  });
  const rev = M.revokeStationReady(flowState, 'TZ-08');
  assert(rev.ok && rev.replanSuggested === true && rev.projectsMutated === false &&
   rev.affectedProjects.length === 1 && rev.affectedProjects[0].projectId === 'prj-tt02-1' &&
   flowState.savedProjects[0].assignedStations[0] === 'TZ-08',
   'TZ-08 hazır durumu geri alınınca bağlı TT-02 projesi uyarılıyor ve önceki plan sessizce değiştirilmiyor');

  // =========================================================================
  // 8. BÜYÜK MASA (TM-04, 2000×900 mm) TZ-08'E SIĞMAZ VE KÜÇÜLTÜLMEZ
  // =========================================================================
  const tm04 = M.SAMPLE_PRODUCTS['TM-04'];
  const tableFit = M.evaluateAssemblyFit(tm04, flowState.stations['TZ-08']);
  assert(tableFit.fits === false && tableFit.productShrunk === false &&
   tableFit.evaluatedProductDimsMm.width === 2000 && tableFit.evaluatedProductDimsMm.depth === 900 &&
   tableFit.stageResults.some(s => s.fits === false) && tableFit.reasons.length > 0,
   'Büyük masa (TM-04, 2000×900 mm) TZ-08 yüzeyine sığmıyor, gerekçe gösteriliyor ve ürün ölçüsü küçültülmüyor');

  // =========================================================================
  // 9. İKİ YAN ARASINDAKİ RAF PARAMETRİK HESABI (YAPAY ZEKÂYA ATFEDİLMEZ)
  // =========================================================================
  const shelf18 = M.calculateShelfNetWidth({ outerWidthMm: 800, totalClearanceMm: 2, sideThicknessMm: 18 });
  const shelf16 = M.calculateShelfNetWidth({ outerWidthMm: 800, totalClearanceMm: 2, sideThicknessMm: 16 });
  assert(shelf18.netWidthMm === 762 && shelf18.source === 'parametrik_hesap' && shelf18.attributedToAi === false,
   'Raf parametrik hesabı (800, 2, 18 -> 762 mm) doğru ve attributedToAi=false');
  assert(shelf16.netWidthMm === 766 && shelf16.source === 'parametrik_hesap' && shelf16.attributedToAi === false,
   'Raf parametrik hesabı (800, 2, 16 -> 766 mm) doğru ve attributedToAi=false');

  // =========================================================================
  // 10. KAYIT AKTARIMI VE ESKİ PROFİL UYUMLULUĞU
  // =========================================================================
  const exported = M.exportProfileJson(flowState);
  const imported = M.importProfileJson(exported);
  assert(imported.ok && imported.state.profileId === 'matrix_studio_ornek' &&
   imported.state.savedProjects.length === 1,
   'exportProfileJson / importProfileJson atölye kaydını kayıpsız aktarıyor');

  const legacyEquip = { preset: 'hobi', owned: ['el_testeresi', 'matkap', 'mengene'] };
  const migrated = M.migrateLegacyProfile(legacyEquip);
  assert(migrated.isExampleProfile === false && Object.keys(migrated.stations).length === 0 &&
   migrated.portableTools.length === 3 && migrated.meta.migratedFrom === 'talas.ekipman.1',
   'Eski talas.ekipman.1 profili kayıpsız aktarılıyor ve MATRIX profili bulaştırılmıyor');

 } catch (err) {
  failed.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.stack ? err.stack : String(err)));
 } finally {
  backupKeys.forEach(k => {
   try {
    if (lsBackup[k] === null) localStorage.removeItem(k);
    else localStorage.setItem(k, lsBackup[k]);
   } catch (_) {}
  });
 }

 return {
  ok: failed.length === 0,
  total: passed.length + failed.length,
  passedCount: passed.length,
  failedCount: failed.length,
  passed,
  failed
 };
};
