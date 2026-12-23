window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 02 (PDF, OCR ve Belge Kanıtları) Otomatik Test Paketi
window.TALAS.final.tests.p02 = async function(){
 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 const B = window.TALAS && window.TALAS.final && window.TALAS.final.belge;
 const S = window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
 const Ocr = window.TALAS && window.TALAS.pdf && (window.TALAS.pdf.ocrAdaptor || window.TALAS.pdf.ocr);

 assert(!!B && !!S, 'TALAS.final.belge ve TALAS.final.sozlesme modülleri yüklü');
 if(!B || !S){
  return { ok: false, suite: 'p02', passed: results.length, failed: errors.length, total: results.length + errors.length, results, errors };
 }

 try{
  // -------------------------------------------------------------------------
  // 1. SIKI TOKEN AYRISTIRMA: 8×, Ø8, M8, 8×40, 100123, P01, D01
  // -------------------------------------------------------------------------
  const tokMix = B.parseTokens('8× Ø8 M8 8×40 100123 P01 D01', { page: 1, bbox: [0.1, 0.2, 0.5, 0.05] });
  assert(tokMix.counts.length === 1 && tokMix.counts[0].value === 8, 'Token ayrımı: 8× yalnızca adet (8) olarak ayrıldı');
  assert(tokMix.diameters.length === 1 && tokMix.diameters[0].valueMm === 8, 'Token ayrımı: Ø8 yalnızca çap (8 mm) olarak ayrıldı');
  assert(tokMix.threads.length === 1 && tokMix.threads[0].nominalMm === 8 && tokMix.threads[0].raw === 'M8', 'Token ayrımı: M8 yalnızca metrik diş olarak ayrıldı');
  assert(tokMix.fastenerSpecs.length === 1 && tokMix.fastenerSpecs[0].diameter === 8 && tokMix.fastenerSpecs[0].length === 40, 'Token ayrımı: 8×40 bağlantı ölçüsü olarak ayrıldı ve adetle karışmadı');
  assert(tokMix.partCodes.includes('P01') && !tokMix.partCodes.includes('D01') && !tokMix.partCodes.includes('100123'), 'Token ayrımı: P01 parça kodu olarak ayrıldı');
  assert(tokMix.hardwareCodes.includes('100123') && tokMix.hardwareCodes.includes('D01'), 'Token ayrımı: 100123 ve D01 donanım kodu olarak ayrıldı');
  assert(tokMix.page === 1 && Array.isArray(tokMix.bbox) && tokMix.bbox.length === 4, 'Token bağlamında sayfa ve 0..1 bbox korundu');

  const tokLine = B.parseTokens('P01 Yan panel 800×300 mm 2× · Ø8×40 kavela 12× · M6×35 vida 4 adet');
  assert(tokLine.fastenerSpecs.length === 2, 'Ön ekli Ø8×40 ve M6×35 ayrıldı, 800×300 panel ölçüsü vida/kavela sanılmadı');
  assert(tokLine.counts.map(c => c.value).join(',') === '2,12,4', 'Adetler (2, 12, 4) bağlantı ölçülerinden temiz biçimde ayrıldı');

  // -------------------------------------------------------------------------
  // 2. KARMA SAYFADA BOLGESEL IoU TEKILLESTIRME (METIN + OCR CIFT SAYIM YOK)
  // -------------------------------------------------------------------------
  const textItems = [
   { text: 'P01 Yan panel 2× · Dış en: 800 mm', bbox: [0.08, 0.12, 0.45, 0.06], confidence: 1 },
   { text: 'Panel kalınlığı: 18 mm', bbox: [0.08, 0.22, 0.35, 0.06], confidence: 1 }
  ];
  const ocrItems = [
   { text: 'P01 Yan panel 2x Dis en: 800 mm', bbox: [0.09, 0.125, 0.44, 0.058], confidence: 0.82 },
   { text: 'Panel kalinligi 18 mm', bbox: [0.085, 0.222, 0.34, 0.056], confidence: 0.79 },
   { text: 'D01 Kavela Ø8×40 12× 100123', bbox: [0.58, 0.65, 0.36, 0.07], confidence: 0.88 }
  ];
  const iouCheck = B.computeIoU(textItems[0].bbox, ocrItems[0].bbox);
  assert(iouCheck > 0.7, 'Örtüşen metin+OCR bölgeleri için IoU doğru hesaplandı (' + iouCheck + ')');

  const dedupe = B.deduplicateRegions(textItems, ocrItems);
  assert(dedupe.items.length === 3 && dedupe.duplicatesRemoved === 2, 'Karma sayfada örtüşen 2 OCR tekrarı tekilleştirildi, ayrık OCR korundu');
  assert(dedupe.textCount === 2 && dedupe.ocrCount === 1, 'Tekilleştirme sonrası 2 metin + 1 ayrık OCR bloğu kaldı');
  assert(dedupe.items[0].layer === 'metin' && dedupe.items[0].mergedFromOcr === true, 'Örtüşen bölgede metin katmanı önceliklendirildi');

  // -------------------------------------------------------------------------
  // 3. CANONICAL INGESTION, SAYFA/0..1 BBOX KORUMASI VE XSS TEMIZLIGI
  // -------------------------------------------------------------------------
  const mixedDoc = {
   id: 'doc-test-mixed',
   sourceKind: 'kullanici_pdf',
   title: 'Karma Raf Planı <script>alert(1)</script>',
   verifiedScale: false,
   pages: [
    {
     pageNumber: 1,
     kind: 'bom',
     title: 'Sayfa 1 · Parça Listesi',
     textBlocks: textItems,
     ocrBlocks: ocrItems,
     ocrMode: B.OCR_MODES.LOCAL_FALLBACK,
     ocrEngine: 'yerel-ocr-adaptoru'
    },
    {
     pageNumber: 2,
     kind: 'adim',
     title: 'Adım 1 · Montaj',
     textBlocks: [
      { text: 'Adım 1: P01 Yan panel 2× montajı <script>evil()</script>', bbox: [-0.25, 1.4, 0.6, 0.3], confidence: 1 },
      { text: 'Derinlik: 280 mm', bbox: [0.12, 0.35, 0.32, 0.05], confidence: 1 }
     ],
     ocrBlocks: []
    }
   ]
  };

  const project = B.ingestToProject(mixedDoc, { isTrial: true });
  assert(project.schemaVersion === S.SCHEMA_VERSION, 'ingestToProject geçerli sozlesme schemaVersion üretti');
  assert(!project.title.includes('<script>'), 'Proje başlığındaki script etiketi temizlendi');
  assert(project.evidence.length === 5, 'Tüm sayfalardan tekilleştirilmiş 5 kanıt üretildi (cift sayim yok)');

  const allBboxValid = project.evidence.every(ev =>
   Number.isInteger(ev.page) && ev.page >= 1 &&
   Array.isArray(ev.bbox) && ev.bbox.length === 4 &&
   ev.bbox[0] >= 0 && ev.bbox[0] <= 1 &&
   ev.bbox[1] >= 0 && ev.bbox[1] <= 1 &&
   ev.bbox[2] >= 0 && ev.bbox[3] >= 0 &&
   ev.bbox[0] + ev.bbox[2] <= 1.0001 &&
   ev.bbox[1] + ev.bbox[3] <= 1.0001 &&
   !ev.rawText.includes('<script>')
  );
  assert(allBboxValid, 'Her Evidence kaydında sayfa (>=1), 0..1 bbox sınırı ve XSS temizliği doğrulandı');

  const evIdSet = new Set(project.evidence.map(e => e.id));
  const disEn = project.measurements.dis_en;
  assert(!!disEn && disEn.valueMm === 800 && disEn.source === 'belge' && disEn.evidenceIds.every(id => evIdSet.has(id)), 'Dış en 800 mm belge kaynağı ve geçerli evidenceIds ile aktarıldı');
  const p01 = project.parts.find(p => p.id === 'P01');
  assert(!!p01 && p01.quantity === 2 && p01.evidenceIds.length >= 1 && p01.evidenceIds.every(id => evIdSet.has(id)), 'P01 çift sayılmadı (adet=2) ve kanıt bağlandı');
  assert(project.sourceRef.duplicatesRemoved === 2, 'Proje kaynağında temizlenen tekrar sayısı (2) raporlandı');

  // Celiskili olcu: rastgele deger secilmemeli, issues[] icine eklenmeli
  const conflictDoc = {
   id: 'doc-conflict',
   sourceKind: 'kullanici_pdf',
   title: 'Çelişkili Ölçü Testi',
   pages: [
    { pageNumber: 1, textBlocks: [{ text: 'Dış en: 800 mm', bbox: [0.1, 0.1, 0.4, 0.06] }], ocrBlocks: [] },
    { pageNumber: 2, textBlocks: [{ text: 'Dış en: 780 mm', bbox: [0.1, 0.1, 0.4, 0.06] }], ocrBlocks: [] }
   ]
  };
  const conflictProj = B.ingestToProject(conflictDoc, { isTrial: true });
  assert(conflictProj.measurements.dis_en.valueMm === null && conflictProj.measurements.dis_en.source === 'bilinmiyor' && conflictProj.measurements.dis_en.reviewState === 'gozden_gecir', 'Çelişkili ölçüde rastgele değer seçilmedi (bilinmiyor / gozden_gecir)');
  assert(conflictProj.issues.some(i => i.type === 'olcu_celiskisi' && i.field === 'dis_en'), 'Çelişkili ölçü issues[] içine olcu_celiskisi olarak eklendi');

  // Karma sayfa: yalnizca bos/taranmis bolge (ocrRegions) icin bolgesel OCR ve 0..1 koordinat donusumu
  const regionDoc = {
   title: 'Bölgesel OCR Testi',
   pages: [{
    pageNumber: 1,
    canvas: B.createLocalScannedTestCanvas().canvas,
    textBlocks: [{ text: 'P01 Yan panel 2×', bbox: [0.05, 0.08, 0.4, 0.06] }],
    ocrBlocks: [],
    ocrRegions: [{ bbox: [0.5, 0.5, 0.4, 0.3] }]
   }]
  };
  await B.processDocumentQueue(regionDoc, {
   ocrRunner: async () => ({
    ok: true,
    engine: 'tesseract-local',
    text: 'D01 Kavela Ø8×40 12×',
    blocks: [{ text: 'D01 Kavela Ø8×40 12×', bbox: [0.1, 0.2, 0.8, 0.25], confidence: 0.9 }]
   })
  });
  const remapped = regionDoc.pages[0].ocrBlocks[0];
  assert(!!remapped && remapped.bbox[0] >= 0.5 && remapped.bbox[1] >= 0.5 && remapped.bbox[0] + remapped.bbox[2] <= 0.9001, 'Bölgesel OCR kutusu tam sayfa 0..1 koordinatına doğru eşlendi');
  assert(regionDoc.pages[0].mergedBlocks.length === 2, 'Bölgesel OCR sonucu metin katmanıyla çakışmadan birleştirildi');

  // -------------------------------------------------------------------------
  // 4. 20 MB DOSYA BOYUTU SINIRI VE FORMAT DOGRULAMA
  // -------------------------------------------------------------------------
  const okFile = { name: 'dolap_plani.pdf', size: 2 * 1024 * 1024, type: 'application/pdf' };
  const bigFile = { name: 'dev_tarama.pdf', size: 21 * 1024 * 1024, type: 'application/pdf' };
  const badExt = { name: 'zararli.exe', size: 1024, type: 'application/octet-stream' };

  assert(B.validateFile(okFile).ok === true, '2 MB PDF dosyası 20 MB sınırından geçti');
  const bigVal = B.validateFile(bigFile);
  assert(!bigVal.ok && bigVal.code === 'FILE_TOO_LARGE', '21 MB dosya validateFile tarafından FILE_TOO_LARGE ile reddedildi');
  const bigLoad = await B.loadDocument(bigFile);
  assert(!bigLoad.ok && bigLoad.code === 'FILE_TOO_LARGE', '21 MB dosya loadDocument aşamasında bellek okumadan reddedildi');
  assert(!B.validateFile(badExt).ok && B.validateFile(badExt).code === 'UNSUPPORTED_FORMAT', 'Desteklenmeyen dosya uzantısı reddedildi');

  // -------------------------------------------------------------------------
  // 5. SAYFA KUYRUGU IPTALI (CANCEL) VE SAYFA YENIDEN DENEME (RETRY)
  // -------------------------------------------------------------------------
  let ocrCalls = 0;
  const cancelDoc = {
   title: 'Kuyruk İptal Testi',
   pages: [
    { pageNumber: 1, textBlocks: [{ text: 'Dış en: 800 mm', bbox: [0.1, 0.1, 0.4, 0.06] }], ocrBlocks: [], needsOcr: false },
    { pageNumber: 2, textBlocks: [], ocrBlocks: [], needsOcr: true, canvas: null },
    { pageNumber: 3, textBlocks: [], ocrBlocks: [], needsOcr: true, canvas: null }
   ]
  };
  const cancelRes = await B.processDocumentQueue(cancelDoc, {
   ocrRunner: async (_canvas, o) => {
    ocrCalls++;
    if(o.pageNumber === 2){
     B.cancel();
    }
    return { ok: true, engine: 'elle-inceleme', blocks: [] };
   }
  });
  assert(cancelRes.cancelled === true && ocrCalls === 1 && !cancelDoc.pages[2].ocrStatus, 'cancel() sayfa kuyruğunu durdurdu ve 3. sayfayı çalıştırmadı');
  assert(cancelDoc.pages[0].ocrStatus === 'metin-katmani', 'Metin katmanlı 1. sayfa OCR çalıştırılmadan metin-katmani olarak işlendi');

  // Hata + retryPage testi
  const retryDoc = {
   title: 'Yeniden Deneme Testi',
   pages: [
    { pageNumber: 1, textBlocks: [{ text: 'Panel kalınlığı: 18 mm', bbox: [0.1, 0.1, 0.4, 0.06] }], ocrBlocks: [], needsOcr: false },
    { pageNumber: 2, textBlocks: [], ocrBlocks: [], needsOcr: true, canvas: null }
   ]
  };
  await B.processDocumentQueue(retryDoc, {
   ocrRunner: async () => { throw new Error('Geçici tarama hatası'); }
  });
  assert(retryDoc.pages[1].ocrStatus === 'hata', 'Başarısız sayfa ocrStatus=hata olarak işaretlendi');

  const retryRes = await B.retryPage(retryDoc, 2, {
   ocrRunner: async () => ({
    ok: true,
    engine: 'tesseract-local',
    text: 'D01 Kavela Ø8×40 12×',
    blocks: [{ text: 'D01 Kavela Ø8×40 12×', bbox: [0.1, 0.2, 0.5, 0.06], confidence: 0.91 }]
   })
  });
  assert(retryRes.ok === true && retryRes.retryCount === 1 && retryDoc.pages[1].ocrStatus === 'tamam', 'retryPage() hatalı 2. sayfayı kurtardı ve retryCount=1 kaydetti');
  assert(retryRes.ocrMode === B.OCR_MODES.REAL_TESSERACT && retryRes.isRealOcr === true, 'Gerçek tesseract-local motor çıktısı gercek_tesseract olarak sınıflandırıldı');

  // -------------------------------------------------------------------------
  // 6. KAYNAK TEMIZLIGI (CLEANUP: OBJECT URL + OCR WORKER)
  // -------------------------------------------------------------------------
  B.trackObjectUrl('blob:talas-p02-test-url');
  const cleanRes = B.cleanup();
  assert(cleanRes.ok === true && cleanRes.revokedUrls >= 1 && cleanRes.trackedRemaining === 0, 'cleanup() izlenen Object URL kaynaklarını serbest bıraktı');
  assert(cleanRes.ocrCleaned === true, 'cleanup() OCR adaptör temizliğini çağırdı');

  // -------------------------------------------------------------------------
  // 7. GERCEK RASTER TARAMA KANVASI VE DURUST OCR MODU AYRIMI
  // -------------------------------------------------------------------------
  const rasterSample = B.createLocalScannedTestCanvas();
  assert(!!rasterSample.canvas && rasterSample.isRasterImage === true && rasterSample.hasTextLayer === false, 'createLocalScannedTestCanvas gerçek raster tarama kanvası üretti');
  assert(rasterSample.syntheticPassthrough === false && rasterSample.rasterInkRatio > 0, 'Raster kanvasta gerçek piksel mürekkebi doğrulandı ve sentetik geçiş yok');

  const synCls = B.classifyOcrResult(
   { ok: true, engine: 'yerel-ocr-adaptoru', text: 'Dış en: 800 mm' },
   { syntheticOcrBlocks: [{ text: 'Dış en: 800 mm' }] }
  );
  assert(synCls.ocrMode === 'yerel_piksel_fallback_temsili' && synCls.isRealOcr === false && synCls.syntheticPassthrough === true, 'Sentetik metin geçişi ASLA gercek_tesseract olarak raporlanmadı');

  const cap = await B.verifyRealOcrCapability();
  const hasRealTess = !!(Ocr && typeof Ocr.hasLocalTesseract === 'function' && Ocr.hasLocalTesseract());
  assert(cap.syntheticPassthrough === false && cap.rasterVerified === true, 'verifyRealOcrCapability gerçek raster kanvası sentetik geçiş olmadan sınadı');
  if(!hasRealTess){
   assert(cap.realOcrAvailable === false && cap.ocrMode === 'yerel_piksel_fallback_temsili', 'vendor/ocr yokken dürüstçe yerel_piksel_fallback_temsili raporlandı');
  }else{
   assert(cap.ocrMode === (cap.realOcrAvailable ? 'gercek_tesseract' : 'yerel_piksel_fallback_temsili'), 'vendor/ocr mevcutken gerçek Tesseract durumu doğrulandı');
  }
 }catch(err){
  errors.push('✗ Beklenmeyen test hatası: ' + (err && err.message ? err.message : String(err)));
 }finally{
  try{ B.cleanup(); }catch(_){}
 }

 return {
  ok: errors.length === 0,
  suite: 'p02',
  passed: results.length,
  failed: errors.length,
  total: results.length + errors.length,
  results,
  errors
 };
};
