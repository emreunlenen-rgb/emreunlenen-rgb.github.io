window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 10: Proje Arşivi, Kütüphane, Kişisel Ders Dönüşümü ve Raporlar
// Klasik non-ESM tarayıcı betiği — window.TALAS.final.sozlesme.store üzerinde çalışır.
window.TALAS.final.arsiv = (function(){
 'use strict';

 const PACKAGE_FORMAT = 'talas.final.project.package';
 const LEGACY_PDF_KEY = 'talas.pdf.projeler.1';
 const WATERMARK_TEXT = 'EĞİTİM SENARYOSU — DOĞRULANMAMIŞ / MAKİNEYE HAZIR DEĞİLDİR';

 const SOURCE_BADGES = {
  belge: { code: 'belge', label: 'Belgeden', color: '#1b6b3a', bg: '#e8f6ee' },
  kullanici: { code: 'kullanici', label: 'Kullanıcı ölçümü', color: '#17598a', bg: '#e8f2fa' },
  hesap: { code: 'hesap', label: 'Hesaplanmış', color: '#5a3b8c', bg: '#f1ebfa' },
  varsayim: { code: 'varsayim', label: 'Varsayım', color: '#8a5300', bg: '#fff4e0' },
  bilinmiyor: { code: 'bilinmiyor', label: 'Bilinmiyor', color: '#9c2323', bg: '#fdecec' }
 };

 const REVIEW_LABELS = {
  onaylandi: 'Onaylandı',
  bekliyor: 'Onay bekliyor',
  gozden_gecir: 'Gözden geçir',
  reddedildi: 'Reddedildi'
 };

 const CSV_HEADERS = [
  'id',
  'name',
  'quantity',
  'material',
  'length_mm',
  'width_mm',
  'thickness_mm',
  'grain',
  'edges',
  'representative'
 ];

 let _idSeq = 0;

 function getSozlesme(){
  return window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
 }

 function deepClone(obj){
  return JSON.parse(JSON.stringify(obj));
 }

 function nowIso(){
  return new Date().toISOString();
 }

 function nextUniqueId(prefix){
  _idSeq += 1;
  return (prefix || 'prj') + '-' + Date.now().toString(36) + '-' + _idSeq.toString(36) + '-' + Math.random().toString(36).slice(2, 6);
 }

 function normTr(str){
  return String(str === null || str === undefined ? '' : str)
   .toLocaleLowerCase('tr-TR')
   .trim();
 }

 function escapeHtml(raw){
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/&/g, '&amp;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;')
   .replace(/'/g, '&#39;');
 }

 function isPlainObject(v){
  return !!v && typeof v === 'object' && !Array.isArray(v);
 }

 function resolveProjectFromStore(projectIdOrObj){
  const S = getSozlesme();
  if(!S) return null;
  if(isPlainObject(projectIdOrObj)) return deepClone(projectIdOrObj);
  if(typeof projectIdOrObj !== 'string' || !projectIdOrObj.trim()) return null;
  let found = S.store.get(projectIdOrObj);
  if(!found){
   S.store.loadAll();
   found = S.store.get(projectIdOrObj);
  }
  return found;
 }

 function countMeasurementSources(project){
  const counts = { belge: 0, kullanici: 0, hesap: 0, varsayim: 0, bilinmiyor: 0 };
  const ms = (project && project.measurements) || {};
  Object.keys(ms).forEach(k => {
   const m = ms[k];
   const src = m && Object.prototype.hasOwnProperty.call(counts, m.source) ? m.source : 'bilinmiyor';
   counts[src] += 1;
  });
  return counts;
 }

 // Kesin kesim listesi hazirlik ve egitim filigrani zorunlulugu degerlendirmesi
 function evaluateReadiness(project){
  const reasons = [];
  if(!project || typeof project !== 'object'){
   return { cutListReady: false, hasCriticalUncertainty: true, needsWatermark: true, reasons: ['Geçersiz proje verisi.'] };
  }

  const meta = project.meta || {};
  const explicitlyReady = meta.cutListReady === true;
  if(!explicitlyReady){
   reasons.push('Proje makineye hazır kesin kesim listesi olarak işaretlenmemiş (meta.cutListReady !== true).');
  }
  if(meta.unscaledPhoto === true){
   reasons.push('Ölçeksiz fotoğraf: referans ölçü olmadan mutlak mm üretilemez.');
  }
  if(project.sourceRef && project.sourceRef.demo === true){
   reasons.push('Eğitim / demo kaynaklı senaryo.');
  }

  const issues = Array.isArray(project.issues) ? project.issues : [];
  const criticalIssues = issues.filter(it => it && (it.severity === 'kritik' || it.severity === 'critical'));
  if(criticalIssues.length > 0){
   reasons.push(criticalIssues.length + ' adet kritik sorun/uyarı çözülmedi.');
  }

  const ms = isPlainObject(project.measurements) ? project.measurements : {};
  const unknownMeasurements = [];
  const unreviewedCritical = [];
  Object.keys(ms).forEach(k => {
   const m = ms[k];
   if(!m) return;
   if(m.source === 'bilinmiyor' || m.valueMm === null || m.valueMm === undefined){
    unknownMeasurements.push(m.label || k);
   }
   if(m.reviewState === 'reddedildi' || m.reviewState === 'gozden_gecir'){
    unreviewedCritical.push(m.label || k);
   }
  });
  if(unknownMeasurements.length > 0){
   reasons.push('Bilinmeyen veya eksik ölçüler var: ' + unknownMeasurements.slice(0, 4).join(', ') + (unknownMeasurements.length > 4 ? '…' : ''));
  }
  if(unreviewedCritical.length > 0){
   reasons.push('Gözden geçirilmesi gereken veya reddedilen ölçüler var.');
  }

  const parts = Array.isArray(project.parts) ? project.parts : [];
  const uncertainParts = parts.filter(p => {
   const sz = (p && p.netSizeMm) || {};
   return !p || p.representative === true || sz.length === null || sz.length === undefined || sz.width === null || sz.width === undefined || sz.thickness === null || sz.thickness === undefined;
  });
  if(uncertainParts.length > 0){
   reasons.push(uncertainParts.length + ' parça temsili veya eksik boyutlu.');
  }

  const joints = Array.isArray(project.joints) ? project.joints : [];
  const unknownJoints = joints.filter(j => j && j.type === 'bilinmiyor');
  if(unknownJoints.length > 0){
   reasons.push(unknownJoints.length + ' birleşim türü belirsiz.');
  }

  const hasCriticalUncertainty =
   meta.unscaledPhoto === true ||
   criticalIssues.length > 0 ||
   unknownMeasurements.length > 0 ||
   unreviewedCritical.length > 0 ||
   uncertainParts.length > 0 ||
   unknownJoints.length > 0;

  const needsWatermark = !explicitlyReady || hasCriticalUncertainty;

  return {
   cutListReady: explicitlyReady && !hasCriticalUncertainty,
   hasCriticalUncertainty,
   needsWatermark,
   watermarkText: needsWatermark ? WATERMARK_TEXT : null,
   criticalIssueCount: criticalIssues.length,
   unknownMeasurementCount: unknownMeasurements.length,
   uncertainPartCount: uncertainParts.length,
   reasons
  };
 }

 // ==========================================================================
 // 1. KİŞİSEL PROJE ARŞİVİ VE KÜTÜPHANE YÖNETİCİSİ
 // ==========================================================================

 // Projeyi orijinaline dokunmadan yeni benzersiz kimlik ve revizyon 1 ile derin kopyalar
 function cloneProject(projectId, newTitle, opts){
  const S = getSozlesme();
  if(!S) return { ok: false, error: 'sozlesme modülü yüklü değil.' };

  const orig = resolveProjectFromStore(projectId);
  if(!orig){
   return { ok: false, error: 'Kopyalanacak proje bulunamadı: ' + String(projectId || '') };
  }

  const options = opts || {};
  const cloned = deepClone(orig);
  const ts = nowIso();
  const cleanTitle = (typeof newTitle === 'string' && newTitle.trim())
   ? S.sanitizeUntrustedText(newTitle)
   : (orig.title + ' (Kopya)');

  let newId = nextUniqueId('prj');
  while(newId === orig.id || S.store.get(newId)){
   newId = nextUniqueId('prj');
  }

  cloned.id = newId;
  cloned.schemaVersion = S.SCHEMA_VERSION;
  cloned.revision = 1;
  cloned.title = cleanTitle;
  cloned.isTrial = options.isTrial === true;
  cloned.favorite = options.preserveFavorite === true ? !!orig.favorite : false;
  cloned.history = [];
  cloned.meta = Object.assign({}, cloned.meta || {}, {
   createdAt: ts,
   updatedAt: ts,
   clonedFromId: orig.id,
   clonedFromRevision: orig.revision || 1
  });

  if(options.saveToStore === false){
   cloned.history = [{
    revision: 1,
    at: ts,
    summary: 'Projeden kopyalandı: ' + orig.title,
    actor: options.actor || 'kullanici'
   }];
   return { ok: true, project: cloned, originalId: orig.id, quotaExceeded: false };
  }

  const saveRes = S.store.save(cloned, 'Projeden kopyalandı: ' + orig.title, options.actor || 'kullanici');
  const quotaFallback = saveRes.quotaExceeded ? handleStorageQuotaExceeded(saveRes, saveRes.project || cloned) : null;
  return {
   ok: saveRes.ok,
   project: saveRes.project || cloned,
   originalId: orig.id,
   quotaExceeded: !!saveRes.quotaExceeded,
   quotaFallback,
   error: saveRes.error || null
  };
 }

 // Kayitli revizyonu, olculeri, kaynaklari, onaylari ve gecmisi eksiksiz yeniden acar
 function reopenProject(projectId){
  const S = getSozlesme();
  if(!S) return { ok: false, error: 'sozlesme modülü yüklü değil.', project: null };

  const project = resolveProjectFromStore(projectId);
  if(!project){
   return { ok: false, error: 'Arşivde proje bulunamadı: ' + String(projectId || ''), project: null };
  }

  const sources = countMeasurementSources(project);
  const readiness = evaluateReadiness(project);
  return {
   ok: true,
   project,
   revision: project.revision || 1,
   measurementCount: Object.keys(project.measurements || {}).length,
   sources,
   approvals: deepClone(project.approvals || []),
   approvalCount: (project.approvals || []).length,
   history: deepClone(project.history || []),
   historyCount: (project.history || []).length,
   readiness
  };
 }

 // Favori durumunu degistirir ve depoda gunceller
 function toggleFavorite(projectId){
  const S = getSozlesme();
  if(!S) return { ok: false, error: 'sozlesme modülü yüklü değil.' };

  const project = resolveProjectFromStore(projectId);
  if(!project){
   return { ok: false, error: 'Proje bulunamadı: ' + String(projectId || '') };
  }

  project.favorite = !project.favorite;
  const msg = project.favorite ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı';
  const saveRes = S.store.save(project, msg, 'kullanici');
  const quotaFallback = saveRes.quotaExceeded ? handleStorageQuotaExceeded(saveRes, saveRes.project || project) : null;
  return {
   ok: saveRes.ok,
   favorite: !!project.favorite,
   project: saveRes.project || project,
   quotaExceeded: !!saveRes.quotaExceeded,
   quotaFallback,
   error: saveRes.error || null
  };
 }

 // Arsivde metin ve filtre (templateId, favorite, mode, hasIssues) bazli arama
 function searchArchive(query, filters){
  const S = getSozlesme();
  const f = filters || {};
  const list = Array.isArray(f.projects)
   ? f.projects.map(deepClone)
   : (S ? S.store.list({ includeTrials: !!f.includeTrials }) : []);

  const q = normTr(query || '');

  const filtered = list.filter(p => {
   if(!p) return false;

   if(f.templateId !== undefined && f.templateId !== null && f.templateId !== '' && f.templateId !== 'hepsi' && f.templateId !== 'all'){
    if(Array.isArray(f.templateId)){
     if(!f.templateId.includes(p.templateId)) return false;
    }else if(p.templateId !== f.templateId){
     return false;
    }
   }

   if(typeof f.favorite === 'boolean'){
    if(!!p.favorite !== f.favorite) return false;
   }

   if(f.mode !== undefined && f.mode !== null && f.mode !== '' && f.mode !== 'hepsi' && f.mode !== 'all'){
    if(p.mode !== f.mode) return false;
   }

   if(typeof f.hasIssues === 'boolean'){
    const projHasIssues = Array.isArray(p.issues) && p.issues.length > 0;
    if(projHasIssues !== f.hasIssues) return false;
   }

   if(q){
    const haystackParts = [
     p.id,
     p.title,
     p.templateId,
     p.mode,
     p.sourceRef && p.sourceRef.fileName,
     p.sourceRef && p.sourceRef.note
    ];
    if(Array.isArray(p.parts)){
     p.parts.forEach(pt => {
      if(pt){
       haystackParts.push(pt.id, pt.name, pt.material);
      }
     });
    }
    if(isPlainObject(p.measurements)){
     Object.keys(p.measurements).forEach(k => {
      const m = p.measurements[k];
      if(m) haystackParts.push(m.id, m.label, m.source);
     });
    }
    if(Array.isArray(p.assumptions)){
     p.assumptions.forEach(a => { if(a && a.text) haystackParts.push(a.text); });
    }
    const haystack = normTr(haystackParts.filter(Boolean).join(' '));
    if(!haystack.includes(q)) return false;
   }

   return true;
  });

  if(f.favoritesFirst){
   filtered.sort((a, b) => {
    if(!!a.favorite !== !!b.favorite) return a.favorite ? -1 : 1;
    return String((b.meta && b.meta.updatedAt) || '').localeCompare(String((a.meta && a.meta.updatedAt) || ''));
   });
  }

  return filtered;
 }

 // Proje history[] kayitlari uzerinden revizyon fark ve gecmis ozetini cikarir
 function getRevisionDiff(projectOrId){
  const p = resolveProjectFromStore(projectOrId);
  if(!p){
   return {
    ok: false,
    error: 'Proje bulunamadı.',
    totalEntries: 0,
    transitions: [],
    actors: [],
    summaryText: 'Geçmiş bulunamadı.'
   };
  }

  const rawHistory = Array.isArray(p.history) ? p.history.slice() : [];
  const actorCounts = {};
  const transitions = rawHistory.map((entry, idx) => {
   const prev = idx > 0 ? rawHistory[idx - 1] : null;
   const actor = (entry && entry.actor) || 'sistem';
   actorCounts[actor] = (actorCounts[actor] || 0) + 1;
   const fromRev = prev ? (prev.revision || idx) : 0;
   const toRev = (entry && entry.revision) || (idx + 1);
   return {
    index: idx,
    fromRevision: fromRev,
    toRevision: toRev,
    revisionDelta: toRev - fromRev,
    at: (entry && entry.at) || null,
    summary: (entry && entry.summary) || 'Revizyon kaydı',
    actor
   };
  });

  const actors = Object.keys(actorCounts);
  const firstEntry = transitions.length > 0 ? transitions[0] : null;
  const latestChange = transitions.length > 0 ? transitions[transitions.length - 1] : null;
  const firstRev = firstEntry ? firstEntry.toRevision : (p.revision || 1);
  const currentRev = p.revision || (latestChange ? latestChange.toRevision : 1);

  const summaryText = transitions.length === 0
   ? 'Henüz revizyon geçmişi kaydı yok (Revizyon ' + currentRev + ').'
   : 'Revizyon ' + firstRev + ' → ' + currentRev + ' (' + transitions.length + ' kayıt, aktörler: ' + actors.join(', ') + '). Son değişiklik: ' + latestChange.summary;

  return {
   ok: true,
   projectId: p.id,
   title: p.title,
   firstRevision: firstRev,
   currentRevision: currentRev,
   totalEntries: transitions.length,
   firstAt: firstEntry ? firstEntry.at : (p.meta && p.meta.createdAt) || null,
   lastAt: latestChange ? latestChange.at : (p.meta && p.meta.updatedAt) || null,
   actors,
   actorCounts,
   transitions,
   latestChange,
   approvalCount: Array.isArray(p.approvals) ? p.approvals.length : 0,
   summaryText
  };
 }

 // Kisisel/ice aktarilmis proje kilavuzunu 3 adimli kisisel mikro derse donusturur
 function convertGuideToPersonalLesson(projectOrId){
  const S = getSozlesme();
  const p = resolveProjectFromStore(projectOrId);
  if(!p){
   return { ok: false, error: 'Derse dönüştürülecek proje bulunamadı.' };
  }

  const fmt = S ? S.fmtNum : (v => (v === null || v === undefined ? 'Bilinmiyor' : String(v)));
  const readiness = evaluateReadiness(p);
  const parts = Array.isArray(p.parts) ? p.parts : [];

  // Referans parca secimi: once boyutu bilinen temsili olmayan parca, yoksa ilk parca
  const knownPart = parts.find(pt =>
   pt && !pt.representative && pt.netSizeMm &&
   pt.netSizeMm.length !== null && pt.netSizeMm.width !== null && pt.netSizeMm.thickness !== null
  );
  const picked = knownPart || parts[0] || null;
  const referencePart = picked ? {
   id: picked.id,
   name: picked.name,
   quantity: picked.quantity || 1,
   material: picked.material || 'belirsiz',
   netSizeMm: {
    length: picked.netSizeMm ? picked.netSizeMm.length : null,
    width: picked.netSizeMm ? picked.netSizeMm.width : null,
    thickness: picked.netSizeMm ? picked.netSizeMm.thickness : null
   },
   grain: picked.grain || 'boyuna',
   edges: Array.isArray(picked.edges) ? picked.edges.slice() : [],
   representative: !!picked.representative
  } : {
   id: 'REF-01',
   name: 'Genel Gövde Referansı',
   quantity: 1,
   material: 'belirsiz',
   netSizeMm: { length: null, width: null, thickness: null },
   grain: 'boyuna',
   edges: [],
   representative: true
  };

  const ms = isPlainObject(p.measurements) ? Object.values(p.measurements) : [];
  const unknownList = ms.filter(m => m && (m.source === 'bilinmiyor' || m.valueMm === null));
  const assumptionList = ms.filter(m => m && m.source === 'varsayim');
  const verifiedList = ms.filter(m => m && (m.source === 'belge' || m.source === 'kullanici' || m.source === 'hesap') && m.valueMm !== null);

  const ops = Array.isArray(p.operations) ? p.operations : [];
  const joints = Array.isArray(p.joints) ? p.joints : [];
  const refDimsKnown =
   referencePart.netSizeMm.length !== null &&
   referencePart.netSizeMm.width !== null &&
   referencePart.netSizeMm.thickness !== null;

  const refDimText = refDimsKnown
   ? (fmt(referencePart.netSizeMm.length) + ' × ' + fmt(referencePart.netSizeMm.width) + ' × ' + fmt(referencePart.netSizeMm.thickness) + ' mm')
   : 'Ölçü doğrulanmadı (kesim öncesi yerinde ölçüm zorunlu)';

  const step1 = {
   id: 'step-1',
   order: 1,
   phase: 'olcu_ve_kaynak_dogrulama',
   title: '1. Ölçü, Kaynak Etiketi ve Referans Kenar Doğrulama',
   instruction: unknownList.length > 0
    ? ('Projede ' + unknownList.length + ' adet bilinmeyen ölçü var (' + unknownList.slice(0, 3).map(m => m.label).join(', ') + '). Kesime geçmeden önce her ölçüyü gerçek kumpas/metre ile doğrulayıp kullanıcı ölçümü olarak işaretle.')
    : ('Toplam ' + ms.length + ' ölçünün kaynaklarını (' + verifiedList.length + ' belge/kullanıcı/hesap, ' + assumptionList.length + ' varsayım) kontrol et; ' + referencePart.name + ' üzerinde 0 referans kenarını işaretle.'),
   checkQuestion: 'Hangi ölçüler belge veya kullanıcı ölçümü, hangileri varsayım ya da bilinmiyor?',
   focusMeasurementIds: ms.slice(0, 5).map(m => m.id)
  };

  const step2 = {
   id: 'step-2',
   order: 2,
   phase: 'referans_parca_ve_islem_hazirligi',
   title: '2. Referans Parça Hazırlığı ve Birleşim Uygulaması',
   instruction: refDimsKnown
    ? ('Referans parça "' + referencePart.name + '" (' + referencePart.id + ', ' + refDimText + ', ' + referencePart.quantity + ' adet, lif yönü: ' + referencePart.grain + ') için testere izini (kerf) fire tarafında bırakarak kesim/delik hazırlığını uygula.' + (ops.length > 0 ? ' Öne çıkan işlem: ' + ops[0].title + '.' : ''))
    : ('Referans parça "' + referencePart.name + '" henüz kesin ölçülere sahip değil (' + refDimText + '). Önce referans ölçüyü kilitle, ardından birleşim tipini (' + (joints[0] ? joints[0].type : 'belirlenecek') + ') doğrula.'),
   checkQuestion: 'Referans parçada lif yönü, kenar bandı ve birleşim ekseni aynı referans yüzden mi işaretlendi?',
   targetPartId: referencePart.id,
   operationTitles: ops.slice(0, 3).map(o => o.title)
  };

  const step3 = {
   id: 'step-3',
   order: 3,
   phase: 'kuru_prova_ve_kalite_kontrol',
   title: '3. Kuru Prova, Gönye / Çapraz Kontrolü ve Güvenlik',
   instruction: 'Tutkal veya kalıcı bağlantı öncesinde kuru prova yap. Dış çaprazların eşitliğini (AC = BD), 90° köşe gönyesini ve yüzey düzlemselliğini kontrol et. Koruyucu ekipman (gözlük, toz maskesi) ve gerekiyorsa duvara sabitleme adımını doğrula.',
   checkQuestion: 'Kuru provada birleşim omuzları tam kapandı mı ve AC = BD çapraz farkı tolerans içinde mi?',
   safetyNote: readiness.needsWatermark ? WATERMARK_TEXT : 'Gerçek üretim öncesi malzeme kalınlığını ve donanım teknik çizimini tekrar doğrula.'
  };

  const successCriteria = [
   'Tüm kritik ölçülerin kaynağı (belge / kullanici / hesap / varsayim) incelendi ve bilinmeyen ölçü bırakılmadı.',
   'Referans parça (' + referencePart.id + ' · ' + referencePart.name + ') net boyutları ve lif yönü doğrulandı.',
   'Kuru provada köşe gönyesi (90°) ve çapraz eşitliği (AC = BD) doğrulandı; güvenlik ve varsayım notları onaylandı.'
  ];

  const cleanSlug = String(p.id || 'proje').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 36);

  return {
   lessonId: 'ders-' + cleanSlug + '-r' + (p.revision || 1),
   title: 'Kişisel Mikro Ders · ' + p.title,
   fromProjectId: p.id,
   fromRevision: p.revision || 1,
   templateId: p.templateId || 'serbest',
   mode: p.mode || 'sifirdan_uretim',
   createdAt: nowIso(),
   referencePart,
   steps: [step1, step2, step3],
   successCriteria,
   requiresVerification: readiness.needsWatermark,
   warnings: readiness.reasons.slice()
  };
 }

 // ==========================================================================
 // 2. DIŞA AKTARIM, İÇE AKTARIM, CSV, YAZDIRILABİLİR İŞ FÖYÜ VE KOTA YÖNETİMİ
 // ==========================================================================

 // Paylasim paketinde kullanici gorsel data URL'lerini varsayilan olarak temizler
 function stripImageDataUrls(obj){
  let strippedCount = 0;

  function isImageDataUrl(val){
   return typeof val === 'string' && /^\s*data:image\//i.test(val);
  }

  function isImageKey(key){
   return /^(imageDataUrl|thumbnailDataUrl|previewDataUrl|rawImageDataUrl|originalImageDataUrl)$/i.test(key);
  }

  function walk(node){
   if(!node || typeof node !== 'object') return;
   if(Array.isArray(node)){
    for(let i = 0; i < node.length; i++){
     if(isImageDataUrl(node[i])){
      node[i] = null;
      strippedCount += 1;
     }else{
      walk(node[i]);
     }
    }
    return;
   }
   Object.keys(node).forEach(k => {
    const val = node[k];
    if(isImageKey(k) || isImageDataUrl(val)){
     if(val !== null && val !== undefined && val !== ''){
      strippedCount += 1;
     }
     delete node[k];
    }else if(val && typeof val === 'object'){
     walk(val);
    }
   });
  }

  walk(obj);
  return strippedCount;
 }

 // Proje JSON disari aktarimi (varsayilan: gorsel data URL'leri temizlenir ve imagesStripped: true!)
 function exportProjectJson(project, opts){
  const S = getSozlesme();
  const options = opts || {};
  const target = resolveProjectFromStore(project);
  if(!target){
   return { ok: false, error: 'Dışa aktarılacak geçerli proje bulunamadı.', imagesStripped: true, json: '' };
  }

  const includeOriginalImages = options.includeOriginalImages === true;
  const cloned = deepClone(target);
  let strippedImageCount = 0;

  if(!includeOriginalImages){
   strippedImageCount = stripImageDataUrls(cloned);
   cloned.meta = Object.assign({}, cloned.meta || {}, { imagesStripped: true });
  }

  const payload = {
   format: PACKAGE_FORMAT,
   schemaVersion: S ? S.SCHEMA_VERSION : (cloned.schemaVersion || '2.0.0'),
   exportedAt: nowIso(),
   imagesStripped: !includeOriginalImages,
   strippedImageCount,
   project: cloned
  };

  const json = JSON.stringify(payload, null, options.compact ? 0 : 2);
  const slug = String(cloned.id || 'proje').replace(/[^a-zA-Z0-9_-]+/g, '-');
  return {
   ok: true,
   format: PACKAGE_FORMAT,
   imagesStripped: !includeOriginalImages,
   strippedImageCount,
   fileName: 'talas-' + slug + '-r' + (cloned.revision || 1) + '.json',
   byteSize: json.length,
   payload,
   json
  };
 }

 // Bozuk JSON'u cokmeden reddeder; v2 paketi ve eski talas.pdf.projeler.1 bicimini kayipsiz iceri alir
 function importProjectJson(rawText, opts){
  const S = getSozlesme();
  if(!S){
   return { ok: false, error: 'sozlesme modülü yüklü değil.' };
  }

  try{
   let text = rawText;
   if(typeof text !== 'string'){
    return { ok: false, error: 'JSON metni bekleniyordu; geçersiz veri türü alındı.' };
   }
   text = text.trim();
   if(!text){
    return { ok: false, error: 'Boş JSON içeriği içe aktarılamaz.' };
   }

   let parsed;
   try{
    parsed = JSON.parse(text);
   }catch(parseErr){
    return {
     ok: false,
     error: 'Bozuk JSON biçimi: ' + (parseErr && parseErr.message ? parseErr.message : 'Sözdizimi hatası')
    };
   }

   if(!isPlainObject(parsed)){
    return { ok: false, error: 'JSON kök elemanı geçerli bir nesne olmalıdır.' };
   }

   const warnings = [];
   let format = 'v2_direct';
   let migratedFromLegacy = false;
   let imagesStripped = !!parsed.imagesStripped;
   let candidate = parsed;

   // 1) Sarmalanmis TALAŞ Final paylasim paketi
   if(parsed.format === PACKAGE_FORMAT || (isPlainObject(parsed.project) && !parsed.model)){
    if(!isPlainObject(parsed.project)){
     return { ok: false, error: 'Paket içindeki project nesnesi eksik veya geçersiz.' };
    }
    format = PACKAGE_FORMAT;
    candidate = parsed.project;
   }

   // 2) Eski talas.pdf.projeler.1 bicimi tespiti
   const isLegacyPdf =
    isPlainObject(candidate.model) &&
    !isPlainObject(candidate.measurements) &&
    (!!candidate.projectId || candidate.schemaVersion === 1 || candidate.schemaVersion === '1');

   if(isLegacyPdf){
    format = LEGACY_PDF_KEY;
    migratedFromLegacy = true;

    const legacyCopy = deepClone(candidate);
    if(!legacyCopy.projectId){
     legacyCopy.projectId = nextUniqueId('leg');
    }
    // sozlesme.migrateProjectSchema yalniz !raw.schemaVersion iken fromLegacyPdfProject cagirir;
    // pdf/proje_kayit.js ise schemaVersion: 1 yazar — bu uyumu kayipsiz kopruluyoruz.
    delete legacyCopy.schemaVersion;

    const migrated = S.migrateProjectSchema(legacyCopy);
    if(!migrated){
     return { ok: false, error: 'Eski talas.pdf.projeler.1 projesi dönüştürülemedi.' };
    }

    // Eski format meta ve onaylarini kayipsiz aktar
    migrated.title = S.sanitizeUntrustedText(migrated.title || candidate.title || 'Dönüştürülen PDF Projesi');
    if(candidate.createdAt) migrated.meta.createdAt = candidate.createdAt;
    if(candidate.updatedAt) migrated.meta.legacyUpdatedAt = candidate.updatedAt;
    if(candidate.workerCount) migrated.meta.workerCount = candidate.workerCount;
    if(candidate.provaState) migrated.meta.legacyProvaState = deepClone(candidate.provaState);
    if(Array.isArray(candidate.stopwatchLogs) && candidate.stopwatchLogs.length > 0){
     migrated.meta.legacyStopwatchLogs = deepClone(candidate.stopwatchLogs);
    }
    if(candidate.doc){
     migrated.meta.legacyDoc = {
      id: candidate.doc.id || null,
      sourceKind: candidate.doc.sourceKind || null,
      verifiedScale: !!candidate.doc.verifiedScale,
      pageCount: Array.isArray(candidate.doc.pages) ? candidate.doc.pages.length : 0
     };
    }

    // Onaylanmis eski olculer icin approvals[] kayitlarini da olustur
    const oldMs = (candidate.model && candidate.model.measurements) || {};
    Object.keys(oldMs).forEach(k => {
     const om = oldMs[k];
     const nm = migrated.measurements && migrated.measurements[k];
     if(om && om.approved && nm){
      nm.reviewState = 'onaylandi';
      migrated.approvals.push({
       targetType: 'measurement',
       targetId: k,
       sourceAtApproval: nm.source,
       valueMm: nm.valueMm,
       at: candidate.updatedAt || nowIso(),
       actor: 'eski_kayit_aktarimi'
      });
     }
    });

    const saveOpt = opts && opts.saveToStore === true;
    let savedResult = null;
    if(saveOpt){
     savedResult = S.store.save(migrated, 'Eski PDF kaydından içe aktarıldı', 'sistem');
    }

    return {
     ok: true,
     project: (savedResult && savedResult.project) || migrated,
     format,
     migratedFromLegacy: true,
     imagesStripped: false,
     warnings
    };
   }

   // 3) Guncel v2 proje dogrulamasi
   const hasMinimumIdentity = typeof candidate.title === 'string' || typeof candidate.id === 'string';
   const hasKnownFields =
    candidate.schemaVersion !== undefined ||
    candidate.measurements !== undefined ||
    candidate.parts !== undefined ||
    candidate.templateId !== undefined;

   if(!hasMinimumIdentity || !hasKnownFields){
    return { ok: false, error: 'Geçerli bir TALAŞ proje şeması bulunamadı.' };
   }
   if(candidate.measurements !== undefined && !isPlainObject(candidate.measurements)){
    return { ok: false, error: 'Ölçü (measurements) alanı nesne olmalıdır.' };
   }
   if(candidate.parts !== undefined && !Array.isArray(candidate.parts)){
    return { ok: false, error: 'Parça (parts) alanı dizi olmalıdır.' };
   }
   if(candidate.approvals !== undefined && !Array.isArray(candidate.approvals)){
    return { ok: false, error: 'Onay (approvals) alanı dizi olmalıdır.' };
   }
   if(candidate.history !== undefined && !Array.isArray(candidate.history)){
    return { ok: false, error: 'Geçmiş (history) alanı dizi olmalıdır.' };
   }

   // Evidence imageDataUrl alanlarini (varsa) migrate sonrasi koruyabilmek icin yedekle
   const evidenceImages = {};
   if(Array.isArray(candidate.evidence)){
    candidate.evidence.forEach((ev, idx) => {
     if(ev && typeof ev.imageDataUrl === 'string'){
      evidenceImages[ev.id || ('idx-' + idx)] = ev.imageDataUrl;
     }
    });
   }

   const migratedV2 = S.migrateProjectSchema(deepClone(candidate));
   if(!migratedV2){
    return { ok: false, error: 'Proje şeması doğrulanamadı.' };
   }

   // Olcu kaynaklarini ve reviewState alanlarini koruyarak normalize et
   const normalizedMs = {};
   const rawMs = candidate.measurements || {};
   Object.keys(rawMs).forEach(k => {
    const rm = rawMs[k];
    if(!isPlainObject(rm)) return;
    const cm = S.createMeasurement(Object.assign({}, rm, { id: rm.id || k }));
    // createMeasurement varsayilan reviewState'i korur; kaynak ve onay durumunu dogrula
    if(S.REVIEW_STATES.includes(rm.reviewState)){
     cm.reviewState = rm.reviewState;
    }
    if(rm.valueMm !== null && rm.valueMm !== undefined && S.SOURCES.includes(rm.source)){
     cm.source = rm.source;
    }
    normalizedMs[k] = cm;
   });
   migratedV2.measurements = normalizedMs;

   // Evidence gorselleri varsa (includeOriginalImages:true ile gelen paket) koru
   if(Array.isArray(migratedV2.evidence)){
    migratedV2.evidence.forEach((ev, idx) => {
     const img = evidenceImages[ev.id] || evidenceImages['idx-' + idx];
     if(img) ev.imageDataUrl = img;
    });
   }

   // Metin guvenligi
   migratedV2.title = S.sanitizeUntrustedText(migratedV2.title);
   if(migratedV2.sourceRef){
    if(typeof migratedV2.sourceRef.fileName === 'string'){
     migratedV2.sourceRef.fileName = S.sanitizeUntrustedText(migratedV2.sourceRef.fileName);
    }
    if(typeof migratedV2.sourceRef.note === 'string'){
     migratedV2.sourceRef.note = S.sanitizeUntrustedText(migratedV2.sourceRef.note);
    }
   }

   if(imagesStripped){
    warnings.push('Bu paylaşım paketinde orijinal kullanıcı görselleri gizlilik için çıkarılmıştır.');
   }

   let savedResult = null;
   if(opts && opts.saveToStore === true){
    savedResult = S.store.save(migratedV2, 'JSON paketinden içe aktarıldı', 'kullanici');
   }

   return {
    ok: true,
    project: (savedResult && savedResult.project) || migratedV2,
    format,
    migratedFromLegacy,
    imagesStripped,
    warnings
   };
  }catch(err){
   return {
    ok: false,
    error: 'İçe aktarma sırasında hata oluştu: ' + (err && err.message ? err.message : String(err))
   };
  }
 }

 function csvEscape(value){
  const s = value === null || value === undefined ? '' : String(value);
  if(/[",\n\r]/.test(s)){
   return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
 }

 // Temiz UTF-8 CSV parca listesi
 // Baslik: id,name,quantity,material,length_mm,width_mm,thickness_mm,grain,edges,representative
 function exportCsv(project, opts){
  const target = resolveProjectFromStore(project);
  const parts = (target && Array.isArray(target.parts)) ? target.parts : [];
  const rows = [CSV_HEADERS];

  parts.forEach(p => {
   if(!p) return;
   const sz = p.netSizeMm || {};
   rows.push([
    p.id || '',
    p.name || '',
    p.quantity !== null && p.quantity !== undefined ? p.quantity : 1,
    p.material || 'belirsiz',
    sz.length === null || sz.length === undefined ? 'Bilinmiyor' : sz.length,
    sz.width === null || sz.width === undefined ? 'Bilinmiyor' : sz.width,
    sz.thickness === null || sz.thickness === undefined ? 'Bilinmiyor' : sz.thickness,
    p.grain || 'boyuna',
    Array.isArray(p.edges) ? p.edges.join('|') : '',
    p.representative ? 'true' : 'false'
   ]);
  });

  const csvBody = rows.map(r => r.map(csvEscape).join(',')).join('\n');
  return (opts && opts.bom === true) ? ('\uFEFF' + csvBody) : csvBody;
 }

 // Zaman ozeti yardimcisi (project.timeline, opts.timeline veya operations[] uzerinden)
 function buildTimeSummary(project, opts){
  const tl = (opts && opts.timeline) || (project && project.timeline) || null;
  if(tl && (tl.tipik || tl.elapsedMin !== undefined || tl.laborMin !== undefined)){
   const tip = tl.tipik || tl;
   return {
    available: true,
    hasMissing: !!tip.hasMissingDurations,
    elapsedMin: tip.elapsedMin !== undefined ? tip.elapsedMin : null,
    laborMin: tip.laborMin !== undefined ? tip.laborMin : (tip.iscilikKisiDk !== undefined ? tip.iscilikKisiDk : null),
    passiveWaitMin: tip.passiveWaitMin !== undefined ? tip.passiveWaitMin : null,
    iyimserMin: tl.iyimser ? tl.iyimser.elapsedMin : null,
    temkinliMin: tl.temkinli ? tl.temkinli.elapsedMin : null,
    actualCount: Array.isArray(tl.actualLogs) ? tl.actualLogs.length : 0
   };
  }

  // Zaman motoru yukluyse canli hesapla (proje mutasyonu yapmadan)
  if(window.TALAS && window.TALAS.final && window.TALAS.final.zaman && typeof window.TALAS.final.zaman.simulateProject === 'function'){
   try{
    const sim = window.TALAS.final.zaman.simulateProject(deepClone(project));
    if(sim && sim.tipik){
     return {
      available: true,
      hasMissing: !!sim.hasMissingDurations,
      elapsedMin: sim.tipik.elapsedMin,
      laborMin: sim.tipik.laborMin,
      passiveWaitMin: sim.tipik.passiveWaitMin,
      iyimserMin: sim.iyimser ? sim.iyimser.elapsedMin : null,
      temkinliMin: sim.temkinli ? sim.temkinli.elapsedMin : null,
      actualCount: 0
     };
    }
   }catch(_){}
  }

  // Yedek ozet: operations[] alanindan durustce topla (eksik sureleri 0 sayma!)
  const ops = (project && Array.isArray(project.operations)) ? project.operations : [];
  if(ops.length === 0){
   return { available: false, hasMissing: true, elapsedMin: null, laborMin: null, passiveWaitMin: null, actualCount: 0 };
  }
  let labor = 0;
  let passive = 0;
  let missing = false;
  ops.forEach(op => {
   const s = op.setupMin;
   const a = op.activeMin;
   const pa = op.passiveMin;
   if(s === null && a === null && pa === null){
    missing = true;
   }else{
    labor += (Number(s) || 0) + (Number(a) || 0);
    passive += (Number(pa) || 0);
   }
  });
  return {
   available: true,
   hasMissing: missing,
   elapsedMin: missing ? null : (labor + passive),
   laborMin: labor,
   passiveWaitMin: passive,
   iyimserMin: null,
   temkinliMin: null,
   actualCount: 0
  };
 }

 // Butce ozeti yardimcisi (project.costs, opts.budget veya kesim modulu uzerinden — eksik fiyat ASLA 0 sayilmaz)
 function buildBudgetSummary(project, opts){
  const b = (opts && (opts.budget || opts.costs)) || (project && project.costs) || null;
  if(b){
   const diy = b.diyCost || b;
   const ready = b.readyAssemblyCost || null;
   const missingCount = Array.isArray(b.missingPriceItems)
    ? b.missingPriceItems.length
    : (Array.isArray(diy.missingPriceItems) ? diy.missingPriceItems.length : 0);
   return {
    available: true,
    isComplete: b.isComplete !== undefined ? !!b.isComplete : (missingCount === 0 && diy.totalTry !== null && diy.totalTry !== undefined),
    diyTotalTry: diy.totalTry !== undefined ? diy.totalTry : null,
    diyKnownSubtotalTry: diy.knownSubtotalTry !== undefined ? diy.knownSubtotalTry : null,
    readyTotalTry: ready && ready.totalTry !== undefined ? ready.totalTry : null,
    outsourcedTry: diy.breakdown && diy.breakdown.outsourcedServicesTry !== undefined ? diy.breakdown.outsourcedServicesTry : null,
    missingPriceCount: missingCount
   };
  }

  if(window.TALAS && window.TALAS.final && window.TALAS.final.kesim && typeof window.TALAS.final.kesim.calculateBudget === 'function'){
   try{
    const calc = window.TALAS.final.kesim.calculateBudget(deepClone(project), { syncFromMaliyet: false });
    if(calc){
     return {
      available: true,
      isComplete: !!calc.isComplete,
      diyTotalTry: calc.diyCost ? calc.diyCost.totalTry : null,
      diyKnownSubtotalTry: calc.diyCost ? calc.diyCost.knownSubtotalTry : null,
      readyTotalTry: calc.readyAssemblyCost ? calc.readyAssemblyCost.totalTry : null,
      outsourcedTry: calc.diyCost && calc.diyCost.breakdown ? calc.diyCost.breakdown.outsourcedServicesTry : null,
      missingPriceCount: Array.isArray(calc.missingPriceItems) ? calc.missingPriceItems.length : 0
     };
    }
   }catch(_){}
  }

  return {
   available: false,
   isComplete: false,
   diyTotalTry: null,
   diyKnownSubtotalTry: null,
   readyTotalTry: null,
   outsourcedTry: null,
   missingPriceCount: 0
  };
 }

 function formatTry(v){
  if(v === null || v === undefined || !Number.isFinite(Number(v))) return 'Fiyat girilmedi';
  return Number(v).toFixed(2).replace('.', ',') + ' ₺';
 }

 function formatMin(v){
  if(v === null || v === undefined || !Number.isFinite(Number(v))) return 'Bilinmiyor';
  return Math.round(Number(v)) + ' dk';
 }

 // Yazdirilabilir HTML/PDF Is Foyu (Kaynak rozetleri, varsayimlar, sure & butce, zorunlu Egitim Filigrani)
 function renderPrintableWorkSheet(project, opts){
  const S = getSozlesme();
  const target = resolveProjectFromStore(project);
  if(!target){
   return '<!DOCTYPE html><html lang="tr"><body><p>Geçerli proje bulunamadı.</p></body></html>';
  }

  const options = opts || {};
  const fmt = S ? S.fmtNum : (v => (v === null || v === undefined ? 'Bilinmiyor' : String(v)));
  const readiness = evaluateReadiness(target);
  const timeSummary = buildTimeSummary(target, options);
  const budgetSummary = buildBudgetSummary(target, options);
  const diff = getRevisionDiff(target);

  // Olcu tablosu (tum kaynak rozetleriyle)
  const measurements = isPlainObject(target.measurements) ? Object.values(target.measurements) : [];
  const mRowsHtml = measurements.length === 0
   ? '<tr><td colspan="5">Kayıtlı ölçü bulunmuyor.</td></tr>'
   : measurements.map(m => {
    const srcKey = (m && SOURCE_BADGES[m.source]) ? m.source : 'bilinmiyor';
    const badge = SOURCE_BADGES[srcKey];
    const valStr = (m.valueMm === null || m.valueMm === undefined)
     ? 'Bilinmiyor'
     : (fmt(m.valueMm) + ' ' + escapeHtml(m.originalUnit || 'mm'));
    const revLabel = REVIEW_LABELS[m.reviewState] || 'Onay bekliyor';
    const formulaStr = m.formula ? '<code>' + escapeHtml(m.formula) + '</code>' : '—';
    return '<tr>' +
     '<td><strong>' + escapeHtml(m.label || m.id) + '</strong> <small class="muted">(' + escapeHtml(m.id) + ')</small></td>' +
     '<td>' + escapeHtml(valStr) + '</td>' +
     '<td><span class="source-badge source-' + srcKey + '" data-source="' + srcKey + '" style="color:' + badge.color + ';background:' + badge.bg + ';">' + srcKey + ' · ' + escapeHtml(badge.label) + '</span></td>' +
     '<td>' + escapeHtml(revLabel) + '</td>' +
     '<td>' + formulaStr + '</td>' +
    '</tr>';
   }).join('');

  // Parca tablosu
  const parts = Array.isArray(target.parts) ? target.parts : [];
  const pRowsHtml = parts.length === 0
   ? '<tr><td colspan="8">Kayıtlı parça bulunmuyor.</td></tr>'
   : parts.map(p => {
    const sz = p.netSizeMm || {};
    const edgesStr = Array.isArray(p.edges) && p.edges.length > 0 ? p.edges.join(', ') : '—';
    const repTag = p.representative ? ' <span class="rep-tag">Temsili</span>' : '';
    return '<tr>' +
     '<td>' + escapeHtml(p.id) + '</td>' +
     '<td>' + escapeHtml(p.name) + repTag + '</td>' +
     '<td>' + escapeHtml(p.quantity) + '</td>' +
     '<td>' + escapeHtml(p.material || 'belirsiz') + '</td>' +
     '<td>' + escapeHtml(fmt(sz.length)) + '</td>' +
     '<td>' + escapeHtml(fmt(sz.width)) + '</td>' +
     '<td>' + escapeHtml(fmt(sz.thickness)) + '</td>' +
     '<td>' + escapeHtml(p.grain || 'boyuna') + ' / ' + escapeHtml(edgesStr) + '</td>' +
    '</tr>';
   }).join('');

  // Varsayimlar ve sorunlar
  const assumptions = Array.isArray(target.assumptions) ? target.assumptions : [];
  const issues = Array.isArray(target.issues) ? target.issues : [];
  const assumptionsHtml = assumptions.length === 0
   ? '<li>Kayıtlı ek varsayım yok.</li>'
   : assumptions.map(a =>
    '<li><strong class="sev-' + escapeHtml((a && a.severity) || 'bilgi') + '">[' + escapeHtml(String((a && a.severity) || 'bilgi').toUpperCase()) + ']</strong> ' + escapeHtml((a && a.text) || String(a)) + '</li>'
   ).join('');

  const issuesHtml = issues.length === 0
   ? ''
   : '<div class="section-box issue-box"><h3>Açık Sorunlar ve Belirsizlikler</h3><ul>' +
    issues.map(it =>
     '<li><strong class="sev-' + escapeHtml((it && it.severity) || 'uyari') + '">[' + escapeHtml(String((it && it.severity) || 'uyari').toUpperCase()) + ']</strong> ' + escapeHtml((it && it.text) || String(it)) + '</li>'
    ).join('') +
    '</ul></div>';

  // Zorunlu Egitim Filigrani (cutListReady !== true veya kritik belirsizlik varsa)
  const watermarkHtml = readiness.needsWatermark
   ? '<div class="talas-watermark-overlay" data-watermark="education" aria-hidden="true">' + escapeHtml(WATERMARK_TEXT) + '</div>' +
     '<div class="talas-watermark-banner" data-watermark-banner="education" role="alert">' +
     '<strong>' + escapeHtml(WATERMARK_TEXT) + '</strong>' +
     '<div class="wm-reasons">' + escapeHtml(readiness.reasons.join(' · ')) + '</div>' +
     '</div>'
   : '<div class="talas-ready-banner" data-cutlist-ready="true"><strong>DOĞRULANMIŞ İŞ FÖYÜ</strong> · Tüm kritik ölçüler ve kontroller onaylanmıştır.</div>';

  // Kaynak rozet aciklamasi (5 kanonik kaynak)
  const legendHtml = Object.keys(SOURCE_BADGES).map(k => {
   const b = SOURCE_BADGES[k];
   return '<span class="source-badge source-' + k + '" data-legend-source="' + k + '" style="color:' + b.color + ';background:' + b.bg + ';">' + k + ' · ' + escapeHtml(b.label) + '</span>';
  }).join(' ');

  // Sure & Butce ozet kartlari
  const timeHtml = timeSummary.available
   ? '<p><strong>Toplam Geçen Süre (Tipik):</strong> ' + escapeHtml(formatMin(timeSummary.elapsedMin)) +
     (timeSummary.hasMissing ? ' <em>(eksik süreli adım var — 0 sayılmaz)</em>' : '') + '</p>' +
     '<p><strong>Aktif İşçilik:</strong> ' + escapeHtml(formatMin(timeSummary.laborMin)) +
     ' · <strong>Pasif Bekleme (Kür/Kuruma):</strong> ' + escapeHtml(formatMin(timeSummary.passiveWaitMin)) + '</p>' +
     (timeSummary.iyimserMin !== null && timeSummary.temkinliMin !== null
      ? '<p><strong>Senaryolar:</strong> İyimser ' + escapeHtml(formatMin(timeSummary.iyimserMin)) + ' · Temkinli ' + escapeHtml(formatMin(timeSummary.temkinliMin)) + '</p>'
      : '')
   : '<p>Süre simülasyonu henüz çalıştırılmadı veya işlem adımları eksik.</p>';

  const budgetHtml = budgetSummary.available
   ? '<p><strong>Kendi Üretimi (DIY) Toplamı:</strong> ' + escapeHtml(formatTry(budgetSummary.diyTotalTry)) +
     (!budgetSummary.isComplete && budgetSummary.diyKnownSubtotalTry !== null
      ? ' <small class="muted">(Bilinen ara toplam: ' + escapeHtml(formatTry(budgetSummary.diyKnownSubtotalTry)) + ', eksik kalem: ' + budgetSummary.missingPriceCount + ')</small>'
      : '') + '</p>' +
     (budgetSummary.readyTotalTry !== null
      ? '<p><strong>Hazır Montaj Karşılaştırması:</strong> ' + escapeHtml(formatTry(budgetSummary.readyTotalTry)) + '</p>'
      : '') +
     (budgetSummary.outsourcedTry !== null && budgetSummary.outsourcedTry > 0
      ? '<p><strong>Dışarıda Hazırlatılan Hizmetler:</strong> ' + escapeHtml(formatTry(budgetSummary.outsourcedTry)) + '</p>'
      : '')
   : '<p>Bütçe henüz hesaplanmadı (eksik fiyatlar asla 0 ₺ sayılmaz).</p>';

  const drawings=window.Kesim3B?.render(parts,target.title||target.name||'Proje')||'';
  const innerHtml =
   '<div class="talas-worksheet" data-project-id="' + escapeHtml(target.id) + '" data-revision="' + escapeHtml(target.revision || 1) + '">' +
    watermarkHtml +
    '<header class="ws-header">' +
     '<h1>TALAŞ · Yazdırılabilir İş Föyü</h1>' +
     '<h2>' + escapeHtml(target.title || 'Mobilya Projesi') + '</h2>' +
     '<p class="meta-line"><strong>Proje ID:</strong> ' + escapeHtml(target.id) +
      ' · <strong>Revizyon:</strong> ' + escapeHtml(target.revision || 1) +
      ' · <strong>Şablon:</strong> ' + escapeHtml(target.templateId || 'serbest') +
      ' · <strong>Mod:</strong> ' + escapeHtml(target.mode || 'sifirdan_uretim') +
      ' · <strong>Onay Sayısı:</strong> ' + escapeHtml((target.approvals || []).length) + '</p>' +
    '</header>' +
    '<section class="section-box">' +
     '<h3>Kaynaklı Ölçü Tablosu (mm)</h3>' +
     '<div class="badge-legend">Kaynak rozetleri: ' + legendHtml + '</div>' +
     '<table><thead><tr><th>Ölçü</th><th>Değer</th><th>Kaynak</th><th>Durum</th><th>Formül</th></tr></thead><tbody>' +
      mRowsHtml +
     '</tbody></table>' +
    '</section>' +
    '<section class="section-box">' +
     '<h3>Parça Listesi (mm)</h3>' +
     '<table><thead><tr><th>Kod</th><th>Parça</th><th>Adet</th><th>Malzeme</th><th>Boy</th><th>En</th><th>Kalınlık</th><th>Lif / Kenar</th></tr></thead><tbody>' +
      pRowsHtml +
     '</tbody></table>' +
    '</section>' +
    '<div class="summary-grid">' +
     '<section class="section-box"><h3>Süre Özeti</h3>' + timeHtml + '</section>' +
     '<section class="section-box"><h3>Bütçe Özeti</h3>' + budgetHtml + '</section>' +
    '</div>' +
    '<section class="section-box">' +
     '<h3>Varsayımlar ve Doğrulama Notları</h3>' +
     '<ul>' + assumptionsHtml + '</ul>' +
     '<p class="muted"><strong>Revizyon Özeti:</strong> ' + escapeHtml(diff.summaryText) + '</p>' +
    '</section>' +
    issuesHtml +
    '<footer class="ws-footer">' +
     '<p><strong>Sorumluluk ve Güvenlik Notu:</strong> Bu çıktı TALAŞ eğitim ve planlama çalışma kâğıdıdır. Gerçek imalat öncesi tüm malzeme kalınlıkları, donanım teknik çizimleri, taşıma dayanımı ve koruyucu ekipman gereksinimleri uzman tarafından doğrulanmalıdır.</p>' +
    '</footer>' +
   '</div>';

  if(options.fragmentOnly === true){
   return innerHtml+drawings;
  }

  return '<!DOCTYPE html>' +
   '<html lang="tr">' +
   '<head>' +
   '<meta charset="utf-8">' +
   '<title>TALAŞ İş Föyü · ' + escapeHtml(target.title || 'Proje') + '</title>' +
   '<style>' +
    '@page{size:A4;margin:14mm;}' +
    'body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1e242b;margin:0;padding:18px;background:#fff;line-height:1.45;font-size:13px;}' +
    '.talas-worksheet{position:relative;max-width:920px;margin:0 auto;}' +
    '.talas-watermark-overlay{position:fixed;top:44%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);font-size:26px;font-weight:800;color:rgba(168,28,28,0.13);pointer-events:none;z-index:0;white-space:nowrap;letter-spacing:1px;text-align:center;}' +
    '.talas-watermark-banner{background:#fdecec;border:2px solid #b42318;color:#7a1c1c;padding:10px 14px;border-radius:6px;margin-bottom:14px;position:relative;z-index:2;}' +
    '.talas-watermark-banner .wm-reasons{font-size:11.5px;margin-top:4px;color:#8e2a2a;}' +
    '.talas-ready-banner{background:#e8f6ee;border:1px solid #1b6b3a;color:#14532d;padding:8px 12px;border-radius:6px;margin-bottom:14px;}' +
    '.ws-header{border-bottom:2px solid #2b3540;padding-bottom:8px;margin-bottom:14px;position:relative;z-index:1;}' +
    '.ws-header h1{margin:0;font-size:18px;}' +
    '.ws-header h2{margin:4px 0 6px;font-size:15px;color:#334155;}' +
    '.meta-line{margin:0;font-size:12px;color:#475569;}' +
    '.section-box{margin-bottom:14px;position:relative;z-index:1;}' +
    '.section-box h3{margin:0 0 6px;font-size:14px;border-bottom:1px solid #cbd5e1;padding-bottom:3px;}' +
    '.badge-legend{margin-bottom:6px;font-size:11.5px;}' +
    '.source-badge{display:inline-block;padding:2px 6px;border-radius:4px;font-weight:600;font-size:11px;border:1px solid rgba(0,0,0,0.08);}' +
    '.rep-tag{display:inline-block;background:#fff4e0;color:#8a5300;padding:1px 5px;border-radius:3px;font-size:10.5px;font-weight:600;}' +
    'table{width:100%;border-collapse:collapse;font-size:12px;}' +
    'th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left;vertical-align:top;}' +
    'th{background:#f1f5f9;font-weight:700;}' +
    '.summary-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;}' +
    '.issue-box{background:#fff8f1;border:1px solid #f59e0b;padding:8px 12px;border-radius:6px;}' +
    '.sev-kritik,.sev-critical{color:#b42318;}' +
    '.sev-uyari{color:#9a5b00;}' +
    '.muted{color:#64748b;}' +
    '.ws-footer{border-top:1px solid #cbd5e1;padding-top:8px;font-size:11.5px;color:#475569;margin-top:14px;}' +
    '@media print{body{padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}.talas-watermark-overlay{position:fixed;}}' +
   '</style>' +
   '</head>' +
   '<body>' + innerHtml + drawings + '</body>' +
   '</html>';
 }

 // localStorage kotasi doldugunda veri kaybini onleyen zarif JSON yedek onerisi
 function handleStorageQuotaExceeded(storeSaveResult, project){
  const S = getSozlesme();
  const res = storeSaveResult || {};
  const errMsg = String(res.error || res.message || '');
  const errName = String(res.name || '');

  const isQuota =
   res.quotaExceeded === true ||
   errName === 'QuotaExceededError' ||
   errName === 'NS_ERROR_DOM_QUOTA_REACHED' ||
   /quota|depolama dolu|storage.*full/i.test(errMsg);

  if(!isQuota){
   return {
    quotaExceeded: false,
    handled: false,
    needsManualBackup: false,
    canDownloadBackup: false,
    recommendation: 'Depolama alanı normal durumda.'
   };
  }

  // Yedeklenecek icerigi hazirla: once proje verildiyse onu, yoksa tum arsivi paketle
  const targetProject = project || res.project || null;
  let backupJson = '';
  let suggestedFileName = 'talas-arsiv-yedek-' + nowIso().slice(0, 10) + '.json';
  let imagesStripped = true;

  if(targetProject && isPlainObject(targetProject)){
   const exp = exportProjectJson(targetProject, { includeOriginalImages: false });
   backupJson = exp.json;
   suggestedFileName = 'yedek-' + exp.fileName;
   imagesStripped = exp.imagesStripped;
  }else{
   const allProjects = S ? S.store.list({ includeTrials: false }) : [];
   const cleanedAll = allProjects.map(p => {
    const c = deepClone(p);
    stripImageDataUrls(c);
    return c;
   });
   backupJson = JSON.stringify({
    format: 'talas.final.archive.backup',
    schemaVersion: S ? S.SCHEMA_VERSION : '2.0.0',
    exportedAt: nowIso(),
    imagesStripped: true,
    projects: cleanedAll
   }, null, 2);
  }

  return {
   quotaExceeded: true,
   handled: true,
   needsManualBackup: true,
   canDownloadBackup: true,
   imagesStripped,
   suggestedFileName,
   backupJson,
   backupByteSize: backupJson.length,
   recommendation: 'Tarayıcı depolama alanı (localStorage) dolu. Veri kaybını önlemek için projenizi şimdi indirilebilir JSON yedeği olarak kaydedin; ardından eski projeleri arşivden temizleyebilirsiniz.',
   actions: [
    { id: 'download_backup_json', label: 'JSON Yedeğini İndir' },
    { id: 'cleanup_archive', label: 'Eski Projeleri Temizle' }
   ],
   error: errMsg || 'QuotaExceededError: Tarayıcı depolama kotası aşıldı.'
  };
 }

 // Guvenli kaydetme sarmalayicisi: kota dolarsa otomatik yedek onerisi dondurur
 function saveWithQuotaFallback(project, summary, actor){
  const S = getSozlesme();
  if(!S) return { ok: false, error: 'sozlesme modülü yüklü değil.' };
  const res = S.store.save(project, summary, actor);
  if(res.quotaExceeded){
   return Object.assign({}, res, {
    quotaFallback: handleStorageQuotaExceeded(res, res.project || project)
   });
  }
  return res;
 }

 // Tarayici dosya indirme yardimcisi (headless ortamda guvenli)
 function downloadText(filename, content, mime){
  if(typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function'){
   return { ok: false, error: 'İndirme ortamı (DOM/Blob) mevcut değil.' };
  }
  const blob = new Blob([String(content || '')], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'talas-cikti.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => { try{ URL.revokeObjectURL(url); }catch(_){} }, 1000);
  return { ok: true, filename: a.download };
 }

 return {
  PACKAGE_FORMAT,
  LEGACY_PDF_KEY,
  WATERMARK_TEXT,
  SOURCE_BADGES,
  CSV_HEADERS,
  evaluateReadiness,
  cloneProject,
  reopenProject,
  toggleFavorite,
  searchArchive,
  getRevisionDiff,
  convertGuideToPersonalLesson,
  exportProjectJson,
  importProjectJson,
  exportCsv,
  renderPrintableWorkSheet,
  handleStorageQuotaExceeded,
  saveWithQuotaFallback,
  downloadText
 };
})();
