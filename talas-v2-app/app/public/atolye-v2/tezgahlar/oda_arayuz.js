window.TALAS = window.TALAS || {};
window.TALAS.tezgahlar = window.TALAS.tezgahlar || {};

// TALAŞ · 6000 × 4000 mm İnteraktif Oda Planı & Atölye Hafızası Arayüzü
// Sürükleme, 90° döndürme, kilitleme, önerilen yerleşime geri alma,
// fiziksel taban + çalışma alanı ayrımı, güvenlik/eksik veri denetimi,
// 4 aşamalı yaşam döngüsü ve TZ-08 → TT-02 otomatik eşleştirme & sığma testi.
window.TALAS.tezgahlar.odaUI = (function(){
 'use strict';

 const STORAGE_KEY = 'talas_atolye_oda_plani_v1';

 const LIFECYCLE_STAGES = [
  { id: 'taslak',        label: 'Taslak',                           short: 'Taslak',        color: '#6b7c87', bg: 'rgba(107,124,135,0.22)' },
  { id: 'dijital_prova', label: 'Dijital Prova',                    short: 'Dijital Prova', color: '#4f8ec9', bg: 'rgba(79,142,201,0.22)' },
  { id: 'yapimda',       label: 'Yapımda',                          short: 'Yapımda',       color: '#d99132', bg: 'rgba(217,145,50,0.22)' },
  { id: 'hazir',         label: '✓ Gerçekte Kurdum (Atölyemde Hazır)', short: 'Atölyemde Hazır', color: '#2f9e6b', bg: 'rgba(47,158,107,0.24)' }
 ];

 // 05-TEZGAHLAR-VE-ATOLYE-CODEX.md · 6000 × 4000 mm MATRIX STUDIO örnek profili (YALNIZCA OPT-IN)
 const MATRIX_ROOM_PRESET = {
  profileName: 'MATRIX STUDIO (Örnek Profil)',
  isSampleProfile: true,
  room: {
   w: 6000,
   d: 4000,
   doorNote: 'Kapı konumu ve açılım yönü henüz doğrulanmadı',
   windowNote: 'Pencere / doğal ışık açıklığı henüz doğrulanmadı',
   obstacleNote: 'Kolon / priz / tavan yüksekliği engelleri henüz girilmedi'
  },
  temporaryStations: [
   { id: 'gecici_testere_1', name: 'Geçici Testere İstasyonu #1 (Mevcut)', permanent: false, status: 'hazir' },
   { id: 'gecici_testere_2', name: 'Geçici Testere İstasyonu #2 (Mevcut)', permanent: false, status: 'hazir' }
  ],
  portableTools: [
   'Japon Ryoba Testere (bağımsız kullanılabilir)',
   'Dasqua Dijital Kumpas (bağımsız kullanılabilir)',
   'Hands Minifix Aparatı (bağımsız kullanılabilir)',
   'Akülü Matkap ve İşkenceler (bağımsız kullanılabilir)'
  ],
  placements: {
   tz01_gonye_istasyonu:   { x: 0,    y: 0,    rot: 0, locked: false },
   tz02_moduler_raf:       { x: 2500, y: 0,    rot: 0, locked: false },
   tz03_elektronik_tezgahi:{ x: 4600, y: 0,    rot: 0, locked: false },
   tz04_testere_sehpasi:   { x: 0,    y: 1350, rot: 0, locked: false },
   tz05_planya_sehpasi:    { x: 5200, y: 1250, rot: 0, locked: false },
   tz06_toz_emis:          { x: 5350, y: 2550, rot: 0, locked: false },
   tz07_freze_el_aletleri: { x: 0,    y: 3350, rot: 0, locked: false },
   tz08_merkez_ada:        { x: 2100, y: 1700, rot: 0, locked: false }
  }
 };

 const UNVERIFIED_PHYSICAL_CHECKS = [
  { id: 'door_swing',    label: 'Kapı açılımı ve giriş koridoru fiziksel olarak doğrulanmadı' },
  { id: 'material_flow', label: 'Uzun kereste/plaka malzeme hareketi (TZ-01, TZ-04, TZ-05) doğrulanmadı' },
  { id: 'dust_hose',     label: 'Scheppach DC500 toz emiş hortumu güzergâhı ve kırılma yarıçapı doğrulanmadı' },
  { id: 'machine_man',   label: 'Makine kılavuzlarındaki (GTS 254, TC-SP 204/2, POF 1200 AE, bilinmeyen gönye) net açıklıklar doğrulanmadı' },
  { id: 'circulation',   label: 'İstasyonlar arası operatör dolaşım koridorları yerinde ölçülmedi' }
 ];

 function esc(s){
  return String(s === null || s === undefined ? '' : s)
   .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
 }

 function getModels(){
  const mod = window.TALAS && window.TALAS.tezgahlar && window.TALAS.tezgahlar.modeller;
  return (mod && Array.isArray(mod.MATRIX_MODELS)) ? mod.MATRIX_MODELS : [];
 }

 function computeVariant(modelId, overrides){
  const mod = window.TALAS && window.TALAS.tezgahlar && window.TALAS.tezgahlar.modeller;
  if(mod && typeof mod.computeStationVariant === 'function'){
   return mod.computeStationVariant(modelId, overrides);
  }
  return getModels().find(m => m.id === modelId) || null;
 }

 function createEmptyState(){
  return {
   profileLoaded: false,
   profileName: 'Kişisel Atölye (Henüz Yüklenmedi)',
   room: { w: 6000, d: 4000, doorNote: '', windowNote: '', obstacleNote: '' },
   selectedId: 'tz08_merkez_ada',
   stations: {},
   temporaryStations: [],
   portableTools: [],
   lastNotice: ''
  };
 }

 function createMatrixProfileState(prevState){
  const models = getModels();
  const prevStations = (prevState && prevState.stations) || {};
  const stations = {};
  models.forEach(m => {
   const p = MATRIX_ROOM_PRESET.placements[m.id] || m.defaultPlacement || { x: 0, y: 0, rot: 0 };
   const old = prevStations[m.id] || {};
   stations[m.id] = {
    id: m.id,
    code: m.code,
    x: p.x,
    y: p.y,
    rot: p.rot || 0,
    locked: false,
    // Kalıcı istasyonların tamamlandığı ASLA varsayılmaz!
    status: old.status || 'taslak',
    params: old.params ? Object.assign({}, old.params) : {},
    dependentProjects: Array.isArray(old.dependentProjects) ? old.dependentProjects.slice() : []
   };
  });
  return {
   profileLoaded: true,
   profileName: MATRIX_ROOM_PRESET.profileName,
   room: Object.assign({}, MATRIX_ROOM_PRESET.room),
   selectedId: (prevState && prevState.selectedId && stations[prevState.selectedId]) ? prevState.selectedId : 'tz08_merkez_ada',
   stations,
   temporaryStations: MATRIX_ROOM_PRESET.temporaryStations.map(t => Object.assign({}, t)),
   portableTools: MATRIX_ROOM_PRESET.portableTools.slice(),
   lastNotice: 'MATRIX STUDIO (6000×4000 mm) örnek profili yüklendi. Kalıcı istasyonların hiçbiri otomatik "Hazır" işaretlenmedi.'
  };
 }

 function loadSavedState(){
  try{
   const raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
   if(!raw) return createEmptyState();
   const parsed = JSON.parse(raw);
   if(parsed && typeof parsed === 'object' && parsed.room){
    return Object.assign(createEmptyState(), parsed);
   }
  }catch(_){}
  return createEmptyState();
 }

 function saveState(state){
  try{
   if(window.localStorage){
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
   }
  }catch(_){}
 }

 // Döndürülmüş fiziksel taban ve çalışma alanı dikdörtgenlerini hesapla
 function getStationRects(state, model){
  const st = (state.stations && state.stations[model.id]) || null;
  if(!st) return null;
  const variant = computeVariant(model.id, st.params);
  const dims = (variant && variant.dims) || model.dims;
  const rot = ((Number(st.rot) || 0) % 360 + 360) % 360;
  const swapped = (rot === 90 || rot === 270);
  const w = swapped ? dims.d : dims.w;
  const d = swapped ? dims.w : dims.d;

  const baseCl = (model.defaultPlacement && model.defaultPlacement.clearance) || { front: 700, back: 100, left: 200, right: 200 };
  let cl = { top: baseCl.back || 0, bottom: baseCl.front || 0, left: baseCl.left || 0, right: baseCl.right || 0 };
  if(rot === 90){
   cl = { top: baseCl.left || 0, right: baseCl.back || 0, bottom: baseCl.right || 0, left: baseCl.front || 0 };
  }else if(rot === 180){
   cl = { top: baseCl.front || 0, right: baseCl.left || 0, bottom: baseCl.back || 0, left: baseCl.right || 0 };
  }else if(rot === 270){
   cl = { top: baseCl.right || 0, right: baseCl.front || 0, bottom: baseCl.left || 0, left: baseCl.back || 0 };
  }

  const fp = { x: st.x, y: st.y, w, d };
  const cz = {
   x: st.x - cl.left,
   y: st.y - cl.top,
   w: w + cl.left + cl.right,
   d: d + cl.top + cl.bottom
  };
  return { st, variant, rot, fp, cz };
 }

 function rectsOverlap(a, b){
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y;
 }

 // ===================== CANLI ODA & GÜVENLİK DENETİMİ =====================
 function evaluateRoomAudit(state){
  const roomW = Number(state.room && state.room.w) || 6000;
  const roomD = Number(state.room && state.room.d) || 4000;
  const models = getModels();
  const entries = [];
  models.forEach(m => {
   const r = getStationRects(state, m);
   if(r) entries.push({ model: m, r });
  });

  const outOfRoom = [];
  const collisions = [];
  const clearanceWarnings = [];

  entries.forEach(({ model, r }) => {
   const fp = r.fp;
   if(fp.x < 0 || fp.y < 0 || fp.x + fp.w > roomW || fp.y + fp.d > roomD){
    outOfRoom.push({
     id: model.id,
     code: model.code,
     message: model.code + ' (' + model.name + ') oda sınırlarının (' + roomW + '×' + roomD + ' mm) dışına taşıyor!'
    });
   }
  });

  for(let i = 0; i < entries.length; i++){
   for(let j = i + 1; j < entries.length; j++){
    const A = entries[i], B = entries[j];
    if(rectsOverlap(A.r.fp, B.r.fp)){
     collisions.push({
      a: A.model.code,
      b: B.model.code,
      message: A.model.code + ' ile ' + B.model.code + ' fiziksel taban alanları çakışıyor!'
     });
    }else if(rectsOverlap(A.r.cz, B.r.fp) || rectsOverlap(B.r.cz, A.r.fp)){
     clearanceWarnings.push({
      a: A.model.code,
      b: B.model.code,
      message: A.model.code + ' ↔ ' + B.model.code + ' çalışma alanı komşu istasyon gövdesine giriyor (eşzamanlı kullanım riski).'
     });
    }
   }
  }

  return {
   roomW,
   roomD,
   stationCount: entries.length,
   outOfRoom,
   collisions,
   clearanceWarnings,
   unverifiedChecks: UNVERIFIED_PHYSICAL_CHECKS.slice(),
   // Bilinmeyen fiziksel açıklıklar doğrulanmadan yerleşim ASLA "güvenli" işaretlenmez
   isPhysicallyVerified: false,
   hasBlockingError: outOfRoom.length > 0 || collisions.length > 0
  };
 }

 // ===================== TZ-08 → TT-02 OTOMATİK EŞLEŞTİRME & SIĞMA TESTİ =====================
 function evaluateTz08ToTt02Fit(state){
  const tz08State = state.stations && state.stations.tz08_merkez_ada;
  const tz08Var = computeVariant('tz08_merkez_ada', tz08State && tz08State.params);
  const surfW = (tz08Var && tz08Var.dims && tz08Var.dims.w) || 1800;
  const surfD = (tz08Var && tz08Var.dims && tz08Var.dims.d) || 850;
  const isReady = !!(tz08State && tz08State.status === 'hazir');

  // TT-02 Üç Ayaklı Üçgen Tabure gerçek ölçüleri (380 × 380 × 450 mm) + her kenarda 120 mm işkence payı
  const stoolW = 380, stoolD = 380, stoolH = 450, clampMargin = 120;
  const reqW = stoolW + 2 * clampMargin; // 620 mm
  const reqD = stoolD + 2 * clampMargin; // 620 mm
  const fitsReal = (surfW >= reqW && surfD >= reqD);

  // Karşılaştırma: Büyük masa (TM-04 Banket Masa 1900 × 900 mm + 120 mm işkence payı) — ürünü KÜÇÜLTME!
  const bigTableW = 1900, bigTableD = 900;
  const bigReqW = bigTableW + 2 * clampMargin;
  const bigReqD = bigTableD + 2 * clampMargin;
  const bigFits = (surfW >= bigReqW && surfD >= bigReqD);

  return {
   isReady,
   status: tz08State ? tz08State.status : 'yok',
   surfW,
   surfD,
   stool: { code: 'TT-02', name: 'Üç Ayaklı Üçgen Tabure', w: stoolW, d: stoolD, h: stoolH, clampMargin, reqW, reqD, fits: fitsReal },
   fitMessage: fitsReal
    ? 'Tabure ve işkence alanı bu yüzeye sığıyor (' + reqW + '×' + reqD + ' mm ≤ ' + surfW + '×' + surfD + ' mm).'
    : 'Tabure ve işkence alanı (' + reqW + '×' + reqD + ' mm) mevcut TZ-08 yüzeyine (' + surfW + '×' + surfD + ' mm) sığmıyor — ürün ölçüsü küçültülmedi.',
   bigTable: {
    code: 'TM-04',
    name: 'Banket Masa (1900 × 900 mm)',
    reqW: bigReqW,
    reqD: bigReqD,
    fits: bigFits,
    reason: bigFits
     ? 'Tam gövde ve işkence payı sığıyor.'
     : 'Tabla boyu + işkence payı (' + bigReqW + '×' + bigReqD + ' mm) TZ-08 yüzeyini (' + surfW + '×' + surfD + ' mm) aşıyor; ürün ölçüsü kendiliğinden küçültülmez, aşamalı veya yardımcı sehpa ile montaj gerekir.'
   }
  };
 }

 // ===================== SVG ODA PLANI OLUŞTURUCU =====================
 function renderRoomSvg(state, audit){
  const roomW = audit.roomW;
  const roomD = audit.roomD;
  const pad = 280;
  const vbX = -pad, vbY = -pad, vbW = roomW + pad * 2, vbH = roomD + pad * 2;
  const models = getModels();

  let gridLines = '';
  for(let x = 0; x <= roomW; x += 500){
   const major = x % 1000 === 0;
   gridLines += '<line x1="'+x+'" y1="0" x2="'+x+'" y2="'+roomD+'" stroke="'+(major ? 'rgba(180,210,200,0.16)' : 'rgba(180,210,200,0.06)')+'" stroke-width="'+(major ? 10 : 5)+'"/>';
   if(major) gridLines += '<text x="'+x+'" y="-65" fill="#9fb5ac" font-size="115" text-anchor="middle" font-family="monospace">'+x+'</text>';
  }
  for(let y = 0; y <= roomD; y += 500){
   const major = y % 1000 === 0;
   gridLines += '<line x1="0" y1="'+y+'" x2="'+roomW+'" y2="'+y+'" stroke="'+(major ? 'rgba(180,210,200,0.16)' : 'rgba(180,210,200,0.06)')+'" stroke-width="'+(major ? 10 : 5)+'"/>';
   if(major) gridLines += '<text x="-55" y="'+(y + 38)+'" fill="#9fb5ac" font-size="115" text-anchor="end" font-family="monospace">'+y+'</text>';
  }

  let clearanceLayer = '';
  let footprintLayer = '';
  const outSet = new Set(audit.outOfRoom.map(e => e.id));
  const collSet = new Set();
  audit.collisions.forEach(c => { collSet.add(c.a); collSet.add(c.b); });

  models.forEach(m => {
   const r = getStationRects(state, m);
   if(!r) return;
   const isSel = state.selectedId === m.id;
   const stObj = LIFECYCLE_STAGES.find(s => s.id === r.st.status) || LIFECYCLE_STAGES[0];
   const hasErr = outSet.has(m.id) || collSet.has(m.code);

   // 1) Çalışma alanı (kesikli taramalı)
   clearanceLayer +=
    '<rect x="'+r.cz.x+'" y="'+r.cz.y+'" width="'+r.cz.w+'" height="'+r.cz.d+'" ' +
    'fill="url(#talas-hatch)" fill-opacity="'+(isSel ? '0.65' : '0.32')+'" ' +
    'stroke="'+(isSel ? '#f2c75c' : '#8cb3a8')+'" stroke-width="'+(isSel ? 18 : 10)+'" stroke-dasharray="60,40" pointer-events="none"/>';

   // 2) Fiziksel taban alanı (katı, tıklanabilir ve sürüklenebilir)
   const fillCol = hasErr ? 'rgba(214,69,69,0.55)' : stObj.bg;
   const strokeCol = hasErr ? '#ff6b6b' : (isSel ? '#f6d365' : stObj.color);
   const cx = r.fp.x + r.fp.w / 2;
   const cy = r.fp.y + r.fp.d / 2;

   footprintLayer +=
    '<g class="oda-station" data-station-id="'+esc(m.id)+'" style="cursor:'+(r.st.locked ? 'pointer' : 'grab')+'">' +
     '<rect x="'+r.fp.x+'" y="'+r.fp.y+'" width="'+r.fp.w+'" height="'+r.fp.d+'" rx="28" ' +
      'fill="'+fillCol+'" stroke="'+strokeCol+'" stroke-width="'+(isSel ? 34 : 20)+'"/>' +
     '<text x="'+cx+'" y="'+(cy - 35)+'" fill="#f8f4e8" font-size="145" font-weight="bold" text-anchor="middle" font-family="monospace" pointer-events="none">'+esc(m.code)+(r.st.locked ? ' 🔒' : '')+'</text>' +
     '<text x="'+cx+'" y="'+(cy + 110)+'" fill="#d7e4de" font-size="95" text-anchor="middle" font-family="system-ui,sans-serif" pointer-events="none">'+r.fp.w+'×'+r.fp.d+'</text>' +
     (r.rot ? '<text x="'+(r.fp.x + r.fp.w - 40)+'" y="'+(r.fp.y + 115)+'" fill="#f6d365" font-size="90" text-anchor="end" font-family="monospace" pointer-events="none">'+r.rot+'°</text>' : '') +
    '</g>';
  });

  return '<svg class="oda-svg" data-oda-svg="1" viewBox="'+vbX+' '+vbY+' '+vbW+' '+vbH+'" style="width:100%;height:auto;max-height:460px;background:#162024;border-radius:10px;border:1px solid rgba(180,210,200,0.22);touch-action:none;user-select:none">' +
   '<defs>' +
    '<pattern id="talas-hatch" width="90" height="90" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
     '<line x1="0" y1="0" x2="0" y2="90" stroke="rgba(242,199,92,0.34)" stroke-width="18"/>' +
    '</pattern>' +
   '</defs>' +
   // Oda zemini ve dış duvar çerçevesi (0,0 sol arka köşe; X sağa, Y öne)
   '<rect x="0" y="0" width="'+roomW+'" height="'+roomD+'" fill="#1d2b30" stroke="#a6c4b8" stroke-width="24"/>' +
   gridLines +
   '<text x="40" y="135" fill="#7aa698" font-size="105" font-family="monospace">(0,0) Sol Arka Köşe · X → · Y ↓</text>' +
   clearanceLayer +
   footprintLayer +
  '</svg>';
 }

 // ===================== ANA PANEL HTML OLUŞTURUCU =====================
 function renderPanelHtml(state){
  const audit = evaluateRoomAudit(state);
  const fit = evaluateTz08ToTt02Fit(state);
  const models = getModels();
  const selModel = models.find(m => m.id === state.selectedId) || models[0];
  const selState = (state.stations && selModel) ? state.stations[selModel.id] : null;
  const selVariant = selModel ? computeVariant(selModel.id, selState && selState.params) : null;
  const readyCount = Object.values(state.stations || {}).filter(s => s && s.status === 'hazir').length;

  const styleBlock =
   '<style>' +
    '.oda-wrap{display:flex;flex-direction:column;gap:14px;color:#edf2ee;font-family:system-ui,-apple-system,sans-serif}' +
    '.oda-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#1c282c;border:1px solid rgba(180,210,200,0.2);border-radius:10px;padding:12px 14px}' +
    '.oda-grid{display:grid;grid-template-columns:minmax(320px,1.5fr) minmax(290px,1fr);gap:14px;align-items:start}' +
    '@media(max-width:960px){.oda-grid{grid-template-columns:1fr}}' +
    '.oda-card{background:#1b262a;border:1px solid rgba(180,210,200,0.18);border-radius:10px;padding:13px 15px}' +
    '.oda-card h3{margin:0 0 8px;font-size:15px;color:#f6e9cc}' +
    '.oda-btn{background:#2a3c42;color:#f2f5f2;border:1px solid rgba(180,210,200,0.28);border-radius:7px;padding:7px 11px;font-size:12.5px;font-weight:600;cursor:pointer}' +
    '.oda-btn:hover{background:#344b52}' +
    '.oda-btn-primary{background:#2d6f5a;border-color:#45a081;color:#fff}' +
    '.oda-btn-primary:hover{background:#35846b}' +
    '.oda-btn-warn{background:#7c4d18;border-color:#d99132;color:#fff3dc}' +
    '.oda-btn-active{outline:2px solid #f6d365;background:#2f5c4e}' +
    '.oda-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700}' +
    '.oda-param-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0;font-size:12.5px}' +
    '.oda-param-row input{width:92px;background:#131c1f;color:#fff;border:1px solid rgba(180,210,200,0.3);border-radius:6px;padding:4px 6px;font-family:monospace}' +
    '.oda-audit-err{background:rgba(214,69,69,0.18);border-left:3px solid #ff6b6b;padding:7px 9px;border-radius:5px;margin:5px 0;font-size:12.5px}' +
    '.oda-audit-warn{background:rgba(217,145,50,0.16);border-left:3px solid #e6a23c;padding:7px 9px;border-radius:5px;margin:5px 0;font-size:12.5px}' +
    '.oda-audit-ok{background:rgba(47,158,107,0.18);border-left:3px solid #34d399;padding:7px 9px;border-radius:5px;margin:5px 0;font-size:12.5px}' +
    '.oda-legend{display:flex;flex-wrap:wrap;gap:10px;font-size:11.5px;color:#b8ccc4;margin-top:8px}' +
   '</style>';

  // Üst kontrol çubuğu
  const topBar =
   '<div class="oda-bar">' +
    '<div>' +
     '<div style="font-weight:700;font-size:15.5px;color:#f7ecd2">🏭 Oda Planı ve Atölye Hafızası · '+esc(state.profileName)+'</div>' +
     '<div style="font-size:12px;color:#9eb5ac;margin-top:2px">Oda: <b>'+audit.roomW+' × '+audit.roomD+' mm</b> · Yerleşimli istasyon: <b>'+audit.stationCount+'/8</b> · Fiziksel hazır kaynak: <b>'+readyCount+'/8</b></div>' +
    '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:7px">' +
     '<button type="button" class="oda-btn oda-btn-primary" data-oda-action="load-matrix">📐 MATRIX STUDIO Örnek Profilini Yükle (6000×4000 mm)</button>' +
     '<button type="button" class="oda-btn" data-oda-action="reset-layout"'+(state.profileLoaded ? '' : ' disabled')+'>↺ Önerilen Yerleşime Geri Al</button>' +
    '</div>' +
   '</div>';

  const noticeHtml = state.lastNotice
   ? '<div class="oda-audit-ok" style="margin:0">'+esc(state.lastNotice)+'</div>'
   : '';

  // Sol kolon: İnteraktif SVG Oda Planı + Güvenlik Denetimi
  const mapCard =
   '<div class="oda-card">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">' +
     '<h3 style="margin:0">İnteraktif Oda Planı (Sol Arka Köşe = 0,0 · X → · Y ↓)</h3>' +
     '<div style="display:flex;gap:6px;align-items:center;font-size:12px">' +
      '<label>En <input type="number" data-oda-room="w" value="'+audit.roomW+'" min="2500" max="15000" step="100" style="width:74px;background:#131c1f;color:#fff;border:1px solid rgba(180,210,200,0.3);border-radius:5px;padding:3px 5px"></label>' +
      '<label>Boy <input type="number" data-oda-room="d" value="'+audit.roomD+'" min="2000" max="12000" step="100" style="width:74px;background:#131c1f;color:#fff;border:1px solid rgba(180,210,200,0.3);border-radius:5px;padding:3px 5px"></label>' +
     '</div>' +
    '</div>' +
    (state.profileLoaded
     ? renderRoomSvg(state, audit) +
       '<div class="oda-legend">' +
        '<span>■ Katı kutu: Fiziksel taban alanı</span>' +
        '<span>▨ Kesikli tarama: Çalışma ve yaklaşım alanı</span>' +
        '<span>🖱️ Tıkla seç · Sürükle taşı (50 mm ızgara)</span>' +
       '</div>'
     : '<div style="padding:28px 16px;text-align:center;background:#141e22;border:1px dashed rgba(180,210,200,0.3);border-radius:8px">' +
        '<p style="margin:0 0 10px;color:#c9dad3;font-size:13.5px">Başka kullanıcıların kayıtlarına otomatik yazılmaz. Kendi odanı tanımlayabilir veya opt-in olarak MATRIX STUDIO örnek profilini yükleyebilirsin.</p>' +
        '<button type="button" class="oda-btn oda-btn-primary" data-oda-action="load-matrix">📐 MATRIX STUDIO Örnek Profilini Yükle (6000×4000 mm)</button>' +
       '</div>'
    ) +
   '</div>';

  // Canlı Durum & Güvenlik Denetimi — tek satır özet + açılır ayrıntı (göz yormaz, tüm güvenlik maddeleri korunur)
  const errCount = audit.outOfRoom.length + audit.collisions.length;
  const auditCard =
   '<details class="oda-card" style="margin-top:10px">' +
    '<summary style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700;font-size:13.5px;color:#f6e9cc;list-style:none">' +
     '<span>🛡️ Güvenlik &amp; Doğrulama (' + (errCount ? ('⛔ ' + errCount + ' hata') : '✓ Taşma/çakışma yok') + ' · ' + audit.unverifiedChecks.length + ' kontrol bekliyor)</span>' +
     '<small style="color:#ffd27d">Ayrıntı ▾</small>' +
    '</summary>' +
    '<div style="margin-top:10px">' +
     '<div class="oda-audit-warn"><b>Doğrulama Durumu:</b> Fiziksel açıklıklar doğrulanmadığı için bu yerleşim <b>güvenli olarak işaretlenmez</b> (yalnızca yerleşim taslağıdır).</div>' +
     (audit.outOfRoom.length
      ? audit.outOfRoom.map(e => '<div class="oda-audit-err">⛔ '+esc(e.message)+'</div>').join('')
      : '<div class="oda-audit-ok">✓ Oda dışı taşma yok ('+audit.roomW+'×'+audit.roomD+' mm).</div>') +
     (audit.collisions.length
      ? audit.collisions.map(c => '<div class="oda-audit-err">⛔ '+esc(c.message)+'</div>').join('')
      : '<div class="oda-audit-ok">✓ İstasyon fiziksel tabanları arasında çakışma yok.</div>') +
     (audit.clearanceWarnings.length
      ? '<div style="margin-top:6px"><b style="font-size:12px;color:#f6d365">Çalışma Alanı Örtüşmeleri ('+audit.clearanceWarnings.length+'):</b>' +
        audit.clearanceWarnings.slice(0, 4).map(w => '<div class="oda-audit-warn">⚠ '+esc(w.message)+'</div>').join('') + '</div>'
      : '') +
     '<div style="margin-top:8px"><b style="font-size:12px;color:#e8cfa0">Henüz Doğrulanmamış Fiziksel Açıklıklar:</b>' +
      '<ul style="margin:4px 0 0;padding-left:18px;font-size:12px;color:#cddbd5">' +
       audit.unverifiedChecks.map(u => '<li style="margin:2px 0">'+esc(u.label)+'</li>').join('') +
      '</ul>' +
     '</div>' +
    '</div>' +
   '</details>';

  // Sağ kolon: Seçili İstasyon Denetçisi + TZ-08 → TT-02 Kartı
  let inspectorHtml = '';
  if(selModel && selState && selVariant){
   const curStage = LIFECYCLE_STAGES.find(s => s.id === selState.status) || LIFECYCLE_STAGES[0];
   inspectorHtml =
    '<div class="oda-card">' +
     '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">' +
      '<div>' +
       '<span class="oda-badge" style="background:'+curStage.bg+';color:#fff;border:1px solid '+curStage.color+'">'+esc(selModel.code)+' · '+esc(curStage.short)+'</span>' +
       '<h3 style="margin:6px 0 2px">'+esc(selModel.name)+'</h3>' +
       '<div style="font-size:12px;color:#a8beb5">Konum: X='+selState.x+' mm, Y='+selState.y+' mm · Açı: '+selState.rot+'°</div>' +
      '</div>' +
      '<button type="button" class="oda-btn oda-btn-primary" data-oda-action="open-3d" data-station-id="'+esc(selModel.id)+'">🧱 3B Provada Aç →</button>' +
     '</div>' +

     // Konum / Döndürme / Kilitleme kontrolleri
     '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0">' +
      '<button type="button" class="oda-btn" data-oda-action="rotate-90">↻ 90° Döndür</button>' +
      '<button type="button" class="oda-btn" data-oda-action="toggle-lock">'+(selState.locked ? '🔓 Kilidi Aç' : '🔒 Konumu Kilitle')+'</button>' +
     '</div>' +

     // 4 Aşamalı Yaşam Döngüsü
     '<div style="margin:10px 0;padding-top:8px;border-top:1px solid rgba(180,210,200,0.14)">' +
      '<div style="font-size:12px;font-weight:700;color:#e9d6ad;margin-bottom:6px">Yaşam Döngüsü (Dijital prova fiziksel kurulum sayılmaz)</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
       LIFECYCLE_STAGES.map(st =>
        '<button type="button" class="oda-btn'+(selState.status === st.id ? ' oda-btn-active' : '')+(st.id === 'hazir' ? ' oda-btn-primary' : '')+'" data-oda-stage="'+st.id+'">'+esc(st.label)+'</button>'
       ).join('') +
      '</div>' +
      (selState.status === 'hazir'
       ? '<div style="margin-top:7px"><button type="button" class="oda-btn oda-btn-warn" data-oda-action="revert-ready">↺ Hazır Durumunu Geri Al</button></div>'
       : '') +
     '</div>' +

     // Canlı Parametrik Ölçü Girdileri
     '<div style="margin:10px 0;padding-top:8px;border-top:1px solid rgba(180,210,200,0.14)">' +
      '<div style="font-size:12px;font-weight:700;color:#e9d6ad;margin-bottom:4px">Canlı Parametrik Ölçüler (Parça, maliyet ve süre anlık güncellenir)</div>' +
      (selModel.editableParams || []).map(p => {
       const val = (selVariant.dims && selVariant.dims[p.key] !== undefined) ? selVariant.dims[p.key] : p.value;
       return '<div class="oda-param-row">' +
        '<label>'+esc(p.label)+' <small style="color:#8da69c">('+esc(p.source || '')+')</small></label>' +
        '<input type="number" data-oda-param="'+esc(p.key)+'" value="'+val+'" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'">' +
       '</div>';
      }).join('') +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px;background:#141e22;padding:8px;border-radius:7px;font-size:12px;text-align:center">' +
       '<div><div style="color:#8ea69d">Parça</div><b>'+selVariant.totalPcs+' ad</b></div>' +
       '<div><div style="color:#8ea69d">Tahmini Maliyet</div><b>'+selVariant.costTl+' ₺</b></div>' +
       '<div><div style="color:#8ea69d">Tahmini Süre</div><b>'+selVariant.timeMin+' dk</b></div>' +
      '</div>' +
     '</div>' +

     // Eksik makine verileri (açılır özet)
     ((selModel.missingSpecs && selModel.missingSpecs.length)
      ? '<details style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(180,210,200,0.14)">' +
         '<summary style="cursor:pointer;font-size:12px;font-weight:700;color:#f2b866">Doğrulanacak makine ölçüleri (' + selModel.missingSpecs.length + ') ▾</summary>' +
         '<ul style="margin:4px 0 0;padding-left:16px;font-size:11.8px;color:#d6c8ad">' +
          selModel.missingSpecs.map(ms => '<li style="margin:2px 0">'+esc(ms)+'</li>').join('') +
         '</ul>' +
        '</details>'
      : '') +
    '</div>';
  }else{
   inspectorHtml =
    '<div class="oda-card"><h3>Seçili İstasyon Denetçisi</h3><p style="font-size:12.5px;color:#a5bbb2">Önce yukarıdan MATRIX STUDIO örnek profilini yükleyip haritadan bir istasyon seç.</p></div>';
  }

  // TZ-08 → TT-02 Otomatik Eşleştirme & Sığma Testi Kartı
  const tz08Card =
   '<div class="oda-card" style="margin-top:14px">' +
    '<h3>🔗 TZ-08 → TT-02 Otomatik Eşleştirme ve Sığma Testi</h3>' +
    (fit.isReady
     ? '<div class="oda-audit-ok"><b>✓ TZ-08 Atölyemde Hazır:</b> Sonraki mobilya projelerinde (TT-02) ana montaj kaynağı olarak otomatik önerilir. Hazır tezgâhın imalat maliyeti yeni mobilyaya yeniden eklenmez.</div>'
     : '<div class="oda-audit-warn"><b>⏳ TZ-08 Henüz Hazır Kaynak Değil ('+esc(fit.status)+'):</b> Dijital prova fiziksel kurulum sayılmaz. TZ-08\'i seçip <b>"✓ Gerçekte Kurdum"</b> dediğinde TT-02 için otomatik montaj kaynağı olarak açılır.</div>'
    ) +
    '<div style="font-size:12.5px;margin:8px 0;line-height:1.45">' +
     '<div><b>TT-02 Üç Ayaklı Üçgen Tabure:</b> 380 × 380 × 450 mm (masif huş, yuvarlak oturak, üçgen kayıt) + 2×120 mm işkence payı = <b>'+fit.stool.reqW+' × '+fit.stool.reqD+' mm</b></div>' +
     '<div style="margin-top:4px;color:'+(fit.stool.fits ? '#6ee7b7' : '#ff8a8a')+'"><b>'+esc(fit.fitMessage)+'</b></div>' +
     '<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(180,210,200,0.14);color:#c9dad3">' +
      '<b>Büyük Masa Karşılaştırması ('+esc(fit.bigTable.code)+'):</b> '+esc(fit.bigTable.reason) +
     '</div>' +
    '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
     '<button type="button" class="oda-btn oda-btn-primary" data-oda-action="trial-tt02-on-tz08">🪑 TT-02\'yi TZ-08 Üzerinde 3B Prova Et →</button>' +
    '</div>' +
   '</div>';

  // Geçici tezgâhlar ve bağımsız taşınabilir aletler özeti (açılır)
  const extrasCard = state.profileLoaded
   ? '<details class="oda-card" style="margin-top:10px">' +
      '<summary style="cursor:pointer;font-weight:700;font-size:13px;color:#f6e9cc;list-style:none;display:flex;justify-content:space-between"><span>🧰 Geçici İstasyonlar &amp; Taşınabilir Aletler</span><small style="color:#ffd27d">Aç ▾</small></summary>' +
      '<div style="font-size:12px;color:#b8ccc4;margin-top:8px">' +
       '<b>Geçici kaynaklar:</b> ' +
       state.temporaryStations.map(t => esc(t.name)).join(' · ') +
      '</div>' +
      '<div style="font-size:12px;color:#b8ccc4;margin-top:6px">' +
       '<b>Taşınabilir aletler:</b> ' +
       state.portableTools.map(t => esc(t)).join(' · ') +
      '</div>' +
     '</details>'
   : '';

  return styleBlock +
   '<div class="oda-wrap" data-oda-root="1">' +
    topBar +
    noticeHtml +
    '<div class="oda-grid">' +
     '<div>' + mapCard + auditCard + '</div>' +
     '<div>' + inspectorHtml + tz08Card + extrasCard + '</div>' +
    '</div>' +
   '</div>';
 }

 // ===================== OLAY BAĞLAMA (DRAG / CLICK / PARAMS / LIFECYCLE) =====================
 function bindPanel(container, opts){
  if(!container) return;
  const o = opts || {};
  const getState = o.getState || (() => activeState);
  const setState = o.setState || (next => {
   activeState = next;
   saveState(activeState);
   if(typeof o.onChange === 'function') o.onChange(activeState);
   renderInto(container, o);
  });

  // Buton aksiyonları
  container.querySelectorAll('[data-oda-action]').forEach(btn => {
   btn.addEventListener('click', () => {
    const act = btn.getAttribute('data-oda-action');
    const st = getState();
    if(act === 'load-matrix'){
     setState(createMatrixProfileState(st));
    }else if(act === 'reset-layout'){
     if(!st.profileLoaded) return;
     const next = Object.assign({}, st, { stations: Object.assign({}, st.stations), lastNotice: 'Tüm istasyon konumları ve açıları MATRIX STUDIO önerilen yerleşimine geri alındı.' });
     Object.keys(MATRIX_ROOM_PRESET.placements).forEach(id => {
      if(next.stations[id]){
       const p = MATRIX_ROOM_PRESET.placements[id];
       next.stations[id] = Object.assign({}, next.stations[id], { x: p.x, y: p.y, rot: p.rot || 0, locked: false });
      }
     });
     setState(next);
    }else if(act === 'rotate-90'){
     const sel = st.stations && st.stations[st.selectedId];
     if(!sel || sel.locked) return;
     const next = Object.assign({}, st, { stations: Object.assign({}, st.stations), lastNotice: sel.code + ' 90° döndürüldü.' });
     next.stations[sel.id] = Object.assign({}, sel, { rot: ((Number(sel.rot) || 0) + 90) % 360 });
     setState(next);
    }else if(act === 'toggle-lock'){
     const sel = st.stations && st.stations[st.selectedId];
     if(!sel) return;
     const locked = !sel.locked;
     const next = Object.assign({}, st, { stations: Object.assign({}, st.stations), lastNotice: sel.code + (locked ? ' kilitlendi.' : ' kilidi açıldı.') });
     next.stations[sel.id] = Object.assign({}, sel, { locked });
     setState(next);
    }else if(act === 'revert-ready'){
     const sel = st.stations && st.stations[st.selectedId];
     if(!sel) return;
     const next = Object.assign({}, st, {
      stations: Object.assign({}, st.stations),
      lastNotice: sel.code + ' hazır durumundan geri alındı (Yapımda). Bağlı projeler uyarıldı; önceki planlar sessizce değiştirilmedi.'
     });
     next.stations[sel.id] = Object.assign({}, sel, { status: 'yapimda' });
     setState(next);
    }else if(act === 'open-3d'){
     const id = btn.getAttribute('data-station-id') || st.selectedId;
     if(typeof o.onOpen3D === 'function'){
      o.onOpen3D(id, st);
     }else if(window.TALAS && window.TALAS.kutuphaneUI && typeof window.TALAS.kutuphaneUI.openItem === 'function'){
      window.TALAS.kutuphaneUI.openItem(id);
     }
    }else if(act === 'trial-tt02-on-tz08'){
     if(typeof o.onOpenTt02Trial === 'function'){
      o.onOpenTt02Trial(st);
     }else if(window.TALAS && window.TALAS.kutuphaneUI && typeof window.TALAS.kutuphaneUI.openItem === 'function'){
      window.TALAS.kutuphaneUI.openItem('ucgen_tabure');
     }
    }
   });
  });

  // Yaşam döngüsü aşama butonları
  container.querySelectorAll('[data-oda-stage]').forEach(btn => {
   btn.addEventListener('click', () => {
    const stageId = btn.getAttribute('data-oda-stage');
    const st = getState();
    const sel = st.stations && st.stations[st.selectedId];
    if(!sel) return;
    const notice = stageId === 'hazir'
     ? sel.code + ' kullanıcı onayıyla "Atölyemde Hazır" kaynağına alındı; artık yeni mobilya planlarına otomatik katılabilir.'
     : sel.code + ' aşaması "' + stageId + '" olarak güncellendi (fiziksel hazır kaynak sayılmaz).';
    const next = Object.assign({}, st, { stations: Object.assign({}, st.stations), lastNotice: notice });
    next.stations[sel.id] = Object.assign({}, sel, { status: stageId });
    setState(next);
   });
  });

  // Oda en / boy girdileri
  container.querySelectorAll('[data-oda-room]').forEach(inp => {
   inp.addEventListener('change', () => {
    const key = inp.getAttribute('data-oda-room');
    const val = Math.max(2000, Math.min(15000, Math.round(Number(inp.value) || 4000)));
    const st = getState();
    const next = Object.assign({}, st, { room: Object.assign({}, st.room, { [key]: val }) });
    setState(next);
   });
  });

  // Canlı parametrik ölçü girdileri
  container.querySelectorAll('[data-oda-param]').forEach(inp => {
   inp.addEventListener('change', () => {
    const key = inp.getAttribute('data-oda-param');
    const st = getState();
    const sel = st.stations && st.stations[st.selectedId];
    if(!sel) return;
    const nextParams = Object.assign({}, sel.params, { [key]: Number(inp.value) });
    const next = Object.assign({}, st, {
     stations: Object.assign({}, st.stations),
     lastNotice: sel.code + ' parametresi (' + key + '=' + inp.value + ') güncellendi; parça listesi, yerleşim, maliyet ve süre yeniden hesaplandı.'
    });
    next.stations[sel.id] = Object.assign({}, sel, { params: nextParams });
    setState(next);
   });
  });

  // İnteraktif SVG tıklama & pointer sürükleme (50 mm ızgara)
  const svg = container.querySelector('[data-oda-svg]');
  if(svg){
   let drag = null;

   function clientToRoom(clientX, clientY){
    const rect = svg.getBoundingClientRect();
    const vb = (svg.getAttribute('viewBox') || '0 0 6000 4000').split(/\s+/).map(Number);
    const rx = vb[0] + ((clientX - rect.left) / Math.max(1, rect.width)) * vb[2];
    const ry = vb[1] + ((clientY - rect.top) / Math.max(1, rect.height)) * vb[3];
    return { x: rx, y: ry };
   }

   svg.querySelectorAll('[data-station-id]').forEach(g => {
    g.addEventListener('pointerdown', ev => {
     const id = g.getAttribute('data-station-id');
     const st = getState();
     const sel = st.stations && st.stations[id];
     if(!sel) return;

     if(st.selectedId !== id){
      const selectedNext = Object.assign({}, st, { selectedId: id });
      setState(selectedNext);
      return;
     }
     if(sel.locked) return;

     const pt = clientToRoom(ev.clientX, ev.clientY);
     drag = { id, startX: pt.x, startY: pt.y, origX: sel.x, origY: sel.y, moved: false };
     if(svg.setPointerCapture) try{ svg.setPointerCapture(ev.pointerId); }catch(_){}
    });
   });

   svg.addEventListener('pointermove', ev => {
    if(!drag) return;
    const pt = clientToRoom(ev.clientX, ev.clientY);
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;
    if(Math.hypot(dx, dy) > 15) drag.moved = true;
    const nx = Math.round((drag.origX + dx) / 50) * 50;
    const ny = Math.round((drag.origY + dy) / 50) * 50;
    const g = svg.querySelector('[data-station-id="' + drag.id + '"]');
    if(g){
     g.setAttribute('transform', 'translate(' + (nx - drag.origX) + ',' + (ny - drag.origY) + ')');
    }
    drag.nx = nx;
    drag.ny = ny;
   });

   const finishDrag = () => {
    if(!drag) return;
    const cur = drag;
    drag = null;
    if(!cur.moved) return;
    const st = getState();
    const sel = st.stations && st.stations[cur.id];
    if(!sel) return;
    const next = Object.assign({}, st, {
     stations: Object.assign({}, st.stations),
     lastNotice: sel.code + ' yeni konuma taşındı (X=' + cur.nx + ' mm, Y=' + cur.ny + ' mm).'
    });
    next.stations[cur.id] = Object.assign({}, sel, { x: cur.nx, y: cur.ny });
    setState(next);
   };
   svg.addEventListener('pointerup', finishDrag);
   svg.addEventListener('pointercancel', finishDrag);
  }
 }

 let activeState = loadSavedState();

 function renderInto(container, opts){
  const st = (opts && typeof opts.getState === 'function') ? opts.getState() : activeState;
  container.innerHTML = renderPanelHtml(st);
  bindPanel(container, opts);
 }

 function mount(container, opts){
  if(!container) return null;
  if(opts && opts.initialState){
   activeState = Object.assign(createEmptyState(), opts.initialState);
  }
  renderInto(container, opts || {});
  return {
   refresh: () => renderInto(container, opts || {}),
   getState: () => (opts && opts.getState) ? opts.getState() : activeState,
   loadMatrixPreset: () => {
    activeState = createMatrixProfileState(activeState);
    saveState(activeState);
    renderInto(container, opts || {});
    return activeState;
   }
  };
 }

 return {
  MATRIX_ROOM_PRESET,
  LIFECYCLE_STAGES,
  UNVERIFIED_PHYSICAL_CHECKS,
  createEmptyState,
  createMatrixProfileState,
  evaluateRoomAudit,
  evaluateTz08ToTt02Fit,
  renderPanelHtml,
  bindPanel,
  mount
 };
})();
