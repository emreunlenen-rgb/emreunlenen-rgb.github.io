window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 03 · Kaynak İnceleme ve Yapay Zekâ Diyaloğu
// Paket 01 (final/ai) ve Paket 02 (final/belge) çıktılarını ortak Project sözleşmesi
// üzerinde birleştirir; dosya adına göre mobilya tahmini YAPMAZ, belirsizlik azaltma
// sırasıyla soru sorar, erteleme, çelişki çözümü, bölge işaretleme, parça birleştirme,
// yüz eşleştirme ve şablon değiştirme akışlarını XSS-güvenli bölünmüş ekranda sunar.
window.TALAS.final.inceleme = (function(){
 'use strict';

 function getS(){
  return (window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme) || null;
 }

 const TEMPLATES = [
  { id: 'raf', label: 'Raf / Kitaplık', thicknessKey: 'yan_kalinlik', requiredMeasurements: ['dis_en', 'dis_boy', 'yan_kalinlik', 'derinlik'] },
  { id: 'kutu', label: 'Kutu / Dolap Gövdesi', thicknessKey: 'yan_kalinlik', requiredMeasurements: ['dis_en', 'dis_boy', 'yan_kalinlik', 'derinlik'] },
  { id: 'cerceve', label: 'Çerçeve / Pano', thicknessKey: 'yan_kalinlik', requiredMeasurements: ['dis_en', 'dis_boy', 'yan_kalinlik'] },
  { id: 'cekmece', label: 'Çekmece', thicknessKey: 'yan_kalinlik', requiredMeasurements: ['dis_en', 'dis_boy', 'yan_kalinlik', 'derinlik'] },
  { id: 'masa', label: 'Masa / Sehpa', thicknessKey: 'tabla_kalinlik', requiredMeasurements: ['dis_en', 'dis_boy', 'tabla_kalinlik', 'derinlik'] },
  { id: 'tezgah', label: 'Çalışma Tezgâhı', thicknessKey: 'tabla_kalinlik', requiredMeasurements: ['dis_en', 'dis_boy', 'tabla_kalinlik', 'derinlik'] },
  { id: 'serbest', label: 'Serbest Mobilya', thicknessKey: 'yan_kalinlik', requiredMeasurements: ['dis_en', 'dis_boy', 'yan_kalinlik', 'derinlik'] }
 ];

 const TEMPLATE_IDS = TEMPLATES.map(t => t.id);

 const SOURCE_META = {
  belge: { label: 'Belge', badgeClass: 'tfi-badge-belge', short: 'Belge' },
  kullanici: { label: 'Kullanıcı', badgeClass: 'tfi-badge-kullanici', short: 'Kullanıcı' },
  hesap: { label: 'Hesap', badgeClass: 'tfi-badge-hesap', short: 'Hesap' },
  varsayim: { label: 'Varsayım', badgeClass: 'tfi-badge-varsayim', short: 'Varsayım' },
  bilinmiyor: { label: 'Bilinmiyor', badgeClass: 'tfi-badge-bilinmiyor', short: 'Bilinmiyor' }
 };

 const REVIEW_META = {
  bekliyor: { label: 'Bekliyor', badgeClass: 'tfi-rev-bekliyor' },
  onaylandi: { label: 'Onaylandı', badgeClass: 'tfi-rev-onaylandi' },
  gozden_gecir: { label: 'Gözden geçir', badgeClass: 'tfi-rev-gozden' },
  reddedildi: { label: 'Reddedildi', badgeClass: 'tfi-rev-red' }
 };

 const EVIDENCE_KIND_LABELS = {
  belge_metni: 'Belge Metni',
  ocr: 'OCR Metni',
  gorsel_ai: 'Görsel YZ',
  kullanici_bolgesi: 'Kullanıcı Bölgesi',
  demo: 'Eğitim Demosu'
 };

 const JOINT_TYPES = [
  { id: 'kavela', label: 'Kavela (Ø8 / Ø10)' },
  { id: 'minifiks', label: 'Minifiks / Eksantrik' },
  { id: 'gecme_kanal', label: 'Geçme / Kanal (Lamba)' },
  { id: 'vida_kapak', label: 'Gövde Vidası / Konfirmat' },
  { id: 'l_braket', label: 'L-Braket / Köşebent' },
  { id: 'zivana', label: 'Zıvana / Geçme İskelet' },
  { id: 'kavela_ve_civata', label: 'Kavela + Gövde Cıvatası' }
 ];

 const SHELF_MOUNTS = [
  { id: 'arada', label: 'Yan paneller arasında (dış en - 2×kalınlık - boşluk)' },
  { id: 'gecmeli', label: 'Kanala geçmeli (boşluk otomatik uygulanmaz)' },
  { id: 'ustte', label: 'Yan panellerin üstünde / bindirmeli' }
 ];

 const FACES = [
  { id: 'on', label: 'Ön yüz' },
  { id: 'arka', label: 'Arka yüz' },
  { id: 'sol', label: 'Sol yüz' },
  { id: 'sag', label: 'Sağ yüz' },
  { id: 'ust', label: 'Üst yüz' },
  { id: 'alt', label: 'Alt yüz' },
  { id: 'ic', label: 'İç yüz' },
  { id: 'dis', label: 'Dış yüz' },
  { id: 'uc', label: 'Uç (baş) yüz' }
 ];

 const MEASUREMENT_LABELS = {
  dis_en: 'Dış genişlik',
  dis_boy: 'Dış yükseklik',
  derinlik: 'Derinlik',
  yan_kalinlik: 'Yan panel kalınlığı',
  panel_kalinlik: 'Panel kalınlığı',
  tabla_kalinlik: 'Tabla kalınlığı',
  toplam_bosluk: 'Toplam montaj boşluğu',
  raf_adet: 'Raf adedi',
  raf_net_en: 'Raf net boyu',
  delik_derinligi: 'Kör delik derinliği',
  delik_capi: 'Kavela delik çapı',
  kanal_derinligi: 'Kanal / geçme derinliği',
  ayak_kesit: 'Ayak kesiti',
  tasma: 'Tabla kenar taşması'
 };

 function nowIso(){
  return new Date().toISOString();
 }

 function genId(prefix){
  return (prefix || 'inc') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
 }

 function escapeHtml(raw){
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;')
   .replace(/'/g, '&#39;');
 }

 function cleanText(raw){
  const S = getS();
  if(S && typeof S.sanitizeUntrustedText === 'function'){
   return S.sanitizeUntrustedText(raw);
  }
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/<script[\s\S]*?<\/script>/gi, '[kaldirildi]')
   .replace(/javascript:/gi, '')
   .replace(/on\w+\s*=/gi, '')
   .trim();
 }

 function parseDec(raw){
  const S = getS();
  if(S && typeof S.parseDecimal === 'function') return S.parseDecimal(raw);
  if(raw === null || raw === undefined || raw === '') return null;
  if(typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
  if(!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
 }

 function fmtVal(n){
  const S = getS();
  if(S && typeof S.fmtNum === 'function') return S.fmtNum(n);
  if(n === null || n === undefined || !Number.isFinite(Number(n))) return 'Bilinmiyor';
  const v = Number(n);
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))).replace('.', ',');
 }

 function clampBox(bbox){
  const S = getS();
  if(S && typeof S.clampBbox === 'function') return S.clampBbox(bbox);
  if(!Array.isArray(bbox) || bbox.length !== 4) return [0, 0, 1, 1];
  const x = Math.max(0, Math.min(1, Number(bbox[0]) || 0));
  const y = Math.max(0, Math.min(1, Number(bbox[1]) || 0));
  const w = Math.max(0, Math.min(1 - x, Number(bbox[2]) || 0));
  const h = Math.max(0, Math.min(1 - y, Number(bbox[3]) || 0));
  return [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(w.toFixed(4)), Number(h.toFixed(4))];
 }

 function validSource(src, fallback){
  const S = getS();
  const list = (S && S.SOURCES) || ['belge', 'kullanici', 'hesap', 'varsayim', 'bilinmiyor'];
  if(list.includes(src)) return src;
  return list.includes(fallback) ? fallback : 'bilinmiyor';
 }

 function ensureProject(project){
  const S = getS();
  if(!project || typeof project !== 'object'){
   return S ? S.createProject({}) : {
    id: genId('prj'),
    title: 'Yeni Mobilya Projesi',
    templateId: 'serbest',
    evidence: [],
    measurements: {},
    parts: [],
    joints: [],
    issues: [],
    assumptions: [],
    approvals: [],
    history: [],
    meta: {}
   };
  }
  project.evidence = Array.isArray(project.evidence) ? project.evidence : [];
  project.measurements = project.measurements && typeof project.measurements === 'object' ? project.measurements : {};
  project.parts = Array.isArray(project.parts) ? project.parts : [];
  project.joints = Array.isArray(project.joints) ? project.joints : [];
  project.issues = Array.isArray(project.issues) ? project.issues : [];
  project.assumptions = Array.isArray(project.assumptions) ? project.assumptions : [];
  project.approvals = Array.isArray(project.approvals) ? project.approvals : [];
  project.history = Array.isArray(project.history) ? project.history : [];
  project.meta = project.meta && typeof project.meta === 'object' ? project.meta : {};
  project.meta.deferredQuestions = project.meta.deferredQuestions && typeof project.meta.deferredQuestions === 'object'
   ? project.meta.deferredQuestions
   : {};
  project.meta.conflicts = Array.isArray(project.meta.conflicts) ? project.meta.conflicts : [];
  return project;
 }

 function pushHistory(project, summary, actor){
  project.history = Array.isArray(project.history) ? project.history : [];
  project.history.push({
   revision: project.revision || 1,
   at: nowIso(),
   summary: cleanText(summary),
   actor: actor || 'kullanici'
  });
  if(project.history.length > 60) project.history = project.history.slice(-60);
 }

 function getTemplateInfo(templateId){
  return TEMPLATES.find(t => t.id === templateId) || TEMPLATES[TEMPLATES.length - 1];
 }

 // ============================================================================
 // 1. DOSYA ADINDAN BAĞIMSIZ BAŞLANGIÇ MODELİ ÇÖZÜMLEME
 //    ASLA dosya adına (filename) bakarak mobilya türü tahmin etmez!
 //    ASLA ilgisiz görselleri ceviz_kanepe'ye düşürmez!
 //    ceviz_kanepe YALNIZCA opts.explicitDemoId === 'ceviz_kanepe' iken yüklenir.
 // ============================================================================
 function resolveInitialModel(input, opts){
  const options = opts && typeof opts === 'object' ? opts : {};
  const rawExplicit = options.explicitDemoId !== undefined
   ? options.explicitDemoId
   : (input && typeof input === 'object' ? input.explicitDemoId : null);
  const explicitDemoId = typeof rawExplicit === 'string' && rawExplicit.trim()
   ? rawExplicit.trim()
   : null;

  // ceviz_kanepe yalnizca acik demo bayragi ile yuklenir
  if(explicitDemoId === 'ceviz_kanepe'){
   const lib = window.TALAS && window.TALAS.kutuphane;
   const libItem = lib && typeof lib.getById === 'function' ? lib.getById('ceviz_kanepe') : null;
   return {
    modelId: 'ceviz_kanepe',
    templateId: 'serbest',
    isDemo: true,
    usedFilenameGuess: false,
    requiresUserSelection: false,
    templateConfirmed: true,
    libraryItem: libItem,
    reason: 'explicit_demo',
    note: 'Açık demo bayrağı (explicitDemoId="ceviz_kanepe") ile demo yüklendi.'
   };
  }

  // Diger acik demo kimlikleri de yalnizca opts.explicitDemoId ile yuklenebilir
  if(explicitDemoId){
   const lib = window.TALAS && window.TALAS.kutuphane;
   const libItem = lib && typeof lib.getById === 'function' ? lib.getById(explicitDemoId) : null;
   return {
    modelId: explicitDemoId,
    templateId: (libItem && libItem.category === 'masa') ? 'masa' : 'serbest',
    isDemo: true,
    usedFilenameGuess: false,
    requiresUserSelection: false,
    templateConfirmed: true,
    libraryItem: libItem,
    reason: 'explicit_demo',
    note: 'Açık demo bayrağı ile örnek seçildi.'
   };
  }

  // Kullanici acikca bir sablon secmisse onu uygula
  const explicitTemplate = typeof options.explicitTemplateId === 'string' && TEMPLATE_IDS.includes(options.explicitTemplateId)
   ? options.explicitTemplateId
   : null;

  if(explicitTemplate){
   return {
    modelId: null,
    templateId: explicitTemplate,
    isDemo: false,
    usedFilenameGuess: false,
    requiresUserSelection: false,
    templateConfirmed: true,
    libraryItem: null,
    reason: 'explicit_template',
    note: 'Kullanıcı tarafından seçilen şablon uygulandı.'
   };
  }

  // Dosya adi, URL veya baslik ASLA mobilya turu tahmininde kullanilmaz!
  // Ilgisiz veya olceksiz gorseller/belgeler acik secim bekleyen bos/serbest baslangica gider.
  return {
   modelId: null,
   templateId: 'serbest',
   isDemo: false,
   usedFilenameGuess: false,
   requiresUserSelection: true,
   templateConfirmed: false,
   libraryItem: null,
   availableTemplates: TEMPLATES.map(t => ({ id: t.id, label: t.label })),
   reason: 'unassigned_requires_review',
   note: 'Dosya adına göre tahmin yapılmadı ve varsayılan kanepe yüklenmedi; şablonu kullanıcı seçer veya analiz kanıtıyla doğrular.'
  };
 }

 // ============================================================================
 // 2. PAKET 01 (final/ai) VE PAKET 02 (final/belge) BİRLEŞİK KANIT AKTARIMI
 // ============================================================================
 function addEvidenceUnique(project, rawEv){
  const S = getS();
  const safeCfg = Object.assign({}, rawEv || {}, {
   rawText: cleanText(rawEv && rawEv.rawText)
  });
  const ev = S ? S.createEvidence(safeCfg) : {
   id: safeCfg.id || genId('ev'),
   kind: safeCfg.kind || 'belge_metni',
   page: Number.isInteger(safeCfg.page) && safeCfg.page >= 1 ? safeCfg.page : 1,
   bbox: clampBox(safeCfg.bbox),
   rawText: safeCfg.rawText,
   provider: safeCfg.provider || 'yerel',
   modelVersion: safeCfg.modelVersion || 'kuralli-1.0',
   confidence: typeof safeCfg.confidence === 'number' ? Math.max(0, Math.min(1, safeCfg.confidence)) : null,
   demo: !!safeCfg.demo
  };
  const idx = project.evidence.findIndex(e => e.id === ev.id);
  if(idx >= 0){
   project.evidence[idx] = ev;
  }else{
   project.evidence.push(ev);
  }
  return ev;
 }

 function registerConflict(project, field, candidates){
  ensureProject(project);
  if(!field || !Array.isArray(candidates) || candidates.length < 2) return null;
  const normalized = [];
  candidates.forEach(c => {
   const v = parseDec(c && (c.valueMm !== undefined ? c.valueMm : c.value));
   if(v === null) return;
   const src = validSource(c.source || c.sourceType, 'belge');
   const evId = c.evidenceId || (Array.isArray(c.evidenceIds) && c.evidenceIds[0]) || null;
   const dup = normalized.some(x => Math.abs(x.valueMm - v) <= 0.05 && x.evidenceId === evId);
   if(!dup){
    normalized.push({
     valueMm: v,
     source: src,
     evidenceId: evId,
     page: c.page || 1,
     rawText: cleanText(c.rawText || c.raw || (fmtVal(v) + ' mm'))
    });
   }
  });
  // Gercek celiski en az 2 farkli sayisal deger gerektirir
  const distinctVals = [];
  normalized.forEach(item => {
   if(!distinctVals.some(x => Math.abs(x - item.valueMm) <= 0.05)) distinctVals.push(item.valueMm);
  });
  if(distinctVals.length < 2) return null;

  const confId = 'conf-' + field;
  const existing = project.meta.conflicts.find(c => c.id === confId || c.field === field);
  const label = (project.measurements[field] && project.measurements[field].label) || MEASUREMENT_LABELS[field] || field;

  if(existing){
   normalized.forEach(cand => {
    const hasSame = existing.candidates.some(x => Math.abs(x.valueMm - cand.valueMm) <= 0.05 && x.evidenceId === cand.evidenceId);
    if(!hasSame) existing.candidates.push(cand);
   });
   if(existing.resolved && !existing.candidates.some(c => Math.abs(c.valueMm - existing.chosenValueMm) <= 0.05)){
    existing.resolved = false;
   }
   return existing;
  }

  const conflict = {
   id: confId,
   field,
   label,
   candidates: normalized,
   resolved: false,
   chosenValueMm: null,
   chosenSource: null,
   resolvedAt: null
  };
  project.meta.conflicts.push(conflict);

  // Olcu daha once onaylandiysa celiski nedeniyle gozden_gecir yap
  const m = project.measurements[field];
  if(m && m.reviewState === 'onaylandi'){
   m.reviewState = 'gozden_gecir';
  }
  if(!project.issues.some(i => i.id === 'iss-' + confId)){
   project.issues.push({
    id: 'iss-' + confId,
    kind: 'celiski',
    severity: 'kritik',
    field,
    text: label + ' için çelişkili değerler bulundu (' + distinctVals.map(fmtVal).join(' mm / ') + ' mm). Kullanıcı kararı gerekir.'
   });
  }
  return conflict;
 }

 function ingestMeasurementEntry(project, key, raw, defaultSource, isUnscaledPhoto){
  const S = getS();
  if(!key || !raw) return;
  const incomingVal = parseDec(raw.valueMm !== undefined ? raw.valueMm : raw.value);
  let incomingSrc = validSource(raw.source || raw.sourceType, defaultSource || 'bilinmiyor');
  if(isUnscaledPhoto && (incomingSrc === 'belge' || incomingSrc === 'varsayim') && (key === 'dis_en' || key === 'dis_boy' || key === 'derinlik' || key === 'yan_kalinlik')){
   // Olceksiz fotograftan mutlak mm uydurulmaz!
   if(raw.scaleVerified !== true){
    incomingSrc = 'bilinmiyor';
   }
  }
  const effectiveVal = incomingSrc === 'bilinmiyor' ? null : incomingVal;
  const evIds = Array.isArray(raw.evidenceIds) ? raw.evidenceIds.slice() : (raw.evidenceId ? [raw.evidenceId] : []);
  const existing = project.measurements[key];

  if(!existing){
   project.measurements[key] = S ? S.createMeasurement({
    id: key,
    label: cleanText(raw.label || MEASUREMENT_LABELS[key] || key),
    valueMm: effectiveVal,
    originalUnit: raw.originalUnit || raw.unit || 'mm',
    source: effectiveVal === null ? 'bilinmiyor' : incomingSrc,
    evidenceIds: evIds,
    formula: raw.formula || null,
    dependsOn: Array.isArray(raw.dependsOn) ? raw.dependsOn : [],
    minMm: raw.minMm !== undefined ? raw.minMm : null,
    maxMm: raw.maxMm !== undefined ? raw.maxMm : null,
    reviewState: raw.reviewState || 'bekliyor'
   }) : {
    id: key,
    label: cleanText(raw.label || MEASUREMENT_LABELS[key] || key),
    valueMm: effectiveVal,
    originalUnit: raw.originalUnit || raw.unit || 'mm',
    source: effectiveVal === null ? 'bilinmiyor' : incomingSrc,
    evidenceIds: evIds,
    formula: raw.formula || null,
    dependsOn: Array.isArray(raw.dependsOn) ? raw.dependsOn : [],
    minMm: raw.minMm !== undefined ? raw.minMm : null,
    maxMm: raw.maxMm !== undefined ? raw.maxMm : null,
    reviewState: raw.reviewState || 'bekliyor'
   };
   return;
  }

  // Kanit kimliklerini birlestir
  evIds.forEach(id => {
   if(id && !existing.evidenceIds.includes(id)) existing.evidenceIds.push(id);
  });

  if(effectiveVal === null) return;

  // Mevcut deger bilinmiyorsa yeni degeri yaz
  if(existing.valueMm === null || existing.source === 'bilinmiyor'){
   existing.valueMm = effectiveVal;
   existing.source = incomingSrc;
   return;
  }

  // Celiski kontrolu: mevcut deger ile gelen deger farkliysa sessizce ezme, celiski kaydet!
  if(Math.abs(existing.valueMm - effectiveVal) > 0.05){
   const evOld = project.evidence.find(e => e.id === existing.evidenceIds[0]);
   const evNew = project.evidence.find(e => e.id === evIds[0]);
   registerConflict(project, key, [
    { valueMm: existing.valueMm, source: existing.source, evidenceId: existing.evidenceIds[0] || null, page: evOld ? evOld.page : 1, rawText: evOld ? evOld.rawText : fmtVal(existing.valueMm) + ' mm' },
    { valueMm: effectiveVal, source: incomingSrc, evidenceId: evIds[0] || null, page: evNew ? evNew.page : 1, rawText: evNew ? evNew.rawText : fmtVal(effectiveVal) + ' mm' }
   ]);
  }
 }

 function ingestPartsList(project, parts, isUnscaledPhoto){
  const S = getS();
  if(!Array.isArray(parts)) return;
  parts.forEach(p => {
   if(!p) return;
   const sz = p.netSizeMm || {
    length: p.length !== undefined ? p.length : p.boy,
    width: p.width !== undefined ? p.width : p.en,
    thickness: p.thickness !== undefined ? p.thickness : p.kalinlik
   };
   const cleanSize = isUnscaledPhoto && p.scaleVerified !== true
    ? { length: null, width: null, thickness: null }
    : { length: parseDec(sz.length), width: parseDec(sz.width), thickness: parseDec(sz.thickness) };
   const partObj = S ? S.createPart({
    id: p.id || p.kod || genId('P'),
    name: cleanText(p.name || p.ad || 'Parça'),
    quantity: p.quantity || p.adet || 1,
    material: cleanText(p.material || p.malzeme || 'belirsiz'),
    netSizeMm: cleanSize,
    grain: p.grain || p.damar || 'boyuna',
    edges: Array.isArray(p.edges) ? p.edges : [],
    holes: Array.isArray(p.holes) ? p.holes : [],
    evidenceIds: Array.isArray(p.evidenceIds) ? p.evidenceIds : (p.evidenceId ? [p.evidenceId] : []),
    representative: isUnscaledPhoto ? true : !!p.representative
   }) : p;

   const existing = project.parts.find(x => x.id === partObj.id);
   if(existing){
    partObj.evidenceIds.forEach(eid => {
     if(eid && !existing.evidenceIds.includes(eid)) existing.evidenceIds.push(eid);
    });
    if(existing.netSizeMm.length === null && partObj.netSizeMm.length !== null) existing.netSizeMm.length = partObj.netSizeMm.length;
    if(existing.netSizeMm.width === null && partObj.netSizeMm.width !== null) existing.netSizeMm.width = partObj.netSizeMm.width;
    if(existing.netSizeMm.thickness === null && partObj.netSizeMm.thickness !== null) existing.netSizeMm.thickness = partObj.netSizeMm.thickness;
   }else{
    project.parts.push(partObj);
   }
  });
 }

 function ingestAiOutput(project, aiOutput){
  ensureProject(project);
  if(!aiOutput || typeof aiOutput !== 'object') return project;

  const isUnscaled = aiOutput.scaleKnown === false || aiOutput.unscaledPhoto === true || project.meta.unscaledPhoto === true;
  if(aiOutput.scaleKnown === false || aiOutput.unscaledPhoto === true){
   project.meta.unscaledPhoto = true;
  }
  if(aiOutput.provider){
   project.meta.lastAiProvider = cleanText(aiOutput.provider);
  }
  if(aiOutput.previewSrc || aiOutput.imageSrc){
   project.meta.sourcePages = project.meta.sourcePages || {};
   project.meta.sourcePages[1] = String(aiOutput.previewSrc || aiOutput.imageSrc);
  }

  const createdEvIds = [];
  if(Array.isArray(aiOutput.evidence)){
   aiOutput.evidence.forEach(ev => {
    const saved = addEvidenceUnique(project, Object.assign({ kind: 'gorsel_ai', provider: aiOutput.provider || 'gorsel_ai' }, ev));
    createdEvIds.push(saved.id);
   });
  }
  if(Array.isArray(aiOutput.regions)){
   aiOutput.regions.forEach(r => {
    const saved = addEvidenceUnique(project, {
     id: r.id,
     kind: 'gorsel_ai',
     page: r.page || 1,
     bbox: r.bbox,
     rawText: r.label || r.rawText || 'Görsel tespit',
     provider: aiOutput.provider || 'gorsel_ai',
     modelVersion: aiOutput.modelVersion || 'ai-1.0',
     confidence: r.confidence
    });
    createdEvIds.push(saved.id);
   });
  }

  if(aiOutput.measurements && typeof aiOutput.measurements === 'object'){
   Object.keys(aiOutput.measurements).forEach(k => {
    const entry = aiOutput.measurements[k];
    const mObj = (entry && typeof entry === 'object') ? entry : { valueMm: entry, source: isUnscaled ? 'bilinmiyor' : 'varsayim' };
    if(!mObj.evidenceIds && createdEvIds.length) mObj.evidenceIds = [createdEvIds[0]];
    ingestMeasurementEntry(project, k, mObj, isUnscaled ? 'bilinmiyor' : 'varsayim', isUnscaled);
   });
  }

  ingestPartsList(project, aiOutput.parts, isUnscaled);

  if(Array.isArray(aiOutput.joints)){
   aiOutput.joints.forEach(j => {
    if(!j) return;
    const jId = j.id || genId('j-ai');
    if(!project.joints.some(x => x.id === jId)){
     project.joints.push({
      id: jId,
      type: cleanText(j.type || 'bilinmiyor'),
      parts: Array.isArray(j.parts) ? j.parts.slice() : [],
      verified: !!j.verified,
      representative: j.representative !== undefined ? !!j.representative : true,
      note: cleanText(j.note || '')
     });
    }
   });
  }

  if(Array.isArray(aiOutput.issues)){
   aiOutput.issues.forEach(iss => {
    if(!iss) return;
    const id = iss.id || genId('iss-ai');
    if(!project.issues.some(x => x.id === id)){
     project.issues.push({
      id,
      severity: iss.severity || 'uyari',
      field: iss.field || '',
      text: cleanText(iss.text || '')
     });
    }
   });
  }

  if(Array.isArray(aiOutput.assumptions)){
   aiOutput.assumptions.forEach(a => {
    if(!a) return;
    const id = a.id || genId('asm-ai');
    if(!project.assumptions.some(x => x.id === id)){
     project.assumptions.push({ id, text: cleanText(a.text || a), severity: a.severity || 'bilgi' });
    }
   });
  }

  recomputeDerived(project);
  return project;
 }

 function ingestDocumentOutput(project, docOutput){
  ensureProject(project);
  if(!docOutput || typeof docOutput !== 'object') return project;

  if(docOutput.sourceRef && typeof docOutput.sourceRef === 'object'){
   project.sourceRef = Object.assign({}, project.sourceRef || {}, {
    kind: cleanText(docOutput.sourceRef.kind || (project.sourceRef && project.sourceRef.kind) || 'belge'),
    fileName: cleanText(docOutput.sourceRef.fileName || (project.sourceRef && project.sourceRef.fileName) || ''),
    demo: !!docOutput.sourceRef.demo
   });
  }

  if(Array.isArray(docOutput.pages)){
   project.meta.sourcePages = project.meta.sourcePages || {};
   docOutput.pages.forEach((pg, idx) => {
    const pNo = (pg && pg.page) || (idx + 1);
    if(pg && (pg.previewSrc || pg.dataUrl)){
     project.meta.sourcePages[pNo] = String(pg.previewSrc || pg.dataUrl);
    }
   });
   project.meta.pageCount = Math.max(project.meta.pageCount || 1, docOutput.pages.length);
  }

  if(Array.isArray(docOutput.evidence)){
   docOutput.evidence.forEach(ev => {
    addEvidenceUnique(project, Object.assign({ kind: 'belge_metni', provider: 'belge' }, ev));
   });
  }

  // Belge olcu adaylari (dimCandidates) — birden fazla farkli deger varsa celiski kaydeder
  if(docOutput.dimCandidates && typeof docOutput.dimCandidates === 'object'){
   Object.keys(docOutput.dimCandidates).forEach(field => {
    const arr = docOutput.dimCandidates[field];
    if(!Array.isArray(arr) || !arr.length) return;
    const mapped = arr.map(c => {
     let evId = c.evidenceId || null;
     if(!evId && (c.bbox || c.raw || c.rawText)){
      const ev = addEvidenceUnique(project, {
       kind: c.kind || 'belge_metni',
       page: c.page || 1,
       bbox: c.bbox || [0.1, 0.1, 0.4, 0.1],
       rawText: c.rawText || c.raw || (field + ': ' + fmtVal(c.valueMm !== undefined ? c.valueMm : c.value) + ' mm'),
       provider: c.provider || 'belge',
       confidence: typeof c.confidence === 'number' ? c.confidence : 0.95
      });
      evId = ev.id;
     }
     return {
      valueMm: parseDec(c.valueMm !== undefined ? c.valueMm : c.value),
      source: validSource(c.source || c.sourceType, 'belge'),
      evidenceId: evId,
      page: c.page || 1,
      rawText: cleanText(c.rawText || c.raw || '')
     };
    }).filter(x => x.valueMm !== null);

    if(!mapped.length) return;
    const conf = registerConflict(project, field, mapped);
    if(conf){
     // Celiski varken olcu kaydini olustur (henuz cozulmemisse bilinmiyor/bekliyor)
     if(!project.measurements[field]){
      ingestMeasurementEntry(project, field, {
       label: MEASUREMENT_LABELS[field] || field,
       valueMm: null,
       source: 'bilinmiyor',
       evidenceIds: mapped.map(x => x.evidenceId).filter(Boolean)
      }, 'bilinmiyor', false);
     }
    }else{
     const first = mapped[0];
     ingestMeasurementEntry(project, field, {
      label: MEASUREMENT_LABELS[field] || field,
      valueMm: first.valueMm,
      source: first.source,
      evidenceIds: mapped.map(x => x.evidenceId).filter(Boolean)
     }, 'belge', false);
    }
   });
  }

  if(docOutput.measurements && typeof docOutput.measurements === 'object'){
   Object.keys(docOutput.measurements).forEach(k => {
    const entry = docOutput.measurements[k];
    const mObj = (entry && typeof entry === 'object') ? entry : { valueMm: entry, source: 'belge' };
    ingestMeasurementEntry(project, k, mObj, 'belge', false);
   });
  }

  if(Array.isArray(docOutput.conflicts)){
   docOutput.conflicts.forEach(c => {
    if(c && c.field && Array.isArray(c.candidates)){
     registerConflict(project, c.field, c.candidates);
    }
   });
  }

  ingestPartsList(project, docOutput.parts, false);

  if(Array.isArray(docOutput.joints)){
   docOutput.joints.forEach(j => {
    if(!j) return;
    const jId = j.id || genId('j-doc');
    if(!project.joints.some(x => x.id === jId)){
     project.joints.push({
      id: jId,
      type: cleanText(j.type || 'bilinmiyor'),
      parts: Array.isArray(j.parts) ? j.parts.slice() : [],
      verified: !!j.verified,
      representative: !!j.representative,
      note: cleanText(j.note || '')
     });
    }
   });
  }

  if(Array.isArray(docOutput.issues)){
   docOutput.issues.forEach(iss => {
    if(!iss) return;
    const id = iss.id || genId('iss-doc');
    if(!project.issues.some(x => x.id === id)){
     project.issues.push({
      id,
      severity: iss.severity || 'uyari',
      field: iss.field || '',
      text: cleanText(iss.text || '')
     });
    }
   });
  }

  recomputeDerived(project);
  return project;
 }

 function ingestSources(project, sources){
  const p = ensureProject(project);
  const src = sources && typeof sources === 'object' ? sources : {};
  if(src.belge) ingestDocumentOutput(p, src.belge);
  if(src.ai) ingestAiOutput(p, src.ai);
  detectAndListConflicts(p);
  recomputeDerived(p);
  return p;
 }

 // ============================================================================
 // 3. TÜRETİLMİŞ ÖLÇÜLER VE KESİN KESİM LİSTESİ KİLİDİ
 // ============================================================================
 function getThicknessKey(project){
  const m = project.measurements || {};
  if(m.yan_kalinlik) return 'yan_kalinlik';
  if(m.panel_kalinlik) return 'panel_kalinlik';
  if(m.tabla_kalinlik) return 'tabla_kalinlik';
  return getTemplateInfo(project.templateId).thicknessKey || 'yan_kalinlik';
 }

 function collectDependentIds(project, rootField){
  const m = project.measurements || {};
  const visited = new Set();
  const queue = [rootField];
  while(queue.length){
   const cur = queue.shift();
   Object.keys(m).forEach(k => {
    const entry = m[k];
    if(entry && Array.isArray(entry.dependsOn) && entry.dependsOn.includes(cur) && !visited.has(k)){
     visited.add(k);
     queue.push(k);
    }
   });
  }
  return Array.from(visited);
 }

 function markDependentsForReview(project, changedField, reason){
  const depIds = collectDependentIds(project, changedField);
  const allAffected = [changedField].concat(depIds);
  const invalidated = [];

  depIds.forEach(id => {
   const m = project.measurements[id];
   if(m && m.reviewState === 'onaylandi'){
    m.reviewState = 'gozden_gecir';
    invalidated.push(id);
   }
  });

  if(Array.isArray(project.approvals)){
   project.approvals.forEach(ap => {
    if(ap && ap.targetType === 'measurement' && allAffected.includes(ap.targetId)){
     ap.reviewState = 'gozden_gecir';
     ap.stale = true;
     ap.invalidatedAt = nowIso();
     ap.invalidatedBy = reason || changedField;
    }
   });
  }
  return invalidated;
 }

 function recomputeDerived(project){
  ensureProject(project);
  const m = project.measurements;
  const thickKey = getThicknessKey(project);

  // raf_net_en: dis_en - 2*kalinlik - toplam_bosluk (arada) veya gecmeli / ustte
  if(m.raf_net_en){
   const disEn = m.dis_en && m.dis_en.source !== 'bilinmiyor' ? m.dis_en.valueMm : null;
   const kal = m[thickKey] && m[thickKey].source !== 'bilinmiyor' ? m[thickKey].valueMm : null;
   const mount = project.meta.shelfMount || 'arada';
   const bosluk = m.toplam_bosluk && m.toplam_bosluk.source !== 'bilinmiyor' ? m.toplam_bosluk.valueMm : null;
   const kanal = m.kanal_derinligi && m.kanal_derinligi.source !== 'bilinmiyor' ? m.kanal_derinligi.valueMm : 0;

   let nextVal = null;
   if(disEn !== null && kal !== null){
    if(mount === 'ustte'){
     nextVal = disEn;
     m.raf_net_en.formula = 'dis_en';
    }else if(mount === 'gecmeli'){
     nextVal = Number((disEn - 2 * kal + 2 * (kanal || 0)).toFixed(2));
     m.raf_net_en.formula = 'dis_en - 2*' + thickKey + ' + 2*kanal_derinligi';
    }else if(bosluk !== null){
     nextVal = Number((disEn - 2 * kal - bosluk).toFixed(2));
     m.raf_net_en.formula = 'dis_en - 2*' + thickKey + ' - toplam_bosluk';
    }
   }

   if(nextVal !== null && nextVal > 0){
    const changed = m.raf_net_en.valueMm !== nextVal;
    m.raf_net_en.valueMm = nextVal;
    m.raf_net_en.source = 'hesap';
    if(changed && m.raf_net_en.reviewState === 'onaylandi'){
     m.raf_net_en.reviewState = 'gozden_gecir';
    }
   }else{
    m.raf_net_en.valueMm = null;
    m.raf_net_en.source = 'bilinmiyor';
   }
  }

  // Tezgah turetilmis olculeri (ayak_boyu, uzun_kayit, kisa_kayit, alt_raf_en)
  if(m.ayak_boyu && m.dis_boy && m.tabla_kalinlik){
   if(m.dis_boy.valueMm !== null && m.tabla_kalinlik.valueMm !== null){
    m.ayak_boyu.valueMm = Number((m.dis_boy.valueMm - m.tabla_kalinlik.valueMm).toFixed(2));
    m.ayak_boyu.source = 'hesap';
   }
  }
  if(m.uzun_kayit && m.dis_en && m.tasma && m.ayak_kesit){
   if(m.dis_en.valueMm !== null && m.tasma.valueMm !== null && m.ayak_kesit.valueMm !== null){
    m.uzun_kayit.valueMm = Number((m.dis_en.valueMm - 2 * (m.tasma.valueMm + m.ayak_kesit.valueMm)).toFixed(2));
    m.uzun_kayit.source = 'hesap';
   }
  }
  if(m.kisa_kayit && m.derinlik && m.tasma && m.ayak_kesit){
   if(m.derinlik.valueMm !== null && m.tasma.valueMm !== null && m.ayak_kesit.valueMm !== null){
    m.kisa_kayit.valueMm = Number((m.derinlik.valueMm - 2 * (m.tasma.valueMm + m.ayak_kesit.valueMm)).toFixed(2));
    m.kisa_kayit.source = 'hesap';
   }
  }
  if(m.alt_raf_en && m.uzun_kayit && m.uzun_kayit.valueMm !== null){
   m.alt_raf_en.valueMm = m.uzun_kayit.valueMm;
   m.alt_raf_en.source = 'hesap';
  }

  // Raf/kutu parca boyutlarini bilinen olculerle esitle (bilinmiyor parcalar yanitlandikca acilir)
  const disBoy = m.dis_boy && m.dis_boy.source !== 'bilinmiyor' ? m.dis_boy.valueMm : null;
  const derinlik = m.derinlik && m.derinlik.source !== 'bilinmiyor' ? m.derinlik.valueMm : null;
  const kal = m[thickKey] && m[thickKey].source !== 'bilinmiyor' ? m[thickKey].valueMm : null;
  const rafNet = m.raf_net_en && m.raf_net_en.source !== 'bilinmiyor' ? m.raf_net_en.valueMm : null;

  project.parts.forEach(part => {
   if(!part || !part.netSizeMm) return;
   const lowerName = String(part.name || '').toLowerCase();
   const isSide = part.id === 'P01' || /yan|dikme/.test(lowerName);
   const isShelf = part.id === 'P02' || /raf/.test(lowerName);
   if(isSide && (project.templateId === 'raf' || project.templateId === 'kutu')){
    if(disBoy !== null) part.netSizeMm.length = disBoy;
    if(derinlik !== null) part.netSizeMm.width = derinlik;
    if(kal !== null) part.netSizeMm.thickness = kal;
    if(part.netSizeMm.length !== null && part.netSizeMm.width !== null && part.netSizeMm.thickness !== null){
     part.representative = false;
    }
   }else if(isShelf && (project.templateId === 'raf' || project.templateId === 'kutu')){
    if(rafNet !== null) part.netSizeMm.length = rafNet;
    if(derinlik !== null) part.netSizeMm.width = Math.max(10, Number((derinlik - 2).toFixed(2)));
    if(kal !== null) part.netSizeMm.thickness = kal;
    if(part.netSizeMm.length !== null && part.netSizeMm.width !== null && part.netSizeMm.thickness !== null){
     part.representative = false;
    }
   }
  });

  return project;
 }

 function evaluateCutListReadiness(project){
  ensureProject(project);
  const blockers = [];
  const warnings = [];
  const m = project.measurements;
  const conflicts = detectAndListConflicts(project);
  const unresolvedConflicts = conflicts.filter(c => !c.resolved);

  unresolvedConflicts.forEach(c => {
   blockers.push({
    id: 'blk-' + c.id,
    code: 'celiski',
    field: c.field,
    severity: 'kritik',
    message: c.label + ' için çelişkili değerler çözülmeden kesin kesim listesi açılamaz.'
   });
  });

  const hasScaleWidth = m.dis_en && m.dis_en.valueMm !== null && m.dis_en.source !== 'bilinmiyor';
  const hasScaleHeight = m.dis_boy && m.dis_boy.valueMm !== null && m.dis_boy.source !== 'bilinmiyor';
  if(project.meta.unscaledPhoto && (!hasScaleWidth || !hasScaleHeight)){
   blockers.push({
    id: 'blk-unscaled',
    code: 'olceksiz_fotograf',
    field: !hasScaleWidth ? 'dis_en' : 'dis_boy',
    severity: 'kritik',
    message: 'Ölçeksiz fotoğrafta bilinen referans dış ölçü girilmeden kesin kesim listesi üretilemez.'
   });
  }else{
   if(!hasScaleWidth){
    blockers.push({ id: 'blk-dis_en', code: 'eksik_olcek', field: 'dis_en', severity: 'kritik', message: 'Dış genişlik (ölçek) bilinmiyor.' });
   }
   if(!hasScaleHeight){
    blockers.push({ id: 'blk-dis_boy', code: 'eksik_olcek', field: 'dis_boy', severity: 'kritik', message: 'Dış yükseklik (ölçek) bilinmiyor.' });
   }
  }

  const thickKey = getThicknessKey(project);
  const thickM = m[thickKey];
  if(!thickM || thickM.valueMm === null || thickM.source === 'bilinmiyor'){
   blockers.push({
    id: 'blk-' + thickKey,
    code: 'eksik_kalinlik',
    field: thickKey,
    severity: 'kritik',
    message: (MEASUREMENT_LABELS[thickKey] || 'Panel kalınlığı') + ' doğrulanmadan kesin kesim listesi üretilemez.'
   });
  }

  const hasUnknownJoint = project.joints.some(j => !j || !j.type || j.type === 'bilinmiyor');
  if(hasUnknownJoint){
   blockers.push({
    id: 'blk-joints',
    code: 'belirsiz_birlesim',
    field: 'joints',
    severity: 'kritik',
    message: 'Gizli/belirsiz birleşim tipi onaylanmadan kesin kesim listesi üretilemez.'
   });
  }

  if(m.derinlik && (m.derinlik.valueMm === null || m.derinlik.source === 'bilinmiyor')){
   blockers.push({
    id: 'blk-derinlik',
    code: 'eksik_derinlik',
    field: 'derinlik',
    severity: 'kritik',
    message: 'Derinlik ölçüsü bilinmiyor.'
   });
  }

  project.parts.forEach(p => {
   const sz = (p && p.netSizeMm) || {};
   if(sz.length === null || sz.width === null || sz.thickness === null){
    blockers.push({
     id: 'blk-part-' + p.id,
     code: 'eksik_parca_olcusu',
     field: p.id,
     severity: 'kritik',
     message: p.id + ' (' + p.name + ') parçasının net boyutları henüz tamamlanmadı.'
    });
   }
  });

  const deferredKeys = Object.keys(project.meta.deferredQuestions || {});
  deferredKeys.forEach(qId => {
   warnings.push({
    id: 'warn-defer-' + qId,
    code: 'ertelenen_soru',
    field: qId,
    severity: 'uyari',
    message: (MEASUREMENT_LABELS[qId] || qId) + ' sorusu ertelendi; belirsizlik sürüyor.'
   });
  });

  const ready = blockers.length === 0;
  return {
   ready,
   definiteCutListAllowed: ready,
   status: ready ? 'hazir' : 'engelli',
   blockers,
   warnings,
   deferredCount: deferredKeys.length
  };
 }

 function canGenerateDefiniteCutList(project){
  return evaluateCutListReadiness(project).ready;
 }

 // ============================================================================
 // 4. BELİRSİZLİK AZALTMA SIRALI DİYALOG MOTORU
 //    Sıra: (1) Ölçek / dış ölçü (dis_en, dis_boy)
 //          (2) Panel/tabla kalınlığı (yan_kalinlik / panel_kalinlik / tabla_kalinlik)
 //          (3) Birleşim / montaj tipi (shelfMount / joints)
 //          (4) Derinlik ve kalan bilinmeyen detaylar
 // ============================================================================
 function buildUncertaintyQuestions(project, opts){
  ensureProject(project);
  const options = opts && typeof opts === 'object' ? opts : {};
  const includeDeferred = options.includeDeferred !== false;
  const m = project.measurements;
  const deferredMap = project.meta.deferredQuestions || {};
  const questions = [];

  function isUnknown(key){
   const item = m[key];
   return !item || item.valueMm === null || item.source === 'bilinmiyor';
  }

  function addQ(q){
   const deferredInfo = deferredMap[q.id] || null;
   const full = Object.assign({
    deferred: !!deferredInfo,
    deferredAt: deferredInfo ? deferredInfo.at : null,
    deferredReason: deferredInfo ? deferredInfo.reason : null,
    currentSource: m[q.field] ? m[q.field].source : 'bilinmiyor'
   }, q);
   if(!includeDeferred && full.deferred) return;
   questions.push(full);
  }

  // TIER 1: Ölçek / bilinen dış uzunluk (en yüksek belirsizlik azaltma)
  if(isUnknown('dis_en')){
   addQ({
    id: 'dis_en',
    field: 'dis_en',
    tier: 1,
    priority: 100,
    category: 'olcek',
    categoryLabel: '1. Ölçek / Dış Ölçü',
    uncertaintyReduction: 'en_yuksek',
    critical: true,
    inputType: 'number',
    unit: 'mm',
    prompt: 'Ürünün bilinen dış genişliği (dis_en) kaç mm? (Ölçek sabitleme için en kritik ölçü)',
    hint: 'Türkçe ondalık virgül (ör. 800,5) veya nokta (800.5) kullanabilirsin.',
    presets: [600, 800, 1000, 1200]
   });
  }
  if(isUnknown('dis_boy')){
   addQ({
    id: 'dis_boy',
    field: 'dis_boy',
    tier: 1,
    priority: 95,
    category: 'olcek',
    categoryLabel: '1. Ölçek / Dış Ölçü',
    uncertaintyReduction: 'en_yuksek',
    critical: true,
    inputType: 'number',
    unit: 'mm',
    prompt: 'Ürünün dış yüksekliği (dis_boy) kaç mm?',
    hint: 'Tabandan tepeye toplam yükseklik (mm).',
    presets: [750, 900, 1200, 1800]
   });
  }

  // TIER 2: Panel / tabla kalınlığı
  const thickKey = getThicknessKey(project);
  if(isUnknown(thickKey)){
   addQ({
    id: thickKey,
    field: thickKey,
    tier: 2,
    priority: 80,
    category: 'kalinlik',
    categoryLabel: '2. Panel Kalınlığı',
    uncertaintyReduction: 'yuksek',
    critical: true,
    inputType: 'number',
    unit: 'mm',
    prompt: (MEASUREMENT_LABELS[thickKey] || 'Panel kalınlığı') + ' kaç mm?',
    hint: 'Yaygın levha kalınlıkları: 16, 18, 22 veya 25 mm.',
    presets: [16, 18, 22, 25]
   });
  }

  // TIER 3: Birleşim / montaj tipi (shelfMount / joints)
  const shelfMountUnknown = project.meta.shelfMount === 'bilinmiyor' || (!project.meta.shelfMount && (project.templateId === 'raf' || project.templateId === 'kutu') && project.meta.unscaledPhoto);
  if(shelfMountUnknown){
   addQ({
    id: 'shelfMount',
    field: 'shelfMount',
    tier: 3,
    priority: 62,
    category: 'birlesim',
    categoryLabel: '3. Birleşim / Montaj Tipi',
    uncertaintyReduction: 'orta_yuksek',
    critical: true,
    inputType: 'select',
    unit: '',
    prompt: 'Raflar yan panellere nasıl oturuyor (shelfMount)?',
    hint: 'Arada oturan raf ile kanala geçmeli rafın net kesim boyu farklıdır.',
    options: SHELF_MOUNTS
   });
  }

  const hasUnknownJoint = project.joints.some(j => !j || !j.type || j.type === 'bilinmiyor')
   || (project.joints.length === 0 && project.parts.length >= 2 && project.meta.unscaledPhoto);
  if(hasUnknownJoint){
   addQ({
    id: 'joints',
    field: 'joints',
    tier: 3,
    priority: 60,
    category: 'birlesim',
    categoryLabel: '3. Birleşim / Montaj Tipi',
    uncertaintyReduction: 'orta_yuksek',
    critical: true,
    inputType: 'select',
    unit: '',
    prompt: 'Gizli veya doğrulanmamış birleşim / bağlantı tipi nedir?',
    hint: 'Fotoğraftan görünmeyen bağlantıları varsaymadan doğrudan seçin.',
    options: JOINT_TYPES
   });
  }

  // TIER 4: Derinlik ve kalan bilinmeyen detaylar
  if(isUnknown('derinlik') && (m.derinlik || getTemplateInfo(project.templateId).requiredMeasurements.includes('derinlik'))){
   addQ({
    id: 'derinlik',
    field: 'derinlik',
    tier: 4,
    priority: 45,
    category: 'detay',
    categoryLabel: '4. Derinlik ve Detaylar',
    uncertaintyReduction: 'orta',
    critical: true,
    inputType: 'number',
    unit: 'mm',
    prompt: 'Ürünün derinliği (ön-arka ölçüsü) kaç mm?',
    hint: 'Kitaplık/raf için tipik derinlik 240–350 mm arasıdır.',
    presets: [240, 280, 320, 400]
   });
  }

  if(m.toplam_bosluk && isUnknown('toplam_bosluk')){
   addQ({
    id: 'toplam_bosluk',
    field: 'toplam_bosluk',
    tier: 4,
    priority: 35,
    category: 'detay',
    categoryLabel: '4. Derinlik ve Detaylar',
    uncertaintyReduction: 'orta',
    critical: false,
    inputType: 'number',
    unit: 'mm',
    prompt: 'Toplam montaj boşluğu kaç mm? (Geçmeli/sıfır boşluk için 0 girebilirsin)',
    hint: 'Arada oturan raflarda genellikle 0 veya 2 mm kullanılır.',
    presets: [0, 1, 2]
   });
  }

  // Kalan diger bilinmeyen olculer (yalnizca turetilmis formulu olmayanlar)
  const handled = new Set(['dis_en', 'dis_boy', thickKey, 'derinlik', 'toplam_bosluk']);
  Object.keys(m).forEach(key => {
   if(handled.has(key)) return;
   const item = m[key];
   if(!item) return;
   if(item.formula && Array.isArray(item.dependsOn) && item.dependsOn.length > 0) return;
   if(item.valueMm === null || item.source === 'bilinmiyor'){
    addQ({
     id: key,
     field: key,
     tier: 4,
     priority: 25,
     category: 'detay',
     categoryLabel: '4. Derinlik ve Detaylar',
     uncertaintyReduction: 'dusuk_orta',
     critical: false,
     inputType: 'number',
     unit: item.originalUnit || 'mm',
     prompt: (item.label || MEASUREMENT_LABELS[key] || key) + ' değeri nedir?',
     hint: 'Doğrulanmayan detayları sonraya bırakabilirsin.'
    });
   }
  });

  // Aktif (ertelenmemis) sorular once, her grup kendi icinde tier/priority sirasina gore
  questions.sort((a, b) => {
   if(a.deferred !== b.deferred) return a.deferred ? 1 : -1;
   if(a.tier !== b.tier) return a.tier - b.tier;
   return b.priority - a.priority;
  });

  return questions;
 }

 function normalizeQuestionKey(qId){
  return String(qId || '').replace(/^q-/, '').trim();
 }

 function deferQuestion(project, qId, reason){
  ensureProject(project);
  const key = normalizeQuestionKey(qId);
  if(!key) return { ok: false, error: 'Geçersiz soru kimliği.' };

  const questions = buildUncertaintyQuestions(project, { includeDeferred: true });
  const target = questions.find(q => q.id === key || q.field === key);
  const label = (target && target.prompt) || MEASUREMENT_LABELS[key] || key;

  project.meta.deferredQuestions[key] = {
   at: nowIso(),
   field: key,
   reason: cleanText(reason || 'Kullanıcı tarafından sonraya bırakıldı.')
  };

  const issueId = 'defer-' + key;
  const existingIssue = project.issues.find(i => i.id === issueId);
  const issueText = (MEASUREMENT_LABELS[key] || key) + ' sorusu ertelendi; değer hâlâ belirsiz.';
  if(existingIssue){
   existingIssue.deferred = true;
   existingIssue.text = issueText;
  }else{
   project.issues.push({
    id: issueId,
    kind: 'ertelenmis_belirsizlik',
    severity: target && target.critical ? 'kritik' : 'uyari',
    field: key,
    deferred: true,
    text: issueText
   });
  }

  pushHistory(project, 'Soru ertelendi (belirsiz bırakıldı): ' + (MEASUREMENT_LABELS[key] || label), 'kullanici');
  return {
   ok: true,
   deferred: true,
   questionId: key,
   uncertaintyMarked: true,
   readiness: evaluateCutListReadiness(project)
  };
 }

 function answerQuestion(project, qId, value, source){
  ensureProject(project);
  const S = getS();
  const key = normalizeQuestionKey(qId);
  if(!key) return { ok: false, error: 'Geçersiz soru kimliği.' };

  const src = validSource(source, 'kullanici');

  // 1) Birlesim (joints) yaniti
  if(key === 'joints'){
   const rawType = typeof value === 'object' && value !== null ? value.type : value;
   const jointType = cleanText(rawType);
   if(!jointType || jointType === 'bilinmiyor'){
    return { ok: false, error: 'Geçerli bir birleşim tipi seçiniz.' };
   }
   let updatedAny = false;
   project.joints.forEach(j => {
    if(!j.type || j.type === 'bilinmiyor'){
     j.type = jointType;
     j.verified = true;
     j.representative = false;
     j.source = src;
     j.note = cleanText((typeof value === 'object' && value.note) || ('Kullanıcı doğruladı: ' + jointType));
     updatedAny = true;
    }
   });
   if(!updatedAny){
    project.joints.push({
     id: genId('j-usr'),
     type: jointType,
     parts: project.parts.slice(0, 2).map(p => p.id),
     verified: true,
     representative: false,
     source: src,
     note: 'Kullanıcı doğruladı: ' + jointType
    });
   }
   if(jointType === 'gecme_kanal'){
    project.meta.shelfMount = 'gecmeli';
    if(project.measurements.toplam_bosluk && project.measurements.toplam_bosluk.valueMm === null){
     project.measurements.toplam_bosluk.valueMm = 0;
     project.measurements.toplam_bosluk.source = 'hesap';
    }
   }
   delete project.meta.deferredQuestions[key];
   project.issues = project.issues.filter(i => i.id !== 'defer-' + key && i.field !== 'joints');
   recomputeDerived(project);
   pushHistory(project, 'Birleşim tipi yanıtlandı: ' + jointType, src);
   return { ok: true, questionId: key, field: 'joints', value: jointType, source: src, readiness: evaluateCutListReadiness(project) };
  }

  // 2) Raf montaj tipi (shelfMount) yaniti
  if(key === 'shelfMount'){
   const mount = cleanText(value);
   if(!mount || mount === 'bilinmiyor'){
    return { ok: false, error: 'Geçerli bir montaj tipi seçiniz.' };
   }
   project.meta.shelfMount = mount;
   project.meta.shelfMountSource = src;
   if(mount === 'gecmeli' && project.measurements.toplam_bosluk && project.measurements.toplam_bosluk.valueMm === null){
    project.measurements.toplam_bosluk.valueMm = 0;
    project.measurements.toplam_bosluk.source = 'hesap';
   }
   delete project.meta.deferredQuestions[key];
   project.issues = project.issues.filter(i => i.id !== 'defer-' + key && i.field !== 'shelfMount');
   markDependentsForReview(project, 'dis_en', 'shelfMount_changed');
   recomputeDerived(project);
   pushHistory(project, 'Montaj tipi yanıtlandı: ' + mount, src);
   return { ok: true, questionId: key, field: 'shelfMount', value: mount, source: src, readiness: evaluateCutListReadiness(project) };
  }

  // 3) Sayisal olcu yaniti (Turkce virgul ve nokta ondalik destekli, asla 0 uydurmaz)
  const parsed = parseDec(value);
  if(parsed === null){
   return { ok: false, error: 'Geçerli sayısal değer giriniz (ör. 800 veya 18,5).' };
  }

  const existing = project.measurements[key];
  const minAllowed = existing && existing.minMm !== null && existing.minMm !== undefined
   ? existing.minMm
   : (key === 'toplam_bosluk' || key === 'kanal_derinligi' ? 0 : 0.1);
  if(parsed < minAllowed){
   return { ok: false, error: (MEASUREMENT_LABELS[key] || key) + ' en az ' + fmtVal(minAllowed) + ' olmalıdır.' };
  }

  if(!existing){
   project.measurements[key] = S ? S.createMeasurement({
    id: key,
    label: MEASUREMENT_LABELS[key] || key,
    valueMm: parsed,
    source: src
   }) : {
    id: key,
    label: MEASUREMENT_LABELS[key] || key,
    valueMm: parsed,
    originalUnit: 'mm',
    source: src,
    evidenceIds: [],
    formula: null,
    dependsOn: [],
    minMm: null,
    maxMm: null,
    reviewState: 'bekliyor'
   };
  }else if(S && typeof S.updateMeasurement === 'function'){
   S.updateMeasurement(project, key, parsed, src);
  }else{
   const changed = existing.valueMm !== parsed || existing.source !== src;
   existing.valueMm = parsed;
   existing.source = src;
   if(changed && existing.reviewState === 'onaylandi') existing.reviewState = 'gozden_gecir';
  }

  delete project.meta.deferredQuestions[key];
  project.issues = project.issues.filter(i => i.id !== 'defer-' + key && !(i.field === key && i.kind !== 'celiski'));

  // Olcek sabitlendi mi?
  if((key === 'dis_en' || key === 'dis_boy') && project.measurements.dis_en && project.measurements.dis_en.valueMm !== null && project.measurements.dis_boy && project.measurements.dis_boy.valueMm !== null){
   project.meta.scaleAnchored = true;
   project.meta.unscaledPhoto = false;
  }

  markDependentsForReview(project, key, 'answer_' + key);
  recomputeDerived(project);
  pushHistory(project, (MEASUREMENT_LABELS[key] || key) + ' yanıtlandı: ' + fmtVal(parsed) + ' (' + src + ')', src);

  return {
   ok: true,
   questionId: key,
   field: key,
   value: parsed,
   source: src,
   measurement: project.measurements[key],
   readiness: evaluateCutListReadiness(project)
  };
 }

 // ============================================================================
 // 5. ETKİLEŞİMLİ DÜZENLEME İŞLEMLERİ
 //    - addRegionMark
 //    - mergeParts
 //    - pairFaces
 //    - detectAndListConflicts & resolveConflict
 //    - switchTemplate
 // ============================================================================
 function addRegionMark(project, cfg){
  ensureProject(project);
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  const page = Number.isInteger(c.page) && c.page >= 1 ? c.page : 1;
  const bbox = clampBox(c.bbox);
  const label = cleanText(c.label || 'Kullanıcı işaretli bölge');

  const ev = addEvidenceUnique(project, {
   id: c.id || genId('ev-reg'),
   kind: 'kullanici_bolgesi',
   page,
   bbox,
   rawText: label,
   provider: 'kullanici',
   modelVersion: 'bolge-isaret-1.0',
   confidence: 1.0,
   demo: false
  });

  let linkedPartId = null;
  if(c.targetPartId){
   const part = project.parts.find(p => p.id === c.targetPartId);
   if(part){
    part.evidenceIds = Array.isArray(part.evidenceIds) ? part.evidenceIds : [];
    if(!part.evidenceIds.includes(ev.id)) part.evidenceIds.push(ev.id);
    linkedPartId = part.id;
   }
  }

  let linkedMeasurementId = null;
  if(c.targetMeasurementId && project.measurements[c.targetMeasurementId]){
   const m = project.measurements[c.targetMeasurementId];
   m.evidenceIds = Array.isArray(m.evidenceIds) ? m.evidenceIds : [];
   if(!m.evidenceIds.includes(ev.id)) m.evidenceIds.push(ev.id);
   linkedMeasurementId = m.id;
  }

  pushHistory(project, 'Kaynak üzerinde bölge işaretlendi: ' + label + (linkedPartId ? ' (' + linkedPartId + ')' : ''), 'kullanici');
  return {
   ok: true,
   evidence: ev,
   targetPartId: linkedPartId,
   targetMeasurementId: linkedMeasurementId
  };
 }

 function mergeParts(project, keepPartId, removePartId, opts){
  ensureProject(project);
  if(!keepPartId || !removePartId || keepPartId === removePartId){
   return { ok: false, error: 'Birleştirmek için iki farklı parça seçiniz.' };
  }
  const keepIdx = project.parts.findIndex(p => p.id === keepPartId);
  const remIdx = project.parts.findIndex(p => p.id === removePartId);
  if(keepIdx < 0 || remIdx < 0){
   return { ok: false, error: 'Seçilen parçalardan biri bulunamadı.' };
  }

  const keep = project.parts[keepIdx];
  const rem = project.parts[remIdx];

  // Tekrarlanan tespit birlestirilirken CIFT SAYIM YAPILMAZ (sumQuantity acikca true degilse keep.quantity korunur)
  if(opts && opts.sumQuantity === true){
   keep.quantity = Math.max(1, (keep.quantity || 1) + (rem.quantity || 1));
  }

  // Kanit kimliklerini kayipsiz ve tekrarsiz birlestir
  const combinedEv = [];
  (keep.evidenceIds || []).concat(rem.evidenceIds || []).forEach(id => {
   if(id && !combinedEv.includes(id)) combinedEv.push(id);
  });
  keep.evidenceIds = combinedEv;

  // Eksik boyut veya malzeme varsa kaldirilan parcadan tamamla
  keep.netSizeMm = keep.netSizeMm || { length: null, width: null, thickness: null };
  const remSz = rem.netSizeMm || {};
  if(keep.netSizeMm.length === null && remSz.length !== null) keep.netSizeMm.length = remSz.length;
  if(keep.netSizeMm.width === null && remSz.width !== null) keep.netSizeMm.width = remSz.width;
  if(keep.netSizeMm.thickness === null && remSz.thickness !== null) keep.netSizeMm.thickness = remSz.thickness;
  if((!keep.material || keep.material === 'belirsiz') && rem.material && rem.material !== 'belirsiz'){
   keep.material = rem.material;
  }
  const combinedEdges = [];
  (keep.edges || []).concat(rem.edges || []).forEach(e => {
   if(e && !combinedEdges.includes(e)) combinedEdges.push(e);
  });
  keep.edges = combinedEdges;

  // Joints referanslarini guncelle
  project.joints.forEach(j => {
   if(!j) return;
   if(Array.isArray(j.parts)){
    const mapped = j.parts.map(pid => pid === removePartId ? keepPartId : pid);
    j.parts = Array.from(new Set(mapped));
   }
   if(j.facePair){
    if(j.facePair.partA === removePartId) j.facePair.partA = keepPartId;
    if(j.facePair.partB === removePartId) j.facePair.partB = keepPartId;
   }
  });

  project.parts.splice(remIdx, 1);
  pushHistory(project, 'Tekrarlanan parça birleştirildi: ' + removePartId + ' → ' + keepPartId + ' (çift sayım engellendi)', 'kullanici');

  return {
   ok: true,
   mergedPart: keep,
   removedPartId: removePartId,
   remainingCount: project.parts.length
  };
 }

 function pairFaces(project, partAId, faceA, partBId, faceB, opts){
  ensureProject(project);
  if(!partAId || !partBId || partAId === partBId){
   return { ok: false, error: 'Yüz eşleştirme için iki farklı parça seçiniz.' };
  }
  const partA = project.parts.find(p => p.id === partAId);
  const partB = project.parts.find(p => p.id === partBId);
  if(!partA || !partB){
   return { ok: false, error: 'Eşleştirilecek parçalardan biri bulunamadı.' };
  }
  const fA = cleanText(faceA || 'ic');
  const fB = cleanText(faceB || 'uc');
  if(!fA || !fB){
   return { ok: false, error: 'Her iki parça için geçerli yüz adı belirtiniz.' };
  }

  const options = opts && typeof opts === 'object' ? opts : {};
  const jointType = cleanText(options.jointType || 'yuz_eslesmesi');
  const note = cleanText(options.note || (partAId + ' (' + fA + ') ↔ ' + partBId + ' (' + fB + ')'));

  // Ayni yuz cifti varsa guncelle, yoksa yeni kayit ekle
  const existing = project.joints.find(j =>
   j && j.facePair &&
   ((j.facePair.partA === partAId && j.facePair.faceA === fA && j.facePair.partB === partBId && j.facePair.faceB === fB) ||
    (j.facePair.partA === partBId && j.facePair.faceA === fB && j.facePair.partB === partAId && j.facePair.faceB === fA))
  );

  if(existing){
   existing.type = jointType;
   existing.verified = true;
   existing.representative = false;
   existing.note = note;
   pushHistory(project, 'Yüz eşleştirmesi güncellendi: ' + note, 'kullanici');
   return { ok: true, updated: true, joint: existing, totalJoints: project.joints.length };
  }

  const joint = {
   id: genId('j-face'),
   type: jointType,
   parts: [partAId, partBId],
   facePair: { partA: partAId, faceA: fA, partB: partBId, faceB: fB },
   verified: true,
   representative: false,
   source: validSource(options.source, 'kullanici'),
   note
  };
  project.joints.push(joint);
  pushHistory(project, 'İki parça yüzü eşleştirildi: ' + note, 'kullanici');

  return { ok: true, updated: false, joint, totalJoints: project.joints.length };
 }

 function extractNumbersFromEvidence(rawText){
  const matches = String(rawText || '').match(/\d+(?:[.,]\d+)?\s*mm/gi) || [];
  return matches.map(s => parseDec(s.replace(/mm/gi, '').trim())).filter(n => n !== null);
 }

 function detectAndListConflicts(project){
  ensureProject(project);

  // 1) Olcu kanitlarinda ayni alana bagli birden fazla farkli mm degeri varsa tespit et
  Object.keys(project.measurements).forEach(field => {
   const m = project.measurements[field];
   if(!m || !Array.isArray(m.evidenceIds) || m.evidenceIds.length < 2) return;
   const cands = [];
   m.evidenceIds.forEach(eid => {
    const ev = project.evidence.find(e => e.id === eid);
    if(!ev) return;
    const nums = extractNumbersFromEvidence(ev.rawText);
    if(nums.length === 1){
     cands.push({
      valueMm: nums[0],
      source: ev.kind === 'kullanici_bolgesi' ? 'kullanici' : 'belge',
      evidenceId: ev.id,
      page: ev.page || 1,
      rawText: ev.rawText
     });
    }
   });
   if(cands.length >= 2){
    registerConflict(project, field, cands);
   }
  });

  // 2) project.meta.dimCandidates uzerinden gelen celiskileri tara
  if(project.meta.dimCandidates && typeof project.meta.dimCandidates === 'object'){
   Object.keys(project.meta.dimCandidates).forEach(field => {
    const arr = project.meta.dimCandidates[field];
    if(Array.isArray(arr) && arr.length >= 2){
     registerConflict(project, field, arr);
    }
   });
  }

  return project.meta.conflicts.slice();
 }

 function resolveConflict(project, conflictId, chosenValue, chosenSource){
  ensureProject(project);
  const S = getS();
  const list = detectAndListConflicts(project);
  const conflict = list.find(c => c.id === conflictId || c.field === conflictId);
  if(!conflict){
   return { ok: false, error: 'Çelişki kaydı bulunamadı: ' + conflictId };
  }

  const parsed = parseDec(chosenValue);
  if(parsed === null){
   return { ok: false, error: 'Çelişki çözümü için geçerli sayısal değer giriniz.' };
  }

  const matchedCand = conflict.candidates.find(c => Math.abs(c.valueMm - parsed) <= 0.05);
  const src = validSource(chosenSource, matchedCand ? matchedCand.source : 'kullanici');
  const field = conflict.field;

  let m = project.measurements[field];
  if(!m){
   m = S ? S.createMeasurement({
    id: field,
    label: conflict.label || MEASUREMENT_LABELS[field] || field,
    valueMm: parsed,
    source: src,
    evidenceIds: matchedCand && matchedCand.evidenceId ? [matchedCand.evidenceId] : []
   }) : {
    id: field,
    label: conflict.label || MEASUREMENT_LABELS[field] || field,
    valueMm: parsed,
    originalUnit: 'mm',
    source: src,
    evidenceIds: matchedCand && matchedCand.evidenceId ? [matchedCand.evidenceId] : [],
    formula: null,
    dependsOn: [],
    reviewState: 'bekliyor'
   };
   project.measurements[field] = m;
  }else{
   const wasApproved = m.reviewState === 'onaylandi';
   m.valueMm = parsed;
   m.source = src;
   if(wasApproved) m.reviewState = 'gozden_gecir';
   if(matchedCand && matchedCand.evidenceId && !m.evidenceIds.includes(matchedCand.evidenceId)){
    m.evidenceIds.push(matchedCand.evidenceId);
   }
  }

  // Bagimli tum onaylari gozden_gecir durumuna cek!
  const invalidatedDeps = markDependentsForReview(project, field, conflict.id);

  conflict.resolved = true;
  conflict.chosenValueMm = parsed;
  conflict.chosenSource = src;
  conflict.resolvedAt = nowIso();

  project.issues = project.issues.filter(i => i.id !== 'iss-' + conflict.id && !(i.kind === 'celiski' && i.field === field));
  recomputeDerived(project);
  pushHistory(project, 'Çelişki çözüldü (' + conflict.label + '): ' + fmtVal(parsed) + ' mm [' + src + ']', 'kullanici');

  return {
   ok: true,
   conflict,
   measurement: m,
   invalidatedDependencies: invalidatedDeps,
   readiness: evaluateCutListReadiness(project)
  };
 }

 function switchTemplate(project, newTemplateId){
  ensureProject(project);
  const S = getS();
  if(!TEMPLATE_IDS.includes(newTemplateId)){
   return { ok: false, error: 'Geçersiz şablon kimliği: ' + newTemplateId };
  }

  const prev = project.templateId || 'serbest';
  project.templateId = newTemplateId;
  project.meta.previousTemplateId = prev;
  project.meta.templateConfirmed = true;

  // Kullanici kanitlari (project.evidence) ve kullanici/belge olculeri HIC SILINMEZ!
  const tpl = getTemplateInfo(newTemplateId);
  tpl.requiredMeasurements.forEach(mKey => {
   if(!project.measurements[mKey]){
    project.measurements[mKey] = S ? S.createMeasurement({
     id: mKey,
     label: MEASUREMENT_LABELS[mKey] || mKey,
     valueMm: null,
     source: 'bilinmiyor'
    }) : {
     id: mKey,
     label: MEASUREMENT_LABELS[mKey] || mKey,
     valueMm: null,
     originalUnit: 'mm',
     source: 'bilinmiyor',
     evidenceIds: [],
     formula: null,
     dependsOn: [],
     reviewState: 'bekliyor'
    };
   }
  });

  // Sablon degistiginde turetilmis onayli olculeri gozden_gecir olarak isaretle
  Object.keys(project.measurements).forEach(k => {
   const item = project.measurements[k];
   if(item && item.source === 'hesap' && item.reviewState === 'onaylandi'){
    item.reviewState = 'gozden_gecir';
   }
  });

  recomputeDerived(project);
  pushHistory(project, 'Şablon değiştirildi: ' + prev + ' → ' + newTemplateId + ' (kanıtlar korundu)', 'kullanici');

  return {
   ok: true,
   previousTemplateId: prev,
   templateId: newTemplateId,
   preservedEvidenceCount: project.evidence.length,
   readiness: evaluateCutListReadiness(project)
  };
 }

 // ============================================================================
 // 6. BÖLÜNMÜŞ EKRAN ARAYÜZÜ (XSS-GÜVENLİ)
 //    SOL: Kaynak önizleme + tıklanabilir vurgulu kanıt kutuları (bbox) + bölge işaretleme
 //    SAĞ: Belirsizlik diyaloğu + çelişki çözümü + ölçüler + parça birleştirme + yüz eşleştirme
 // ============================================================================
 function renderSourceBadge(source){
  const meta = SOURCE_META[source] || SOURCE_META.bilinmiyor;
  return '<span class="tfi-badge ' + meta.badgeClass + '">' + escapeHtml(meta.label) + '</span>';
 }

 function renderReviewBadge(state){
  const meta = REVIEW_META[state] || REVIEW_META.bekliyor;
  return '<span class="tfi-badge ' + meta.badgeClass + '">' + escapeHtml(meta.label) + '</span>';
 }

 function renderEditorStyles(){
  return '<style>' +
   '.tfi-root{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1e293b;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:14px;box-sizing:border-box}' +
   '.tfi-header{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:12px}' +
   '.tfi-title{margin:0;font-size:16px;font-weight:700;color:#0f172a}' +
   '.tfi-sub{font-size:12px;color:#475569;margin-top:2px}' +
   '.tfi-split{display:grid;grid-template-columns:minmax(280px,1fr) minmax(340px,1.2fr);gap:14px;align-items:start}' +
   '@media(max-width:860px){.tfi-split{grid-template-columns:1fr}}' +
   '.tfi-pane{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px}' +
   '.tfi-pane-title{margin:0 0 8px 0;font-size:14px;font-weight:700;color:#0f172a;display:flex;justify-content:space-between;align-items:center;gap:8px}' +
   '.tfi-stage{position:relative;width:100%;aspect-ratio:4/3;background:linear-gradient(135deg,#f1f5f9,#e2e8f0);border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;user-select:none}' +
   '.tfi-stage.is-marking{cursor:crosshair;outline:2px dashed #0284c7}' +
   '.tfi-stage-img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}' +
   '.tfi-stage-placeholder{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;text-align:center;color:#475569;font-size:12px;pointer-events:none}' +
   '.tfi-bbox{position:absolute;border:2px solid #0284c7;background:rgba(2,132,199,0.14);border-radius:4px;cursor:pointer;padding:0;margin:0;box-sizing:border-box;transition:background .15s,border-color .15s}' +
   '.tfi-bbox:hover,.tfi-bbox.is-selected{border-color:#b45309;background:rgba(245,158,11,0.28);z-index:5;box-shadow:0 0 0 2px rgba(245,158,11,0.35)}' +
   '.tfi-bbox-tag{position:absolute;top:-1px;left:-1px;background:#0f172a;color:#fff;font-size:10px;padding:1px 5px;border-radius:3px 0 3px 0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
   '.tfi-badge{display:inline-block;font-size:11px;font-weight:600;padding:2px 7px;border-radius:999px;line-height:1.3}' +
   '.tfi-badge-belge{background:#dcfce7;color:#166534}' +
   '.tfi-badge-kullanici{background:#dbeafe;color:#1e40af}' +
   '.tfi-badge-hesap{background:#ede9fe;color:#5b21b6}' +
   '.tfi-badge-varsayim{background:#fef3c7;color:#92400e}' +
   '.tfi-badge-bilinmiyor{background:#fee2e2;color:#991b1b}' +
   '.tfi-rev-bekliyor{background:#f1f5f9;color:#475569}' +
   '.tfi-rev-onaylandi{background:#dcfce7;color:#166534}' +
   '.tfi-rev-gozden{background:#ffedd5;color:#9a3412}' +
   '.tfi-rev-red{background:#fee2e2;color:#991b1b}' +
   '.tfi-banner{padding:9px 11px;border-radius:8px;font-size:12px;margin-bottom:10px;border:1px solid transparent}' +
   '.tfi-banner-ok{background:#ecfdf5;border-color:#6ee7b7;color:#065f46}' +
   '.tfi-banner-lock{background:#fef2f2;border-color:#fca5a5;color:#991b1b}' +
   '.tfi-section{border-top:1px solid #e2e8f0;padding-top:10px;margin-top:10px}' +
   '.tfi-section:first-child{border-top:none;padding-top:0;margin-top:0}' +
   '.tfi-card{border:1px solid #e2e8f0;border-radius:8px;padding:9px;margin-bottom:8px;background:#f8fafc}' +
   '.tfi-card.is-deferred{border-style:dashed;opacity:0.85;background:#fffbeb}' +
   '.tfi-card.is-conflict{border-color:#f97316;background:#fff7ed}' +
   '.tfi-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
   '.tfi-btn{font-size:12px;padding:5px 9px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;cursor:pointer;font-weight:600}' +
   '.tfi-btn:hover{background:#f1f5f9}' +
   '.tfi-btn-primary{background:#0f766e;color:#fff;border-color:#0f766e}' +
   '.tfi-btn-primary:hover{background:#115e59}' +
   '.tfi-btn-warn{background:#fff7ed;color:#9a3412;border-color:#fdba74}' +
   '.tfi-input,.tfi-select{font-size:12px;padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a}' +
   '.tfi-table{width:100%;border-collapse:collapse;font-size:12px}' +
   '.tfi-table th,.tfi-table td{padding:6px 5px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:middle}' +
   '.tfi-ev-item{padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;margin-top:6px;font-size:12px;cursor:pointer;background:#fff}' +
   '.tfi-ev-item.is-selected{border-color:#b45309;background:#fffbeb}' +
   '.tfi-msg{font-size:12px;padding:6px 9px;border-radius:6px;margin-bottom:8px;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe}' +
   '</style>';
 }

 function renderEditor(project, uiState){
  ensureProject(project);
  const st = uiState && typeof uiState === 'object' ? uiState : {};
  const currentPage = Number.isInteger(st.page) && st.page >= 1 ? st.page : 1;
  const selectedEvId = st.selectedEvidenceId || null;
  const markMode = !!st.markMode;
  const statusMessage = st.statusMessage ? cleanText(st.statusMessage) : '';

  const readiness = evaluateCutListReadiness(project);
  const questions = buildUncertaintyQuestions(project, { includeDeferred: true });
  const conflicts = detectAndListConflicts(project);
  const unresolvedConflicts = conflicts.filter(c => !c.resolved);

  const pageNumbers = [1];
  project.evidence.forEach(ev => {
   if(ev && ev.page && !pageNumbers.includes(ev.page)) pageNumbers.push(ev.page);
  });
  if(project.meta.pageCount){
   for(let i = 1; i <= project.meta.pageCount; i++){
    if(!pageNumbers.includes(i)) pageNumbers.push(i);
   }
  }
  pageNumbers.sort((a, b) => a - b);

  const pageEvidence = project.evidence.filter(ev => (ev.page || 1) === currentPage);
  const previewSrc = st.previewSrc || (project.meta.sourcePages && project.meta.sourcePages[currentPage]) || '';
  const safePreviewSrc = /^(data:image\/(png|jpeg|jpg|webp|gif);base64,|[a-z0-9_\-./]+\.(png|jpe?g|webp|svg|gif))$/i.test(String(previewSrc).trim())
   ? String(previewSrc).trim()
   : '';

  const sourceFileLabel = (project.sourceRef && project.sourceRef.fileName) ? project.sourceRef.fileName : 'Kaynak dosyası belirtilmedi';
  const isDemo = !!(project.sourceRef && project.sourceRef.demo);

  // SOL PANEL: Kaynak onizleme + tiklanabilir kanit kutulari
  const bboxHtml = pageEvidence.map(ev => {
   const b = clampBox(ev.bbox);
   const isSel = ev.id === selectedEvId;
   const left = (b[0] * 100).toFixed(2) + '%';
   const top = (b[1] * 100).toFixed(2) + '%';
   const width = Math.max(4, b[2] * 100).toFixed(2) + '%';
   const height = Math.max(4, b[3] * 100).toFixed(2) + '%';
   const kindLabel = EVIDENCE_KIND_LABELS[ev.kind] || ev.kind;
   return '<button type="button" class="tfi-bbox' + (isSel ? ' is-selected' : '') + '" ' +
    'data-tfi-action="select-evidence" data-ev-id="' + escapeHtml(ev.id) + '" ' +
    'style="left:' + left + ';top:' + top + ';width:' + width + ';height:' + height + '" ' +
    'title="' + escapeHtml(kindLabel + ': ' + ev.rawText) + '">' +
    '<span class="tfi-bbox-tag">' + escapeHtml(ev.id) + '</span>' +
    '</button>';
  }).join('');

  const evListHtml = project.evidence.length
   ? project.evidence.map(ev => {
      const isSel = ev.id === selectedEvId;
      const kindLabel = EVIDENCE_KIND_LABELS[ev.kind] || ev.kind;
      const confTxt = typeof ev.confidence === 'number' ? ' · %' + Math.round(ev.confidence * 100) : '';
      return '<div class="tfi-ev-item' + (isSel ? ' is-selected' : '') + '" data-tfi-action="select-evidence" data-ev-id="' + escapeHtml(ev.id) + '">' +
       '<div class="tfi-row" style="justify-content:space-between">' +
        '<strong>' + escapeHtml(ev.id) + ' · ' + escapeHtml(kindLabel) + '</strong>' +
        '<span>Sayfa ' + escapeHtml(String(ev.page || 1)) + escapeHtml(confTxt) + '</span>' +
       '</div>' +
       '<div style="margin-top:3px;color:#334155">' + escapeHtml(ev.rawText || '(metin yok)') + '</div>' +
      '</div>';
     }).join('')
   : '<div class="tfi-sub">Henüz kanıt kutusu yok. Yukarıdan bölge işaretleyebilirsin.</div>';

  const partOptionsHtml = '<option value="">Parçaya bağlama (opsiyonel)</option>' +
   project.parts.map(p => '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.id + ' · ' + p.name) + '</option>').join('');

  const leftPane = '<div class="tfi-pane tfi-left">' +
   '<h3 class="tfi-pane-title">' +
    '<span>Kaynak Önizleme ve Kanıt Kutuları</span>' +
    '<span class="tfi-row">' +
     (pageNumbers.length > 1 ? pageNumbers.map(pn =>
      '<button type="button" class="tfi-btn' + (pn === currentPage ? ' tfi-btn-primary' : '') + '" data-tfi-action="set-page" data-page="' + pn + '">S.' + pn + '</button>'
     ).join('') : '') +
     '<button type="button" class="tfi-btn' + (markMode ? ' tfi-btn-primary' : '') + '" data-tfi-action="toggle-mark-mode">' +
      (markMode ? 'İşaretleme Açık (Tıkla)' : 'Bölge İşaretle') +
     '</button>' +
    '</span>' +
   '</h3>' +
   '<div class="tfi-stage' + (markMode ? ' is-marking' : '') + '" data-tfi-stage="1" data-page="' + currentPage + '">' +
    (safePreviewSrc
     ? '<img class="tfi-stage-img" src="' + escapeHtml(safePreviewSrc) + '" alt="' + escapeHtml(sourceFileLabel) + '">'
     : '<div class="tfi-stage-placeholder"><strong>' + escapeHtml(sourceFileLabel) + '</strong><span>Sayfa ' + currentPage + ' · Kanıt kutularına tıklayarak sağdaki ölçülerle eşleşmesini gör.</span></div>') +
    bboxHtml +
   '</div>' +
   '<form class="tfi-row" style="margin-top:8px" data-tfi-form="region-mark">' +
    '<input type="text" class="tfi-input" name="label" placeholder="Yeni bölge etiketi (ör. Yan panel kenarı)" style="flex:1;min-width:140px">' +
    '<select class="tfi-select" name="targetPartId">' + partOptionsHtml + '</select>' +
    '<button type="submit" class="tfi-btn">Bölge Ekle</button>' +
   '</form>' +
   '<div class="tfi-section">' +
    '<div style="font-size:12px;font-weight:700;margin-bottom:4px">Kayıtlı Kanıtlar (' + project.evidence.length + ')</div>' +
    evListHtml +
   '</div>' +
  '</div>';

  // SAG PANEL: Belirsizlik diyalogu, celiskiler, olculer, parcalar, yuz eslestirme
  const readinessHtml = readiness.ready
   ? '<div class="tfi-banner tfi-banner-ok"><strong>Kesin Kesim Listesi Hazır:</strong> Tüm kritik ölçek, kalınlık, birleşim ve çelişki kontrolleri tamamlandı.</div>'
   : '<div class="tfi-banner tfi-banner-lock"><strong>Kesin Kesim Listesi Kilitli:</strong> ' +
     escapeHtml(readiness.blockers.map(b => b.message).join(' ')) + '</div>';

  const questionsHtml = questions.length
   ? questions.map(q => {
      const inputHtml = q.inputType === 'select'
       ? '<select class="tfi-select" name="answerValue" style="flex:1;min-width:150px">' +
          '<option value="">Seçiniz…</option>' +
          (q.options || []).map(o => '<option value="' + escapeHtml(o.id) + '">' + escapeHtml(o.label) + '</option>').join('') +
         '</select>'
       : '<input type="text" class="tfi-input" name="answerValue" placeholder="Değer (' + escapeHtml(q.unit || 'mm') + ', ör. 18,5)" style="width:145px">';
      return '<div class="tfi-card' + (q.deferred ? ' is-deferred' : '') + '" data-question-id="' + escapeHtml(q.id) + '">' +
       '<div class="tfi-row" style="justify-content:space-between;margin-bottom:4px">' +
        '<span class="tfi-badge tfi-badge-varsayim">' + escapeHtml(q.categoryLabel) + '</span>' +
        (q.deferred ? '<span class="tfi-badge tfi-badge-bilinmiyor">Ertelendi · Belirsiz</span>' : renderSourceBadge(q.currentSource)) +
       '</div>' +
       '<div style="font-size:12px;font-weight:600;margin-bottom:4px">' + escapeHtml(q.prompt) + '</div>' +
       '<div class="tfi-sub" style="margin-bottom:6px">' + escapeHtml(q.hint || '') + '</div>' +
       '<form class="tfi-row" data-tfi-form="answer-question" data-q-id="' + escapeHtml(q.id) + '">' +
        inputHtml +
        '<button type="submit" class="tfi-btn tfi-btn-primary">Yanıtla</button>' +
        '<button type="button" class="tfi-btn tfi-btn-warn" data-tfi-action="defer-question" data-q-id="' + escapeHtml(q.id) + '">Sonraya Bırak</button>' +
       '</form>' +
      '</div>';
     }).join('')
   : '<div class="tfi-sub">Kritik belirsizlik sorusu kalmadı.</div>';

  const conflictsHtml = unresolvedConflicts.length
   ? '<div class="tfi-section">' +
      '<h4 class="tfi-pane-title">Çelişkili Belge Değerleri (' + unresolvedConflicts.length + ')</h4>' +
      unresolvedConflicts.map(c =>
       '<div class="tfi-card is-conflict" data-conflict-id="' + escapeHtml(c.id) + '">' +
        '<div style="font-size:12px;font-weight:700;margin-bottom:6px">' + escapeHtml(c.label) + ' için çelişki</div>' +
        '<div class="tfi-row">' +
         c.candidates.map(cand =>
          '<button type="button" class="tfi-btn" data-tfi-action="resolve-conflict" data-conflict-id="' + escapeHtml(c.id) + '" ' +
          'data-value="' + escapeHtml(String(cand.valueMm)) + '" data-source="' + escapeHtml(cand.source) + '">' +
          escapeHtml(fmtVal(cand.valueMm) + ' mm (S.' + (cand.page || 1) + ' · ' + ((SOURCE_META[cand.source] || SOURCE_META.belge).label) + ')') +
          '</button>'
         ).join('') +
        '</div>' +
       '</div>'
      ).join('') +
     '</div>'
   : '';

  const measKeys = Object.keys(project.measurements);
  const measRowsHtml = measKeys.map(k => {
   const m = project.measurements[k];
   const linkedEv = (m.evidenceIds && m.evidenceIds[0]) || '';
   const isHighlighted = selectedEvId && Array.isArray(m.evidenceIds) && m.evidenceIds.includes(selectedEvId);
   return '<tr' + (isHighlighted ? ' style="background:#fffbeb"' : '') + '>' +
    '<td><strong>' + escapeHtml(m.label || k) + '</strong>' + (m.formula ? '<div class="tfi-sub">' + escapeHtml(m.formula) + '</div>' : '') + '</td>' +
    '<td>' + escapeHtml(m.valueMm === null ? 'Bilinmiyor' : fmtVal(m.valueMm) + ' ' + (m.originalUnit || 'mm')) + '</td>' +
    '<td>' + renderSourceBadge(m.source) + ' ' + renderReviewBadge(m.reviewState) + '</td>' +
    '<td class="tfi-row">' +
     (linkedEv ? '<button type="button" class="tfi-btn" data-tfi-action="select-evidence" data-ev-id="' + escapeHtml(linkedEv) + '">Kanıt</button>' : '') +
     '<button type="button" class="tfi-btn" data-tfi-action="approve-measurement" data-m-id="' + escapeHtml(k) + '">Onayla</button>' +
    '</td>' +
   '</tr>';
  }).join('');

  const partsRowsHtml = project.parts.map(p => {
   const sz = p.netSizeMm || {};
   const dimText = (sz.length === null && sz.width === null && sz.thickness === null)
    ? 'Ölçü belirsiz'
    : fmtVal(sz.length) + ' × ' + fmtVal(sz.width) + ' × ' + fmtVal(sz.thickness) + ' mm';
   const linkedEv = (p.evidenceIds && p.evidenceIds[0]) || '';
   const isHighlighted = selectedEvId && Array.isArray(p.evidenceIds) && p.evidenceIds.includes(selectedEvId);
   return '<tr' + (isHighlighted ? ' style="background:#fffbeb"' : '') + '>' +
    '<td><strong>' + escapeHtml(p.id) + '</strong> · ' + escapeHtml(p.name) + (p.representative ? ' <span class="tfi-badge tfi-badge-varsayim">Temsili</span>' : '') + '</td>' +
    '<td>' + escapeHtml(String(p.quantity)) + '×</td>' +
    '<td>' + escapeHtml(dimText) + '</td>' +
    '<td>' + (linkedEv ? '<button type="button" class="tfi-btn" data-tfi-action="select-evidence" data-ev-id="' + escapeHtml(linkedEv) + '">Kanıt (' + p.evidenceIds.length + ')</button>' : '<span class="tfi-sub">—</span>') + '</td>' +
   '</tr>';
  }).join('');

  const partSelOpts = project.parts.map(p => '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.id + ' · ' + p.name) + '</option>').join('');
  const faceSelOpts = FACES.map(f => '<option value="' + escapeHtml(f.id) + '">' + escapeHtml(f.label) + '</option>').join('');

  const jointsListHtml = project.joints.length
   ? project.joints.map(j =>
      '<div class="tfi-sub" style="margin-top:4px">• <strong>' + escapeHtml(j.type || 'bilinmiyor') + '</strong> · ' +
      escapeHtml((j.parts || []).join(' ↔ ')) +
      (j.note ? ' — ' + escapeHtml(j.note) : '') + '</div>'
     ).join('')
   : '<div class="tfi-sub">Henüz yüz eşleştirmesi / birleşim kaydı yok.</div>';

  const rightPane = '<div class="tfi-pane tfi-right">' +
   (statusMessage ? '<div class="tfi-msg">' + escapeHtml(statusMessage) + '</div>' : '') +
   readinessHtml +
   '<div class="tfi-section">' +
    '<h3 class="tfi-pane-title"><span>Belirsizlik Diyaloğu (Öncelik Sıralı)</span><span>' + questions.length + ' soru</span></h3>' +
    questionsHtml +
   '</div>' +
   conflictsHtml +
   '<div class="tfi-section">' +
    '<h4 class="tfi-pane-title">Ölçüler ve Kaynak Rozetleri</h4>' +
    '<table class="tfi-table"><thead><tr><th>Ölçü</th><th>Değer</th><th>Kaynak / Durum</th><th>İşlem</th></tr></thead><tbody>' +
     (measRowsHtml || '<tr><td colspan="4" class="tfi-sub">Henüz ölçü kaydı yok.</td></tr>') +
    '</tbody></table>' +
   '</div>' +
   '<div class="tfi-section">' +
    '<h4 class="tfi-pane-title">Parçalar (' + project.parts.length + ')</h4>' +
    '<table class="tfi-table"><thead><tr><th>Parça</th><th>Adet</th><th>Net Boyut</th><th>Kanıt</th></tr></thead><tbody>' +
     (partsRowsHtml || '<tr><td colspan="4" class="tfi-sub">Henüz parça kaydı yok.</td></tr>') +
    '</tbody></table>' +
    (project.parts.length >= 2 ? (
     '<form class="tfi-row" style="margin-top:8px" data-tfi-form="merge-parts">' +
      '<span class="tfi-sub">Tekrarlanan parçayı birleştir:</span>' +
      '<select class="tfi-select" name="keepPartId">' + partSelOpts + '</select>' +
      '<select class="tfi-select" name="removePartId">' + partSelOpts + '</select>' +
      '<button type="submit" class="tfi-btn">Birleştir (Çift Sayma)</button>' +
     '</form>' +
     '<form class="tfi-row" style="margin-top:8px" data-tfi-form="pair-faces">' +
      '<span class="tfi-sub">İki yüzü eşleştir:</span>' +
      '<select class="tfi-select" name="partAId">' + partSelOpts + '</select>' +
      '<select class="tfi-select" name="faceA">' + faceSelOpts + '</select>' +
      '<select class="tfi-select" name="partBId">' + partSelOpts + '</select>' +
      '<select class="tfi-select" name="faceB">' + faceSelOpts + '</select>' +
      '<button type="submit" class="tfi-btn">Yüzleri Eşleştir</button>' +
     '</form>'
    ) : '') +
    '<div style="margin-top:8px">' + jointsListHtml + '</div>' +
   '</div>' +
  '</div>';

  const templateOpts = TEMPLATES.map(t =>
   '<option value="' + escapeHtml(t.id) + '"' + (t.id === project.templateId ? ' selected' : '') + '>' + escapeHtml(t.label) + '</option>'
  ).join('');

  return renderEditorStyles() +
   '<section class="tfi-root" data-project-id="' + escapeHtml(project.id) + '">' +
    '<header class="tfi-header">' +
     '<div>' +
      '<h2 class="tfi-title">' + escapeHtml(project.title || 'Kaynak İnceleme') + '</h2>' +
      '<div class="tfi-sub">Kaynak: ' + escapeHtml(sourceFileLabel) + (isDemo ? ' · Eğitim Demosu' : '') + '</div>' +
     '</div>' +
     '<div class="tfi-row">' +
      '<label style="font-size:12px;font-weight:600">Şablon:</label>' +
      '<select class="tfi-select" data-tfi-action="switch-template">' + templateOpts + '</select>' +
      renderSourceBadge('belge') + renderSourceBadge('kullanici') + renderSourceBadge('hesap') + renderSourceBadge('varsayim') + renderSourceBadge('bilinmiyor') +
     '</div>' +
    '</header>' +
    '<div class="tfi-split">' + leftPane + rightPane + '</div>' +
   '</section>';
 }

 function bindEditor(container, project, callbacks){
  if(!container) return null;
  ensureProject(project);
  const cb = callbacks && typeof callbacks === 'object' ? callbacks : {};
  const S = getS();
  const state = Object.assign({
   page: 1,
   selectedEvidenceId: project.evidence[0] ? project.evidence[0].id : null,
   markMode: false,
   statusMessage: '',
   previewSrc: ''
  }, cb.uiState || {});

  function notify(action, detail){
   if(typeof cb.onChange === 'function'){
    try{ cb.onChange(project, { action, detail, state: Object.assign({}, state) }); }catch(_){}
   }
  }

  function rerender(){
   container.innerHTML = renderEditor(project, state);
  }

  function onClick(e){
   const actionEl = e.target && e.target.closest ? e.target.closest('[data-tfi-action]') : null;
   if(actionEl){
    const act = actionEl.getAttribute('data-tfi-action');
    if(act === 'select-evidence'){
     const evId = actionEl.getAttribute('data-ev-id');
     state.selectedEvidenceId = evId;
     const ev = project.evidence.find(x => x.id === evId);
     if(ev && ev.page) state.page = ev.page;
     state.statusMessage = 'Kanıt seçildi: ' + evId;
     rerender();
     notify('select-evidence', { evidenceId: evId });
     return;
    }
    if(act === 'set-page'){
     const pNo = Number(actionEl.getAttribute('data-page')) || 1;
     state.page = pNo;
     rerender();
     return;
    }
    if(act === 'toggle-mark-mode'){
     state.markMode = !state.markMode;
     state.statusMessage = state.markMode ? 'Kaynak önizlemesine tıklayarak yeni bölge işaretle.' : '';
     rerender();
     return;
    }
    if(act === 'defer-question'){
     const qId = actionEl.getAttribute('data-q-id');
     const res = deferQuestion(project, qId);
     state.statusMessage = res.ok ? 'Soru ertelendi; belirsizlik işareti korundu.' : res.error;
     rerender();
     notify('defer-question', res);
     return;
    }
    if(act === 'resolve-conflict'){
     const cId = actionEl.getAttribute('data-conflict-id');
     const val = actionEl.getAttribute('data-value');
     const src = actionEl.getAttribute('data-source');
     const res = resolveConflict(project, cId, val, src);
     state.statusMessage = res.ok ? 'Çelişki çözüldü ve bağımlı onaylar gözden geçirme durumuna alındı.' : res.error;
     rerender();
     notify('resolve-conflict', res);
     return;
    }
    if(act === 'approve-measurement'){
     const mId = actionEl.getAttribute('data-m-id');
     const res = S && typeof S.approveMeasurement === 'function'
      ? S.approveMeasurement(project, mId, 'kullanici')
      : { ok: false, error: 'Sözleşme modülü yok.' };
     state.statusMessage = res.ok ? 'Ölçü onaylandı (kaynak türü değiştirilmedi).' : res.error;
     rerender();
     notify('approve-measurement', res);
     return;
    }
   }

   // Isaretleme modunda kaynak sahnesine tiklanirsa 0..1 bbox ekle
   const stage = e.target && e.target.closest ? e.target.closest('[data-tfi-stage]') : null;
   if(stage && state.markMode){
    const rect = stage.getBoundingClientRect ? stage.getBoundingClientRect() : { left: 0, top: 0, width: 100, height: 100 };
    const w = rect.width > 0 ? rect.width : 100;
    const h = rect.height > 0 ? rect.height : 100;
    const cx = Math.max(0, Math.min(0.84, ((e.clientX || 0) - rect.left) / w - 0.08));
    const cy = Math.max(0, Math.min(0.84, ((e.clientY || 0) - rect.top) / h - 0.08));
    const res = addRegionMark(project, {
     page: state.page,
     bbox: [cx, cy, 0.16, 0.16],
     label: 'Kullanıcı işaretli bölge (S.' + state.page + ')'
    });
    state.markMode = false;
    state.selectedEvidenceId = res.evidence.id;
    state.statusMessage = 'Bölge işaretlendi: ' + res.evidence.id;
    rerender();
    notify('add-region-mark', res);
   }
  }

  function onChange(e){
   const el = e.target;
   if(!el || !el.getAttribute) return;
   if(el.getAttribute('data-tfi-action') === 'switch-template'){
    const res = switchTemplate(project, el.value);
    state.statusMessage = res.ok ? 'Şablon değiştirildi (' + res.templateId + '); tüm kullanıcı kanıtları korundu.' : res.error;
    rerender();
    notify('switch-template', res);
   }
  }

  function onSubmit(e){
   const form = e.target;
   if(!form || !form.getAttribute) return;
   const fType = form.getAttribute('data-tfi-form');
   if(!fType) return;
   e.preventDefault();

   if(fType === 'answer-question'){
    const qId = form.getAttribute('data-q-id');
    const inp = form.querySelector('[name="answerValue"]');
    const res = answerQuestion(project, qId, inp ? inp.value : '', 'kullanici');
    state.statusMessage = res.ok ? 'Yanıt kaydedildi.' : res.error;
    rerender();
    notify('answer-question', res);
    return;
   }

   if(fType === 'region-mark'){
    const labelEl = form.querySelector('[name="label"]');
    const partEl = form.querySelector('[name="targetPartId"]');
    const res = addRegionMark(project, {
     page: state.page,
     bbox: [0.15, 0.15, 0.25, 0.2],
     label: (labelEl && labelEl.value) || 'Kullanıcı bölgesi',
     targetPartId: partEl ? partEl.value : null
    });
    state.selectedEvidenceId = res.evidence.id;
    state.statusMessage = 'Kullanıcı bölgesi eklendi: ' + res.evidence.id;
    rerender();
    notify('add-region-mark', res);
    return;
   }

   if(fType === 'merge-parts'){
    const keepEl = form.querySelector('[name="keepPartId"]');
    const remEl = form.querySelector('[name="removePartId"]');
    const res = mergeParts(project, keepEl ? keepEl.value : '', remEl ? remEl.value : '');
    state.statusMessage = res.ok ? 'Tekrarlanan parça çift sayım olmadan birleştirildi.' : res.error;
    rerender();
    notify('merge-parts', res);
    return;
   }

   if(fType === 'pair-faces'){
    const pA = form.querySelector('[name="partAId"]');
    const fA = form.querySelector('[name="faceA"]');
    const pB = form.querySelector('[name="partBId"]');
    const fB = form.querySelector('[name="faceB"]');
    const res = pairFaces(project, pA ? pA.value : '', fA ? fA.value : '', pB ? pB.value : '', fB ? fB.value : '');
    state.statusMessage = res.ok ? 'İki parça yüzü eşleştirildi.' : res.error;
    rerender();
    notify('pair-faces', res);
   }
  }

  container.addEventListener('click', onClick);
  container.addEventListener('change', onChange);
  container.addEventListener('submit', onSubmit);
  rerender();

  return {
   rerender,
   getState: () => Object.assign({}, state),
   destroy: () => {
    container.removeEventListener('click', onClick);
    container.removeEventListener('change', onChange);
    container.removeEventListener('submit', onSubmit);
   }
  };
 }

 return {
  TEMPLATES,
  SOURCE_META,
  REVIEW_META,
  EVIDENCE_KIND_LABELS,
  JOINT_TYPES,
  SHELF_MOUNTS,
  FACES,
  escapeHtml,
  resolveInitialModel,
  ingestAiOutput,
  ingestDocumentOutput,
  ingestSources,
  recomputeDerived,
  evaluateCutListReadiness,
  canGenerateDefiniteCutList,
  buildUncertaintyQuestions,
  answerQuestion,
  deferQuestion,
  addRegionMark,
  mergeParts,
  pairFaces,
  registerConflict,
  detectAndListConflicts,
  resolveConflict,
  switchTemplate,
  renderEditor,
  bindEditor
 };
})();
