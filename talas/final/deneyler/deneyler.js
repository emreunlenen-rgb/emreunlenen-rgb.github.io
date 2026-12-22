window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 12 · İleri Ürün Deneyleri (Özellik Anahtarlı, Varsayılan Kapalı)
// Tüm 5 deney TALAS.final.sozlesme.flags arkasındadır ve varsayılan olarak KAPALIDIR.
// Ana uygulama akışı bu modül olmadan %100 çalışır; hiçbir deney ticari hizmet,
// gerçek ödeme, hesap, uzak yayın veya gerçek öğrenci verisi kullanmaz.
window.TALAS.final.deneyler = (function(){
 'use strict';

 const PROTOTYPE_DISCLAIMER = 'Deneysel prototip — ticari hizmet değildir; gerçek ödeme, hesap, yayın veya öğrenci verisi kullanılmaz';

 const FLAG_ORDER = [
  'arRoomPreview',
  'localShare',
  'marketplaceCatalog',
  'educatorClass',
  'creditEstimator'
 ];

 const FLAG_DEFINITIONS = {
  arRoomPreview: {
   id: 'arRoomPreview',
   title: 'AR / Ölçekli Oda Yerleşim Önizlemesi',
   shortDesc: 'Mobilya taban alanını oda ölçüsüne ölçekler, kapı/yürüme boşluğunu kontrol eder ve WebXR desteğini yoklar.',
   safetyNote: 'Kamera veya ağ izni zorlamaz; WebXR yoksa 2B ölçekli oda planına düşer.'
  },
  localShare: {
   id: 'localShare',
   title: 'Onaylı Yerel Paylaşım Paketi',
   shortDesc: 'Açık kullanıcı onayıyla ham görselleri, e-posta ve yerel dosya yollarını temizleyerek taşınabilir JSON paketi üretir.',
   safetyNote: 'Sıfır uzak yükleme; varsayılan olarak tüm görseller ve kişisel izler çıkarılır.'
  },
  marketplaceCatalog: {
   id: 'marketplaceCatalog',
   title: 'Örnek Tasarım Kataloğu (Eğitim)',
   shortDesc: '3 özgün ahşap eğitim planını şeffaf prototip etiketiyle listeler.',
   safetyNote: 'Sıfır ödeme/sepet akışı; ticari pazar yeri değildir.'
  },
  educatorClass: {
   id: 'educatorClass',
   title: 'Eğitmen / Sınıf İlerleme Özeti (Anonim)',
   shortDesc: 'ogrenci-01..ogrenci-05 anonim kodlarıyla toplulaştırılmış sınıf ilerleme örneği sunar.',
   safetyNote: 'Gerçek öğrenci adı, e-postası veya kişisel veri (PII) içermez.'
  },
  creditEstimator: {
   id: 'creditEstimator',
   title: 'İlk Proje Ücretsiz & Şeffaf YZ Kredi Tahmini',
   shortDesc: 'İşlem öncesi tahmini YZ kredisi, ABD doları aralığı ve kullanıcı onayı modelini gösterir.',
   safetyNote: 'Sıfır gerçek faturalama; yerel geometri/kesim hesapları 0 kredidir.'
  }
 };

 function getS(){
  return (window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme) || null;
 }

 function getFlagsApi(){
  const S = getS();
  if(S && S.flags) return S.flags;
  return {
   isEnabled: function(){ return false; },
   set: function(){ return false; },
   reset: function(){
    return {
     arRoomPreview: false,
     localShare: false,
     marketplaceCatalog: false,
     educatorClass: false,
     creditEstimator: false
    };
   },
   getAll: function(){
    return {
     arRoomPreview: false,
     localShare: false,
     marketplaceCatalog: false,
     educatorClass: false,
     creditEstimator: false
    };
   }
  };
 }

 function isFlagEnabled(flagName){
  return !!getFlagsApi().isEnabled(flagName);
 }

 function setFlag(flagName, value){
  return getFlagsApi().set(flagName, !!value);
 }

 function resetFlags(){
  return getFlagsApi().reset();
 }

 function getFlags(){
  return getFlagsApi().getAll();
 }

 function getFlagDefinitions(){
  return FLAG_ORDER.map(function(id){
   return Object.assign({}, FLAG_DEFINITIONS[id], {
    defaultValue: false,
    enabled: isFlagEnabled(id)
   });
  });
 }

 function disabledResponse(flagName){
  const def = FLAG_DEFINITIONS[flagName] || { title: flagName };
  return {
   disabled: true,
   ok: false,
   flag: flagName,
   prototype: true,
   commercial: false,
   reason: 'Özellik anahtarı kapalı (' + flagName + ' = false). Ana akış bu deney olmadan çalışır.',
   title: def.title,
   disclaimer: PROTOTYPE_DISCLAIMER
  };
 }

 function escapeHtml(raw){
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;')
   .replace(/'/g, '&#39;');
 }

 function safeNum(v){
  if(v === null || v === undefined || v === '') return null;
  const S = getS();
  if(S && typeof S.parseDecimal === 'function') return S.parseDecimal(v);
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
 }

 function round2(v){
  return Math.round(v * 100) / 100;
 }

 function deepClone(obj){
  return JSON.parse(JSON.stringify(obj));
 }

 // =========================================================================
 // 1. AR / ÖLÇEKLİ ODA YERLEŞİM ÖNİZLEMESİ (arRoomPreview)
 // =========================================================================
 function probeWebXR(opts){
  const nav = (opts && opts.navigatorObj) ? opts.navigatorObj : (typeof navigator !== 'undefined' ? navigator : null);
  const hasXr = !!(nav && nav.xr && typeof nav.xr.isSessionSupported === 'function');
  if(!hasXr){
   return {
    supported: false,
    hasNavigatorXr: false,
    mode: 'immersive-ar',
    status: 'desteklenmiyor',
    fallback: '2d_olcekli_plan',
    note: 'Bu tarayıcı/cihazda WebXR AR (navigator.xr) bulunamadı; ölçekli 2B oda planı kullanılıyor.'
   };
  }
  return {
   supported: true,
   hasNavigatorXr: true,
   mode: 'immersive-ar',
   status: 'sorgulanabilir',
   fallback: '2d_olcekli_plan',
   note: 'navigator.xr algılandı; gerçek AR oturumu yalnızca destekleyen cihazda ve kullanıcı izniyle açılabilir.'
  };
 }

 function probeWebXRAsync(opts){
  const base = probeWebXR(opts);
  if(!base.hasNavigatorXr){
   return Promise.resolve(base);
  }
  const nav = (opts && opts.navigatorObj) ? opts.navigatorObj : navigator;
  try{
   return Promise.resolve(nav.xr.isSessionSupported('immersive-ar')).then(function(ok){
    return Object.assign({}, base, {
     supported: !!ok,
     status: ok ? 'destekleniyor' : 'cihaz_ar_yok',
     note: ok
      ? 'WebXR immersive-ar destekleniyor (deneysel prototip — otomatik oturum açılmaz).'
      : 'navigator.xr var ancak bu cihazda immersive-ar oturumu desteklenmiyor; 2B ölçekli plan kullanılıyor.'
    });
   }).catch(function(){
    return Object.assign({}, base, {
     supported: false,
     status: 'erisim_engelli',
     note: 'WebXR sorgusu tarayıcı politikasınca engellendi; 2B ölçekli plan kullanılıyor.'
    });
   });
  }catch(_){
   return Promise.resolve(Object.assign({}, base, {
    supported: false,
    status: 'desteklenmiyor'
   }));
  }
 }

 function extractProductBoxMm(project){
  const m = (project && project.measurements) ? project.measurements : {};
  const w = m.dis_en ? safeNum(m.dis_en.valueMm) : null;
  const d = m.derinlik ? safeNum(m.derinlik.valueMm) : null;
  const h = m.dis_boy ? safeNum(m.dis_boy.valueMm) : null;
  const missing = [];
  if(w === null || w <= 0) missing.push('dis_en');
  if(d === null || d <= 0) missing.push('derinlik');
  if(h === null || h <= 0) missing.push('dis_boy');
  return {
   widthMm: w,
   depthMm: d,
   heightMm: h,
   missing: missing
  };
 }

 function getScaledRoomPreview(project, roomMm, opts){
  if(!isFlagEnabled('arRoomPreview')){
   return disabledResponse('arRoomPreview');
  }

  const m = (project && project.measurements) ? project.measurements : {};
  const r = roomMm || {};
  const roomW = safeNum(r.widthMm !== undefined ? r.widthMm : r.width) ||
   (m.alan_en ? safeNum(m.alan_en.valueMm) : null) || 3200;
  const roomD = safeNum(r.depthMm !== undefined ? r.depthMm : r.depth) ||
   (m.alan_derinlik ? safeNum(m.alan_derinlik.valueMm) : null) || 2600;
  const roomH = safeNum(r.heightMm !== undefined ? r.heightMm : r.height) || 2600;
  const doorWidthMm = safeNum(r.doorWidthMm) || 900;
  const doorHeightMm = safeNum(r.doorHeightMm) || 2050;
  const minWalkClearanceMm = safeNum(r.minWalkClearanceMm) || 600;
  const wallGapMm = safeNum(r.wallGapMm) !== null ? Math.max(0, safeNum(r.wallGapMm)) : 20;

  const roomSource = (r.widthMm || r.width || r.depthMm || r.depth)
   ? 'kullanici'
   : ((m.alan_en && safeNum(m.alan_en.valueMm)) ? 'proje_alani' : 'varsayim');

  const xr = probeWebXR(opts);
  const productBox = extractProductBoxMm(project);

  if(productBox.missing.length > 0){
   return {
    disabled: false,
    ok: false,
    flag: 'arRoomPreview',
    prototype: true,
    commercial: false,
    disclaimer: PROTOTYPE_DISCLAIMER,
    projectId: project ? project.id : null,
    projectTitle: project ? project.title : 'Proje',
    dimensionsMissing: true,
    missingFields: productBox.missing,
    canPreviewScaled: false,
    fitsRoom: null,
    roomMm: { widthMm: roomW, depthMm: roomD, heightMm: roomH, doorWidthMm: doorWidthMm, doorHeightMm: doorHeightMm, source: roomSource },
    productMm: { widthMm: productBox.widthMm, depthMm: productBox.depthMm, heightMm: productBox.heightMm },
    clearance: null,
    placement2D: null,
    preview3D: null,
    xr: xr,
    warnings: [
     'Ölçekli oda önizlemesi için eksik dış ölçüler tamamlanmalıdır: ' + productBox.missing.join(', ') + '. Eksik ölçüler 0 mm varsayılmaz.'
    ]
   };
  }

  const fitsWidth = productBox.widthMm <= roomW;
  const fitsDepth = productBox.depthMm <= roomD;
  const fitsHeight = productBox.heightMm <= roomH;
  const fitsRoom = fitsWidth && fitsDepth && fitsHeight;

  const sideTotalClearanceMm = Math.round(roomW - productBox.widthMm);
  const leftClearanceMm = Math.round(sideTotalClearanceMm / 2);
  const rightClearanceMm = sideTotalClearanceMm - leftClearanceMm;
  const backGapApplied = fitsDepth ? Math.min(wallGapMm, Math.max(0, roomD - productBox.depthMm)) : 0;
  const frontClearanceMm = Math.round(roomD - productBox.depthMm - backGapApplied);
  const ceilingClearanceMm = Math.round(roomH - productBox.heightMm);

  const walkClearanceOk = fitsRoom && frontClearanceMm >= minWalkClearanceMm;
  const doorSwingClearanceOk = fitsRoom && frontClearanceMm >= Math.min(doorWidthMm, 800);

  // Mobilyanın en küçük iki boyutu kapı açıklığından monte hâlde geçebilir mi?
  const sortedDims = [productBox.widthMm, productBox.depthMm, productBox.heightMm].sort(function(a, b){ return a - b; });
  const doorPassageAssembledOk = (sortedDims[0] <= doorWidthMm - 20) && (sortedDims[1] <= doorHeightMm - 20);

  const warnings = [];
  if(!fitsWidth) warnings.push('Mobilya genişliği (' + productBox.widthMm + ' mm) oda genişliğini (' + roomW + ' mm) aşıyor.');
  if(!fitsDepth) warnings.push('Mobilya derinliği (' + productBox.depthMm + ' mm) oda derinliğini (' + roomD + ' mm) aşıyor.');
  if(!fitsHeight) warnings.push('Mobilya yüksekliği (' + productBox.heightMm + ' mm) tavan yüksekliğini (' + roomH + ' mm) aşıyor.');
  if(fitsRoom && !walkClearanceOk){
   warnings.push('Ön yürüme boşluğu (' + frontClearanceMm + ' mm) önerilen asgari ' + minWalkClearanceMm + ' mm sınırının altında.');
  }
  if(fitsRoom && !doorSwingClearanceOk){
   warnings.push('Kapı açılma/servis boşluğu dar (' + frontClearanceMm + ' mm); kapı kanadı çarpma riski kontrol edilmeli.');
  }
  if(!doorPassageAssembledOk){
   warnings.push('Ürün monte hâlde ' + doorWidthMm + '×' + doorHeightMm + ' mm kapıdan geçmeyebilir; oda içinde montaj önerilir.');
  }

  let status = 'uygun';
  if(!fitsRoom){
   status = 'sigmiyor';
  }else if(!walkClearanceOk || !doorSwingClearanceOk){
   status = 'dar_gecis';
  }

  const canvasW = 300;
  const canvasH = 200;
  const pad = 20;
  const scalePxPerMm = Math.min((canvasW - pad * 2) / roomW, (canvasH - pad * 2) / roomD);
  const roomPxW = round2(roomW * scalePxPerMm);
  const roomPxH = round2(roomD * scalePxPerMm);
  const offsetX = round2((canvasW - roomPxW) / 2);
  const offsetY = round2((canvasH - roomPxH) / 2);
  const prodPxW = round2(Math.min(productBox.widthMm, roomW) * scalePxPerMm);
  const prodPxH = round2(Math.min(productBox.depthMm, roomD) * scalePxPerMm);
  const prodXMm = Math.max(0, leftClearanceMm);
  const prodYMm = backGapApplied;

  const roomAreaM2 = round2((roomW * roomD) / 1000000);
  const footprintAreaM2 = round2((productBox.widthMm * productBox.depthMm) / 1000000);
  const occupancyPercent = roomAreaM2 > 0 ? round2((footprintAreaM2 / roomAreaM2) * 100) : 0;

  return {
   disabled: false,
   ok: true,
   flag: 'arRoomPreview',
   prototype: true,
   commercial: false,
   disclaimer: PROTOTYPE_DISCLAIMER,
   projectId: project ? project.id : null,
   projectTitle: project ? project.title : 'Proje',
   dimensionsMissing: false,
   missingFields: [],
   canPreviewScaled: true,
   fitsRoom: fitsRoom,
   fitsAxes: { width: fitsWidth, depth: fitsDepth, height: fitsHeight },
   roomMm: {
    widthMm: roomW,
    depthMm: roomD,
    heightMm: roomH,
    doorWidthMm: doorWidthMm,
    doorHeightMm: doorHeightMm,
    source: roomSource
   },
   productMm: {
    widthMm: productBox.widthMm,
    depthMm: productBox.depthMm,
    heightMm: productBox.heightMm
   },
   clearance: {
    status: status,
    minWalkClearanceMm: minWalkClearanceMm,
    frontClearanceMm: frontClearanceMm,
    leftClearanceMm: leftClearanceMm,
    rightClearanceMm: rightClearanceMm,
    sideTotalClearanceMm: sideTotalClearanceMm,
    ceilingClearanceMm: ceilingClearanceMm,
    walkClearanceOk: walkClearanceOk,
    doorSwingClearanceOk: doorSwingClearanceOk,
    doorPassageAssembledOk: doorPassageAssembledOk
   },
   placement2D: {
    xMm: prodXMm,
    yMm: prodYMm,
    widthMm: productBox.widthMm,
    depthMm: productBox.depthMm,
    normalized: {
     x: round2(prodXMm / roomW),
     y: round2(prodYMm / roomD),
     w: round2(productBox.widthMm / roomW),
     h: round2(productBox.depthMm / roomD)
    },
    svgBox: {
     viewWidth: canvasW,
     viewHeight: canvasH,
     scalePxPerMm: round2(scalePxPerMm * 1000) / 1000,
     roomRect: { x: offsetX, y: offsetY, w: roomPxW, h: roomPxH },
     productRect: {
      x: round2(offsetX + prodXMm * scalePxPerMm),
      y: round2(offsetY + prodYMm * scalePxPerMm),
      w: prodPxW,
      h: prodPxH
     },
     doorArcRadiusPx: round2(Math.min(doorWidthMm * scalePxPerMm, roomPxH * 0.45))
    }
   },
   preview3D: {
    room3dMm: { x: roomW, y: roomH, z: roomD },
    box3dMm: { x: productBox.widthMm, y: productBox.heightMm, z: productBox.depthMm },
    anchorMm: { x: prodXMm, y: 0, z: prodYMm },
    roomAreaM2: roomAreaM2,
    footprintAreaM2: footprintAreaM2,
    occupancyPercent: occupancyPercent
   },
   xr: xr,
   warnings: warnings
  };
 }

 // =========================================================================
 // 2. ONAYLI YEREL PAYLAŞIM PAKETİ (localShare)
 // =========================================================================
 const SENSITIVE_IMAGE_KEYS = [
  'imageDataUrl', 'originalImage', 'photoDataUrl', 'thumbnailDataUrl',
  'rawImage', 'imageBlob', 'imageBase64', 'previewDataUrl', 'originalPhoto',
  'attachments', 'dataUrl', 'imageUrl', 'blobUrl'
 ];

 const SENSITIVE_PII_KEYS = [
  'email', 'userEmail', 'ownerEmail', 'authorEmail', 'contactEmail',
  'phone', 'telephone', 'localPath', 'filePath', 'fullPath', 'homeDir',
  'userName', 'authorName', 'studentName', 'ipAddress', 'apiKey', 'token', 'secret'
 ];

 function scrubString(str, stats, stripImages){
  let out = String(str);
  const S = getS();
  if(S && typeof S.sanitizeUntrustedText === 'function'){
   out = S.sanitizeUntrustedText(out);
  }

  // data:image/... URI temizligi
  if(stripImages && /data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+/i.test(out)){
   out = out.replace(/data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+/gi, function(){
    stats.imagesCount += 1;
    return '[gorsel-cikarildi]';
   });
  }

  // E-posta temizligi
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, function(){
   stats.emailsCount += 1;
   return '[eposta-gizlendi]';
  });

  // file:// URL ve Windows/Unix mutlak yerel yollar
  out = out.replace(/file:\/\/\/[^\s"'<>]+/gi, function(){
   stats.pathsCount += 1;
   return '[yerel-yol-gizlendi]';
  });
  out = out.replace(/[A-Za-z]:\\(?:[^\\/:*?"<>|\r\n]+\\)*[^\\/:*?"<>|\r\n]*/g, function(){
   stats.pathsCount += 1;
   return '[yerel-yol-gizlendi]';
  });
  out = out.replace(/(?:\/Users\/|\/home\/|\/var\/|\/tmp\/|\/mnt\/)[^\s"'<>]+/g, function(){
   stats.pathsCount += 1;
   return '[yerel-yol-gizlendi]';
  });

  return out;
 }

 function sanitizeForLocalShare(value, stats, stripImages){
  if(value === null || value === undefined) return value;
  if(typeof value === 'string') return scrubString(value, stats, stripImages);
  if(typeof value !== 'object') return value;
  if(Array.isArray(value)){
   return value.map(function(item){
    return sanitizeForLocalShare(item, stats, stripImages);
   });
  }

  const clean = {};
  Object.keys(value).forEach(function(key){
   const lower = key.toLowerCase();
   if(stripImages && SENSITIVE_IMAGE_KEYS.some(function(k){ return k.toLowerCase() === lower; })){
    if(value[key] !== null && value[key] !== undefined && value[key] !== ''){
     stats.imagesCount += 1;
    }
    return;
   }
   if(SENSITIVE_PII_KEYS.some(function(k){ return k.toLowerCase() === lower; })){
    if(value[key] !== null && value[key] !== undefined && value[key] !== ''){
     stats.secretFieldsRemoved += 1;
     if(lower.indexOf('email') !== -1) stats.emailsCount += 1;
     if(lower.indexOf('path') !== -1 || lower.indexOf('dir') !== -1) stats.pathsCount += 1;
    }
    return;
   }
   clean[key] = sanitizeForLocalShare(value[key], stats, stripImages);
  });
  return clean;
 }

 function createApprovedLocalSharePacket(project, opts){
  if(!isFlagEnabled('localShare')){
   return disabledResponse('localShare');
  }

  const options = opts || {};
  if(options.userApproved !== true){
   return {
    disabled: false,
    ok: false,
    flag: 'localShare',
    prototype: true,
    commercial: false,
    requiresApproval: true,
    remoteUpload: false,
    networkCalls: 0,
    error: 'Yerel paylaşım paketi oluşturmak için açık kullanıcı onayı (userApproved: true) gereklidir.',
    disclaimer: PROTOTYPE_DISCLAIMER
   };
  }

  if(!project || typeof project !== 'object'){
   return {
    disabled: false,
    ok: false,
    flag: 'localShare',
    prototype: true,
    commercial: false,
    remoteUpload: false,
    networkCalls: 0,
    error: 'Geçerli bir proje nesnesi verilmedi.',
    disclaimer: PROTOTYPE_DISCLAIMER
   };
  }

  // Varsayilan olarak ham kullanici gorselleri HER ZAMAN cikarilir
  const stripImages = options.includeImages === true ? false : true;
  const stats = {
   imagesCount: 0,
   emailsCount: 0,
   pathsCount: 0,
   secretFieldsRemoved: 0
  };

  const cloned = deepClone(project);
  const sanitizedProject = sanitizeForLocalShare(cloned, stats, stripImages);

  // Kanit icindeki fotograf referanslarindan ham gorsel verisini kaldir, yalnizca olcu/metin kanitini koru
  if(stripImages && Array.isArray(sanitizedProject.evidence)){
   sanitizedProject.evidence = sanitizedProject.evidence.map(function(ev){
    const copy = Object.assign({}, ev);
    delete copy.imageUrl;
    delete copy.dataUrl;
    delete copy.blobUrl;
    copy.imageStripped = true;
    return copy;
   });
  }

  if(sanitizedProject.sourceRef && typeof sanitizedProject.sourceRef === 'object'){
   if(typeof sanitizedProject.sourceRef.fileName === 'string'){
    // Sadece guvenli taban dosya adi birak (yol kalmis ise temizle)
    const parts = sanitizedProject.sourceRef.fileName.split(/[\\/]/);
    if(parts.length > 1){
     stats.pathsCount += 1;
     sanitizedProject.sourceRef.fileName = parts[parts.length - 1];
    }
   }
   if(stripImages){
    sanitizedProject.sourceRef.originalImageIncluded = false;
   }
  }

  const packet = {
   format: 'talas.local.share.v1',
   schemaVersion: sanitizedProject.schemaVersion || '2.0.0',
   exportedAt: new Date().toISOString(),
   userApproved: true,
   remoteUpload: false,
   networkCalls: 0,
   storageMode: 'local_only',
   imagesStripped: stripImages,
   piiStripped: true,
   strippedStats: stats,
   prototype: true,
   commercial: false,
   disclaimer: PROTOTYPE_DISCLAIMER,
   project: sanitizedProject
  };

  const json = JSON.stringify(packet, null, 2);

  return {
   disabled: false,
   ok: true,
   flag: 'localShare',
   prototype: true,
   commercial: false,
   userApproved: true,
   remoteUpload: false,
   networkCalls: 0,
   imagesStripped: stripImages,
   piiStripped: true,
   strippedStats: stats,
   disclaimer: PROTOTYPE_DISCLAIMER,
   packet: packet,
   json: json,
   byteSize: json.length
  };
 }

 // =========================================================================
 // 3. ÖRNEK TASARIM KATALOĞU (marketplaceCatalog)
 // =========================================================================
 const SAMPLE_BLUEPRINTS = [
  {
   id: 'bp-duvar-alet-aski',
   title: 'Kompakt Duvar Alet Askısı ve Rafı',
   category: 'atolye_duzeni',
   templateId: 'raf',
   difficulty: 'Başlangıç',
   estimatedMinutes: 75,
   dimensionsMm: { width: 600, depth: 180, height: 420 },
   recommendedMaterial: '15 mm Huş Kontrplak',
   partCount: 5,
   summary: 'El testeresi, gönye ve tornavidalar için Fransız askılı temel duvar rafı eğitim planı.',
   prototip_ornek: true,
   ticari_satis_yok: true,
   checkoutAvailable: false,
   paymentRequired: false,
   priceTry: null,
   licenseLabel: 'Eğitim amaçlı açık örnek plan — ticari satış/ödeme yoktur'
  },
  {
   id: 'bp-katlanir-sehpa',
   title: 'Katlanabilir Atölye Testere Sehpası',
   category: 'tezgah_destegi',
   templateId: 'tezgah',
   difficulty: 'Orta',
   estimatedMinutes: 130,
   dimensionsMm: { width: 850, depth: 520, height: 780 },
   recommendedMaterial: '45×70 mm Çam Masif',
   partCount: 9,
   summary: 'Dar atölyelerde katlanıp duvara yaslanabilen temel destek sehpası eğitim planı.',
   prototip_ornek: true,
   ticari_satis_yok: true,
   checkoutAvailable: false,
   paymentRequired: false,
   priceTry: null,
   licenseLabel: 'Eğitim amaçlı açık örnek plan — ticari satış/ödeme yoktur'
  },
  {
   id: 'bp-moduler-kitaplik',
   title: 'Modüler Kavelalı Kitaplık Gözü',
   category: 'ev_mobilyasi',
   templateId: 'kutu',
   difficulty: 'Orta',
   estimatedMinutes: 110,
   dimensionsMm: { width: 720, depth: 300, height: 1080 },
   recommendedMaterial: '18 mm Kayın / MDF-Lam',
   partCount: 6,
   summary: 'Ø8 kavela ve 2 mm toplam montaj boşluğu öğretici örneğiyle modüler kitaplık planı.',
   prototip_ornek: true,
   ticari_satis_yok: true,
   checkoutAvailable: false,
   paymentRequired: false,
   priceTry: null,
   licenseLabel: 'Eğitim amaçlı açık örnek plan — ticari satış/ödeme yoktur'
  }
 ];

 function getSampleMarketplaceCatalog(){
  if(!isFlagEnabled('marketplaceCatalog')){
   return disabledResponse('marketplaceCatalog');
  }

  const items = SAMPLE_BLUEPRINTS.map(function(bp){
   return Object.assign({}, deepClone(bp), {
    prototip_ornek: true,
    ticari_satis_yok: true,
    checkoutAvailable: false,
    paymentRequired: false,
    disclaimer: PROTOTYPE_DISCLAIMER
   });
  });

  return {
   disabled: false,
   ok: true,
   flag: 'marketplaceCatalog',
   prototype: true,
   prototip_ornek: true,
   commercial: false,
   checkoutSupported: false,
   paymentGateway: null,
   realCheckoutCount: 0,
   count: items.length,
   items: items,
   disclaimer: PROTOTYPE_DISCLAIMER
  };
 }

 function blueprintToTrialProject(blueprintId){
  if(!isFlagEnabled('marketplaceCatalog')){
   return disabledResponse('marketplaceCatalog');
  }
  const S = getS();
  const bp = SAMPLE_BLUEPRINTS.find(function(x){ return x.id === blueprintId; });
  if(!bp || !S){
   return {
    disabled: false,
    ok: false,
    flag: 'marketplaceCatalog',
    error: 'Örnek plan bulunamadı: ' + String(blueprintId || ''),
    disclaimer: PROTOTYPE_DISCLAIMER
   };
  }
  const project = S.createProject({
   id: 'deneme-' + bp.id,
   title: 'Örnek Plan · ' + bp.title,
   templateId: bp.templateId,
   isTrial: true,
   sourceRef: { kind: 'prototip_katalog', fileName: bp.id, demo: true, note: PROTOTYPE_DISCLAIMER },
   measurements: {
    dis_en: S.createMeasurement({ id: 'dis_en', label: 'Dış genişlik', valueMm: bp.dimensionsMm.width, source: 'varsayim' }),
    derinlik: S.createMeasurement({ id: 'derinlik', label: 'Derinlik', valueMm: bp.dimensionsMm.depth, source: 'varsayim' }),
    dis_boy: S.createMeasurement({ id: 'dis_boy', label: 'Dış yükseklik', valueMm: bp.dimensionsMm.height, source: 'varsayim' })
   },
   assumptions: [
    { id: 'asm-mp-1', text: 'Eğitim amaçlı katalog örneğidir (prototip_ornek); imalat öncesi ölçüler doğrulanmalıdır.', severity: 'uyari' }
   ],
   meta: { prototip_ornek: true, catalogBlueprintId: bp.id }
  });
  return {
   disabled: false,
   ok: true,
   flag: 'marketplaceCatalog',
   prototip_ornek: true,
   commercial: false,
   disclaimer: PROTOTYPE_DISCLAIMER,
   project: project
  };
 }

 // =========================================================================
 // 4. EĞİTMEN / SINIF İLERLEME ÖRNEĞİ — ANONİM (educatorClass)
 // =========================================================================
 const ANONYMOUS_CLASS_RECORDS = [
  { anonId: 'ogrenci-01', projectTemplate: 'tezgah', completedSteps: 6, totalSteps: 6, progressPercent: 100, measurementApprovals: 8, safetyCheckPassed: true, statusLabel: 'Tamamlandı' },
  { anonId: 'ogrenci-02', projectTemplate: 'raf', completedSteps: 5, totalSteps: 6, progressPercent: 83, measurementApprovals: 6, safetyCheckPassed: true, statusLabel: 'Montaj aşamasında' },
  { anonId: 'ogrenci-03', projectTemplate: 'raf', completedSteps: 4, totalSteps: 6, progressPercent: 67, measurementApprovals: 5, safetyCheckPassed: true, statusLabel: 'Kuru prova bekliyor' },
  { anonId: 'ogrenci-04', projectTemplate: 'kutu', completedSteps: 3, totalSteps: 6, progressPercent: 50, measurementApprovals: 4, safetyCheckPassed: true, statusLabel: 'Kesim kontrolünde' },
  { anonId: 'ogrenci-05', projectTemplate: 'raf', completedSteps: 2, totalSteps: 6, progressPercent: 33, measurementApprovals: 2, safetyCheckPassed: false, statusLabel: 'Ölçü doğrulama bekliyor' }
 ];

 function getAnonymousClassSample(){
  if(!isFlagEnabled('educatorClass')){
   return disabledResponse('educatorClass');
  }

  const students = deepClone(ANONYMOUS_CLASS_RECORDS);
  const count = students.length;
  const avgProgress = Math.round(students.reduce(function(sum, s){ return sum + s.progressPercent; }, 0) / count);
  const safetyPassed = students.filter(function(s){ return s.safetyCheckPassed; }).length;
  const completedCount = students.filter(function(s){ return s.progressPercent === 100; }).length;

  return {
   disabled: false,
   ok: true,
   flag: 'educatorClass',
   prototype: true,
   commercial: false,
   anonymousOnly: true,
   containsRealPii: false,
   realStudentDataUsed: false,
   classCode: 'ATOLYE-ORNEK-A',
   summary: {
    studentCount: count,
    averageProgressPercent: avgProgress,
    completedCount: completedCount,
    inProgressCount: count - completedCount,
    safetyPassCount: safetyPassed,
    safetyPassRatePercent: Math.round((safetyPassed / count) * 100),
    commonBottleneck: 'Ölçü ve bağlantı doğrulama adımı (kuru prova öncesi)'
   },
   students: students,
   disclaimer: PROTOTYPE_DISCLAIMER
  };
 }

 // =========================================================================
 // 5. İLK PROJE ÜCRETSİZ VE ŞEFFAF YZ KREDİ TAHMİNİ (creditEstimator)
 // =========================================================================
 const CREDIT_MODELS = {
  local_geometry: {
   label: 'Yerel Geometri, Kesim ve Süre Hesabı (Çevrimdışı)',
   baseCredits: 0,
   perPageCredits: 0,
   perImageCredits: 0,
   usdPerCreditMin: 0,
   usdPerCreditMax: 0,
   localOnly: true
  },
  pdf_extract: {
   label: 'PDF / Teknik Belge Yapay Zekâ İncelemesi',
   baseCredits: 2,
   perPageCredits: 1,
   perImageCredits: 1,
   usdPerCreditMin: 0.004,
   usdPerCreditMax: 0.012,
   localOnly: false
  },
  photo_vision: {
   label: 'Mobilya Fotoğrafı Görsel Yapay Zekâ İncelemesi',
   baseCredits: 3,
   perPageCredits: 0,
   perImageCredits: 2,
   usdPerCreditMin: 0.006,
   usdPerCreditMax: 0.018,
   localOnly: false
  },
  step_guidance: {
   label: 'Adım Adım Atölye Rehberi Zenginleştirme',
   baseCredits: 2,
   perPageCredits: 0,
   perImageCredits: 0,
   usdPerCreditMin: 0.003,
   usdPerCreditMax: 0.01,
   localOnly: false
  },
  cut_explain: {
   label: 'Kesim Planı ve Bütçe Açıklama Özeti',
   baseCredits: 1,
   perPageCredits: 0,
   perImageCredits: 0,
   usdPerCreditMin: 0.002,
   usdPerCreditMax: 0.008,
   localOnly: false
  }
 };

 function estimateFreeFirstAndCredits(actionType, opts){
  if(!isFlagEnabled('creditEstimator')){
   return disabledResponse('creditEstimator');
  }

  const options = opts || {};
  const key = (actionType && CREDIT_MODELS[actionType]) ? actionType : 'pdf_extract';
  const model = CREDIT_MODELS[key];

  const pageCount = Math.max(0, Math.round(safeNum(options.pageCount) !== null ? safeNum(options.pageCount) : (key === 'pdf_extract' ? 2 : 0)));
  const imageCount = Math.max(0, Math.round(safeNum(options.imageCount) !== null ? safeNum(options.imageCount) : (key === 'photo_vision' ? 1 : 0)));
  const completedProjectsCount = Math.max(0, Math.round(safeNum(options.completedProjectsCount) || 0));
  const freeFirstProjectEligible = options.freeFirstProjectUsed === true ? false : (completedProjectsCount === 0);

  const estimatedCredits = model.localOnly
   ? 0
   : (model.baseCredits + pageCount * model.perPageCredits + imageCount * model.perImageCredits);

  const effectiveCredits = freeFirstProjectEligible ? 0 : estimatedCredits;
  const minUsd = round2(estimatedCredits * model.usdPerCreditMin);
  const maxUsd = round2(estimatedCredits * model.usdPerCreditMax);
  const effectiveMinUsd = freeFirstProjectEligible ? 0 : minUsd;
  const effectiveMaxUsd = freeFirstProjectEligible ? 0 : maxUsd;

  const usdRangeText = model.localOnly
   ? '$0.00 (tamamen yerel)'
   : ('$' + minUsd.toFixed(2) + ' – $' + maxUsd.toFixed(2));

  return {
   disabled: false,
   ok: true,
   flag: 'creditEstimator',
   prototype: true,
   commercial: false,
   realBillingEnabled: false,
   paymentProcessed: false,
   charged: false,
   billingMode: 'simulasyon_tahmini',
   actionType: key,
   actionLabel: model.label,
   localOnly: model.localOnly,
   inputs: { pageCount: pageCount, imageCount: imageCount, completedProjectsCount: completedProjectsCount },
   freeFirstProjectEligible: freeFirstProjectEligible,
   freeFirstProjectNote: freeFirstProjectEligible
    ? 'İlk proje ücretsiz kapsamı geçerli: bu işlem prototip modelinde 0 kredi ile karşılanır.'
    : 'İlk proje ücretsiz hakkı kullanılmış varsayıldı: şeffaf kredi tahmini işlem öncesi gösterilir.',
   estimatedCredits: estimatedCredits,
   effectiveCredits: effectiveCredits,
   estimatedUsdRange: {
    minUsd: minUsd,
    maxUsd: maxUsd,
    effectiveMinUsd: effectiveMinUsd,
    effectiveMaxUsd: effectiveMaxUsd,
    currency: 'USD',
    formatted: usdRangeText
   },
   requiresUserConfirm: true,
   confirmationPrompt: model.localOnly
    ? 'Bu işlem tamamen yerel çalışır (0 kredi). Yine de kullanıcı onayıyla başlatılır.'
    : ('Tahmini ' + estimatedCredits + ' kredi (' + usdRangeText + '). İlk proje ücretsiz hakkı: ' + (freeFirstProjectEligible ? 'Aktif (0 kredi)' : 'Kullanılmış') + '. Gerçek faturalama yapılmaz; devam onayı gerekir.'),
   disclaimer: PROTOTYPE_DISCLAIMER
  };
 }

 // =========================================================================
 // 6. PANEL RENDER & BIND (renderExperimentsPanel / bindExperimentsPanel)
 // =========================================================================
 function renderRoomSvg(preview){
  if(!preview || !preview.canPreviewScaled || !preview.placement2D){
   return '<div class="tfd-warn">Eksik dış ölçüler nedeniyle 2B ölçekli oda planı kilitli.</div>';
  }
  const box = preview.placement2D.svgBox;
  const rr = box.roomRect;
  const pr = box.productRect;
  const fillColor = preview.clearance.status === 'uygun'
   ? '#2c7a5b'
   : (preview.clearance.status === 'dar_gecis' ? '#c97b1e' : '#b23b2a');
  const doorX = rr.x + rr.w - box.doorArcRadiusPx - 4;
  const doorY = rr.y + rr.h;

  return '' +
   '<svg class="tfd-svg" viewBox="0 0 ' + box.viewWidth + ' ' + box.viewHeight + '" role="img" aria-label="Ölçekli 2B oda yerleşim planı">' +
    '<rect x="0" y="0" width="' + box.viewWidth + '" height="' + box.viewHeight + '" fill="#f8f6ee" rx="6"></rect>' +
    '<rect x="' + rr.x + '" y="' + rr.y + '" width="' + rr.w + '" height="' + rr.h + '" fill="#fffdf7" stroke="#193830" stroke-width="2"></rect>' +
    '<rect x="' + pr.x + '" y="' + pr.y + '" width="' + pr.w + '" height="' + pr.h + '" fill="' + fillColor + '" fill-opacity="0.28" stroke="' + fillColor + '" stroke-width="2"></rect>' +
    '<line x1="' + doorX + '" y1="' + doorY + '" x2="' + (doorX + box.doorArcRadiusPx) + '" y2="' + doorY + '" stroke="#7a5c2e" stroke-width="3"></line>' +
    '<path d="M ' + doorX + ' ' + doorY + ' A ' + box.doorArcRadiusPx + ' ' + box.doorArcRadiusPx + ' 0 0 1 ' + (doorX + box.doorArcRadiusPx) + ' ' + (doorY - box.doorArcRadiusPx) + '" fill="none" stroke="#7a5c2e" stroke-dasharray="4 3" stroke-width="1.5"></path>' +
    '<text x="' + (rr.x + 6) + '" y="' + (rr.y + 14) + '" font-size="10" fill="#193830">Oda: ' + escapeHtml(preview.roomMm.widthMm + '×' + preview.roomMm.depthMm + ' mm') + '</text>' +
    '<text x="' + (pr.x + 4) + '" y="' + (pr.y + Math.max(12, pr.h / 2)) + '" font-size="10" fill="#193830">' + escapeHtml(preview.productMm.widthMm + '×' + preview.productMm.depthMm + ' mm') + '</text>' +
   '</svg>';
 }

 function renderDemoBody(flagId, project, uiState){
  const st = uiState || {};

  if(flagId === 'arRoomPreview'){
   const res = getScaledRoomPreview(project, st.roomMm);
   const statusLabel = !res.canPreviewScaled
    ? 'Ölçü eksik'
    : (res.clearance.status === 'uygun' ? 'Odaya sığıyor · Geçiş uygun' : (res.clearance.status === 'dar_gecis' ? 'Sığıyor · Dar geçiş uyarısı' : 'Odaya sığmıyor'));
   return '' +
    '<div class="tfd-demo" data-tfd-demo="arRoomPreview">' +
     '<div class="tfd-demo-row">' +
      '<label>Oda Eni (mm) <input type="number" data-tfd-room="widthMm" value="' + escapeHtml(res.roomMm.widthMm) + '" min="800" max="12000" step="50"></label>' +
      '<label>Oda Derinliği (mm) <input type="number" data-tfd-room="depthMm" value="' + escapeHtml(res.roomMm.depthMm) + '" min="800" max="12000" step="50"></label>' +
     '</div>' +
     renderRoomSvg(res) +
     '<div class="tfd-meta-line"><strong>Durum:</strong> ' + escapeHtml(statusLabel) +
      (res.clearance ? ' · Ön yürüme: ' + escapeHtml(res.clearance.frontClearanceMm + ' mm') + ' · Kapıdan geçiş: ' + (res.clearance.doorPassageAssembledOk ? 'Uygun' : 'Demonte önerilir') : '') +
     '</div>' +
     '<div class="tfd-meta-line"><strong>WebXR / AR:</strong> ' + escapeHtml(res.xr.status) + ' — ' + escapeHtml(res.xr.note) + '</div>' +
     (res.warnings && res.warnings.length ? '<ul class="tfd-list">' + res.warnings.map(function(w){ return '<li>' + escapeHtml(w) + '</li>'; }).join('') + '</ul>' : '') +
    '</div>';
  }

  if(flagId === 'localShare'){
   const approved = !!st.localShareApproved;
   const packetRes = st.localShareLastResult || null;
   return '' +
    '<div class="tfd-demo" data-tfd-demo="localShare">' +
     '<label class="tfd-check">' +
      '<input type="checkbox" data-tfd-action="share-approve"' + (approved ? ' checked' : '') + '> ' +
      'Açık onay veriyorum: görseller, e-posta ve yerel yollar çıkarılarak yalnızca yerel JSON paketi üretilsin (uzak yükleme yok).' +
     '</label>' +
     '<div class="tfd-demo-row">' +
      '<button type="button" class="tfd-btn" data-tfd-action="share-generate">Yerel Paylaşım Paketi Oluştur</button>' +
     '</div>' +
     (packetRes ? (
      packetRes.ok
       ? '<div class="tfd-ok">Yerel paket hazır (' + escapeHtml(packetRes.byteSize) + ' bayt · uzak yükleme: 0 · görseller çıkarıldı: ' + (packetRes.imagesStripped ? 'Evet' : 'Hayır') + ').</div>' +
         '<pre class="tfd-pre">' + escapeHtml(packetRes.json.slice(0, 620) + (packetRes.json.length > 620 ? '\n…' : '')) + '</pre>'
       : '<div class="tfd-warn">' + escapeHtml(packetRes.error) + '</div>'
     ) : '<div class="tfd-muted">Paket oluşturmak için önce yukarıdaki açık onay kutusunu işaretleyin.</div>') +
    '</div>';
  }

  if(flagId === 'marketplaceCatalog'){
   const cat = getSampleMarketplaceCatalog();
   return '' +
    '<div class="tfd-demo" data-tfd-demo="marketplaceCatalog">' +
     '<div class="tfd-muted">Ticari satış ve ödeme akışı yoktur; tüm kayıtlar <code>prototip_ornek: true</code> etiketlidir.</div>' +
     '<div class="tfd-cards">' +
      cat.items.map(function(item){
       return '' +
        '<div class="tfd-mini-card">' +
         '<div class="tfd-mini-head"><strong>' + escapeHtml(item.title) + '</strong> <span class="tfd-badge">Prototip Örnek</span></div>' +
         '<div>' + escapeHtml(item.summary) + '</div>' +
         '<div class="tfd-meta-line">' +
          escapeHtml(item.dimensionsMm.width + '×' + item.dimensionsMm.depth + '×' + item.dimensionsMm.height + ' mm') +
          ' · ' + escapeHtml(item.recommendedMaterial) +
          ' · ' + escapeHtml(item.difficulty) +
          ' · ' + escapeHtml(item.licenseLabel) +
         '</div>' +
        '</div>';
      }).join('') +
     '</div>' +
    '</div>';
  }

  if(flagId === 'educatorClass'){
   const cls = getAnonymousClassSample();
   return '' +
    '<div class="tfd-demo" data-tfd-demo="educatorClass">' +
     '<div class="tfd-meta-line">' +
      '<strong>Sınıf Kodu:</strong> ' + escapeHtml(cls.classCode) +
      ' · <strong>Anonim Kayıt:</strong> ' + escapeHtml(cls.summary.studentCount) +
      ' · <strong>Ort. İlerleme:</strong> %' + escapeHtml(cls.summary.averageProgressPercent) +
      ' · <strong>Güvenlik Kontrolü:</strong> %' + escapeHtml(cls.summary.safetyPassRatePercent) +
     '</div>' +
     '<table class="tfd-table">' +
      '<thead><tr><th>Anonim Kod</th><th>Şablon</th><th>İlerleme</th><th>Durum</th></tr></thead>' +
      '<tbody>' +
       cls.students.map(function(s){
        return '<tr><td><code>' + escapeHtml(s.anonId) + '</code></td><td>' + escapeHtml(s.projectTemplate) + '</td><td>%' + escapeHtml(s.progressPercent) + ' (' + escapeHtml(s.completedSteps + '/' + s.totalSteps) + ')</td><td>' + escapeHtml(s.statusLabel) + '</td></tr>';
       }).join('') +
      '</tbody>' +
     '</table>' +
     '<div class="tfd-muted">Gerçek öğrenci adı, e-posta veya kişisel kimlik bilgisi içermez.</div>' +
    '</div>';
  }

  if(flagId === 'creditEstimator'){
   const actionKey = st.creditAction || 'photo_vision';
   const est = estimateFreeFirstAndCredits(actionKey, {
    completedProjectsCount: st.firstProjectUsed ? 1 : 0
   });
   return '' +
    '<div class="tfd-demo" data-tfd-demo="creditEstimator">' +
     '<div class="tfd-demo-row">' +
      '<label>İşlem Türü ' +
       '<select data-tfd-action="credit-type">' +
        Object.keys(CREDIT_MODELS).map(function(k){
         return '<option value="' + escapeHtml(k) + '"' + (k === actionKey ? ' selected' : '') + '>' + escapeHtml(CREDIT_MODELS[k].label) + '</option>';
        }).join('') +
       '</select>' +
      '</label>' +
      '<label class="tfd-check"><input type="checkbox" data-tfd-action="credit-used"' + (st.firstProjectUsed ? ' checked' : '') + '> İlk proje hakkı kullanıldı</label>' +
     '</div>' +
     '<div class="tfd-meta-line">' +
      '<strong>İlk Proje Ücretsiz:</strong> ' + (est.freeFirstProjectEligible ? 'Uygun (0 kredi)' : 'Kullanılmış') +
      ' · <strong>Tahmini Kredi:</strong> ' + escapeHtml(est.estimatedCredits) +
      ' · <strong>Aralık:</strong> ' + escapeHtml(est.estimatedUsdRange.formatted) +
      ' · <strong>Kullanıcı Onayı:</strong> Zorunlu' +
     '</div>' +
     '<div class="tfd-muted">' + escapeHtml(est.confirmationPrompt) + '</div>' +
    '</div>';
  }

  return '';
 }

 function renderExperimentsPanel(project, uiState){
  const flags = getFlags();
  const activeCount = FLAG_ORDER.filter(function(k){ return !!flags[k]; }).length;
  const projTitle = project && project.title ? project.title : 'Aktif Proje';

  const cardsHtml = FLAG_ORDER.map(function(flagId){
   const def = FLAG_DEFINITIONS[flagId];
   const enabled = !!flags[flagId];
   return '' +
    '<section class="tfd-card' + (enabled ? ' is-on' : ' is-off') + '" data-tfd-card="' + escapeHtml(flagId) + '">' +
     '<header class="tfd-card-head">' +
      '<div>' +
       '<h4 class="tfd-card-title">' + escapeHtml(def.title) + '</h4>' +
       '<p class="tfd-card-desc">' + escapeHtml(def.shortDesc) + '</p>' +
      '</div>' +
      '<label class="tfd-switch">' +
       '<input type="checkbox" data-tfd-flag="' + escapeHtml(flagId) + '"' + (enabled ? ' checked' : '') + '>' +
       '<span>' + (enabled ? 'Açık' : 'Kapalı') + '</span>' +
      '</label>' +
     '</header>' +
     '<div class="tfd-card-note">' + escapeHtml(def.safetyNote) + '</div>' +
     (enabled
      ? renderDemoBody(flagId, project, uiState)
      : '<div class="tfd-off-state">Varsayılan kapalı — canlı mini önizleme yalnızca anahtar açıldığında yüklenir.</div>') +
    '</section>';
  }).join('');

  return '' +
   '<div class="tfd-exp-panel" data-tfd-root="1">' +
    '<style>' +
     '.tfd-exp-panel{font:14px/1.45 system-ui,-apple-system,sans-serif;color:#193830;background:#fffdf5;border:1px solid #c2c8b9;border-radius:10px;padding:16px;max-width:860px}' +
     '.tfd-banner{background:#f4ebd4;border:1px solid #d7be7a;border-radius:8px;padding:10px 12px;margin-bottom:12px;font-size:13px;color:#4f3a0e}' +
     '.tfd-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}' +
     '.tfd-head h3{margin:0;font-size:17px}' +
     '.tfd-btn{background:#193830;color:#fffdf5;border:0;border-radius:6px;padding:7px 12px;cursor:pointer;font-size:13px}' +
     '.tfd-btn-sec{background:#e8e4d5;color:#193830;border:1px solid #c2c8b9}' +
     '.tfd-card{border:1px solid #d5d8ca;border-radius:8px;padding:12px;margin-bottom:10px;background:#ffffff}' +
     '.tfd-card.is-on{border-color:#1f6f4f;background:#f9fcf9}' +
     '.tfd-card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}' +
     '.tfd-card-title{margin:0 0 4px;font-size:15px}' +
     '.tfd-card-desc{margin:0;color:#415b53;font-size:13px}' +
     '.tfd-card-note{margin-top:6px;font-size:12px;color:#5a6e67}' +
     '.tfd-switch{display:inline-flex;align-items:center;gap:6px;font-weight:600;white-space:nowrap;cursor:pointer}' +
     '.tfd-off-state{margin-top:8px;padding:8px;border-radius:6px;background:#f3f0e6;color:#5a6e67;font-size:12px}' +
     '.tfd-demo{margin-top:10px;padding-top:10px;border-top:1px dashed #c2c8b9}' +
     '.tfd-demo-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px}' +
     '.tfd-meta-line{margin:6px 0;font-size:13px}' +
     '.tfd-muted{color:#5a6e67;font-size:12px;margin-top:6px}' +
     '.tfd-warn{background:#fcebe8;color:#8c2818;padding:8px;border-radius:6px;font-size:12px;margin-top:6px}' +
     '.tfd-ok{background:#e6f4ec;color:#1b5c3f;padding:8px;border-radius:6px;font-size:12px;margin-top:6px}' +
     '.tfd-pre{background:#f3f0e6;border:1px solid #d5d8ca;border-radius:6px;padding:8px;font-size:11px;overflow:auto;max-height:160px}' +
     '.tfd-svg{width:100%;max-width:340px;height:auto;display:block;margin:6px 0;border:1px solid #d5d8ca;border-radius:6px}' +
     '.tfd-mini-card{border:1px solid #d5d8ca;border-radius:6px;padding:8px;margin-top:6px;background:#fffdf5}' +
     '.tfd-mini-head{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:4px}' +
     '.tfd-badge{background:#e8e4d5;color:#193830;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600}' +
     '.tfd-table{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}' +
     '.tfd-table th,.tfd-table td{border:1px solid #d5d8ca;padding:5px 7px;text-align:left}' +
     '.tfd-table th{background:#f3f0e6}' +
     '.tfd-list{margin:6px 0 0;padding-left:18px;font-size:12px;color:#8c2818}' +
     '.tfd-check{display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer}' +
    '</style>' +
    '<div class="tfd-banner" data-tfd-disclaimer="1"><strong>Bilgilendirme:</strong> ' + escapeHtml(PROTOTYPE_DISCLAIMER) + '</div>' +
    '<div class="tfd-head">' +
     '<div>' +
      '<h3>İleri Ürün Deneyleri · Özellik Anahtarları (' + activeCount + '/' + FLAG_ORDER.length + ' açık)</h3>' +
      '<div class="tfd-muted">Proje: ' + escapeHtml(projTitle) + ' · Tüm deneyler varsayılan olarak kapalıdır.</div>' +
     '</div>' +
     '<button type="button" class="tfd-btn tfd-btn-sec" data-tfd-action="reset">Tümünü Sıfırla (Kapalı)</button>' +
    '</div>' +
    cardsHtml +
   '</div>';
 }

 function bindExperimentsPanel(container, project, onChange){
  if(!container) return null;

  if(typeof container._tfdCleanup === 'function'){
   container._tfdCleanup();
  }

  const uiState = {
   roomMm: null,
   localShareApproved: false,
   localShareLastResult: null,
   creditAction: 'photo_vision',
   firstProjectUsed: false
  };

  function rerender(){
   container.innerHTML = renderExperimentsPanel(project, uiState);
  }

  function notify(detail){
   if(typeof onChange === 'function'){
    try{
     onChange(getFlags(), detail || {});
    }catch(_){}
   }
  }

  function handleChange(ev){
   const target = ev && ev.target;
   if(!target) return;

   const flagAttr = target.getAttribute('data-tfd-flag');
   if(flagAttr){
    setFlag(flagAttr, !!target.checked);
    rerender();
    notify({ type: 'toggle', flag: flagAttr, enabled: !!target.checked });
    return;
   }

   const action = target.getAttribute('data-tfd-action');
   if(action === 'share-approve'){
    uiState.localShareApproved = !!target.checked;
    rerender();
    notify({ type: 'localShareApproval', approved: uiState.localShareApproved });
    return;
   }
   if(action === 'credit-type'){
    uiState.creditAction = target.value || 'photo_vision';
    rerender();
    notify({ type: 'creditAction', actionType: uiState.creditAction });
    return;
   }
   if(action === 'credit-used'){
    uiState.firstProjectUsed = !!target.checked;
    rerender();
    notify({ type: 'creditFirstUsed', firstProjectUsed: uiState.firstProjectUsed });
    return;
   }

   const roomField = target.getAttribute('data-tfd-room');
   if(roomField){
    const val = safeNum(target.value);
    if(val && val >= 800){
     uiState.roomMm = Object.assign({}, uiState.roomMm || {});
     uiState.roomMm[roomField] = val;
     rerender();
     notify({ type: 'roomResize', roomMm: Object.assign({}, uiState.roomMm) });
    }
   }
  }

  function handleClick(ev){
   const target = ev && ev.target && ev.target.closest ? ev.target.closest('[data-tfd-action]') : (ev && ev.target);
   if(!target) return;
   const action = target.getAttribute('data-tfd-action');
   if(action === 'reset'){
    resetFlags();
    uiState.localShareLastResult = null;
    uiState.localShareApproved = false;
    rerender();
    notify({ type: 'reset' });
    return;
   }
   if(action === 'share-generate'){
    uiState.localShareLastResult = createApprovedLocalSharePacket(project, {
     userApproved: uiState.localShareApproved
    });
    rerender();
    notify({ type: 'localShareGenerate', result: uiState.localShareLastResult });
   }
  }

  rerender();
  container.addEventListener('change', handleChange);
  container.addEventListener('click', handleClick);

  function unbind(){
   container.removeEventListener('change', handleChange);
   container.removeEventListener('click', handleClick);
   delete container._tfdCleanup;
  }

  container._tfdCleanup = unbind;

  return {
   unbind: unbind,
   refresh: rerender,
   getFlags: getFlags
  };
 }

 return {
  PROTOTYPE_DISCLAIMER: PROTOTYPE_DISCLAIMER,
  FLAG_ORDER: FLAG_ORDER.slice(),
  getFlagDefinitions: getFlagDefinitions,
  getFlags: getFlags,
  isFlagEnabled: isFlagEnabled,
  setFlag: setFlag,
  resetFlags: resetFlags,
  probeWebXR: probeWebXR,
  probeWebXRAsync: probeWebXRAsync,
  getScaledRoomPreview: getScaledRoomPreview,
  createApprovedLocalSharePacket: createApprovedLocalSharePacket,
  getSampleMarketplaceCatalog: getSampleMarketplaceCatalog,
  blueprintToTrialProject: blueprintToTrialProject,
  getAnonymousClassSample: getAnonymousClassSample,
  estimateFreeFirstAndCredits: estimateFreeFirstAndCredits,
  renderExperimentsPanel: renderExperimentsPanel,
  bindExperimentsPanel: bindExperimentsPanel
 };
})();
