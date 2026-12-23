window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 07 · Kesim Planı, Fire ve Bütçe Motoru
// - BOM üretimi (levha, kereste, donanım, sarf, dış hizmet)
// - 1D boy kesim yerleşimi (sezgisel FFD, kerf, baş tıraş, artık yeniden kullanım)
// - 2D levha kesim yerleşimi (giyotin şerit sezgisel, lif yönü / dönme izni, artık plaka)
// - Şeffaf düzenlenebilir fiyat defteri ve bütçe (eksik fiyat ASLA 0 sayılmaz; Kendin Yap vs Hazır Montaj ayrımı)
window.TALAS.final.kesim = (function(){
 'use strict';

 const PRICE_BOOK_KEY = 'talas.final.fiyat_defteri.1';

 const ALGORITHMS = {
  ONE_D: 'sezgisel_ffd',
  TWO_D: 'sezgisel_serit'
 };

 const LABELS = {
  ONE_D: 'Sezgisel yerleşim (garantili optimum değildir)',
  TWO_D: 'Sezgisel 2D yerleşim (garantili optimum değildir)'
 };

 const PANEL_MATERIAL_RE = /kontrplak|plywood|mdf|sunta|osb|melamin|plaka|levha|panel|hdf|duralit/i;
 const LUMBER_MATERIAL_RE = /masif|kereste|cam|pine|birch|oak|dark|mese|kayin|ceviz|ladin|kavak|disbudak|cita|dikme|lumber/i;
 const LUMBER_NAME_RE = /ayak|kayıt|kayit|çıta|cita|dikme|kiriş|kiris|çerçeve|cerceve|travers|bacak/i;

 const DEFAULT_UPDATED_AT = '2026-01-15';
 const DEFAULT_USER_SOURCE = 'TALAŞ başlangıç referansı (düzenlenebilir)';

 const DEFAULT_PRICE_BOOK_DATA = {
  // Levha malzemeleri (varsayılan 18 mm referans plaka fiyatı; kalınlık değişiminde orantılı güncellenir)
  hus_kontrplak: { label: 'Huş Kontrplak (2440×1220)', value: 2850, unit: 'plaka', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE, referenceThicknessMm: 18 },
  mdf_lam:       { label: 'MDF Lam (2440×1220)',       value: 1750, unit: 'plaka', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE, referenceThicknessMm: 18 },
  mdf:           { label: 'Ham MDF (2440×1220)',       value: 1450, unit: 'plaka', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE, referenceThicknessMm: 18 },
  suntalam:      { label: 'Suntalam (2440×1220)',      value: 1350, unit: 'plaka', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE, referenceThicknessMm: 18 },
  kontrplak:     { label: 'Standart Kontrplak',        value: 2200, unit: 'plaka', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE, referenceThicknessMm: 18 },

  // Masif kereste (₺ / m³)
  cam_masif:     { label: 'Masif Çam Kereste',         value: 22000, unit: 'm3', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  kayin_masif:   { label: 'Masif Kayın / Huş',         value: 34000, unit: 'm3', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  mese_masif:    { label: 'Masif Meşe Kereste',        value: 58000, unit: 'm3', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  ceviz_masif:   { label: 'Masif Ceviz Kereste',       value: 88000, unit: 'm3', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  masif_genel:   { label: 'Genel Masif Ahşap',         value: 28000, unit: 'm3', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },

  // Donanım
  hw_kavela:     { label: 'Ahşap Kavela (Ø8/Ø10)',     value: 3.5, unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_civata:     { label: 'M8 Gövde Cıvatası + Pul/Somun', value: 18, unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_vida:       { label: 'Ahşap Montaj Vidası',       value: 2.5, unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_braket:     { label: 'L Gönye Bağlantı Braketi',  value: 24,  unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_minifiks:   { label: 'Minifiks Bağlantı Seti',    value: 16,  unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_ray:        { label: 'Teleskopik Çekmece Rayı (çift)', value: 260, unit: 'cift', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_mentese:    { label: 'Tas Menteşe',               value: 65,  unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_dubel:      { label: 'Duvar Dübeli + Vida Seti',  value: 12,  unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  hw_montaj_seti:{ label: 'Hazır Kit Montaj & Sabitleme Donanımı', value: 190, unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },

  // Sarf malzemeleri
  cons_tutkal:     { label: 'D3 PVA Ahşap Tutkalı (500 ml)', value: 195, unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  cons_zimpara:    { label: 'Zımpara Yaprağı (120/180/240)', value: 22,  unit: 'adet', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  cons_yag:        { label: 'Doğal Ahşap Yağı / Yüzey İşlem', value: 180, unit: 'm2',   currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  cons_kenar_bant: { label: 'Kenar Bandı (PVC / Ahşap)',      value: 18,  unit: 'm',    currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },

  // Hazır montaj kitleri (şablon bazlı referans — kullanıcı düzenleyebilir veya null bırakabilir)
  ready_kit_tezgah:  { label: 'Hazır Demonte Çalışma Tezgâhı Kiti', value: 7800, unit: 'kit', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  ready_kit_raf:     { label: 'Hazır Demonte Duvar / Kitap Rafı Kiti', value: 2400, unit: 'kit', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  ready_kit_kutu:    { label: 'Hazır Demonte Ahşap Kutu Kiti', value: 950, unit: 'kit', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  ready_kit_cerceve: { label: 'Hazır Demonte Çerçeve Kiti', value: 650, unit: 'kit', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  ready_kit_cekmece: { label: 'Hazır Demonte Çekmece Modülü Kiti', value: 2100, unit: 'kit', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  ready_kit_masa:    { label: 'Hazır Demonte Çalışma Masası Kiti', value: 6200, unit: 'kit', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE },
  ready_kit_genel:   { label: 'Hazır Demonte Mobilya Kiti', value: 3200, unit: 'kit', currency: 'TRY', updatedAt: DEFAULT_UPDATED_AT, userSource: DEFAULT_USER_SOURCE }
 };

 function deepClone(v){
  return JSON.parse(JSON.stringify(v));
 }

 function nowIso(){
  return new Date().toISOString();
 }

 function roundMm(v){
  return Math.round(Number(v) * 1000) / 1000;
 }

 function round2(v){
  return Math.round(Number(v) * 100) / 100;
 }

 function round4(v){
  return Math.round(Number(v) * 10000) / 10000;
 }

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;');
 }

 // Eksik deger ASLA 0 yapilmaz; yalnizca gecerli sonlu sayi doner, aksi halde null.
 function parseStrictNumber(raw){
  if(raw === null || raw === undefined || raw === '') return null;
  if(typeof raw === 'boolean') return null;
  if(typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
  if(!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
 }

 function parsePositiveNumber(raw){
  const n = parseStrictNumber(raw);
  return (n !== null && n > 0) ? n : null;
 }

 function parseNonNegativePrice(raw){
  const n = parseStrictNumber(raw);
  return (n !== null && n >= 0) ? n : null;
 }

 // Fiyat defteri girdisini standart { value, unit, currency, updatedAt, userSource } sekline getirir.
 // null / undefined / bos deger ASLA 0'a cevrilmez!
 function normalizePriceEntry(raw, fallback){
  const fb = fallback || {};
  if(raw === null || raw === undefined){
   return {
    key: fb.key || '',
    label: fb.label || fb.key || 'Kalem',
    value: null,
    unit: fb.unit || 'adet',
    currency: fb.currency || 'TRY',
    updatedAt: fb.updatedAt || null,
    userSource: fb.userSource || ''
   };
  }
  if(typeof raw === 'number' || typeof raw === 'string'){
   return {
    key: fb.key || '',
    label: fb.label || fb.key || 'Kalem',
    value: parseNonNegativePrice(raw),
    unit: fb.unit || 'adet',
    currency: fb.currency || 'TRY',
    updatedAt: fb.updatedAt || nowIso(),
    userSource: fb.userSource || 'Kullanıcı girişi'
   };
  }
  const hasExplicitValue = Object.prototype.hasOwnProperty.call(raw, 'value');
  const val = hasExplicitValue ? parseNonNegativePrice(raw.value) : (fb.value !== undefined ? parseNonNegativePrice(fb.value) : null);
  const out = {
   key: raw.key || fb.key || '',
   label: raw.label || fb.label || raw.key || fb.key || 'Kalem',
   value: val,
   unit: raw.unit || fb.unit || 'adet',
   currency: raw.currency || fb.currency || 'TRY',
   updatedAt: raw.updatedAt !== undefined ? raw.updatedAt : (fb.updatedAt || null),
   userSource: raw.userSource !== undefined ? String(raw.userSource) : (fb.userSource || '')
  };
  if(raw.referenceThicknessMm !== undefined && raw.referenceThicknessMm !== null){
   const rt = parsePositiveNumber(raw.referenceThicknessMm);
   if(rt !== null) out.referenceThicknessMm = rt;
  }else if(!hasExplicitValue && fb.referenceThicknessMm){
   out.referenceThicknessMm = fb.referenceThicknessMm;
  }
  return out;
 }

 function createPriceBook(overrides, opts){
  const cfg = opts || {};
  const book = {};
  if(cfg.includeDefaults !== false){
   Object.keys(DEFAULT_PRICE_BOOK_DATA).forEach(k => {
    book[k] = normalizePriceEntry(DEFAULT_PRICE_BOOK_DATA[k], { key: k });
   });
   // Cekirdek/maliyet.js icindeki kullanici kereste fiyatlari varsa senkronize et
   if(cfg.syncFromMaliyet !== false && window.TALAS && window.TALAS.maliyet && typeof window.TALAS.maliyet.getSettings === 'function'){
    try{
     const ms = window.TALAS.maliyet.getSettings();
     if(ms && ms.prices){
      if(Number.isFinite(ms.prices.pine))  book.cam_masif.value = ms.prices.pine;
      if(Number.isFinite(ms.prices.birch)) book.kayin_masif.value = ms.prices.birch;
      if(Number.isFinite(ms.prices.oak))   book.mese_masif.value = ms.prices.oak;
      if(Number.isFinite(ms.prices.dark))  book.ceviz_masif.value = ms.prices.dark;
     }
     if(ms && Number.isFinite(ms.finishPerM2)){
      book.cons_yag.value = ms.finishPerM2;
     }
    }catch(_){}
   }
  }
  if(overrides && typeof overrides === 'object'){
   Object.keys(overrides).forEach(k => {
    const existing = book[k] || { key: k, label: k };
    const ov = overrides[k];
    if(ov === null || ov === undefined){
     book[k] = normalizePriceEntry({ value: null }, existing);
    }else if(typeof ov === 'object'){
     // Kullanici kendi birim fiyatini verdiginde varsayilan referenceThicknessMm gizli carpan olarak sizmasin
     const baseMeta = Object.assign({}, existing);
     if(Object.prototype.hasOwnProperty.call(ov, 'value') && !Object.prototype.hasOwnProperty.call(ov, 'referenceThicknessMm')){
      delete baseMeta.referenceThicknessMm;
     }
     book[k] = normalizePriceEntry(ov, baseMeta);
    }else{
     const baseMeta = Object.assign({}, existing);
     delete baseMeta.referenceThicknessMm;
     book[k] = normalizePriceEntry(ov, baseMeta);
    }
    book[k].key = k;
   });
  }
  return book;
 }

 function setPriceEntry(priceBook, key, entry){
  if(!priceBook || typeof priceBook !== 'object' || !key) return null;
  const existing = priceBook[key] || { key, label: key };
  const baseMeta = Object.assign({}, existing);
  if(entry && typeof entry === 'object' && Object.prototype.hasOwnProperty.call(entry, 'value') && !Object.prototype.hasOwnProperty.call(entry, 'referenceThicknessMm')){
   delete baseMeta.referenceThicknessMm;
  }
  const norm = normalizePriceEntry(entry, baseMeta);
  norm.key = key;
  priceBook[key] = norm;
  return norm;
 }

 function getPriceEntry(priceBook, key){
  if(!priceBook || !key || !Object.prototype.hasOwnProperty.call(priceBook, key)) return null;
  return priceBook[key];
 }

 function savePriceBook(priceBook){
  try{
   localStorage.setItem(PRICE_BOOK_KEY, JSON.stringify(priceBook || {}));
   return { ok: true };
  }catch(err){
   return { ok: false, error: err && err.message ? err.message : 'Fiyat defteri kaydedilemedi' };
  }
 }

 function loadPriceBook(){
  try{
   const raw = localStorage.getItem(PRICE_BOOK_KEY);
   if(raw){
    const parsed = JSON.parse(raw);
    if(parsed && typeof parsed === 'object') return createPriceBook(parsed);
   }
  }catch(_){}
  return createPriceBook();
 }

 // ===========================================================================
 // 1. KAPSAMLI BOM ÜRETİCİ (buildBomFromProject)
 // ===========================================================================

 function classifyPartCategory(part){
  const mat = String((part && part.material) || '').toLowerCase();
  const id = String((part && (part.id || part.kod)) || '');
  const name = String((part && (part.name || part.ad)) || '');
  const sz = (part && part.netSizeMm) || {};
  const w = parsePositiveNumber(sz.width !== undefined ? sz.width : part && part.en);
  const t = parsePositiveNumber(sz.thickness !== undefined ? sz.thickness : part && part.kalinlik);

  if(PANEL_MATERIAL_RE.test(mat)) return 'panel';
  if(LUMBER_MATERIAL_RE.test(mat)) return 'lumber';
  if(/^[AK]\d/i.test(id) || LUMBER_NAME_RE.test(name)) return 'lumber';
  if(t !== null && w !== null && t >= 25 && w <= 120) return 'lumber';
  return 'panel';
 }

 function computeEdgeLengthMm(lengthMm, widthMm, edges){
  if(!Array.isArray(edges) || edges.length === 0 || lengthMm === null || widthMm === null) return 0;
  let total = 0;
  edges.forEach(e => {
   const k = String(e || '').toLowerCase();
   if(k === 'on' || k === 'arka' || k === 'ust' || k === 'alt' || k === 'boy') total += lengthMm;
   else if(k === 'sol' || k === 'sag' || k === 'en') total += widthMm;
  });
  return total;
 }

 function extractOutsourcedOperations(project, routeResult){
  const projectOps = Array.isArray(project && project.operations) ? project.operations : [];
  const opById = {};
  projectOps.forEach(op => {
   if(op && op.id) opById[op.id] = op;
  });

  const out = [];
  const seen = {};

  function isDisarida(entry){
   if(!entry || typeof entry !== 'object') return false;
   const fields = [entry.route, entry.decision, entry.mode, entry.status, entry.executionMode, entry.action, entry.assignment];
   if(fields.some(f => String(f || '').toLowerCase() === 'disarida_hazirlat')) return true;
   if(entry.outsourced === true) return true;
   return false;
  }

  function pushOp(rawOp, sourceTag){
   const opId = rawOp.operationId || rawOp.opId || rawOp.id || ('svc-' + (out.length + 1));
   if(seen[opId]) return;
   seen[opId] = true;
   const base = opById[opId] || {};
   const costRaw = rawOp.outsourcedCostTry !== undefined ? rawOp.outsourcedCostTry
    : (rawOp.estimatedCostTry !== undefined ? rawOp.estimatedCostTry
    : (rawOp.costTry !== undefined ? rawOp.costTry : base.outsourcedCostTry));
   const estimatedCostTry = parseNonNegativePrice(costRaw);

   out.push({
    id: 'svc-' + opId,
    operationId: opId,
    title: rawOp.title || base.title || ('Dış Hizmet (' + opId + ')'),
    category: rawOp.category || base.category || 'islem',
    route: 'disarida_hazirlat',
    quantity: Math.max(1, Math.round(parsePositiveNumber(rawOp.quantity) || 1)),
    unit: rawOp.unit || 'islem',
    priceKey: 'svc_' + opId,
    fallbackPriceKey: 'svc_' + (rawOp.category || base.category || 'islem'),
    estimatedCostTry,
    reason: rawOp.reason || rawOp.note || '',
    source: sourceTag
   });
  }

  if(routeResult){
   const lists = [];
   if(Array.isArray(routeResult)) lists.push(routeResult);
   if(Array.isArray(routeResult.operations)) lists.push(routeResult.operations);
   if(Array.isArray(routeResult.steps)) lists.push(routeResult.steps);
   if(Array.isArray(routeResult.items)) lists.push(routeResult.items);
   if(Array.isArray(routeResult.routedOperations)) lists.push(routeResult.routedOperations);
   if(Array.isArray(routeResult.routes)) lists.push(routeResult.routes);

   lists.forEach(arr => {
    arr.forEach(item => {
     if(isDisarida(item)) pushOp(item, 'routeResult');
    });
   });

   const directOut = routeResult.outsourcedOperations || routeResult.outsourced || routeResult.disaridaHazirlat;
   if(Array.isArray(directOut)){
    directOut.forEach(item => {
     if(typeof item === 'string'){
      pushOp({ id: item }, 'routeResult');
     }else if(item && typeof item === 'object'){
      pushOp(item, 'routeResult');
     }
    });
   }
  }else{
   // routeResult verilmediyse yalnizca acikca disarida_hazirlat isaretli proje islemlerini al
   projectOps.forEach(op => {
    if(isDisarida(op)) pushOp(op, 'project.operations');
   });
  }

  return out;
 }

 function buildBomFromProject(project, routeResult, opts){
  const p = project || {};
  const parts = Array.isArray(p.parts) ? p.parts : [];
  const joints = Array.isArray(p.joints) ? p.joints : [];
  const operations = Array.isArray(p.operations) ? p.operations : [];

  const panels = [];
  const lumber = [];

  let totalPartCount = 0;
  let totalVolumeM3 = 0;
  let totalPanelAreaM2 = 0;
  let totalSurfaceAreaM2 = 0;
  let totalEdgeBandM = 0;
  let hasMissingDimensions = false;

  parts.forEach((raw, idx) => {
   const sz = raw.netSizeMm || {};
   const qty = Math.max(1, Math.round(parsePositiveNumber(raw.quantity !== undefined ? raw.quantity : raw.adet) || 1));
   const lengthMm = parsePositiveNumber(sz.length !== undefined ? sz.length : raw.boy);
   const widthMm = parsePositiveNumber(sz.width !== undefined ? sz.width : raw.en);
   const thicknessMm = parsePositiveNumber(sz.thickness !== undefined ? sz.thickness : raw.kalinlik);
   const hasCompleteDims = lengthMm !== null && widthMm !== null && thicknessMm !== null;
   if(!hasCompleteDims) hasMissingDimensions = true;

   const areaM2 = hasCompleteDims ? round4((qty * lengthMm * widthMm) / 1e6) : null;
   const surfaceAreaM2 = hasCompleteDims
    ? round4((qty * 2 * (lengthMm * widthMm + lengthMm * thicknessMm + widthMm * thicknessMm)) / 1e6)
    : null;
   const volumeM3 = hasCompleteDims ? (qty * lengthMm * widthMm * thicknessMm) / 1e9 : null;
   const edges = Array.isArray(raw.edges) ? raw.edges.slice() : [];
   const edgeM = hasCompleteDims ? round2((qty * computeEdgeLengthMm(lengthMm, widthMm, edges)) / 1000) : 0;

   totalPartCount += qty;
   if(volumeM3 !== null) totalVolumeM3 += volumeM3;
   if(surfaceAreaM2 !== null) totalSurfaceAreaM2 += surfaceAreaM2;
   totalEdgeBandM += edgeM;

   const cat = classifyPartCategory(raw);
   const entry = {
    id: raw.id || raw.kod || ('P' + String(idx + 1).padStart(2, '0')),
    partId: raw.id || raw.kod || ('P' + String(idx + 1).padStart(2, '0')),
    name: raw.name || raw.ad || 'Parça',
    category: cat,
    quantity: qty,
    material: raw.material || 'belirsiz',
    lengthMm,
    widthMm,
    thicknessMm,
    grain: raw.grain || 'boyuna',
    edges,
    edgeBandLengthM: edgeM,
    areaM2,
    surfaceAreaM2,
    volumeM3,
    hasCompleteDims,
    missingDimensions: !hasCompleteDims,
    representative: !!raw.representative
   };

   if(cat === 'panel'){
    if(areaM2 !== null) totalPanelAreaM2 += areaM2;
    panels.push(entry);
   }else{
    lumber.push(entry);
   }
  });

  // Donanım (hardware[]) türetimi — joints[], parts[], operations[], templateId üzerinden
  const hwMap = {};
  function addHardware(priceKey, name, quantity, unit, meta){
   if(!hwMap[priceKey]){
    hwMap[priceKey] = {
     id: 'hw-' + priceKey.replace(/^hw_/, ''),
     priceKey,
     name,
     quantity: 0,
     unit: unit || 'adet',
     verified: meta && meta.verified !== undefined ? !!meta.verified : true,
     sourceJointIds: [],
     note: (meta && meta.note) || ''
    };
   }
   hwMap[priceKey].quantity += Math.max(0, Number(quantity) || 0);
   if(meta && meta.jointId && !hwMap[priceKey].sourceJointIds.includes(meta.jointId)){
    hwMap[priceKey].sourceJointIds.push(meta.jointId);
   }
   if(meta && meta.verified === false) hwMap[priceKey].verified = false;
  }

  const partQtyMap = {};
  parts.forEach(pt => {
   const pid = pt.id || pt.kod;
   if(pid) partQtyMap[pid] = Math.max(1, Math.round(Number(pt.quantity || pt.adet) || 1));
  });

  joints.forEach(j => {
   const jt = String((j && j.type) || '').toLowerCase();
   const jParts = Array.isArray(j && j.parts) ? j.parts : [];
   const linkedQty = jParts.reduce((s, pid) => s + (partQtyMap[pid] || 1), 0);
   const baseConn = Math.max(4, linkedQty * 2);

   if(/kavela/.test(jt)){
    addHardware('hw_kavela', 'Ahşap Kavela (Ø8/Ø10)', j.count || (baseConn * 2), 'adet', { jointId: j.id, verified: j.verified !== false, note: j.note });
   }
   if(/civata|cıvata|bolt/.test(jt)){
    addHardware('hw_civata', 'M8 Gövde Cıvatası + Pul/Somun', j.boltCount || Math.max(8, linkedQty), 'adet', { jointId: j.id, verified: j.verified !== false, note: j.note });
   }
   if(/minifiks|eksantrik/.test(jt)){
    addHardware('hw_minifiks', 'Minifiks Bağlantı Seti', j.count || baseConn, 'adet', { jointId: j.id, verified: j.verified !== false, note: j.note });
   }
   if(/vida/.test(jt)){
    addHardware('hw_vida', 'Ahşap Montaj Vidası', j.count || (baseConn * 2), 'adet', { jointId: j.id, verified: j.verified !== false, note: j.note });
   }
   if(/braket|kose|köşe|gonye/.test(jt)){
    addHardware('hw_braket', 'L Gönye Bağlantı Braketi', j.count || Math.max(4, linkedQty), 'adet', { jointId: j.id, verified: j.verified !== false, note: j.note });
   }
   if(/ray|slide/.test(jt)){
    addHardware('hw_ray', 'Teleskopik Çekmece Rayı (çift)', j.count || 1, 'cift', { jointId: j.id, verified: j.verified !== false, note: j.note });
   }
   if(/mentese|menteşe/.test(jt)){
    addHardware('hw_mentese', 'Tas Menteşe', j.count || 2, 'adet', { jointId: j.id, verified: j.verified !== false, note: j.note });
   }
   if(jt === 'bilinmiyor' || !jt){
    addHardware('hw_vida', 'Bağlantı Elemanı (Birleşim belirsiz — onay gerekli)', baseConn, 'adet', { jointId: j.id, verified: false, note: j.note || 'Gizli bağlantı doğrulanmadı' });
   }
  });

  // Şablon ve işlem bazlı ek donanımlar
  if(p.templateId === 'cekmece' && !hwMap.hw_ray){
   const drawerCount = parsePositiveNumber(p.measurements && p.measurements.cekmece_adet && p.measurements.cekmece_adet.valueMm) || 1;
   addHardware('hw_ray', 'Teleskopik Çekmece Rayı (çift)', Math.round(drawerCount), 'cift', { note: 'Çekmece şablonundan türetildi' });
  }
  if((p.templateId === 'tezgah' || p.templateId === 'masa') && !hwMap.hw_vida){
   addHardware('hw_vida', 'Tabla Sabitleme ve Montaj Vidası', Math.max(16, totalPartCount * 2), 'adet', { note: 'Tabla ve kayıt sabitleme' });
  }
  if(p.templateId === 'raf' && !hwMap.hw_braket && !hwMap.hw_kavela){
   addHardware('hw_braket', 'Raf Taşıyıcı L Braket / Pim', Math.max(6, totalPartCount * 2), 'adet', { note: 'Raf montajı için' });
  }
  const hasWallMount = operations.some(op => /duvar|sabitle|dübel|dubel/i.test(String(op.title || '')));
  if(hasWallMount && !hwMap.hw_dubel){
   addHardware('hw_dubel', 'Duvar Dübeli + Vida Seti', 4, 'adet', { note: 'Duvara sabitleme işleminden türetildi' });
  }
  if(Array.isArray(p.hardware)){
   p.hardware.forEach((h, i) => {
    const key = h.priceKey || ('hw_ozel_' + (i + 1));
    addHardware(key, h.name || 'Özel Donanım', h.quantity || 1, h.unit || 'adet', { verified: h.verified !== false, note: h.note || '' });
   });
  }

  const hardware = Object.values(hwMap);

  // Sarf malzemeleri (consumables[])
  const consumables = [];
  const hasGluing = joints.length > 0 || operations.some(op => /yapıştır|yapistir|montaj|tutkal|sıkma|sikma/i.test(String(op.title || '') + ' ' + String(op.category || '')));
  if(hasGluing || parts.length > 1){
   const glueBottles = Math.max(1, Math.ceil((totalSurfaceAreaM2 || 1) / 6));
   consumables.push({
    id: 'cons-tutkal',
    priceKey: 'cons_tutkal',
    name: 'D3 PVA Ahşap Tutkalı (500 ml)',
    quantity: glueBottles,
    unit: 'adet',
    note: 'Birleşim ve laminasyon sarfı'
   });
  }

  const hasFinishOrParts = parts.length > 0 || operations.some(op => /zımpara|zimpara|yağ|yag|yuzey|yüzey|cila/i.test(String(op.title || '') + ' ' + String(op.category || '')));
  if(hasFinishOrParts){
   const sandCount = totalSurfaceAreaM2 > 0 ? Math.max(2, Math.ceil(totalSurfaceAreaM2 * 1.5)) : 2;
   consumables.push({
    id: 'cons-zimpara',
    priceKey: 'cons_zimpara',
    name: 'Zımpara Yaprağı (120 / 180 / 240)',
    quantity: sandCount,
    unit: 'adet',
    note: 'Yüzey hazırlık sarfı'
   });

   consumables.push({
    id: 'cons-yag',
    priceKey: 'cons_yag',
    name: 'Doğal Ahşap Yağı / Yüzey İşlem',
    quantity: totalSurfaceAreaM2 > 0 ? round2(totalSurfaceAreaM2) : null,
    unit: 'm2',
    missingDimensions: totalSurfaceAreaM2 <= 0 && hasMissingDimensions,
    note: 'Toplam net yüzey alanına göre (m²)'
   });
  }

  if(totalEdgeBandM > 0){
   consumables.push({
    id: 'cons-kenar-bant',
    priceKey: 'cons_kenar_bant',
    name: 'Kenar Bandı (PVC / Ahşap)',
    quantity: round2(totalEdgeBandM * 1.1), // %10 uç kesim payı
    unit: 'm',
    note: 'Net ' + round2(totalEdgeBandM) + ' m + %10 kesim payı'
   });
  }

  // Dış hizmetler (outsourcedServices[]) — routeResult'ta disarida_hazirlat olarak isaretlenen islemlerden
  const outsourcedServices = extractOutsourcedOperations(p, routeResult);

  return {
   projectId: p.id || null,
   projectTitle: p.title || 'Proje',
   templateId: p.templateId || 'serbest',
   mode: p.mode || 'sifirdan_uretim',
   panels,
   lumber,
   hardware,
   consumables,
   outsourcedServices,
   summary: {
    totalPartCount,
    panelCount: panels.reduce((s, x) => s + x.quantity, 0),
    lumberCount: lumber.reduce((s, x) => s + x.quantity, 0),
    hardwareLineCount: hardware.length,
    consumableLineCount: consumables.length,
    outsourcedCount: outsourcedServices.length,
    totalVolumeM3: round4(totalVolumeM3),
    totalPanelAreaM2: round4(totalPanelAreaM2),
    totalSurfaceAreaM2: round2(totalSurfaceAreaM2),
    totalEdgeBandM: round2(totalEdgeBandM),
    hasMissingDimensions
   }
  };
 }

 // ===========================================================================
 // 2. 1D BOY KESİM YERLEŞİMİ (plan1D — Sezgisel FFD)
 // ===========================================================================

 function expand1DPieces(lengthsMm){
  const pieces = [];
  const skipped = [];
  (lengthsMm || []).forEach((item, idx) => {
   if(typeof item === 'number' || typeof item === 'string'){
    const len = parsePositiveNumber(item);
    if(len !== null){
     pieces.push({ id: 'L' + String(idx + 1).padStart(2, '0'), name: 'Parça ' + (idx + 1), lengthMm: roundMm(len) });
    }else{
     skipped.push({ raw: item, reason: 'olcu_gecersiz' });
    }
    return;
   }
   if(item && typeof item === 'object'){
    const qty = Math.max(1, Math.round(parsePositiveNumber(item.quantity !== undefined ? item.quantity : item.adet) || 1));
    const rawLen = item.lengthMm !== undefined ? item.lengthMm
     : (item.netSizeMm && item.netSizeMm.length !== undefined ? item.netSizeMm.length
     : (item.length !== undefined ? item.length : item.boy));
    const len = parsePositiveNumber(rawLen);
    if(len === null){
     skipped.push({ id: item.id || item.kod || ('L' + (idx + 1)), name: item.name || item.ad || 'Parça', reason: 'olcu_eksik' });
     return;
    }
    const baseId = item.id || item.kod || ('L' + String(idx + 1).padStart(2, '0'));
    const baseName = item.name || item.ad || baseId;
    for(let q = 0; q < qty; q++){
     pieces.push({
      id: qty > 1 ? (baseId + '#' + (q + 1)) : baseId,
      partId: baseId,
      name: baseName,
      lengthMm: roundMm(len)
     });
    }
   }
  });
  return { pieces, skipped };
 }

 function normalize1DOffcuts(offcutsMm){
  const out = [];
  (offcutsMm || []).forEach((item, idx) => {
   if(typeof item === 'number' || typeof item === 'string'){
    const len = parsePositiveNumber(item);
    if(len !== null) out.push({ id: 'ART-' + (idx + 1), lengthMm: roundMm(len) });
   }else if(item && typeof item === 'object'){
    const len = parsePositiveNumber(item.lengthMm !== undefined ? item.lengthMm : item.length);
    if(len !== null) out.push({ id: item.id || ('ART-' + (idx + 1)), lengthMm: roundMm(len) });
   }
  });
  return out;
 }

 function plan1D(lengthsMm, opts){
  const cfg = opts || {};
  const stockLengthMm = parsePositiveNumber(cfg.stockLengthMm) || 2400;
  const kerfMm = Math.max(0, parseStrictNumber(cfg.kerfMm !== undefined ? cfg.kerfMm : cfg.kerf) ?? 3);
  const endTrimMm = Math.max(0, parseStrictNumber(cfg.endTrimMm !== undefined ? cfg.endTrimMm : cfg.trimMm) ?? 0);
  const trimBothEnds = cfg.trimBothEnds !== false;
  const trimOffcuts = !!cfg.trimOffcuts;
  const minReusableOffcutMm = Math.max(0, parseStrictNumber(cfg.minReusableOffcutMm) ?? 100);
  const rawOffcuts = normalize1DOffcuts(cfg.offcutsMm || cfg.offcuts);
  const reuseOffcuts = cfg.reuseOffcuts !== undefined ? !!cfg.reuseOffcuts : rawOffcuts.length > 0;

  const { pieces, skipped } = expand1DPieces(lengthsMm);
  // First-Fit Decreasing (FFD): buyukten kucuge sirala
  pieces.sort((a, b) => b.lengthMm - a.lengthMm);

  const endTrimPerBar = roundMm(trimBothEnds ? (2 * endTrimMm) : endTrimMm);
  const newStockUsable = roundMm(stockLengthMm - endTrimPerBar);

  // Kullanilmamis artik havuzu (en dar sigana oncelik vermek icin kucukten buyuge)
  const unusedOffcuts = reuseOffcuts
   ? rawOffcuts.slice().sort((a, b) => a.lengthMm - b.lengthMm)
   : [];

  const bars = [];
  const unplaced = [];

  function makeBar(source, rawLen, offcutId){
   const trimTotal = (source === 'offcut' && !trimOffcuts) ? 0 : endTrimPerBar;
   const usable = roundMm(rawLen - trimTotal);
   return {
    index: bars.length + 1,
    source, // 'offcut' | 'new_stock'
    offcutId: offcutId || null,
    rawLengthMm: roundMm(rawLen),
    endTrimTotalMm: trimTotal,
    usableLengthMm: usable,
    pieces: [],
    usedPieceLengthMm: 0
   };
  }

  function remainingSpaceIfAdded(bar, pieceLen){
   const k = bar.pieces.length;
   const minRequired = roundMm(bar.usedPieceLengthMm + pieceLen + k * kerfMm);
   if(minRequired <= bar.usableLengthMm + 1e-6){
    return roundMm(bar.usableLengthMm - minRequired);
   }
   return -1;
  }

  function addPieceToBar(bar, piece){
   const k = bar.pieces.length;
   const startMm = roundMm(bar.usedPieceLengthMm + k * kerfMm);
   const endMm = roundMm(startMm + piece.lengthMm);
   bar.pieces.push({
    id: piece.id,
    partId: piece.partId || piece.id,
    name: piece.name,
    lengthMm: piece.lengthMm,
    startMm,
    endMm
   });
   bar.usedPieceLengthMm = roundMm(bar.usedPieceLengthMm + piece.lengthMm);
  }

  for(const piece of pieces){
   let placed = false;

   // 1) Once acik artik cubuklarda dene (en az bosluk birakana)
   if(reuseOffcuts){
    let bestOpenOffcut = null;
    let bestRem = Infinity;
    for(const b of bars){
     if(b.source !== 'offcut') continue;
     const rem = remainingSpaceIfAdded(b, piece.lengthMm);
     if(rem >= 0 && rem < bestRem){
      bestRem = rem;
      bestOpenOffcut = b;
     }
    }
    if(bestOpenOffcut){
     addPieceToBar(bestOpenOffcut, piece);
     placed = true;
    }
   }

   // 2) Kullanilmamis mevcut artik cubuklardan en uygun olani ac (artik oncelikli!)
   if(!placed && reuseOffcuts && unusedOffcuts.length > 0){
    const trimForOffcut = trimOffcuts ? endTrimPerBar : 0;
    const fitIdx = unusedOffcuts.findIndex(o => (o.lengthMm - trimForOffcut) >= piece.lengthMm - 1e-6);
    if(fitIdx !== -1){
     const chosen = unusedOffcuts.splice(fitIdx, 1)[0];
     const bar = makeBar('offcut', chosen.lengthMm, chosen.id);
     bars.push(bar);
     addPieceToBar(bar, piece);
     placed = true;
    }
   }

   // 3) Acik yeni stok cubuklarda First-Fit dene
   if(!placed){
    for(const b of bars){
     if(b.source !== 'new_stock') continue;
     if(remainingSpaceIfAdded(b, piece.lengthMm) >= 0){
      addPieceToBar(b, piece);
      placed = true;
      break;
     }
    }
   }

   // 4) Yeni stok cubuk ac
   if(!placed){
    if(newStockUsable >= piece.lengthMm - 1e-6){
     const bar = makeBar('new_stock', stockLengthMm, null);
     bars.push(bar);
     addPieceToBar(bar, piece);
     placed = true;
    }else{
     unplaced.push(Object.assign({}, piece, { reason: 'stok_boyunu_asiyor' }));
    }
   }
  }

  // Her cubuk icin kesin kerf, kesim sayisi ve artik (offcutMm) hesabi
  // Ornek dogrulama: 1250 mm stok, 2 x 550 mm parca, 3 mm kerf -> 1250 - 2*550 - 2*3 = 144 mm artik!
  let totalRawMm = 0;
  let totalPieceLengthMm = 0;
  let totalKerfLossMm = 0;
  let totalEndTrimMm = 0;
  let totalOffcutMm = 0;
  let newStockCount = 0;
  let reusedOffcutCount = 0;
  const reusableOffcutsMm = [];

  bars.forEach((b, i) => {
   b.index = i + 1;
   const k = b.pieces.length;
   const sumLen = b.usedPieceLengthMm;
   let cutCount = 0;
   let kerfLossMm = 0;
   let offcutMm = 0;

   if(k === 0){
    offcutMm = b.usableLengthMm;
   }else{
    const remAfterInter = roundMm(b.usableLengthMm - sumLen - (k - 1) * kerfMm);
    if(remAfterInter >= kerfMm - 1e-6){
     // Son parcayi artiktan ayiran son testere kesimi dahildir (toplam k kesim, k * kerfMm)
     cutCount = k;
     kerfLossMm = roundMm(k * kerfMm);
     offcutMm = Math.max(0, roundMm(b.usableLengthMm - sumLen - kerfLossMm));
    }else if(remAfterInter > 1e-6){
     // Son artigin kalinligi bicak izinden kucuk: talas olur
     cutCount = k;
     kerfLossMm = roundMm((k - 1) * kerfMm + remAfterInter);
     offcutMm = 0;
    }else{
     // Son parca tam cubuk ucunda biter: son ayirma kesimi gerekmez
     cutCount = Math.max(0, k - 1);
     kerfLossMm = roundMm(cutCount * kerfMm);
     offcutMm = 0;
    }
   }

   b.cutCount = cutCount;
   b.kerfLossMm = kerfLossMm;
   b.offcutMm = offcutMm;
   b.reusableOffcut = offcutMm >= minReusableOffcutMm;
   b.efficiencyPct = b.rawLengthMm > 0 ? round2((sumLen / b.rawLengthMm) * 100) : 0;
   b.wastePct = round2(100 - b.efficiencyPct);

   totalRawMm += b.rawLengthMm;
   totalPieceLengthMm += sumLen;
   totalKerfLossMm += kerfLossMm;
   totalEndTrimMm += b.endTrimTotalMm;
   totalOffcutMm += offcutMm;
   if(b.source === 'offcut') reusedOffcutCount++;
   else newStockCount++;
   if(b.reusableOffcut) reusableOffcutsMm.push(offcutMm);
  });

  const efficiencyPct = totalRawMm > 0 ? round2((totalPieceLengthMm / totalRawMm) * 100) : 0;
  const wastePct = totalRawMm > 0 ? round2(100 - efficiencyPct) : 0;

  return {
   algorithm: ALGORITHMS.ONE_D,
   isGuaranteedOptimal: false,
   label: LABELS.ONE_D,
   stockLengthMm: roundMm(stockLengthMm),
   kerfMm: roundMm(kerfMm),
   endTrimMm: roundMm(endTrimMm),
   reuseOffcuts,
   bars,
   unplaced,
   skipped,
   newStockCount,
   reusedOffcutCount,
   totalBarCount: bars.length,
   placedPieceCount: pieces.length - unplaced.length,
   totalPieceLengthMm: roundMm(totalPieceLengthMm),
   totalKerfLossMm: roundMm(totalKerfLossMm),
   totalEndTrimMm: roundMm(totalEndTrimMm),
   totalOffcutMm: roundMm(totalOffcutMm),
   reusableOffcutsMm,
   unusedInputOffcutsMm: unusedOffcuts.map(o => o.lengthMm),
   efficiencyPct,
   wastePct
  };
 }

 // ===========================================================================
 // 3. 2D LEVHA KESİM YERLEŞİMİ (plan2D — Sezgisel Giyotin Şerit)
 // ===========================================================================

 function normalize2DParts(panelParts){
  const items = [];
  const skipped = [];
  (panelParts || []).forEach((p, idx) => {
   if(!p || typeof p !== 'object') return;
   const sz = p.netSizeMm || {};
   const qty = Math.max(1, Math.round(parsePositiveNumber(p.quantity !== undefined ? p.quantity : p.adet) || 1));
   const lengthMm = parsePositiveNumber(
    p.lengthMm !== undefined ? p.lengthMm
    : (sz.length !== undefined ? sz.length : (p.boy !== undefined ? p.boy : p.w))
   );
   const widthMm = parsePositiveNumber(
    p.widthMm !== undefined ? p.widthMm
    : (sz.width !== undefined ? sz.width : (p.en !== undefined ? p.en : p.h))
   );
   const kod = p.id || p.partId || p.kod || ('P' + String(idx + 1).padStart(2, '0'));
   const ad = p.name || p.ad || 'Panel';
   if(lengthMm === null || widthMm === null){
    skipped.push({ id: kod, name: ad, quantity: qty, reason: 'olcu_eksik' });
    return;
   }
   items.push({
    kod,
    ad,
    adet: qty,
    boy: roundMm(lengthMm),
    en: roundMm(widthMm),
    grain: p.grain || 'boyuna',
    aciSol: p.angleLeftDeg && p.angleLeftDeg !== 90 ? (p.angleLeftDeg + '°') : (p.aciSol || '')
   });
  });
  return { items, skipped };
 }

 function normalize2DOffcuts(offcuts){
  const out = [];
  (offcuts || []).forEach((o, idx) => {
   if(!o || typeof o !== 'object') return;
   const w = parsePositiveNumber(o.sheetW !== undefined ? o.sheetW : (o.widthMm !== undefined ? o.widthMm : (o.lengthMm !== undefined ? o.lengthMm : o.w)));
   const h = parsePositiveNumber(o.sheetH !== undefined ? o.sheetH : (o.heightMm !== undefined ? o.heightMm : o.h));
   if(w !== null && h !== null){
    out.push({ id: o.id || ('PLK-ART-' + (idx + 1)), sheetW: roundMm(w), sheetH: roundMm(h) });
   }
  });
  return out;
 }

 // Giyotin serit paketleyici (cekirdek/pafta.js ile birebir uyumlu veri yapisi + preferRotated secenegi)
 function runGuillotineStripPack(expandedPieces, sheetW, sheetH, kerf, trim, allowRotate, preferRotated, maxSheets){
  const usableW = Math.max(1, roundMm(sheetW - 2 * trim));
  const usableH = Math.max(1, roundMm(sheetH - 2 * trim));

  const sorted = expandedPieces.slice().sort((a, b) => {
   if(preferRotated && allowRotate){
    return (Math.max(b.boy, b.en) - Math.max(a.boy, a.en)) || (b.boy * b.en - a.boy * a.en);
   }
   return (b.en - a.en) || (b.boy - a.boy);
  });

  const sheets = [];
  const unplaced = [];

  function getOrientations(item){
   const normal = item.grain === 'enine'
    ? { w: item.en, h: item.boy, rot: true }
    : { w: item.boy, h: item.en, rot: false };
   const rotated = { w: normal.h, h: normal.w, rot: !normal.rot };
   if(!allowRotate) return [normal];
   if(preferRotated){
    // Daha yuksek seride sigabiliyorsa dikey/dondurulmus yonu once dene
    if(rotated.h > normal.h && rotated.h <= usableH && rotated.w <= usableW){
     return [rotated, normal];
    }
   }
   return [normal, rotated];
  }

  function makeSheet(){
   const s = {
    index: sheets.length + 1,
    sheetW, sheetH, trim, kerf,
    usableW, usableH,
    cursorY: 0,
    strips: [],
    ripCuts: [],
    crossCuts: []
   };
   sheets.push(s);
   return s;
  }

  function tryPlaceOnSheet(sheet, item){
   const orientations = getOrientations(item);

   // 1) Mevcut acik seritlerden en az yukseklik boslugu birakani sec
   let bestStrip = null;
   let bestOri = null;
   let bestSlack = Infinity;
   for(const st of sheet.strips){
    for(const ori of orientations){
     if(ori.h <= st.h + 1e-6){
      const needX = (st.items.length > 0 ? kerf : 0) + ori.w;
      if(st.cursorX + needX <= usableW + 1e-6){
       const slack = st.h - ori.h;
       if(slack < bestSlack){
        bestSlack = slack;
        bestStrip = st;
        bestOri = ori;
       }
      }
     }
    }
   }

   if(bestStrip && bestOri){
    const xStart = bestStrip.cursorX + (bestStrip.items.length > 0 ? kerf : 0);
    if(bestStrip.items.length > 0){
     sheet.crossCuts.push({
      x: trim + bestStrip.cursorX + kerf / 2,
      y1: trim + bestStrip.y,
      y2: trim + bestStrip.y + bestStrip.h,
      stripIdx: bestStrip.stripNo,
      fenceMm: Math.round(bestOri.w * 10) / 10,
      kerf
     });
    }
    bestStrip.items.push({
     kod: item.kod, ad: item.ad, aci: item.aci || '',
     x: roundMm(trim + xStart),
     y: roundMm(trim + bestStrip.y),
     w: bestOri.w,
     h: bestOri.h,
     rot: bestOri.rot
    });
    bestStrip.cursorX = roundMm(xStart + bestOri.w);
    return true;
   }

   // 2) Yeni boyuna serit (rip strip) ac
   for(const ori of orientations){
    const yStart = sheet.cursorY + (sheet.strips.length > 0 ? kerf : 0);
    if(ori.w <= usableW + 1e-6 && yStart + ori.h <= usableH + 1e-6){
     if(sheet.strips.length > 0){
      sheet.ripCuts.push({
       y: trim + sheet.cursorY + kerf / 2,
       x1: trim,
       x2: sheetW - trim,
       fenceMm: Math.round(sheet.strips[sheet.strips.length - 1].h * 10) / 10,
       kerf
      });
     }
     const st = {
      stripNo: sheet.strips.length + 1,
      y: roundMm(yStart),
      h: ori.h,
      cursorX: ori.w,
      items: [{
       kod: item.kod, ad: item.ad, aci: item.aci || '',
       x: roundMm(trim),
       y: roundMm(trim + yStart),
       w: ori.w,
       h: ori.h,
       rot: ori.rot
      }]
     };
     sheet.strips.push(st);
     sheet.cursorY = roundMm(yStart + ori.h);
     return true;
    }
   }
   return false;
  }

  for(const item of sorted){
   const oris = getOrientations(item);
   const fitsAnyOri = oris.some(o => o.w <= usableW + 1e-6 && o.h <= usableH + 1e-6);
   if(!fitsAnyOri){
    unplaced.push(item);
    continue;
   }
   let placed = false;
   for(const sh of sheets){
    if(tryPlaceOnSheet(sh, item)){ placed = true; break; }
   }
   if(!placed){
    if(maxSheets && sheets.length >= maxSheets){
     unplaced.push(item);
    }else{
     const sh = makeSheet();
     if(!tryPlaceOnSheet(sh, item)) unplaced.push(item);
    }
   }
  }

  finalize2DSheets(sheets);
  return { sheets, unplaced };
 }

 function finalize2DSheets(sheets){
  sheets.forEach(sh => {
   const kerf = sh.kerf;
   const trim = sh.trim;
   const usableW = sh.usableW;
   const usableH = sh.usableH;
   const sheetW = sh.sheetW;

   if(!sh._finalized){
    if(sh.strips.length > 0 && sh.cursorY + kerf <= usableH){
     sh.ripCuts.push({
      y: trim + sh.cursorY + kerf / 2,
      x1: trim,
      x2: sheetW - trim,
      fenceMm: Math.round(sh.strips[sh.strips.length - 1].h * 10) / 10,
      kerf,
      isFinalStrip: true
     });
    }
    sh.strips.forEach(st => {
     if(st.cursorX + kerf <= usableW){
      sh.crossCuts.push({
       x: trim + st.cursorX + kerf / 2,
       y1: trim + st.y,
       y2: trim + st.y + st.h,
       stripIdx: st.stripNo,
       fenceMm: Math.round(st.items[st.items.length - 1].w * 10) / 10,
       kerf,
       isStripEnd: true
      });
     }
    });
    const seq = [];
    if(trim > 0) seq.push('Kenar gönyeleme: Levhanın 4 kenarından ' + trim + ' mm tıraşla (net alan ' + usableW + ' × ' + usableH + ' mm).');
    sh.strips.forEach((st, idx) => {
     seq.push('Şerit ' + (idx + 1) + ' (Boyuna Rip): Dayamayı ' + st.h + ' mm ayarla ve boydan boya kes (' + kerf + ' mm bıçak izi düşülür).');
     const piecesTxt = st.items.map(it => it.kod + ' (' + it.w + ' mm' + (it.rot ? ' ↻' : '') + ')').join(' → ');
     seq.push('Şerit ' + (idx + 1) + ' (Enine Crosscut): Gönye kızağıyla sırayla ' + piecesTxt + ' kes.');
    });
    sh.sequence = seq;
    sh._finalized = true;
   }

   // Kalan kullanilabilir artik dikdortgenler
   const offcutRects = [];
   const remH = roundMm(usableH - sh.cursorY - (sh.strips.length > 0 ? kerf : 0));
   if(remH >= 80){
    offcutRects.push({ x: trim, y: roundMm(trim + sh.cursorY + kerf), w: usableW, h: remH });
   }
   sh.strips.forEach(st => {
    const remW = roundMm(usableW - st.cursorX - kerf);
    if(remW >= 80 && st.h >= 80){
     offcutRects.push({ x: roundMm(trim + st.cursorX + kerf), y: roundMm(trim + st.y), w: remW, h: st.h });
    }
   });
   sh.offcutRects = offcutRects;
  });
 }

 function plan2D(panelParts, opts){
  const cfg = opts || {};
  const sheetW = parsePositiveNumber(cfg.sheetW) || 2440;
  const sheetH = parsePositiveNumber(cfg.sheetH) || 1220;
  const kerfMm = Math.max(0, parseStrictNumber(cfg.kerfMm !== undefined ? cfg.kerfMm : cfg.kerf) ?? 3);
  const trimMm = Math.max(0, parseStrictNumber(cfg.trimMm !== undefined ? cfg.trimMm : cfg.trim) ?? 10);
  const trimOffcuts = !!cfg.trimOffcuts;

  // Lif yonu (grainLock) ve donme izni (allowRotate) cozumleme
  let grainLock;
  if(cfg.grainLock !== undefined) grainLock = !!cfg.grainLock;
  else if(cfg.lockGrain !== undefined) grainLock = !!cfg.lockGrain;
  else if(cfg.allowRotate !== undefined) grainLock = !cfg.allowRotate;
  else grainLock = true;
  const allowRotate = cfg.allowRotate !== undefined ? (!!cfg.allowRotate && !grainLock) : !grainLock;

  const rawOffcuts = normalize2DOffcuts(cfg.offcuts);
  const reuseOffcuts = cfg.reuseOffcuts !== undefined ? !!cfg.reuseOffcuts : rawOffcuts.length > 0;

  const { items, skipped } = normalize2DParts(panelParts);
  const expanded = [];
  items.forEach(p => {
   for(let i = 0; i < p.adet; i++){
    expanded.push({
     kod: p.kod,
     ad: p.ad,
     boy: p.boy,
     en: p.en,
     grain: p.grain,
     idx: i + 1,
     totalAdet: p.adet,
     aci: p.aciSol || ''
    });
   }
  });

  const allSheets = [];
  let remaining = expanded.slice();
  let reusedOffcutCount = 0;

  // 1) Mevcut artik plakalar varsa once bunlari doldur (en kucuk alandan basla)
  if(reuseOffcuts && rawOffcuts.length > 0 && remaining.length > 0){
   const sortedOffcuts = rawOffcuts.slice().sort((a, b) => (a.sheetW * a.sheetH) - (b.sheetW * b.sheetH));
   for(const off of sortedOffcuts){
    if(remaining.length === 0) break;
    const offTrim = trimOffcuts ? trimMm : 0;
    const tryOff = runGuillotineStripPack(remaining, off.sheetW, off.sheetH, kerfMm, offTrim, allowRotate, false, 1);
    if(tryOff.sheets.length > 0 && tryOff.sheets[0].strips.length > 0){
     const sh = tryOff.sheets[0];
     sh.source = 'offcut';
     sh.reused = true;
     sh.offcutId = off.id;
     allSheets.push(sh);
     reusedOffcutCount++;
     remaining = tryOff.unplaced;
    }
   }
  }

  // 2) Kalan parcalari tam plakalara yerlestir
  let usedPaftaEngine = false;
  let unplaced = [];

  if(remaining.length > 0){
   const canUsePafta = !!(window.TALAS && window.TALAS.pafta && typeof window.TALAS.pafta.computeLayout === 'function');
   const hasEnineGrain = remaining.some(x => x.grain === 'enine');

   // Aday A: cekirdek/pafta.js (varsa ve ozel enine lif yoksa) veya esdeger giyotin serit
   let candA;
   if(canUsePafta && !hasEnineGrain){
    const paftaInput = remaining.map(r => ({ kod: r.kod, ad: r.ad, adet: 1, boy: r.boy, en: r.en, aciSol: r.aci }));
    const pr = window.TALAS.pafta.computeLayout(paftaInput, {
     sheetW, sheetH, kerf: kerfMm, trim: trimMm, lockGrain: !allowRotate
    });
    usedPaftaEngine = true;
    pr.sheets.forEach(s => { s._finalized = true; });
    finalize2DSheets(pr.sheets);
    candA = { sheets: pr.sheets, unplaced: pr.unplaced };
   }else{
    candA = runGuillotineStripPack(remaining, sheetW, sheetH, kerfMm, trimMm, allowRotate, false, 0);
   }

   let best = candA;
   // Donme izni aciksa dikey/dondurulmus serit stratejisini de karsilastir (daha az plaka veya daha az sigmayan parca icin)
   if(allowRotate){
    const candB = runGuillotineStripPack(remaining, sheetW, sheetH, kerfMm, trimMm, true, true, 0);
    if(
     candB.unplaced.length < best.unplaced.length ||
     (candB.unplaced.length === best.unplaced.length && candB.sheets.length < best.sheets.length)
    ){
     best = candB;
    }
   }

   best.sheets.forEach(sh => {
    sh.source = 'new_stock';
    sh.reused = false;
    sh.offcutId = null;
    allSheets.push(sh);
   });
   unplaced = best.unplaced;
  }

  // Toplam metrikleri hesapla
  let totalPartArea = 0;
  let totalSheetArea = 0;
  let totalCutLenMm = 0;
  let totalKerfArea = 0;
  let totalCutsCount = 0;
  let rotatedPartCount = 0;

  allSheets.forEach((sh, i) => {
   sh.index = i + 1;
   totalSheetArea += sh.sheetW * sh.sheetH;
   sh.strips.forEach(st => {
    st.items.forEach(it => {
     totalPartArea += it.w * it.h;
     if(it.rot) rotatedPartCount++;
    });
   });
   sh.ripCuts.forEach(c => { totalCutLenMm += (c.x2 - c.x1); totalKerfArea += (c.x2 - c.x1) * sh.kerf; totalCutsCount++; });
   sh.crossCuts.forEach(c => { totalCutLenMm += (c.y2 - c.y1); totalKerfArea += (c.y2 - c.y1) * sh.kerf; totalCutsCount++; });
  });

  const newSheetCount = allSheets.filter(s => s.source === 'new_stock').length;
  const efficiencyPct = totalSheetArea > 0 ? Math.round((totalPartArea / totalSheetArea) * 1000) / 10 : 0;
  const wastePct = totalSheetArea > 0 ? Math.round((100 - efficiencyPct) * 10) / 10 : 0;

  return {
   algorithm: ALGORITHMS.TWO_D,
   isGuaranteedOptimal: false,
   label: LABELS.TWO_D,
   usedPaftaEngine,
   sheetW,
   sheetH,
   kerfMm,
   trimMm,
   grainLock,
   allowRotate,
   reuseOffcuts,
   sheets: allSheets,
   unplaced,
   skipped,
   sheetCount: allSheets.length,
   newSheetCount,
   reusedOffcutCount,
   partCount: expanded.length - unplaced.length,
   rotatedPartCount,
   efficiencyPct,
   wastePct,
   totalCutsCount,
   totalCutMeters: Math.round(totalCutLenMm / 100) / 10,
   kerfAreaCm2: Math.round(totalKerfArea / 100)
  };
 }

 // ===========================================================================
 // 4. ŞEFFAF DÜZENLENEBİLİR BÜTÇE MOTORU (calculateBudget)
 // ===========================================================================

 function convertToTry(amount, currency, exchangeRates){
  const cur = String(currency || 'TRY').toUpperCase();
  if(cur === 'TRY' || cur === 'TL') return { ok: true, valueTry: amount, rate: 1, currency: 'TRY' };
  const rates = exchangeRates || {};
  const rate = parsePositiveNumber(rates[cur]);
  if(rate === null) return { ok: false, valueTry: null, rate: null, currency: cur };
  return { ok: true, valueTry: amount * rate, rate, currency: cur };
 }

 function resolveMaterialEntry(priceBook, materialKey, thicknessMm){
  const mat = String(materialKey || '').trim();
  if(!mat || mat === 'belirsiz'){
   // Bilinmeyen / belirsiz malzeme icin fiyat defterinde acikca "belirsiz" girilmedikce eksik sayilir!
   return getPriceEntry(priceBook, 'belirsiz');
  }
  if(thicknessMm !== null && thicknessMm !== undefined){
   const tKey1 = mat + '_' + thicknessMm + 'mm';
   const tKey2 = mat + '_' + thicknessMm;
   if(getPriceEntry(priceBook, tKey1)) return getPriceEntry(priceBook, tKey1);
   if(getPriceEntry(priceBook, tKey2)) return getPriceEntry(priceBook, tKey2);
  }
  return getPriceEntry(priceBook, mat);
 }

 function calculateBudget(project, opts){
  const p = project || {};
  const cfg = opts || {};
  const routeResult = cfg.routeResult || null;
  const bom = cfg.bom || buildBomFromProject(p, routeResult, cfg);
  const priceBook = cfg.priceBook
   ? (cfg.useRawPriceBook ? cfg.priceBook : createPriceBook(cfg.priceBook, { includeDefaults: cfg.includeDefaults !== false, syncFromMaliyet: false }))
   : createPriceBook(null, { syncFromMaliyet: cfg.syncFromMaliyet !== false });
  const wastePct = Math.max(0, parseStrictNumber(cfg.wastePct) ?? 15);
  const exchangeRates = cfg.exchangeRates || { TRY: 1 };

  const sheetW = parsePositiveNumber(cfg.sheetW) || 2440;
  const sheetH = parsePositiveNumber(cfg.sheetH) || 1220;
  const kerfMm = Math.max(0, parseStrictNumber(cfg.kerfMm) ?? 3);
  const trimMm = Math.max(0, parseStrictNumber(cfg.trimMm) ?? 10);
  const stockLengthMm = parsePositiveNumber(cfg.stockLengthMm) || 2400;

  // 1D ve 2D kesim planlarini canli hesapla
  const cutting2D = bom.panels.length > 0
   ? plan2D(bom.panels, {
      sheetW, sheetH, kerfMm, trimMm,
      grainLock: cfg.grainLock,
      allowRotate: cfg.allowRotate,
      offcuts: cfg.sheetOffcuts
     })
   : null;

  const cutting1D = bom.lumber.length > 0
   ? plan1D(bom.lumber, {
      stockLengthMm, kerfMm,
      endTrimMm: cfg.endTrimMm || 0,
      offcutsMm: cfg.linearOffcutsMm
     })
   : null;

  // Hacim metrikleri (kalinlik veya olcu degistiginde birebir canli guncellenir)
  const panelNetVolumeM3 = bom.panels.reduce((s, x) => s + (x.volumeM3 || 0), 0);
  const lumberNetVolumeM3 = bom.lumber.reduce((s, x) => s + (x.volumeM3 || 0), 0);
  const netVolumeM3 = panelNetVolumeM3 + lumberNetVolumeM3;
  const grossVolumeM3 = netVolumeM3 * (1 + wastePct / 100);

  // Yardimci: eksik fiyat kaydetme ve satir olusturma
  function buildBucketResult(label){
   return {
    label,
    items: {},
    knownSubtotalTry: 0,
    missingPriceItems: [],
    isComplete: true,
    totalTry: 0
   };
  }

  function recordMissing(bucket, bucketName, category, itemId, priceKey, label, qty, unit, reason, message){
   bucket.missingPriceItems.push({
    bucket: bucketName,
    category,
    itemId,
    priceKey,
    label,
    quantity: qty,
    unit,
    reason,
    message: message || 'Birim fiyat girilmedi (ASLA 0 TL sayılmaz)'
   });
  }

  function priceLine(bucket, bucketName, category, info){
   const entry = info.entry;
   const qty = info.quantity;
   const unit = (entry && entry.unit) || info.unit || 'adet';
   const currency = (entry && entry.currency) || 'TRY';
   const updatedAt = (entry && entry.updatedAt) || null;
   const userSource = (entry && entry.userSource) || '';
   const unitPrice = entry ? parseNonNegativePrice(entry.value) : null;

   const baseRow = {
    id: info.id,
    priceKey: info.priceKey,
    label: info.label,
    category,
    quantity: qty,
    unit,
    unitPrice,
    currency,
    updatedAt,
    userSource,
    factor: info.factor || 1,
    calculationNote: info.calculationNote || '',
    lineTotalTry: null,
    missingPrice: false
   };

   if(qty === null || qty === undefined || !Number.isFinite(qty)){
    baseRow.missingPrice = true;
    baseRow.missingReason = 'olcu_eksik';
    recordMissing(bucket, bucketName, category, info.id, info.priceKey, info.label, qty, unit, 'olcu_eksik', 'Ölçü eksik olduğu için miktar ve tutar hesaplanamadı');
    return baseRow;
   }

   if(unitPrice === null){
    baseRow.missingPrice = true;
    baseRow.missingReason = 'fiyat_eksik';
    recordMissing(bucket, bucketName, category, info.id, info.priceKey, info.label, qty, unit, 'fiyat_eksik', 'Birim fiyat eksik (0 TL sayılmaz)');
    return baseRow;
   }

   const rawTotal = qty * unitPrice * (info.factor || 1);
   const conv = convertToTry(rawTotal, currency, exchangeRates);
   if(!conv.ok){
    baseRow.missingPrice = true;
    baseRow.missingReason = 'kur_eksik';
    recordMissing(bucket, bucketName, category, info.id, info.priceKey, info.label, qty, unit, 'kur_eksik', currency + ' için döviz kuru tanımlı değil (0 TL sayılmaz)');
    return baseRow;
   }

   baseRow.lineTotalTry = round2(conv.valueTry);
   baseRow.exchangeRate = conv.rate;
   bucket.knownSubtotalTry = round2(bucket.knownSubtotalTry + baseRow.lineTotalTry);
   return baseRow;
  }

  // =========================================================================
  // BUCKET 1: KENDİ ÜRETİMİ (diyCost)
  // =========================================================================
  const diy = buildBucketResult('Kendi Üretimi (Malzeme + Donanım + Sarf + Dış Hizmet)');

  // 1a) Levha malzemeleri (malzeme + kalınlık grubuna göre)
  const panelGroups = {};
  bom.panels.forEach(pt => {
   const gk = pt.material + '::' + (pt.thicknessMm !== null ? pt.thicknessMm : 'eksik');
   if(!panelGroups[gk]){
    panelGroups[gk] = {
     material: pt.material,
     thicknessMm: pt.thicknessMm,
     parts: [],
     netVolumeM3: 0,
     areaM2: 0,
     hasMissingDims: false
    };
   }
   panelGroups[gk].parts.push(pt);
   if(pt.hasCompleteDims){
    panelGroups[gk].netVolumeM3 += pt.volumeM3;
    panelGroups[gk].areaM2 += pt.areaM2;
   }else{
    panelGroups[gk].hasMissingDims = true;
   }
  });

  const panelRows = Object.keys(panelGroups).map((gk, idx) => {
   const g = panelGroups[gk];
   const entry = resolveMaterialEntry(priceBook, g.material, g.thicknessMm);
   const unit = (entry && entry.unit) || 'plaka';
   const label = (entry && entry.label ? entry.label : g.material) + (g.thicknessMm !== null ? (' (' + g.thicknessMm + ' mm)') : ' (kalınlık belirsiz)');

   let qty = null;
   let factor = 1;
   let note = '';

   if(!g.hasMissingDims){
    if(unit === 'm3'){
     qty = round4(g.netVolumeM3 * (1 + wastePct / 100));
     note = 'Net ' + round4(g.netVolumeM3) + ' m³ + %' + wastePct + ' fire';
    }else if(unit === 'm2'){
     qty = round2(g.areaM2 * (1 + wastePct / 100));
     note = 'Net ' + round2(g.areaM2) + ' m² + %' + wastePct + ' fire';
    }else{
     // plaka
     const subPlan = plan2D(g.parts, {
      sheetW, sheetH, kerfMm, trimMm,
      grainLock: cfg.grainLock,
      allowRotate: cfg.allowRotate,
      offcuts: cfg.sheetOffcuts
     });
     qty = subPlan.newSheetCount;
     if(entry && entry.referenceThicknessMm && g.thicknessMm !== null && g.thicknessMm !== entry.referenceThicknessMm){
      factor = round4(g.thicknessMm / entry.referenceThicknessMm);
      note = qty + ' yeni plaka × (' + g.thicknessMm + '/' + entry.referenceThicknessMm + ' mm kalınlık oranı)';
     }else{
      note = qty + ' yeni plaka' + (subPlan.reusedOffcutCount > 0 ? (' + ' + subPlan.reusedOffcutCount + ' artık plaka') : '');
     }
    }
   }

   return priceLine(diy, 'diy', 'panels', {
    id: 'mat-panel-' + (idx + 1),
    priceKey: (entry && entry.key) || g.material,
    label,
    quantity: qty,
    unit,
    entry,
    factor,
    calculationNote: note
   });
  });

  // 1b) Masif kereste (malzeme grubuna göre)
  const lumberGroups = {};
  bom.lumber.forEach(pt => {
   const gk = pt.material;
   if(!lumberGroups[gk]){
    lumberGroups[gk] = {
     material: pt.material,
     parts: [],
     netVolumeM3: 0,
     totalLengthM: 0,
     hasMissingDims: false
    };
   }
   lumberGroups[gk].parts.push(pt);
   if(pt.hasCompleteDims){
    lumberGroups[gk].netVolumeM3 += pt.volumeM3;
    lumberGroups[gk].totalLengthM += (pt.quantity * pt.lengthMm) / 1000;
   }else{
    lumberGroups[gk].hasMissingDims = true;
   }
  });

  const lumberRows = Object.keys(lumberGroups).map((gk, idx) => {
   const g = lumberGroups[gk];
   const entry = resolveMaterialEntry(priceBook, g.material, null);
   const unit = (entry && entry.unit) || 'm3';
   const label = (entry && entry.label) || g.material;

   let qty = null;
   let note = '';
   if(!g.hasMissingDims){
    if(unit === 'm'){
     qty = round2(g.totalLengthM * (1 + wastePct / 100));
     note = 'Net ' + round2(g.totalLengthM) + ' m + %' + wastePct + ' fire';
    }else if(unit === 'adet' || unit === 'boy'){
     const sub1D = plan1D(g.parts, { stockLengthMm, kerfMm, endTrimMm: cfg.endTrimMm || 0, offcutsMm: cfg.linearOffcutsMm });
     qty = sub1D.newStockCount;
     note = qty + ' yeni boy (' + stockLengthMm + ' mm)';
    }else{
     // m3
     qty = round4(g.netVolumeM3 * (1 + wastePct / 100));
     note = 'Net ' + round4(g.netVolumeM3) + ' m³ + %' + wastePct + ' fire';
    }
   }

   return priceLine(diy, 'diy', 'lumber', {
    id: 'mat-lumber-' + (idx + 1),
    priceKey: (entry && entry.key) || g.material,
    label,
    quantity: qty,
    unit,
    entry,
    calculationNote: note
   });
  });

  // 1c) Donanım
  const hardwareRows = bom.hardware.map(h => {
   const entry = getPriceEntry(priceBook, h.priceKey);
   return priceLine(diy, 'diy', 'hardware', {
    id: h.id,
    priceKey: h.priceKey,
    label: h.name,
    quantity: h.quantity,
    unit: h.unit,
    entry,
    calculationNote: h.note || ''
   });
  });

  // 1d) Sarf malzemeleri
  const consumableRows = bom.consumables.map(c => {
   const entry = getPriceEntry(priceBook, c.priceKey);
   return priceLine(diy, 'diy', 'consumables', {
    id: c.id,
    priceKey: c.priceKey,
    label: c.name,
    quantity: c.quantity,
    unit: c.unit,
    entry,
    calculationNote: c.note || ''
   });
  });

  // 1e) Dış hizmetler (routeResult'ta disarida_hazirlat olarak isaretlenen islemler)
  const outsourcedRows = bom.outsourcedServices.map(svc => {
   let entry = getPriceEntry(priceBook, svc.priceKey);
   if(!entry && svc.fallbackPriceKey) entry = getPriceEntry(priceBook, svc.fallbackPriceKey);
   if(!entry && svc.estimatedCostTry !== null){
    entry = {
     key: svc.priceKey,
     label: svc.title,
     value: svc.estimatedCostTry,
     unit: svc.unit || 'islem',
     currency: 'TRY',
     updatedAt: DEFAULT_UPDATED_AT,
     userSource: 'Proje işlem dış hizmet tahmini'
    };
   }
   return priceLine(diy, 'diy', 'outsourcedServices', {
    id: svc.id,
    priceKey: svc.priceKey,
    label: svc.title,
    quantity: svc.quantity,
    unit: svc.unit || 'islem',
    entry,
    calculationNote: svc.reason || 'Dışarıda hazırlat (atölye rotası)'
   });
  });

  const sumKnown = rows => round2(rows.reduce((s, r) => s + (r.lineTotalTry !== null ? r.lineTotalTry : 0), 0));
  const panelsTry = sumKnown(panelRows);
  const lumberTry = sumKnown(lumberRows);
  const materialsTry = round2(panelsTry + lumberTry);
  const hardwareTry = sumKnown(hardwareRows);
  const consumablesTry = sumKnown(consumableRows);
  const outsourcedServicesTry = sumKnown(outsourcedRows);

  diy.items = {
   panels: panelRows,
   lumber: lumberRows,
   hardware: hardwareRows,
   consumables: consumableRows,
   outsourcedServices: outsourcedRows
  };
  diy.breakdown = {
   materialsTry,
   panelsTry,
   lumberTry,
   hardwareTry,
   consumablesTry,
   outsourcedServicesTry
  };
  diy.isComplete = diy.missingPriceItems.length === 0;
  diy.totalTry = diy.isComplete ? diy.knownSubtotalTry : null;

  // =========================================================================
  // BUCKET 2: HAZIR MONTAJ (readyAssemblyCost)
  // =========================================================================
  const ready = buildBucketResult('Hazır Montaj (Hazır Kit + Montaj Donanımı)');
  const kitKey = 'ready_kit_' + (p.templateId || 'genel');
  const kitEntry = getPriceEntry(priceBook, kitKey) || getPriceEntry(priceBook, 'ready_kit_genel');
  const kitQty = Math.max(1, Math.round(parsePositiveNumber(cfg.kitQuantity || (p.meta && p.meta.kitQuantity)) || 1));

  const readyKitRows = [
   priceLine(ready, 'readyAssembly', 'readyKit', {
    id: 'ready-kit-1',
    priceKey: (kitEntry && kitEntry.key) || kitKey,
    label: (kitEntry && kitEntry.label) || ('Hazır Demonte Kit (' + (p.templateId || 'genel') + ')'),
    quantity: kitQty,
    unit: (kitEntry && kitEntry.unit) || 'kit',
    entry: kitEntry,
    calculationNote: 'Fabrika kesimli hazır demonte kit'
   })
  ];

  const asmHwEntry = getPriceEntry(priceBook, 'hw_montaj_seti');
  const assemblyHardwareRows = [
   priceLine(ready, 'readyAssembly', 'assemblyHardware', {
    id: 'ready-asm-hw-1',
    priceKey: 'hw_montaj_seti',
    label: (asmHwEntry && asmHwEntry.label) || 'Montaj & Sabitleme Donanımı',
    quantity: kitQty,
    unit: (asmHwEntry && asmHwEntry.unit) || 'adet',
    entry: asmHwEntry,
    calculationNote: 'Kurulum, duvar sabitleme ve bağlantı ekipmanı'
   })
  ];

  const readyKitTry = sumKnown(readyKitRows);
  const assemblyHardwareTry = sumKnown(assemblyHardwareRows);

  ready.items = {
   readyKit: readyKitRows,
   assemblyHardware: assemblyHardwareRows
  };
  ready.breakdown = {
   readyKitTry,
   assemblyHardwareTry
  };
  ready.isComplete = ready.missingPriceItems.length === 0;
  ready.totalTry = ready.isComplete ? ready.knownSubtotalTry : null;

  // Kendi uretimi vs Hazir montaj karsilastirmasi
  const comparable = diy.isComplete && ready.isComplete;
  const savingsTry = comparable ? round2(ready.knownSubtotalTry - diy.knownSubtotalTry) : null;
  const allMissingPriceItems = diy.missingPriceItems.concat(ready.missingPriceItems);

  return {
   projectId: p.id || null,
   projectTitle: p.title || 'Proje',
   templateId: p.templateId || 'serbest',
   mode: p.mode || 'sifirdan_uretim',
   calculatedAt: nowIso(),
   currency: 'TRY',
   wastePct,
   bom,
   cutting1D,
   cutting2D,
   volumes: {
    netVolumeM3: round4(netVolumeM3),
    grossVolumeM3: round4(grossVolumeM3),
    panelNetVolumeM3: round4(panelNetVolumeM3),
    lumberNetVolumeM3: round4(lumberNetVolumeM3),
    totalPanelAreaM2: bom.summary.totalPanelAreaM2,
    totalSurfaceAreaM2: bom.summary.totalSurfaceAreaM2
   },
   // Ana ozet (kendi uretimi bazinda hizli erisim + tum eksikler)
   knownSubtotalTry: diy.knownSubtotalTry,
   missingPriceItems: diy.missingPriceItems.slice(),
   allMissingPriceItems,
   isComplete: diy.isComplete,
   totalTry: diy.totalTry,
   diyCost: diy,
   readyAssemblyCost: ready,
   comparison: {
    comparable,
    diyKnownSubtotalTry: diy.knownSubtotalTry,
    readyAssemblyKnownSubtotalTry: ready.knownSubtotalTry,
    diyOutsourcedTry: diy.breakdown.outsourcedServicesTry,
    savingsTry,
    note: comparable
     ? (savingsTry >= 0
       ? 'Kendi üretimi hazır montajdan ' + formatCurrency(savingsTry, 'TRY') + ' daha ekonomik görünüyor.'
       : 'Hazır montaj kendi üretiminden ' + formatCurrency(Math.abs(savingsTry), 'TRY') + ' daha ekonomik görünüyor.')
     : 'Eksik fiyatlı kalemler bulunduğu için kesin karşılaştırma tamamlanmadı (eksik fiyat 0 sayılmaz).'
   },
   priceBookUsed: deepClone(priceBook)
  };
 }

 // ===========================================================================
 // 5. GÖRSELLEŞTİRME & FORMATLAMA YARDIMCILARI
 // ===========================================================================

 function formatCurrency(value, currency){
  if(value === null || value === undefined || !Number.isFinite(Number(value))){
   return 'Fiyat girilmedi';
  }
  const cur = String(currency || 'TRY').toUpperCase();
  const sym = cur === 'TRY' ? '₺' : (cur === 'USD' ? '$' : (cur === 'EUR' ? '€' : cur));
  const num = Number(value);
  const formatted = Number.isInteger(num)
   ? num.toLocaleString('tr-TR')
   : num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return formatted + ' ' + sym;
 }

 function render1DBarSvg(bar){
  if(!bar) return '';
  const w = 640, h = 68, padL = 12, padR = 12, barY = 20, barH = 26;
  const drawW = w - padL - padR;
  const sc = drawW / Math.max(1, bar.rawLengthMm);
  let inner = '<rect x="' + padL + '" y="' + barY + '" width="' + drawW + '" height="' + barH + '" fill="#2d3b38" stroke="#85a69b" stroke-width="1.2"/>';
  const offset = bar.endTrimTotalMm > 0 ? (bar.endTrimTotalMm / 2) : 0;

  (bar.pieces || []).forEach(pc => {
   const x = padL + (offset + pc.startMm) * sc;
   const pw = Math.max(2, pc.lengthMm * sc);
   inner += '<rect x="' + x.toFixed(1) + '" y="' + barY + '" width="' + pw.toFixed(1) + '" height="' + barH + '" fill="#d6a868" stroke="#2c1a0a" stroke-width="1"/>';
   if(pw > 38){
    inner += '<text x="' + (x + pw / 2).toFixed(1) + '" y="' + (barY + 16) + '" text-anchor="middle" fill="#1e1307" font-size="10" font-family="monospace" font-weight="bold">' + esc(pc.id) + ' ' + pc.lengthMm + '</text>';
   }
  });

  inner += '<text x="' + padL + '" y="13" fill="#f5eedc" font-size="10.5" font-family="monospace" font-weight="bold">' +
   'Çubuk ' + bar.index + ' (' + (bar.source === 'offcut' ? 'Artık ' + esc(bar.offcutId || '') : 'Yeni Stok') + ') · ' +
   bar.rawLengthMm + ' mm · Kerf: ' + bar.kerfLossMm + ' mm · Artık: ' + bar.offcutMm + ' mm</text>';
  inner += '<text x="' + padL + '" y="60" fill="#b7cfc5" font-size="9.5" font-family="monospace">' + esc(LABELS.ONE_D) + '</text>';

  return '<svg class="arch-svg" viewBox="0 0 ' + w + ' ' + h + '" aria-label="1D kesim çubuğu ' + bar.index + '">' + inner + '</svg>';
 }

 function render2DSheetSvg(sheet){
  if(window.TALAS && window.TALAS.pafta && typeof window.TALAS.pafta.renderSheetSvg === 'function'){
   return window.TALAS.pafta.renderSheetSvg(sheet);
  }
  return '<svg class="arch-svg" viewBox="0 0 400 80"><text x="12" y="34" font-family="monospace" font-size="12">Levha ' +
   esc(sheet && sheet.index) + ' · ' + esc(sheet && sheet.sheetW) + '×' + esc(sheet && sheet.sheetH) + ' mm · ' + esc(LABELS.TWO_D) + '</text></svg>';
 }

 function renderBudgetSummaryHtml(budget){
  if(!budget) return '';
  const diy = budget.diyCost;
  const ready = budget.readyAssemblyCost;
  const missingBanner = budget.allMissingPriceItems.length > 0
   ? '<div class="safety-note" data-missing-prices="' + budget.allMissingPriceItems.length + '">' +
     '⚠ ' + budget.allMissingPriceItems.length + ' kalemin birim fiyatı eksik (eksik fiyatlar ASLA 0 ₺ sayılmaz): ' +
     budget.allMissingPriceItems.map(m => esc(m.label)).join(', ') + '</div>'
   : '';

  return '<div class="talas-budget-card">' +
   '<h3>' + esc(budget.projectTitle) + ' · Bütçe Özeti</h3>' +
   missingBanner +
   '<div class="budget-split">' +
    '<section class="budget-col" data-budget-bucket="diy">' +
     '<h4>' + esc(diy.label) + '</h4>' +
     '<p><strong>Bilinen Ara Toplam:</strong> ' + esc(formatCurrency(diy.knownSubtotalTry, 'TRY')) +
      (diy.isComplete ? ' (Tam)' : ' (+ eksik fiyatlı kalemler)') + '</p>' +
     '<ul>' +
      '<li>Malzeme: ' + esc(formatCurrency(diy.breakdown.materialsTry, 'TRY')) + '</li>' +
      '<li>Donanım: ' + esc(formatCurrency(diy.breakdown.hardwareTry, 'TRY')) + '</li>' +
      '<li>Sarf: ' + esc(formatCurrency(diy.breakdown.consumablesTry, 'TRY')) + '</li>' +
      '<li>Dış Hizmet: ' + esc(formatCurrency(diy.breakdown.outsourcedServicesTry, 'TRY')) + '</li>' +
     '</ul>' +
    '</section>' +
    '<section class="budget-col" data-budget-bucket="readyAssembly">' +
     '<h4>' + esc(ready.label) + '</h4>' +
     '<p><strong>Bilinen Ara Toplam:</strong> ' + esc(formatCurrency(ready.knownSubtotalTry, 'TRY')) +
      (ready.isComplete ? ' (Tam)' : ' (+ eksik fiyatlı kalemler)') + '</p>' +
     '<ul>' +
      '<li>Hazır Kit: ' + esc(formatCurrency(ready.breakdown.readyKitTry, 'TRY')) + '</li>' +
      '<li>Montaj Donanımı: ' + esc(formatCurrency(ready.breakdown.assemblyHardwareTry, 'TRY')) + '</li>' +
     '</ul>' +
    '</section>' +
   '</div>' +
   '<p class="muted">' + esc(budget.comparison.note) + '</p>' +
  '</div>';
 }

 return {
  PRICE_BOOK_KEY,
  ALGORITHMS,
  LABELS,
  DEFAULT_PRICE_BOOK: deepClone(DEFAULT_PRICE_BOOK_DATA),
  createPriceBook,
  normalizePriceEntry,
  setPriceEntry,
  getPriceEntry,
  loadPriceBook,
  savePriceBook,
  buildBomFromProject,
  plan1D,
  plan2D,
  calculateBudget,
  formatCurrency,
  render1DBarSvg,
  render2DSheetSvg,
  renderBudgetSummaryHtml
 };
})();
