window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 12 Doğrulama Test Paketi (İleri Ürün Deneyleri — Özellik Anahtarlı, Varsayılan Kapalı)
window.TALAS.final.tests.p12 = function(opts){
 'use strict';

 const S = window.TALAS.final.sozlesme;
 const O = window.TALAS.final.ornekler;
 const D = window.TALAS.final.deneyler;

 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 const EXPECTED_DISCLAIMER = 'Deneysel prototip — ticari hizmet değildir; gerçek ödeme, hesap, yayın veya öğrenci verisi kullanılmaz';
 const ALL_FLAGS = ['arRoomPreview', 'localShare', 'marketplaceCatalog', 'educatorClass', 'creditEstimator'];

 try{
  assert(!!S && !!O && !!D, 'sozlesme, ornekler ve final.deneyler modülleri window.TALAS.final altında yüklü');
  assert(D.PROTOTYPE_DISCLAIMER === EXPECTED_DISCLAIMER, 'Açık ticari olmayan prototip uyarısı tam metinle tanımlı');

  // =========================================================================
  // 1. VARSAYILAN KAPALI KURALI VE KAPALIYKEN { disabled: true } DÖNÜŞÜ
  // =========================================================================
  S.flags.reset();
  const defaults = S.flags.DEFAULT_FLAGS;
  const initialAll = S.flags.getAll();
  assert(
   ALL_FLAGS.every(function(k){ return defaults[k] === false && initialAll[k] === false && S.flags.isEnabled(k) === false; }),
   'Tüm 5 özellik anahtarı varsayılan olarak false (kapalı)'
  );

  const tezgahProj = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  const offAr = D.getScaledRoomPreview(tezgahProj, { widthMm: 3000, depthMm: 2500 });
  const offShare = D.createApprovedLocalSharePacket(tezgahProj, { userApproved: true });
  const offMarket = D.getSampleMarketplaceCatalog();
  const offEdu = D.getAnonymousClassSample();
  const offCredit = D.estimateFreeFirstAndCredits('photo_vision');

  assert(offAr.disabled === true && offAr.flag === 'arRoomPreview' && offAr.disclaimer === EXPECTED_DISCLAIMER, 'arRoomPreview kapalıyken { disabled: true } ve prototip uyarısı döndürdü');
  assert(offShare.disabled === true && offShare.flag === 'localShare' && offShare.disclaimer === EXPECTED_DISCLAIMER, 'localShare kapalıyken { disabled: true } ve prototip uyarısı döndürdü');
  assert(offMarket.disabled === true && offMarket.flag === 'marketplaceCatalog' && offMarket.disclaimer === EXPECTED_DISCLAIMER, 'marketplaceCatalog kapalıyken { disabled: true } ve prototip uyarısı döndürdü');
  assert(offEdu.disabled === true && offEdu.flag === 'educatorClass' && offEdu.disclaimer === EXPECTED_DISCLAIMER, 'educatorClass kapalıyken { disabled: true } ve prototip uyarısı döndürdü');
  assert(offCredit.disabled === true && offCredit.flag === 'creditEstimator' && offCredit.disclaimer === EXPECTED_DISCLAIMER, 'creditEstimator kapalıyken { disabled: true } ve prototip uyarısı döndürdü');

  // =========================================================================
  // 2. DENEY 1: arRoomPreview (Ölçekli Oda Yerleşimi + Kapı/Yürüme + WebXR Probe)
  // =========================================================================
  S.flags.set('arRoomPreview', true);
  const arFit = D.getScaledRoomPreview(tezgahProj, { widthMm: 2600, depthMm: 2100, heightMm: 2600, doorWidthMm: 900 });
  assert(
   arFit.disabled === false &&
   arFit.ok === true &&
   arFit.fitsRoom === true &&
   arFit.clearance.status === 'uygun' &&
   arFit.clearance.walkClearanceOk === true &&
   arFit.clearance.frontClearanceMm >= 600 &&
   arFit.clearance.doorPassageAssembledOk === true &&
   arFit.placement2D && arFit.preview3D &&
   arFit.disclaimer === EXPECTED_DISCLAIMER,
   'arRoomPreview: 1500×700×850 mm tezgâh 2600×2100 mm odaya sığdı, yürüme/kapı kontrolü uygun ve 2B/3B yerleşim üretildi'
  );

  // Dar gecis testi (oda derinligi 1100 mm -> 700 mm tezgah + 20 mm bosluk = 380 mm on gecis < 600 mm)
  const arTight = D.getScaledRoomPreview(tezgahProj, { widthMm: 2000, depthMm: 1100, heightMm: 2500 });
  assert(
   arTight.fitsRoom === true &&
   arTight.clearance.walkClearanceOk === false &&
   arTight.clearance.status === 'dar_gecis' &&
   arTight.warnings.length > 0,
   'arRoomPreview: dar yürüme boşluğunda (380 mm < 600 mm) dar_gecis uyarısı üretildi'
  );

  // Sigmayan oda testi
  const arNoFit = D.getScaledRoomPreview(tezgahProj, { widthMm: 1200, depthMm: 600, heightMm: 2500 });
  assert(
   arNoFit.fitsRoom === false &&
   arNoFit.clearance.status === 'sigmiyor' &&
   arNoFit.fitsAxes.width === false &&
   arNoFit.fitsAxes.depth === false,
   'arRoomPreview: mobilyadan küçük odada fitsRoom=false ve status=sigmiyor döndü'
  );

  // Olceksiz Ornek B — eksik olcu asla 0 uydurulmaz!
  const fotoProj = O.createOrnekBKitaplikFoto({ isTrial: true });
  const arMissing = D.getScaledRoomPreview(fotoProj, { widthMm: 3000, depthMm: 2500 });
  assert(
   arMissing.ok === false &&
   arMissing.dimensionsMissing === true &&
   arMissing.canPreviewScaled === false &&
   arMissing.fitsRoom === null &&
   arMissing.missingFields.length === 3,
   'arRoomPreview (Örnek B): ölçeksiz projede 0 mm uydurulmadı, dimensionsMissing=true döndü'
  );

  // WebXR probe: yokken desteklenmiyor, mock varken algilanir
  const xrAbsent = D.probeWebXR({ navigatorObj: {} });
  const xrPresent = D.probeWebXR({ navigatorObj: { xr: { isSessionSupported: function(){ return Promise.resolve(true); } } } });
  assert(
   xrAbsent.supported === false && xrAbsent.hasNavigatorXr === false && xrAbsent.fallback === '2d_olcekli_plan',
   'arRoomPreview · WebXR probe: navigator.xr yokken hata atmadan 2B ölçekli plana düştü'
  );
  assert(
   xrPresent.hasNavigatorXr === true && xrPresent.status === 'sorgulanabilir',
   'arRoomPreview · WebXR probe: navigator.xr mevcutsa güvenli biçimde algılandı'
  );

  // =========================================================================
  // 3. DENEY 2: localShare (Açık Onay + Görsel & PII Temizliği + Sıfır Uzak Yükleme)
  // =========================================================================
  S.flags.set('localShare', true);

  const dirtyProject = O.createOrnekARaf({ isTrial: true });
  dirtyProject.meta.ownerEmail = 'usta.gizli@example.com';
  dirtyProject.meta.localPath = 'C:\\Users\\Emre\\Belgeler\\gizli_tasarim.pdf';
  dirtyProject.meta.imageDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk';
  dirtyProject.sourceRef.fileName = 'C:\\Users\\Emre\\Desktop\\ornek_a.pdf';
  dirtyProject.sourceRef.note = 'İletişim: test.kisi@ornek.org · Dosya: /Users/emre/Desktop/gizli.jpg';
  dirtyProject.evidence.push(S.createEvidence({
   id: 'ev-dirty',
   kind: 'gorsel_ai',
   rawText: 'Ham veri data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD ve kisi@domain.com',
   demo: true
  }));
  dirtyProject.evidence[dirtyProject.evidence.length - 1].dataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

  // Onaysiz cagri reddedilmeli
  const shareUnapproved = D.createApprovedLocalSharePacket(dirtyProject, {});
  const shareExplicitFalse = D.createApprovedLocalSharePacket(dirtyProject, { userApproved: false });
  assert(
   shareUnapproved.ok === false && shareUnapproved.requiresApproval === true && shareUnapproved.remoteUpload === false &&
   shareExplicitFalse.ok === false && shareExplicitFalse.requiresApproval === true,
   'localShare: userApproved: true olmadan yerel paylaşım paketi reddedildi'
  );

  // Onayli cagri temiz JSON uretmeli
  const shareRes = D.createApprovedLocalSharePacket(dirtyProject, { userApproved: true });
  const parsedShare = shareRes.ok ? JSON.parse(shareRes.json) : null;
  assert(
   shareRes.ok === true &&
   shareRes.userApproved === true &&
   shareRes.remoteUpload === false &&
   shareRes.networkCalls === 0 &&
   shareRes.imagesStripped === true &&
   shareRes.piiStripped === true &&
   shareRes.disclaimer === EXPECTED_DISCLAIMER &&
   !!parsedShare && parsedShare.format === 'talas.local.share.v1',
   'localShare: açık onayla sıfır uzak yüklemeli geçerli yerel JSON paketi oluşturuldu'
  );
  assert(
   !/data:image\//i.test(shareRes.json) &&
   !/usta\.gizli@example\.com/i.test(shareRes.json) &&
   !/test\.kisi@ornek\.org/i.test(shareRes.json) &&
   !/kisi@domain\.com/i.test(shareRes.json) &&
   !/C:\\\\Users\\\\Emre/i.test(shareRes.json) &&
   !/\/Users\/emre/i.test(shareRes.json) &&
   shareRes.strippedStats.imagesCount >= 2 &&
   shareRes.strippedStats.emailsCount >= 3 &&
   shareRes.strippedStats.pathsCount >= 2,
   'localShare: ham görseller, e-posta adresleri ve Windows/Unix yerel yollar paketten tamamen temizlendi'
  );

  // =========================================================================
  // 4. DENEY 3: marketplaceCatalog (3 Özgün Plan + Ticari Olmayan Etiketler)
  // =========================================================================
  S.flags.set('marketplaceCatalog', true);
  const cat = D.getSampleMarketplaceCatalog();
  assert(
   cat.ok === true &&
   cat.disabled === false &&
   cat.count === 3 &&
   Array.isArray(cat.items) && cat.items.length === 3 &&
   cat.prototip_ornek === true &&
   cat.commercial === false &&
   cat.checkoutSupported === false &&
   cat.paymentGateway === null &&
   cat.disclaimer === EXPECTED_DISCLAIMER,
   'marketplaceCatalog: 3 özgün ahşap plan prototip_ornek=true ve sıfır ödeme/sepet ile döndü'
  );
  assert(
   cat.items.every(function(item){
    return item.prototip_ornek === true &&
     item.ticari_satis_yok === true &&
     item.checkoutAvailable === false &&
     item.paymentRequired === false &&
     item.priceTry === null &&
     item.disclaimer === EXPECTED_DISCLAIMER &&
     item.dimensionsMm && item.dimensionsMm.width > 0;
   }),
   'marketplaceCatalog: tüm katalog kayıtları ticari olmayan eğitim etiketi ve geçerli ölçüler taşıyor'
  );
  const trialImport = D.blueprintToTrialProject(cat.items[0].id);
  assert(
   trialImport.ok === true && trialImport.project && trialImport.project.isTrial === true,
   'marketplaceCatalog: örnek plan isTrial=true deneme projesi olarak güvenli biçimde açılabildi'
  );

  // =========================================================================
  // 5. DENEY 4: educatorClass (Anonim ogrenci-01..ogrenci-05, Sıfır PII)
  // =========================================================================
  S.flags.set('educatorClass', true);
  const cls = D.getAnonymousClassSample();
  const expectedIds = ['ogrenci-01', 'ogrenci-02', 'ogrenci-03', 'ogrenci-04', 'ogrenci-05'];
  const actualIds = cls.students.map(function(s){ return s.anonId; });
  const clsJson = JSON.stringify(cls);
  const forbiddenPiiKeys = ['name', 'fullName', 'firstName', 'lastName', 'email', 'phone', 'tcKimlik', 'birthDate'];
  const hasAnyPiiKey = cls.students.some(function(s){
   return forbiddenPiiKeys.some(function(k){ return k in s; });
  });
  assert(
   cls.ok === true &&
   cls.disabled === false &&
   cls.anonymousOnly === true &&
   cls.containsRealPii === false &&
   cls.realStudentDataUsed === false &&
   cls.disclaimer === EXPECTED_DISCLAIMER &&
   actualIds.join(',') === expectedIds.join(','),
   'educatorClass: tam 5 anonim kayıt (ogrenci-01..ogrenci-05) ve prototip uyarısı döndü'
  );
  assert(
   !hasAnyPiiKey &&
   !/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(clsJson) &&
   cls.summary.studentCount === 5 &&
   cls.summary.averageProgressPercent > 0 && cls.summary.averageProgressPercent <= 100,
   'educatorClass: gerçek öğrenci adı/e-posta/PII alanı sıfır; toplulaştırılmış sınıf özeti tutarlı'
  );

  // =========================================================================
  // 6. DENEY 5: creditEstimator (İlk Proje Ücretsiz + Şeffaf Kredi Tahmini)
  // =========================================================================
  S.flags.set('creditEstimator', true);
  const estFirst = D.estimateFreeFirstAndCredits('photo_vision', { imageCount: 2, completedProjectsCount: 0 });
  assert(
   estFirst.ok === true &&
   estFirst.disabled === false &&
   estFirst.freeFirstProjectEligible === true &&
   estFirst.estimatedCredits > 0 &&
   estFirst.effectiveCredits === 0 &&
   estFirst.estimatedUsdRange && typeof estFirst.estimatedUsdRange.formatted === 'string' &&
   estFirst.estimatedUsdRange.maxUsd >= estFirst.estimatedUsdRange.minUsd &&
   estFirst.requiresUserConfirm === true &&
   estFirst.realBillingEnabled === false &&
   estFirst.paymentProcessed === false &&
   estFirst.charged === false &&
   estFirst.disclaimer === EXPECTED_DISCLAIMER,
   'creditEstimator: ilk proje ücretsiz (effectiveCredits=0), şeffaf kredi+USD aralığı, requiresUserConfirm=true ve sıfır faturalama'
  );

  const estSecond = D.estimateFreeFirstAndCredits('pdf_extract', { pageCount: 3, completedProjectsCount: 1 });
  assert(
   estSecond.freeFirstProjectEligible === false &&
   estSecond.estimatedCredits === 5 &&
   estSecond.effectiveCredits === 5 &&
   estSecond.requiresUserConfirm === true &&
   estSecond.realBillingEnabled === false,
   'creditEstimator: ilk proje hakkı sonrası 3 sayfalık PDF için şeffaf 5 kredi tahmini ve sıfır gerçek faturalama'
  );

  const estLocal = D.estimateFreeFirstAndCredits('local_geometry');
  assert(
   estLocal.localOnly === true &&
   estLocal.estimatedCredits === 0 &&
   estLocal.effectiveCredits === 0 &&
   estLocal.requiresUserConfirm === true,
   'creditEstimator: yerel geometri/kesim işlemi 0 kredi olarak raporlandı'
  );

  // =========================================================================
  // 7. PANEL RENDER, ETKİLEŞİMLİ BAĞLAMA VE XSS GÜVENLİĞİ
  // =========================================================================
  S.flags.reset();
  const xssProject = O.createOrnekARaf({ isTrial: true });
  xssProject.title = 'Raf <script>window.__xssP12=1</script>';
  const htmlOff = D.renderExperimentsPanel(xssProject);
  assert(
   htmlOff.indexOf(EXPECTED_DISCLAIMER) !== -1 &&
   htmlOff.indexOf('data-tfd-demo=') === -1 &&
   htmlOff.indexOf('<script>window.__xssP12=1</script>') === -1 &&
   htmlOff.indexOf('&lt;script&gt;') !== -1,
   'renderExperimentsPanel: tüm anahtarlar kapalıyken sıfır canlı demo, açık uyarı ve XSS kaçışı doğrulandı'
  );

  if(typeof document !== 'undefined' && document.createElement){
   const host = document.createElement('div');
   let changeCount = 0;
   let lastDetail = null;
   const handle = D.bindExperimentsPanel(host, tezgahProj, function(_flags, detail){
    changeCount += 1;
    lastDetail = detail;
   });

   const initialCheckboxes = host.querySelectorAll('input[data-tfd-flag]');
   const initialDemos = host.querySelectorAll('[data-tfd-demo]');
   assert(
    initialCheckboxes.length === 5 &&
    Array.prototype.every.call(initialCheckboxes, function(cb){ return cb.checked === false; }) &&
    initialDemos.length === 0,
    'bindExperimentsPanel: başlangıçta 5 anahtar da kapalı ve hiçbir canlı mini-demo DOM\'da yok'
   );

   // Sadece arRoomPreview anahtarini ac
   const arCb = host.querySelector('input[data-tfd-flag="arRoomPreview"]');
   arCb.checked = true;
   arCb.dispatchEvent(new Event('change', { bubbles: true }));
   assert(
    S.flags.isEnabled('arRoomPreview') === true &&
    changeCount >= 1 &&
    lastDetail && lastDetail.flag === 'arRoomPreview' &&
    host.querySelectorAll('[data-tfd-demo]').length === 1 &&
    !!host.querySelector('[data-tfd-demo="arRoomPreview"]'),
    'bindExperimentsPanel: arRoomPreview açılınca YALNIZCA ilgili canlı mini-demo yüklendi ve onChange tetiklendi'
   );

   // localShare anahtarini ac -> onaysiz hata, onayli yerel paket onizlemesi
   const lsCb = host.querySelector('input[data-tfd-flag="localShare"]');
   lsCb.checked = true;
   lsCb.dispatchEvent(new Event('change', { bubbles: true }));
   const genBtn1 = host.querySelector('[data-tfd-action="share-generate"]');
   genBtn1.click();
   const hasWarnBeforeApprove = !!host.querySelector('[data-tfd-demo="localShare"] .tfd-warn');
   const appCb = host.querySelector('[data-tfd-action="share-approve"]');
   appCb.checked = true;
   appCb.dispatchEvent(new Event('change', { bubbles: true }));
   const genBtn2 = host.querySelector('[data-tfd-action="share-generate"]');
   genBtn2.click();
   const hasOkAfterApprove = !!host.querySelector('[data-tfd-demo="localShare"] .tfd-ok');
   assert(
    hasWarnBeforeApprove && hasOkAfterApprove,
    'bindExperimentsPanel: localShare mini-demosu onaysız uyarı, açık onayla yerel paket önizlemesi gösterdi'
   );

   // Sifirla dugmesine tikla -> tum 5 anahtar tekrar false olmali
   const resetBtn = host.querySelector('[data-tfd-action="reset"]');
   resetBtn.click();
   assert(
    ALL_FLAGS.every(function(k){ return S.flags.isEnabled(k) === false; }) &&
    host.querySelectorAll('[data-tfd-demo]').length === 0,
    'bindExperimentsPanel: "Tümünü Sıfırla" düğmesi tüm 5 anahtarı false yaptı ve canlı demoları kapattı'
   );

   if(handle && typeof handle.unbind === 'function') handle.unbind();
  }

  // =========================================================================
  // 8. BAYRAK SIFIRLAMA SONRASI TEMİZ DURUM DOĞRULAMASI
  // =========================================================================
  ALL_FLAGS.forEach(function(k){ S.flags.set(k, true); });
  const resetRes = D.resetFlags();
  assert(
   ALL_FLAGS.every(function(k){ return resetRes[k] === false && S.flags.isEnabled(k) === false; }),
   'Bayrak sıfırlama (resetFlags): tüm 5 özellik anahtarı tekrar false durumuna döndü'
  );
  assert(
   D.getScaledRoomPreview(tezgahProj).disabled === true &&
   D.createApprovedLocalSharePacket(tezgahProj, { userApproved: true }).disabled === true &&
   D.getSampleMarketplaceCatalog().disabled === true &&
   D.getAnonymousClassSample().disabled === true &&
   D.estimateFreeFirstAndCredits('pdf_extract').disabled === true,
   'Sıfırlama sonrası tüm 5 prototip yeniden { disabled: true } döndürüyor'
  );

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }finally{
  try{ S && S.flags && S.flags.reset(); }catch(_){}
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p12',
  name: 'Paket 12 · İleri Ürün Deneyleri (Özellik Anahtarlı, Varsayılan Kapalı)',
  ok: passed,
  passed: passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results: results,
  errors: errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P12 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
