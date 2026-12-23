window.TALAS = window.TALAS || {};
window.TALAS.tezgahlar = window.TALAS.tezgahlar || {};

// TALAŞ · Tezgâhlar ve Atölye Kaynakları Veri Motoru
// 8 MATRIX STUDIO istasyonu (TZ-01..TZ-08), 6000×4000 mm oda planı, 4 aşamalı yaşam döngüsü,
// parametrik hesaplama, otomatik istasyon eşleştirme, zaman çakışması ve montaj sığma denetimi.
window.TALAS.tezgahlar.motor = (function () {
 'use strict';

 const STORAGE_KEY = 'talas.tezgah_atolye.1';
 const SCHEMA_VERSION = '1.0.0';

 const STATION_STATUSES = ['taslak', 'dijital_prova', 'yapimda', 'atolyemde_hazir'];
 const MEASUREMENT_SOURCES = ['kullanici', 'belge', 'parametrik_hesap', 'varsayim', 'bilinmiyor'];

 function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
 }

 function nowIso() {
  return new Date().toISOString();
 }

 function parseNum(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
 }

 function makeMeas(label, valueMm, source, opts) {
  const o = opts || {};
  const val = parseNum(valueMm);
  const src = val === null ? 'bilinmiyor' : (MEASUREMENT_SOURCES.includes(source) ? source : 'varsayim');
  return {
   label,
   valueMm: val,
   source: src,
   verifiedByUser: !!o.verifiedByUser,
   requiredForBuild: !!o.requiredForBuild,
   unknownReason: val === null ? (o.unknownReason || 'Ölçü henüz girilmedi veya doğrulanmadı.') : null
  };
 }

 function estimatePartsCostAndTime(parts, baseOpsMin) {
  let volumeDm3 = 0;
  let totalPieces = 0;
  (parts || []).forEach(p => {
   const q = Math.max(1, Number(p.qty) || 1);
   totalPieces += q;
   const l = Number(p.lengthMm) || 0;
   const w = Number(p.widthMm) || 0;
   const t = Number(p.thicknessMm) || 0;
   volumeDm3 += (l * w * t * q) / 1000000;
  });
  const materialTry = Math.round(volumeDm3 * 68 + totalPieces * 35);
  const hardwareTry = Math.round(totalPieces * 28 + 250);
  const estimatedCostTry = Math.max(450, materialTry + hardwareTry);
  const estimatedTimeMin = Math.round((baseOpsMin || 90) + totalPieces * 14);
  return { estimatedCostTry, estimatedTimeMin, totalPieces };
 }

 // ==========================================================================
 // 1. 8 MATRIX STUDIO İSTASYONU (TZ-01 .. TZ-08) VE PARAMETRİK KURALLAR
 // ==========================================================================
 const STATION_IDS = ['TZ-01', 'TZ-02', 'TZ-03', 'TZ-04', 'TZ-05', 'TZ-06', 'TZ-07', 'TZ-08'];

 const STATIONS_META = {
  'TZ-01': {
   id: 'TZ-01',
   code: 'TZ-01',
   name: 'Gönye kesim istasyonu',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'kesim',
   isSupportOnly: false,
   isPermanent: true,
   summary: 'Orta makine tablası, sağ ve sol destek kanatları, dayama sistemi. Makine yüksekliğine göre kanat seviyeleri hesaplanır.',
   recommendedLayout: { x: 0, y: 0, rotationDeg: 0 },
   defaultFootprintMm: { width: 2400, depth: 700, height: 900 },
   workZoneOffsetsMm: { front: 800, back: 0, left: 100, right: 100 },
   compatibleEquipment: ['Gönye kesme testere (model bilinmiyor)', 'Toz emiş bağlantısı (TZ-06)'],
   capabilities: ['gonye_kesim', 'boy_kesim', 'acili_kesim'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap', 'iskenceler'],
   defaultParams: {
    widthMm: { value: 2400, unit: 'mm', source: 'varsayim', label: 'Toplam genişlik', min: 1800, max: 3200 },
    depthMm: { value: 700, unit: 'mm', source: 'varsayim', label: 'Derinlik', min: 550, max: 900 },
    heightMm: { value: 900, unit: 'mm', source: 'varsayim', label: 'Kanat üst yüksekliği', min: 800, max: 1000 },
    centerBayWidthMm: { value: 760, unit: 'mm', source: 'varsayim', label: 'Orta makine yuvası genişliği', min: 550, max: 1000 },
    miterSawModel: { value: null, unit: 'metin', source: 'bilinmiyor', label: 'Gönye testere modeli', requiredForBuild: true },
    miterSawDeckHeightMm: { value: null, unit: 'mm', source: 'bilinmiyor', label: 'Gönye testere tabla yüksekliği', min: 50, max: 200, requiredForBuild: true },
    fenceLengthMm: { value: 2400, unit: 'mm', source: 'parametrik_hesap', label: 'Dayama boyu', min: 1600, max: 3200 }
   },
   assemblySteps3D: [
    'Sol ve sağ alt karkas modüllerini kur',
    'Orta makine tablası destek kayıtlarını makine yüksekliğine göre konumlandır',
    'Sağ ve sol kanat üst tablalarını hizala',
    'Dayama (fence) ve hareketli stoper rayını sabitle'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 2400;
    const d = parseNum(p.depthMm.value) || 700;
    const h = parseNum(p.heightMm.value) || 900;
    const bayW = Math.min(w - 600, Math.max(500, parseNum(p.centerBayWidthMm.value) || 760));
    const wingW = Math.round((w - bayW) / 2);
    const deckH = parseNum(p.miterSawDeckHeightMm.value);
    const centerTableHeightMm = deckH !== null ? (h - deckH) : null;
    const unknowns = [];
    if (!p.miterSawModel.value) {
     unknowns.push({
      field: 'miterSawModel',
      stationId: 'TZ-01',
      severity: 'uyari',
      message: 'Gönye testere modeli henüz bilinmiyor; kesim/montaj öncesi model doğrulanmalıdır.'
     });
    }
    if (deckH === null) {
     unknowns.push({
      field: 'miterSawDeckHeightMm',
      stationId: 'TZ-01',
      severity: 'engelleyici',
      message: 'Gönye testere tabla yüksekliği (miterSawDeckHeightMm) bilinmiyor; orta tabla kotu hesaplanamıyor.'
     });
    }
    const parts = [
     { code: 'TZ01-P01', name: 'Sol/sağ destek kanat tablası', qty: 2, lengthMm: wingW, widthMm: d, thicknessMm: 18, material: '18 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ01-P02', name: 'Orta makine tablası', qty: 1, lengthMm: bayW, widthMm: d, thicknessMm: 24, material: '24 mm huş kontrplak', source: deckH !== null ? 'parametrik_hesap' : 'bilinmiyor' },
     { code: 'TZ01-P03', name: 'Dikme ayak (60×60)', qty: 8, lengthMm: h - 18, widthMm: 60, thicknessMm: 60, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ01-P04', name: 'Arka dayama (fence)', qty: 2, lengthMm: wingW, widthMm: 90, thicknessMm: 18, material: '18 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ01-P05', name: 'Alt kayıt', qty: 6, lengthMm: wingW - 120, widthMm: 80, thicknessMm: 40, material: 'Masif çam', source: 'parametrik_hesap' }
    ];
    const est = estimatePartsCostAndTime(parts, 140);
    return {
     footprintMm: { width: w, depth: d, height: h },
     workZoneOffsetsMm: { front: 800, back: 0, left: 100, right: 100 },
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: 'T-kanal dayama rayı', qty: 2, spec: wingW + ' mm' },
      { item: 'Ayarlanabilir ayak pabuç', qty: 8, spec: 'M10' },
      { item: 'Ahşap vidası 4×50 mm', qty: 64, spec: 'Karkas bağlantısı' }
     ],
     measurements: {
      dis_en: makeMeas('Toplam genişlik', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Derinlik', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      yukseklik: makeMeas('Kanat yüksekliği', h, p.heightMm.source, { verifiedByUser: p.heightMm.verifiedByUser }),
      kanat_genisligi: makeMeas('Tek kanat genişliği', wingW, 'parametrik_hesap'),
      makine_tabla_yuksekligi: makeMeas('Gönye testere tabla yüksekliği', deckH, p.miterSawDeckHeightMm.source, {
       verifiedByUser: p.miterSawDeckHeightMm.verifiedByUser,
       requiredForBuild: true,
       unknownReason: 'Gönye testere modeli ve tabla yüksekliği bilinmiyor.'
      }),
      orta_tabla_kotu: makeMeas('Orta makine tablası kotu', centerTableHeightMm, centerTableHeightMm !== null ? 'parametrik_hesap' : 'bilinmiyor', {
       requiredForBuild: true,
       unknownReason: 'miterSawDeckHeightMm girilmeden kanat-tabla farkı kesinleştirilemez.'
      })
     },
     unknowns,
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  },

  'TZ-02': {
   id: 'TZ-02',
   code: 'TZ-02',
   name: 'Modüler arka raf',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'depolama',
   isSupportOnly: false,
   isPermanent: true,
   summary: 'Kutu ölçülerine göre açıklık, dikme, kat sayısı ve raf boyu parametrik hesaplanan depolama kaynağı.',
   recommendedLayout: { x: 2500, y: 0, rotationDeg: 0 },
   defaultFootprintMm: { width: 2000, depth: 500, height: 2000 },
   workZoneOffsetsMm: { front: 700, back: 0, left: 0, right: 0 },
   compatibleEquipment: ['Saklama kutuları', 'El aletleri ve aksesuar kutuları'],
   capabilities: ['depolama', 'kutu_duzeni'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap'],
   defaultParams: {
    widthMm: { value: 2000, unit: 'mm', source: 'varsayim', label: 'Toplam raf genişliği', min: 1000, max: 3000 },
    depthMm: { value: 500, unit: 'mm', source: 'varsayim', label: 'Raf derinliği', min: 350, max: 700 },
    heightMm: { value: 2000, unit: 'mm', source: 'varsayim', label: 'Toplam yükseklik', min: 1400, max: 2400 },
    boxWidthMm: { value: 400, unit: 'mm', source: 'varsayim', label: 'Kutu genişliği', min: 250, max: 600 },
    boxHeightMm: { value: 320, unit: 'mm', source: 'varsayim', label: 'Kutu yüksekliği', min: 180, max: 500 },
    uprightThicknessMm: { value: 40, unit: 'mm', source: 'varsayim', label: 'Dikme kalınlığı', min: 18, max: 60 },
    shelfThicknessMm: { value: 18, unit: 'mm', source: 'varsayim', label: 'Raf kalınlığı', min: 16, max: 24 }
   },
   assemblySteps3D: [
    'Arka ve ön dikmeleri kat işaretlerine göre hazırla',
    'Alt ve üst sabitleme kayıtlarını dikmelere bağla',
    'Modüler raf tablalarını kutu yüksekliğine göre yerleştir',
    'Duvar devrilme önleyici L-bağlantılarını tak'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 2000;
    const d = parseNum(p.depthMm.value) || 500;
    const h = parseNum(p.heightMm.value) || 2000;
    const boxW = Math.max(200, parseNum(p.boxWidthMm.value) || 400);
    const boxH = Math.max(150, parseNum(p.boxHeightMm.value) || 320);
    const upT = Math.max(18, parseNum(p.uprightThicknessMm.value) || 40);
    const shT = Math.max(12, parseNum(p.shelfThicknessMm.value) || 18);

    const bayCount = Math.max(1, Math.floor((w - upT) / (boxW + upT + 20)));
    const uprightPairs = bayCount + 1;
    const netSpanMm = Math.round((w - uprightPairs * upT) / bayCount);
    const levelPitchMm = boxH + shT + 40;
    const shelfLevels = Math.max(2, Math.floor((h - 100) / levelPitchMm));
    const totalShelves = bayCount * shelfLevels;

    const parts = [
     { code: 'TZ02-P01', name: 'Dikey dikme', qty: uprightPairs * 2, lengthMm: h, widthMm: 60, thicknessMm: upT, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ02-P02', name: 'Modüler raf tablası', qty: totalShelves, lengthMm: netSpanMm, widthMm: d, thicknessMm: shT, material: shT + ' mm kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ02-P03', name: 'Yan destek çıtası', qty: uprightPairs * shelfLevels, lengthMm: d - 40, widthMm: 45, thicknessMm: 20, material: 'Masif çam', source: 'parametrik_hesap' }
    ];
    const est = estimatePartsCostAndTime(parts, 110);
    return {
     footprintMm: { width: w, depth: d, height: h },
     workZoneOffsetsMm: { front: 700, back: 0, left: 0, right: 0 },
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: 'Duvar sabitleme L-konsol', qty: uprightPairs, spec: 'Devrilme önleyici' },
      { item: 'Ahşap vidası 4,5×50 mm', qty: totalShelves * 4, spec: 'Raf bağlantısı' }
     ],
     measurements: {
      dis_en: makeMeas('Toplam genişlik', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Derinlik', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      yukseklik: makeMeas('Yükseklik', h, p.heightMm.source, { verifiedByUser: p.heightMm.verifiedByUser }),
      bolme_sayisi: makeMeas('Modül (bölme) sayısı', bayCount, 'parametrik_hesap'),
      raf_net_aciklik: makeMeas('Net raf açıklığı', netSpanMm, 'parametrik_hesap'),
      kat_sayisi: makeMeas('Kat sayısı', shelfLevels, 'parametrik_hesap')
     },
     unknowns: [],
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  },

  'TZ-03': {
   id: 'TZ-03',
   code: 'TZ-03',
   name: 'İ03 elektronik tezgâhı',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'elektronik',
   isSupportOnly: false,
   isPermanent: true,
   summary: 'MATRIX hedef yüksekliği 900 mm. Üst tabla 18 mm çam + 18 mm huş, ayak 80×80, kayıt 50×100, alt tabla 18 mm çam. Kablo geçişi ve kapak seçenekleri.',
   recommendedLayout: { x: 4600, y: 0, rotationDeg: 0 },
   defaultFootprintMm: { width: 1400, depth: 700, height: 900 },
   workZoneOffsetsMm: { front: 800, back: 0, left: 0, right: 0 },
   compatibleEquipment: ['Lehim/ölçüm istasyonu', 'Dasqua dijital kumpas', 'Güç kaynağı ve priz bloğu'],
   capabilities: ['elektronik_montaj', 'olcum_kontrol', 'ince_is'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap', 'iskenceler'],
   defaultParams: {
    widthMm: { value: 1400, unit: 'mm', source: 'varsayim', label: 'Genişlik', min: 1000, max: 2000 },
    depthMm: { value: 700, unit: 'mm', source: 'varsayim', label: 'Derinlik', min: 550, max: 900 },
    heightMm: { value: 900, unit: 'mm', source: 'kullanici', label: 'MATRIX hedef yüksekliği', min: 750, max: 1000, verifiedByUser: true },
    topPineMm: { value: 18, unit: 'mm', source: 'belge', label: 'Üst tabla alt katman (çam)', min: 16, max: 24 },
    topBirchMm: { value: 18, unit: 'mm', source: 'belge', label: 'Üst tabla üst katman (huş)', min: 15, max: 24 },
    legSectionMm: { value: 80, unit: 'mm', source: 'belge', label: 'Ayak kesiti (kare)', min: 60, max: 100 },
    railWidthMm: { value: 50, unit: 'mm', source: 'belge', label: 'Kayıt kalınlığı', min: 40, max: 70 },
    railHeightMm: { value: 100, unit: 'mm', source: 'belge', label: 'Kayıt yüksekliği', min: 80, max: 120 },
    lowerShelfMm: { value: 18, unit: 'mm', source: 'belge', label: 'Alt tabla (çam)', min: 16, max: 24 },
    cablePassThrough: { value: true, unit: 'secenek', source: 'varsayim', label: 'Kablo geçiş kanalı' },
    cableLidOption: { value: 'kapakli', unit: 'secenek', source: 'varsayim', label: 'Kablo kapağı seçeneği' }
   },
   assemblySteps3D: [
    '4 adet 80×80 ayağı ve 50×100 uzun/kısa kayıtları birleştir',
    'Alt 18 mm çam rafı karkas alt kayıtlarına oturt',
    '18 mm çam + 18 mm huş çift kat üst tablayı tutkalla/vidala',
    'Kablo geçiş yarığı ve kapak modülünü monte et'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 1400;
    const d = parseNum(p.depthMm.value) || 700;
    const h = parseNum(p.heightMm.value) || 900;
    const topPine = parseNum(p.topPineMm.value) || 18;
    const topBirch = parseNum(p.topBirchMm.value) || 18;
    const topTotal = topPine + topBirch;
    const legSec = parseNum(p.legSectionMm.value) || 80;
    const railW = parseNum(p.railWidthMm.value) || 50;
    const railH = parseNum(p.railHeightMm.value) || 100;
    const lowT = parseNum(p.lowerShelfMm.value) || 18;
    const inset = 40;
    const legLen = h - topTotal;
    const longRailLen = w - 2 * (inset + legSec);
    const shortRailLen = d - 2 * (inset + legSec);
    const hasCable = !!p.cablePassThrough.value;
    const lidOpt = p.cableLidOption.value || 'kapakli';

    const parts = [
     { code: 'TZ03-P01', name: 'Üst tabla alt katman (çam)', qty: 1, lengthMm: w, widthMm: d, thicknessMm: topPine, material: topPine + ' mm çam', source: 'parametrik_hesap' },
     { code: 'TZ03-P02', name: 'Üst tabla üst katman (huş)', qty: 1, lengthMm: w, widthMm: d, thicknessMm: topBirch, material: topBirch + ' mm huş', source: 'parametrik_hesap' },
     { code: 'TZ03-P03', name: 'Ayak (' + legSec + '×' + legSec + ')', qty: 4, lengthMm: legLen, widthMm: legSec, thicknessMm: legSec, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ03-P04', name: 'Uzun kayıt (' + railW + '×' + railH + ')', qty: 4, lengthMm: longRailLen, widthMm: railH, thicknessMm: railW, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ03-P05', name: 'Kısa kayıt (' + railW + '×' + railH + ')', qty: 4, lengthMm: shortRailLen, widthMm: railH, thicknessMm: railW, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ03-P06', name: 'Alt tabla (çam)', qty: 1, lengthMm: w - 2 * inset, widthMm: d - 2 * inset, thicknessMm: lowT, material: lowT + ' mm çam', source: 'parametrik_hesap' }
    ];
    if (hasCable && lidOpt === 'kapakli') {
     parts.push({ code: 'TZ03-P07', name: 'Kablo kanalı kapağı', qty: 1, lengthMm: Math.round(w * 0.65), widthMm: 90, thicknessMm: topBirch, material: topBirch + ' mm huş', source: 'parametrik_hesap' });
    }
    const est = estimatePartsCostAndTime(parts, 130);
    return {
     footprintMm: { width: w, depth: d, height: h },
     workZoneOffsetsMm: { front: 800, back: 0, left: 0, right: 0 },
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: 'Kavela Ø10×50 mm / zıvana', qty: 32, spec: 'Ayak-kayıt bağlantısı' },
      { item: 'Tabla sabitleme pabuçları', qty: 8, spec: 'Çalışma paylı' },
      { item: 'Kablo geçiş rozeti / fırça', qty: hasCable ? 2 : 0, spec: lidOpt }
     ],
     measurements: {
      dis_en: makeMeas('Genişlik', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Derinlik', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      yukseklik: makeMeas('Hedef yükseklik', h, p.heightMm.source, { verifiedByUser: p.heightMm.verifiedByUser }),
      ust_tabla_kalinlik: makeMeas('Toplam üst tabla kalınlığı', topTotal, 'parametrik_hesap'),
      ayak_boyu: makeMeas('Ayak boyu', legLen, 'parametrik_hesap'),
      uzun_kayit_boyu: makeMeas('Uzun kayıt boyu', longRailLen, 'parametrik_hesap'),
      kisa_kayit_boyu: makeMeas('Kısa kayıt boyu', shortRailLen, 'parametrik_hesap')
     },
     unknowns: [],
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  },

  'TZ-04': {
   id: 'TZ-04',
   code: 'TZ-04',
   name: 'Mobil tezgâh testere sehpası',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'kesim',
   isSupportOnly: false,
   isPermanent: true,
   summary: 'Bosch GTS 254 için ayrı makine bağlantısı, tabla kotu, hareketli taban ve çıkış desteği tanımlı mobil sehpa.',
   recommendedLayout: { x: 0, y: 1350, rotationDeg: 0 },
   defaultFootprintMm: { width: 800, depth: 1200, height: 900 },
   workZoneOffsetsMm: { front: 900, back: 700, left: 300, right: 900 },
   compatibleEquipment: ['Bosch GTS 254', 'Scheppach DC500 (toz emiş)'],
   capabilities: ['boyuna_kesim', 'enine_kesim', 'plaka_kesim'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap', 'iskenceler'],
   defaultParams: {
    widthMm: { value: 800, unit: 'mm', source: 'varsayim', label: 'Sehpa genişliği', min: 650, max: 1100 },
    depthMm: { value: 1200, unit: 'mm', source: 'varsayim', label: 'Sehpa uzunluğu (çıkış dahil)', min: 900, max: 1600 },
    deckHeightMm: { value: 900, unit: 'mm', source: 'varsayim', label: 'Tabla kotu (yerden)', min: 820, max: 960 },
    machineHeightMm: { value: 330, unit: 'mm', source: 'varsayim', label: 'Bosch GTS 254 gövde yüksekliği', min: 280, max: 400 },
    casterHeightMm: { value: 100, unit: 'mm', source: 'varsayim', label: 'Kilitli tekerlek yüksekliği', min: 70, max: 140 },
    outfeedSupportMm: { value: 550, unit: 'mm', source: 'varsayim', label: 'Çıkış desteği boyu', min: 350, max: 900 },
    machineMountType: { value: 'civata_taban_baglantisi', unit: 'secenek', source: 'varsayim', label: 'Makine bağlantı türü' },
    mobileBaseLocking: { value: true, unit: 'secenek', source: 'varsayim', label: 'Kilitli mobil taban' }
   },
   assemblySteps3D: [
    'Hareketli taban çerçevesi ve kilitli tekerlekleri monte et',
    'Bosch GTS 254 makine yuvasını ve cıvatalı bağlantı plakalarını kur',
    'Tabla kotunu 900 mm referansına göre ayarla',
    'Katlanabilir / ayrı çıkış desteği (outfeed) tablasını bağla'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 800;
    const d = parseNum(p.depthMm.value) || 1200;
    const deckH = parseNum(p.deckHeightMm.value) || 900;
    const machH = parseNum(p.machineHeightMm.value) || 330;
    const casterH = parseNum(p.casterHeightMm.value) || 100;
    const outfeed = parseNum(p.outfeedSupportMm.value) || 550;
    const standCabinetH = Math.max(250, deckH - machH - casterH);
    const sawBayD = Math.max(450, d - outfeed);

    const parts = [
     { code: 'TZ04-P01', name: 'Hareketli taban plakası', qty: 1, lengthMm: d, widthMm: w, thicknessMm: 24, material: '24 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ04-P02', name: 'Bosch GTS 254 makine bağlantı tablası', qty: 1, lengthMm: sawBayD, widthMm: w, thicknessMm: 24, material: '24 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ04-P03', name: 'Çıkış desteği (outfeed) tablası', qty: 1, lengthMm: outfeed, widthMm: w, thicknessMm: 18, material: '18 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ04-P04', name: 'Taşıyıcı yan dikme', qty: 4, lengthMm: standCabinetH, widthMm: 60, thicknessMm: 60, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ04-P05', name: 'Çıkış desteği yan dikme', qty: 2, lengthMm: deckH - casterH - 18, widthMm: 60, thicknessMm: 60, material: 'Masif çam', source: 'parametrik_hesap' }
    ];
    const est = estimatePartsCostAndTime(parts, 135);
    return {
     footprintMm: { width: w, depth: d, height: deckH },
     workZoneOffsetsMm: { front: 900, back: 700, left: 300, right: Math.max(700, outfeed + 200) },
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: 'Kilitli ağır hizmet tekerleği', qty: 4, spec: casterH + ' mm yükseklik' },
      { item: 'Makine bağlantı cıvatası M8', qty: 4, spec: 'Bosch GTS 254 taban delikleri' },
      { item: 'Çıkış desteği menteşe / kilit', qty: 2, spec: 'Ayrı outfeed modülü' }
     ],
     measurements: {
      dis_en: makeMeas('Sehpa genişliği', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Sehpa uzunluğu', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      tabla_kotu: makeMeas('Tabla kotu', deckH, p.deckHeightMm.source, { verifiedByUser: p.deckHeightMm.verifiedByUser }),
      karkas_yuksekligi: makeMeas('Makine altı karkas yüksekliği', standCabinetH, 'parametrik_hesap'),
      cikis_destegi: makeMeas('Çıkış desteği boyu', outfeed, p.outfeedSupportMm.source, { verifiedByUser: p.outfeedSupportMm.verifiedByUser })
     },
     unknowns: [],
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  },

  'TZ-05': {
   id: 'TZ-05',
   code: 'TZ-05',
   name: 'Planya sehpası',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'planya',
   isSupportOnly: false,
   isPermanent: true,
   summary: 'Einhell TC-SP 204/2 için giriş/çıkış doğrultusu, parça boyu, makine bağlantısı ve toz emiş alanı denetimli sehpa.',
   recommendedLayout: { x: 5200, y: 1250, rotationDeg: 0 },
   defaultFootprintMm: { width: 800, depth: 1050, height: 880 },
   workZoneOffsetsMm: { front: 1000, back: 1000, left: 600, right: 0 },
   compatibleEquipment: ['Einhell TC-SP 204/2', 'Scheppach DC500 (toz emiş)'],
   capabilities: ['yuzey_planya', 'kalinlik_planya'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap', 'iskenceler'],
   defaultParams: {
    widthMm: { value: 800, unit: 'mm', source: 'varsayim', label: 'Sehpa genişliği', min: 650, max: 1000 },
    depthMm: { value: 1050, unit: 'mm', source: 'varsayim', label: 'Sehpa uzunluğu', min: 850, max: 1400 },
    heightMm: { value: 880, unit: 'mm', source: 'varsayim', label: 'Çalışma yüksekliği', min: 800, max: 960 },
    maxWorkpieceLengthMm: { value: 1200, unit: 'mm', source: 'varsayim', label: 'Maksimum parça boyu', min: 600, max: 2400 },
    feedAxis: { value: 'Y', unit: 'secenek', source: 'varsayim', label: 'Giriş / çıkış doğrultusu' },
    dustPortClearanceMm: { value: 250, unit: 'mm', source: 'varsayim', label: 'Toz emiş bağlantı boşluğu', min: 150, max: 450 }
   },
   assemblySteps3D: [
    'Ağır yük alt şasesini ve kilitli ayak/tekerlekleri kur',
    'Einhell TC-SP 204/2 bağlantı cıvata eksenlerini işaretle ve sabitle',
    'Giriş ve çıkış doğrultusunda parça destek silindirlerini hizala',
    '100 mm toz emiş bağlantı noktasını ve hortum boşluğunu denetle'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 800;
    const d = parseNum(p.depthMm.value) || 1050;
    const h = parseNum(p.heightMm.value) || 880;
    const maxLen = parseNum(p.maxWorkpieceLengthMm.value) || 1200;
    const dustClr = parseNum(p.dustPortClearanceMm.value) || 250;
    const standH = Math.max(400, h - 380);
    const feedExt = Math.round(maxLen * 0.75);
    const isX = String(p.feedAxis.value || 'Y').toUpperCase() === 'X';

    const parts = [
     { code: 'TZ05-P01', name: 'Makine bağlantı üst tablası', qty: 1, lengthMm: d, widthMm: w, thicknessMm: 24, material: '24 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ05-P02', name: 'Alt depolama tablası', qty: 1, lengthMm: d - 80, widthMm: w - 80, thicknessMm: 18, material: '18 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ05-P03', name: 'Köşe dikme (70×70)', qty: 4, lengthMm: standH, widthMm: 70, thicknessMm: 70, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ05-P04', name: 'Uzun kayıt', qty: 4, lengthMm: d - 140, widthMm: 80, thicknessMm: 40, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ05-P05', name: 'Kısa kayıt', qty: 4, lengthMm: w - 140, widthMm: 80, thicknessMm: 40, material: 'Masif çam', source: 'parametrik_hesap' }
    ];
    const est = estimatePartsCostAndTime(parts, 115);
    return {
     footprintMm: { width: w, depth: d, height: h },
     workZoneOffsetsMm: isX
      ? { front: 600, back: dustClr, left: feedExt, right: feedExt }
      : { front: feedExt, back: feedExt, left: Math.max(600, dustClr), right: 0 },
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: 'Einhell TC-SP 204/2 sabitleme cıvatası M8', qty: 4, spec: 'Titreşim önleyici pullu' },
      { item: '100 mm toz emiş redüksiyon/kelepçe', qty: 1, spec: 'Scheppach DC500 uyumlu' }
     ],
     measurements: {
      dis_en: makeMeas('Sehpa genişliği', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Sehpa uzunluğu', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      yukseklik: makeMeas('Çalışma yüksekliği', h, p.heightMm.source, { verifiedByUser: p.heightMm.verifiedByUser }),
      parca_boyu: makeMeas('Maksimum parça boyu', maxLen, p.maxWorkpieceLengthMm.source, { verifiedByUser: p.maxWorkpieceLengthMm.verifiedByUser }),
      emis_boslugu: makeMeas('Toz emiş bağlantı boşluğu', dustClr, p.dustPortClearanceMm.source, { verifiedByUser: p.dustPortClearanceMm.verifiedByUser })
     },
     unknowns: [],
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  },

  'TZ-06': {
   id: 'TZ-06',
   code: 'TZ-06',
   name: 'Toz emiş istasyonu',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'destek',
   isSupportOnly: true,
   isPermanent: true,
   summary: 'Scheppach DC500 için park alanı, bağlantı noktaları ve hortum güzergâhı. Destek kaynağıdır.',
   recommendedLayout: { x: 5350, y: 2550, rotationDeg: 0 },
   defaultFootprintMm: { width: 650, depth: 650, height: 1550 },
   workZoneOffsetsMm: { front: 500, back: 0, left: 500, right: 0 },
   compatibleEquipment: ['Scheppach DC500', '100 mm esnek emiş hortumu'],
   capabilities: ['toz_emis'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap'],
   defaultParams: {
    widthMm: { value: 650, unit: 'mm', source: 'varsayim', label: 'Park alanı genişliği', min: 550, max: 900 },
    depthMm: { value: 650, unit: 'mm', source: 'varsayim', label: 'Park alanı derinliği', min: 550, max: 900 },
    heightMm: { value: 1550, unit: 'mm', source: 'varsayim', label: 'Torba/filtre dahil yükseklik', min: 1300, max: 1900 },
    hoseLengthMm: { value: 4000, unit: 'mm', source: 'varsayim', label: 'Hortum erişim uzunluğu', min: 2000, max: 8000 },
    portCount: { value: 3, unit: 'adet', source: 'varsayim', label: 'Dağıtıcı bağlantı portu sayısı', min: 1, max: 5 }
   },
   assemblySteps3D: [
    'Scheppach DC500 park kaidesi ve titreşim pedlerini yerleştir',
    'Duvar hortum askısı ve Y-dağıtıcı sürgülü vanalarını monte et',
    'TZ-05, TZ-04 ve TZ-01 yönüne hortum güzergâhını işaretle'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 650;
    const d = parseNum(p.depthMm.value) || 650;
    const h = parseNum(p.heightMm.value) || 1550;
    const hoseL = parseNum(p.hoseLengthMm.value) || 4000;
    const ports = Math.max(1, Math.round(parseNum(p.portCount.value) || 3));

    const parts = [
     { code: 'TZ06-P01', name: 'Park kaide tablası', qty: 1, lengthMm: w, widthMm: d, thicknessMm: 18, material: '18 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ06-P02', name: 'Duvar hortum askı panosu', qty: 1, lengthMm: 600, widthMm: 400, thicknessMm: 18, material: '18 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ06-P03', name: 'Sürgülü vana taşıyıcı konsol', qty: ports, lengthMm: 200, widthMm: 120, thicknessMm: 18, material: '18 mm huş kontrplak', source: 'parametrik_hesap' }
    ];
    const est = estimatePartsCostAndTime(parts, 60);
    return {
     footprintMm: { width: w, depth: d, height: h },
     workZoneOffsetsMm: { front: 500, back: 0, left: 500, right: 0 },
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: '100 mm sürgülü hava vanası (blast gate)', qty: ports, spec: 'Makine portları için' },
      { item: '100 mm hortum kelepçesi', qty: ports * 2, spec: 'Paslanmaz' }
     ],
     measurements: {
      dis_en: makeMeas('Park alanı genişliği', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Park alanı derinliği', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      hortum_boyu: makeMeas('Hortum erişim boyu', hoseL, p.hoseLengthMm.source, { verifiedByUser: p.hoseLengthMm.verifiedByUser })
     },
     unknowns: [],
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  },

  'TZ-07': {
   id: 'TZ-07',
   code: 'TZ-07',
   name: 'Freze ve el aletleri tezgâhı',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'freze_el_aletleri',
   isSupportOnly: false,
   isPermanent: true,
   summary: 'Bosch POF 1200 AE çalışma yüzeyi + Einhell akülü yassı freze ve el planyası için ayrı modüller. Üretici uyumu doğrulanmadan ters montaj varsayılmaz.',
   recommendedLayout: { x: 0, y: 3350, rotationDeg: 0 },
   defaultFootprintMm: { width: 1450, depth: 650, height: 900 },
   workZoneOffsetsMm: { front: 0, back: 800, left: 100, right: 200 },
   compatibleEquipment: ['Bosch POF 1200 AE', 'Einhell akülü yassı freze', 'Einhell akülü el planyası', 'Japon Ryoba testere', 'Dasqua dijital kumpas'],
   capabilities: ['frezeleme', 'yassi_freze_birlestirme', 'el_planyalama', 'el_aletleri'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap', 'iskenceler'],
   defaultParams: {
    widthMm: { value: 1450, unit: 'mm', source: 'varsayim', label: 'Genişlik', min: 1100, max: 2000 },
    depthMm: { value: 650, unit: 'mm', source: 'varsayim', label: 'Derinlik', min: 550, max: 850 },
    heightMm: { value: 900, unit: 'mm', source: 'varsayim', label: 'Yükseklik', min: 800, max: 980 },
    routerInvertedMount: { value: false, unit: 'secenek', source: 'varsayim', label: 'Bosch POF 1200 AE ters montaj' },
    routerManufacturerCompatibilityVerified: { value: false, unit: 'secenek', source: 'bilinmiyor', label: 'Üretici ters montaj uyumu doğrulandı mı?' },
    biscuitJointerModule: { value: true, unit: 'secenek', source: 'varsayim', label: 'Einhell akülü yassı freze modülü' },
    handPlanerModule: { value: true, unit: 'secenek', source: 'varsayim', label: 'Einhell akülü el planyası modülü' }
   },
   assemblySteps3D: [
    'Tezgâh karkasını ve alt alet çekmece/raf yuvalarını kur',
    'Bosch POF 1200 AE üst çalışma yüzeyini ve parça sabitleme kanallarını hazırla',
    'Einhell akülü yassı freze ve el planyası için ayrı yuva modüllerini yerleştir',
    'El aletleri ve ölçüm aletleri askı panosunu sabitle'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 1450;
    const d = parseNum(p.depthMm.value) || 650;
    const h = parseNum(p.heightMm.value) || 900;
    const wantsInverted = !!p.routerInvertedMount.value;
    const mfgVerified = !!p.routerManufacturerCompatibilityVerified.value;
    const invertedAllowed = wantsInverted && mfgVerified;
    const unknowns = [];

    if (!mfgVerified) {
     unknowns.push({
      field: 'routerManufacturerCompatibilityVerified',
      stationId: 'TZ-07',
      severity: wantsInverted ? 'engelleyici' : 'bilgi',
      message: 'Bosch POF 1200 AE için üretici ters montaj uyumu doğrulanmadı; ters montaj varsayılmıyor (yalnız üstten çalışma yüzeyi aktif).'
     });
    }

    const parts = [
     { code: 'TZ07-P01', name: 'Ana çalışma yüzeyi (üst tabla)', qty: 1, lengthMm: w, widthMm: d, thicknessMm: 24, material: '24 mm huş kontrplak', source: 'parametrik_hesap' },
     { code: 'TZ07-P02', name: 'Ayak (70×70)', qty: 4, lengthMm: h - 24, widthMm: 70, thicknessMm: 70, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ07-P03', name: 'Uzun kayıt', qty: 4, lengthMm: w - 180, widthMm: 90, thicknessMm: 40, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ07-P04', name: 'Kısa kayıt', qty: 4, lengthMm: d - 180, widthMm: 90, thicknessMm: 40, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ07-P05', name: 'Alt alet rafı', qty: 1, lengthMm: w - 120, widthMm: d - 120, thicknessMm: 18, material: '18 mm kontrplak', source: 'parametrik_hesap' }
    ];
    if (p.biscuitJointerModule.value) {
     parts.push({ code: 'TZ07-M01', name: 'Einhell akülü yassı freze modül kutusu', qty: 1, lengthMm: 380, widthMm: 260, thicknessMm: 18, material: '18 mm kontrplak', source: 'parametrik_hesap' });
    }
    if (p.handPlanerModule.value) {
     parts.push({ code: 'TZ07-M02', name: 'Einhell akülü el planyası modül kutusu', qty: 1, lengthMm: 380, widthMm: 260, thicknessMm: 18, material: '18 mm kontrplak', source: 'parametrik_hesap' });
    }
    const est = estimatePartsCostAndTime(parts, 125);
    return {
     footprintMm: { width: w, depth: d, height: h },
     workZoneOffsetsMm: { front: 0, back: 800, left: 100, right: 200 },
     routerInvertedMountActive: invertedAllowed,
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: 'T-kanal sabitleme rayı', qty: 2, spec: (w - 200) + ' mm' },
      { item: 'Ahşap vidası 4,5×50 mm', qty: 48, spec: 'Karkas ve modül bağlantısı' }
     ],
     measurements: {
      dis_en: makeMeas('Genişlik', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Derinlik', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      yukseklik: makeMeas('Yükseklik', h, p.heightMm.source, { verifiedByUser: p.heightMm.verifiedByUser })
     },
     unknowns,
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  },

  'TZ-08': {
   id: 'TZ-08',
   code: 'TZ-08',
   name: 'Merkez montaj adası',
   category: 'tezgahlar_ve_istasyonlar',
   resourceRole: 'montaj',
   isSupportOnly: false,
   isPermanent: true,
   summary: 'Serbest çalışma yüzeyi, değişken yükseklik, alt raf, işkence payı ve sökülebilir modüller. Mobilya montajının ana kaynağı.',
   recommendedLayout: { x: 2100, y: 1700, rotationDeg: 0 },
   defaultFootprintMm: { width: 1800, depth: 850, height: 900 },
   workZoneOffsetsMm: { front: 750, back: 750, left: 750, right: 750 },
   compatibleEquipment: ['İşkenceler', 'Hands minifix aparatı', 'Matkap', 'Sökülebilir mengene modülü'],
   capabilities: ['montaj', 'tutkallama', 'iskence_sabitleme', 'zimpara', 'delme'],
   buildDependencies: ['el_testeresi_veya_gecici_testere', 'matkap', 'iskenceler'],
   defaultParams: {
    widthMm: { value: 1800, unit: 'mm', source: 'varsayim', label: 'Yüzey uzunluğu', min: 1200, max: 2400 },
    depthMm: { value: 850, unit: 'mm', source: 'varsayim', label: 'Yüzey genişliği', min: 650, max: 1200 },
    heightMm: { value: 900, unit: 'mm', source: 'varsayim', label: 'Değişken çalışma yüksekliği', min: 750, max: 1000 },
    topThicknessMm: { value: 36, unit: 'mm', source: 'varsayim', label: 'Üst tabla kalınlığı', min: 24, max: 54 },
    clampOverhangMm: { value: 60, unit: 'mm', source: 'varsayim', label: 'İşkence taşma payı (kenar başı)', min: 40, max: 120 },
    hasLowerShelf: { value: true, unit: 'secenek', source: 'varsayim', label: 'Alt raf dahil' },
    removableModules: { value: ['mengene_modulu', 'raf_modulu'], unit: 'liste', source: 'varsayim', label: 'Sökülebilir modüller' }
   },
   assemblySteps3D: [
    'Değişken yükseklikli 4 ana ayağı ve kayıt çerçevesini birleştir',
    'Alt depolama rafını karkas alt kayıtlarına oturt',
    'İşkence taşma paylı 1800×850 mm üst montaj tablasını sabitle',
    'Sökülebilir mengene ve yardımcı modülleri kilit pimleriyle tak'
   ],
   computeParametric: function (p) {
    const w = parseNum(p.widthMm.value) || 1800;
    const d = parseNum(p.depthMm.value) || 850;
    const h = parseNum(p.heightMm.value) || 900;
    const topT = parseNum(p.topThicknessMm.value) || 36;
    const overhang = Math.max(40, parseNum(p.clampOverhangMm.value) || 60);
    const legSec = 80;
    const legLen = h - topT;
    const frameW = w - 2 * overhang;
    const frameD = d - 2 * overhang;
    const longRail = frameW - 2 * legSec;
    const shortRail = frameD - 2 * legSec;

    const parts = [
     { code: 'TZ08-P01', name: 'Ana montaj tablası (çift kat)', qty: 1, lengthMm: w, widthMm: d, thicknessMm: topT, material: topT + ' mm huş kontrplak / MDF', source: 'parametrik_hesap' },
     { code: 'TZ08-P02', name: 'Ana ayak (80×80)', qty: 4, lengthMm: legLen, widthMm: legSec, thicknessMm: legSec, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ08-P03', name: 'Uzun kayıt', qty: 4, lengthMm: longRail, widthMm: 100, thicknessMm: 50, material: 'Masif çam', source: 'parametrik_hesap' },
     { code: 'TZ08-P04', name: 'Kısa kayıt', qty: 4, lengthMm: shortRail, widthMm: 100, thicknessMm: 50, material: 'Masif çam', source: 'parametrik_hesap' }
    ];
    if (p.hasLowerShelf.value) {
     parts.push({ code: 'TZ08-P05', name: 'Alt raf tablası', qty: 1, lengthMm: frameW - 40, widthMm: frameD - 40, thicknessMm: 18, material: '18 mm kontrplak', source: 'parametrik_hesap' });
    }
    const mods = Array.isArray(p.removableModules.value) ? p.removableModules.value : [];
    if (mods.length > 0) {
     parts.push({ code: 'TZ08-M01', name: 'Sökülebilir modül taşıyıcı (' + mods.join(', ') + ')', qty: mods.length, lengthMm: 350, widthMm: 220, thicknessMm: 24, material: '24 mm huş kontrplak', source: 'parametrik_hesap' });
    }
    const est = estimatePartsCostAndTime(parts, 150);
    return {
     footprintMm: { width: w, depth: d, height: h },
     workZoneOffsetsMm: { front: 750, back: 750, left: 750, right: 750 },
     parts,
     cutList: parts.map(x => Object.assign({}, x)),
     connections: [
      { item: 'Kavela / zıvana + M10 karkas cıvatası', qty: 16, spec: 'Sökülebilir karkas' },
      { item: 'Ayarlanabilir ağır hizmet ayak / kilitli tekerlek', qty: 4, spec: 'Değişken yükseklik' },
      { item: 'Sökülebilir modül kilit pimi', qty: mods.length * 2, spec: 'Hızlı sök-tak' }
     ],
     measurements: {
      dis_en: makeMeas('Montaj yüzeyi uzunluğu', w, p.widthMm.source, { verifiedByUser: p.widthMm.verifiedByUser }),
      derinlik: makeMeas('Montaj yüzeyi genişliği', d, p.depthMm.source, { verifiedByUser: p.depthMm.verifiedByUser }),
      yukseklik: makeMeas('Çalışma yüksekliği', h, p.heightMm.source, { verifiedByUser: p.heightMm.verifiedByUser }),
      iskence_payi: makeMeas('İşkence taşma payı (kenar)', overhang, p.clampOverhangMm.source, { verifiedByUser: p.clampOverhangMm.verifiedByUser }),
      ayak_boyu: makeMeas('Ayak boyu', legLen, 'parametrik_hesap')
     },
     unknowns: [],
     estimatedCostTry: est.estimatedCostTry,
     estimatedTimeMin: est.estimatedTimeMin
    };
   }
  }
 };

 // ==========================================================================
 // 2. TAŞINABİLİR ALETLER, GEÇİCİ İSTASYONLAR VE ÖRNEK ÜRÜN VERİLERİ
 // ==========================================================================
 const MATRIX_PORTABLE_TOOLS = [
  {
   id: 'japon_ryoba_testere',
   name: 'Japon Ryoba testere',
   usableWithoutFixedStation: true,
   capabilities: ['el_kesimi', 'ince_kesim'],
   recommendedStorage: ['TZ-07', 'TZ-02'],
   storageNote: 'TZ-07 el aletleri panosunda veya TZ-02 erişilebilir üst rafta.'
  },
  {
   id: 'dasqua_dijital_kumpas',
   name: 'Dasqua dijital kumpas',
   usableWithoutFixedStation: true,
   capabilities: ['hassas_olcum'],
   recommendedStorage: ['TZ-07', 'TZ-03', 'TZ-02'],
   storageNote: 'TZ-07 veya TZ-03 ölçüm çekmecesinde koruyucu kutusuyla.'
  },
  {
   id: 'hands_minifix_aparati',
   name: 'Hands minifix aparatı',
   usableWithoutFixedStation: true,
   capabilities: ['minifix_delme', 'birlestirme'],
   recommendedStorage: ['TZ-08', 'TZ-02'],
   storageNote: 'TZ-08 alt rafında veya TZ-02 donanım kutusunda.'
  },
  {
   id: 'matkap',
   name: 'Akülü matkap / vidalama',
   usableWithoutFixedStation: true,
   capabilities: ['delme', 'vidalama'],
   recommendedStorage: ['TZ-07', 'TZ-08'],
   storageNote: 'TZ-07 şarj istasyonunda veya TZ-08 yan askısında.'
  },
  {
   id: 'iskenceler',
   name: 'İşkence seti',
   usableWithoutFixedStation: true,
   capabilities: ['iskence_sabitleme', 'tutkallama'],
   recommendedStorage: ['TZ-08', 'TZ-02'],
   storageNote: 'TZ-08 montaj adası yan askısında veya TZ-02 alt bölmesinde.'
  }
 ];

 const MATRIX_TEMPORARY_STATIONS = [
  {
   id: 'gecici_testere_1',
   name: 'Mevcut geçici testere istasyonu 1',
   isPermanent: false,
   isTemporary: true,
   status: 'mevcut_gecici',
   capabilities: ['kaba_kesim', 'destek_yuzeyi'],
   note: 'Kalıcı TZ-01..TZ-08 modellerinden ayrı tutulur; ilk tezgâhların yapımında geçici destek olarak kullanılabilir.'
  },
  {
   id: 'gecici_testere_2',
   name: 'Mevcut geçici testere istasyonu 2',
   isPermanent: false,
   isTemporary: true,
   status: 'mevcut_gecici',
   capabilities: ['kaba_kesim', 'destek_yuzeyi'],
   note: 'Kalıcı TZ-01..TZ-08 modellerinden ayrı tutulur.'
  }
 ];

 const SAMPLE_PRODUCTS = {
  'TT-02': {
   code: 'TT-02',
   name: 'Üç Ayaklı Üçgen Tabure',
   wood: 'Masif huş',
   dimsMm: { width: 380, depth: 380, height: 450 },
   geometryNote: 'Oturak yuvarlak (Ø380 mm), kayıtlar üçgen düzenli (60° köşe / 30°-30° verev).',
   clampMarginMm: 60,
   assemblyStages: [
    { stage: 1, name: 'Ayak ve üçgen kayıt alt çerçeve montajı', lengthMm: 450, widthMm: 340, clampMarginMm: 60 },
    { stage: 2, name: 'Üçgen üst kayıt birleştirme', lengthMm: 360, widthMm: 360, clampMarginMm: 60 },
    { stage: 3, name: 'Yuvarlak oturak (Ø380 mm) montajı', lengthMm: 380, widthMm: 380, clampMarginMm: 60 }
   ],
   operations: [
    { id: 'op-kesim', title: 'Ayak ve kayıt kesimi', capability: 'gonye_kesim', durationMin: 35, startMin: 0, endMin: 35 },
    { id: 'op-montaj', title: 'Ayak-kayıt-oturak montajı', capability: 'montaj', durationMin: 45, startMin: 35, endMin: 80 }
   ],
   estimatedMaterialCostTry: 650,
   estimatedBuildTimeMin: 80
  },
  'TM-04': {
   code: 'TM-04',
   name: 'A-Kirişli Banket Masası',
   wood: 'Masif ceviz / akasya',
   dimsMm: { width: 2000, depth: 900, height: 750 },
   geometryNote: 'A-ayak 12° paralel verev, 2000×900 mm tam boy tabla.',
   clampMarginMm: 60,
   assemblyStages: [
    { stage: 1, name: 'A-ayak şasesi montajı', lengthMm: 820, widthMm: 710, clampMarginMm: 60 },
    { stage: 2, name: 'Uzun travers bağlantısı', lengthMm: 1750, widthMm: 710, clampMarginMm: 60 },
    { stage: 3, name: '2000×900 mm masa tablası tutkallama ve montajı', lengthMm: 2000, widthMm: 900, clampMarginMm: 60 }
   ],
   operations: [
    { id: 'op-kesim', title: 'Tabla ve kiriş kesimi', capability: 'boyuna_kesim', durationMin: 60, startMin: 0, endMin: 60 },
    { id: 'op-montaj', title: 'Masa şase ve tabla montajı', capability: 'montaj', durationMin: 120, startMin: 60, endMin: 180 }
   ],
   estimatedMaterialCostTry: 8500,
   estimatedBuildTimeMin: 180
  }
 };

 // ==========================================================================
 // 3. İSTASYON OLUŞTURMA VE PROFİL YÖNETİMİ
 // ==========================================================================
 function buildStationInstance(stationId, overrides) {
  const meta = STATIONS_META[stationId];
  if (!meta) return null;
  const ov = overrides || {};
  const params = deepClone(meta.defaultParams);
  if (ov.params && typeof ov.params === 'object') {
   Object.keys(ov.params).forEach(k => {
    if (params[k]) {
     if (ov.params[k] && typeof ov.params[k] === 'object' && 'value' in ov.params[k]) {
      params[k] = Object.assign({}, params[k], ov.params[k]);
     } else {
      params[k].value = ov.params[k];
     }
    }
   });
  }
  const computed = meta.computeParametric(params);
  const layout = Object.assign(
   { x: meta.recommendedLayout.x, y: meta.recommendedLayout.y, rotationDeg: meta.recommendedLayout.rotationDeg || 0, locked: false },
   ov.layout || {}
  );
  return {
   id: meta.id,
   code: meta.code,
   name: meta.name,
   category: meta.category,
   resourceRole: meta.resourceRole,
   isSupportOnly: meta.isSupportOnly,
   isPermanent: true,
   summary: meta.summary,
   status: STATION_STATUSES.includes(ov.status) ? ov.status : 'taslak',
   digitalRehearsalCompleted: !!ov.digitalRehearsalCompleted,
   readyConfirmedByUser: !!ov.readyConfirmedByUser,
   readyConfirmedAt: ov.readyConfirmedAt || null,
   layout,
   recommendedLayout: deepClone(meta.recommendedLayout),
   params,
   footprintMm: computed.footprintMm,
   workZoneOffsetsMm: computed.workZoneOffsetsMm,
   routerInvertedMountActive: computed.routerInvertedMountActive === true,
   parts: computed.parts,
   cutList: computed.cutList,
   connections: computed.connections,
   measurements: computed.measurements,
   unknowns: computed.unknowns,
   compatibleEquipment: meta.compatibleEquipment.slice(),
   capabilities: meta.capabilities.slice(),
   buildDependencies: meta.buildDependencies.slice(),
   assemblySteps3D: meta.assemblySteps3D.slice(),
   estimatedCostTry: computed.estimatedCostTry,
   estimatedTimeMin: computed.estimatedTimeMin
  };
 }

 function createEmptyProfile(opts) {
  const o = opts || {};
  const ts = nowIso();
  return {
   schemaVersion: SCHEMA_VERSION,
   profileId: o.profileId || 'kullanici_atolye',
   profileName: o.profileName || 'Kişisel Atölyem',
   isExampleProfile: false,
   room: {
    widthMm: parseNum(o.widthMm) || 4000,
    depthMm: parseNum(o.depthMm) || 3000,
    heightMm: parseNum(o.heightMm),
    origin: 'sol_arka',
    doors: Array.isArray(o.doors) ? deepClone(o.doors) : [],
    windows: Array.isArray(o.windows) ? deepClone(o.windows) : [],
    obstacles: Array.isArray(o.obstacles) ? deepClone(o.obstacles) : [],
    verifications: {
     doorSwingVerified: false,
     windowClearanceVerified: false,
     materialFlowVerified: false,
     dustExtractionVerified: false,
     machineManualClearancesVerified: false,
     circulationVerified: false
    }
   },
   stations: {},
   temporaryStations: [],
   portableTools: [],
   stock: {
    lumber: { status: 'bilinmiyor', quantity: null, unit: 'm3', note: 'Kereste stok miktarı bilinmiyor.' },
    plywood: { status: 'bilinmiyor', quantity: null, unit: 'plaka', note: 'Kontrplak stok miktarı bilinmiyor.' }
   },
   savedProjects: [],
   layoutHistory: [],
   meta: { createdAt: ts, updatedAt: ts }
  };
 }

 // MATRIX STUDIO Örnek Profili — Yalnız kullanıcının açık seçimiyle yüklenir, başka kullanıcılara otomatik yazılmaz!
 function loadMatrixExampleProfile(opts) {
  const o = opts || {};
  const ts = nowIso();
  const stations = {};
  STATION_IDS.forEach(id => {
   stations[id] = buildStationInstance(id, { status: 'taslak' });
  });
  const state = {
   schemaVersion: SCHEMA_VERSION,
   profileId: 'matrix_studio_ornek',
   profileName: 'MATRIX STUDIO (Örnek Profil)',
   isExampleProfile: true,
   room: {
    widthMm: 6000,
    depthMm: 4000,
    heightMm: null,
    origin: 'sol_arka',
    doors: [{ id: 'kapi-1', label: 'Atölye giriş kapısı (konum/açılım doğrulanmadı)', verified: false }],
    windows: [{ id: 'pencere-1', label: 'Pencere açıklığı (doğrulanmadı)', verified: false }],
    obstacles: [],
    verifications: {
     doorSwingVerified: false,
     windowClearanceVerified: false,
     materialFlowVerified: false,
     dustExtractionVerified: false,
     machineManualClearancesVerified: false,
     circulationVerified: false
    }
   },
   stations,
   temporaryStations: deepClone(MATRIX_TEMPORARY_STATIONS),
   portableTools: deepClone(MATRIX_PORTABLE_TOOLS),
   stock: {
    lumber: { status: 'bilinmiyor', quantity: null, unit: 'm3', note: 'Kereste stok miktarı bilinmiyor.' },
    plywood: { status: 'bilinmiyor', quantity: null, unit: 'plaka', note: 'Kontrplak stok miktarı bilinmiyor.' }
   },
   savedProjects: [],
   layoutHistory: [],
   meta: { createdAt: ts, updatedAt: ts, note: 'Seçilebilir örnek profil. Kalıcı istasyonların tamamlandığı varsayılmaz.' }
  };
  if (o.persist === true) {
   saveState(state);
  }
  return state;
 }

 function saveState(state) {
  if (!state || typeof state !== 'object') return { ok: false, error: 'Geçersiz atölye durumu.' };
  state.schemaVersion = SCHEMA_VERSION;
  state.meta = state.meta || {};
  state.meta.updatedAt = nowIso();
  try {
   localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
   return { ok: true };
  } catch (err) {
   return { ok: false, error: err && err.message ? err.message : 'Kayıt başarısız.' };
  }
 }

 // Kişisel kayıt yoksa boş kullanıcı profili döner — MATRIX profilini ASLA otomatik yazmaz!
 function loadState() {
  try {
   const raw = localStorage.getItem(STORAGE_KEY);
   if (!raw) return createEmptyProfile();
   const parsed = JSON.parse(raw);
   return migrateLegacyProfile(parsed);
  } catch (_) {
   return createEmptyProfile();
  }
 }

 function exportProfileJson(state) {
  return JSON.stringify({
   schemaVersion: SCHEMA_VERSION,
   storageKey: STORAGE_KEY,
   exportedAt: nowIso(),
   state: deepClone(state)
  }, null, 2);
 }

 function importProfileJson(jsonOrObj, opts) {
  let payload = jsonOrObj;
  if (typeof jsonOrObj === 'string') {
   try {
    payload = JSON.parse(jsonOrObj);
   } catch (err) {
    return { ok: false, error: 'Geçersiz JSON biçimi.' };
   }
  }
  if (!payload || typeof payload !== 'object') return { ok: false, error: 'Boş aktarım verisi.' };
  const rawState = payload.state && typeof payload.state === 'object' ? payload.state : payload;
  const migrated = migrateLegacyProfile(rawState);
  if (opts && opts.persist === true) {
   saveState(migrated);
  }
  return { ok: true, state: migrated };
 }

 // Eski ekipman profili (talas.ekipman.1) veya eski şema sürümlerini kayıpsız uyarlar
 function migrateLegacyProfile(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyProfile();
  // Eski talas.ekipman.1 formatı: { preset: 'hobi', owned: ['el_testeresi', ...] }
  if (Array.isArray(raw.owned) && !raw.stations) {
   const base = createEmptyProfile({ profileId: 'eski_ekipman_aktarim', profileName: 'Eski Ekipman Profilinden Aktarılan Atölye' });
   base.portableTools = raw.owned.map(id => ({
    id: String(id),
    name: String(id),
    usableWithoutFixedStation: true,
    capabilities: [String(id)],
    recommendedStorage: [],
    fromLegacyPreset: raw.preset || 'ozel'
   }));
   base.meta.migratedFrom = 'talas.ekipman.1';
   return base;
  }
  const base = createEmptyProfile({
   profileId: raw.profileId,
   profileName: raw.profileName,
   widthMm: raw.room && raw.room.widthMm,
   depthMm: raw.room && raw.room.depthMm,
   heightMm: raw.room && raw.room.heightMm
  });
  base.isExampleProfile = !!raw.isExampleProfile;
  if (raw.room && typeof raw.room === 'object') {
   base.room = Object.assign({}, base.room, deepClone(raw.room));
   base.room.verifications = Object.assign({}, createEmptyProfile().room.verifications, raw.room.verifications || {});
  }
  if (raw.stations && typeof raw.stations === 'object') {
   Object.keys(raw.stations).forEach(id => {
    const s = raw.stations[id];
    if (STATIONS_META[id]) {
     base.stations[id] = buildStationInstance(id, s);
    } else if (s && typeof s === 'object') {
     base.stations[id] = deepClone(s);
    }
   });
  }
  if (Array.isArray(raw.temporaryStations)) base.temporaryStations = deepClone(raw.temporaryStations);
  if (Array.isArray(raw.portableTools)) base.portableTools = deepClone(raw.portableTools);
  if (raw.stock && typeof raw.stock === 'object') base.stock = deepClone(raw.stock);
  if (Array.isArray(raw.savedProjects)) base.savedProjects = deepClone(raw.savedProjects);
  if (Array.isArray(raw.layoutHistory)) base.layoutHistory = deepClone(raw.layoutHistory);
  base.meta = Object.assign({}, base.meta, raw.meta || {});
  return base;
 }

 // ==========================================================================
 // 4. PARAMETRİK GÜNCELLEME (recalcStation)
 // ==========================================================================
 function recalcStation(state, stationId, paramPatch, opts) {
  if (!state || !state.stations || !state.stations[stationId]) {
   return { ok: false, error: 'İstasyon bulunamadı: ' + stationId };
  }
  const meta = STATIONS_META[stationId];
  if (!meta) return { ok: false, error: 'İstasyon tanımı yok: ' + stationId };

  const st = state.stations[stationId];
  const o = opts || {};
  const fromUser = o.fromUser !== false;
  const patch = paramPatch || {};
  const changedFields = [];
  const blockedFields = [];

  // TZ-07 Ters montaj güvenlik kalkanı: üretici uyumu doğrulanmadan ters montaj açılamaz!
  if (stationId === 'TZ-07' && patch.routerInvertedMount === true) {
   const willBeVerified = patch.routerManufacturerCompatibilityVerified === true ||
    (st.params.routerManufacturerCompatibilityVerified && st.params.routerManufacturerCompatibilityVerified.value === true);
   if (!willBeVerified) {
    blockedFields.push({
     field: 'routerInvertedMount',
     reason: 'Bosch POF 1200 AE için üretici uyumu doğrulanmadan ters montaj varsayılamaz.'
    });
    delete patch.routerInvertedMount;
   }
  }

  Object.keys(patch).forEach(k => {
   if (!st.params[k]) return;
   const target = st.params[k];
   // Kullanıcı doğruladığı bir değeri dış/otomatik öneri ezemez!
   if (target.verifiedByUser && !fromUser) {
    blockedFields.push({ field: k, reason: 'Kullanıcı tarafından doğrulanmış değer korundu.' });
    return;
   }
   const incoming = patch[k];
   if (target.value !== incoming) {
    target.value = incoming;
    if (incoming === null || incoming === '') {
     target.source = 'bilinmiyor';
     target.verifiedByUser = false;
    } else if (fromUser) {
     target.source = 'kullanici';
     target.verifiedByUser = true;
    } else if (o.source && MEASUREMENT_SOURCES.includes(o.source)) {
     target.source = o.source;
    }
    changedFields.push(k);
   }
  });

  const computed = meta.computeParametric(st.params);
  st.footprintMm = computed.footprintMm;
  st.workZoneOffsetsMm = computed.workZoneOffsetsMm;
  st.routerInvertedMountActive = computed.routerInvertedMountActive === true;
  st.parts = computed.parts;
  st.cutList = computed.cutList;
  st.connections = computed.connections;
  st.measurements = computed.measurements;
  st.unknowns = computed.unknowns;
  st.estimatedCostTry = computed.estimatedCostTry;
  st.estimatedTimeMin = computed.estimatedTimeMin;

  const validation = validateRoomLayout(state);
  return {
   ok: blockedFields.length === 0,
   station: st,
   changedFields,
   blockedFields,
   validation
  };
 }

 // ==========================================================================
 // 5. 4 AŞAMALI İSTASYON YAŞAM DÖNGÜSÜ VE KAYNAK BAĞIMLILIK DENETİMİ
 // ==========================================================================
 function setStationStatus(state, stationId, status, opts) {
  const st = state && state.stations && state.stations[stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı: ' + stationId };
  if (!STATION_STATUSES.includes(status)) return { ok: false, error: 'Geçersiz durum: ' + status };
  const o = opts || {};

  if (status === 'atolyemde_hazir') {
   if (o.triggeredBy === 'dijital_montaj' || o.triggeredBy === 'egitim_puani' || o.userConfirmed !== true) {
    return {
     ok: false,
     blocked: true,
     status: st.status,
     reason: 'Yalnız kullanıcı "Gerçekte kurdum" onayı verdiğinde istasyon atölyemde hazır olur. Dijital prova veya eğitim puanı fiziksel tamamlanma sayılmaz.'
    };
   }
   st.status = 'atolyemde_hazir';
   st.readyConfirmedByUser = true;
   st.readyConfirmedAt = nowIso();
   return { ok: true, stationId, status: st.status, readyConfirmedByUser: true };
  }

  if (status === 'dijital_prova') {
   st.digitalRehearsalCompleted = true;
  }
  st.status = status;
  if (status !== 'atolyemde_hazir') {
   st.readyConfirmedByUser = false;
  }
  return { ok: true, stationId, status: st.status };
 }

 function completeDigitalRehearsal(state, stationId) {
  const st = state && state.stations && state.stations[stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı: ' + stationId };
  st.digitalRehearsalCompleted = true;
  if (st.status === 'taslak') st.status = 'dijital_prova';
  return {
   ok: true,
   stationId,
   status: st.status,
   readyForProduction: st.status === 'atolyemde_hazir',
   note: 'Dijital prova tamamlandı; fiziksel kurulum kullanıcı tarafından doğrulanmadan hazır kaynak sayılmaz.'
  };
 }

 // Hazır durumunu geri alır; bağlı projeleri uyarır ama sessizce DEĞİŞTİRMEZ!
 function revokeStationReady(state, stationId, opts) {
  const st = state && state.stations && state.stations[stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı: ' + stationId };
  const o = opts || {};
  const previousStatus = st.status;
  const targetStatus = STATION_STATUSES.includes(o.targetStatus) && o.targetStatus !== 'atolyemde_hazir'
   ? o.targetStatus
   : 'yapimda';

  st.status = targetStatus;
  st.readyConfirmedByUser = false;
  st.readyConfirmedAt = null;

  const projects = Array.isArray(o.projects) ? o.projects : (Array.isArray(state.savedProjects) ? state.savedProjects : []);
  const affectedProjects = [];
  projects.forEach(prj => {
   const usesInAssigned = Array.isArray(prj.assignedStations) && prj.assignedStations.includes(stationId);
   const usesInOps = Array.isArray(prj.operations) && prj.operations.some(op => op.stationId === stationId);
   if (usesInAssigned || usesInOps) {
    affectedProjects.push({
     projectId: prj.id || prj.code,
     title: prj.title || prj.name || prj.id,
     stationId,
     originalPlanPreserved: true
    });
   }
  });

  return {
   ok: true,
   stationId,
   previousStatus,
   newStatus: st.status,
   affectedProjects,
   replanSuggested: true,
   projectsMutated: false,
   warning: affectedProjects.length > 0
    ? stationId + ' devreden çıktı. ' + affectedProjects.length + ' bağlı proje etkilendi; önceki planlar değiştirilmedi, yeniden planlama öneriliyor.'
    : stationId + ' hazır durumundan çıkarıldı.'
  };
 }

 function detectResourceCycle(stationsMap) {
  const map = stationsMap || {};
  const visiting = new Set();
  const visited = new Set();
  const cycles = [];

  function dfs(id, path) {
   if (visiting.has(id)) {
    cycles.push(path.concat(id));
    return;
   }
   if (visited.has(id)) return;
   visiting.add(id);
   const st = map[id];
   const deps = st && Array.isArray(st.buildDependencies) ? st.buildDependencies : [];
   deps.forEach(dep => {
    if (map[dep]) dfs(dep, path.concat(id));
   });
   visiting.delete(id);
   visited.add(id);
  }

  Object.keys(map).forEach(id => dfs(id, []));
  return { hasCycle: cycles.length > 0, cycles };
 }

 // İlk tezgâh (ör. TZ-08) kendi varlığına bağlı olmadan yapılabilir!
 function canBuildStationWithoutSelf(state, stationId) {
  const st = state && state.stations && state.stations[stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı: ' + stationId };
  const deps = Array.isArray(st.buildDependencies) ? st.buildDependencies : [];
  const selfDep = deps.includes(stationId);
  const cycleCheck = detectResourceCycle(state.stations);
  const availableSupports = [];
  const missingResources = [];

  (state.portableTools || []).forEach(t => {
   if (t.usableWithoutFixedStation) availableSupports.push({ type: 'tasinabilir_alet', id: t.id, name: t.name });
  });
  (state.temporaryStations || []).forEach(ts => {
   availableSupports.push({ type: 'gecici_istasyon', id: ts.id, name: ts.name });
  });
  Object.keys(state.stations || {}).forEach(id => {
   if (id !== stationId && state.stations[id].status === 'atolyemde_hazir') {
    availableSupports.push({ type: 'hazir_istasyon', id, name: state.stations[id].name });
   }
  });

  if (availableSupports.length === 0) {
   missingResources.push('Doğrulanmış taşınabilir alet veya geçici destek tanımlı değil (yapı market kesimi / el aleti desteği gerekebilir).');
  }

  return {
   ok: !selfDep && !cycleCheck.hasCycle,
   stationId,
   noSelfDependency: !selfDep,
   hasCycle: cycleCheck.hasCycle,
   cycles: cycleCheck.cycles,
   availableSupports,
   missingResources,
   canStartBuild: !selfDep && !cycleCheck.hasCycle
  };
 }

 // ==========================================================================
 // 6. 6000 × 4000 mm ODA PLANI MOTORU
 // ==========================================================================
 function normalizeRotation(deg) {
  const n = ((Math.round(Number(deg) || 0) % 360) + 360) % 360;
  if (n === 90 || n === 180 || n === 270) return n;
  return 0;
 }

 function getStationRects(station) {
  const rot = normalizeRotation(station.layout && station.layout.rotationDeg);
  const fw = station.footprintMm.width;
  const fd = station.footprintMm.depth;
  const x = Number(station.layout.x) || 0;
  const y = Number(station.layout.y) || 0;
  const off = station.workZoneOffsetsMm || { front: 0, back: 0, left: 0, right: 0 };

  let effW = fw;
  let effD = fd;
  let oTop = off.back || 0;
  let oBottom = off.front || 0;
  let oLeft = off.left || 0;
  let oRight = off.right || 0;

  if (rot === 90) {
   effW = fd; effD = fw;
   oTop = off.left || 0; oRight = off.back || 0; oBottom = off.right || 0; oLeft = off.front || 0;
  } else if (rot === 180) {
   oTop = off.front || 0; oBottom = off.back || 0; oLeft = off.right || 0; oRight = off.left || 0;
  } else if (rot === 270) {
   effW = fd; effD = fw;
   oTop = off.right || 0; oRight = off.front || 0; oBottom = off.left || 0; oLeft = off.back || 0;
  }

  return {
   footprintRect: { x, y, w: effW, d: effD },
   workZoneRect: {
    x: x - oLeft,
    y: y - oTop,
    w: effW + oLeft + oRight,
    d: effD + oTop + oBottom
   }
  };
 }

 function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y;
 }

 function pushLayoutHistory(state, stationId, prevLayout) {
  state.layoutHistory = Array.isArray(state.layoutHistory) ? state.layoutHistory : [];
  state.layoutHistory.push({
   stationId,
   prevLayout: deepClone(prevLayout),
   at: nowIso()
  });
  if (state.layoutHistory.length > 50) state.layoutHistory = state.layoutHistory.slice(-50);
 }

 function moveStation(state, stationId, x, y) {
  const st = state && state.stations && state.stations[stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı.' };
  if (st.layout.locked) return { ok: false, locked: true, error: stationId + ' kilitli olduğu için taşınamaz.' };
  const nx = parseNum(x);
  const ny = parseNum(y);
  if (nx === null || ny === null) return { ok: false, error: 'Geçersiz koordinat.' };
  pushLayoutHistory(state, stationId, st.layout);
  st.layout.x = Math.round(nx);
  st.layout.y = Math.round(ny);
  return { ok: true, stationId, layout: deepClone(st.layout), validation: validateRoomLayout(state) };
 }

 function rotateStation(state, stationId, deg) {
  const st = state && state.stations && state.stations[stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı.' };
  if (st.layout.locked) return { ok: false, locked: true, error: stationId + ' kilitli olduğu için döndürülemez.' };
  pushLayoutHistory(state, stationId, st.layout);
  st.layout.rotationDeg = normalizeRotation(deg);
  return { ok: true, stationId, layout: deepClone(st.layout), validation: validateRoomLayout(state) };
 }

 function toggleLock(state, stationId, forceVal) {
  const st = state && state.stations && state.stations[stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı.' };
  st.layout.locked = typeof forceVal === 'boolean' ? forceVal : !st.layout.locked;
  return { ok: true, stationId, locked: st.layout.locked };
 }

 function undoLayoutChange(state) {
  if (!state || !Array.isArray(state.layoutHistory) || state.layoutHistory.length === 0) {
   return { ok: false, error: 'Geri alınacak yerleşim değişikliği yok.' };
  }
  const last = state.layoutHistory.pop();
  const st = state.stations && state.stations[last.stationId];
  if (!st) return { ok: false, error: 'İstasyon bulunamadı.' };
  st.layout = deepClone(last.prevLayout);
  return { ok: true, stationId: last.stationId, layout: deepClone(st.layout), validation: validateRoomLayout(state) };
 }

 function revertLayoutRecommendation(state, stationId) {
  if (!state || !state.stations) return { ok: false, error: 'Geçersiz durum.' };
  const ids = stationId ? [stationId] : Object.keys(state.stations);
  const reverted = [];
  ids.forEach(id => {
   const st = state.stations[id];
   if (!st || !st.recommendedLayout) return;
   pushLayoutHistory(state, id, st.layout);
   st.layout.x = st.recommendedLayout.x;
   st.layout.y = st.recommendedLayout.y;
   st.layout.rotationDeg = st.recommendedLayout.rotationDeg || 0;
   reverted.push(id);
  });
  return { ok: true, reverted, validation: validateRoomLayout(state) };
 }

 function validateRoomLayout(state) {
  const room = (state && state.room) || { widthMm: 6000, depthMm: 4000, verifications: {} };
  const stations = (state && state.stations) || {};
  const ids = Object.keys(stations);

  const outOfBounds = [];
  const collisions = [];
  const workZoneOverlaps = [];
  const unknownMachineSpecs = [];
  const unverifiedChecks = [];

  const rectMap = {};
  ids.forEach(id => {
   const st = stations[id];
   const rects = getStationRects(st);
   rectMap[id] = rects;
   const fp = rects.footprintRect;

   if (fp.x < 0 || fp.y < 0 || fp.x + fp.w > room.widthMm || fp.y + fp.d > room.depthMm) {
    outOfBounds.push({
     type: 'oda_disina_tasma',
     stationId: id,
     footprintRect: fp,
     roomMm: { width: room.widthMm, depth: room.depthMm },
     message: id + ' fiziksel taban alanı (' + fp.x + ',' + fp.y + ' · ' + fp.w + '×' + fp.d + ' mm) oda sınırları (' + room.widthMm + '×' + room.depthMm + ' mm) dışına taşıyor.'
    });
   }

   if (Array.isArray(st.unknowns) && st.unknowns.length > 0) {
    st.unknowns.forEach(u => unknownMachineSpecs.push(u));
   }
  });

  for (let i = 0; i < ids.length; i++) {
   for (let j = i + 1; j < ids.length; j++) {
    const aId = ids[i];
    const bId = ids[j];
    const aRect = rectMap[aId];
    const bRect = rectMap[bId];
    if (rectsOverlap(aRect.footprintRect, bRect.footprintRect)) {
     collisions.push({
      type: 'cakisma',
      stations: [aId, bId],
      message: aId + ' ve ' + bId + ' fiziksel taban alanları çakışıyor.'
     });
    } else if (rectsOverlap(aRect.workZoneRect, bRect.workZoneRect)) {
     workZoneOverlaps.push({
      type: 'calisma_alani_cakismasi',
      stations: [aId, bId],
      message: aId + ' ve ' + bId + ' çalışma alanları kesişiyor (aynı anda kullanımda dolaşım/parça çakışması kontrol edilmeli).'
     });
    }
   }
  }

  const ver = room.verifications || {};
  const checkLabels = {
   doorSwingVerified: 'Kapı açılım alanı doğrulanmadı',
   windowClearanceVerified: 'Pencere açıklığı ve ışık/havalandırma doğrulanmadı',
   materialFlowVerified: 'Malzeme hareketi (giriş-çıkış koridoru) doğrulanmadı',
   dustExtractionVerified: 'Toz emiş hortum güzergâhı doğrulanmadı',
   machineManualClearancesVerified: 'Makine kılavuzundaki güvenlik açıklıkları doğrulanmadı',
   circulationVerified: 'Atölye içi dolaşım koridoru doğrulanmadı'
  };
  Object.keys(checkLabels).forEach(k => {
   if (!ver[k]) {
    unverifiedChecks.push({ key: k, message: checkLabels[k] });
   }
  });

  // Hiçbir doğrulanmamış denetim veya eksik makine ölçüsü varken yerleşim güvenli işaretlenemez!
  const layoutSafe = outOfBounds.length === 0 &&
   collisions.length === 0 &&
   unverifiedChecks.length === 0 &&
   unknownMachineSpecs.filter(u => u.severity === 'engelleyici').length === 0;

  return {
   layoutSafe,
   outOfBounds,
   collisions,
   workZoneOverlaps,
   unverifiedChecks,
   unknownMachineSpecs,
   rects: rectMap
  };
 }

 // ==========================================================================
 // 7. OTOMATİK İSTASYON EŞLEŞTİRME, ZAMAN ÇAKIŞMASI VE MONTAJ SIĞMA DENETİMİ
 // ==========================================================================
 function checkScheduleConflicts(assignments) {
  const list = Array.isArray(assignments) ? assignments : [];
  const conflicts = [];
  for (let i = 0; i < list.length; i++) {
   for (let j = i + 1; j < list.length; j++) {
    const a = list[i];
    const b = list[j];
    if (!a.stationId || a.stationId !== b.stationId) continue;
    if (a.startMin < b.endMin && b.startMin < a.endMin) {
     conflicts.push({
      stationId: a.stationId,
      jobs: [a.jobId || a.operationId, b.jobId || b.operationId],
      overlapWindow: [Math.max(a.startMin, b.startMin), Math.min(a.endMin, b.endMin)],
      message: a.stationId + ' istasyonu aynı zaman diliminde iki işe (' + (a.jobId || a.operationId) + ' ve ' + (b.jobId || b.operationId) + ') birden atanamaz.'
     });
    }
   }
  }
  return { hasConflict: conflicts.length > 0, conflicts };
 }

 function evaluateAssemblyFit(product, station, opts) {
  const o = opts || {};
  if (!product || !station) {
   return { fits: false, productShrunk: false, reason: 'Ürün veya istasyon verisi eksik.', stageResults: [] };
  }
  const surfW = parseNum(station.footprintMm && station.footprintMm.width);
  const surfD = parseNum(station.footprintMm && station.footprintMm.depth);
  if (surfW === null || surfD === null) {
   return {
    fits: false,
    productShrunk: false,
    reason: 'İstasyon yüzey ölçüleri doğrulanmadığı için sığma onayı verilemiyor.',
    stageResults: []
   };
  }

  const defaultMargin = parseNum(o.clampMarginMm) ||
   parseNum(product.clampMarginMm) ||
   (station.params && station.params.clampOverhangMm ? parseNum(station.params.clampOverhangMm.value) : 60) ||
   60;

  const origDims = deepClone(product.dimsMm || {});
  const stages = Array.isArray(product.assemblyStages) && product.assemblyStages.length > 0
   ? product.assemblyStages
   : [{
    stage: 1,
    name: 'Genel montaj',
    lengthMm: parseNum(origDims.width) || 0,
    widthMm: parseNum(origDims.depth) || 0,
    clampMarginMm: defaultMargin
   }];

  const stageResults = [];
  const failReasons = [];

  stages.forEach(st => {
   const pL = parseNum(st.lengthMm);
   const pW = parseNum(st.widthMm);
   const margin = parseNum(st.clampMarginMm) !== null ? parseNum(st.clampMarginMm) : defaultMargin;
   if (pL === null || pW === null) {
    stageResults.push({ stage: st.stage, name: st.name, fits: false, reason: 'Aşama parça ölçüsü bilinmiyor.' });
    failReasons.push('Aşama ' + st.stage + ' ölçüsü bilinmiyor.');
    return;
   }
   const reqL = pL + 2 * margin;
   const reqW = pW + 2 * margin;
   const fitsNormal = reqL <= surfW && reqW <= surfD;
   const fitsRotated = reqL <= surfD && reqW <= surfW;
   const stageFits = fitsNormal || fitsRotated;
   const orientation = fitsNormal ? '0°' : (fitsRotated ? '90°' : 'sigmiyor');
   let reason = null;
   if (!stageFits) {
    reason = 'Aşama ' + st.stage + ' (' + st.name + '): ' + pL + '×' + pW + ' mm + ' + (2 * margin) + ' mm işkence payı = ' + reqL + '×' + reqW + ' mm gerekiyor; ' + station.id + ' yüzeyi (' + surfW + '×' + surfD + ' mm) yetersiz.';
    failReasons.push(reason);
   }
   stageResults.push({
    stage: st.stage,
    name: st.name,
    partDimsMm: { length: pL, width: pW },
    clampMarginMm: margin,
    requiredMm: { length: reqL, width: reqW },
    orientation,
    fits: stageFits,
    reason
   });
  });

  const allFit = stageResults.length > 0 && stageResults.every(r => r.fits);
  const isStool = product.code === 'TT-02' || /tabure/i.test(product.name || '');

  return {
   fits: allFit,
   stationId: station.id,
   surfaceMm: { width: surfW, depth: surfD },
   evaluatedProductDimsMm: origDims,
   productShrunk: false, // Ürün ölçüsü ASLA kendiliğinden küçültülmez!
   message: allFit
    ? (isStool ? 'Tabure ve işkence alanı bu yüzeye sığıyor' : 'Ürün ve işkence alanı bu yüzeye sığıyor')
    : ('Ürün bu yüzeye sığmıyor (ürün ölçüsü küçültülmedi): ' + failReasons.join(' ')),
   reasons: failReasons,
   stageResults
  };
 }

 function recommendStationsForProduct(state, product, opts) {
  const o = opts || {};
  const overrides = o.overrides || {};
  const existingSchedule = Array.isArray(o.existingSchedule) ? o.existingSchedule.slice() : [];
  const readyStations = Object.values((state && state.stations) || {}).filter(s => s.status === 'atolyemde_hazir');
  const portableTools = Array.isArray(state && state.portableTools) ? state.portableTools : [];
  const tempStations = Array.isArray(state && state.temporaryStations) ? state.temporaryStations : [];

  const ops = Array.isArray(product && product.operations) ? product.operations : [];
  const recommendations = [];
  const missingResources = [];
  const plannedAssignments = existingSchedule.slice();

  ops.forEach(op => {
   const cap = op.capability;
   const startMin = parseNum(op.startMin) !== null ? parseNum(op.startMin) : 0;
   const endMin = parseNum(op.endMin) !== null ? parseNum(op.endMin) : (startMin + (parseNum(op.durationMin) || 30));

   const candidates = readyStations.filter(s => Array.isArray(s.capabilities) && s.capabilities.includes(cap));
   const overrideId = overrides[op.id];
   let selected = null;
   let reason = '';
   const alternatives = [];
   let fitEvaluation = null;

   const isFree = stId => {
    const testAssign = plannedAssignments.concat([{ jobId: product.code || 'urun', operationId: op.id, stationId: stId, startMin, endMin }]);
    return !checkScheduleConflicts(testAssign).hasConflict;
   };

   if (overrideId) {
    const ovStation = readyStations.find(s => s.id === overrideId);
    if (ovStation && isFree(ovStation.id)) {
     selected = ovStation;
     reason = 'Kullanıcı seçimi ile ' + ovStation.id + ' (' + ovStation.name + ') atandı.';
    }
   }

   if (!selected) {
    for (let i = 0; i < candidates.length; i++) {
     const c = candidates[i];
     if (!isFree(c.id)) {
      alternatives.push({ stationId: c.id, name: c.name, available: false, note: 'Bu zaman diliminde başka işte dolu.' });
      continue;
     }
     if (!selected) {
      selected = c;
      reason = c.id + ' (' + c.name + ') atölyemde hazır, "' + cap + '" kabiliyetine sahip ve bu zaman diliminde boş.';
     } else {
      alternatives.push({ stationId: c.id, name: c.name, available: true, note: 'Alternatif hazır istasyon.' });
     }
    }
   }

   if (selected) {
    plannedAssignments.push({
     jobId: product.code || 'urun',
     operationId: op.id,
     stationId: selected.id,
     startMin,
     endMin
    });
    if (cap === 'montaj') {
     fitEvaluation = evaluateAssemblyFit(product, selected);
    }
   } else {
    // Taşınabilir alet veya geçici istasyon alternatifi kontrol et
    const portableAlt = portableTools.filter(t => t.usableWithoutFixedStation && (t.capabilities || []).includes(cap));
    const tempAlt = tempStations.filter(ts => (ts.capabilities || []).includes(cap));
    portableAlt.forEach(t => alternatives.push({ portableToolId: t.id, name: t.name, available: true, note: 'Sabit istasyon gerektirmeden taşınabilir alet.' }));
    tempAlt.forEach(ts => alternatives.push({ temporaryStationId: ts.id, name: ts.name, available: true, note: 'Geçici istasyon.' }));
    missingResources.push({
     operationId: op.id,
     capability: cap,
     message: '"' + op.title + '" işlemi için hazır ve boş kalıcı istasyon bulunamadı.'
    });
    reason = 'Uygun hazır istasyon yok; alternatifler veya dış kaynak değerlendirilmeli.';
   }

   recommendations.push({
    operationId: op.id,
    title: op.title,
    capability: cap,
    windowMin: [startMin, endMin],
    selectedStationId: selected ? selected.id : null,
    selectedStationName: selected ? selected.name : null,
    reason,
    alternatives,
    fitEvaluation
   });
  });

  // Hazır tezgâhın imalat maliyeti ve süresi sonraki mobilyaya ASLA yeniden eklenmez!
  return {
   productCode: product.code,
   productName: product.name,
   readyStationIds: readyStations.map(s => s.id),
   recommendations,
   missingResources,
   scheduleCheck: checkScheduleConflicts(plannedAssignments),
   addedStationBuildCostTry: 0,
   addedStationBuildTimeMin: 0,
   productEstimatedCostTry: product.estimatedMaterialCostTry || 0,
   productEstimatedTimeMin: product.estimatedBuildTimeMin || 0
  };
 }

 // ==========================================================================
 // 8. İKİ YAN ARASINDAKİ RAF PARAMETRİK HESAP (YAPAY ZEKÂYA ATFEDİLMEZ!)
 // ==========================================================================
 function calculateShelfNetWidth(cfg) {
  const c = cfg || {};
  const outer = parseNum(c.outerWidthMm);
  const clearance = parseNum(c.totalClearanceMm);
  const sideT = parseNum(c.sideThicknessMm);
  if (outer === null || clearance === null || sideT === null) {
   return {
    netWidthMm: null,
    source: 'bilinmiyor',
    attributedToAi: false,
    formula: 'dis_en - toplam_pay - 2 * yan_kalinlik'
   };
  }
  return {
   outerWidthMm: outer,
   totalClearanceMm: clearance,
   sideThicknessMm: sideT,
   netWidthMm: outer - clearance - 2 * sideT,
   formula: 'dis_en - toplam_pay - 2 * yan_kalinlik',
   source: 'parametrik_hesap',
   attributedToAi: false
  };
 }

 return {
  STORAGE_KEY,
  SCHEMA_VERSION,
  STATION_STATUSES,
  MEASUREMENT_SOURCES,
  STATION_IDS,
  STATIONS_META,
  MATRIX_PORTABLE_TOOLS,
  MATRIX_TEMPORARY_STATIONS,
  SAMPLE_PRODUCTS,
  buildStationInstance,
  createEmptyProfile,
  loadMatrixExampleProfile,
  loadState,
  saveState,
  exportProfileJson,
  importProfileJson,
  migrateLegacyProfile,
  recalcStation,
  setStationStatus,
  completeDigitalRehearsal,
  revokeStationReady,
  detectResourceCycle,
  canBuildStationWithoutSelf,
  getStationRects,
  moveStation,
  rotateStation,
  toggleLock,
  undoLayoutChange,
  revertLayoutRecommendation,
  validateRoomLayout,
  checkScheduleConflicts,
  evaluateAssemblyFit,
  recommendStationsForProduct,
  calculateShelfNetWidth
 };
})();
