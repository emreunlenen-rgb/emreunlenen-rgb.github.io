window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 07 Doğrulama Test Paketi (Kesim Planı, Fire ve Bütçe)
window.TALAS.final.tests.p07 = function(opts){
 'use strict';

 const S = window.TALAS.final.sozlesme;
 const O = window.TALAS.final.ornekler;
 const K = window.TALAS.final.kesim;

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
  assert(!!S && !!O && !!K, 'sozlesme, ornekler ve final.kesim modülleri window.TALAS.final altında yüklü');

  // =========================================================================
  // 1. 1D KESİM REGRESYON: 1250 mm stok, 2×550 mm parça, 2×3 mm kerf = 144 mm artık
  // =========================================================================
  const r1dReg = K.plan1D([550, 550], { stockLengthMm: 1250, kerfMm: 3, endTrimMm: 0 });
  assert(
   r1dReg.bars.length === 1 &&
   r1dReg.bars[0].usedPieceLengthMm === 1100 &&
   r1dReg.bars[0].cutCount === 2 &&
   r1dReg.bars[0].kerfLossMm === 6 &&
   r1dReg.bars[0].offcutMm === 144 &&
   r1dReg.totalOffcutMm === 144,
   '1D regresyon: 1250 mm stokta 2×550 mm parça + 2×3 mm kerf = tam 144 mm artık'
  );

  // 1D açık sezgisel etiketleme (asla garantili optimum iddia etmez)
  assert(
   r1dReg.algorithm === 'sezgisel_ffd' &&
   r1dReg.isGuaranteedOptimal === false &&
   typeof r1dReg.label === 'string' &&
   /sezgisel/i.test(r1dReg.label) &&
   /garantili optimum değildir/i.test(r1dReg.label),
   '1D yerleşim açıkça sezgisel etiketli (algorithm=sezgisel_ffd, isGuaranteedOptimal=false)'
  );

  // 1D uç tıraş (endTrimMm) ve tam uçta biten parça (1103 mm -> 1 kerf, 0 artık)
  const r1dFlush = K.plan1D([550, 550], { stockLengthMm: 1103, kerfMm: 3, endTrimMm: 0 });
  assert(
   r1dFlush.bars.length === 1 && r1dFlush.bars[0].cutCount === 1 && r1dFlush.bars[0].kerfLossMm === 3 && r1dFlush.bars[0].offcutMm === 0,
   '1D uç durumu: tam 1103 mm stokta 2×550 mm parça 1 kerf (3 mm) ve 0 mm artık verir'
  );

  const r1dTrim = K.plan1D([550, 550], { stockLengthMm: 1270, kerfMm: 3, endTrimMm: 10 });
  assert(
   r1dTrim.bars.length === 1 && r1dTrim.bars[0].usableLengthMm === 1250 && r1dTrim.bars[0].offcutMm === 144,
   '1D baş tıraş: 1270 mm stokta her iki uçtan 10 mm tıraş ile 1250 mm net boy ve 144 mm artık'
  );

  const r1dOver = K.plan1D([2600, 550], { stockLengthMm: 2400, kerfMm: 3 });
  assert(
   r1dOver.unplaced.length === 1 && r1dOver.unplaced[0].lengthMm === 2600 && r1dOver.placedPieceCount === 1,
   '1D sığmayan parça: 2600 mm parça 2400 mm stoka sığmaz ve unplaced[] içine ayrılır'
  );

  // =========================================================================
  // 2. 1D ARTIK (OFFCUT) YENİDEN KULLANIMI
  // =========================================================================
  const r1dReuse = K.plan1D([550, 550, 800], {
   stockLengthMm: 1250,
   kerfMm: 3,
   offcutsMm: [600, 900],
   reuseOffcuts: true
  });
  assert(
   r1dReuse.reusedOffcutCount === 2 &&
   r1dReuse.newStockCount === 1 &&
   r1dReuse.bars.some(b => b.source === 'offcut' && b.rawLengthMm === 600) &&
   r1dReuse.bars.some(b => b.source === 'offcut' && b.rawLengthMm === 900),
   '1D artık yeniden kullanım: mevcut 600 ve 900 mm artıklar yeni stoktan önce kullanıldı (2 artık + 1 yeni)'
  );

  const r1dNoReuse = K.plan1D([550, 550, 800], {
   stockLengthMm: 1250,
   kerfMm: 3,
   offcutsMm: [600, 900],
   reuseOffcuts: false
  });
  assert(
   r1dNoReuse.reusedOffcutCount === 0 && r1dNoReuse.newStockCount === 2,
   '1D reuseOffcuts=false iken artıklar kullanılmaz, 2 yeni stok açılır'
  );

  // =========================================================================
  // 3. 2D LEVHA KESİM: SEZGİSEL ETİKET, LİF YÖNÜ vs DÖNME İZNİ VE ARTIK PLAKA
  // =========================================================================
  const testRotParts = [{ id: 'P1', name: 'Dar Kapak', quantity: 1, lengthMm: 500, widthMm: 700, grain: 'boyuna' }];
  const r2dLocked = K.plan2D(testRotParts, { sheetW: 1220, sheetH: 600, kerfMm: 3, trimMm: 10, grainLock: true, allowRotate: false });
  const r2dRotate = K.plan2D(testRotParts, { sheetW: 1220, sheetH: 600, kerfMm: 3, trimMm: 10, grainLock: false, allowRotate: true });

  assert(
   r2dLocked.algorithm === 'sezgisel_serit' &&
   r2dLocked.isGuaranteedOptimal === false &&
   /sezgisel 2d yerleşim/i.test(r2dLocked.label) &&
   /garantili optimum değildir/i.test(r2dLocked.label),
   '2D yerleşim açıkça sezgisel etiketli (algorithm=sezgisel_serit, isGuaranteedOptimal=false)'
  );

  assert(
   r2dLocked.unplaced.length === 1 && r2dLocked.partCount === 0 && r2dLocked.grainLock === true && r2dLocked.allowRotate === false,
   '2D lif yönü kilidi (grainLock=true): 500×700 parça 1220×600 plakaya döndürülmeden sığmaz (unplaced=1)'
  );

  assert(
   r2dRotate.unplaced.length === 0 && r2dRotate.partCount === 1 && r2dRotate.rotatedPartCount === 1 && r2dRotate.allowRotate === true,
   '2D dönme izni (allowRotate=true): 500×700 parça 90° dönerek 1220×600 plakaya sığar (rotatedPartCount=1)'
  );

  // Dönme izni ile plaka tasarrufu: 3 adet 1100×700 parça, 2440×1220 plaka
  const pack3 = [{ id: 'P10', name: 'Kapak', quantity: 3, lengthMm: 1100, widthMm: 700 }];
  const r2dPackLock = K.plan2D(pack3, { sheetW: 2440, sheetH: 1220, kerfMm: 3, trimMm: 10, grainLock: true });
  const r2dPackRot  = K.plan2D(pack3, { sheetW: 2440, sheetH: 1220, kerfMm: 3, trimMm: 10, grainLock: false, allowRotate: true });
  assert(
   r2dPackLock.sheetCount === 2 && r2dPackRot.sheetCount === 1 && r2dPackRot.rotatedPartCount === 3,
   '2D lif kilidi vs dönme: 3×(1100×700) lif kilitli 2 plaka, dönme izinli 1 plaka kullanır'
  );

  // 2D artık plaka (offcuts[]) yeniden kullanımı
  const r2dOffcut = K.plan2D(
   [{ id: 'P20', name: 'Raf', quantity: 2, lengthMm: 760, widthMm: 280 }],
   { sheetW: 2440, sheetH: 1220, kerfMm: 3, trimMm: 10, grainLock: true, offcuts: [{ id: 'ART-P1', widthMm: 900, heightMm: 700 }] }
  );
  assert(
   r2dOffcut.reusedOffcutCount === 1 && r2dOffcut.newSheetCount === 0 && r2dOffcut.partCount === 2,
   '2D artık plaka yeniden kullanım: 900×700 artık plaka 2 rafı karşılar (0 yeni plaka)'
  );

  // Ölçüsü eksik parçalar asla 1 mm uydurulmaz
  const ornekB = O.createOrnekBKitaplikFoto({ isTrial: true });
  const r2dMissing = K.plan2D(ornekB.parts, { sheetW: 2440, sheetH: 1220 });
  assert(
   r2dMissing.partCount === 0 && r2dMissing.skipped.length === 2 && r2dMissing.sheetCount === 0,
   '2D ölçüsü eksik parçalar (Örnek B) atlanır, sahte 1 mm ölçü uydurulmaz'
  );

  // =========================================================================
  // 4. BOM ÜRETİCİ + "ATÖLYEMİ KURUYORUM" TEZGÂH: DIY vs HAZIR MONTAJ & DIŞ HİZMET AYRIMI
  // =========================================================================
  const workbench = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  const routeOutsourced = {
   operations: [
    { operationId: 'op-tz-1', route: 'disarida_hazirlat', reason: 'Atölyede panel ebatlama testeresi yok' },
    { operationId: 'op-tz-2', route: 'kendin_yap' },
    { operationId: 'op-tz-3', route: 'kendin_yap' },
    { operationId: 'op-tz-4', route: 'kendin_yap' },
    { operationId: 'op-tz-5', route: 'kendin_yap' },
    { operationId: 'op-tz-6', route: 'kendin_yap' }
   ]
  };
  const routeAllDiy = {
   operations: workbench.operations.map(op => ({ operationId: op.id, route: 'kendin_yap' }))
  };

  const bomWb = K.buildBomFromProject(workbench, routeOutsourced);
  assert(
   bomWb.panels.length === 2 &&
   bomWb.lumber.length === 3 &&
   bomWb.hardware.length >= 2 &&
   bomWb.consumables.length >= 3 &&
   bomWb.outsourcedServices.length === 1 &&
   bomWb.outsourcedServices[0].operationId === 'op-tz-1' &&
   bomWb.outsourcedServices[0].estimatedCostTry === 350,
   'BOM üretici (Atölyemi kuruyorum tezgâh): panels(2), lumber(3), hardware, consumables ve disarida_hazirlat(op-tz-1: 350 ₺) ayrıştı'
  );

  const budgetOut = K.calculateBudget(workbench, { routeResult: routeOutsourced, syncFromMaliyet: false });
  const budgetDiyOnly = K.calculateBudget(workbench, { routeResult: routeAllDiy, syncFromMaliyet: false });

  assert(
   budgetOut.isComplete === true &&
   budgetOut.diyCost.isComplete === true &&
   budgetOut.readyAssemblyCost.isComplete === true &&
   budgetOut.diyCost.breakdown.outsourcedServicesTry === 350 &&
   budgetDiyOnly.diyCost.breakdown.outsourcedServicesTry === 0 &&
   Math.round((budgetOut.diyCost.knownSubtotalTry - budgetDiyOnly.diyCost.knownSubtotalTry) * 100) / 100 === 350,
   'Dış hizmet ayrımı: op-tz-1 disarida_hazirlat iken DIY bütçesinde ayrı 350 ₺ kalemi eklenir, kendin_yap iken 0 ₺ olur'
  );

  assert(
   budgetOut.diyCost.breakdown.materialsTry > 0 &&
   budgetOut.diyCost.breakdown.hardwareTry > 0 &&
   budgetOut.diyCost.breakdown.consumablesTry > 0 &&
   budgetOut.readyAssemblyCost.breakdown.readyKitTry > 0 &&
   budgetOut.readyAssemblyCost.breakdown.assemblyHardwareTry > 0 &&
   budgetOut.readyAssemblyCost.knownSubtotalTry === budgetDiyOnly.readyAssemblyCost.knownSubtotalTry &&
   budgetOut.readyAssemblyCost.items.panels === undefined &&
   budgetOut.readyAssemblyCost.items.outsourcedServices === undefined &&
   budgetOut.diyCost.items.readyKit === undefined,
   'DIY vs Hazır Montaj ayrımı: aynı tezgâh projesinde diyCost ve readyAssemblyCost bağımsız hesaplanır (dış hizmet hazır montajı etkilemez)'
  );

  // =========================================================================
  // 5. EKSİK FİYAT ASLA 0 SAYILMAZ (STRICT RULE)
  // =========================================================================
  const partialBook = K.createPriceBook({
   hus_kontrplak: { value: null, unit: 'plaka', currency: 'TRY', updatedAt: '2026-04-01', userSource: 'Teklif bekleniyor' },
   hw_kavela: { value: undefined, unit: 'adet', currency: 'TRY', updatedAt: '2026-04-01', userSource: '' },
   ready_kit_tezgah: { value: null, unit: 'kit', currency: 'TRY', updatedAt: '2026-04-01', userSource: '' }
  }, { syncFromMaliyet: false });

  const budgetMissing = K.calculateBudget(workbench, { routeResult: routeOutsourced, priceBook: partialBook, useRawPriceBook: true });
  const missingDiyKeys = budgetMissing.diyCost.missingPriceItems.map(x => x.priceKey);
  const missingReadyKeys = budgetMissing.readyAssemblyCost.missingPriceItems.map(x => x.priceKey);

  assert(
   budgetMissing.isComplete === false &&
   budgetMissing.totalTry === null &&
   budgetMissing.missingPriceItems.length >= 2 &&
   missingDiyKeys.includes('hus_kontrplak') &&
   missingDiyKeys.includes('hw_kavela') &&
   budgetMissing.diyCost.knownSubtotalTry > 0 &&
   budgetMissing.diyCost.knownSubtotalTry < budgetOut.diyCost.knownSubtotalTry,
   'Eksik fiyat kuralı (DIY): null/undefined fiyatlar ASLA 0 sayılmaz; missingPriceItems > 0, isComplete=false, totalTry=null, knownSubtotalTry yalnız bilinenleri toplar'
  );

  assert(
   budgetMissing.readyAssemblyCost.isComplete === false &&
   budgetMissing.readyAssemblyCost.totalTry === null &&
   missingReadyKeys.includes('ready_kit_tezgah') &&
   budgetMissing.comparison.comparable === false &&
   budgetMissing.comparison.savingsTry === null,
   'Eksik fiyat kuralı (Hazır Montaj): kit fiyatı null iken readyAssemblyCost.isComplete=false ve comparison.comparable=false'
  );

  assert(
   K.formatCurrency(null, 'TRY') === 'Fiyat girilmedi' && K.formatCurrency(undefined, 'TRY') === 'Fiyat girilmedi',
   'formatCurrency: null veya undefined için asla "0 ₺" yazmaz, "Fiyat girilmedi" döner'
  );

  // Dış hizmet fiyatı da eksik (null) ise 0 sayılmamalı
  const wbNoSvcPrice = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  wbNoSvcPrice.operations[0].outsourcedCostTry = null;
  const budgetNoSvc = K.calculateBudget(wbNoSvcPrice, { routeResult: routeOutsourced, syncFromMaliyet: false });
  assert(
   budgetNoSvc.diyCost.isComplete === false &&
   budgetNoSvc.diyCost.missingPriceItems.some(m => m.category === 'outsourcedServices' && m.priceKey === 'svc_op-tz-1'),
   'Dış hizmet fiyatı null ise 0 sayılmaz, outsourcedServices eksik fiyat listesine düşer'
  );

  // =========================================================================
  // 6. DÜZENLENEBİLİR FİYAT DEFTERİ METADATA KORUMASI (value, unit, currency, updatedAt, userSource)
  // =========================================================================
  const customBook = K.createPriceBook(null, { syncFromMaliyet: false });
  K.setPriceEntry(customBook, 'cam_masif', {
   value: 750,
   unit: 'm3',
   currency: 'EUR',
   updatedAt: '2026-04-12',
   userSource: 'Keresteci Ahmet · Nisan 2026 teklifi'
  });
  K.setPriceEntry(customBook, 'svc_op-tz-1', {
   value: 420,
   unit: 'islem',
   currency: 'TRY',
   updatedAt: '2026-04-14',
   userSource: 'Sanayi Panel Ebatlama Fişi'
  });

  // Kur olmadan EUR eksik sayılır
  const bNoFx = K.calculateBudget(workbench, { routeResult: routeOutsourced, priceBook: customBook, useRawPriceBook: true });
  assert(
   bNoFx.diyCost.isComplete === false &&
   bNoFx.diyCost.missingPriceItems.some(m => m.priceKey === 'cam_masif' && m.reason === 'kur_eksik'),
   'Döviz kursuz EUR fiyatı 0 sayılmaz; kur_eksik olarak missingPriceItems içine eklenir'
  );

  // Kur verildiğinde tüm metadata korunarak TRY'ye çevrilir
  const bWithFx = K.calculateBudget(workbench, {
   routeResult: routeOutsourced,
   priceBook: customBook,
   useRawPriceBook: true,
   exchangeRates: { TRY: 1, EUR: 40 }
  });
  const lumberLine = bWithFx.diyCost.items.lumber[0];
  const svcLine = bWithFx.diyCost.items.outsourcedServices[0];
  assert(
   bWithFx.diyCost.isComplete === true &&
   lumberLine.unit === 'm3' &&
   lumberLine.currency === 'EUR' &&
   lumberLine.unitPrice === 750 &&
   lumberLine.updatedAt === '2026-04-12' &&
   lumberLine.userSource === 'Keresteci Ahmet · Nisan 2026 teklifi' &&
   svcLine.unit === 'islem' &&
   svcLine.unitPrice === 420 &&
   svcLine.updatedAt === '2026-04-14' &&
   svcLine.userSource === 'Sanayi Panel Ebatlama Fişi' &&
   bWithFx.diyCost.breakdown.outsourcedServicesTry === 420,
   'Düzenlenebilir fiyat defteri: unit, currency, updatedAt, userSource ve dış hizmet fiyatı bütçe satırlarında eksiksiz korunur'
  );

  // =========================================================================
  // 7. CANLI ÖLÇÜ & KALINLIK DEĞİŞİMİ (18 mm → 16 mm hacim ve maliyet güncellemesi)
  // =========================================================================
  const raf18 = O.createOrnekARaf({ isTrial: true });
  const bRaf18 = K.calculateBudget(raf18, { syncFromMaliyet: false });

  // Kalınlığı 18 → 16 mm güncelle (raf net boyu 762 → 766 mm)
  const raf16 = O.createOrnekARaf({ isTrial: true });
  raf16.measurements.yan_kalinlik.valueMm = 16;
  raf16.measurements.raf_net_en.valueMm = 766;
  raf16.parts[0].netSizeMm.thickness = 16;
  raf16.parts[1].netSizeMm.thickness = 16;
  raf16.parts[1].netSizeMm.length = 766;

  const bRaf16 = K.calculateBudget(raf16, { syncFromMaliyet: false });
  assert(
   bRaf18.volumes.netVolumeM3 > bRaf16.volumes.netVolumeM3 &&
   bRaf18.diyCost.knownSubtotalTry > bRaf16.diyCost.knownSubtotalTry,
   'Canlı kalınlık güncellemesi (plaka): 18 → 16 mm değişimi net hacmi (' + bRaf18.volumes.netVolumeM3 + ' → ' + bRaf16.volumes.netVolumeM3 + ' m³) ve maliyeti düşürdü'
  );

  // m3 birim fiyatla 18 → 16 mm kontrolü
  const m3Book = K.createPriceBook({ mdf_lam: { value: 30000, unit: 'm3', currency: 'TRY', updatedAt: '2026-04-15', userSource: 'm3 test' } }, { syncFromMaliyet: false });
  const bRaf18M3 = K.calculateBudget(raf18, { priceBook: m3Book, useRawPriceBook: true });
  const bRaf16M3 = K.calculateBudget(raf16, { priceBook: m3Book, useRawPriceBook: true });
  assert(
   bRaf18M3.diyCost.breakdown.panelsTry > bRaf16M3.diyCost.breakdown.panelsTry &&
   bRaf18M3.diyCost.knownSubtotalTry > bRaf16M3.diyCost.knownSubtotalTry,
   'Canlı kalınlık güncellemesi (m³): 18 → 16 mm değişimi m³ bazlı panel maliyetini birebir düşürdü'
  );

  // =========================================================================
  // 8. GÖRSELLEŞTİRME & XSS GÜVENLİĞİ
  // =========================================================================
  const xssWb = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  xssWb.title = '<script>alert(1)</script>Tezgâh';
  const xssBudget = K.calculateBudget(xssWb, { routeResult: routeOutsourced, syncFromMaliyet: false });
  const html = K.renderBudgetSummaryHtml(xssBudget);
  const svg1d = K.render1DBarSvg(r1dReg.bars[0]);
  assert(
   !html.includes('<script>alert') &&
   html.includes('data-budget-bucket="diy"') &&
   html.includes('data-budget-bucket="readyAssembly"') &&
   svg1d.includes('<svg') &&
   svg1d.includes('144 mm'),
   'renderBudgetSummaryHtml (XSS güvenli) ve render1DBarSvg geçerli çıktı üretti'
  );

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p07',
  name: 'Paket 07 · Kesim Planı, Fire ve Bütçe',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P07 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
