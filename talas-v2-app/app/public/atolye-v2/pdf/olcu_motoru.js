window.TALAS = window.TALAS || {};
window.TALAS.pdf = window.TALAS.pdf || {};

// PDF okuma katmanindan tamamen bagimsiz parametrik olcu, belirsizlik ve parca agaci motoru.
// Kaynak turleri: 'belge' | 'kullanici_olcumu' | 'turetilmis' | 'varsayim' | 'bilinmiyor'
window.TALAS.pdf.olcuMotoru = (function(){

 const SOURCE_LABELS = {
  belge: 'Belge',
  kullanici_olcumu: 'Kullanıcı ölçümü',
  turetilmis: 'Türetilmiş',
  varsayim: 'Varsayım',
  bilinmiyor: 'Bilinmiyor'
 };

 function makeMeasure(opts){
  return {
   id: opts.id,
   label: opts.label,
   value: opts.value === undefined ? null : opts.value,
   unit: opts.unit || 'mm',
   sourceType: opts.sourceType || 'bilinmiyor',
   page: opts.page || null,
   region: opts.region || null,
   rawExpr: opts.rawExpr || '',
   formula: opts.formula || '',
   deps: Array.isArray(opts.deps) ? opts.deps.slice() : [],
   min: typeof opts.min === 'number' ? opts.min : 0,
   max: typeof opts.max === 'number' ? opts.max : 4000,
   approved: !!opts.approved,
   ocrConfidence: typeof opts.ocrConfidence === 'number' ? opts.ocrConfidence : null,
   geometricValid: opts.geometricValid === undefined ? null : opts.geometricValid
  };
 }

 // Analiz sonucundan parametrik iki yan panelli raf modeli olusturur
 function createFromAnalysis(doc, analysis){
  const dc = (analysis && analysis.dimCandidates) || {};
  const parts = (analysis && analysis.parts) || [];
  const hardware = (analysis && analysis.hardware) || [];

  function pickDocDim(key, label, min, max){
   const arr = dc[key];
   if(!arr || !arr.length){
    return makeMeasure({ id: key, label, value: null, sourceType: 'bilinmiyor', min, max });
   }
   const first = arr[0];
   const hasConflict = arr.some(c => Math.abs(c.value - first.value) > 0.05);
   return makeMeasure({
    id: key,
    label,
    value: hasConflict ? null : first.value,
    unit: 'mm',
    sourceType: hasConflict ? 'bilinmiyor' : 'belge',
    page: first.page,
    region: first.bbox || null,
    rawExpr: first.raw || '',
    min,
    max,
    approved: !hasConflict,
    ocrConfidence: typeof first.ocrConfidence === 'number' ? first.ocrConfidence : 1,
    geometricValid: !hasConflict && first.value >= min && first.value <= max
   });
  }

  const rafPart = parts.find(p => p.rol === 'raf');
  const yanPart = parts.find(p => p.rol === 'yan_panel');
  const kavelaHw = hardware.find(h => /kavela/i.test(h.ad));
  const vidaHw = hardware.find(h => /vida/i.test(h.ad));

  const shelfMount = (rafPart && rafPart.yerlesimIpucu) || 'arada';

  const measurements = {
   dis_en: pickDocDim('dis_en', 'Dış en', 200, 2600),
   dis_boy: pickDocDim('dis_boy', 'Dış yükseklik', 200, 2600),
   derinlik: pickDocDim('derinlik', 'Derinlik', 120, 800),
   panel_kalinlik: pickDocDim('panel_kalinlik', 'Panel kalınlığı', 8, 50),
   toplam_bosluk: pickDocDim('toplam_bosluk', 'Toplam boşluk', 0, 20),
   kanal_derinligi: pickDocDim('kanal_derinligi', 'Geçme / kanal derinliği', 0, 20),
   raf_adet: makeMeasure({
    id: 'raf_adet',
    label: 'Raf adedi',
    value: rafPart && rafPart.adet ? rafPart.adet : null,
    unit: 'adet',
    sourceType: rafPart && rafPart.adet ? 'belge' : 'bilinmiyor',
    page: rafPart && rafPart.evidences[0] ? rafPart.evidences[0].page : null,
    region: rafPart && rafPart.evidences[0] ? rafPart.evidences[0].bbox : null,
    rawExpr: rafPart && rafPart.evidences[0] ? rafPart.evidences[0].raw : '',
    min: 1,
    max: 12,
    approved: !!(rafPart && rafPart.adet),
    ocrConfidence: 1,
    geometricValid: !!(rafPart && rafPart.adet >= 1)
   }),
   raf_net_en: makeMeasure({
    id: 'raf_net_en',
    label: 'Raf net boyu',
    value: null,
    unit: 'mm',
    sourceType: 'bilinmiyor',
    formula: 'dis_en - 2 × panel_kalinlik - toplam_bosluk',
    deps: ['dis_en', 'panel_kalinlik', 'toplam_bosluk'],
    min: 50,
    max: 2500
   }),
   // Dogrulanmamis teknik ayrintilar bilinmiyor birakilir
   delik_capi: makeMeasure({
    id: 'delik_capi',
    label: 'Kavela delik çapı',
    value: kavelaHw && kavelaHw.cap ? Number(String(kavelaHw.cap).replace(/[^\d.]/g, '')) || null : null,
    unit: 'mm',
    sourceType: kavelaHw && kavelaHw.cap ? 'belge' : 'bilinmiyor',
    page: kavelaHw && kavelaHw.evidences[0] ? kavelaHw.evidences[0].page : null,
    region: kavelaHw && kavelaHw.evidences[0] ? kavelaHw.evidences[0].bbox : null,
    rawExpr: kavelaHw && kavelaHw.evidences[0] ? kavelaHw.evidences[0].raw : '',
    min: 4,
    max: 16,
    approved: !!(kavelaHw && kavelaHw.cap)
   }),
   delik_derinligi: makeMeasure({
    id: 'delik_derinligi',
    label: 'Kör delik derinliği',
    value: null,
    unit: 'mm',
    sourceType: 'bilinmiyor',
    min: 6,
    max: 40
   }),
   delik_merkezleri: makeMeasure({
    id: 'delik_merkezleri',
    label: 'Delik eksen merkezleri',
    value: null,
    unit: 'mm',
    sourceType: 'bilinmiyor',
    min: 4,
    max: 100
   }),
   vida_boyu: makeMeasure({
    id: 'vida_boyu',
    label: 'Vida boyu',
    value: vidaHw && vidaHw.boy ? vidaHw.boy : null,
    unit: 'mm',
    sourceType: vidaHw && vidaHw.boy ? 'belge' : 'bilinmiyor',
    page: vidaHw && vidaHw.evidences[0] ? vidaHw.evidences[0].page : null,
    rawExpr: vidaHw && vidaHw.evidences[0] ? vidaHw.evidences[0].raw : '',
    min: 12,
    max: 100,
    approved: !!(vidaHw && vidaHw.boy)
   }),
   tasima_kapasitesi: makeMeasure({
    id: 'tasima_kapasitesi',
    label: 'Taşıma kapasitesi (raf başı)',
    value: null,
    unit: 'kg',
    sourceType: 'bilinmiyor',
    min: 1,
    max: 200
   })
  };

  const model = {
   title: (doc && doc.title) || 'İki Yan Panelli Raf',
   verifiedScale: !!(doc && doc.verifiedScale),
   shelfMount, // 'arada' | 'gecmeli'
   material: '18 mm masif / MDF panel',
   kerfMm: 3,
   measurements,
   hardwareList: hardware.map(h => Object.assign({}, h)),
   partEvidences: {
    yan_panel: yanPart ? yanPart.evidences.slice() : [],
    raf: rafPart ? rafPart.evidences.slice() : []
   },
   userRegions: [], // kullanicinin cizdigi bolgeler ve yuz eslesmeleri
   facePairs: [],
   parts: [],
   cutList: [],
   warnings: [],
   missingCritical: [],
   machineReady: false,
   scenarioLabel: 'Eğitim senaryosu — doğrulanmamış'
  };

  return recalculate(model);
 }

 // Kulanicinin bir tahmini/varsayimi onaylamasi kaynagi ASLA 'belge' yapmaz!
 function approveMeasurement(model, id){
  const m = model.measurements[id];
  if(!m) return model;
  m.approved = true;
  // sourceType kasten degistirilmez (varsayim -> varsayim kalir)
  return recalculate(model);
 }

 // Olcu guncelleme: belge disinda girilen deger 'kullanici_olcumu' veya 'varsayim' olarak izlenir
 function setMeasurement(model, id, rawVal, sourceType){
  const m = model.measurements[id];
  if(!m) return model;
  const cleaned = String(rawVal === null || rawVal === undefined ? '' : rawVal).trim().replace(',', '.');
  if(cleaned === ''){
   m.value = null;
   m.sourceType = 'bilinmiyor';
   m.approved = false;
   return recalculate(model);
  }
  const num = Number(cleaned);
  if(!Number.isFinite(num)) return model;
  m.value = Number(num.toFixed(2));
  const allowed = ['belge', 'kullanici_olcumu', 'varsayim', 'bilinmiyor'];
  m.sourceType = allowed.includes(sourceType) ? sourceType : 'kullanici_olcumu';
  m.approved = m.sourceType !== 'bilinmiyor';
  return recalculate(model);
 }

 function setShelfMount(model, mountType){
  model.shelfMount = mountType === 'gecmeli' ? 'gecmeli' : 'arada';
  return recalculate(model);
 }

 function applyEducationDefaults(model){
  // Olcusuz cizimde kullanici isterse acikca 'varsayim' etiketiyle egitim modeli acabilir
  const defs = { dis_en: 800, dis_boy: 900, derinlik: 280, panel_kalinlik: 18, toplam_bosluk: 2, raf_adet: 3 };
  Object.keys(defs).forEach(k => {
   const m = model.measurements[k];
   if(m && m.value === null){
    m.value = defs[k];
    m.sourceType = 'varsayim';
    m.approved = false;
   }
  });
  return recalculate(model);
 }

 function recalculate(model){
  const M = model.measurements;
  const warnings = [];
  const missingCritical = [];

  const disEn = M.dis_en.value;
  const disBoy = M.dis_boy.value;
  const der = M.derinlik.value;
  const kal = M.panel_kalinlik.value;
  const bosluk = M.toplam_bosluk.value;
  const kanal = M.kanal_derinligi.value;
  const rafAdet = M.raf_adet.value;

  // Oncelikli eksik bilgileri topla
  [
   ['dis_en', 'Dış en (mm)'],
   ['dis_boy', 'Dış yükseklik (mm)'],
   ['derinlik', 'Derinlik (mm)'],
   ['panel_kalinlik', 'Panel kalınlığı (mm)'],
   ['raf_adet', 'Raf adedi']
  ].forEach(([k, lbl]) => {
   if(M[k].value === null || M[k].sourceType === 'bilinmiyor'){
    missingCritical.push({ id: k, label: lbl, reason: 'Belgede doğrulanmış değer yok' });
   }
  });

  // Raf net boyu hesabi (gecmeli durumda otomatik arada formulu UYGULANMAZ!)
  const rn = M.raf_net_en;
  if(model.shelfMount === 'gecmeli'){
   rn.formula = 'dis_en - 2 × (panel_kalinlik - kanal_derinligi)';
   rn.deps = ['dis_en', 'panel_kalinlik', 'kanal_derinligi'];
   if(disEn !== null && kal !== null && kanal !== null && kanal > 0){
    rn.value = Number((disEn - 2 * (kal - kanal)).toFixed(2));
    rn.sourceType = 'turetilmis';
    rn.geometricValid = rn.value > 0 && kanal < kal;
    if(kanal >= kal){
     warnings.push({ code: 'gecme_tasar', severity: 'hata', text: 'Kanal derinliği (' + kanal + ' mm) panel kalınlığından (' + kal + ' mm) küçük olmalıdır.' });
    }
   }else{
    rn.value = null;
    rn.sourceType = 'bilinmiyor';
    rn.geometricValid = false;
    warnings.push({
     code: 'gecmeli_formul_durdu',
     severity: 'uyari',
     text: 'Raf geçmeli (kanallı) seçili: "800 − 2×kalınlık − boşluk" formülü otomatik uygulanmadı. Net raf boyu için kanal derinliğini doğrula.'
    });
    missingCritical.push({ id: 'kanal_derinligi', label: 'Geçme / kanal derinliği (mm)', reason: 'Geçmeli raf için zorunlu' });
   }
  }else{
   rn.formula = 'dis_en - 2 × panel_kalinlik - toplam_bosluk';
   rn.deps = ['dis_en', 'panel_kalinlik', 'toplam_bosluk'];
   const bVal = bosluk === null ? 0 : bosluk;
   if(disEn !== null && kal !== null && bosluk !== null){
    rn.value = Number((disEn - 2 * kal - bVal).toFixed(2));
    rn.sourceType = 'turetilmis';
    rn.geometricValid = rn.value > 0;
    if(rn.value <= 0){
     warnings.push({ code: 'imkansiz_olcu', severity: 'hata', text: 'İmkânsız ölçü: Raf net boyu (' + rn.value + ' mm) sıfır veya negatif çıktı!' });
    }
   }else{
    rn.value = null;
    rn.sourceType = 'bilinmiyor';
    rn.geometricValid = false;
    if(bosluk === null){
     missingCritical.push({ id: 'toplam_bosluk', label: 'Toplam boşluk (mm)', reason: 'Yan paneller arası raf net boyu için gerekli' });
    }
   }
  }

  // Geometrik dogrulama (OCR guveninden ayri!)
  Object.values(M).forEach(m => {
   if(m.value !== null){
    m.geometricValid = m.value >= m.min && m.value <= m.max;
    if(!m.geometricValid){
     warnings.push({ code: 'sinir_disi_' + m.id, severity: 'hata', text: m.label + ' (' + m.value + ' ' + m.unit + ') geçerli sınırların (' + m.min + '–' + m.max + ') dışında.' });
    }
   }
  });

  // Delik / panel kalinligi cakisma kontrolu
  if(M.delik_capi.value !== null && kal !== null && M.delik_capi.value >= kal - 4){
   warnings.push({ code: 'uyumsuz_delik', severity: 'hata', text: 'Delik çapı (Ø' + M.delik_capi.value + ') panel kalınlığına (' + kal + ' mm) göre fazla büyük; duvar payı zayıflar.' });
  }
  if(M.delik_derinligi.value !== null && kal !== null && M.delik_derinligi.value >= kal){
   warnings.push({ code: 'delik_tasmasi', severity: 'hata', text: 'Kör delik derinliği (' + M.delik_derinligi.value + ' mm) panel kalınlığını (' + kal + ' mm) aşıyor!' });
  }

  // Kritik teknik ayrintilarin eksikligi
  ['delik_derinligi', 'delik_merkezleri', 'tasima_kapasitesi'].forEach(k => {
   if(M[k].sourceType === 'bilinmiyor'){
    warnings.push({ code: 'eksik_' + k, severity: 'bilgi', text: M[k].label + ' belgede doğrulanmadı (bilinmiyor bırakıldı).' });
   }
  });

  if(!model.verifiedScale){
   warnings.push({ code: 'olcek_yok', severity: 'bilgi', text: 'Çizimde doğrulanmış ölçek yok; piksel oranından mutlak ölçü türetilmedi.' });
  }

  // Parametrik parca agaci
  const holesSummary = M.delik_capi.value
   ? ('Ø' + M.delik_capi.value + ' · derinlik: ' + (M.delik_derinligi.value ? M.delik_derinligi.value + ' mm' : 'bilinmiyor'))
   : 'Bilinmiyor';

  const parts = [
   {
    id: 'P01',
    kod: 'P01',
    ad: 'Yan panel (Sol / Sağ)',
    adet: 2,
    malzeme: (kal ? kal + ' mm ' : '') + 'panel',
    boy: disBoy,
    en: der,
    kalinlik: kal,
    damarYonu: 'boy',
    bantKenarlar: ['Ön kenar', 'Üst/Alt'],
    referansYuz: 'İç yüz / Alt kenar 0',
    delikler: holesSummary,
    donanim: model.hardwareList.map(h => h.kod + ' ' + h.ad).join(', ') || 'Bilinmiyor',
    kanitlar: model.partEvidences.yan_panel || []
   },
   {
    id: 'P02',
    kod: 'P02',
    ad: model.shelfMount === 'gecmeli' ? 'Raf tablası (Geçmeli)' : 'Raf tablası (Yanlar arasında)',
    adet: rafAdet || 0,
    malzeme: (kal ? kal + ' mm ' : '') + 'panel',
    boy: rn.value,
    en: der,
    kalinlik: kal,
    damarYonu: 'boy',
    bantKenarlar: ['Ön kenar'],
    referansYuz: 'Sol uç / Üst yüz 0',
    delikler: holesSummary,
    donanim: model.hardwareList.filter(h => /kavela/i.test(h.ad)).map(h => h.kod + ' ' + h.ad).join(', ') || 'Bilinmiyor',
    kanitlar: model.partEvidences.raf || []
   }
  ];

  // Kesim listesi (net parcalar + tahmini stok & kerf bilgisi)
  const cutList = parts.map(p => ({
   kod: p.kod,
   ad: p.ad,
   adet: p.adet,
   netBoy: p.boy,
   netEn: p.en,
   kalinlik: p.kalinlik,
   kerfToplam: p.adet ? p.adet * model.kerfMm : 0,
   toplamLineerMm: p.boy && p.adet ? Number((p.adet * (p.boy + model.kerfMm)).toFixed(1)) : null
  }));

  // Makineye hazirlik kontrolu: kritik eksik, hata veya varsayim varsa makineye hazir cikti VERILMEZ!
  const coreKeys = ['dis_en', 'dis_boy', 'derinlik', 'panel_kalinlik', 'raf_net_en', 'raf_adet', 'delik_capi', 'delik_derinligi', 'delik_merkezleri'];
  const hasErrors = warnings.some(w => w.severity === 'hata');
  const hasUnverifiedCore = coreKeys.some(k => {
   const m = M[k];
   return !m || m.value === null || m.sourceType === 'bilinmiyor' || m.sourceType === 'varsayim';
  });

  model.parts = parts;
  model.cutList = cutList;
  model.warnings = warnings;
  model.missingCritical = missingCritical;
  model.machineReady = !hasErrors && !hasUnverifiedCore && missingCritical.length === 0;
  model.scenarioLabel = model.machineReady
   ? 'Doğrulanmış ölçü seti (üretim öncesi usta onayı önerilir)'
   : 'Eğitim senaryosu — doğrulanmamış';

  return model;
 }

 return {
  SOURCE_LABELS,
  createFromAnalysis,
  setMeasurement,
  approveMeasurement,
  setShelfMount,
  applyEducationDefaults,
  recalculate
 };
})();
