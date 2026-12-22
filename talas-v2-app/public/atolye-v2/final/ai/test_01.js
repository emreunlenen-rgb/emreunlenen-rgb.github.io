window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 01 Birim Testleri (tamamen kendi kendine yeterli, sıfır ücretli API çağrısı)
window.TALAS.final.tests.p01 = async function(){
 const AI = window.TALAS && window.TALAS.final && window.TALAS.final.ai;
 const S = window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
 const results = [];
 let passed = 0;
 let failed = 0;

 function check(cond, label){
  if(cond){
   passed++;
   results.push({ ok: true, label });
  }else{
   failed++;
   results.push({ ok: false, label });
  }
 }

 function makeValidMockVisionBody(overrides){
  return Object.assign({
   furnitureFamily: 'kitaplik',
   scaleKnown: false,
   partCandidates: [
    { id: 'P01', name: 'Yan Dikme', quantity: 2, orientation: 'dikey', confidence: 0.84, bbox: [0.1, 0.1, 0.2, 0.8], note: 'Sol ve sağ dikey panel' },
    { id: 'P02', name: 'Yatay Raf', quantity: 4, orientation: 'yatay', confidence: 0.79, bbox: [0.15, 0.2, 0.7, 0.1], note: 'İç raflar' }
   ],
   orientations: [{ view: 'on_perspektif', confidence: 0.88 }],
   materialCandidates: [{ name: 'masif_cam_veya_kontrplak', confidence: 0.55, note: 'Fotoğraftan kalınlık kesin değil' }],
   uncertainJoints: [{ id: 'j-ai-1', type: 'bilinmiyor', parts: ['P01', 'P02'], reason: 'Raf bağlantıları gizli', verified: false }],
   missingQuestions: [
    { id: 'q-1', field: 'dis_en', question: 'Kitaplığın dış genişliği kaç mm?', unit: 'mm', required: true },
    { id: 'q-2', field: 'yan_kalinlik', question: 'Yan panel kalınlığı kaç mm?', unit: 'mm', required: true }
   ],
   evidence: [
    { id: 'ev-ai-1', bbox: [0.08, 0.08, 0.84, 0.84], rawText: 'Ön perspektif raf gövdesi; cetvel görünmüyor.', confidence: 0.81 }
   ],
   labeledCandidates: [
    { id: 'raf_sayisi_adayi', label: 'Görünen raf sayısı', valueMm: 4, originalUnit: 'adet' }
   ],
   provider: 'gemini',
   modelVersion: 'gemini-2.5-flash',
   demo: false
  }, overrides || {});
 }

 // Geçerli 1x1 PNG baytları
 const VALID_1X1_PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
 function b64ToU8(b64){
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
 }
 function u8ToAscii(u8){
  let s = '';
  for(let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return s;
 }

 // Sentetik EXIF/GPS APP1 segmentli JPEG baytları oluştur
 function buildJpegWithExifSecret(secretText){
  const payload = 'Exif\0\0' + secretText;
  const segLen = payload.length + 2;
  const app1 = new Uint8Array(2 + segLen);
  app1[0] = 0xff; app1[1] = 0xe1;
  app1[2] = (segLen >> 8) & 0xff; app1[3] = segLen & 0xff;
  for(let i = 0; i < payload.length; i++) app1[4 + i] = payload.charCodeAt(i);
  // SOI + APP0 (JFIF) + APP1 (EXIF/GPS) + SOS + dummy scan + EOI
  const head = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]);
  const tail = new Uint8Array([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x12, 0x34, 0xff, 0xd9]);
  const out = new Uint8Array(head.length + app1.length + tail.length);
  out.set(head, 0);
  out.set(app1, head.length);
  out.set(tail, head.length + app1.length);
  return out;
 }

 // Geçerli 1x1 PNG içine tEXt üstveri parçası enjekte et
 function buildPngWithTextSecret(secretText){
  const base = b64ToU8(VALID_1X1_PNG_B64);
  // IEND son 12 bayt
  const beforeIend = base.subarray(0, base.length - 12);
  const iend = base.subarray(base.length - 12);
  const dataBytes = new Uint8Array(secretText.length);
  for(let i = 0; i < secretText.length; i++) dataBytes[i] = secretText.charCodeAt(i);
  const chunk = new Uint8Array(12 + dataBytes.length);
  const len = dataBytes.length;
  chunk[0] = (len >>> 24) & 0xff; chunk[1] = (len >>> 16) & 0xff; chunk[2] = (len >>> 8) & 0xff; chunk[3] = len & 0xff;
  // "tEXt"
  chunk[4] = 0x74; chunk[5] = 0x45; chunk[6] = 0x58; chunk[7] = 0x74;
  chunk.set(dataBytes, 8);
  // CRC dummy (sadece yapı kontrolü için)
  const out = new Uint8Array(beforeIend.length + chunk.length + iend.length);
  out.set(beforeIend, 0);
  out.set(chunk, beforeIend.length);
  out.set(iend, beforeIend.length + chunk.length);
  return out;
 }

 function mockJsonResponse(status, objOrText){
  const text = typeof objOrText === 'string' ? objOrText : JSON.stringify(objOrText);
  return {
   ok: status >= 200 && status < 300,
   status,
   text: async () => text,
   json: async () => JSON.parse(text)
  };
 }

 check(!!AI && typeof AI.analyzeImage === 'function', 'window.TALAS.final.ai modülü yüklü');
 check(!!S && typeof S.createProject === 'function', 'window.TALAS.final.sozlesme modülü yüklü');
 if(!AI || !S){
  return { ok: false, passed, failed, total: passed + failed, results };
 }

 const validPngBytes = b64ToU8(VALID_1X1_PNG_B64);

 // 1) DOSYA ADI DEĞİŞMEZLİĞİ (kanepe.jpg vs masa_123.jpg vs IMG_999.png)
 {
  const sentBodies = [];
  const mockFetch = async (_url, init) => {
   sentBodies.push(init.body);
   return mockJsonResponse(200, makeValidMockVisionBody());
  };
  const makeInput = (name) => (typeof File === 'function'
   ? new File([validPngBytes], name, { type: 'image/png' })
   : { bytes: validPngBytes, mimeType: 'image/png', fileName: name });

  const opts = {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   provider: 'gemini',
   fetchImpl: mockFetch,
   isOnline: true
  };
  const r1 = await AI.analyzeImage(makeInput('kanepe.jpg'), opts);
  const r2 = await AI.analyzeImage(makeInput('masa_123.jpg'), opts);
  const r3 = await AI.analyzeImage(makeInput('IMG_999.png'), opts);

  check(r1.ok && r2.ok && r3.ok && r1.liveApi === true && r1.demo === false, 'Dosya adı değişmezliği: üç çağrı da geçerli canlı yanıt döndü');
  check(r1.contentHash === r2.contentHash && r2.contentHash === r3.contentHash && r1.contentHash.length === 64, 'Dosya adı değişmezliği: aynı baytlar farklı adlarda birebir aynı SHA-256 parmak izini üretti');
  check(sentBodies.length === 3 && sentBodies[0] === sentBodies[1] && sentBodies[1] === sentBodies[2], 'Dosya adı değişmezliği: dışarı giden HTTP gövdesi birebir özdeş');
  check(!/kanepe|masa_123|IMG_999/i.test(sentBodies.join(' ')), 'Dosya adı değişmezliği: hiçbir dosya adı dışarı giden istekte yer almadı');
 }

 // 2) MIME VE BOYUT REDDİ
 {
  let fetchCalled = 0;
  const spyFetch = async () => { fetchCalled++; return mockJsonResponse(200, makeValidMockVisionBody()); };
  const baseOpts = { endpoint: 'http://127.0.0.1:8787/api/vision/analyze', userConsent: true, fetchImpl: spyFetch, isOnline: true };

  const pdfRes = await AI.analyzeImage({ bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x0a, 0x0a, 0x0a]), mimeType: 'application/pdf' }, baseOpts);
  const svgRes = await AI.analyzeImage({ bytes: new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0x3e, 0x3c, 0x2f, 0x73, 0x76, 0x67, 0x3e, 0x20]), mimeType: 'image/svg+xml' }, baseOpts);
  const spoofRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/jpeg' }, baseOpts);

  // 4 MB + 100 bayt sınır aşımı (gerçek büyük buffer üretmeden maxBytes test + 4MB+ test)
  const bigBytes = new Uint8Array(AI.DEFAULT_MAX_BYTES + 128);
  bigBytes.set(validPngBytes.subarray(0, 12), 0);
  const bigRes = await AI.analyzeImage({ bytes: bigBytes, mimeType: 'image/png' }, baseOpts);

  check(!pdfRes.ok && pdfRes.code === 'UNSUPPORTED_MIME', 'MIME reddi: application/pdf reddedildi');
  check(!svgRes.ok && svgRes.code === 'UNSUPPORTED_MIME', 'MIME reddi: image/svg+xml reddedildi');
  check(!spoofRes.ok && spoofRes.code === 'MIME_MAGIC_MISMATCH', 'MIME sahteciliği: JPEG kılığındaki PNG baytları reddedildi');
  check(!bigRes.ok && bigRes.code === 'FILE_TOO_LARGE', 'Boyut reddi: 4 MB üstü görsel reddedildi');
  check(fetchCalled === 0, 'MIME/boyut reddi: ağ çağrısı hiç yapılmadı');
 }

 // 3) EXIF / GPS ÜSTVERİ TEMİZLİĞİ
 {
  const secretGps = 'GPS_SECRET_41.0082N_28.9784E';
  const jpegWithExif = buildJpegWithExifSecret(secretGps);
  check(u8ToAscii(jpegWithExif).indexOf(secretGps) !== -1, 'Üstveri testi hazırlık: ham JPEG içinde GPS/EXIF dizgesi mevcut');
  const strippedJpeg = await AI.stripImageMetadata({ bytes: jpegWithExif, mimeType: 'image/jpeg' });
  check(strippedJpeg.metadataStripped === true && u8ToAscii(strippedJpeg.bytes).indexOf(secretGps) === -1, 'Üstveri temizliği: JPEG APP1 EXIF/GPS verisi tamamen silindi');

  const secretPng = 'CameraSerial=SECRET_999';
  const pngWithText = buildPngWithTextSecret(secretPng);
  check(u8ToAscii(pngWithText).indexOf(secretPng) !== -1, 'Üstveri testi hazırlık: ham PNG içinde tEXt dizgesi mevcut');
  const strippedPng = await AI.stripImageMetadata({ bytes: pngWithText, mimeType: 'image/png' });
  check(strippedPng.metadataStripped === true && u8ToAscii(strippedPng.bytes).indexOf(secretPng) === -1, 'Üstveri temizliği: PNG tEXt üstverisi tamamen silindi');

  if(typeof document !== 'undefined' && typeof document.createElement === 'function'){
   const cv = document.createElement('canvas');
   cv.width = 8; cv.height = 8;
   const ctx = cv.getContext && cv.getContext('2d');
   if(ctx){ ctx.fillStyle = '#446655'; ctx.fillRect(0, 0, 8, 8); }
   const strippedCv = await AI.stripImageMetadata(cv);
   check(strippedCv.metadataStripped === true && strippedCv.method === 'canvas' && strippedCv.width === 8, 'Üstveri temizliği: Canvas girdisi yeniden kodlandı');
  }else{
   check(true, 'Üstveri temizliği: DOM dışı ortamda bayt temizleyici doğrulandı');
  }
 }

 // 4) EKSİK ONAY REDDİ, BİLGİLENDİRME VE MALİYET TAVANI
 {
  let fetchCalled = 0;
  const spyFetch = async () => { fetchCalled++; return mockJsonResponse(200, makeValidMockVisionBody()); };

  const discNoConsent = AI.buildDisclosure({ mimeType: 'image/png', byteLength: 2048, width: 800, height: 600, metadataStripped: true }, {
   provider: 'gemini',
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   estimatedCostUsd: 0.01,
   maxCostUsd: 0.05,
   userConsent: false
  });
  check(discNoConsent.requiresConsent === true && discNoConsent.canProceed === false && discNoConsent.filenameExcluded === true && discNoConsent.summaryText.indexOf('800×600') !== -1, 'Ön bilgilendirme: boyut, maliyet, dosya adı hariç tutma ve onay gereksinimi üretildi');

  const noConsentRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: false,
   fetchImpl: spyFetch,
   isOnline: true
  });
  check(!noConsentRes.ok && noConsentRes.code === 'CONSENT_REQUIRED' && !!noConsentRes.disclosure && noConsentRes.liveApi === false, 'Onay reddi: userConsent=false iken dış gönderim engellendi');

  const costRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   estimatedCostUsd: 0.25,
   maxCostUsd: 0.05,
   fetchImpl: spyFetch,
   isOnline: true
  });
  check(!costRes.ok && costRes.code === 'COST_CEILING_EXCEEDED' && costRes.liveApi === false, 'Maliyet tavanı: üst sınırı aşan istek reddedildi');
  check(fetchCalled === 0, 'Onay/maliyet reddi: sıfır ağ çağrısı yapıldı');
 }

 // 5) BOZUK / ENJEKSİYON / ÇELİŞKİLİ YANIT REDDİ
 {
  const corruptRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   fetchImpl: async () => mockJsonResponse(200, '{bozuk json,,,')
  });
  check(!corruptRes.ok && corruptRes.code === 'CORRUPT_JSON' && corruptRes.liveApi === false && corruptRes.fallback.mode === 'manual_or_example', 'Bozuk JSON reddi ve temiz yedek');

  const xssBody = makeValidMockVisionBody({
   furnitureFamily: '<script>window.__p01_pwned=1</script>raf'
  });
  const xssVal = AI.validateVisionResponse(xssBody);
  check(!xssVal.ok && !window.__p01_pwned, 'Güvenlik: <script> enjeksiyonlu yanıt reddedildi ve yürütülmedi');

  const jsUrlVal = AI.validateVisionResponse(makeValidMockVisionBody({
   evidence: [{ id: 'ev-x', bbox: [0, 0, 1, 1], rawText: 'javascript:alert(1)' }]
  }));
  check(!jsUrlVal.ok, 'Güvenlik: javascript: enjeksiyonu reddedildi');

  const protoVal = AI.validateVisionResponse('{"__proto__":{"polluted":true},"furnitureFamily":"raf","partCandidates":[],"orientations":[],"materialCandidates":[],"uncertainJoints":[],"missingQuestions":[],"evidence":[],"provider":"p","modelVersion":"m","demo":false}');
  check(!protoVal.ok, 'Güvenlik: __proto__ anahtarlı yanıt reddedildi');

  const fakeLiveVal = AI.validateVisionResponse(makeValidMockVisionBody({ demo: true, liveApi: true }));
  check(!fakeLiveVal.ok, 'Dürüst etiket: demo=true + liveApi=true çelişkisi reddedildi');

  const missingFieldsRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   fetchImpl: async () => mockJsonResponse(200, { furnitureFamily: 'raf', demo: false })
  });
  check(!missingFieldsRes.ok && missingFieldsRes.code === 'INVALID_RESPONSE' && missingFieldsRes.liveApi === false, 'Eksik şema alanlı yanıt reddedildi');
 }

 // 6) EKSİK API ANAHTARI YEDEĞİ (HTTP 501 / 401)
 {
  const res501 = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   fetchImpl: async () => mockJsonResponse(501, { ok: false, code: 'API_KEY_MISSING', demo: false, liveApi: false })
  });
  const res401 = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   fetchImpl: async () => mockJsonResponse(401, { ok: false, code: 'API_KEY_INVALID', demo: false, liveApi: false })
  });
  check(!res501.ok && res501.code === 'API_KEY_MISSING' && res501.liveApi === false && res501.fallback.mode === 'manual_or_example' && res501.fallback.canManualMark === true, 'Eksik API anahtarı (501): manuel/örnek yedeğine düştü');
  check(!res401.ok && res401.code === 'API_KEY_MISSING' && res401.liveApi === false, 'Geçersiz API anahtarı (401): manuel/örnek yedeğine düştü');
  const allExamplesHonest = res501.fallback.savedExamples.length > 0 && res501.fallback.savedExamples.every(ex => ex.demo === true && ex.liveApi === false);
  check(allExamplesHonest, 'Sıfır sahte canlı API: tüm kayıtlı örnekler demo=true, liveApi=false etiketli');
 }

 // 7) AĞ HATASI VE ÇEVRİMDIŞI YEDEK
 {
  const netRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   fetchImpl: async () => { throw new TypeError('Failed to fetch'); }
  });
  check(!netRes.ok && netRes.code === 'NETWORK_ERROR' && netRes.liveApi === false && netRes.fallback.mode === 'manual_or_example' && netRes.fallback.canManualMark === true, 'Ağ hatası: temiz yedek döndü');

  let offlineFetchCalls = 0;
  const offRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: false,
   fetchImpl: async () => { offlineFetchCalls++; return mockJsonResponse(200, makeValidMockVisionBody()); }
  });
  check(!offRes.ok && offRes.code === 'OFFLINE' && offlineFetchCalls === 0 && offRes.liveApi === false && offRes.fallback.mode === 'manual_or_example', 'Çevrimdışı mod: ağa çıkılmadan manuel/örnek yedeği döndü');
 }

 // 8) İPTAL (ABORT) VE ZAMAN AŞIMI (TIMEOUT)
 {
  const preAborted = new AbortController();
  preAborted.abort();
  let abortedCalls = 0;
  const ab1 = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   signal: preAborted.signal,
   fetchImpl: async () => { abortedCalls++; return mockJsonResponse(200, makeValidMockVisionBody()); }
  });
  check(!ab1.ok && ab1.code === 'ABORTED' && ab1.aborted === true && abortedCalls === 0, 'İptal (önceden abort): istek başlatılmadan iptal edildi');

  const liveAbort = new AbortController();
  const ab2Promise = AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   timeoutMs: 5000,
   signal: liveAbort.signal,
   fetchImpl: (_u, init) => new Promise((_res, rej) => {
    init.signal.addEventListener('abort', () => {
     const e = new Error('Aborted'); e.name = 'AbortError'; rej(e);
    });
   })
  });
  setTimeout(() => liveAbort.abort(), 15);
  const ab2 = await ab2Promise;
  check(!ab2.ok && ab2.code === 'ABORTED' && ab2.aborted === true && ab2.liveApi === false, 'İptal (uçuş sırasında abort): temiz sonlandırıldı');

  const toRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   timeoutMs: 35,
   fetchImpl: (_u, init) => new Promise((_res, rej) => {
    init.signal.addEventListener('abort', () => {
     const e = new Error('Timeout'); e.name = 'AbortError'; rej(e);
    });
   })
  });
  check(!toRes.ok && toRes.code === 'TIMEOUT' && toRes.timedOut === true && toRes.liveApi === false, 'Zaman aşımı: timeoutMs sonunda TIMEOUT ve yedek döndü');
 }

 // 9) SIFIR SAHTE CANLI API ETİKETLEMESİ VE toProjectPatch SÖZLEŞME UYUMU
 {
  const demoAsLiveRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   fetchImpl: async () => mockJsonResponse(200, makeValidMockVisionBody({ demo: true }))
  });
  check(!demoAsLiveRes.ok && demoAsLiveRes.code === 'DEMO_RESPONSE_REJECTED_AS_LIVE' && demoAsLiveRes.liveApi === false, 'Sıfır sahte canlı API: demo=true yanıtı canlı sonuç sayılmadı');

  const liveRes = await AI.analyzeImage({ bytes: validPngBytes, mimeType: 'image/png' }, {
   endpoint: 'http://127.0.0.1:8787/api/vision/analyze',
   userConsent: true,
   isOnline: true,
   fetchImpl: async () => mockJsonResponse(200, makeValidMockVisionBody({ demo: false }))
  });
  const patch = AI.toProjectPatch(liveRes);
  check(patch.ok === true && patch.evidence.length > 0 && patch.evidence[0].kind === 'gorsel_ai' && patch.evidence[0].demo === false, 'toProjectPatch: gorsel_ai kanıtı üretildi');
  check(patch.measurements.dis_en.source === 'bilinmiyor' && patch.measurements.dis_en.valueMm === null, 'toProjectPatch: ölçeksiz fotoğrafta dis_en bilinmiyor/null kaldı (mm uydurulmadı)');
  check(patch.measurements.raf_sayisi_adayi.source === 'varsayim' && patch.measurements.raf_sayisi_adayi.valueMm === 4, 'toProjectPatch: etiketli aday yalnız varsayim kaynağıyla eklendi');
  check(patch.missingQuestions.length >= 2, 'toProjectPatch: eksik ölçü soruları korundu');

  // Kullanıcı ölçüsünü ezmeme koruması
  const existingProject = S.createProject({
   title: 'Kullanıcı Projesi',
   measurements: {
    dis_en: S.createMeasurement({ id: 'dis_en', label: 'Dış genişlik', valueMm: 820, source: 'kullanici' })
   }
  });
  const merged = patch.apply(existingProject);
  check(merged.measurements.dis_en.valueMm === 820 && merged.measurements.dis_en.source === 'kullanici', 'toProjectPatch.apply: mevcut kullanıcı ölçüsü korunarak ezilmedi');
 }

 return {
  ok: failed === 0,
  passed,
  failed,
  total: passed + failed,
  results
 };
};
