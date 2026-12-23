window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 02 · PDF, OCR ve Belge Kanıtları Motoru
// - TALAS.pdf.okuyucu, TALAS.pdf.ocrAdaptor (veya TALAS.pdf.ocr) ve TALAS.pdf.ayristirici
//   katmanlarini ortak TALAS.final.sozlesme sozlesmesine sarar.
// - 20 MB dosya siniri, sayfa kuyrugu iptali/yeniden denemesi, kaynak temizligi (cleanup),
//   metin-katmani-once yaklasimi, karma sayfalarda IoU bolgesel tekillestirme,
//   sikı token ayristirmasi ve gercek raster OCR vs yerel piksel fallback ayrimi saglar.
// - Hicbir dosya dis servise gonderilmez; muzik OMR / porte silme kodu icermez;
//   dis mutlak dosya yoluna bagimli degildir.
window.TALAS.final.belge = (function(){
 const VERSION = '2.0.0';
 const MAX_FILE_SIZE_MB = 20;
 const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
 const OCR_MODES = {
  REAL_TESSERACT: 'gercek_tesseract',
  LOCAL_FALLBACK: 'yerel_piksel_fallback_temsili',
  TEXT_LAYER: 'metin_katmani'
 };

 const trackedObjectUrls = new Set();
 let activeRunId = 0;
 const queueState = {
  active: false,
  cancelled: false,
  currentPage: 0,
  totalPages: 0,
  retries: {},
  lastLog: []
 };

 function getSozlesme(){
  return window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme ? window.TALAS.final.sozlesme : null;
 }

 function getOkuyucu(){
  return window.TALAS && window.TALAS.pdf && window.TALAS.pdf.okuyucu ? window.TALAS.pdf.okuyucu : null;
 }

 function getOcrAdaptor(){
  if(!window.TALAS || !window.TALAS.pdf) return null;
  return window.TALAS.pdf.ocrAdaptor || window.TALAS.pdf.ocr || null;
 }

 function getAyristirici(){
  return window.TALAS && window.TALAS.pdf && window.TALAS.pdf.ayristirici ? window.TALAS.pdf.ayristirici : null;
 }

 function sanitizeText(raw){
  const S = getSozlesme();
  if(S && typeof S.sanitizeUntrustedText === 'function'){
   return S.sanitizeUntrustedText(raw);
  }
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/<script[\s\S]*?<\/script>/gi, '[kaldirildi]')
   .replace(/javascript:/gi, '')
   .replace(/on\w+\s*=/gi, '')
   .trim();
 }

 function clampBbox(bbox){
  const S = getSozlesme();
  if(S && typeof S.clampBbox === 'function'){
   return S.clampBbox(bbox);
  }
  if(!Array.isArray(bbox) || bbox.length !== 4) return [0, 0, 1, 1];
  const x = Math.max(0, Math.min(1, Number(bbox[0]) || 0));
  const y = Math.max(0, Math.min(1, Number(bbox[1]) || 0));
  const w = Math.max(0, Math.min(1 - x, Number(bbox[2]) || 0));
  const h = Math.max(0, Math.min(1 - y, Number(bbox[3]) || 0));
  return [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(w.toFixed(4)), Number(h.toFixed(4))];
 }

 function parseNum(raw){
  const cleaned = String(raw === null || raw === undefined ? '' : raw).trim().replace(/\s+/g, '').replace(',', '.');
  if(!/^\d+(\.\d+)?$/.test(cleaned)) return NaN;
  return Number(cleaned);
 }

 function toMm(val, unit){
  const A = getAyristirici();
  if(A && typeof A.toMm === 'function') return A.toMm(val, unit);
  const u = String(unit || 'mm').toLowerCase().trim();
  if(u === 'cm') return { value: Number((val * 10).toFixed(2)), originalUnit: 'cm' };
  if(u === 'm') return { value: Number((val * 1000).toFixed(2)), originalUnit: 'm' };
  if(u === 'in' || u === 'inç' || u === 'inc' || u === '"') return { value: Number((val * 25.4).toFixed(2)), originalUnit: 'inç' };
  return { value: Number(val.toFixed(2)), originalUnit: 'mm' };
 }

 // =========================================================================
 // 1. DOSYA DOGRULAMA VE 20 MB SINIRI
 // =========================================================================
 function validateFile(file){
  if(!file || typeof file !== 'object'){
   return { ok: false, code: 'INVALID_FILE', error: 'Geçerli bir belge dosyası seçilmedi.' };
  }
  const name = sanitizeText(file.name || 'Belge');
  const size = Number(file.size);
  if(!Number.isFinite(size) || size <= 0){
   return { ok: false, code: 'EMPTY_FILE', fileName: name, actualBytes: size || 0, error: 'Seçilen dosya boş görünüyor.' };
  }
  if(size > MAX_FILE_SIZE_BYTES){
   return {
    ok: false,
    code: 'FILE_TOO_LARGE',
    fileName: name,
    actualBytes: size,
    maxBytes: MAX_FILE_SIZE_BYTES,
    maxMb: MAX_FILE_SIZE_MB,
    error: 'Dosya boyutu ' + MAX_FILE_SIZE_MB + ' MB sınırını aşıyor (' + (size / (1024 * 1024)).toFixed(2) + ' MB).'
   };
  }
  const mime = String(file.type || '').toLowerCase();
  const isPdf = mime === 'application/pdf' || /\.pdf$/i.test(name);
  const isImage = /^image\/(png|jpe?g|webp|bmp)$/i.test(mime) || /\.(png|jpe?g|webp|bmp)$/i.test(name);
  if(!isPdf && !isImage){
   return {
    ok: false,
    code: 'UNSUPPORTED_FORMAT',
    fileName: name,
    actualBytes: size,
    error: 'Desteklenmeyen dosya türü. Yalnızca PDF, PNG, JPG, WEBP veya BMP yüklenebilir.'
   };
  }
  return {
   ok: true,
   kind: isImage ? 'goruntu' : 'pdf',
   fileName: name,
   sizeBytes: size,
   maxBytes: MAX_FILE_SIZE_BYTES
  };
 }

 function trackObjectUrl(url){
  if(typeof url === 'string' && url) trackedObjectUrls.add(url);
  return url;
 }

 function createTrackedObjectUrl(blob){
  if(typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
  const url = URL.createObjectURL(blob);
  return trackObjectUrl(url);
 }

 // =========================================================================
 // 2. IPTAL, YENIDEN DENEME VE KAYNAK TEMIZLIGI (CLEANUP)
 // =========================================================================
 function cancel(){
  queueState.cancelled = true;
  queueState.active = false;
  activeRunId++;
  const okuyucu = getOkuyucu();
  const ocr = getOcrAdaptor();
  if(okuyucu && typeof okuyucu.cancel === 'function'){
   try{ okuyucu.cancel(); }catch(_){}
  }
  if(ocr && typeof ocr.cancel === 'function'){
   try{ ocr.cancel(); }catch(_){}
  }
  return { ok: true, cancelled: true, runId: activeRunId };
 }

 function cleanup(){
  let revokedUrls = 0;
  trackedObjectUrls.forEach(url => {
   try{
    if(typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function'){
     URL.revokeObjectURL(url);
    }
    revokedUrls++;
   }catch(_){}
  });
  trackedObjectUrls.clear();

  let ocrCleaned = false;
  const ocr = getOcrAdaptor();
  if(ocr && typeof ocr.cleanup === 'function'){
   try{
    ocr.cleanup();
    ocrCleaned = true;
   }catch(_){}
  }

  queueState.active = false;
  return { ok: true, revokedUrls, ocrCleaned, trackedRemaining: trackedObjectUrls.size };
 }

 function getQueueState(){
  return {
   active: queueState.active,
   cancelled: queueState.cancelled,
   currentPage: queueState.currentPage,
   totalPages: queueState.totalPages,
   retries: Object.assign({}, queueState.retries),
   lastLog: queueState.lastLog.slice()
  };
 }

 // =========================================================================
 // 3. BOLGESEL TEKILLESTIRME (IoU / BBOX OVERLAP · 0..1 KOORDINAT)
 // =========================================================================
 function computeIoU(bboxA, bboxB){
  const a = clampBbox(bboxA);
  const b = clampBbox(bboxB);
  const ix = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
  const iy = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const inter = ix * iy;
  const areaA = a[2] * a[3];
  const areaB = b[2] * b[3];
  const union = areaA + areaB - inter;
  if(union <= 0) return 0;
  return Number((inter / union).toFixed(4));
 }

 function computeContainment(bboxA, bboxB){
  const a = clampBbox(bboxA);
  const b = clampBbox(bboxB);
  const ix = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
  const iy = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const inter = ix * iy;
  const minArea = Math.min(a[2] * a[3], b[2] * b[3]);
  if(minArea <= 0) return 0;
  return Number((inter / minArea).toFixed(4));
 }

 function normalizeCompareText(raw){
  return sanitizeText(raw)
   .toLowerCase()
   .replace(/[×]/g, 'x')
   .replace(/[ø∅]/g, 'o')
   .replace(/[,]/g, '.')
   .replace(/[^a-z0-9çğıöşü.\s-]/g, ' ')
   .replace(/\s+/g, ' ')
   .trim();
 }

 function computeTextSimilarity(rawA, rawB){
  const a = normalizeCompareText(rawA);
  const b = normalizeCompareText(rawB);
  if(!a || !b) return 0;
  if(a === b) return 1;
  if(a.includes(b) || b.includes(a)){
   const ratio = Math.min(a.length, b.length) / Math.max(a.length, b.length);
   return Math.max(0.75, Number(ratio.toFixed(4)));
  }
  const setA = new Set(a.split(' ').filter(Boolean));
  const setB = new Set(b.split(' ').filter(Boolean));
  let common = 0;
  setA.forEach(tok => { if(setB.has(tok)) common++; });
  const union = setA.size + setB.size - common;
  return union > 0 ? Number((common / union).toFixed(4)) : 0;
 }

 // Karma sayfalarda metin katmani ile OCR ciktilarini IoU/kapsama + metin benzerligi ile
 // tekillestirir; ayni bolgedeki tekrarlar metin katmani lehine birlestirilir, cift sayim olmaz.
 function deduplicateRegions(textItems, ocrItems, opts){
  const cfg = opts || {};
  const iouThreshold = typeof cfg.iouThreshold === 'number' ? cfg.iouThreshold : 0.35;
  const highIouThreshold = typeof cfg.highIouThreshold === 'number' ? cfg.highIouThreshold : 0.55;
  const containmentThreshold = typeof cfg.containmentThreshold === 'number' ? cfg.containmentThreshold : 0.6;
  const similarityThreshold = typeof cfg.similarityThreshold === 'number' ? cfg.similarityThreshold : 0.5;

  const kept = [];
  const mergedPairs = [];
  let duplicatesRemoved = 0;

  function makeNormalizedItem(rawItem, layer){
   const cleanText = sanitizeText(rawItem && rawItem.text !== undefined ? rawItem.text : (rawItem && rawItem.rawText) || '');
   if(!cleanText) return null;
   const conf = rawItem && typeof rawItem.confidence === 'number'
    ? Math.max(0, Math.min(1, rawItem.confidence))
    : (layer === 'metin' ? 1 : 0.8);
   return {
    text: cleanText,
    bbox: clampBbox(rawItem && rawItem.bbox),
    layer,
    kind: layer === 'metin' ? 'belge_metni' : 'ocr',
    confidence: conf,
    engine: rawItem && rawItem.engine ? rawItem.engine : (layer === 'metin' ? 'metin-katmani' : 'ocr'),
    mergedFromOcr: false,
    duplicateCount: 0,
    mergedRawTexts: []
   };
  }

  // 1) Once metin katmani ogelerini ekle (yuksek guvenli referans katmani)
  for(const rawT of (Array.isArray(textItems) ? textItems : [])){
   const item = makeNormalizedItem(rawT, 'metin');
   if(!item) continue;
   const existing = kept.find(k => {
    const iou = computeIoU(k.bbox, item.bbox);
    const sim = computeTextSimilarity(k.text, item.text);
    return (iou >= iouThreshold && sim >= 0.85) || (iou >= 0.7 && sim >= similarityThreshold);
   });
   if(existing){
    existing.duplicateCount++;
    existing.mergedRawTexts.push(item.text);
    duplicatesRemoved++;
   }else{
    kept.push(item);
   }
  }

  // 2) Ardindan OCR ogelerini yalnizca ayni bolgede tekrar degilse ekle
  for(const rawO of (Array.isArray(ocrItems) ? ocrItems : [])){
   const item = makeNormalizedItem(rawO, 'ocr');
   if(!item) continue;
   let bestMatch = null;
   let bestScore = -1;

   for(const k of kept){
    const iou = computeIoU(k.bbox, item.bbox);
    const cont = computeContainment(k.bbox, item.bbox);
    const sim = computeTextSimilarity(k.text, item.text);

    const sameRegionAndSimilar = (iou >= iouThreshold && sim >= similarityThreshold);
    const strongOverlap = (iou >= highIouThreshold && (sim >= 0.3 || k.layer === 'metin'));
    const containedAndSimilar = (cont >= containmentThreshold && sim >= similarityThreshold);
    const exactTextOverlap = (iou >= 0.15 && sim === 1);

    if(sameRegionAndSimilar || strongOverlap || containedAndSimilar || exactTextOverlap){
     const score = iou * 0.6 + sim * 0.4;
     if(score > bestScore){
      bestScore = score;
      bestMatch = { target: k, iou, containment: cont, similarity: sim };
     }
    }
   }

   if(bestMatch){
    bestMatch.target.mergedFromOcr = true;
    bestMatch.target.duplicateCount++;
    bestMatch.target.mergedRawTexts.push(item.text);
    bestMatch.target.confidence = Math.max(bestMatch.target.confidence, item.confidence);
    duplicatesRemoved++;
    mergedPairs.push({
     keptText: bestMatch.target.text,
     droppedOcrText: item.text,
     iou: bestMatch.iou,
     containment: bestMatch.containment,
     similarity: bestMatch.similarity
    });
   }else{
    kept.push(item);
   }
  }

  const textCount = kept.filter(i => i.layer === 'metin').length;
  const ocrCount = kept.filter(i => i.layer === 'ocr').length;
  return {
   items: kept,
   duplicatesRemoved,
   textCount,
   ocrCount,
   totalInput: (Array.isArray(textItems) ? textItems.length : 0) + (Array.isArray(ocrItems) ? ocrItems.length : 0),
   mergedPairs
  };
 }

 // =========================================================================
 // 4. SIKI TOKEN AYRISTIRICISI (ADET, CAP, DIS/METRIK, BAGLANTI, PARCA/DONANIM KODU)
 // =========================================================================
 function parseTokens(rawText, ctx){
  const clean = sanitizeText(rawText);
  const A = getAyristirici();
  const legacy = A && typeof A.tokenizeLine === 'function' ? A.tokenizeLine(clean) : null;

  const result = {
   raw: clean,
   page: ctx && Number.isInteger(ctx.page) && ctx.page >= 1 ? ctx.page : null,
   bbox: ctx && ctx.bbox ? clampBbox(ctx.bbox) : null,
   counts: [],        // orn: 8×, 12x, 2 adet
   diameters: [],     // orn: Ø8, Ø10
   threads: [],       // orn: M8, M6
   fastenerSpecs: [], // orn: 8×40, Ø8×40, M6×35
   partCodes: [],     // orn: P01, A01, K01, YP-01
   hardwareCodes: [], // orn: 100123, D01, G01
   codes: [],         // birlesik kod listesi ({ code, category })
   dimensions: [],    // orn: 800 mm, 80 cm, 1,5 inç
   stepNo: legacy ? legacy.stepNo : null,
   directions: legacy && Array.isArray(legacy.directions) ? legacy.directions.slice() : [],
   safety: legacy ? !!legacy.safety : false
  };
  if(!clean) return result;

  if(result.stepNo === null){
   const stepM = clean.match(/\b(?:Adım|ADIM|Step)\s*(\d{1,2})\b/i);
   if(stepM) result.stepNo = Number(stepM[1]);
  }
  if(!result.safety && /(?:devrilme|duvar\s*sabitleme|sabitleme\s*braketi|güvenlik|emniyet|koruyucu|sabitle)/i.test(clean)){
   result.safety = true;
  }

  let masked = clean;
  let m;

  // 1a) On ekli baglanti elemani ozellikleri: Ø8×40, M8×40, M6x35 mm kavela/vida
  const prefixedSpecRe = /(^|[^A-Za-zÇĞİÖŞÜçğıöşü0-9])((Ø|ø|∅|M)\s*(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)(?:\s*mm)?(?:\s*(?:kavela|vida|civata|cıvata|pim))?)\b/g;
  const prefixedMatches = [];
  while((m = prefixedSpecRe.exec(masked)) !== null){
   const full = m[2];
   const prefRaw = m[3];
   const prefix = prefRaw === 'M' ? 'M' : 'Ø';
   const d = parseNum(m[4]);
   const len = parseNum(m[5]);
   if(Number.isFinite(d) && Number.isFinite(len)){
    result.fastenerSpecs.push({
     raw: full.trim(),
     prefix,
     diameter: d,
     length: len,
     threadStandard: prefix === 'M' ? ('M' + d) : null,
     unit: 'mm'
    });
    prefixedMatches.push(full);
   }
  }
  prefixedMatches.forEach(tok => { masked = masked.replace(tok, ' '); });

  // 1b) Yalin baglanti elemani olcusu: 8×40, 8x40, 4,5×35 (panel olcusu 800×300×18 degil!)
  const bareSpecRe = /\b(\d+(?:[.,]\d+)?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)(?!\s*[×xX]\s*\d)(?:\s*(mm))?(?:\s*(kavela|vida|civata|cıvata|pim))?\b/gi;
  const bareMatches = [];
  while((m = bareSpecRe.exec(masked)) !== null){
   const d = parseNum(m[1]);
   const len = parseNum(m[2]);
   const hasHwWord = !!m[4];
   const plausibleFastener = Number.isFinite(d) && Number.isFinite(len) && d >= 2 && d <= 24 && len >= 6 && len <= 260 && len >= d;
   if(hasHwWord || plausibleFastener){
    result.fastenerSpecs.push({
     raw: m[0].trim(),
     prefix: null,
     diameter: d,
     length: len,
     threadStandard: null,
     unit: 'mm'
    });
    bareMatches.push(m[0]);
   }
  }
  bareMatches.forEach(tok => { masked = masked.replace(tok, ' '); });

  // 2) Metrik dis/civata (M8, M6, M10) — cap (Ø8) ile karistirilmaz!
  const threadRe = /(^|[^A-Za-zÇĞİÖŞÜçğıöşü0-9])(M\s*(\d+(?:[.,]\d+)?))\b/g;
  const threadMatches = [];
  while((m = threadRe.exec(masked)) !== null){
   const val = parseNum(m[3]);
   if(Number.isFinite(val)){
    result.threads.push({ raw: m[2].replace(/\s+/g, ''), standard: 'M', nominalMm: val });
    threadMatches.push(m[2]);
   }
  }
  threadMatches.forEach(tok => { masked = masked.replace(tok, ' '); });

  // 3) Tekil caplar (Ø8, Ø10, ø6) — metrik dis ve adetten ayri tutulur!
  const diaRe = /(Ø|ø|∅|\bçap\s*)\s*(\d+(?:[.,]\d+)?)\b/gi;
  const diaMatches = [];
  while((m = diaRe.exec(masked)) !== null){
   const val = parseNum(m[2]);
   if(Number.isFinite(val)){
    result.diameters.push({ raw: 'Ø' + m[2], prefix: 'Ø', valueMm: val });
    diaMatches.push(m[0]);
   }
  }
  diaMatches.forEach(tok => { masked = masked.replace(tok, ' '); });

  // 4) Parca ve donanim kodlari (P01, A01, K01, YP-01 ayri; D01, G01, 100123 ayri)
  const codeRe = /\b([PAK]\d{2}|[A-ZÇĞİÖŞÜ]{2,4}-\d{2,4}|[DG]\d{2}|\d{6})\b/g;
  const codeMatches = [];
  while((m = codeRe.exec(masked)) !== null){
   const code = m[1];
   if(/^([PAK]\d{2}|[A-ZÇĞİÖŞÜ]{2,4}-\d{2,4})$/.test(code)){
    if(!result.partCodes.includes(code)) result.partCodes.push(code);
    result.codes.push({ code, category: 'parca' });
   }else{
    if(!result.hardwareCodes.includes(code)) result.hardwareCodes.push(code);
    result.codes.push({ code, category: 'donanim' });
   }
   codeMatches.push(m[0]);
  }
  codeMatches.forEach(tok => { masked = masked.replace(tok, ' '); });

  // 5) Birimli olculer (800 mm, 80 cm, 1,5 inç, 18 mm)
  const dimRe = /(\d+(?:[.,]\d+)?)\s*(mm|cm|inç|inc|in|")(?![a-zçğıöşü])/gi;
  const dimMatches = [];
  while((m = dimRe.exec(masked)) !== null){
   const rawVal = parseNum(m[1]);
   if(Number.isFinite(rawVal)){
    const conv = toMm(rawVal, m[2]);
    result.dimensions.push({ raw: m[0].trim(), rawValue: rawVal, unit: conv.originalUnit, mm: conv.value });
    dimMatches.push(m[0]);
   }
  }
  dimMatches.forEach(tok => { masked = masked.replace(tok, ' '); });

  // 6) Adetler (8×, 12x, 2 adet) — fastenerSpec ve kodlar temizlendikten sonra cikarilir!
  const cntRe = /\b(\d{1,3})\s*(?:[×xX](?!\s*\d)|adet\b)/gi;
  while((m = cntRe.exec(masked)) !== null){
   result.counts.push({ raw: m[0].trim(), value: Number(m[1]) });
  }

  return result;
 }

 // =========================================================================
 // 5. GERCEK RASTER TARAMA TEST KANVASI VE DURUST OCR YETENEK DOGRULAMASI
 // =========================================================================
 function classifyOcrResult(ocrResult, opts){
  const usedSynthetic = !!(opts && opts.syntheticOcrBlocks);
  const engine = ocrResult && ocrResult.engine ? String(ocrResult.engine) : '';
  if(!usedSynthetic && ocrResult && ocrResult.ok && engine === 'tesseract-local'){
   return {
    ocrMode: OCR_MODES.REAL_TESSERACT,
    isRealOcr: true,
    syntheticPassthrough: false,
    label: 'Gerçek yerel Tesseract OCR (tur+eng)'
   };
  }
  if(usedSynthetic || engine === 'yerel-ocr-adaptoru'){
   return {
    ocrMode: OCR_MODES.LOCAL_FALLBACK,
    isRealOcr: false,
    syntheticPassthrough: true,
    label: 'Yerel piksel/temsili yedek (sentetik geçiş — gerçek Tesseract OCR değildir)'
   };
  }
  return {
   ocrMode: OCR_MODES.LOCAL_FALLBACK,
   isRealOcr: false,
   syntheticPassthrough: false,
   label: 'Yerel piksel yedek / elle inceleme (vendor/ocr Tesseract paketi kurulu değil)'
  };
 }

 // Gercek rasterize Turkce marangozluk teknik belge goruntusu olusturur (sentetik metin gecisi eklemez!)
 function createLocalScannedTestCanvas(opts){
  const cfg = opts || {};
  const W = cfg.width || 960;
  const H = cfg.height || 540;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const lines = Array.isArray(cfg.lines) && cfg.lines.length ? cfg.lines : [
   'TALAS ATOLYE TEKNIK BELGE',
   'Dis en: 800 mm   Derinlik: 280 mm',
   'Panel kalinligi: 18 mm',
   'P01 Yan panel 2x',
   'P02 Raf tablasi 3x',
   'D01 Kavela 8x40 12x 100123',
   'M8 civata 4x   Cap: O8'
  ];

  let rasterInkRatio = 0;
  if(ctx){
   // Yuksek kontrastli beyaz kagit zemini
   ctx.fillStyle = '#ffffff';
   ctx.fillRect(0, 0, W, H);

   // Cerceve ve olcu cizgileri (korunan teknik cizim ogeleri; OMR/porte silme yok!)
   ctx.strokeStyle = '#111111';
   ctx.lineWidth = 2;
   ctx.strokeRect(20, 20, W - 40, H - 40);

   // Basit raf kesit cizimi + olcu oku
   ctx.strokeRect(56, 120, 18, 220);
   ctx.strokeRect(246, 120, 18, 220);
   ctx.strokeRect(74, 150, 172, 16);
   ctx.strokeRect(74, 240, 172, 16);
   ctx.beginPath();
   ctx.moveTo(56, 96); ctx.lineTo(264, 96);
   ctx.moveTo(56, 86); ctx.lineTo(56, 106);
   ctx.moveTo(264, 86); ctx.lineTo(264, 106);
   ctx.stroke();

   // Net siyah raster metin satirlari
   ctx.fillStyle = '#111111';
   ctx.font = 'bold 26px monospace';
   ctx.fillText(lines[0], 310, 74);
   ctx.font = 'bold 22px monospace';
   for(let i = 1; i < lines.length; i++){
    ctx.fillText(lines[i], 310, 128 + (i - 1) * 56);
   }

   // Hafif tarayici kagit dokusu (gercek tarama hissi, okunurlugu bozmaz)
   ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
   for(let s = 0; s < 60; s++){
    ctx.fillRect((s * 97 + 13) % W, (s * 53 + 29) % H, 2, 2);
   }

   // Gercek piksel yogunlugu dogrulamasi
   try{
    const img = ctx.getImageData(0, 0, W, H).data;
    let dark = 0;
    let sampled = 0;
    for(let i = 0; i < img.length; i += 64){
     sampled++;
     if(img[i] < 180 || img[i + 1] < 180 || img[i + 2] < 180) dark++;
    }
    rasterInkRatio = sampled > 0 ? Number((dark / sampled).toFixed(4)) : 0;
   }catch(_){
    rasterInkRatio = 0.05;
   }
  }

  return {
   canvas,
   width: W,
   height: H,
   expectedLines: lines.slice(),
   isRasterImage: true,
   hasTextLayer: false,
   syntheticPassthrough: false,
   rasterInkRatio
  };
 }

 // Gercek yerel vendor/ocr Tesseract.js kurulu mu? Sentetik metin gecisini ASLA gercek OCR saymaz!
 async function verifyRealOcrCapability(opts){
  const ocr = getOcrAdaptor();
  const sample = createLocalScannedTestCanvas(opts);
  const hasTesseract = !!(ocr && typeof ocr.hasLocalTesseract === 'function' && ocr.hasLocalTesseract());

  if(!ocr || typeof ocr.recognizeCanvas !== 'function'){
   return {
    ok: false,
    realOcrAvailable: false,
    ocrMode: OCR_MODES.LOCAL_FALLBACK,
    syntheticPassthrough: false,
    engine: 'yok',
    language: 'tur+eng',
    rasterVerified: sample.rasterInkRatio > 0,
    rasterInkRatio: sample.rasterInkRatio,
    recognizedText: '',
    blockCount: 0,
    vendorRequired: true,
    vendorGuide: 'vendor/README.md',
    message: 'OCR adaptörü yüklü değil; gerçek raster OCR çalıştırılamadı.'
   };
  }

  try{
   // Bilincli olarak syntheticOcrBlocks GONDERILMEZ — yalniz gercek raster kanvas test edilir!
   const res = await ocr.recognizeCanvas(sample.canvas, { pageNumber: 1 });
   const cls = classifyOcrResult(res, { syntheticOcrBlocks: null });

   if(hasTesseract && cls.isRealOcr){
    return {
     ok: true,
     realOcrAvailable: true,
     ocrMode: OCR_MODES.REAL_TESSERACT,
     syntheticPassthrough: false,
     engine: res.engine || 'tesseract-local',
     language: res.language || 'tur+eng',
     rasterVerified: sample.rasterInkRatio > 0,
     rasterInkRatio: sample.rasterInkRatio,
     recognizedText: sanitizeText(res.text || ''),
     blockCount: Array.isArray(res.blocks) ? res.blocks.length : 0,
     vendorRequired: false,
     vendorGuide: 'vendor/README.md',
     message: 'Yerel vendor/ocr Tesseract.js motoru gerçek raster kanvas üzerinde doğrulandı (tur+eng).'
    };
   }

   return {
    ok: false,
    realOcrAvailable: false,
    ocrMode: OCR_MODES.LOCAL_FALLBACK,
    syntheticPassthrough: false,
    engine: res && res.engine ? res.engine : 'elle-inceleme',
    language: 'tur+eng',
    rasterVerified: sample.rasterInkRatio > 0,
    rasterInkRatio: sample.rasterInkRatio,
    recognizedText: '',
    blockCount: 0,
    vendorRequired: true,
    vendorGuide: 'vendor/README.md',
    error: res && res.error ? res.error : '',
    message: hasTesseract
     ? 'Tesseract yüklü ancak yerel dil dosyaları (tur/eng) çalıştırılamadı; yerel piksel/elle yedek etkin. Bkz. vendor/README.md.'
     : 'Yerel vendor/ocr Tesseract paketi kurulu değil; gerçek raster OCR yerine yerel piksel/elle yedek durumu raporlandı. Sentetik metin geçişi gerçek OCR sayılmaz. Bkz. vendor/README.md.'
   };
  }catch(err){
   return {
    ok: false,
    realOcrAvailable: false,
    ocrMode: OCR_MODES.LOCAL_FALLBACK,
    syntheticPassthrough: false,
    engine: 'hata',
    language: 'tur+eng',
    rasterVerified: sample.rasterInkRatio > 0,
    rasterInkRatio: sample.rasterInkRatio,
    recognizedText: '',
    blockCount: 0,
    vendorRequired: true,
    vendorGuide: 'vendor/README.md',
    error: err && err.message ? err.message : 'Bilinmeyen OCR hatası',
    message: 'Gerçek OCR doğrulaması başarısız; yerel piksel yedek durumuna dönüldü.'
   };
  }finally{
   if(typeof ocr.cleanup === 'function'){
    try{ ocr.cleanup(); }catch(_){}
   }
  }
 }

 // =========================================================================
 // 6. BELGE YUKLEME VE SAYFA KUYRUGU (METIN-KATMANI-ONCE, KARMA BOLGE OCR, RETRY)
 // =========================================================================
 async function loadDocument(file, opts){
  const v = validateFile(file);
  if(!v.ok){
   return { ok: false, code: v.code, error: v.error, validation: v };
  }
  const okuyucu = getOkuyucu();
  if(!okuyucu || typeof okuyucu.loadFile !== 'function'){
   return { ok: false, code: 'READER_MISSING', error: 'TALAS.pdf.okuyucu modülü yüklü değil.' };
  }
  queueState.cancelled = false;
  try{
   const doc = await okuyucu.loadFile(file, opts && opts.onProgress);
   if(queueState.cancelled){
    return { ok: false, cancelled: true, code: 'CANCELLED', error: 'Belge yükleme iptal edildi.' };
   }
   doc.fileSizeBytes = v.sizeBytes;
   doc.validation = v;
   return { ok: true, doc, validation: v };
  }catch(err){
   if(String(err && err.message) === 'PDF_CANCELLED'){
    return { ok: false, cancelled: true, code: 'CANCELLED', error: 'Belge yükleme iptal edildi.' };
   }
   return { ok: false, code: 'LOAD_ERROR', error: err && err.message ? err.message : 'Belge okunamadı.' };
  }
 }

 function cropCanvasRegion(sourceCanvas, normBbox){
  if(!sourceCanvas || typeof document === 'undefined') return sourceCanvas;
  const b = clampBbox(normBbox);
  const sw = Math.max(1, Math.round(b[2] * sourceCanvas.width));
  const sh = Math.max(1, Math.round(b[3] * sourceCanvas.height));
  const sx = Math.max(0, Math.round(b[0] * sourceCanvas.width));
  const sy = Math.max(0, Math.round(b[1] * sourceCanvas.height));
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d');
  if(ctx){
   try{ ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh); }catch(_){}
  }
  return c;
 }

 async function processSinglePage(pg, opts){
  const cfg = opts || {};
  const ocr = getOcrAdaptor();
  const ocrRunner = typeof cfg.ocrRunner === 'function'
   ? cfg.ocrRunner
   : (ocr && typeof ocr.recognizeCanvas === 'function' ? ocr.recognizeCanvas : null);

  const textBlocks = Array.isArray(pg.textBlocks) ? pg.textBlocks : [];
  const hasText = textBlocks.length > 0;
  const regions = Array.isArray(pg.ocrRegions) ? pg.ocrRegions : [];
  const shouldRunOcr = !!pg.needsOcr || !hasText || regions.length > 0;

  if(!shouldRunOcr){
   const dedupe = deduplicateRegions(textBlocks, pg.ocrBlocks || [], cfg.dedupeOpts);
   pg.mergedBlocks = dedupe.items;
   pg.dedupeStats = {
    duplicatesRemoved: dedupe.duplicatesRemoved,
    textCount: dedupe.textCount,
    ocrCount: dedupe.ocrCount
   };
   pg.ocrStatus = 'metin-katmani';
   pg.ocrMode = OCR_MODES.TEXT_LAYER;
   pg.ocrIsReal = false;
   pg.ocrSyntheticPassthrough = false;
   return {
    ok: true,
    page: pg.pageNumber,
    status: 'metin-katmani',
    ocrMode: OCR_MODES.TEXT_LAYER,
    isRealOcr: false,
    mergedBlocks: dedupe.items,
    dedupeStats: pg.dedupeStats
   };
  }

  if(!ocrRunner){
   pg.ocrStatus = 'hata';
   pg.ocrError = 'OCR adaptörü bulunamadı.';
   return { ok: false, page: pg.pageNumber, status: 'hata', error: pg.ocrError };
  }

  const collectedOcrBlocks = [];
  let lastRes = null;

  if(regions.length > 0 && pg.canvas){
   // Karma sayfa: yalnizca bos/taranmis bolgeler icin bolgesel tur+eng OCR calistir
   for(const reg of regions){
    if(queueState.cancelled) throw new Error('OCR_CANCELLED');
    const rb = clampBbox(reg.bbox || reg);
    const crop = cropCanvasRegion(pg.canvas, rb);
    const res = await ocrRunner(crop, {
     pageNumber: pg.pageNumber,
     regionBbox: rb,
     syntheticOcrBlocks: reg.syntheticOcrBlocks,
     onProgress: cfg.onProgress
    });
    lastRes = res;
    if(res && Array.isArray(res.blocks)){
     res.blocks.forEach(b => {
      const bb = clampBbox(b.bbox);
      collectedOcrBlocks.push(Object.assign({}, b, {
       bbox: clampBbox([
        rb[0] + bb[0] * rb[2],
        rb[1] + bb[1] * rb[3],
        bb[2] * rb[2],
        bb[3] * rb[3]
       ])
      }));
     });
    }
   }
  }else{
   // Tam taranmis sayfa
   const res = await ocrRunner(pg.canvas, {
    pageNumber: pg.pageNumber,
    syntheticOcrBlocks: pg.syntheticOcrBlocks,
    unreadableRegions: pg.unreadableRegions,
    onProgress: cfg.onProgress
   });
   lastRes = res;
   if(res && Array.isArray(res.blocks)){
    collectedOcrBlocks.push(...res.blocks);
   }
   if(res && Array.isArray(res.unreadableRegions) && res.unreadableRegions.length){
    pg.unreadableRegions = res.unreadableRegions;
   }
  }

  const cls = classifyOcrResult(lastRes, {
   syntheticOcrBlocks: pg.syntheticOcrBlocks || (regions.some(r => r && r.syntheticOcrBlocks) ? true : null)
  });

  pg.ocrBlocks = collectedOcrBlocks;
  pg.ocrEngine = lastRes && lastRes.engine ? lastRes.engine : 'elle-inceleme';
  pg.ocrMode = cls.ocrMode;
  pg.ocrIsReal = cls.isRealOcr;
  pg.ocrSyntheticPassthrough = cls.syntheticPassthrough;
  pg.ocrStatus = lastRes && lastRes.ok ? 'tamam' : 'elle';
  pg.ocrError = lastRes && lastRes.error ? lastRes.error : '';

  const dedupe = deduplicateRegions(textBlocks, pg.ocrBlocks, cfg.dedupeOpts);
  pg.mergedBlocks = dedupe.items;
  pg.dedupeStats = {
   duplicatesRemoved: dedupe.duplicatesRemoved,
   textCount: dedupe.textCount,
   ocrCount: dedupe.ocrCount
  };

  return {
   ok: true,
   page: pg.pageNumber,
   status: pg.ocrStatus,
   ocrMode: cls.ocrMode,
   isRealOcr: cls.isRealOcr,
   syntheticPassthrough: cls.syntheticPassthrough,
   engine: pg.ocrEngine,
   mergedBlocks: dedupe.items,
   dedupeStats: pg.dedupeStats
  };
 }

 async function processDocumentQueue(doc, opts){
  const cfg = opts || {};
  const pages = doc && Array.isArray(doc.pages) ? doc.pages : [];
  const runId = ++activeRunId;
  queueState.active = true;
  queueState.cancelled = false;
  queueState.currentPage = 0;
  queueState.totalPages = pages.length;
  queueState.lastLog = [];

  for(let i = 0; i < pages.length; i++){
   if(queueState.cancelled || runId !== activeRunId){
    queueState.active = false;
    return { ok: false, cancelled: true, queueLog: queueState.lastLog.slice() };
   }
   const pg = pages[i];
   queueState.currentPage = pg.pageNumber || (i + 1);
   if(typeof cfg.onStatus === 'function'){
    cfg.onStatus('Sayfa ' + queueState.currentPage + ' / ' + pages.length + ' işleniyor…', i / Math.max(1, pages.length), pg);
   }
   if(queueState.cancelled || runId !== activeRunId){
    queueState.active = false;
    return { ok: false, cancelled: true, queueLog: queueState.lastLog.slice() };
   }
   try{
    const res = await processSinglePage(pg, {
     ocrRunner: cfg.ocrRunner,
     dedupeOpts: cfg.dedupeOpts,
     onProgress: (p, msg) => {
      if(typeof cfg.onStatus === 'function'){
       cfg.onStatus(msg || ('Sayfa ' + queueState.currentPage + ' taranıyor…'), (i + (p || 0)) / Math.max(1, pages.length), pg);
      }
     }
    });
    if(queueState.cancelled || runId !== activeRunId){
     queueState.active = false;
     return { ok: false, cancelled: true, queueLog: queueState.lastLog.slice() };
    }
    queueState.lastLog.push(res);
   }catch(err){
    if(String(err && err.message) === 'OCR_CANCELLED' || queueState.cancelled || runId !== activeRunId){
     queueState.active = false;
     return { ok: false, cancelled: true, queueLog: queueState.lastLog.slice() };
    }
    pg.ocrStatus = 'hata';
    pg.ocrError = err && err.message ? err.message : 'OCR kuyruk hatası';
    queueState.lastLog.push({ ok: false, page: pg.pageNumber, status: 'hata', error: pg.ocrError });
   }
  }

  queueState.active = false;
  if(typeof cfg.onStatus === 'function'){
   cfg.onStatus('Belge sayfa kuyruğu tamamlandı.', 1, null);
  }
  return {
   ok: true,
   cancelled: false,
   queueLog: queueState.lastLog.slice()
  };
 }

 async function retryPage(doc, pageNumber, opts){
  const pages = doc && Array.isArray(doc.pages) ? doc.pages : [];
  const pg = pages.find(p => p.pageNumber === pageNumber);
  if(!pg){
   return { ok: false, pageNumber, error: 'Yeniden denenecek sayfa bulunamadı: ' + pageNumber };
  }
  queueState.cancelled = false;
  pg.ocrError = '';
  pg.retryCount = (pg.retryCount || 0) + 1;
  queueState.retries[pageNumber] = pg.retryCount;

  try{
   const res = await processSinglePage(pg, opts || {});
   return Object.assign({ retryCount: pg.retryCount }, res);
  }catch(err){
   pg.ocrStatus = 'hata';
   pg.ocrError = err && err.message ? err.message : 'Yeniden deneme hatası';
   return {
    ok: false,
    page: pageNumber,
    retryCount: pg.retryCount,
    status: 'hata',
    error: pg.ocrError
   };
  }
 }

 // =========================================================================
 // 7. CANONICAL PROJECT INGESTION (TALAS.final.sozlesme)
 // =========================================================================
 function ingestToProject(doc, opts){
  const S = getSozlesme();
  const A = getAyristirici();
  if(!S) throw new Error('TALAS.final.sozlesme modülü yüklü değil.');
  if(!doc || !Array.isArray(doc.pages)){
   throw new Error('ingestToProject için geçerli belge (doc.pages) gerekli.');
  }

  const cfg = opts || {};
  const isDemo = !!(cfg.demo || doc.syntheticLabel || doc.sourceKind === 'sentetik');
  const evidence = [];
  const tokenIndex = {};
  const evidenceByPage = {};
  const ocrModesSeen = new Set();

  let totalDuplicatesRemoved = 0;
  let textPageCount = 0;
  let ocrPageCount = 0;
  let mixedPageCount = 0;

  // Her sayfa icin once bolgesel tekillestirme yap ki ayristirici cift sayim yapmasin
  const cleanPages = doc.pages.map((pg, idx) => {
   const pNo = Number.isInteger(pg.pageNumber) && pg.pageNumber >= 1 ? pg.pageNumber : (idx + 1);
   const rawTextBlocks = Array.isArray(pg.textBlocks) ? pg.textBlocks : [];
   const rawOcrBlocks = Array.isArray(pg.ocrBlocks) ? pg.ocrBlocks : [];
   const dedupe = deduplicateRegions(rawTextBlocks, rawOcrBlocks, cfg.dedupeOpts);
   totalDuplicatesRemoved += dedupe.duplicatesRemoved;

   if(dedupe.textCount > 0 && dedupe.ocrCount > 0) mixedPageCount++;
   else if(dedupe.ocrCount > 0 || pg.needsOcr) ocrPageCount++;
   else textPageCount++;

   if(pg.ocrMode) ocrModesSeen.add(pg.ocrMode);
   else if(dedupe.ocrCount > 0) ocrModesSeen.add(OCR_MODES.LOCAL_FALLBACK);
   else ocrModesSeen.add(OCR_MODES.TEXT_LAYER);

   evidenceByPage[pNo] = [];
   const cleanTextBlocks = [];
   const cleanOcrBlocks = [];

   dedupe.items.forEach((blk, bi) => {
    const evId = 'ev-p' + pNo + '-' + bi;
    const ev = S.createEvidence({
     id: evId,
     kind: blk.layer === 'ocr' ? 'ocr' : 'belge_metni',
     page: pNo,
     bbox: blk.bbox,
     rawText: blk.text,
     provider: blk.layer === 'ocr' ? (pg.ocrEngine || 'yerel-ocr') : 'yerel-metin',
     modelVersion: 'belge-motoru-' + VERSION,
     confidence: blk.confidence,
     demo: isDemo
    });
    evidence.push(ev);
    evidenceByPage[pNo].push(ev);
    tokenIndex[evId] = parseTokens(ev.rawText, { page: ev.page, bbox: ev.bbox });

    const cleanBlk = {
     text: ev.rawText,
     bbox: ev.bbox.slice(),
     confidence: ev.confidence,
     layer: blk.layer
    };
    if(blk.layer === 'ocr') cleanOcrBlocks.push(cleanBlk);
    else cleanTextBlocks.push(cleanBlk);
   });

   return Object.assign({}, pg, {
    pageNumber: pNo,
    textBlocks: cleanTextBlocks,
    ocrBlocks: cleanOcrBlocks
   });
  });

  const cleanDoc = Object.assign({}, doc, { pages: cleanPages });
  const analysis = A && typeof A.analyzeDocument === 'function'
   ? A.analyzeDocument(cleanDoc)
   : { findings: [], parts: [], hardware: [], dimCandidates: {}, conflicts: [], bomChecks: [], steps: [], safetyItems: [], visualRelations: [], unreadableRegions: [] };

  function matchEvidenceIds(pageNo, rawText){
   const list = evidenceByPage[pageNo] || [];
   const cleanTarget = sanitizeText(rawText || '');
   const matches = list
    .filter(ev => ev.rawText === cleanTarget || (cleanTarget && ev.rawText.includes(cleanTarget)))
    .map(ev => ev.id);
   if(matches.length) return matches;
   return list.length ? [list[0].id] : [];
  }

  // Olculeri canonical Measurement haritasina donustur
  const conflictFieldSet = new Set(
   (analysis.conflicts || []).filter(c => c.type === 'olcu').map(c => c.field)
  );
  const measurements = {};
  const dimCandidates = analysis.dimCandidates || {};

  Object.keys(dimCandidates).forEach(key => {
   const arr = dimCandidates[key] || [];
   if(!arr.length) return;
   const first = arr[0];
   const evIds = [];
   arr.forEach(c => {
    matchEvidenceIds(c.page, c.raw).forEach(id => {
     if(!evIds.includes(id)) evIds.push(id);
    });
   });

   if(conflictFieldSet.has(key)){
    // Celiskili olcude rastgele deger secilmez; kullanici onayi gerekir!
    measurements[key] = S.createMeasurement({
     id: key,
     label: first.label || key,
     valueMm: null,
     originalUnit: first.unit || 'mm',
     source: 'bilinmiyor',
     evidenceIds: evIds,
     reviewState: 'gozden_gecir'
    });
   }else{
    measurements[key] = S.createMeasurement({
     id: key,
     label: first.label || key,
     valueMm: first.value,
     originalUnit: first.unit || 'mm',
     source: 'belge',
     evidenceIds: evIds,
     reviewState: 'bekliyor'
    });
   }
  });

  // Parcalari canonical Part dizisine donustur (olcu yoksa null birak, asla uydurma!)
  const confirmedThickness = measurements.panel_kalinlik && measurements.panel_kalinlik.valueMm !== null
   ? measurements.panel_kalinlik.valueMm : null;
  const confirmedDepth = measurements.derinlik && measurements.derinlik.valueMm !== null
   ? measurements.derinlik.valueMm : null;
  const confirmedHeight = measurements.dis_boy && measurements.dis_boy.valueMm !== null
   ? measurements.dis_boy.valueMm : null;
  const hasAnyMeasure = Object.values(measurements).some(m => m.valueMm !== null);

  const parts = (analysis.parts || []).map(p => {
   const evIds = [];
   (p.evidences || []).forEach(ev => {
    matchEvidenceIds(ev.page, ev.raw).forEach(id => {
     if(!evIds.includes(id)) evIds.push(id);
    });
   });
   const isYan = p.rol === 'yan_panel';
   return S.createPart({
    id: p.kod,
    name: sanitizeText(p.ad || p.kod),
    quantity: p.adet && p.adet > 0 ? p.adet : 1,
    material: 'belirsiz',
    netSizeMm: {
     length: isYan ? confirmedHeight : null,
     width: confirmedDepth,
     thickness: confirmedThickness
    },
    evidenceIds: evIds,
    representative: !hasAnyMeasure
   });
  });

  // Belge adimlarini canonical Operation dizisine donustur
  const operations = (analysis.steps || []).map((st, idx) => S.createOperation({
   id: 'op-belge-' + (st.stepNo || (idx + 1)),
   title: sanitizeText(st.text),
   category: st.safety ? 'guvenlik' : 'montaj',
   predecessors: idx > 0 ? ['op-belge-' + (analysis.steps[idx - 1].stepNo || idx)] : [],
   origin: 'belge'
  }));

  // Sorunlar ve uyarilar (issues[])
  const issues = [];
  (analysis.conflicts || []).forEach(c => {
   const evIds = [];
   (c.options || []).forEach(o => {
    matchEvidenceIds(o.page, o.raw).forEach(id => {
     if(!evIds.includes(id)) evIds.push(id);
    });
   });
   issues.push({
    id: c.id,
    type: c.type === 'olcu' ? 'olcu_celiskisi' : 'donanim_adet_celiskisi',
    severity: 'hata',
    field: c.field,
    message: sanitizeText(c.label + ' için belgede birden fazla farklı değer bulundu; kullanıcı onayı gerekli.'),
    options: (c.options || []).map(o => ({
     value: o.value,
     page: o.page,
     unit: o.unit || null,
     raw: sanitizeText(o.raw || '')
    })),
    evidenceIds: evIds,
    resolved: false
   });
  });

  (analysis.bomChecks || []).forEach((b, idx) => {
   issues.push({
    id: 'iss-bom-' + idx,
    type: 'bom_uyumsuzlugu',
    severity: 'uyari',
    field: b.kod,
    message: sanitizeText(b.note || (b.kod + ' parça listesi ile adım adedi farklı.')),
    evidenceIds: []
   });
  });

  (analysis.unreadableRegions || []).forEach((r, idx) => {
   issues.push({
    id: 'iss-unreadable-' + idx,
    type: 'okunamayan_bolge',
    severity: 'uyari',
    page: Number.isInteger(r.page) && r.page >= 1 ? r.page : 1,
    bbox: clampBbox(r.bbox),
    message: sanitizeText(r.reason || 'Okunamayan bölge; elle inceleme veya bölge çizimi gerekli.'),
    evidenceIds: []
   });
  });

  cleanPages.forEach(pg => {
   if(pg.ocrStatus === 'elle' || pg.ocrStatus === 'hata'){
    issues.push({
     id: 'iss-ocr-p' + pg.pageNumber,
     type: pg.ocrStatus === 'hata' ? 'ocr_hatasi' : 'yerel_ocr_eksik',
     severity: 'uyari',
     page: pg.pageNumber,
     message: sanitizeText(pg.ocrError || 'Yerel vendor/ocr paketi kurulu değil; sayfa elle inceleme gerektirir.'),
     evidenceIds: []
    });
   }
  });

  if(!hasAnyMeasure){
   issues.push({
    id: 'iss-olcusuz',
    type: 'olcusuz_belge',
    severity: 'uyari',
    message: 'Belgeden kesin üretim ölçüsü çıkarılamadı; kesim listesi üretmeden önce ölçü girilmelidir.',
    evidenceIds: evidence.length ? [evidence[0].id] : []
   });
  }

  // Durust OCR/varsayim bildirimleri
  const assumptions = [];
  const usedRealOcr = cleanPages.some(p => p.ocrMode === OCR_MODES.REAL_TESSERACT && p.ocrIsReal);
  const usedFallbackOcr = cleanPages.some(p => p.ocrMode === OCR_MODES.LOCAL_FALLBACK || p.ocrSyntheticPassthrough);

  if(usedFallbackOcr){
   assumptions.push({
    id: 'asm-ocr-mode',
    severity: 'uyari',
    text: 'Bu belgede gerçek Tesseract yerine yerel piksel/temsili OCR veya elle inceleme yedek modu kullanıldı (ocrMode: ' + OCR_MODES.LOCAL_FALLBACK + ').'
   });
  }
  if(isDemo){
   assumptions.push({
    id: 'asm-demo-doc',
    severity: 'bilgi',
    text: 'Sentetik/örnek belge kaynağı kullanıldı; gerçek atölye imalatı öncesi ölçüleri doğrulayın.'
   });
  }

  // Toplu token ozeti
  const tokenSummary = {
   counts: 0,
   diameters: 0,
   threads: 0,
   fastenerSpecs: 0,
   partCodes: new Set(),
   hardwareCodes: new Set(),
   dimensions: 0
  };
  Object.values(tokenIndex).forEach(t => {
   tokenSummary.counts += t.counts.length;
   tokenSummary.diameters += t.diameters.length;
   tokenSummary.threads += t.threads.length;
   tokenSummary.fastenerSpecs += t.fastenerSpecs.length;
   tokenSummary.dimensions += t.dimensions.length;
   t.partCodes.forEach(c => tokenSummary.partCodes.add(c));
   t.hardwareCodes.forEach(c => tokenSummary.hardwareCodes.add(c));
  });

  const primaryOcrMode = usedRealOcr
   ? OCR_MODES.REAL_TESSERACT
   : (usedFallbackOcr ? OCR_MODES.LOCAL_FALLBACK : OCR_MODES.TEXT_LAYER);

  return S.createProject({
   id: cfg.projectId || undefined,
   title: sanitizeText(cfg.title || doc.title || 'Belgeden Aktarılan Proje'),
   templateId: cfg.templateId || 'raf',
   mode: cfg.mode || 'sifirdan_uretim',
   isTrial: !!cfg.isTrial,
   sourceRef: {
    kind: doc.sourceKind || 'kullanici_pdf',
    fileName: sanitizeText(doc.title || ''),
    demo: isDemo,
    ocrMode: primaryOcrMode,
    verifiedScale: !!doc.verifiedScale,
    pageCount: cleanPages.length,
    duplicatesRemoved: totalDuplicatesRemoved
   },
   evidence,
   measurements,
   parts,
   operations,
   issues,
   assumptions,
   meta: {
    belgeVersion: VERSION,
    ocrMode: primaryOcrMode,
    ocrModes: Array.from(ocrModesSeen),
    belgeStats: {
     totalPages: cleanPages.length,
     textPages: textPageCount,
     ocrPages: ocrPageCount,
     mixedPages: mixedPageCount,
     duplicatesRemoved: totalDuplicatesRemoved,
     hardwareCount: (analysis.hardware || []).length,
     safetyCount: (analysis.safetyItems || []).length
    },
    tokenSummary: {
     counts: tokenSummary.counts,
     diameters: tokenSummary.diameters,
     threads: tokenSummary.threads,
     fastenerSpecs: tokenSummary.fastenerSpecs,
     partCodes: Array.from(tokenSummary.partCodes),
     hardwareCodes: Array.from(tokenSummary.hardwareCodes),
     dimensions: tokenSummary.dimensions
    },
    tokenIndex,
    hardware: analysis.hardware || [],
    safetyItems: analysis.safetyItems || []
   }
  });
 }

 return {
  VERSION,
  MAX_FILE_SIZE_MB,
  MAX_FILE_SIZE_BYTES,
  OCR_MODES,
  validateFile,
  loadDocument,
  processDocumentQueue,
  retryPage,
  cancel,
  cleanup,
  trackObjectUrl,
  createTrackedObjectUrl,
  getQueueState,
  computeIoU,
  computeContainment,
  deduplicateRegions,
  parseTokens,
  classifyOcrResult,
  createLocalScannedTestCanvas,
  verifyRealOcrCapability,
  ingestToProject
 };
})();
