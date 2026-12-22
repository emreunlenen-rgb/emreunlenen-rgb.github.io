window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

// Yerel PDF.js (vendor/pdfjs/) mevcutsa onu, degilse yerlesik cevrimdisi PDF akis okuyucusunu kullanir.
// Hicbir dosya acik izin olmadan dis servise gonderilmez. Sayfa kuyrugu, iptal, yeniden deneme ve bellek temizligi icerir.
window.TALAS.pdf.okuyucu = (function(){
 let cancelFlag = false;

 function cancel(){
  cancelFlag = true;
  if(window.TALAS.pdf.ocr) window.TALAS.pdf.ocr.cancel();
 }

 function decodePdfLiteral(str){
  return str
   .replace(/\\n/g, '\n')
   .replace(/\\r/g, '\r')
   .replace(/\\t/g, '\t')
   .replace(/\\\(/g, '(')
   .replace(/\\\)/g, ')')
   .replace(/\\\\/g, '\\');
 }

 async function tryInflate(u8){
  if(typeof DecompressionStream !== 'function') return null;
  for(const fmt of ['deflate', 'deflate-raw']){
   try{
    const ds = new DecompressionStream(fmt);
    const w = ds.writable.getWriter();
    w.write(u8); w.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
   }catch(_){}
  }
  return null;
 }

 // Yerlesik cevrimdisi PDF metin ve vektor yol okuyucu (PDF.js paketi yoksa yedek olarak calisir)
 async function parseRawPdfOffline(arrayBuffer, fileName, onProgress){
  const u8 = new Uint8Array(arrayBuffer);
  const latin = new TextDecoder('latin1').decode(u8);
  const streams = [];
  const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m;
  while((m = re.exec(latin)) !== null){
   const start = m.index + m[0].indexOf('\n') + 1;
   const len = m[1].length;
   const headerSlice = latin.slice(Math.max(0, m.index - 220), m.index);
   const isFlate = /\/FlateDecode/.test(headerSlice);
   const isImage = /\/Subtype\s*\/Image/.test(headerSlice);
   if(isImage) continue;
   let content = m[1];
   if(isFlate){
    const inflated = await tryInflate(u8.subarray(start, start + len));
    if(inflated) content = new TextDecoder('latin1').decode(inflated);
   }
   if(/\bBT\b/.test(content) || /\bTj\b|\bTJ\b/.test(content)){
    streams.push(content);
   }
  }

  const pages = [];
  const total = Math.max(1, streams.length);
  for(let i = 0; i < total; i++){
   if(cancelFlag) throw new Error('PDF_CANCELLED');
   onProgress && onProgress((i + 1) / total, 'PDF sayfa ' + (i + 1) + ' / ' + total + ' çözümleniyor…');
   const st = streams[i] || '';
   const textBlocks = [];
   const tjRe = /\(([^()]*|\\[()])*\)\s*Tj|\[([\s\S]*?)\]\s*TJ/g;
   let tm, rowIdx = 0;
   while((tm = tjRe.exec(st)) !== null){
    let line = '';
    if(tm[1] !== undefined) line = decodePdfLiteral(tm[1]);
    else if(tm[2] !== undefined){
     const inner = tm[2].match(/\(([^()]*|\\[()])*\)/g) || [];
     line = inner.map(s => decodePdfLiteral(s.slice(1, -1))).join('');
    }
    line = line.replace(/\s+/g, ' ').trim();
    if(line){
     textBlocks.push({
      text: line,
      bbox: [0.06, Math.min(0.88, 0.1 + rowIdx * 0.065), 0.86, 0.055],
      confidence: 1
     });
     rowIdx++;
    }
   }

   // Onizleme kanvasi ciz
   const c = document.createElement('canvas');
   c.width = 720; c.height = 520;
   const g = c.getContext('2d');
   g.fillStyle = '#fffdf7'; g.fillRect(0, 0, 720, 520);
   g.strokeStyle = '#c2c8b9'; g.strokeRect(10, 10, 700, 500);
   g.fillStyle = '#193830'; g.fillRect(10, 10, 700, 42);
   g.fillStyle = '#fff'; g.font = 'bold 15px Georgia';
   g.fillText(fileName + ' · Sayfa ' + (i + 1), 22, 36);
   g.fillStyle = '#193830'; g.font = '13px monospace';
   if(textBlocks.length){
    textBlocks.slice(0, 16).forEach((tb, idx) => g.fillText(tb.text.slice(0, 78), 26, 76 + idx * 24));
   }else{
    g.fillStyle = '#9b371b';
    g.fillText('Gömülü metin katmanı bulunamadı (taranmış veya sıkıştırılmış PDF).', 26, 92);
    g.fillText('Yerel PDF.js / OCR paketi ekleyebilir veya soldan bölge çizebilirsin.', 26, 118);
   }

   pages.push({
    pageNumber: i + 1,
    kind: i === 0 ? 'bom' : 'adim',
    title: 'Sayfa ' + (i + 1),
    mode: textBlocks.length ? 'metin' : 'taranmis',
    needsOcr: textBlocks.length === 0,
    canvas: c,
    width: 720,
    height: 520,
    textBlocks,
    ocrBlocks: [],
    unreadableRegions: textBlocks.length ? [] : [{ bbox: [0.06, 0.15, 0.88, 0.72], reason: 'Metin katmanı boş; OCR veya elle inceleme gerekli.' }],
    visualElements: []
   });
  }

  return {
   id: 'pdf-' + Date.now(),
   sourceKind: 'kullanici_pdf',
   syntheticLabel: null,
   title: fileName,
   verifiedScale: false,
   pages
  };
 }

 async function loadFile(file, onProgress){
  cancelFlag = false;
  const name = file.name || 'Belge';
  const isImage = /^image\//i.test(file.type) || /\.(png|jpe?g|webp|bmp)$/i.test(name);

  if(isImage){
   onProgress && onProgress(0.3, 'Görüntü yüksek çözünürlükte yükleniyor…');
   const bmp = await createImageBitmap(file);
   const c = document.createElement('canvas');
   c.width = Math.min(1600, bmp.width);
   c.height = Math.round(bmp.height * (c.width / bmp.width));
   c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
   bmp.close();
   return {
    id: 'img-' + Date.now(),
    sourceKind: 'kullanici_goruntu',
    syntheticLabel: null,
    title: name,
    verifiedScale: false,
    pages: [{
     pageNumber: 1,
     kind: 'bom',
     title: 'Görüntü Sayfası 1',
     mode: 'taranmis',
     needsOcr: true,
     canvas: c,
     width: c.width,
     height: c.height,
     textBlocks: [],
     ocrBlocks: [],
     unreadableRegions: [],
     visualElements: []
    }]
   };
  }

  const buf = await file.arrayBuffer();

  // Yerel PDF.js (vendor/pdfjs/) yukluyse oncelikle onu kullan
  if(window.pdfjsLib && typeof window.pdfjsLib.getDocument === 'function'){
   const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
   const pages = [];
   for(let p = 1; p <= pdf.numPages; p++){
    if(cancelFlag) throw new Error('PDF_CANCELLED');
    onProgress && onProgress(p / pdf.numPages, 'PDF.js sayfa ' + p + ' / ' + pdf.numPages + ' işleniyor…');
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1.8 });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    const tc = await page.getTextContent();
    const textBlocks = (tc.items || [])
     .filter(it => it.str && it.str.trim())
     .map(it => {
      const tx = it.transform || [1, 0, 0, 1, 20, 20];
      const x = Math.max(0, Math.min(0.95, tx[4] / (vp.width / 1.8)));
      const y = Math.max(0, Math.min(0.95, 1 - tx[5] / (vp.height / 1.8)));
      return { text: it.str.trim(), bbox: [x, y, 0.35, 0.04], confidence: 1 };
     });
    pages.push({
     pageNumber: p,
     kind: p === 1 ? 'bom' : 'adim',
     title: 'Sayfa ' + p,
     mode: textBlocks.length ? 'metin' : 'taranmis',
     needsOcr: textBlocks.length < 3,
     canvas: c,
     width: c.width,
     height: c.height,
     textBlocks,
     ocrBlocks: [],
     unreadableRegions: [],
     visualElements: []
    });
   }
   return {
    id: 'pdfjs-' + Date.now(),
    sourceKind: 'kullanici_pdf',
    syntheticLabel: null,
    title: name,
    verifiedScale: false,
    pages
   };
  }

  return parseRawPdfOffline(buf, name, onProgress);
 }

 // Sayfa kuyrugu ile OCR isleme (iptal ve yeniden deneme destekli)
 async function runPageQueue(doc, onStatus){
  cancelFlag = false;
  const pages = doc.pages || [];
  const queueLog = [];
  for(let i = 0; i < pages.length; i++){
   if(cancelFlag) return { cancelled: true, queueLog };
   const pg = pages[i];
   if(pg.needsOcr){
    onStatus && onStatus('Sayfa ' + pg.pageNumber + ' / ' + pages.length + ' OCR kuyruğunda…', (i + 0.2) / pages.length);
    try{
     const res = await window.TALAS.pdf.ocr.recognizeCanvas(pg.canvas, {
      pageNumber: pg.pageNumber,
      syntheticOcrBlocks: pg.syntheticOcrBlocks,
      unreadableRegions: pg.unreadableRegions,
      onProgress: (p, msg) => onStatus && onStatus(msg, (i + p) / pages.length)
     });
     pg.ocrBlocks = res.blocks || [];
     pg.ocrEngine = res.engine;
     pg.ocrStatus = res.ok ? 'tamam' : 'elle';
     pg.ocrError = res.error || '';
     if(Array.isArray(res.unreadableRegions) && res.unreadableRegions.length){
      pg.unreadableRegions = res.unreadableRegions;
     }
     queueLog.push({ page: pg.pageNumber, status: pg.ocrStatus, engine: res.engine, count: pg.ocrBlocks.length });
    }catch(err){
     if(String(err && err.message) === 'OCR_CANCELLED'){
      return { cancelled: true, queueLog };
     }
     pg.ocrStatus = 'hata';
     pg.ocrError = err && err.message ? err.message : 'OCR hatası';
     queueLog.push({ page: pg.pageNumber, status: 'hata', error: pg.ocrError });
    }
   }else{
    pg.ocrStatus = 'metin-katmani';
    queueLog.push({ page: pg.pageNumber, status: 'metin-katmani', count: (pg.textBlocks || []).length });
   }
  }
  onStatus && onStatus('Sayfa taraması tamamlandı.', 1);
  return { cancelled: false, queueLog };
 }

 return { loadFile, runPageQueue, cancel };
})();
