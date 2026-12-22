window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Ortak Veri Sözleşmesi, Revizyon Deposu ve Eski Kayıt Adaptörleri
// Mevcut window.TALAS kayıt anahtarlarını (talas.akademi.*, talas.profil.1 vb.) korur;
// yeni projeleri izole "talas.final.projeler.1" altında tek doğruluk kaynağı olarak tutar.
window.TALAS.final.sozlesme = (function(){
 const SCHEMA_VERSION = '2.0.0';
 const STORE_KEY = 'talas.final.projeler.1';
 const FLAGS_KEY = 'talas.final.flags.1';

 const SOURCES = ['belge', 'kullanici', 'hesap', 'varsayim', 'bilinmiyor'];
 const REVIEW_STATES = ['bekliyor', 'onaylandi', 'gozden_gecir', 'reddedildi'];

 const DEFAULT_FLAGS = {
  arRoomPreview: false,
  localShare: false,
  marketplaceCatalog: false,
  educatorClass: false,
  creditEstimator: false
 };

 function deepClone(obj){
  return JSON.parse(JSON.stringify(obj));
 }

 function nowIso(){
  return new Date().toISOString();
 }

 function genId(prefix){
  return (prefix || 'prj') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
 }

 // Ondalik virgul ve nokta destekli sayi ayristirici (bos veya gecersizse null — asla 0 uydurmaz!)
 function parseDecimal(raw){
  if(raw === null || raw === undefined || raw === '') return null;
  if(typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
  if(!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
 }

 function fmtNum(n){
  if(n === null || n === undefined || !Number.isFinite(Number(n))) return 'Bilinmiyor';
  const v = Number(n);
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))).replace('.', ',');
 }

 // 0..1 sinirli kanit kutusu dogrulamasi
 function clampBbox(bbox){
  if(!Array.isArray(bbox) || bbox.length !== 4) return [0, 0, 1, 1];
  const x = Math.max(0, Math.min(1, Number(bbox[0]) || 0));
  const y = Math.max(0, Math.min(1, Number(bbox[1]) || 0));
  const w = Math.max(0, Math.min(1 - x, Number(bbox[2]) || 0));
  const h = Math.max(0, Math.min(1 - y, Number(bbox[3]) || 0));
  return [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(w.toFixed(4)), Number(h.toFixed(4))];
 }

 function createEvidence(cfg){
  const c = cfg || {};
  return {
   id: c.id || genId('ev'),
   kind: c.kind || 'belge_metni', // belge_metni | ocr | gorsel_ai | kullanici_bolgesi | demo
   page: Number.isInteger(c.page) && c.page >= 1 ? c.page : 1,
   bbox: clampBbox(c.bbox),
   rawText: String(c.rawText || ''),
   provider: c.provider || 'yerel',
   modelVersion: c.modelVersion || 'kuralli-1.0',
   confidence: typeof c.confidence === 'number' ? Math.max(0, Math.min(1, c.confidence)) : null,
   demo: !!c.demo
  };
 }

 function createMeasurement(cfg){
  const c = cfg || {};
  const src = SOURCES.includes(c.source) ? c.source : 'bilinmiyor';
  const val = c.valueMm === null || c.valueMm === undefined ? null : parseDecimal(c.valueMm);
  return {
   id: c.id || genId('m'),
   label: c.label || c.id || 'Ölçü',
   valueMm: val,
   originalUnit: c.originalUnit || 'mm',
   source: val === null && src !== 'bilinmiyor' ? 'bilinmiyor' : src,
   evidenceIds: Array.isArray(c.evidenceIds) ? c.evidenceIds.slice() : [],
   formula: c.formula || null,
   dependsOn: Array.isArray(c.dependsOn) ? c.dependsOn.slice() : [],
   minMm: c.minMm !== undefined && c.minMm !== null ? parseDecimal(c.minMm) : null,
   maxMm: c.maxMm !== undefined && c.maxMm !== null ? parseDecimal(c.maxMm) : null,
   reviewState: REVIEW_STATES.includes(c.reviewState) ? c.reviewState : (val === null ? 'bekliyor' : 'bekliyor')
  };
 }

 function createPart(cfg){
  const c = cfg || {};
  const sz = c.netSizeMm || {};
  return {
   id: c.id || genId('P'),
   name: c.name || 'Parça',
   quantity: Math.max(1, Math.round(Number(c.quantity) || 1)),
   material: c.material || 'belirsiz',
   netSizeMm: {
    length: parseDecimal(sz.length),
    width: parseDecimal(sz.width),
    thickness: parseDecimal(sz.thickness)
   },
   grain: c.grain || 'boyuna', // boyuna | enine | serbest
   edges: Array.isArray(c.edges) ? c.edges.slice() : [],
   holes: Array.isArray(c.holes) ? deepClone(c.holes) : [],
   localFaces: c.localFaces || { refFace: 'on', topFace: 'ust' },
   transform: c.transform || { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
   angleLeftDeg: c.angleLeftDeg !== undefined ? c.angleLeftDeg : 90,
   angleRightDeg: c.angleRightDeg !== undefined ? c.angleRightDeg : 90,
   evidenceIds: Array.isArray(c.evidenceIds) ? c.evidenceIds.slice() : [],
   representative: !!c.representative
  };
 }

 function createOperation(cfg){
  const c = cfg || {};
  return {
   id: c.id || genId('op'),
   title: c.title || 'İşlem',
   category: c.category || 'genel',
   predecessors: Array.isArray(c.predecessors) ? c.predecessors.slice() : [],
   workerIds: Array.isArray(c.workerIds) ? c.workerIds.slice() : ['W1'],
   machineIds: Array.isArray(c.machineIds) ? c.machineIds.slice() : [],
   setupMin: parseDecimal(c.setupMin),
   activeMin: parseDecimal(c.activeMin),
   passiveMin: parseDecimal(c.passiveMin),
   machineMin: parseDecimal(c.machineMin),
   origin: c.origin || 'simulasyon_onerisi', // belge | kullanici | simulasyon_onerisi
   requiredTools: Array.isArray(c.requiredTools) ? c.requiredTools.slice() : [],
   outsourcedCostTry: parseDecimal(c.outsourcedCostTry)
  };
 }

 function createProject(cfg){
  const c = cfg || {};
  const ts = nowIso();
  return {
   id: c.id || genId('prj'),
   schemaVersion: SCHEMA_VERSION,
   revision: Number.isInteger(c.revision) && c.revision >= 1 ? c.revision : 1,
   title: c.title || 'Yeni Mobilya Projesi',
   templateId: c.templateId || 'raf', // raf | kutu | cerceve | cekmece | masa | tezgah | serbest
   mode: c.mode || 'sifirdan_uretim', // kutu_montaji | sifirdan_uretim
   isTrial: !!c.isTrial, // deneme projeleri kisisel kayitlari etkilemez!
   favorite: !!c.favorite,
   sourceRef: c.sourceRef || { kind: 'manuel', fileName: '', demo: false, note: '' },
   evidence: Array.isArray(c.evidence) ? c.evidence.map(createEvidence) : [],
   measurements: c.measurements && typeof c.measurements === 'object' ? c.measurements : {},
   parts: Array.isArray(c.parts) ? c.parts.map(createPart) : [],
   joints: Array.isArray(c.joints) ? deepClone(c.joints) : [],
   operations: Array.isArray(c.operations) ? c.operations.map(createOperation) : [],
   tools: Array.isArray(c.tools) ? deepClone(c.tools) : [],
   issues: Array.isArray(c.issues) ? deepClone(c.issues) : [],
   assumptions: Array.isArray(c.assumptions) ? deepClone(c.assumptions) : [],
   timeline: c.timeline || null,
   costs: c.costs || null,
   approvals: Array.isArray(c.approvals) ? deepClone(c.approvals) : [],
   history: Array.isArray(c.history) ? deepClone(c.history) : [{ revision: 1, at: ts, summary: 'Proje oluşturuldu', actor: 'sistem' }],
   meta: Object.assign({ createdAt: ts, updatedAt: ts, workbenchId: null, builtConfirmed: false }, c.meta || {})
  };
 }

 // Onay asla kaynak turunu belgeye donusturmez!
 function approveMeasurement(project, mId, actor){
  const m = project && project.measurements && project.measurements[mId];
  if(!m) return { ok: false, error: 'Ölçü bulunamadı: ' + mId };
  const prevSource = m.source;
  m.reviewState = 'onaylandi';
  project.approvals.push({
   targetType: 'measurement',
   targetId: mId,
   sourceAtApproval: prevSource,
   valueMm: m.valueMm,
   at: nowIso(),
   actor: actor || 'kullanici'
  });
  return { ok: true, sourcePreserved: m.source === prevSource, measurement: m };
 }

 // Kaynak degistiginde eski onaylari gozden_gecir durumuna ceker
 function updateMeasurement(project, mId, valueMm, newSource, opts){
  const m = project && project.measurements && project.measurements[mId];
  if(!m) return { ok: false, error: 'Ölçü bulunamadı: ' + mId };
  const src = SOURCES.includes(newSource) ? newSource : m.source;
  const parsed = valueMm === null || valueMm === '' ? null : parseDecimal(valueMm);
  const changed = m.valueMm !== parsed || m.source !== src;
  m.valueMm = parsed;
  m.source = parsed === null ? 'bilinmiyor' : src;
  if(changed && m.reviewState === 'onaylandi'){
   m.reviewState = 'gozden_gecir';
  }
  if(opts && Array.isArray(opts.evidenceIds)) m.evidenceIds = opts.evidenceIds.slice();
  return { ok: true, changed, measurement: m };
 }

 // Tek dogruluk kaynagi revizyon deposu (gec gelen API yaniti kullanici duzenlemesini EZEMEZ!)
 const store = (function(){
  let map = {};
  let listeners = [];

  function loadAll(){
   try{
    const raw = localStorage.getItem(STORE_KEY);
    if(raw){
     const arr = JSON.parse(raw);
     if(Array.isArray(arr)){
      map = {};
      arr.forEach(item => {
       const mig = migrateProjectSchema(item);
       if(mig && mig.id) map[mig.id] = mig;
      });
     }
    }
   }catch(_){}
   return list();
  }

  function persist(){
   const all = Object.values(map).filter(p => !p.isTrial);
   try{
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
    return { ok: true, count: all.length };
   }catch(err){
    return { ok: false, quotaExceeded: true, error: err && err.message ? err.message : 'Depolama dolu' };
   }
  }

  function list(opts){
   const includeTrials = !!(opts && opts.includeTrials);
   return Object.values(map)
    .filter(p => includeTrials || !p.isTrial)
    .map(deepClone)
    .sort((a, b) => String(b.meta.updatedAt || '').localeCompare(String(a.meta.updatedAt || '')));
  }

  function get(id){
   return map[id] ? deepClone(map[id]) : null;
  }

  function save(project, summary, actor){
   if(!project || !project.id) return { ok: false, error: 'Geçersiz proje.' };
   const existing = map[project.id];
   const next = deepClone(project);
   next.schemaVersion = SCHEMA_VERSION;
   next.revision = existing ? (existing.revision + 1) : (next.revision || 1);
   next.meta = next.meta || {};
   next.meta.updatedAt = nowIso();
   next.history = Array.isArray(next.history) ? next.history : [];
   next.history.push({
    revision: next.revision,
    at: next.meta.updatedAt,
    summary: summary || 'Revizyon güncellendi',
    actor: actor || 'kullanici'
   });
   if(next.history.length > 60) next.history = next.history.slice(-60);
   map[next.id] = next;
   const pRes = next.isTrial ? { ok: true, trialOnly: true } : persist();
   listeners.forEach(fn => { try{ fn(deepClone(next)); }catch(_){} });
   return { ok: pRes.ok, quotaExceeded: !!pRes.quotaExceeded, project: deepClone(next), error: pRes.error };
  }

  // Gec gelen API / arka plan yanitini yalniz beklenen revizyon degismediyse uygular!
  function commitAsyncPatch(projectId, expectedRevision, patchFn, summary, actor){
   const cur = map[projectId];
   if(!cur) return { ok: false, stale: true, error: 'Proje bulunamadı.' };
   if(cur.revision !== expectedRevision){
    return {
     ok: false,
     stale: true,
     currentRevision: cur.revision,
     expectedRevision,
     error: 'Geç gelen yanıt reddedildi: kullanıcı bu arada revizyon ' + cur.revision + ' düzenlemesi yaptı.'
    };
   }
   const draft = deepClone(cur);
   patchFn(draft);
   return save(draft, summary || 'Asenkron yanıt uygulandı', actor || 'api');
  }

  function remove(id){
   if(!map[id]) return false;
   delete map[id];
   persist();
   return true;
  }

  function subscribe(fn){
   if(typeof fn === 'function') listeners.push(fn);
   return () => { listeners = listeners.filter(x => x !== fn); };
  }

  function clearInMemory(){ map = {}; }

  return { loadAll, list, get, save, commitAsyncPatch, remove, subscribe, clearInMemory, persist };
 })();

 // Eski PDF projesini kayipsiz yeni sozlesmeye uyarlar
 function fromLegacyPdfProject(oldProj){
  if(!oldProj || !oldProj.model) return null;
  const oldM = oldProj.model.measurements || {};
  const mapSrc = s => {
   if(s === 'kullanici_olcumu') return 'kullanici';
   if(s === 'turetilmis') return 'hesap';
   return SOURCES.includes(s) ? s : 'bilinmiyor';
  };
  const measurements = {};
  Object.keys(oldM).forEach(k => {
   const m = oldM[k];
   measurements[k] = createMeasurement({
    id: k,
    label: m.label || k,
    valueMm: m.value,
    originalUnit: m.unit || 'mm',
    source: mapSrc(m.sourceType),
    formula: m.formula || null,
    dependsOn: m.dependsOn || [],
    minMm: m.min,
    maxMm: m.max,
    reviewState: m.approved ? 'onaylandi' : 'bekliyor'
   });
  });
  const parts = (oldProj.model.parts || []).map(p => createPart({
   id: p.kod || p.id,
   name: p.ad || p.name,
   quantity: p.adet || 1,
   material: p.malzeme || 'belirsiz',
   netSizeMm: { length: p.boy, width: p.en, thickness: p.kalinlik },
   grain: p.damar || 'boyuna',
   edges: p.bant || []
  }));
  return createProject({
   id: oldProj.projectId || genId('leg'),
   title: oldProj.title || 'Dönüştürülen PDF Projesi',
   templateId: 'raf',
   mode: oldProj.activeMode || 'sifirdan_uretim',
   sourceRef: { kind: 'eski_pdf_projesi', fileName: oldProj.title || '', demo: !!(oldProj.doc && oldProj.doc.syntheticLabel) },
   measurements,
   parts,
   assumptions: [{ id: 'a-leg', text: 'Eski talas.pdf.projeler.1 sürümünden kayıpsız dönüştürüldü.', severity: 'bilgi' }]
  });
 }

 // Kutuphane modelini ortak sozlesmeye uyarlar
 function fromLibraryItem(item){
  if(!item) return null;
  const d = item.dims || {};
  const measurements = {
   dis_en: createMeasurement({ id: 'dis_en', label: 'Dış genişlik', valueMm: d.w, source: 'varsayim' }),
   derinlik: createMeasurement({ id: 'derinlik', label: 'Derinlik', valueMm: d.d, source: 'varsayim' }),
   dis_boy: createMeasurement({ id: 'dis_boy', label: 'Yükseklik', valueMm: d.h, source: 'varsayim' })
  };
  const parts = (item.parts || []).map(p => createPart({
   id: p.kod,
   name: p.ad,
   quantity: p.adet,
   material: item.wood || 'ahşap',
   netSizeMm: { length: p.boy, width: p.en, thickness: p.kalinlik },
   angleLeftDeg: parseDecimal((p.aciSol || '90').replace(/[^0-9.,-]/g, '')) || 90,
   angleRightDeg: parseDecimal((p.aciSag || '90').replace(/[^0-9.,-]/g, '')) || 90
  }));
  return createProject({
   id: 'lib-' + item.id,
   title: item.code + ' · ' + item.name,
   templateId: item.category === 'masa' ? 'masa' : 'serbest',
   mode: 'sifirdan_uretim',
   sourceRef: { kind: 'kutuphane', fileName: item.manualFile || '', demo: false, libraryId: item.id },
   measurements,
   parts,
   assumptions: [{ id: 'a-lib', text: 'Eğitim amaçlı kütüphane örneği; gerçek üretim öncesi malzeme kalınlığı doğrulanmalıdır.', severity: 'uyari' }]
  });
 }

 function migrateProjectSchema(raw){
  if(!raw || typeof raw !== 'object') return null;
  if(raw.model && raw.projectId && !raw.schemaVersion) return fromLegacyPdfProject(raw);
  const p = createProject(raw);
  p.schemaVersion = SCHEMA_VERSION;
  return p;
 }

 // Ozellik anahtarlari (Paket 12 varsayilan KAPALI!)
 const flags = (function(){
  let state = Object.assign({}, DEFAULT_FLAGS);
  function load(){
   try{
    const raw = localStorage.getItem(FLAGS_KEY);
    if(raw){
     const parsed = JSON.parse(raw);
     state = Object.assign({}, DEFAULT_FLAGS, parsed);
    }
   }catch(_){ state = Object.assign({}, DEFAULT_FLAGS); }
   return Object.assign({}, state);
  }
  function isEnabled(name){ return !!state[name]; }
  function set(name, val){
   if(!(name in DEFAULT_FLAGS)) return false;
   state[name] = !!val;
   try{ localStorage.setItem(FLAGS_KEY, JSON.stringify(state)); }catch(_){}
   return true;
  }
  function reset(){
   state = Object.assign({}, DEFAULT_FLAGS);
   try{ localStorage.removeItem(FLAGS_KEY); }catch(_){}
   return Object.assign({}, state);
  }
  function getAll(){ return Object.assign({}, state); }
  load();
  return { load, isEnabled, set, reset, getAll, DEFAULT_FLAGS };
 })();

 // Belge metninden zararli komut/script izlerini veri olarak ayiklar (asla yurutmez)
 function sanitizeUntrustedText(raw){
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/<script[\s\S]*?<\/script>/gi, '[kaldirildi]')
   .replace(/javascript:/gi, '')
   .replace(/on\w+\s*=/gi, '')
   .trim();
 }

 return {
  SCHEMA_VERSION,
  STORE_KEY,
  SOURCES,
  REVIEW_STATES,
  parseDecimal,
  fmtNum,
  clampBbox,
  createEvidence,
  createMeasurement,
  createPart,
  createOperation,
  createProject,
  approveMeasurement,
  updateMeasurement,
  fromLegacyPdfProject,
  fromLibraryItem,
  migrateProjectSchema,
  sanitizeUntrustedText,
  store,
  flags
 };
})();
