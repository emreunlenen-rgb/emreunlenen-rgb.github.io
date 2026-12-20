window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 01 · Gerçek Görsel Analiz İstemcisi, EXIF Temizleyici,
// Açık Onay Bildirimi, Katı Şema Doğrulayıcı ve Güvenli Yedek Akışı
// GÜVENLİK: API anahtarı barındırmaz; dosya adını analiz girdisine katmaz;
// yedek/örnek yanıtları asla canlı API yanıtı gibi etiketlemez.
window.TALAS.final.ai = (function(){
 const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
 const DEFAULT_MAX_BYTES = 4 * 1024 * 1024; // 4 MB
 const DEFAULT_TIMEOUT_MS = 20000;
 const DEFAULT_MAX_COST_USD = 0.05;
 const DEFAULT_ESTIMATED_COST_USD = 0.01;

 const FORBIDDEN_KEYS = { '__proto__': true, 'constructor': true, 'prototype': true };
 const UNSAFE_PATTERN = /<\s*script\b|javascript\s*:|on[a-z]+\s*=|\beval\s*\(|\bnew\s+Function\s*\(/i;

 // Onaylanmış kullanıcı ölçülerini yalnız güvenli sayısal alan+birim olarak süzgeçler (serbest metin / dosya adı almaz)
 function sanitizeApprovedMeasurements(list){
  if(!Array.isArray(list)) return [];
  const ALLOWED_UNITS = { mm: true, cm: true, m: true, 'in': true };
  const out = [];
  for(let i = 0; i < Math.min(list.length, 24); i++){
   const m = list[i];
   if(!m || typeof m !== 'object') continue;
   const field = typeof m.field === 'string' ? m.field.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 48) : '';
   const val = Number(m.valueMm);
   const unit = typeof m.unit === 'string' && ALLOWED_UNITS[m.unit.trim().toLowerCase()] ? m.unit.trim().toLowerCase() : 'mm';
   if(!field || !Number.isFinite(val) || val <= 0 || val > 20000) continue;
   out.push({ field, valueMm: Number(val.toFixed(2)), unit });
  }
  return out;
 }

 // Canlı GitHub Pages / HTTPS sitesinde 127.0.0.1:8787'ye otomatik bağlanmaz!
 function detectSafeEndpoint(explicitEndpoint){
  if(typeof explicitEndpoint === 'string' && explicitEndpoint.trim()) return explicitEndpoint.trim();
  if(typeof window !== 'undefined' && typeof window.TALAS_VISION_ENDPOINT === 'string' && window.TALAS_VISION_ENDPOINT.trim()){
   return window.TALAS_VISION_ENDPOINT.trim();
  }
  return '';
 }

 function getContract(){
  return (window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme) || null;
 }

 function getExamplesModule(){
  return (window.TALAS && window.TALAS.final && window.TALAS.final.ornekler) || null;
 }

 function clampBbox(bbox){
  const S = getContract();
  if(S && typeof S.clampBbox === 'function') return S.clampBbox(bbox);
  if(!Array.isArray(bbox) || bbox.length !== 4) return [0, 0, 1, 1];
  const x = Math.max(0, Math.min(1, Number(bbox[0]) || 0));
  const y = Math.max(0, Math.min(1, Number(bbox[1]) || 0));
  const w = Math.max(0, Math.min(1 - x, Number(bbox[2]) || 0));
  const h = Math.max(0, Math.min(1 - y, Number(bbox[3]) || 0));
  return [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(w.toFixed(4)), Number(h.toFixed(4))];
 }

 function formatBytes(n){
  const bytes = Math.max(0, Number(n) || 0);
  if(bytes < 1024) return bytes + ' B';
  if(bytes < 1024 * 1024) return (bytes / 1024).toFixed(1).replace('.', ',') + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2).replace('.', ',') + ' MB';
 }

 // Saf JS SHA-256 (file:// dahil tüm ortamlarda deterministik içerik parmak izi üretir)
 const SHA256_K = [
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
 ];

 function sha256Hex(bytes){
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  const len = data.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const paddedLen = ((len + 9 + 63) & ~63);
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, bitLenHi, false);
  dv.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for(let off = 0; off < paddedLen; off += 64){
   for(let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
   for(let i = 16; i < 64; i++){
    const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
    const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
   }
   let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
   for(let i = 0; i < 64; i++){
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const ch = (e & f) ^ ((~e) & g);
    const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (S0 + maj) >>> 0;
    h = g; g = f; f = e; e = (d + t1) >>> 0;
    d = c; c = b; b = a; a = (t1 + t2) >>> 0;
   }
   h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
   h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map(x => x.toString(16).padStart(8, '0')).join('');
 }

 function bytesToBase64(bytes){
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  let bin = '';
  const chunkSize = 0x8000;
  for(let i = 0; i < arr.length; i += chunkSize){
   bin += String.fromCharCode.apply(null, arr.subarray(i, Math.min(i + chunkSize, arr.length)));
  }
  return btoa(bin);
 }

 function base64ToBytes(b64){
  const bin = atob(String(b64 || '').replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
 }

 function parseDataUrl(dataUrl){
  const m = /^data:([a-z0-9/+.-]+);base64,([a-z0-9+/=\s]+)$/i.exec(String(dataUrl || '').trim());
  if(!m) return null;
  try{
   const mimeType = m[1].toLowerCase();
   const bytes = base64ToBytes(m[2]);
   return { mimeType, bytes, dataUrl: 'data:' + mimeType + ';base64,' + m[2].replace(/\s+/g, '') };
  }catch(_){
   return null;
  }
 }

 function detectMimeFromBytes(bytes){
  if(!bytes || bytes.length < 12) return null;
  if(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if(bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
     bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
  if(bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
     bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return null;
 }

 // Bayt düzeyinde JPEG EXIF/APP1..APP15/COM ve PNG eXIf/tEXt/zTXt/iTXt/tIME temizleyici
 function stripBinaryMetadata(bytes, mimeType){
  const src = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  if(mimeType === 'image/jpeg' && src.length >= 4 && src[0] === 0xff && src[1] === 0xd8){
   const parts = [src.subarray(0, 2)]; // SOI
   let pos = 2;
   let removed = false;
   while(pos + 1 < src.length){
    if(src[pos] !== 0xff){
     parts.push(src.subarray(pos));
     break;
    }
    const marker = src[pos + 1];
    // SOS (0xDA) veya EOI (0xD9): kalan tarama verisini aynen koru
    if(marker === 0xda || marker === 0xd9){
     parts.push(src.subarray(pos));
     break;
    }
    // RST0..RST7 veya TEM (uzunluk alanı yok)
    if((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01){
     parts.push(src.subarray(pos, pos + 2));
     pos += 2;
     continue;
    }
    if(pos + 3 >= src.length){
     parts.push(src.subarray(pos));
     break;
    }
    const segLen = (src[pos + 2] << 8) | src[pos + 3];
    const segEnd = Math.min(src.length, pos + 2 + segLen);
    // APP1..APP15 (0xE1..0xEF: EXIF, GPS, XMP, IPTC, ICC) ve COM (0xFE) tamamen atılır
    const isMeta = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if(isMeta){
     removed = true;
    }else{
     parts.push(src.subarray(pos, segEnd));
    }
    pos = segEnd;
   }
   let total = 0;
   for(let i = 0; i < parts.length; i++) total += parts[i].length;
   const out = new Uint8Array(total);
   let offset = 0;
   for(let i = 0; i < parts.length; i++){ out.set(parts[i], offset); offset += parts[i].length; }
   return { bytes: out, removed };
  }

  if(mimeType === 'image/png' && src.length >= 8 && detectMimeFromBytes(src) === 'image/png'){
   const dropTypes = { 'eXIf': true, 'tEXt': true, 'zTXt': true, 'iTXt': true, 'tIME': true };
   const parts = [src.subarray(0, 8)];
   let pos = 8;
   let removed = false;
   while(pos + 12 <= src.length){
    const len = ((src[pos] << 24) | (src[pos + 1] << 16) | (src[pos + 2] << 8) | src[pos + 3]) >>> 0;
    const type = String.fromCharCode(src[pos + 4], src[pos + 5], src[pos + 6], src[pos + 7]);
    const chunkEnd = pos + 12 + len;
    if(chunkEnd > src.length){
     parts.push(src.subarray(pos));
     break;
    }
    if(dropTypes[type]){
     removed = true;
    }else{
     parts.push(src.subarray(pos, chunkEnd));
    }
    pos = chunkEnd;
   }
   let total = 0;
   for(let i = 0; i < parts.length; i++) total += parts[i].length;
   const out = new Uint8Array(total);
   let offset = 0;
   for(let i = 0; i < parts.length; i++){ out.set(parts[i], offset); offset += parts[i].length; }
   return { bytes: out, removed };
  }

  return { bytes: src, removed: false };
 }

 async function normalizeInput(input){
  if(!input) return { ok: false, code: 'MISSING_IMAGE', error: 'Görsel girdisi boş.' };

  // HTMLCanvasElement veya benzeri canvas nesnesi
  if(typeof input === 'object' && typeof input.toDataURL === 'function' && typeof input.getContext === 'function'){
   const mimeType = 'image/png';
   const dataUrl = input.toDataURL(mimeType);
   const parsed = parseDataUrl(dataUrl);
   if(!parsed) return { ok: false, code: 'INVALID_IMAGE', error: 'Canvas dışa aktarılamadı.' };
   return {
    ok: true,
    isCanvas: true,
    canvas: input,
    mimeType: parsed.mimeType,
    bytes: parsed.bytes,
    dataUrl: parsed.dataUrl,
    width: Number(input.width) || null,
    height: Number(input.height) || null
   };
  }

  // Data URL dizesi
  if(typeof input === 'string'){
   const parsed = parseDataUrl(input);
   if(!parsed) return { ok: false, code: 'INVALID_IMAGE', error: 'Geçersiz data URL görsel verisi.' };
   return {
    ok: true,
    mimeType: parsed.mimeType,
    bytes: parsed.bytes,
    dataUrl: parsed.dataUrl,
    width: null,
    height: null
   };
  }

  // Blob veya File (DİKKAT: file.name bilinçli olarak HİÇ OKUNMAZ!)
  if(typeof Blob !== 'undefined' && input instanceof Blob){
   const ab = typeof input.arrayBuffer === 'function'
    ? await input.arrayBuffer()
    : await new Promise((resolve, reject) => {
       const r = new FileReader();
       r.onload = () => resolve(r.result);
       r.onerror = () => reject(new Error('Dosya okunamadı'));
       r.readAsArrayBuffer(input);
      });
   const bytes = new Uint8Array(ab);
   const declaredMime = String(input.type || '').trim().toLowerCase();
   const detectedMime = detectMimeFromBytes(bytes);
   const mimeType = declaredMime || detectedMime || '';
   return {
    ok: true,
    mimeType,
    detectedMime,
    bytes,
    dataUrl: mimeType ? ('data:' + mimeType + ';base64,' + bytesToBase64(bytes)) : '',
    width: null,
    height: null
   };
  }

  // Düz nesne girdisi: { dataUrl?, bytes?, mimeType?, width?, height? }
  // fileName veya name alanı kasıtlı olarak YOK SAYILIR!
  if(typeof input === 'object'){
   if(typeof input.dataUrl === 'string'){
    const parsed = parseDataUrl(input.dataUrl);
    if(!parsed) return { ok: false, code: 'INVALID_IMAGE', error: 'Geçersiz data URL görsel verisi.' };
    const declaredMime = typeof input.mimeType === 'string' && input.mimeType.trim()
     ? input.mimeType.trim().toLowerCase()
     : parsed.mimeType;
    return {
     ok: true,
     mimeType: declaredMime,
     detectedMime: detectMimeFromBytes(parsed.bytes),
     bytes: parsed.bytes,
     dataUrl: parsed.dataUrl,
     width: Number(input.width) || null,
     height: Number(input.height) || null
    };
   }
   if(input.bytes instanceof Uint8Array || input.bytes instanceof ArrayBuffer || Array.isArray(input.bytes)){
    const bytes = input.bytes instanceof Uint8Array ? input.bytes : new Uint8Array(input.bytes);
    const detectedMime = detectMimeFromBytes(bytes);
    const mimeType = typeof input.mimeType === 'string' && input.mimeType.trim()
     ? input.mimeType.trim().toLowerCase()
     : (detectedMime || '');
    return {
     ok: true,
     mimeType,
     detectedMime,
     bytes,
     dataUrl: mimeType ? ('data:' + mimeType + ';base64,' + bytesToBase64(bytes)) : '',
     width: Number(input.width) || null,
     height: Number(input.height) || null
    };
   }
  }

  return { ok: false, code: 'INVALID_IMAGE', error: 'Desteklenmeyen görsel girdi türü.' };
 }

 // 1) EXIF/GPS üstveri temizleyici (DOM Canvas yeniden kodlama + bayt düzeyinde yedek)
 async function stripImageMetadata(imageDataUrlOrCanvas, opts){
  const o = opts || {};
  const norm = await normalizeInput(imageDataUrlOrCanvas);
  if(!norm.ok) throw new Error(norm.error || 'Görsel okunamadı.');

  const targetMime = ALLOWED_MIME_TYPES.includes(o.mimeType)
   ? o.mimeType
   : (ALLOWED_MIME_TYPES.includes(norm.mimeType) ? norm.mimeType : 'image/jpeg');
  const quality = typeof o.quality === 'number' ? Math.max(0.4, Math.min(0.98, o.quality)) : 0.9;

  // Zaten canvas ise doğrudan yeniden kodla (EXIF içermez)
  if(norm.isCanvas && norm.canvas){
   const outUrl = norm.canvas.toDataURL(targetMime, quality);
   const parsed = parseDataUrl(outUrl);
   return {
    dataUrl: parsed.dataUrl,
    mimeType: parsed.mimeType,
    bytes: parsed.bytes,
    byteLength: parsed.bytes.length,
    width: Number(norm.canvas.width) || null,
    height: Number(norm.canvas.height) || null,
    metadataStripped: true,
    method: 'canvas'
   };
  }

  // DOM canvas ve Image mevcutsa pikselden yeniden kodlayarak tüm EXIF/GPS/XMP verilerini yok et
  const canUseDomCanvas = typeof document !== 'undefined' &&
   typeof document.createElement === 'function' &&
   typeof Image !== 'undefined' &&
   o.forceBinaryFallback !== true;

  if(canUseDomCanvas && norm.dataUrl){
   try{
    const loaded = await new Promise((resolve, reject) => {
     const img = new Image();
     img.onload = () => resolve(img);
     img.onerror = () => reject(new Error('Image decode error'));
     img.src = norm.dataUrl;
    });
    const maxDim = Math.max(64, Number(o.maxDimension) || 2048);
    let w = loaded.naturalWidth || loaded.width || 1;
    let h = loaded.naturalHeight || loaded.height || 1;
    if(w > maxDim || h > maxDim){
     const scale = maxDim / Math.max(w, h);
     w = Math.max(1, Math.round(w * scale));
     h = Math.max(1, Math.round(h * scale));
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext && canvas.getContext('2d');
    if(ctx){
     ctx.drawImage(loaded, 0, 0, w, h);
     const outUrl = canvas.toDataURL(targetMime, quality);
     const parsed = parseDataUrl(outUrl);
     if(parsed && parsed.bytes.length > 0){
      return {
       dataUrl: parsed.dataUrl,
       mimeType: parsed.mimeType,
       bytes: parsed.bytes,
       byteLength: parsed.bytes.length,
       width: w,
       height: h,
       metadataStripped: true,
       method: 'canvas'
      };
     }
    }
   }catch(_){
    // Sentetik/kısmi bayt veya başsız ortamda bayt düzeyinde EXIF/PNG temizleyiciye düş
   }
  }

  // Bayt düzeyinde EXIF/APP1/COM/eXIf/tEXt temizleyici
  const stripped = stripBinaryMetadata(norm.bytes, norm.mimeType);
  const outUrl = 'data:' + norm.mimeType + ';base64,' + bytesToBase64(stripped.bytes);
  return {
   dataUrl: outUrl,
   mimeType: norm.mimeType,
   bytes: stripped.bytes,
   byteLength: stripped.bytes.length,
   width: norm.width,
   height: norm.height,
   metadataStripped: true,
   removedMetadataSegments: stripped.removed,
   method: 'binary_strip'
  };
 }

 // 2) Gönderim öncesi açık kullanıcı bilgilendirmesi ve onay kontrolü
 function buildDisclosure(fileInfo, cfg){
  const info = fileInfo || {};
  const c = cfg || {};
  const mimeType = String(info.mimeType || '').trim().toLowerCase();
  const byteLength = Number(info.byteLength !== undefined ? info.byteLength : (info.bytes ? info.bytes.length : 0)) || 0;
  const maxBytes = Math.max(1024, Number(c.maxBytes) || DEFAULT_MAX_BYTES);
  const maxCostUsd = Number.isFinite(Number(c.maxCostUsd)) ? Math.max(0, Number(c.maxCostUsd)) : DEFAULT_MAX_COST_USD;
  const estimatedCostUsd = Number.isFinite(Number(c.estimatedCostUsd)) ? Math.max(0, Number(c.estimatedCostUsd)) : DEFAULT_ESTIMATED_COST_USD;
  const provider = String(c.provider || 'yapılandırılmış yerel proxy').trim();
  const endpoint = String(c.endpoint || '').trim();
  const userConsent = c.userConsent === true;
  const mimeValid = ALLOWED_MIME_TYPES.includes(mimeType);
  const sizeValid = byteLength > 0 && byteLength <= maxBytes;
  const withinCostCeiling = estimatedCostUsd <= maxCostUsd;
  const width = Number(info.width) || null;
  const height = Number(info.height) || null;
  const dimsText = (width && height) ? (width + '×' + height + ' px') : 'boyut bilgisi yok';

  const summaryText =
   'Bu görsel (' + (mimeType || 'bilinmiyor') + ', ' + dimsText + ', ' + formatBytes(byteLength) +
   ') EXIF/GPS üstverisi ve dosya adı çıkarılmış olarak yerel proxy üzerinden "' + provider +
   '" görsel analiz hizmetine gönderilecektir. Tahmini maliyet: ~$' + estimatedCostUsd.toFixed(3) +
   ' (tavan: $' + maxCostUsd.toFixed(2) + '). Ölçeksiz fotoğraftan kesin mm üretilmez. Gönderim için açık onayınız gereklidir.';

  return {
   requiresConsent: true,
   userConsent,
   willLeaveDevice: true,
   filenameExcluded: true,
   metadataStripped: info.metadataStripped !== false,
   provider,
   endpoint,
   image: {
    mimeType,
    byteLength,
    sizeHuman: formatBytes(byteLength),
    width,
    height
   },
   limits: {
    maxBytes,
    maxBytesHuman: formatBytes(maxBytes),
    estimatedCostUsd,
    maxCostUsd,
    withinCostCeiling
   },
   checks: {
    mimeValid,
    sizeValid,
    withinCostCeiling,
    hasEndpoint: Boolean(endpoint),
    userConsent
   },
   canProceed: Boolean(userConsent && mimeValid && sizeValid && withinCostCeiling && endpoint),
   summaryText
  };
 }

 function hasForbiddenKeys(obj, depth){
  if(!obj || typeof obj !== 'object' || (depth || 0) > 8) return false;
  const keys = Object.keys(obj);
  for(let i = 0; i < keys.length; i++){
   if(FORBIDDEN_KEYS[keys[i]]) return true;
   if(hasForbiddenKeys(obj[keys[i]], (depth || 0) + 1)) return true;
  }
  return false;
 }

 function checkSafeText(raw, maxLen){
  if(typeof raw !== 'string') return { ok: false, error: 'Metin alanı bekleniyor.' };
  if(UNSAFE_PATTERN.test(raw)) return { ok: false, error: 'Güvensiz betik/enjeksiyon içeriği reddedildi.' };
  const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen || 360);
  return { ok: true, value: cleaned };
 }

 // 3) Katı görsel analiz yanıtı şema doğrulayıcısı (metin asla yürütülmez)
 function validateVisionResponse(rawJson){
  let parsed = rawJson;
  if(typeof rawJson === 'string'){
   try{
    parsed = JSON.parse(rawJson);
   }catch(_){
    return { ok: false, errors: ['Yanıt geçerli JSON biçiminde değil.'] };
   }
  }
  if(!parsed || typeof parsed !== 'object' || Array.isArray(parsed)){
   return { ok: false, errors: ['Yanıt kök düğümü JSON nesnesi olmalıdır.'] };
  }
  if(hasForbiddenKeys(parsed, 0)){
   return { ok: false, errors: ['Yanıt yasaklı prototip anahtarları içeriyor.'] };
  }

  const errors = [];

  if(typeof parsed.demo !== 'boolean'){
   errors.push('demo alanı açık boolean (true/false) olmalıdır.');
  }
  if(parsed.demo === true && parsed.liveApi === true){
   errors.push('Çelişkili etiket: demo=true olan yanıt liveApi=true olamaz.');
  }

  const famCheck = checkSafeText(parsed.furnitureFamily, 80);
  if(!famCheck.ok || !famCheck.value) errors.push('furnitureFamily geçerli bir metin olmalıdır.');

  const provCheck = checkSafeText(parsed.provider, 80);
  if(!provCheck.ok || !provCheck.value) errors.push('provider geçerli bir metin olmalıdır.');

  const modelCheck = checkSafeText(parsed.modelVersion, 100);
  if(!modelCheck.ok || !modelCheck.value) errors.push('modelVersion geçerli bir metin olmalıdır.');

  const reqArrays = ['partCandidates', 'orientations', 'materialCandidates', 'uncertainJoints', 'missingQuestions', 'evidence'];
  for(let i = 0; i < reqArrays.length; i++){
   const key = reqArrays[i];
   if(!Array.isArray(parsed[key]) || parsed[key].length > 100){
    errors.push(key + ' geçerli bir dizi olmalıdır (en çok 100 öğe).');
   }
  }
  if(errors.length) return { ok: false, errors };

  const partCandidates = [];
  for(let i = 0; i < parsed.partCandidates.length; i++){
   const p = parsed.partCandidates[i];
   if(!p || typeof p !== 'object' || Array.isArray(p)){ errors.push('partCandidates[' + i + '] nesne değil.'); continue; }
   const nCheck = checkSafeText(p.name, 120);
   if(!nCheck.ok || !nCheck.value){ errors.push('partCandidates[' + i + '].name geçersiz veya güvensiz.'); continue; }
   const noteCheck = p.note !== undefined && p.note !== null ? checkSafeText(String(p.note), 240) : { ok: true, value: '' };
   if(!noteCheck.ok){ errors.push('partCandidates[' + i + '].note güvensiz.'); continue; }
   const orientCheck = p.orientation !== undefined && p.orientation !== null ? checkSafeText(String(p.orientation), 40) : { ok: true, value: 'belirsiz' };
   if(!orientCheck.ok){ errors.push('partCandidates[' + i + '].orientation güvensiz.'); continue; }
   partCandidates.push({
    id: typeof p.id === 'string' && p.id.trim() ? p.id.trim().slice(0, 32) : ('P' + String(i + 1).padStart(2, '0')),
    name: nCheck.value,
    quantity: Number.isFinite(Number(p.quantity)) && Number(p.quantity) >= 1 ? Math.min(200, Math.round(Number(p.quantity))) : 1,
    orientation: orientCheck.value || 'belirsiz',
    confidence: typeof p.confidence === 'number' && Number.isFinite(p.confidence) ? Math.max(0, Math.min(1, p.confidence)) : null,
    bbox: clampBbox(p.bbox),
    note: noteCheck.value
   });
  }

  const orientations = [];
  for(let i = 0; i < parsed.orientations.length; i++){
   const o = parsed.orientations[i];
   const rawView = typeof o === 'string' ? o : (o && typeof o === 'object' ? o.view : '');
   const vCheck = checkSafeText(rawView, 80);
   if(!vCheck.ok || !vCheck.value){ errors.push('orientations[' + i + '] geçersiz veya güvensiz.'); continue; }
   orientations.push({
    view: vCheck.value,
    confidence: o && typeof o === 'object' && typeof o.confidence === 'number' && Number.isFinite(o.confidence)
     ? Math.max(0, Math.min(1, o.confidence)) : null
   });
  }

  const materialCandidates = [];
  for(let i = 0; i < parsed.materialCandidates.length; i++){
   const m = parsed.materialCandidates[i];
   const rawName = typeof m === 'string' ? m : (m && typeof m === 'object' ? m.name : '');
   const nCheck = checkSafeText(rawName, 100);
   if(!nCheck.ok || !nCheck.value){ errors.push('materialCandidates[' + i + '] geçersiz veya güvensiz.'); continue; }
   const noteCheck = m && typeof m === 'object' && m.note !== undefined && m.note !== null
    ? checkSafeText(String(m.note), 200) : { ok: true, value: '' };
   if(!noteCheck.ok){ errors.push('materialCandidates[' + i + '].note güvensiz.'); continue; }
   materialCandidates.push({
    name: nCheck.value,
    confidence: m && typeof m === 'object' && typeof m.confidence === 'number' && Number.isFinite(m.confidence)
     ? Math.max(0, Math.min(1, m.confidence)) : null,
    note: noteCheck.value
   });
  }

  const uncertainJoints = [];
  for(let i = 0; i < parsed.uncertainJoints.length; i++){
   const j = parsed.uncertainJoints[i];
   if(!j || typeof j !== 'object' || Array.isArray(j)){ errors.push('uncertainJoints[' + i + '] nesne değil.'); continue; }
   const tCheck = checkSafeText(j.type || 'bilinmiyor', 80);
   const rCheck = checkSafeText(j.reason || 'Gizli bağlantı fotoğrafta doğrulanamıyor.', 240);
   if(!tCheck.ok || !rCheck.ok){ errors.push('uncertainJoints[' + i + '] güvensiz.'); continue; }
   uncertainJoints.push({
    id: typeof j.id === 'string' && j.id.trim() ? j.id.trim().slice(0, 32) : ('j-ai-' + (i + 1)),
    type: tCheck.value || 'bilinmiyor',
    parts: Array.isArray(j.parts) ? j.parts.filter(x => typeof x === 'string').slice(0, 12) : [],
    reason: rCheck.value,
    verified: false
   });
  }

  const missingQuestions = [];
  for(let i = 0; i < parsed.missingQuestions.length; i++){
   const q = parsed.missingQuestions[i];
   if(!q || typeof q !== 'object' || Array.isArray(q)){ errors.push('missingQuestions[' + i + '] nesne değil.'); continue; }
   const fCheck = checkSafeText(q.field || ('soru_' + (i + 1)), 64);
   const qCheck = checkSafeText(q.question || '', 260);
   if(!fCheck.ok || !qCheck.ok || !qCheck.value){ errors.push('missingQuestions[' + i + '] geçersiz veya güvensiz.'); continue; }
   missingQuestions.push({
    id: typeof q.id === 'string' && q.id.trim() ? q.id.trim().slice(0, 32) : ('q-ai-' + (i + 1)),
    field: fCheck.value,
    question: qCheck.value,
    unit: typeof q.unit === 'string' && q.unit.trim() ? q.unit.trim().slice(0, 16) : 'mm',
    required: q.required !== false
   });
  }

  const evidence = [];
  for(let i = 0; i < parsed.evidence.length; i++){
   const ev = parsed.evidence[i];
   if(!ev || typeof ev !== 'object' || Array.isArray(ev)){ errors.push('evidence[' + i + '] nesne değil.'); continue; }
   const tCheck = checkSafeText(ev.rawText || '', 360);
   if(!tCheck.ok || !tCheck.value){ errors.push('evidence[' + i + '].rawText geçersiz veya güvensiz.'); continue; }
   evidence.push({
    id: typeof ev.id === 'string' && ev.id.trim() ? ev.id.trim().slice(0, 32) : ('ev-ai-' + (i + 1)),
    kind: 'gorsel_ai',
    page: 1,
    bbox: clampBbox(ev.bbox),
    rawText: tCheck.value,
    provider: provCheck.value,
    modelVersion: modelCheck.value,
    confidence: typeof ev.confidence === 'number' && Number.isFinite(ev.confidence) ? Math.max(0, Math.min(1, ev.confidence)) : null,
    demo: parsed.demo
   });
  }

  // İsteğe bağlı etiketli aday ölçüler (yalnız varsayım/çizim adayı olarak işlenir)
  const labeledCandidates = [];
  if(Array.isArray(parsed.labeledCandidates)){
   for(let i = 0; i < Math.min(parsed.labeledCandidates.length, 30); i++){
    const lc = parsed.labeledCandidates[i];
    if(!lc || typeof lc !== 'object') continue;
    const idCheck = checkSafeText(lc.id || ('aday_' + (i + 1)), 48);
    const lblCheck = checkSafeText(lc.label || '', 120);
    if(!idCheck.ok || !lblCheck.ok || !lblCheck.value){ errors.push('labeledCandidates[' + i + '] güvensiz.'); continue; }
    const val = lc.valueMm !== undefined && lc.valueMm !== null && Number.isFinite(Number(lc.valueMm)) ? Number(lc.valueMm) : null;
    labeledCandidates.push({
     id: idCheck.value,
     label: lblCheck.value,
     valueMm: val,
     originalUnit: typeof lc.originalUnit === 'string' ? lc.originalUnit.trim().slice(0, 16) : 'mm',
     independentlyVerified: lc.independentlyVerified === true
    });
   }
  }

  if(errors.length) return { ok: false, errors };

  return {
   ok: true,
   data: {
    furnitureFamily: famCheck.value,
    scaleKnown: parsed.scaleKnown === true,
    partCandidates,
    orientations,
    materialCandidates,
    uncertainJoints,
    missingQuestions,
    evidence,
    labeledCandidates,
    provider: provCheck.value,
    modelVersion: modelCheck.value,
    demo: parsed.demo
   }
  };
 }

 // Kayıtlı örnekleri döndürür — her biri kesinlikle demo: true, liveApi: false etiketlidir!
 function getSavedExamples(){
  const O = getExamplesModule();
  const list = [];
  if(O && typeof O.createOrnekBKitaplikFoto === 'function'){
   const b = O.createOrnekBKitaplikFoto({ isTrial: true });
   list.push({
    id: b.id,
    code: 'B',
    title: b.title,
    kind: 'kayitli_ornek',
    demo: true,
    liveApi: false,
    note: 'Eğitim örneği — canlı API yanıtı değildir.',
    createProject: () => O.createOrnekBKitaplikFoto({ isTrial: true })
   });
  }
  if(O && typeof O.createOrnekARaf === 'function'){
   const a = O.createOrnekARaf({ isTrial: true });
   list.push({
    id: a.id,
    code: 'A',
    title: a.title,
    kind: 'kayitli_ornek',
    demo: true,
    liveApi: false,
    note: 'Eğitim örneği — canlı API yanıtı değildir.',
    createProject: () => O.createOrnekARaf({ isTrial: true })
   });
  }
  if(O && typeof O.createAtolyemiKuruyorumTezgah === 'function'){
   const t = O.createAtolyemiKuruyorumTezgah({ isTrial: true });
   list.push({
    id: t.id,
    code: 'ATOLYE',
    title: t.title,
    kind: 'kayitli_ornek',
    demo: true,
    liveApi: false,
    note: 'Eğitim örneği — canlı API yanıtı değildir.',
    createProject: () => O.createAtolyemiKuruyorumTezgah({ isTrial: true })
   });
  }
  if(list.length === 0){
   list.push({
    id: 'kayitli-ornek-kitaplik',
    code: 'B',
    title: 'Örnek B · Ölçeksiz Kitaplık Fotoğrafı (Kayıtlı Eğitim Örneği)',
    kind: 'kayitli_ornek',
    demo: true,
    liveApi: false,
    note: 'Eğitim örneği — canlı API yanıtı değildir.'
   });
  }
  return list;
 }

 function buildFallback(reason, message){
  return {
   mode: 'manual_or_example',
   reason,
   message,
   canManualMark: true,
   savedExamples: getSavedExamples(),
   demo: true,
   liveApi: false
  };
 }

 async function computeContentFingerprint(input){
  if(input instanceof Uint8Array) return sha256Hex(input);
  if(input instanceof ArrayBuffer) return sha256Hex(new Uint8Array(input));
  const norm = await normalizeInput(input);
  if(!norm.ok) throw new Error(norm.error || 'Parmak izi hesaplanamadı.');
  return sha256Hex(norm.bytes);
 }

 // 4) Ana görsel analiz boru hattı (dosya adından %100 bağımsız!)
 async function analyzeImage(input, opts){
  const o = opts || {};
  const maxBytes = Math.max(1024, Number(o.maxBytes) || DEFAULT_MAX_BYTES);
  const timeoutMs = Math.max(20, Number(o.timeoutMs) || DEFAULT_TIMEOUT_MS);
  const maxCostUsd = Number.isFinite(Number(o.maxCostUsd)) ? Math.max(0, Number(o.maxCostUsd)) : DEFAULT_MAX_COST_USD;
  const estimatedCostUsd = Number.isFinite(Number(o.estimatedCostUsd)) ? Math.max(0, Number(o.estimatedCostUsd)) : DEFAULT_ESTIMATED_COST_USD;
  const endpoint = typeof o.endpoint === 'string' ? o.endpoint.trim() : '';
  const fetchImpl = typeof o.fetchImpl === 'function' ? o.fetchImpl : (typeof fetch === 'function' ? fetch : null);
  const isOnline = typeof o.isOnline === 'boolean'
   ? o.isOnline
   : (typeof navigator === 'undefined' || navigator.onLine !== false);

  const norm = await normalizeInput(input);
  if(!norm.ok){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: norm.code || 'INVALID_IMAGE',
    error: norm.error || 'Görsel okunamadı.',
    fallback: buildFallback(norm.code || 'INVALID_IMAGE', norm.error || 'Görsel okunamadı.')
   };
  }

  // MIME türü izin listesi ve bayt başlığı doğrulaması
  const mimeType = String(norm.mimeType || '').toLowerCase();
  if(!ALLOWED_MIME_TYPES.includes(mimeType)){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'UNSUPPORTED_MIME',
    error: 'Desteklenmeyen dosya türü: ' + (mimeType || 'bilinmiyor') + '. Yalnız JPEG, PNG ve WebP kabul edilir.',
    fallback: buildFallback('UNSUPPORTED_MIME', 'Yalnız JPEG, PNG veya WebP görsel yükleyebilirsiniz.')
   };
  }

  const detectedMime = detectMimeFromBytes(norm.bytes);
  if(detectedMime && detectedMime !== mimeType){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'MIME_MAGIC_MISMATCH',
    error: 'Görsel bayt içeriği bildirilen MIME türüyle uyuşmuyor.',
    fallback: buildFallback('MIME_MAGIC_MISMATCH', 'Dosya içeriği bildirilen görsel biçimiyle uyuşmuyor.')
   };
  }

  if(!norm.bytes || norm.bytes.length === 0){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'EMPTY_IMAGE',
    error: 'Görsel dosyası boş.',
    fallback: buildFallback('EMPTY_IMAGE', 'Görsel dosyası boş.')
   };
  }

  if(norm.bytes.length > maxBytes){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'FILE_TOO_LARGE',
    error: 'Görsel boyutu üst sınırı (' + formatBytes(maxBytes) + ') aşıyor.',
    fallback: buildFallback('FILE_TOO_LARGE', 'Görsel ' + formatBytes(maxBytes) + ' sınırını aşıyor; küçültüp yeniden deneyin veya manuel işaretleyin.')
   };
  }

  // Üstveri (EXIF/GPS) temizliği — dosya adından bağımsız saf piksel/bayt işleme
  const prepared = o.stripMetadata === false
   ? {
      dataUrl: norm.dataUrl,
      mimeType,
      bytes: norm.bytes,
      byteLength: norm.bytes.length,
      width: norm.width,
      height: norm.height,
      metadataStripped: false,
      method: 'skipped'
     }
   : await stripImageMetadata(norm.isCanvas ? norm.canvas : { dataUrl: norm.dataUrl, mimeType, width: norm.width, height: norm.height }, {
      mimeType,
      forceBinaryFallback: o.forceBinaryFallback === true
     });

  if(prepared.byteLength > maxBytes){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'FILE_TOO_LARGE',
    error: 'Üstveri temizliği sonrası görsel boyutu üst sınırı (' + formatBytes(maxBytes) + ') aşıyor.',
    fallback: buildFallback('FILE_TOO_LARGE', 'Görsel boyut sınırını aşıyor.')
   };
  }

  // İçerik parmak izi YALNIZCA görsel baytlarından hesaplanır (dosya adı sıfır etki!)
  const contentHash = sha256Hex(prepared.bytes);

  const disclosure = buildDisclosure(prepared, {
   provider: o.provider,
   endpoint,
   maxBytes,
   maxCostUsd,
   estimatedCostUsd,
   userConsent: o.userConsent === true
  });

  if(estimatedCostUsd > maxCostUsd){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'COST_CEILING_EXCEEDED',
    error: 'Tahmini API maliyeti ($' + estimatedCostUsd.toFixed(3) + ') belirlenen üst sınırı ($' + maxCostUsd.toFixed(2) + ') aşıyor.',
    contentHash,
    disclosure,
    fallback: buildFallback('COST_CEILING_EXCEEDED', 'Maliyet tavanı aşıldığı için dış API çağrısı yapılmadı.')
   };
  }

  if(o.userConsent !== true){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'CONSENT_REQUIRED',
    error: 'Dış görsel analiz çağrısı için açık kullanıcı onayı (userConsent: true) gereklidir.',
    contentHash,
    disclosure,
    fallback: buildFallback('CONSENT_REQUIRED', 'Açık onay verilmeden görsel cihaz dışına gönderilmez.')
   };
  }

  if(!isOnline){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'OFFLINE',
    error: 'İnternet bağlantısı yok; dış görsel analiz çağrısı yapılamadı.',
    contentHash,
    disclosure,
    fallback: buildFallback('OFFLINE', 'Çevrimdışı moddasınız. Manuel işaretleme yapabilir veya kayıtlı eğitim örneklerini inceleyebilirsiniz.')
   };
  }

  if(!endpoint || !fetchImpl){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'ENDPOINT_NOT_CONFIGURED',
    error: 'Yerel görsel analiz proxy uç noktası yapılandırılmamış.',
    contentHash,
    disclosure,
    fallback: buildFallback('ENDPOINT_NOT_CONFIGURED', 'Yerel proxy sunucusu tanımlı değil. Manuel işaretleme veya kayıtlı eğitim örneklerini kullanabilirsiniz.')
   };
  }

  if(o.signal && o.signal.aborted){
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'ABORTED',
    aborted: true,
    error: 'Görsel analiz isteği başlatılmadan iptal edildi.',
    contentHash,
    disclosure,
    fallback: buildFallback('ABORTED', 'İstek kullanıcı tarafından iptal edildi.')
   };
  }

  // AbortSignal + Timeout yönetimi
  const controller = new AbortController();
  let timedOut = false;
  let userAborted = false;
  const onExternalAbort = () => {
   userAborted = true;
   controller.abort();
  };
  if(o.signal && typeof o.signal.addEventListener === 'function'){
   o.signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => {
   timedOut = true;
   controller.abort();
  }, timeoutMs);

  // DİKKAT: Gönderilen JSON gövdesinde fileName / dosya adı ASLA yer almaz!
  // Yalnızca açık onaylı sayısal kullanıcı ölçüleri (varsa) eklenir.
  const approvedMeasurements = sanitizeApprovedMeasurements(o.approvedMeasurements);
  const requestPayload = {
   imageDataUrl: prepared.dataUrl,
   mimeType: prepared.mimeType,
   contentHash,
   userConsent: true,
   maxCostUsd,
   estimatedCostUsd
  };
  if(approvedMeasurements.length){
   requestPayload.approvedMeasurements = approvedMeasurements;
  }

  try{
   const resp = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestPayload),
    signal: controller.signal
   });
   clearTimeout(timer);
   if(o.signal && typeof o.signal.removeEventListener === 'function'){
    o.signal.removeEventListener('abort', onExternalAbort);
   }

   if(resp.status === 501 || resp.status === 401 || resp.status === 403){
    return {
     ok: false,
     liveApi: false,
     demo: false,
     code: 'API_KEY_MISSING',
     httpStatus: resp.status,
     error: 'Yerel proxy sunucusunda geçerli API anahtarı yapılandırılmamış (HTTP ' + resp.status + ').',
     contentHash,
     disclosure,
     fallback: buildFallback('API_KEY_MISSING', 'API anahtarı bulunamadı veya geçersiz. Manuel işaretleme veya kayıtlı eğitim örnekleri kullanılabilir.')
    };
   }

   if(resp.status === 402){
    return {
     ok: false,
     liveApi: false,
     demo: false,
     code: 'COST_CEILING_EXCEEDED',
     httpStatus: resp.status,
     error: 'Sunucu maliyet tavanı nedeniyle isteği reddetti.',
     contentHash,
     disclosure,
     fallback: buildFallback('COST_CEILING_EXCEEDED', 'Maliyet tavanı aşıldı.')
    };
   }

   if(!resp.ok){
    return {
     ok: false,
     liveApi: false,
     demo: false,
     code: 'HTTP_ERROR',
     httpStatus: resp.status,
     error: 'Yerel proxy HTTP ' + resp.status + ' hatası döndürdü.',
     contentHash,
     disclosure,
     fallback: buildFallback('HTTP_ERROR', 'Sunucu yanıtı alınamadı (HTTP ' + resp.status + ').')
    };
   }

   const rawText = typeof resp.text === 'function' ? await resp.text() : JSON.stringify(await resp.json());
   let parsedJson;
   try{
    parsedJson = JSON.parse(rawText);
   }catch(_){
    return {
     ok: false,
     liveApi: false,
     demo: false,
     code: 'CORRUPT_JSON',
     error: 'Sunucudan bozuk/geçersiz JSON yanıtı alındı.',
     contentHash,
     disclosure,
     fallback: buildFallback('CORRUPT_JSON', 'Sunucu yanıtı bozuk olduğundan işlenmedi; manuel işaretlemeye geçebilirsiniz.')
    };
   }

   // Sahte canlı yanıt engeli: sunucu demo:true döndürdüyse asla liveApi:true kabul edilmez!
   if(parsedJson && parsedJson.demo === true){
    return {
     ok: false,
     liveApi: false,
     demo: true,
     code: 'DEMO_RESPONSE_REJECTED_AS_LIVE',
     error: 'Uç nokta demo=true yanıtı döndürdü; canlı API yanıtı olarak kabul edilmez.',
     contentHash,
     disclosure,
     fallback: buildFallback('DEMO_RESPONSE_REJECTED_AS_LIVE', 'Gerçek canlı API yanıtı alınmadı; yalnızca eğitim örneği veya manuel işaretleme kullanılabilir.')
    };
   }

   const validated = validateVisionResponse(parsedJson);
   if(!validated.ok){
    return {
     ok: false,
     liveApi: false,
     demo: false,
     code: 'INVALID_RESPONSE',
     error: 'Görsel analiz yanıtı şema doğrulamasından geçemedi.',
     validationErrors: validated.errors,
     contentHash,
     disclosure,
     fallback: buildFallback('INVALID_RESPONSE', 'Yanıt yapısı geçersiz veya güvensiz bulundu; manuel işaretlemeye geçebilirsiniz.')
    };
   }

   return {
    ok: true,
    liveApi: true,
    demo: false,
    mode: 'live_api',
    contentHash,
    disclosure,
    result: validated.data
   };
  }catch(err){
   clearTimeout(timer);
   if(o.signal && typeof o.signal.removeEventListener === 'function'){
    o.signal.removeEventListener('abort', onExternalAbort);
   }
   if(timedOut){
    return {
     ok: false,
     liveApi: false,
     demo: false,
     code: 'TIMEOUT',
     timedOut: true,
     error: 'Görsel analiz isteği zaman aşımına uğradı (' + timeoutMs + ' ms).',
     contentHash,
     disclosure,
     fallback: buildFallback('TIMEOUT', 'İstek zaman aşımına uğradı. Tekrar deneyebilir veya manuel işaretleme yapabilirsiniz.')
    };
   }
   if(userAborted || (err && err.name === 'AbortError')){
    return {
     ok: false,
     liveApi: false,
     demo: false,
     code: 'ABORTED',
     aborted: true,
     error: 'Görsel analiz isteği iptal edildi.',
     contentHash,
     disclosure,
     fallback: buildFallback('ABORTED', 'İstek iptal edildi.')
    };
   }
   return {
    ok: false,
    liveApi: false,
    demo: false,
    code: 'NETWORK_ERROR',
    error: 'Yerel görsel analiz sunucusuna bağlanılamadı.',
    contentHash,
    disclosure,
    fallback: buildFallback('NETWORK_ERROR', 'Ağ/sunucu bağlantısı kurulamadı. Manuel işaretleme veya kayıtlı eğitim örneklerini kullanabilirsiniz.')
   };
  }
 }

 // 5) Doğrulanmış görsel analiz sonucunu TALAS.final.sozlesme proje yamasına dönüştürür
 function toProjectPatch(visionResult, project){
  const S = getContract();
  if(!S) throw new Error('window.TALAS.final.sozlesme yüklü değil.');

  const payload = (visionResult && visionResult.ok === true && visionResult.result) ? visionResult.result : visionResult;
  const validated = validateVisionResponse(payload);
  if(!validated.ok){
   return { ok: false, errors: validated.errors };
  }
  const data = validated.data;
  const isUnscaled = !data.scaleKnown;

  // Kanıtlar
  const evidence = (data.evidence.length ? data.evidence : [{
   id: 'ev-ai-genel',
   bbox: [0, 0, 1, 1],
   rawText: 'Görsel analiz: ' + data.furnitureFamily + (isUnscaled ? ' (ölçek doğrulanmadı)' : ''),
   confidence: null
  }]).map(ev => S.createEvidence({
   id: ev.id,
   kind: 'gorsel_ai',
   page: 1,
   bbox: ev.bbox,
   rawText: S.sanitizeUntrustedText(ev.rawText),
   provider: data.provider,
   modelVersion: data.modelVersion,
   confidence: ev.confidence,
   demo: data.demo
  }));

  const primaryEvIds = evidence.map(e => e.id);

  // Ölçüler: Ölçeksiz fotoğrafta mutlak mm ASLA uydurulmaz -> source: 'bilinmiyor', valueMm: null!
  const measurements = {};
  const coreUnknowns = [
   { id: 'dis_en', label: 'Dış genişlik', minMm: 200, maxMm: 3200 },
   { id: 'dis_boy', label: 'Dış yükseklik', minMm: 200, maxMm: 3000 },
   { id: 'derinlik', label: 'Derinlik', minMm: 120, maxMm: 1200 },
   { id: 'yan_kalinlik', label: 'Panel/malzeme kalınlığı', minMm: 8, maxMm: 80 }
  ];

  coreUnknowns.forEach(item => {
   measurements[item.id] = S.createMeasurement({
    id: item.id,
    label: item.label,
    valueMm: null,
    originalUnit: 'mm',
    source: 'bilinmiyor',
    evidenceIds: primaryEvIds.slice(0, 1),
    minMm: item.minMm,
    maxMm: item.maxMm,
    reviewState: 'bekliyor'
   });
  });

  // Etiketli aday ölçümler yalnızca source: 'varsayim' olarak eklenir (asla 'belge' değil!)
  (data.labeledCandidates || []).forEach(lc => {
   if(lc.valueMm !== null && lc.valueMm !== undefined){
    measurements[lc.id] = S.createMeasurement({
     id: lc.id,
     label: lc.label + ' (görsel aday)',
     valueMm: lc.valueMm,
     originalUnit: lc.originalUnit || 'mm',
     source: 'varsayim',
     evidenceIds: primaryEvIds.slice(0, 1),
     reviewState: 'bekliyor'
    });
   }
  });

  // Görünür parça sayısı etiketi varsa varsayım olarak eklenebilir
  if(data.partCandidates.length > 0){
   const totalParts = data.partCandidates.reduce((acc, p) => acc + (p.quantity || 1), 0);
   measurements.gorunen_parca_adedi = S.createMeasurement({
    id: 'gorunen_parca_adedi',
    label: 'Görünen parça adedi (görsel aday)',
    valueMm: totalParts,
    originalUnit: 'adet',
    source: 'varsayim',
    evidenceIds: primaryEvIds.slice(0, 1),
    minMm: 1,
    maxMm: 200,
    reviewState: 'bekliyor'
   });
  }

  // Parça adayları (ölçeksiz fotoğrafta net ölçüler null ve representative: true!)
  const parts = data.partCandidates.map((p, idx) => S.createPart({
   id: p.id || ('P' + String(idx + 1).padStart(2, '0')),
   name: p.name + (isUnscaled ? ' (ölçü belirsiz)' : ''),
   quantity: p.quantity || 1,
   material: data.materialCandidates[0] ? data.materialCandidates[0].name : 'belirsiz',
   netSizeMm: { length: null, width: null, thickness: null },
   evidenceIds: primaryEvIds.slice(0, 1),
   representative: true
  }));

  // Belirsiz bağlantılar
  const joints = data.uncertainJoints.map(j => ({
   id: j.id,
   type: j.type || 'bilinmiyor',
   parts: j.parts || [],
   verified: false,
   representative: true,
   note: j.reason
  }));

  // Eksik sorular
  const missingQuestions = data.missingQuestions.slice();
  if(isUnscaled && !missingQuestions.some(q => q.field === 'dis_en')){
   missingQuestions.unshift({
    id: 'q-ai-olcek',
    field: 'dis_en',
    question: 'Fotoğrafta referans ölçek yok; dış genişliği (mm) ölçüp girer misiniz?',
    unit: 'mm',
    required: true
   });
  }

  const issues = [];
  if(isUnscaled){
   issues.push({
    id: 'iss-ai-scale',
    severity: 'kritik',
    field: 'dis_en',
    text: 'Ölçeksiz fotoğraf: bilinen referans ölçü girilmeden kesin kesim listesi üretilemez.'
   });
  }
  if(joints.length > 0){
   issues.push({
    id: 'iss-ai-joints',
    severity: 'uyari',
    field: 'joints',
    text: 'Görselde gizli bağlantılar doğrulanamadı; kullanıcı onayı gereklidir.'
   });
  }

  const assumptions = [{
   id: 'asm-ai-provider',
   text: 'Görsel analiz çıktısı (' + data.provider + ' / ' + data.modelVersion + ') aday niteliğindedir; kesim öncesi tüm ölçüler doğrulanmalıdır.',
   severity: 'uyari'
  }];

  const patch = {
   ok: true,
   furnitureFamily: data.furnitureFamily,
   scaleKnown: data.scaleKnown,
   provider: data.provider,
   modelVersion: data.modelVersion,
   demo: data.demo,
   evidence,
   measurements,
   parts,
   joints,
   missingQuestions,
   issues,
   assumptions,
   orientations: data.orientations,
   materialCandidates: data.materialCandidates
  };

  // Mevcut projeye güvenli birleştirme (kullanıcı ölçülerini ve onaylarını ASLA ezmez!)
  patch.apply = function(target){
   const draft = target || (project ? JSON.parse(JSON.stringify(project)) : S.createProject({ title: 'Görsel Analiz Projesi' }));
   draft.evidence = Array.isArray(draft.evidence) ? draft.evidence : [];
   const existingEv = {};
   draft.evidence.forEach(e => { existingEv[e.id] = true; });
   evidence.forEach(e => { if(!existingEv[e.id]) draft.evidence.push(e); });

   draft.measurements = draft.measurements && typeof draft.measurements === 'object' ? draft.measurements : {};
   Object.keys(measurements).forEach(k => {
    const cur = draft.measurements[k];
    if(cur && (cur.source === 'kullanici' || cur.source === 'belge' || cur.reviewState === 'onaylandi')){
     return; // Kullanıcı veya belge ölçüsünü koru
    }
    draft.measurements[k] = measurements[k];
   });

   if(!Array.isArray(draft.parts) || draft.parts.length === 0){
    draft.parts = parts.slice();
   }
   draft.joints = Array.isArray(draft.joints) && draft.joints.length ? draft.joints : joints.slice();
   draft.issues = Array.isArray(draft.issues) ? draft.issues.concat(issues) : issues.slice();
   draft.assumptions = Array.isArray(draft.assumptions) ? draft.assumptions.concat(assumptions) : assumptions.slice();
   draft.meta = Object.assign({}, draft.meta || {}, {
    unscaledPhoto: isUnscaled,
    visionFamily: data.furnitureFamily,
    visionProvider: data.provider,
    visionModel: data.modelVersion,
    missingQuestions: missingQuestions.slice()
   });
   return draft;
  };

  return patch;
 }

 return {
  ALLOWED_MIME_TYPES,
  DEFAULT_MAX_BYTES,
  DEFAULT_TIMEOUT_MS,
  DEFAULT_MAX_COST_USD,
  DEFAULT_ESTIMATED_COST_USD,
  sha256Hex,
  computeContentFingerprint,
  stripImageMetadata,
  buildDisclosure,
  validateVisionResponse,
  analyzeImage,
  sanitizeApprovedMeasurements,
  detectSafeEndpoint,
  toProjectPatch,
  getSavedExamples
 };
})();
