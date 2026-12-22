window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};

// TALAŞ Final · Paket 09 · Kılavuz, Teknik Eğitim ve Yapay Zekâ Ustası
// - Mevcut 5 başlangıç modeli / 25 seviye (bolumler.js) ve 4 elektrikli alet eğitim modülünü (cekirdek/egitim_seti.js) korur ve köprüler.
// - Serbest proje -> ilgili ders -> serbest proje durumunu koruyarak dönüş akışı sağlar.
// - Uygulama öncesi 3 eskizli mikro kılavuz üretir; kılavuza dönüş aktif uygulama durumunu ASLA sıfırlamaz.
// - Tahmin (predict) -> Dene (try) -> Hata Açıklaması -> Farklı Ölçüyle Tekrar (retryVariant) döngüsünü işletir.
// - Hesap/Plan puanı ile 3B Uygulama Kanıt puanını kesin olarak ayırır.
// - Bağlamı katı sınırlı Yapay Zekâ Ustası: yalnızca { selectedPart, permittedProjectSummary } alır,
//   belirsiz ölçüleri açıkça bildirir ve canlı API yokken kurallı ipucunu ASLA canlı YZ yanıtı gibi sunmaz.
window.TALAS.final.ogren = (function(){

 const DEFAULT_LEVELS = ['Başlangıç', 'Orta', 'İleri', 'Zor', 'Profesyonel'];
 const DEFAULT_TIER_RULES = [
  { level: 0, name: 'Başlangıç', help: 'Hayalet parça, yön okları ve canlı ölçü aktif.', proof: 'Tek işlemi doğru referanstan tamamla ve ölçümle doğrula.', ghost: true, arrows: true, liveMeasure: true, faultySample: false, orderSheetOnly: false },
  { level: 1, name: 'Orta', help: 'İlk örneğin ardından yön okları kalkar.', proof: 'Aynı sonucu ikinci parçada veya yüz çiftinde tekrarla.', ghost: true, arrows: true, arrowsAfterFirst: false, liveMeasure: true, faultySample: false, orderSheetOnly: false },
  { level: 2, name: 'İleri', help: 'Yalnız teknik resim ve etkileşimli ölçüm aracı.', proof: 'Birden fazla parçayı veya iki yüzü ölçerek eşleştir.', ghost: false, arrows: false, liveMeasure: false, faultySample: false, orderSheetOnly: false },
  { level: 3, name: 'Zor', help: 'Hatalı ön örnek ve sınırlı tolerans/stok.', proof: 'Hatayı tespit et, yeniden işlem kararını açıkla ve üretimi doğrula.', ghost: false, arrows: false, liveMeasure: false, faultySample: true, orderSheetOnly: false },
  { level: 4, name: 'Profesyonel', help: 'Sipariş föyü ve bağımsız üretim planı.', proof: 'Üret, ölç, kuru prova / hareket testini yap ve raporla.', ghost: false, arrows: false, liveMeasure: false, faultySample: false, orderSheetOnly: true }
 ];

 const HONEST_LOCAL_LABEL = 'Kurallı Yerel İpucu (Canlı Yapay Zekâ API yok)';
 const ELECTRIC_TOOL_IDS = ['tezgah_testere', 'planya', 'freze', 'matkap'];

 const ALLOWED_PART_KEYS = [
  'id', 'name', 'quantity', 'material', 'netSizeMm', 'grain', 'edges', 'holes',
  'localFaces', 'angleLeftDeg', 'angleRightDeg', 'source', 'measurements',
  'measurementSources', 'representative'
 ];
 const ALLOWED_SUMMARY_KEYS = [
  'id', 'title', 'templateId', 'mode', 'partCount', 'materialSummary',
  'measurements', 'activeOperation', 'issuesSummary'
 ];

 let tokenSeq = 0;
 const returnSessions = {};

 function deepClone(obj){
  if(obj === null || obj === undefined) return obj;
  return JSON.parse(JSON.stringify(obj));
 }

 function nowIso(){
  return new Date().toISOString();
 }

 function parseDecimal(raw){
  const S = window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
  if(S && typeof S.parseDecimal === 'function') return S.parseDecimal(raw);
  if(raw === null || raw === undefined || raw === '') return null;
  if(typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const s = String(raw).trim().replace(/\s+/g, '').replace(',', '.');
  if(!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
 }

 function fmtNum(n){
  const S = window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
  if(S && typeof S.fmtNum === 'function') return S.fmtNum(n);
  if(n === null || n === undefined || !Number.isFinite(Number(n))) return 'Bilinmiyor';
  const v = Number(n);
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))).replace('.', ',');
 }

 function sanitizeText(raw){
  const S = window.TALAS && window.TALAS.final && window.TALAS.final.sozlesme;
  if(S && typeof S.sanitizeUntrustedText === 'function') return S.sanitizeUntrustedText(raw);
  return String(raw === null || raw === undefined ? '' : raw)
   .replace(/<script[\s\S]*?<\/script>/gi, '[kaldirildi]')
   .replace(/javascript:/gi, '')
   .replace(/on\w+\s*=/gi, '')
   .trim();
 }

 function normalizeKey(str){
  return String(str || '')
   .toLowerCase()
   .replace(/ğ/g, 'g')
   .replace(/ü/g, 'u')
   .replace(/ş/g, 's')
   .replace(/ı/g, 'i')
   .replace(/İ/g, 'i')
   .replace(/ö/g, 'o')
   .replace(/ç/g, 'c')
   .replace(/â/g, 'a')
   .replace(/[^a-z0-9_-]+/g, '_')
   .replace(/^_+|_+$/g, '');
 }

 // bolumler.js global degiskenlerini canli olarak okur
 function getTracks(){
  if(typeof tracks !== 'undefined' && Array.isArray(tracks) && tracks.length) return tracks;
  if(window.tracks && Array.isArray(window.tracks) && window.tracks.length) return window.tracks;
  return [];
 }

 function getLevels(){
  if(typeof levels !== 'undefined' && Array.isArray(levels) && levels.length) return levels;
  if(window.levels && Array.isArray(window.levels) && window.levels.length) return window.levels;
  return DEFAULT_LEVELS;
 }

 function getTierRules(){
  if(typeof tierRules !== 'undefined' && Array.isArray(tierRules) && tierRules.length) return tierRules;
  if(window.tierRules && Array.isArray(window.tierRules) && window.tierRules.length) return window.tierRules;
  return DEFAULT_TIER_RULES;
 }

 function getPowerToolModules(){
  const es = window.TALAS && window.TALAS.egitimSeti;
  if(es && typeof es.getModules === 'function') return es.getModules();
  if(es && Array.isArray(es.MODULES)) return es.MODULES.slice();
  return [];
 }

 function getTrackById(trackId){
  const list = getTracks();
  return list.find(t => t.id === trackId) || null;
 }

 function clampLevelIdx(levelIdx, track){
  const maxIdx = track && Array.isArray(track.rows) ? Math.max(0, track.rows.length - 1) : 4;
  const n = Number(levelIdx);
  if(!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(maxIdx, Math.floor(n)));
 }

 function getCurriculumCatalog(){
  const list = getTracks();
  const lvl = getLevels();
  const tools = getPowerToolModules();
  const totalLevels = list.reduce((sum, t) => sum + (Array.isArray(t.rows) ? t.rows.length : 0), 0);
  return {
   tracksCount: list.length,
   totalLevels,
   powerToolModulesCount: tools.length,
   levels: lvl.slice(),
   tracks: list.map(t => ({
    id: t.id,
    skillId: t.skillId,
    name: t.name,
    skill: t.skill,
    levelCount: Array.isArray(t.rows) ? t.rows.length : 0
   })),
   powerToolModules: tools.map(m => ({
    id: m.id,
    purpose: m.purpose,
    how: m.how,
    questionCount: Array.isArray(m.questions) ? m.questions.length : 0
   }))
  };
 }

 // ============================================================================
 // 1. SERBEST PROJE <-> USTALIK DEFTERI KOPRUSU VE DURUM KORUYAN GECIS/DONUS
 // ============================================================================
 const BRIDGE_RULES = {
  // Ana operasyon / sablon eslesmeleri
  kesim: { trackId: 'raf', levelIdx: 0, toolIds: ['tezgah_testere', 'planya'], reason: 'Düz kesim, testere izi (kerf) fire yönü ve kalan stok hesabı.' },
  delme: { trackId: 'kutu', levelIdx: 0, toolIds: ['matkap'], reason: 'Uç yüz merkezleme, kavela girişi ve kör delik stoper payı.' },
  gonye: { trackId: 'cerceve', levelIdx: 0, toolIds: ['tezgah_testere'], reason: '90°/45° gönye kontrolü, iç açıklık ve AC = BD çapraz eşleştirme.' },
  ray: { trackId: 'cekmece', levelIdx: 0, toolIds: ['freze', 'tezgah_testere'], reason: 'Çift taraflı ray boşluğu, yan kalınlık ve ön parça net boyu.' },
  masa: { trackId: 'masa', levelIdx: 0, toolIds: ['planya', 'tezgah_testere', 'matkap', 'freze'], reason: 'Tabla kalınlığı, taşma ve uzun/kısa kayıt-ayak montajı.' },
  tezgah: { trackId: 'masa', levelIdx: 2, toolIds: ['planya', 'tezgah_testere', 'matkap', 'freze'], secondaryTrackIds: ['raf', 'kutu', 'cerceve'], reason: 'Çalışma tezgâhı taşıyıcı ayak, kayıt ve ağır tabla montaj pratiği.' },

  // Dogrudan bolum / beceri / alet esanlamlilari
  raf: { trackId: 'raf', levelIdx: 0, toolIds: ['tezgah_testere', 'planya'], reason: 'Duvar rafı ölçü ve kesim bölümü.' },
  olcu: { trackId: 'raf', levelIdx: 0, toolIds: ['tezgah_testere'], reason: 'Sol baştan ölçme ve kesim izi kontrolü.' },
  olcu_kesim: { trackId: 'raf', levelIdx: 0, toolIds: ['tezgah_testere', 'planya'], reason: 'Ölçü ve kesim temel becerisi.' },
  kerf: { trackId: 'raf', levelIdx: 1, toolIds: ['tezgah_testere'], reason: 'Testere izi (kerf) kaybını stoktan doğru düşme.' },
  ebatlama: { trackId: 'raf', levelIdx: 2, toolIds: ['tezgah_testere'], reason: 'Seri levha ebatlama ve fire kontrolü.' },
  tezgah_testere: { trackId: 'raf', levelIdx: 0, toolIds: ['tezgah_testere'], reason: 'Tezgâh testere ile güvenli paralel kesim.' },

  kutu: { trackId: 'kutu', levelIdx: 0, toolIds: ['matkap'], reason: 'Kalem kutusu kavela ve kör delik bölümü.' },
  kavela: { trackId: 'kutu', levelIdx: 0, toolIds: ['matkap'], reason: 'Kavela hizalama ve derinlik stoperi pratiği.' },
  kavela_kor_delik: { trackId: 'kutu', levelIdx: 0, toolIds: ['matkap'], reason: 'Kavela ve kör delik temel becerisi.' },
  kor_delik: { trackId: 'kutu', levelIdx: 0, toolIds: ['matkap'], reason: 'Kör delikte tutkal payı ve stoper ayarı.' },
  matkap: { trackId: 'kutu', levelIdx: 0, toolIds: ['matkap'], reason: 'Dik matkap ile 90° kör delik açma.' },

  cerceve: { trackId: 'cerceve', levelIdx: 0, toolIds: ['tezgah_testere'], reason: 'Resim çerçevesi gönye ve çapraz kontrol bölümü.' },
  capraz: { trackId: 'cerceve', levelIdx: 1, toolIds: ['tezgah_testere'], reason: 'İki dış çaprazın (AC = BD) karşılaştırılması.' },
  gonye_capraz: { trackId: 'cerceve', levelIdx: 0, toolIds: ['tezgah_testere'], reason: 'Gönye ve çapraz kontrolü temel becerisi.' },
  prova: { trackId: 'cerceve', levelIdx: 1, toolIds: ['tezgah_testere'], reason: 'Kuru prova sırasında köşe gönyesi ve çapraz doğrulama.' },
  aci: { trackId: 'cerceve', levelIdx: 0, toolIds: ['tezgah_testere'], reason: '45°/90° köşe birleşimi ve gönye doğrulama.' },

  cekmece: { trackId: 'cekmece', levelIdx: 0, toolIds: ['freze', 'tezgah_testere'], reason: 'Çekmece ray payı ve boşluklar bölümü.' },
  ray_bosluk: { trackId: 'cekmece', levelIdx: 0, toolIds: ['freze', 'tezgah_testere'], reason: 'Ray payı ve boşluklar temel becerisi.' },
  bosluk: { trackId: 'cekmece', levelIdx: 0, toolIds: ['freze', 'tezgah_testere'], reason: 'Gövde iç açıklığından çift ray boşluğu düşme.' },
  kanal: { trackId: 'cekmece', levelIdx: 1, toolIds: ['freze'], reason: 'Taban/ray kanalı açma ve freze paso kontrolü.' },
  freze: { trackId: 'cekmece', levelIdx: 0, toolIds: ['freze'], reason: 'Dik freze ile kademeli kanal ve profil işleme.' },

  kayit: { trackId: 'masa', levelIdx: 0, toolIds: ['planya', 'matkap'], reason: 'Uzun ve kısa kayıtların ayak arasına ölçülendirilmesi.' },
  ayak: { trackId: 'masa', levelIdx: 0, toolIds: ['planya', 'tezgah_testere'], reason: 'Toplam yükseklikten tabla kalınlığını düşerek ayak boyu hesabı.' },
  kayit_ayak_montaj: { trackId: 'masa', levelIdx: 0, toolIds: ['planya', 'tezgah_testere', 'matkap', 'freze'], reason: 'Kayıt ve ayak montajı temel becerisi.' },
  montaj: { trackId: 'masa', levelIdx: 0, toolIds: ['matkap', 'planya'], reason: 'İskelet kayıt-ayak birleşimi ve gönyeli sıkma.' },
  planya: { trackId: 'masa', levelIdx: 0, toolIds: ['planya'], reason: 'Referans yüzü ve 90° kenar hazırlama pratiği.' }
 };

 function inferKeyFromInput(operationOrTemplate){
  if(typeof operationOrTemplate === 'string'){
   const norm = normalizeKey(operationOrTemplate);
   if(BRIDGE_RULES[norm]) return norm;
   const tokens = norm.split('_');
   for(let i = 0; i < tokens.length; i++){
    if(BRIDGE_RULES[tokens[i]]) return tokens[i];
   }
   if(norm.indexOf('tezgah') !== -1) return 'tezgah';
   if(norm.indexOf('gonye') !== -1 || norm.indexOf('capraz') !== -1) return 'gonye';
   if(norm.indexOf('del') !== -1 || norm.indexOf('kavela') !== -1) return 'delme';
   if(norm.indexOf('ray') !== -1 || norm.indexOf('cekmece') !== -1) return 'ray';
   if(norm.indexOf('masa') !== -1 || norm.indexOf('kayit') !== -1) return 'masa';
   if(norm.indexOf('kes') !== -1 || norm.indexOf('raf') !== -1) return 'kesim';
   return 'kesim';
  }
  if(operationOrTemplate && typeof operationOrTemplate === 'object'){
   // Once acik trackId verilmis ise dogrudan kullan
   if(operationOrTemplate.trackId && BRIDGE_RULES[normalizeKey(operationOrTemplate.trackId)]){
    return normalizeKey(operationOrTemplate.trackId);
   }
   const candidates = [
    operationOrTemplate.templateId,
    operationOrTemplate.category,
    operationOrTemplate.operation,
    operationOrTemplate.skillId,
    operationOrTemplate.title,
    operationOrTemplate.name
   ];
   for(let i = 0; i < candidates.length; i++){
    if(candidates[i]){
     const norm = normalizeKey(candidates[i]);
     if(BRIDGE_RULES[norm]) return norm;
     const parts = norm.split('_');
     for(let j = 0; j < parts.length; j++){
      if(BRIDGE_RULES[parts[j]]) return parts[j];
     }
    }
   }
   if(Array.isArray(operationOrTemplate.requiredTools)){
    for(let i = 0; i < operationOrTemplate.requiredTools.length; i++){
     const tk = normalizeKey(operationOrTemplate.requiredTools[i]);
     if(BRIDGE_RULES[tk]) return tk;
    }
   }
  }
  return 'kesim';
 }

 function getLessonBridgeForOperation(operationOrTemplate){
  const key = inferKeyFromInput(operationOrTemplate);
  const rule = BRIDGE_RULES[key] || BRIDGE_RULES.kesim;
  const track = getTrackById(rule.trackId);
  const lvls = getLevels();
  const explicitLvl = operationOrTemplate && typeof operationOrTemplate === 'object' && Number.isInteger(operationOrTemplate.levelIdx)
   ? operationOrTemplate.levelIdx
   : rule.levelIdx;
  const levelIdx = clampLevelIdx(explicitLvl, track);
  const allModules = getPowerToolModules();
  const relatedToolIds = (rule.toolIds || []).slice();
  const relatedToolModules = relatedToolIds
   .map(id => allModules.find(m => m.id === id))
   .filter(Boolean)
   .map(m => ({ id: m.id, purpose: m.purpose, how: m.how, questionCount: m.questions ? m.questions.length : 0 }));

  return {
   inputKey: key,
   trackId: track ? track.id : rule.trackId,
   trackName: track ? track.name : rule.trackId,
   skillId: track ? track.skillId : rule.trackId,
   skill: track ? track.skill : '',
   levelIdx,
   levelName: lvls[levelIdx] || ('Seviye ' + (levelIdx + 1)),
   rowName: track && track.rows && track.rows[levelIdx] ? track.rows[levelIdx][0] : '',
   relatedToolIds,
   relatedToolModules,
   secondaryTrackIds: Array.isArray(rule.secondaryTrackIds) ? rule.secondaryTrackIds.slice() : [],
   reason: rule.reason
  };
 }

 function enterLessonFromProject(project, lessonRef, opts){
  if(!project || typeof project !== 'object'){
   return { ok: false, error: 'Geçerli bir serbest proje nesnesi gereklidir.' };
  }
  const o = opts || {};
  const snapshot = deepClone(project);
  const savedRevision = Number.isInteger(snapshot.revision) && snapshot.revision >= 1 ? snapshot.revision : 1;
  snapshot.revision = savedRevision;
  const projectId = snapshot.id || ('prj-temp-' + (tokenSeq + 1));

  let resolvedLesson;
  if(lessonRef && typeof lessonRef === 'object' && lessonRef.trackId){
   resolvedLesson = getLessonBridgeForOperation({ trackId: lessonRef.trackId, levelIdx: lessonRef.levelIdx });
  }else if(lessonRef !== undefined && lessonRef !== null){
   resolvedLesson = getLessonBridgeForOperation(lessonRef);
  }else{
   resolvedLesson = getLessonBridgeForOperation(snapshot.templateId || snapshot);
  }

  tokenSeq += 1;
  const returnToken = 'ogren-ret-' + Date.now().toString(36) + '-' + tokenSeq;
  const uiState = o.uiState ? deepClone(o.uiState) : null;

  const session = {
   returnToken,
   projectId,
   savedRevision,
   snapshot,
   snapshotJsonLength: JSON.stringify(snapshot).length,
   uiState,
   lesson: deepClone(resolvedLesson),
   enteredAt: nowIso(),
   returnedAt: null,
   lessonResult: null
  };
  returnSessions[returnToken] = session;

  const guide = buildThreeSketchGuide(resolvedLesson.trackId, resolvedLesson.levelIdx);
  const practiceLoop = createPracticeLoop(resolvedLesson.trackId, resolvedLesson.levelIdx, { returnToken });

  return {
   ok: true,
   returnToken,
   projectId,
   savedRevision,
   lesson: deepClone(resolvedLesson),
   guide,
   practiceLoop,
   preservesProjectState: true
  };
 }

 function recordLessonOutcome(returnToken, outcome){
  const session = returnSessions[returnToken];
  if(!session) return { ok: false, error: 'Dönüş oturumu bulunamadı.' };
  session.lessonResult = deepClone(outcome || {});
  return { ok: true, returnToken, lessonResult: deepClone(session.lessonResult) };
 }

 function returnToProject(returnToken, opts){
  const session = returnSessions[returnToken];
  if(!session){
   return { ok: false, error: 'Dönüş anahtarı geçersiz veya bulunamadı.' };
  }
  session.returnedAt = nowIso();
  const restoredProject = deepClone(session.snapshot);
  const restoredUi = deepClone(session.uiState);
  const result = {
   ok: true,
   returnToken,
   projectId: session.projectId,
   revision: session.savedRevision,
   revisionPreserved: restoredProject.revision === session.savedRevision,
   project: restoredProject,
   uiState: restoredUi,
   lesson: deepClone(session.lesson),
   lessonResult: deepClone(session.lessonResult),
   returnedAt: session.returnedAt
  };
  if(opts && opts.consume){
   delete returnSessions[returnToken];
  }
  return result;
 }

 function getActiveReturnSession(returnToken){
  const s = returnSessions[returnToken];
  if(!s) return null;
  return {
   returnToken: s.returnToken,
   projectId: s.projectId,
   savedRevision: s.savedRevision,
   lesson: deepClone(s.lesson),
   enteredAt: s.enteredAt,
   returnedAt: s.returnedAt,
   hasLessonResult: !!s.lessonResult
  };
 }

 // ============================================================================
 // 2. UYGULAMA ONCESI 3 ESKIZLI MIKRO KILAVUZ (buildThreeSketchGuide)
 // ============================================================================
 const GUIDE_META = {
  raf: {
   referenceFace: 'Sol baş referans ucu ve düz paralel dayama kenarı',
   primaryToolId: 'tezgah_testere',
   toleranceNote: '±0,5 mm net boy doğruluğu · iz (kerf) daima fire tarafında',
   sketchTitles: ['1. Sol Baştan Ölçü ve Referans', '2. Testere İzi (Kerf) Fire Tarafında', '3. Net Boy ve Artık Doğrulama'],
   buildSvgs: function(row){
    const s = row ? row[1] : 800, l = row ? row[2] : 500, k = row ? row[3] : 3;
    return [
     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Sol baştan referans ölçümü">' +
      '<rect x="18" y="46" width="184" height="28" rx="2" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<line x1="18" y1="36" x2="18" y2="82" stroke="#1d6fa5" stroke-width="3"/>' +
      '<line x1="18" y1="28" x2="140" y2="28" stroke="#193830" stroke-width="1.5"/>' +
      '<polygon points="18,28 25,24 25,32" fill="#193830"/><polygon points="140,28 133,24 133,32" fill="#193830"/>' +
      '<line x1="140" y1="42" x2="140" y2="78" stroke="#c94a27" stroke-width="2" stroke-dasharray="4 2"/>' +
      '<text x="79" y="22" text-anchor="middle" font-size="10" font-family="monospace" fill="#193830">Net ' + l + ' mm</text>' +
      '<text x="110" y="102" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#1d6fa5">REF: Sol baş · Stok ' + s + ' mm</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Testere izi fire tarafında">' +
      '<rect x="18" y="46" width="114" height="28" fill="#d9f0df" stroke="#193830" stroke-width="2"/>' +
      '<rect x="132" y="46" width="8" height="28" fill="#e04826" fill-opacity="0.75"/>' +
      '<rect x="140" y="46" width="62" height="28" fill="#f3d5a5" stroke="#193830" stroke-width="2" stroke-dasharray="4 2"/>' +
      '<line x1="132" y1="30" x2="132" y2="84" stroke="#193830" stroke-width="2"/>' +
      '<text x="74" y="64" text-anchor="middle" font-size="10" font-family="monospace" fill="#193830">NET PARÇA</text>' +
      '<text x="171" y="64" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#7c4a14">FİRE</text>' +
      '<text x="136" y="22" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#c94a27">Kerf ' + k + ' mm →</text>' +
      '<text x="110" y="104" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Bıçak çizginin fire tarafında kalır</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Net boy ve kalan artık kontrolü">' +
      '<rect x="18" y="46" width="112" height="26" rx="2" fill="#cfe9d6" stroke="#193830" stroke-width="2"/>' +
      '<rect x="148" y="46" width="54" height="26" rx="2" fill="#f4dec0" stroke="#7c4a14" stroke-width="1.6"/>' +
      '<path d="M18 32 H130 M148 32 H202" stroke="#193830" stroke-width="1.5"/>' +
      '<text x="74" y="26" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Net: ' + l + ' mm ✓</text>' +
      '<text x="175" y="26" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#7c4a14">Artık</text>' +
      '<text x="110" y="100" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Artık = Stok − n×(Net + Kerf)</text>' +
     '</svg>'
    ];
   }
  },
  kutu: {
   referenceFace: 'Uç (alın) yüzü ve düz dış referans kenarı',
   primaryToolId: 'matkap',
   toleranceNote: '±0,5 mm merkezleme · ikinci delikte stoper payı zorunlu',
   sketchTitles: ['1. Uç Yüzde t/2 Merkez Çizgisi', '2. İki Parçada Kavela Girişi', '3. İkinci Delikte +Pay Stoperi'],
   buildSvgs: function(row){
    const t = row ? row[1] : 18, l = row ? row[2] : 40, a = row ? row[3] : 20, p = row ? row[4] : 2;
    return [
     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Uç yüz orta çizgisi">' +
      '<rect x="44" y="34" width="132" height="44" rx="2" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<line x1="36" y1="56" x2="184" y2="56" stroke="#1d6fa5" stroke-width="2" stroke-dasharray="5 3"/>' +
      '<circle cx="80" cy="56" r="5" fill="#193830"/><circle cx="140" cy="56" r="5" fill="#193830"/>' +
      '<text x="110" y="24" text-anchor="middle" font-size="10" font-family="monospace" fill="#1d6fa5">Merkez = ' + t + ' / 2 = ' + fmtNum(t / 2) + ' mm</text>' +
      '<text x="110" y="102" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Referans kenardan tek ölçüyle işaretle</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Kavelanın iki parçaya girişi">' +
      '<rect x="20" y="38" width="84" height="42" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<rect x="116" y="38" width="84" height="42" fill="#d9b072" stroke="#193830" stroke-width="2"/>' +
      '<rect x="66" y="52" width="88" height="14" rx="3" fill="#8b5a2b" stroke="#193830" stroke-width="1.6"/>' +
      '<line x1="110" y1="26" x2="110" y2="90" stroke="#c94a27" stroke-width="1.5" stroke-dasharray="3 2"/>' +
      '<text x="62" y="26" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">İlk: ' + a + ' mm</text>' +
      '<text x="158" y="26" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Kalan: ' + (l - a) + ' mm</text>' +
      '<text x="110" y="105" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Kavela boyu ' + l + ' mm · iki kör delik</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Derinlik stoperi ve tutkal payı">' +
      '<rect x="34" y="42" width="152" height="38" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<rect x="34" y="54" width="90" height="14" fill="#8b5a2b" stroke="#193830" stroke-width="1.5"/>' +
      '<rect x="124" y="54" width="16" height="14" fill="#5fb0e5" fill-opacity="0.65" stroke="#1d6fa5" stroke-width="1.5"/>' +
      '<text x="132" y="34" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#1d6fa5">+' + p + ' mm pay</text>' +
      '<text x="110" y="102" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">2. Delik = ' + l + ' − ' + a + ' + ' + p + ' = ' + (l - a + p) + ' mm</text>' +
     '</svg>'
    ];
   }
  },
  cerceve: {
   referenceFace: 'Dış uzun referans kenarı ve düz montaj tablası',
   primaryToolId: 'gonye',
   toleranceNote: 'Çapraz farkı ≤ 1 mm ve 4 köşede 90° gönye teması',
   sketchTitles: ['1. Dış En/Boy ve Gönye Dayama', '2. İki Çıta Enini (2×t) Düşme', '3. İki Dış Çapraz (AC = BD) Kontrolü'],
   buildSvgs: function(row){
    const w = row ? row[1] : 400, h = row ? row[2] : 300, t = row ? row[3] : 25;
    return [
     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Dış en boy ve gönye">' +
      '<rect x="36" y="22" width="148" height="74" fill="none" stroke="#193830" stroke-width="10"/>' +
      '<path d="M36 44 V22 H58" fill="none" stroke="#1d6fa5" stroke-width="3"/>' +
      '<text x="110" y="14" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Dış: ' + w + ' × ' + h + ' mm</text>' +
      '<text x="110" y="112" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#1d6fa5">Gönye topuğunu dış kenara yasla</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="İki çıta kalınlığı düşme">' +
      '<rect x="34" y="22" width="152" height="74" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<rect x="52" y="38" width="116" height="42" fill="#ffffff" stroke="#1d6fa5" stroke-width="2"/>' +
      '<text x="43" y="62" text-anchor="middle" font-size="9" font-family="monospace" fill="#c94a27">' + t + '</text>' +
      '<text x="177" y="62" text-anchor="middle" font-size="9" font-family="monospace" fill="#c94a27">' + t + '</text>' +
      '<text x="110" y="63" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#1d6fa5">İç = ' + (w - 2 * t) + ' × ' + (h - 2 * t) + '</text>' +
      '<text x="110" y="112" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Her eksende 2×' + t + ' mm çıta düşülür</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Çapraz AC ve BD kontrolü">' +
      '<rect x="40" y="22" width="140" height="72" fill="#f7efe2" stroke="#193830" stroke-width="2"/>' +
      '<line x1="40" y1="22" x2="180" y2="94" stroke="#c94a27" stroke-width="2" stroke-dasharray="4 2"/>' +
      '<line x1="180" y1="22" x2="40" y2="94" stroke="#1d6fa5" stroke-width="2" stroke-dasharray="4 2"/>' +
      '<text x="34" y="20" font-size="9.5" font-family="monospace" fill="#193830">A</text>' +
      '<text x="182" y="20" font-size="9.5" font-family="monospace" fill="#193830">B</text>' +
      '<text x="182" y="102" font-size="9.5" font-family="monospace" fill="#193830">C</text>' +
      '<text x="34" y="102" font-size="9.5" font-family="monospace" fill="#193830">D</text>' +
      '<text x="110" y="114" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Fark = |AC − BD| + 4 köşe gönye</text>' +
     '</svg>'
    ];
   }
  },
  cekmece: {
   referenceFace: 'Gövde sol ve sağ iç yan yüzleri (ray ekseni)',
   primaryToolId: 'freze',
   toleranceNote: '±0,5 mm ray boşluğu · çekmece sürtmeden akıcı kaymalı',
   sketchTitles: ['1. Gövde İç Açıklığını Ölç', '2. Sol + Sağ Ray Boşluğu (2×r)', '3. İki Yan Kalınlığı (2×t) ve Ön Parça'],
   buildSvgs: function(row){
    const w = row ? row[1] : 400, r = row ? row[2] : 12, t = row ? row[3] : 15;
    return [
     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Gövde iç açıklığı">' +
      '<rect x="20" y="24" width="16" height="72" fill="#cfa36a" stroke="#193830" stroke-width="2"/>' +
      '<rect x="184" y="24" width="16" height="72" fill="#cfa36a" stroke="#193830" stroke-width="2"/>' +
      '<line x1="36" y1="60" x2="184" y2="60" stroke="#1d6fa5" stroke-width="2"/>' +
      '<polygon points="36,60 44,56 44,64" fill="#1d6fa5"/><polygon points="184,60 176,56 176,64" fill="#1d6fa5"/>' +
      '<text x="110" y="52" text-anchor="middle" font-size="10" font-family="monospace" fill="#1d6fa5">İç açıklık: ' + w + ' mm</text>' +
      '<text x="110" y="110" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Ön ve arka uçtan paralel ölç</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Sol ve sağ ray boşluğu">' +
      '<rect x="20" y="24" width="14" height="72" fill="#cfa36a" stroke="#193830" stroke-width="1.8"/>' +
      '<rect x="186" y="24" width="14" height="72" fill="#cfa36a" stroke="#193830" stroke-width="1.8"/>' +
      '<rect x="34" y="48" width="14" height="24" fill="#e04826" fill-opacity="0.35" stroke="#c94a27"/>' +
      '<rect x="172" y="48" width="14" height="24" fill="#e04826" fill-opacity="0.35" stroke="#c94a27"/>' +
      '<rect x="48" y="34" width="124" height="52" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<text x="110" y="64" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Kutu = ' + fmtNum(w - 2 * r) + ' mm</text>' +
      '<text x="110" y="110" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#c94a27">Sol ' + fmtNum(r) + ' + Sağ ' + fmtNum(r) + ' = ' + fmtNum(2 * r) + ' mm ray payı</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="İki yan arası ön parça">' +
      '<rect x="42" y="28" width="16" height="60" fill="#d4a76a" stroke="#193830" stroke-width="2"/>' +
      '<rect x="162" y="28" width="16" height="60" fill="#d4a76a" stroke="#193830" stroke-width="2"/>' +
      '<rect x="58" y="34" width="104" height="48" fill="#cfe9d6" stroke="#193830" stroke-width="2"/>' +
      '<text x="110" y="62" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Ön = ' + fmtNum(w - 2 * r - 2 * t) + ' mm</text>' +
      '<text x="110" y="108" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Kutu eni − 2×' + t + ' mm yan</text>' +
     '</svg>'
    ];
   }
  },
  masa: {
   referenceFace: 'Üst tabla alt referans yüzü ve ayak dış gönye yüzleri',
   primaryToolId: 'planya',
   toleranceNote: 'Ayaklar eşit boyda · dört köşede eşit taşma ve gönyeli kayıt',
   sketchTitles: ['1. Tabla Kalınlığını Ayır (h − t)', '2. Taşma ve Ayak Payı 2×(e + b)', '3. Uzun ve Kısa Kayıt Eşleştirme'],
   buildSvgs: function(row){
    const w = row ? row[1] : 1200, d = row ? row[2] : 650, h = row ? row[3] : 750, t = row ? row[4] : 40, b = row ? row[5] : 80, e = row ? row[6] : 50;
    return [
     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Tabla ve ayak yüksekliği">' +
      '<rect x="26" y="26" width="168" height="14" rx="2" fill="#c99559" stroke="#193830" stroke-width="2"/>' +
      '<rect x="44" y="40" width="14" height="54" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<rect x="162" y="40" width="14" height="54" fill="#e8c38a" stroke="#193830" stroke-width="2"/>' +
      '<line x1="204" y1="26" x2="204" y2="94" stroke="#1d6fa5" stroke-width="1.8"/>' +
      '<text x="110" y="72" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Ayak = ' + h + ' − ' + t + ' = ' + (h - t) + ' mm</text>' +
      '<text x="110" y="110" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#1d6fa5">Toplam yükseklik − tabla kalınlığı</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Taşma ve ayak payı">' +
      '<rect x="20" y="28" width="180" height="58" fill="#f3dfc0" stroke="#193830" stroke-width="2" stroke-dasharray="4 2"/>' +
      '<rect x="36" y="40" width="16" height="16" fill="#c99559" stroke="#193830" stroke-width="1.8"/>' +
      '<rect x="168" y="40" width="16" height="16" fill="#c99559" stroke="#193830" stroke-width="1.8"/>' +
      '<line x1="52" y1="48" x2="168" y2="48" stroke="#1d6fa5" stroke-width="3"/>' +
      '<text x="110" y="74" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#1d6fa5">Kayıt = Kenar − 2×(' + e + '+' + b + ')</text>' +
      '<text x="110" y="108" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Dört kenarda eşit taşma ' + e + ' mm</text>' +
     '</svg>',

     '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" role="img" aria-label="Uzun ve kısa kayıt eşleştirme">' +
      '<rect x="40" y="24" width="140" height="66" fill="none" stroke="#193830" stroke-width="2"/>' +
      '<rect x="34" y="18" width="14" height="14" fill="#c99559" stroke="#193830" stroke-width="1.5"/>' +
      '<rect x="172" y="18" width="14" height="14" fill="#c99559" stroke="#193830" stroke-width="1.5"/>' +
      '<rect x="34" y="82" width="14" height="14" fill="#c99559" stroke="#193830" stroke-width="1.5"/>' +
      '<rect x="172" y="82" width="14" height="14" fill="#c99559" stroke="#193830" stroke-width="1.5"/>' +
      '<text x="110" y="52" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Uzun: ' + (w - 2 * (e + b)) + ' mm</text>' +
      '<text x="110" y="68" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#1d6fa5">Kısa: ' + (d - 2 * (e + b)) + ' mm</text>' +
      '<text x="110" y="112" text-anchor="middle" font-size="9.5" font-family="monospace" fill="#193830">Kayıtlar ayakların arasına 90° oturur</text>' +
     '</svg>'
    ];
   }
  }
 };

 function resolveToolInfo(toolId){
  const arac = window.TALAS && window.TALAS.araclar && window.TALAS.araclar.TOOLS;
  const mod = getPowerToolModules().find(m => m.id === toolId);
  const t = arac && arac[toolId];
  return {
   id: toolId,
   name: t ? t.name : toolId,
   category: t ? t.category : 'Atölye Aleti',
   ppe: t && Array.isArray(t.ppe) ? t.ppe.slice() : ['🥽 Gözlük'],
   safetyTip: t && Array.isArray(t.safety) && t.safety[0] ? t.safety[0] : (mod ? mod.how : 'Parçayı sabitleyip referans kenarını koru.')
  };
 }

 function buildThreeSketchGuide(trackId, levelIdx, opts){
  const track = getTrackById(trackId);
  const meta = GUIDE_META[trackId];
  if(!track || !meta){
   return { ok: false, error: 'Bilinmeyen bölüm kimliği: ' + trackId };
  }
  const idx = clampLevelIdx(levelIdx, track);
  const lvls = getLevels();
  const rules = getTierRules();
  const rule = rules[idx] || DEFAULT_TIER_RULES[idx] || DEFAULT_TIER_RULES[0];
  const row = track.rows && track.rows[idx] ? track.rows[idx] : null;
  const svgs = meta.buildSvgs(row);
  const steps = Array.isArray(track.steps) ? track.steps : ['', '', ''];

  const sketches = [0, 1, 2].map(i => ({
   step: i + 1,
   title: meta.sketchTitles[i],
   caption: steps[i] || meta.sketchTitles[i],
   svg: svgs[i]
  }));

  return {
   ok: true,
   trackId: track.id,
   trackName: track.name,
   skillId: track.skillId,
   skill: track.skill,
   levelIdx: idx,
   levelName: lvls[idx] || rule.name,
   rowName: row ? row[0] : '',
   referenceFace: meta.referenceFace,
   tool: resolveToolInfo(meta.primaryToolId),
   difficulty: {
    levelIdx: idx,
    label: lvls[idx] || rule.name,
    help: rule.help,
    ghost: !!rule.ghost,
    arrows: !!rule.arrows,
    liveMeasure: !!rule.liveMeasure,
    faultySample: !!rule.faultySample,
    orderSheetOnly: !!rule.orderSheetOnly
   },
   successCriterion: rule.proof + ' (' + meta.toleranceNote + ')',
   sketches,
   preservesPracticeState: true
  };
 }

 // ============================================================================
 // 3. TAHMIN -> DENE -> HATA ACIKLAMASI -> FARKLI OLCUYLE TEKRAR DONGUSU
 // ============================================================================
 function evaluateTrackRow(track, row){
  const out = track.task(row);
  const note = out[0];
  const summary = out[1];
  const fields = out[2].map((f, idx) => ({
   index: idx,
   label: f[0],
   expected: Number(f[1]),
   hint: f[2]
  }));
  return { note, summary, fields };
 }

 function generateVariant(trackId, baseRow, opts){
  const track = getTrackById(trackId);
  if(!track || !Array.isArray(baseRow) || baseRow.length < 2){
   return { ok: false, error: 'Varyant üretimi için geçerli bölüm ve temel satır gereklidir.' };
  }
  const seed = Math.max(1, Math.floor(Number(opts && opts.seed) || 1));
  const variantRow = baseRow.slice();
  const changedDimensions = [];

  if(trackId === 'raf'){
   // [name, s, l, k, n]
   const s = Number(baseRow[1]), l = Number(baseRow[2]), k = Number(baseRow[3]), n = Number(baseRow[4]);
   const deltaL = 15 + ((seed * 17) % 40); // +15..+54 mm
   const newL = l + deltaL;
   const newK = k === 3 ? (seed % 2 === 1 ? 4 : 3) : 3;
   const newN = n;
   const minNeeded = newN * (newL + newK) + 45 + (seed * 15);
   const newS = Math.max(s + newN * deltaL + 25, minNeeded);
   variantRow[0] = baseRow[0] + ' · Varyant #' + seed;
   variantRow[1] = newS;
   variantRow[2] = newL;
   variantRow[3] = newK;
   variantRow[4] = newN;
   changedDimensions.push('Stok: ' + s + ' → ' + newS + ' mm', 'Parça boyu: ' + l + ' → ' + newL + ' mm');
   if(newK !== k) changedDimensions.push('İz (kerf): ' + k + ' → ' + newK + ' mm');
  }else if(trackId === 'kutu'){
   // [name, t, l, a, p, n]
   const t = Number(baseRow[1]), l = Number(baseRow[2]), a = Number(baseRow[3]), p = Number(baseRow[4]), n = Number(baseRow[5]);
   const newT = t + 2 * (1 + (seed % 3)); // cift sayi kalir
   const newL = l + 10;
   const newA = a + 2 + (seed % 3);
   const newP = p + (seed % 2 === 1 ? 1 : 0);
   const newN = n + 2;
   variantRow[0] = baseRow[0] + ' · Varyant #' + seed;
   variantRow[1] = newT;
   variantRow[2] = newL;
   variantRow[3] = newA;
   variantRow[4] = newP;
   variantRow[5] = newN;
   changedDimensions.push('Uç en: ' + t + ' → ' + newT + ' mm', 'Kavela boyu: ' + l + ' → ' + newL + ' mm', 'Adet: ' + n + ' → ' + newN);
  }else if(trackId === 'cerceve'){
   // [name, w, h, t, a, b]
   const w = Number(baseRow[1]), h = Number(baseRow[2]), t = Number(baseRow[3]), a = Number(baseRow[4]), b = Number(baseRow[5]);
   const newW = w + 30 + (seed * 10);
   const newH = h + 20 + (seed * 10);
   const newT = t + 4 + (seed % 4);
   const diag = Math.round(Math.hypot(newW, newH));
   const oldDiff = Math.abs(a - b);
   const newDiff = oldDiff === 2 ? 4 : 2;
   const newA = diag + Math.floor(newDiff / 2);
   const newB = diag - Math.ceil(newDiff / 2);
   variantRow[0] = baseRow[0] + ' · Varyant #' + seed;
   variantRow[1] = newW;
   variantRow[2] = newH;
   variantRow[3] = newT;
   variantRow[4] = newA;
   variantRow[5] = newB;
   changedDimensions.push('Dış: ' + w + '×' + h + ' → ' + newW + '×' + newH + ' mm', 'Çıta: ' + t + ' → ' + newT + ' mm');
  }else if(trackId === 'cekmece'){
   // [name, w, r, t, n]
   const w = Number(baseRow[1]), r = Number(baseRow[2]), t = Number(baseRow[3]), n = Number(baseRow[4]);
   const newW = w + 35 + (seed * 15);
   const newR = r;
   const newT = t + 2;
   const newN = n + 1;
   variantRow[0] = baseRow[0] + ' · Varyant #' + seed;
   variantRow[1] = newW;
   variantRow[2] = newR;
   variantRow[3] = newT;
   variantRow[4] = newN;
   changedDimensions.push('İç açıklık: ' + w + ' → ' + newW + ' mm', 'Yan kalınlık: ' + t + ' → ' + newT + ' mm', 'Çekmece adedi: ' + n + ' → ' + newN);
  }else if(trackId === 'masa'){
   // [name, w, d, h, t, b, e]
   const w = Number(baseRow[1]), d = Number(baseRow[2]), h = Number(baseRow[3]), t = Number(baseRow[4]), b = Number(baseRow[5]), e = Number(baseRow[6]);
   const newW = w + 50 + (seed * 20);
   const newD = d + 30 + (seed * 10);
   const newH = h + 15 + (seed * 5);
   const newT = t + 4;
   variantRow[0] = baseRow[0] + ' · Varyant #' + seed;
   variantRow[1] = newW;
   variantRow[2] = newD;
   variantRow[3] = newH;
   variantRow[4] = newT;
   variantRow[5] = b;
   variantRow[6] = e;
   changedDimensions.push('Tabla: ' + w + '×' + d + ' → ' + newW + '×' + newD + ' mm', 'Yükseklik: ' + h + ' → ' + newH + ' mm');
  }

  const evaluated = evaluateTrackRow(track, variantRow);
  const isDifferentSize = JSON.stringify(variantRow.slice(1)) !== JSON.stringify(baseRow.slice(1));

  return {
   ok: true,
   trackId,
   seed,
   baseRow: baseRow.slice(),
   variantRow,
   changedDimensions,
   note: evaluated.note,
   summary: evaluated.summary,
   fields: evaluated.fields,
   isDifferentSize
  };
 }

 function diagnoseFieldError(trackId, row, field, entered){
  const expected = field.expected;
  const delta = Number((entered - expected).toFixed(2));
  const dirText = delta > 0 ? ('+' + fmtNum(delta) + ' mm fazla') : (fmtNum(Math.abs(delta)) + ' mm eksik');
  let diagnosis = 'Girilen değer (' + fmtNum(entered) + ') beklenenden (' + fmtNum(expected) + ') ' + dirText + '.';

  if(trackId === 'raf'){
   const s = row[1], l = row[2], k = row[3], n = row[4];
   if(field.index === 2 && Math.abs(entered - (s - n * l)) < 0.01){
    diagnosis = 'Testere izini (kerf) çıkarmayı unuttun! ' + n + ' kesimde toplam ' + (n * k) + ' mm talaş kaybı oluşur; kalan stok ' + fmtNum(expected) + ' mm olur.';
   }else if(field.index === 1 && Math.abs(entered - k) < 0.01 && n > 1){
    diagnosis = 'Yalnızca tek kesim izini (' + k + ' mm) aldın; ' + n + ' ayrı kesim için ' + n + ' × ' + k + ' = ' + (n * k) + ' mm hesaplamalısın.';
   }
  }else if(trackId === 'kutu'){
   const t = row[1], l = row[2], a = row[3], p = row[4], n = row[5];
   if(field.index === 1 && Math.abs(entered - (l - a)) < 0.01){
    diagnosis = 'İkinci kör deliğe +' + p + ' mm stoper/tutkal payı eklemeyi unuttun! Paysız delikte kavela dibe dayanır ve birleşim omzu açık kalır.';
   }else if(field.index === 0 && Math.abs(entered - t) < 0.01){
    diagnosis = 'Tam uç genişliğini (' + t + ' mm) girdin; merkez çizgisi uç eninin yarısıdır (t / 2 = ' + fmtNum(expected) + ' mm).';
   }else if(field.index === 2 && Math.abs(entered - n) < 0.01){
    diagnosis = 'Her kavela iki parçaya birden girer; ' + n + ' kavela için toplam ' + (n * 2) + ' kör delik gerekir.';
   }
  }else if(trackId === 'cerceve'){
   const w = row[1], h = row[2], t = row[3];
   if(field.index === 0 && Math.abs(entered - (w - t)) < 0.01){
    diagnosis = 'Yalnızca tek çıta kalınlığını (' + t + ' mm) düşmüşsün; sağ ve sol olmak üzere 2×' + t + ' mm düşmelisin.';
   }else if(field.index === 1 && Math.abs(entered - (h - t)) < 0.01){
    diagnosis = 'Üst ve alt olmak üzere iki çıta kalınlığını (2×' + t + ' mm) düşmelisin.';
   }
  }else if(trackId === 'cekmece'){
   const w = row[1], r = row[2], t = row[3];
   if(field.index === 0 && Math.abs(entered - (w - r)) < 0.01){
    diagnosis = 'Yalnız tek ray boşluğunu (' + fmtNum(r) + ' mm) düşmüşsün; ray hem solda hem sağda olduğu için 2×' + fmtNum(r) + ' mm düşülür.';
   }else if(field.index === 1 && Math.abs(entered - (w - 2 * r)) < 0.01){
    diagnosis = 'Ön parça iki yanın arasına girdiği için kutu dış eninden iki yan kalınlığını (2×' + t + ' mm) ayrıca düşmelisin.';
   }
  }else if(trackId === 'masa'){
   const w = row[1], d = row[2], h = row[3], t = row[4], b = row[5], e = row[6];
   if(field.index === 0 && Math.abs(entered - h) < 0.01){
    diagnosis = 'Toplam yüksekliği (' + h + ' mm) doğrudan yazdın; tabla kalınlığını (' + t + ' mm) düşerek ayak boyunu bulmalısın.';
   }else if(field.index === 1 && Math.abs(entered - (w - (e + b))) < 0.01){
    diagnosis = 'Taşma ve ayak payını tek uçtan düşmüşsün; iki uç için 2×(' + e + '+' + b + ') düşmelisin.';
   }else if(field.index === 2 && Math.abs(entered - (d - (e + b))) < 0.01){
    diagnosis = 'Kısa kenarda da her iki uçtaki taşma ve ayak kalınlığını 2×(' + e + '+' + b + ') düşmelisin.';
   }
  }

  return {
   fieldIndex: field.index,
   label: field.label,
   entered,
   expected,
   delta,
   diagnosis,
   hint: field.hint
  };
 }

 function parseValuesForFields(rawValues, fields){
  if(Array.isArray(rawValues)){
   if(rawValues.length < fields.length) return null;
   const parsed = [];
   for(let i = 0; i < fields.length; i++){
    const v = parseDecimal(rawValues[i]);
    if(v === null) return null;
    parsed.push(v);
   }
   return parsed;
  }
  if(rawValues && typeof rawValues === 'object'){
   const parsed = [];
   for(let i = 0; i < fields.length; i++){
    const byIdx = rawValues[i];
    const byLbl = rawValues[fields[i].label];
    const v = parseDecimal(byIdx !== undefined ? byIdx : byLbl);
    if(v === null) return null;
    parsed.push(v);
   }
   return parsed;
  }
  return null;
 }

 function createPracticeLoop(trackId, levelIdx, opts){
  const track = getTrackById(trackId);
  if(!track){
   return { ok: false, error: 'Bilinmeyen bölüm: ' + trackId };
  }
  const idx = clampLevelIdx(levelIdx, track);
  const lvls = getLevels();
  const baseRow = track.rows[idx].slice();
  const baseEval = evaluateTrackRow(track, baseRow);
  const loopOpts = opts || {};

  const state = {
   trackId: track.id,
   trackName: track.name,
   levelIdx: idx,
   levelName: lvls[idx] || ('Seviye ' + (idx + 1)),
   phase: 'predict', // predict -> try -> retryVariant -> completed
   baseRow,
   baseNote: baseEval.note,
   baseSummary: baseEval.summary,
   baseFields: baseEval.fields,
   prediction: null,
   tryAttempts: [],
   lastErrorExplanations: [],
   activeVariant: null,
   retryAttempts: [],
   transferProven: false,
   guideOpen: false,
   guideViewCount: 0,
   returnToken: loopOpts.returnToken || null
  };

  function getState(){
   return deepClone(state);
  }

  // Kilavuza donus aktif uygulama durumunu ASLA sifirlamaz!
  function openGuide(){
   state.guideOpen = true;
   state.guideViewCount += 1;
   return buildThreeSketchGuide(state.trackId, state.levelIdx);
  }

  function closeGuide(){
   state.guideOpen = false;
   return getState();
  }

  function submitPrediction(rawValues){
   const parsed = parseValuesForFields(rawValues, state.baseFields);
   if(!parsed){
    return { ok: false, error: 'Tüm tahmin alanlarına geçerli sayısal değer girilmelidir.', phase: state.phase };
   }
   state.prediction = {
    values: parsed,
    submittedAt: nowIso()
   };
   state.phase = 'try';
   return {
    ok: true,
    phase: state.phase,
    prediction: deepClone(state.prediction),
    baseSummary: state.baseSummary,
    expectedFieldCount: state.baseFields.length
   };
  }

  function submitTry(rawValues){
   if(!state.prediction){
    return { ok: false, error: 'Önce tahmin (predict) adımını tamamlamalısın.', phase: state.phase };
   }
   const parsed = parseValuesForFields(rawValues, state.baseFields);
   if(!parsed){
    return { ok: false, error: 'Tüm deneme alanlarına geçerli sayısal değer girilmelidir.', phase: state.phase };
   }

   const fieldResults = [];
   const errorExplanations = [];
   let allOk = true;

   state.baseFields.forEach((f, i) => {
    const ok = Math.abs(parsed[i] - f.expected) <= 0.01;
    fieldResults.push({
     index: i,
     label: f.label,
     predicted: state.prediction.values[i],
     entered: parsed[i],
     expected: f.expected,
     ok
    });
    if(!ok){
     allOk = false;
     errorExplanations.push(diagnoseFieldError(state.trackId, state.baseRow, f, parsed[i]));
    }
   });

   const attemptRecord = {
    attemptNo: state.tryAttempts.length + 1,
    values: parsed,
    passed: allOk,
    errorExplanations: deepClone(errorExplanations),
    at: nowIso()
   };
   state.tryAttempts.push(attemptRecord);
   state.lastErrorExplanations = deepClone(errorExplanations);

   if(!allOk){
    const nextSeed = state.tryAttempts.length + state.retryAttempts.length;
    state.activeVariant = generateVariant(state.trackId, state.baseRow, { seed: nextSeed });
    state.phase = 'retryVariant';
    return {
     ok: true,
     passed: false,
     phase: state.phase,
     fieldResults,
     errorExplanations,
     needsRetryVariant: true,
     variant: deepClone(state.activeVariant)
    };
   }

   state.phase = 'try_passed';
   return {
    ok: true,
    passed: true,
    phase: state.phase,
    fieldResults,
    errorExplanations: [],
    needsRetryVariant: false,
    canVerifyTransfer: true
   };
  }

  function startRetryVariant(seed){
   if(!state.prediction || state.tryAttempts.length === 0){
    return { ok: false, error: 'Varyant tekrarı için önce tahmin ve deneme adımını tamamlamalısın.', phase: state.phase };
   }
   const chosenSeed = seed || (state.retryAttempts.length + state.tryAttempts.length + 1);
   state.activeVariant = generateVariant(state.trackId, state.baseRow, { seed: chosenSeed });
   state.phase = 'retryVariant';
   return {
    ok: true,
    phase: state.phase,
    variant: deepClone(state.activeVariant)
   };
  }

  function submitRetryVariant(rawValues){
   if(!state.prediction || state.tryAttempts.length === 0){
    return { ok: false, error: 'Önce tahmin ve deneme adımlarını tamamlamalısın.', phase: state.phase };
   }
   if(!state.activeVariant){
    startRetryVariant();
   }
   const variant = state.activeVariant;
   const parsed = parseValuesForFields(rawValues, variant.fields);
   if(!parsed){
    return { ok: false, error: 'Yeni varyant ölçüleri için tüm alanlara geçerli sayısal değer girilmelidir.', phase: state.phase };
   }

   // Eski olcunun ezberlenmis yanitini girdi mi kontrolu
   const memorizedOldAnswer = state.baseFields.every((f, i) => Math.abs(parsed[i] - f.expected) <= 0.01);

   const fieldResults = [];
   const errorExplanations = [];
   let allOk = true;

   variant.fields.forEach((f, i) => {
    const ok = Math.abs(parsed[i] - f.expected) <= 0.01;
    fieldResults.push({
     index: i,
     label: f.label,
     entered: parsed[i],
     expected: f.expected,
     ok
    });
    if(!ok){
     allOk = false;
     const diag = diagnoseFieldError(state.trackId, variant.variantRow, f, parsed[i]);
     if(memorizedOldAnswer){
      diag.diagnosis = 'Eski ölçünün sonucunu ezberden girdin! Yeni parça ölçüleriyle (' + variant.summary + ') yeniden hesaplamalısın.';
     }
     errorExplanations.push(diag);
    }
   });

   state.retryAttempts.push({
    attemptNo: state.retryAttempts.length + 1,
    seed: variant.seed,
    values: parsed,
    passed: allOk,
    memorizedOldAnswer,
    errorExplanations: deepClone(errorExplanations),
    at: nowIso()
   });
   state.lastErrorExplanations = deepClone(errorExplanations);

   if(allOk){
    state.transferProven = true;
    state.phase = 'completed';
    if(state.returnToken && returnSessions[state.returnToken]){
     recordLessonOutcome(state.returnToken, {
      trackId: state.trackId,
      levelIdx: state.levelIdx,
      transferProven: true,
      tryCount: state.tryAttempts.length,
      retryCount: state.retryAttempts.length,
      completedAt: nowIso()
     });
    }
    return {
     ok: true,
     passed: true,
     transferProven: true,
     phase: state.phase,
     variant: deepClone(variant),
     fieldResults,
     errorExplanations: []
    };
   }

   return {
    ok: true,
    passed: false,
    transferProven: false,
    memorizedOldAnswer,
    phase: state.phase,
    variant: deepClone(variant),
    fieldResults,
    errorExplanations
   };
  }

  return {
   getState,
   openGuide,
   closeGuide,
   predict: submitPrediction,
   submitPrediction,
   tryAttempt: submitTry,
   submitTry,
   startRetryVariant,
   retryVariant: submitRetryVariant,
   submitRetry: submitRetryVariant,
   submitRetryVariant
  };
 }

 // ============================================================================
 // 4. KATI PUAN AYRIMI: HESAP/PLAN PUANI vs 3B UYGULAMA KANIT PUANI
 // ============================================================================
 function getSeparatedScores(kayitApi){
  const K = kayitApi || (window.TALAS && window.TALAS.kayit);
  const trackList = getTracks();
  const trackIds = trackList.length ? trackList.map(t => t.id) : ['raf', 'kutu', 'cerceve', 'cekmece', 'masa'];

  const planByTrack = {};
  const proofByTrack = {};
  let planTotal = 0;
  let proofTotal = 0;
  const planMax = trackIds.length * 5;
  const proofMax = trackIds.length * 5;

  trackIds.forEach(id => {
   const p = K && typeof K.getPlan === 'function' ? Number(K.getPlan(id) || 0) : 0;
   const k = K && typeof K.getProof === 'function' ? Number(K.getProof(id) || 0) : 0;
   planByTrack[id] = p;
   proofByTrack[id] = k;
   planTotal += p;
   proofTotal += k;
  });

  const toolScores = K && typeof K.getAllToolScores === 'function' ? K.getAllToolScores() : [];
  const toolTheoryByTool = {};
  const toolPracticeByTool = {};
  let aletTeoriPuani = 0;
  let aletPratikPuani = 0;
  const aletTeoriMaks = ELECTRIC_TOOL_IDS.length * 30;
  const aletPratikMaks = ELECTRIC_TOOL_IDS.length * 70;

  ELECTRIC_TOOL_IDS.forEach(tid => {
   const sc = toolScores.find(x => x.id === tid) || { teori: 0, pratik: 0 };
   toolTheoryByTool[tid] = Number(sc.teori || 0);
   toolPracticeByTool[tid] = Number(sc.pratik || 0);
   aletTeoriPuani += toolTheoryByTool[tid];
   aletPratikPuani += toolPracticeByTool[tid];
  });

  const planYuzde = planMax > 0 ? Math.round((planTotal / planMax) * 100) : 0;
  const kanitYuzde = proofMax > 0 ? Math.round((proofTotal / proofMax) * 100) : 0;
  const aletTeoriYuzde = aletTeoriMaks > 0 ? Math.round((aletTeoriPuani / aletTeoriMaks) * 100) : 0;
  const aletPratikYuzde = aletPratikMaks > 0 ? Math.round((aletPratikPuani / aletPratikMaks) * 100) : 0;

  const planExceedsProof = planTotal > proofTotal;

  return {
   hesapPuani: {
    kind: 'hesap_ve_plan',
    label: 'Hesap / Plan Puanı',
    puan: planYuzde,
    planTamamlanan: planTotal,
    planMaks: planMax,
    byTrack: planByTrack,
    aletTeoriPuani,
    aletTeoriMaks,
    aletTeoriYuzde,
    toolTheoryByTool
   },
   uygulamaPuani: {
    kind: 'uc_boyutlu_uygulama_kaniti',
    label: '3B Uygulama Kanıt Puanı',
    puan: kanitYuzde,
    kanitTamamlanan: proofTotal,
    kanitMaks: proofMax,
    byTrack: proofByTrack,
    aletPratikPuani,
    aletPratikMaks,
    aletPratikYuzde,
    toolPracticeByTool
   },
   strictlySeparated: true,
   conflated: false,
   planExceedsProof,
   gapNote: planExceedsProof
    ? 'Hesap/plan aşaması geçildi ancak 3B uygulama kanıtı henüz tamamlanmadı; hesap puanı 3B uygulama kanıtı yerine geçmez.'
    : 'Hesap puanı ile 3B uygulama kanıt puanı birbirinden bağımsız izlenir.',
   summaryLabel: 'Hesap: ' + planTotal + '/' + planMax + ' (%' + planYuzde + ') · 3B Uygulama Kanıtı: ' + proofTotal + '/' + proofMax + ' (%' + kanitYuzde + ')'
  };
 }

 // ============================================================================
 // 5. BAGLAMI KATI SINIRLI YAPAY ZEKA USTASI (askMaster)
 // ============================================================================
 function sanitizeScopedPart(rawPart, strippedKeys){
  if(!rawPart || typeof rawPart !== 'object') return null;
  const out = {};
  Object.keys(rawPart).forEach(k => {
   if(ALLOWED_PART_KEYS.indexOf(k) === -1){
    strippedKeys.push('selectedPart.' + k);
    return;
   }
   const v = rawPart[k];
   if(k === 'netSizeMm' && v && typeof v === 'object'){
    out.netSizeMm = {
     length: parseDecimal(v.length),
     width: parseDecimal(v.width),
     thickness: parseDecimal(v.thickness)
    };
   }else if(k === 'measurements' && v && typeof v === 'object'){
    out.measurements = sanitizeScopedMeasurements(v);
   }else if(typeof v === 'string'){
    out[k] = sanitizeText(v);
   }else if(v !== undefined){
    out[k] = deepClone(v);
   }
  });
  return out;
 }

 function sanitizeScopedMeasurements(rawM){
  if(!rawM || typeof rawM !== 'object') return null;
  if(Array.isArray(rawM)){
   return rawM.map(m => ({
    id: m && m.id ? sanitizeText(m.id) : '',
    label: m && m.label ? sanitizeText(m.label) : '',
    valueMm: m ? parseDecimal(m.valueMm) : null,
    source: m && m.source ? sanitizeText(m.source) : 'bilinmiyor',
    reviewState: m && m.reviewState ? sanitizeText(m.reviewState) : 'bekliyor'
   }));
  }
  const clean = {};
  Object.keys(rawM).forEach(k => {
   const m = rawM[k];
   if(!m || typeof m !== 'object') return;
   clean[k] = {
    id: m.id ? sanitizeText(m.id) : k,
    label: m.label ? sanitizeText(m.label) : k,
    valueMm: parseDecimal(m.valueMm),
    source: m.source ? sanitizeText(m.source) : 'bilinmiyor',
    reviewState: m.reviewState ? sanitizeText(m.reviewState) : 'bekliyor'
   };
  });
  return clean;
 }

 function sanitizeScopedSummary(rawSummary, strippedKeys){
  if(!rawSummary || typeof rawSummary !== 'object') return null;
  const out = {};
  Object.keys(rawSummary).forEach(k => {
   if(ALLOWED_SUMMARY_KEYS.indexOf(k) === -1){
    strippedKeys.push('permittedProjectSummary.' + k);
    return;
   }
   const v = rawSummary[k];
   if(k === 'measurements'){
    out.measurements = sanitizeScopedMeasurements(v);
   }else if(typeof v === 'string'){
    out[k] = sanitizeText(v);
   }else if(v !== undefined){
    out[k] = deepClone(v);
   }
  });
  return out;
 }

 function scopeMasterContext(ctx){
  const strippedKeys = [];
  if(!ctx || typeof ctx !== 'object'){
   return {
    contextUsed: { selectedPart: null, permittedProjectSummary: null },
    strippedKeys
   };
  }
  Object.keys(ctx).forEach(k => {
   if(k !== 'selectedPart' && k !== 'permittedProjectSummary' && k !== 'liveApiAdapter'){
    strippedKeys.push(k);
   }
  });
  const selectedPart = sanitizeScopedPart(ctx.selectedPart, strippedKeys);
  const permittedProjectSummary = sanitizeScopedSummary(ctx.permittedProjectSummary, strippedKeys);
  return {
   contextUsed: {
    selectedPart,
    permittedProjectSummary
   },
   strippedKeys
  };
 }

 function detectUncertainty(contextUsed){
  const uncertainFields = [];
  const part = contextUsed && contextUsed.selectedPart;
  const summary = contextUsed && contextUsed.permittedProjectSummary;

  if(part){
   if(part.source === 'bilinmiyor' || part.source === 'varsayim'){
    uncertainFields.push({ scope: 'selectedPart', field: 'source', label: part.name || part.id || 'Seçili parça', source: part.source, valueMm: null });
   }
   if(part.material === 'belirsiz' || part.material === 'bilinmiyor'){
    uncertainFields.push({ scope: 'selectedPart', field: 'material', label: 'Malzeme', source: 'bilinmiyor', valueMm: null });
   }
   if(part.netSizeMm){
    const dimLabels = { length: 'Boy', width: 'En', thickness: 'Kalınlık' };
    ['length', 'width', 'thickness'].forEach(dk => {
     if(part.netSizeMm[dk] === null || part.netSizeMm[dk] === undefined){
      uncertainFields.push({ scope: 'selectedPart', field: 'netSizeMm.' + dk, label: dimLabels[dk], source: 'bilinmiyor', valueMm: null });
     }
    });
   }
   if(part.measurementSources && typeof part.measurementSources === 'object'){
    Object.keys(part.measurementSources).forEach(mk => {
     const src = part.measurementSources[mk];
     if(src === 'bilinmiyor' || src === 'varsayim'){
      uncertainFields.push({ scope: 'selectedPart', field: mk, label: mk, source: src, valueMm: null });
     }
    });
   }
   if(part.measurements){
    const list = Array.isArray(part.measurements) ? part.measurements : Object.values(part.measurements);
    list.forEach(m => {
     if(m && (m.source === 'bilinmiyor' || m.source === 'varsayim' || m.valueMm === null)){
      uncertainFields.push({ scope: 'selectedPart', field: m.id || m.label, label: m.label || m.id, source: m.valueMm === null ? 'bilinmiyor' : m.source, valueMm: m.valueMm });
     }
    });
   }
  }

  if(summary && summary.measurements){
   const list = Array.isArray(summary.measurements) ? summary.measurements : Object.values(summary.measurements);
   list.forEach(m => {
    if(m && (m.source === 'bilinmiyor' || m.source === 'varsayim' || m.valueMm === null)){
     uncertainFields.push({ scope: 'permittedProjectSummary', field: m.id || m.label, label: m.label || m.id, source: m.valueMm === null ? 'bilinmiyor' : m.source, valueMm: m.valueMm });
    }
   });
  }

  return {
   sourceUncertain: uncertainFields.length > 0,
   uncertainFields
  };
 }

 function buildLocalRuleHint(question, contextUsed, uncertainty, relatedLesson){
  const lines = [];
  const qNorm = normalizeKey(question);
  const part = contextUsed.selectedPart;
  const sum = contextUsed.permittedProjectSummary;

  if(uncertainty.sourceUncertain){
   const names = uncertainty.uncertainFields
    .slice(0, 4)
    .map(u => u.label + ' (' + u.source + ')')
    .join(', ');
   lines.push('Kaynak belirsizliği uyarısı: ' + names + ' ölçüsü/kaynağı doğrulanmamış (bilinmiyor veya varsayım). Kesin kesim veya delik değeri uydurulamaz; işlem öncesi fiziksel ölçümle doğrulamalısın.');
  }

  if(part){
   const sz = part.netSizeMm || {};
   const dimStr = fmtNum(sz.length) + ' × ' + fmtNum(sz.width) + ' × ' + fmtNum(sz.thickness) + ' mm';
   lines.push('Seçili parça (' + (part.name || part.id || 'Parça') + '): ' + dimStr + (part.material ? ' · Malzeme: ' + part.material : '') + '.');
  }else if(sum && sum.title){
   lines.push('İzinli proje özeti: ' + sum.title + '.');
  }

  if(qNorm.indexOf('kerf') !== -1 || qNorm.indexOf('kesim') !== -1 || qNorm.indexOf('testere') !== -1){
   lines.push('Kural ipucu: Testere izini (kerf) daima fire tarafında bırak; her ayrı kesim bıçak kalınlığı kadar stok eksiltir ve dar parçada itme çubuğu kullan.');
  }else if(qNorm.indexOf('kavela') !== -1 || qNorm.indexOf('delik') !== -1 || qNorm.indexOf('matkap') !== -1){
   lines.push('Kural ipucu: Uç yüz merkezini t/2 olarak işaretle; ikinci kör deliğe mutlaka +2 mm tutkal/stoper payı ekle ve parçayı mengeneye sabitle.');
  }else if(qNorm.indexOf('gonye') !== -1 || qNorm.indexOf('capraz') !== -1 || qNorm.indexOf('aci') !== -1){
   lines.push('Kural ipucu: Yalnızca iki çaprazın eşitliği (AC = BD) yeterli değildir; dört köşeyi gönyeyle ve düz yüzeyde burkulma açısından ayrıca kontrol et.');
  }else if(qNorm.indexOf('ray') !== -1 || qNorm.indexOf('cekmece') !== -1 || qNorm.indexOf('freze') !== -1){
   lines.push('Kural ipucu: Çekmece kutu dış eni için iç açıklıktan çift ray boşluğunu (2×r), ön parça boyu için iki yan kalınlığını (2×t) düş; kanal açarken sığ pasolarla ilerle.');
  }else if(qNorm.indexOf('masa') !== -1 || qNorm.indexOf('tezgah') !== -1 || qNorm.indexOf('kayit') !== -1 || qNorm.indexOf('ayak') !== -1){
   lines.push('Kural ipucu: Ayak boyu = toplam yükseklik − tabla kalınlığı; kayıt boyu = kenar − 2×(taşma + ayak kesiti) kuralıyla hesaplanır ve kuru prova ile doğrulanır.');
  }else{
   lines.push('Kural ipucu: İşleme geçmeden düz referans kenarını belirle, ölçü kaynağını doğrula ve kritik bağlantıda artık parçayla deneme kesimi/delimi yap.');
  }

  if(relatedLesson){
   lines.push('İlgili Ustalık Defteri pratiği: ' + relatedLesson.trackName + ' (' + relatedLesson.levelName + ' · ' + relatedLesson.skill + ').');
  }

  return lines.join(' ');
 }

 function askMaster(question, ctx){
  const cleanQuestion = sanitizeText(question);
  const scoped = scopeMasterContext(ctx);
  const contextUsed = scoped.contextUsed;
  const strippedKeys = scoped.strippedKeys;
  const uncertainty = detectUncertainty(contextUsed);

  const bridgeSeed = (contextUsed.permittedProjectSummary && (contextUsed.permittedProjectSummary.activeOperation || contextUsed.permittedProjectSummary.templateId)) || cleanQuestion;
  const relatedLesson = getLessonBridgeForOperation(bridgeSeed);

  const hasLiveApi = !!(ctx && typeof ctx.liveApiAdapter === 'function');
  if(hasLiveApi){
   try{
    const adapterPayload = {
     question: cleanQuestion,
     context: deepClone(contextUsed),
     sourceUncertain: uncertainty.sourceUncertain,
     uncertainFields: deepClone(uncertainty.uncertainFields)
    };
    const res = ctx.liveApiAdapter(adapterPayload);
    if(res && res.ok && typeof res.answer === 'string' && res.answer.trim()){
     let finalAnswer = sanitizeText(res.answer);
     if(uncertainty.sourceUncertain && !/(belirsiz|bilinmiyor|varsayım|doğrula)/i.test(finalAnswer)){
      finalAnswer = 'Not: Bağlamdaki bazı ölçüler bilinmiyor veya varsayım kaynağında; kesim öncesi fiziksel ölçümle doğrulanmalıdır. ' + finalAnswer;
     }
     return {
      mode: 'canli_ai',
      isAiResponse: true,
      label: 'Canlı Yapay Zekâ Ustası',
      provider: res.provider || 'canli_api',
      answer: finalAnswer,
      contextUsed,
      strippedKeys,
      sourceUncertain: uncertainty.sourceUncertain,
      uncertainFields: uncertainty.uncertainFields,
      relatedLesson
     };
    }
   }catch(_){
    // Canli API hatasinda durustce yerel kuralli ipucuna doner
   }
  }

  const lesson=window.TALAS.dersler?.find(p=>p.name===ctx?.lessonName);
  const q=cleanQuestion.toLocaleLowerCase('tr');
  const answer=lesson?(/hata|sorun|olmuyor|boşluk|kayma|neden|bulmuyor/.test(q)?lesson.tip:/kontrol|dene|prova/.test(q)?lesson.check:/hazır|başla|ayar/.test(q)?lesson.prep:/nasıl|kullan|uygula/.test(q)?lesson.doIt:/nedir|işe/.test(q)?lesson.goal:'Bu derste bu sorunun yanıtı yok. Üretici kılavuzunu kontrol et.'):buildLocalRuleHint(cleanQuestion, contextUsed, uncertainty, relatedLesson);
  return {
   mode: 'kuralli_ipucu',
   isAiResponse: false,
   label: HONEST_LOCAL_LABEL,
   answer,
   contextUsed,
   strippedKeys,
   sourceUncertain: uncertainty.sourceUncertain,
   uncertainFields: uncertainty.uncertainFields,
   relatedLesson,
   fallbackFromLiveApi: hasLiveApi
  };
 }

 return {
  HONEST_LOCAL_LABEL,
  getCurriculumCatalog,
  getPowerToolModules,
  getLessonBridgeForOperation,
  enterLessonFromProject,
  recordLessonOutcome,
  returnToProject,
  getActiveReturnSession,
  buildThreeSketchGuide,
  generateVariant,
  createPracticeLoop,
  getSeparatedScores,
  scopeMasterContext,
  detectUncertainty,
  askMaster
 };
})();
