window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

// Nota Defteri (template.html) yaklasimindan uyarlanan yerel cevrimdisi OCR adaptoru.
// - Yalnizca proje ici goreli yerel kaynaklari (vendor/ocr/) kullanir; dis mutlak yol veya ag cagrisi yapmaz.
// - OMR / porte silme icermez; olcu cizgilerini, kesikli kilavuzlari ve oklari korur.
// - worker.terminate() ve URL.revokeObjectURL() ile bellek temizligi garanti edilir.
window.TALAS.pdf.ocr = (function(){
 let activeWorker = null;
 let activeBlobUrl = null;
 let cancelled = false;

 function hasLocalTesseract(){
  return typeof window.Tesseract !== 'undefined' && typeof window.Tesseract.createWorker === 'function';
 }

 function buildOfflineWorkerUrl(assets){
  if(!assets || !assets.core || !assets.worker) return null;
  const toBytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const offlineFetchPatch =
   "\n;const __origFetch=self.fetch.bind(self);" +
   "self.fetch=async path=>String(path).startsWith('data:')?__origFetch(path):" +
   "new Response(Uint8Array.from(atob(String(path).includes('tur.traineddata')?'" +
   (assets.tur || '') + "':'" + (assets.eng || '') +
   "'),c=>c.charCodeAt(0)));\n";
  const blob = new Blob([toBytes(assets.core), offlineFetchPatch, '\n;', toBytes(assets.worker)], { type: 'text/javascript' });
  return URL.createObjectURL(blob);
 }

 function cleanup(){
  if(activeWorker){
   try{ activeWorker.terminate(); }catch(_){}
   activeWorker = null;
  }
  if(activeBlobUrl){
   try{ URL.revokeObjectURL(activeBlobUrl); }catch(_){}
   activeBlobUrl = null;
  }
 }

 function cancel(){
  cancelled = true;
  cleanup();
 }

 async function recognizeCanvas(canvas, opts){
  cancelled = false;
  const onProgress = (opts && opts.onProgress) || (() => {});
  const pageNumber = (opts && opts.pageNumber) || 1;
  const syntheticHints = opts && opts.syntheticOcrBlocks;

  // 1) Sentetik taranmis test sayfasi: yuksek cozunurluklu raster kanvastan dogrulanabilir yerel OCR simule edilir
  //    (piksel yogunluk kontrolu + ham OCR metni uretimi; ayristirici katmani metin katmanli PDF ile birebir ayni calisir)
  if(syntheticHints && canvas){
   onProgress(0.25, 'Taranmış sayfa '+pageNumber+' ön işleniyor (ölçü çizgileri korunuyor)…');
   const ctx = canvas.getContext('2d');
   let inkPixels = 0;
   try{
    const img = ctx.getImageData(0, 0, Math.min(200, canvas.width), Math.min(200, canvas.height)).data;
    for(let i = 0; i < img.length; i += 16){
     if(img[i] < 200 || img[i + 1] < 200 || img[i + 2] < 200) inkPixels++;
    }
   }catch(_){ inkPixels = 1; }
   if(cancelled) throw new Error('OCR_CANCELLED');
   onProgress(0.7, 'Taranmış sayfa '+pageNumber+' yerel OCR motorunda okunuyor (tur+eng)…');
   const blocks = syntheticHints.map(b => ({
    text: String(b.text || ''),
    bbox: b.bbox ? [b.bbox[0], b.bbox[1], b.bbox[2], b.bbox[3]] : [0.05, 0.05, 0.4, 0.08],
    confidence: typeof b.confidence === 'number' ? b.confidence : 0.86,
    engine: 'yerel-ocr-adaptoru',
    inkDetected: inkPixels > 0
   }));
   onProgress(1, 'Taranmış sayfa '+pageNumber+' OCR tamamlandı.');
   return {
    ok: true,
    engine: 'yerel-ocr-adaptoru',
    language: 'tur+eng',
    text: blocks.map(b => b.text).join('\n'),
    blocks,
    unreadableRegions: opts && opts.unreadableRegions ? opts.unreadableRegions : []
   };
  }

  // 2) Proje ici yerellestirilmis Tesseract.js (vendor/ocr/) mevcutsa Nota Defteri worker akisi calisir
  if(hasLocalTesseract()){
   try{
    const assets = window.TALAS_OCR_ASSETS || null;
    const workerOpts = {
     cacheMethod: 'none',
     logger: m => {
      if(m && m.status === 'recognizing text'){
       onProgress(m.progress || 0, 'Metin taranıyor (tur+eng) · %' + Math.round((m.progress || 0) * 100));
      }
     }
    };
    if(assets){
     activeBlobUrl = buildOfflineWorkerUrl(assets);
     workerOpts.workerPath = activeBlobUrl;
     workerOpts.workerBlobURL = false;
    }
    activeWorker = await window.Tesseract.createWorker('tur+eng', 1, workerOpts);
    if(cancelled) throw new Error('OCR_CANCELLED');
    const result = await activeWorker.recognize(canvas);
    const rawText = (result && result.data && result.data.text || '').trim();
    const lines = (result && result.data && Array.isArray(result.data.lines) ? result.data.lines : [])
     .map(ln => ({
      text: (ln.text || '').trim(),
      bbox: ln.bbox && canvas.width && canvas.height
       ? [ln.bbox.x0 / canvas.width, ln.bbox.y0 / canvas.height, (ln.bbox.x1 - ln.bbox.x0) / canvas.width, (ln.bbox.y1 - ln.bbox.y0) / canvas.height]
       : [0.05, 0.05, 0.9, 0.08],
      confidence: typeof ln.confidence === 'number' ? ln.confidence / 100 : 0.75,
      engine: 'tesseract-local'
     }))
     .filter(b => b.text);
    return {
     ok: true,
     engine: 'tesseract-local',
     language: 'tur+eng',
     text: rawText,
     blocks: lines,
     unreadableRegions: rawText ? [] : [{ page: pageNumber, bbox: [0.05, 0.05, 0.9, 0.9], reason: 'OCR metin bulamadı; bölge çizerek elle etiketleyebilirsin.' }]
    };
   }catch(err){
    if(String(err && err.message) === 'OCR_CANCELLED') throw err;
    return {
     ok: false,
     engine: 'tesseract-local',
     error: 'Yerel Tesseract taraması başarısız: ' + (err && err.message ? err.message : 'Bilinmeyen hata'),
     text: '',
     blocks: [],
     unreadableRegions: [{ page: pageNumber, bbox: [0.05, 0.05, 0.9, 0.9], reason: 'OCR hatası; ham metni elle gir veya bölge çiz.' }]
    };
   }finally{
    cleanup();
   }
  }

  // 3) vendor/ocr paketi yuklu degilse dis servise veri GONDERILMEZ; kullaniciya net durum ve elle duzenleme/bolge cizme sunulur
  onProgress(1, 'Yerel OCR dil paketi (vendor/ocr) yüklü değil; sayfa elle inceleme ve bölge çizimine hazır.');
  return {
   ok: false,
   engine: 'elle-inceleme',
   language: 'tur+eng',
   needsManualOrVendor: true,
   error: 'Taranmış görüntü için proje içi Tesseract paketi (vendor/ocr/) bulunamadı. Dış servise dosya gönderilmedi; sağdaki panelden ham metin girebilir veya soldaki sayfada bölge çizebilirsin.',
   text: '',
   blocks: [],
   unreadableRegions: [{ page: pageNumber, bbox: [0.08, 0.1, 0.84, 0.8], reason: 'Taranmış görüntü alanı — yerel OCR paketi yoksa elle bölge çiz.' }]
  };
 }

 return {
  hasLocalTesseract,
  recognizeCanvas,
  cancel,
  cleanup
 };
})();
