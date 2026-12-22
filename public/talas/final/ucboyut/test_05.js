window.TALAS = window.TALAS || {};
window.TALAS.final = window.TALAS.final || {};
window.TALAS.final.tests = window.TALAS.final.tests || {};

// TALAŞ Final · Paket 05 Doğrulama Test Paketi (3D Tasarım ve Dijital Montaj)
window.TALAS.final.tests.p05 = function(opts){
 const S = window.TALAS.final.sozlesme;
 const O = window.TALAS.final.ornekler;
 const G = window.TALAS.final.geometri;
 const U = window.TALAS.final.ucboyut;

 const results = [];
 const errors = [];

 function assert(cond, label){
  if(cond){
   results.push('✓ ' + label);
  }else{
   errors.push('✗ ' + label);
  }
 }

 // WebGL sahne taklidi (sahne3d.js API uyumlu casus nesne)
 function createMockWebGLScene(){
  const spy = {
   boxes: [],
   cyls: [],
   lines: [],
   dimArrows: [],
   draggables: [],
   callouts: [],
   focusCalls: [],
   modeCalls: [],
   clearCount: 0,
   renderCount: 0,
   disposed: false
  };
  const api = {
   ready: true,
   webgl: true,
   stage: { isMockStage: true },
   mats: { birch: {}, oak: {}, pine: {}, dark: {}, ghost: {}, datum: {}, warn: {}, bad: {}, steel: {}, ghostTarget: {} },
   clearStage(){
    spy.clearCount++;
    spy.boxes.length = 0;
    spy.cyls.length = 0;
    spy.lines.length = 0;
    spy.dimArrows.length = 0;
    spy.draggables.length = 0;
   },
   box(x, y, z, w, h, d, mat, parent){
    const m = {
     position: { x, y, z },
     size: { w, h, d },
     mat,
     parent,
     rotation: { x: 0, y: 0, z: 0, set(rx, ry, rz){ this.x = rx; this.y = ry; this.z = rz; } },
     userData: {}
    };
    spy.boxes.push(m);
    return m;
   },
   cyl(x, y, z, rt, rb, h, mat, parent){
    const c = { x, y, z, rt, rb, h, mat, parent };
    spy.cyls.push(c);
    return c;
   },
   line(p1, p2, color, parent){
    const l = { p1, p2, color, parent };
    spy.lines.push(l);
    return l;
   },
   dimArrow(p1, p2, color, parent){
    const da = { p1, p2, color, parent };
    spy.dimArrows.push(da);
    return da;
   },
   makeDraggable(obj, cfg){ spy.draggables.push({ obj, cfg }); },
   setCallouts(list){ spy.callouts = Array.isArray(list) ? list.slice() : []; },
   getCallouts(){ return spy.callouts.slice(); },
   setMode(m){ spy.modeCalls.push(m); },
   focus(cfg){ spy.focusCalls.push(Object.assign({}, cfg)); },
   render(){ spy.renderCount++; },
   dispose(){ spy.disposed = true; },
   _spy: spy
  };
  return api;
 }

 function buildTemplateSample(tpl){
  if(tpl === 'tezgah' && O && typeof O.createAtolyemiKuruyorumTezgah === 'function'){
   return O.createAtolyemiKuruyorumTezgah({ isTrial: true });
  }
  if(tpl === 'raf' && O && typeof O.createOrnekARaf === 'function'){
   return O.createOrnekARaf({ isTrial: true });
  }
  if(G && typeof G.createTemplateProject === 'function'){
   return G.createTemplateProject(tpl, { isTrial: true });
  }
  // geometri yuklu degilse bile bagimsiz fallback ornek uretici
  if(tpl === 'kutu'){
   return S.createProject({
    id: 'test-kutu', title: 'Kavelalı Kutu', templateId: 'kutu', isTrial: true,
    measurements: {
     dis_en: S.createMeasurement({ id: 'dis_en', valueMm: 260, source: 'kullanici' }),
     derinlik: S.createMeasurement({ id: 'derinlik', valueMm: 160, source: 'kullanici' }),
     dis_boy: S.createMeasurement({ id: 'dis_boy', valueMm: 120, source: 'kullanici' }),
     t: S.createMeasurement({ id: 't', valueMm: 18, source: 'kullanici' })
    },
    parts: [
     S.createPart({ id: 'P01', name: 'Ön/Arka Duvar', quantity: 2, material: 'kayin_masif', netSizeMm: { length: 260, width: 120, thickness: 18 } }),
     S.createPart({ id: 'P02', name: 'İç Yan Duvar', quantity: 2, material: 'kayin_masif', netSizeMm: { length: 124, width: 120, thickness: 18 } }),
     S.createPart({ id: 'P03', name: 'Alt Taban', quantity: 1, material: 'hus_kontrplak', netSizeMm: { length: 224, width: 124, thickness: 6 } })
    ]
   });
  }
  if(tpl === 'cerceve'){
   return S.createProject({
    id: 'test-cerceve', title: 'Resim Çerçevesi', templateId: 'cerceve', isTrial: true,
    measurements: {
     w: S.createMeasurement({ id: 'w', valueMm: 400, source: 'kullanici' }),
     h: S.createMeasurement({ id: 'h', valueMm: 300, source: 'kullanici' }),
     t: S.createMeasurement({ id: 't', valueMm: 25, source: 'kullanici' }),
     kalinlik: S.createMeasurement({ id: 'kalinlik', valueMm: 18, source: 'kullanici' })
    },
    parts: [
     S.createPart({ id: 'P01', name: 'Yatay Çıta', quantity: 2, material: 'mese_masif', netSizeMm: { length: 400, width: 25, thickness: 18 }, angleLeftDeg: 45, angleRightDeg: 45 }),
     S.createPart({ id: 'P02', name: 'Dikey Çıta', quantity: 2, material: 'mese_masif', netSizeMm: { length: 300, width: 25, thickness: 18 }, angleLeftDeg: 45, angleRightDeg: 45 })
    ]
   });
  }
  if(tpl === 'cekmece'){
   return S.createProject({
    id: 'test-cekmece', title: 'Çekmece Kutusu', templateId: 'cekmece', isTrial: true,
    measurements: {
     w: S.createMeasurement({ id: 'w', valueMm: 615, source: 'kullanici' }),
     r: S.createMeasurement({ id: 'r', valueMm: 12.5, source: 'kullanici' }),
     t: S.createMeasurement({ id: 't', valueMm: 18, source: 'kullanici' }),
     derinlik: S.createMeasurement({ id: 'derinlik', valueMm: 450, source: 'kullanici' }),
     yukseklik: S.createMeasurement({ id: 'yukseklik', valueMm: 140, source: 'kullanici' }),
     boxW: S.createMeasurement({ id: 'boxW', valueMm: 590, source: 'hesap' }),
     frontW: S.createMeasurement({ id: 'frontW', valueMm: 554, source: 'hesap' })
    },
    parts: [
     S.createPart({ id: 'P01', name: 'Yan Panel', quantity: 2, material: 'hus_kontrplak', netSizeMm: { length: 450, width: 140, thickness: 18 } }),
     S.createPart({ id: 'P02', name: 'Ön/Arka Ara Parça', quantity: 2, material: 'hus_kontrplak', netSizeMm: { length: 554, width: 140, thickness: 18 } }),
     S.createPart({ id: 'P03', name: 'Alt Taban', quantity: 1, material: 'hus_kontrplak', netSizeMm: { length: 590, width: 450, thickness: 6 } })
    ]
   });
  }
  return S.createProject({
   id: 'test-masa', title: 'Çalışma Masası', templateId: 'masa', isTrial: true,
   measurements: {
    w: S.createMeasurement({ id: 'w', valueMm: 1420, source: 'kullanici' }),
    d: S.createMeasurement({ id: 'd', valueMm: 735, source: 'kullanici' }),
    h: S.createMeasurement({ id: 'h', valueMm: 762, source: 'kullanici' }),
    t: S.createMeasurement({ id: 't', valueMm: 32, source: 'kullanici' }),
    b: S.createMeasurement({ id: 'b', valueMm: 65, source: 'kullanici' }),
    e: S.createMeasurement({ id: 'e', valueMm: 45, source: 'kullanici' }),
    legLen: S.createMeasurement({ id: 'legLen', valueMm: 730, source: 'hesap' }),
    longRail: S.createMeasurement({ id: 'longRail', valueMm: 1200, source: 'hesap' }),
    shortRail: S.createMeasurement({ id: 'shortRail', valueMm: 515, source: 'hesap' })
   },
   parts: [
    S.createPart({ id: 'P01', name: 'Masa Tablası', quantity: 1, material: 'mese_masif', netSizeMm: { length: 1420, width: 735, thickness: 32 } }),
    S.createPart({ id: 'A01', name: 'Ayak', quantity: 4, material: 'mese_masif', netSizeMm: { length: 730, width: 65, thickness: 65 } }),
    S.createPart({ id: 'K01', name: 'Uzun Kayıt', quantity: 2, material: 'mese_masif', netSizeMm: { length: 1200, width: 90, thickness: 18 } }),
    S.createPart({ id: 'K02', name: 'Kısa Kayıt', quantity: 2, material: 'mese_masif', netSizeMm: { length: 515, width: 90, thickness: 18 } })
   ]
  });
 }

 try{
  assert(!!S && !!U, 'sozlesme ve ucboyut modülleri window.TALAS.final altında yüklü');
  assert(Array.isArray(U.TEMPLATES) && U.TEMPLATES.length === 6, '6 ürün şablonu kayıtlı (raf, kutu, cerceve, cekmece, masa, tezgah)');

  // =========================================================================
  // 1. TÜM 6 MODELİN 3D DİJİTAL MONTAJ KURULUMU + WEBGL & YEDEK MOD GÜVENLİĞİ
  // =========================================================================
  const expectedMinNodes = { raf: 5, kutu: 5, cerceve: 4, cekmece: 5, masa: 9, tezgah: 15 };
  U.TEMPLATES.forEach(tpl => {
   const proj = buildTemplateSample(tpl);

   // WebGL mock sahne testi
   const mockScene = createMockWebGLScene();
   const ctrlWgl = U.createController(mockScene, proj, { disposeScene: true });
   const renderWgl = ctrlWgl.getLastRender();
   const col = ctrlWgl.checkCollisions();
   assert(
    renderWgl && renderWgl.ok === true && renderWgl.mode === 'webgl' && renderWgl.renderedParts.length >= expectedMinNodes[tpl] && mockScene._spy.boxes.length >= expectedMinNodes[tpl],
    tpl + ': WebGL dijital montaj sahnesi kuruldu (' + renderWgl.renderedParts.length + ' parça)'
   );
   assert(
    col.hasCollision === false && col.method === 'matematiksel_aabb' && col.visualOnly === false,
    tpl + ': geçerli kurulumda matematiksel AABB çakışması yok'
   );
   ctrlWgl.dispose();

   // Düşük donanım / WebGL yok yedek mod testi (null sceneApi)
   const ctrlFb = U.createController(null, proj);
   const renderFb = ctrlFb.renderScene();
   assert(
    renderFb && renderFb.ok === true && renderFb.mode === 'fallback' && renderFb.renderedParts.length >= expectedMinNodes[tpl],
    tpl + ': düşük donanım / WebGL yok yedek modda hatasız çalıştı'
   );
   ctrlFb.dispose();
  });

  // Ölçeksiz fotoğraf (Örnek B) güvenli yedek sahne testi (hata fırlatmamalı)
  if(O && typeof O.createOrnekBKitaplikFoto === 'function'){
   const fotoProj = O.createOrnekBKitaplikFoto({ isTrial: true });
   const ctrlFoto = U.createController(null, fotoProj);
   const rf = ctrlFoto.renderScene();
   assert(rf && rf.ok === true && rf.renderedParts.every(p => p.representative === true), 'Örnek B ölçeksiz fotoğraf: hatasız yedek sahne ve temsili (representative) işaretleme');
   ctrlFoto.dispose();
  }

  // =========================================================================
  // 2. PARÇA ETKİLEŞİMLERİ: SEÇ, İZOLE ET, TAŞI, DÖNDÜR, UNDO, RESET, PATLAT, ADIM, REF YÜZ, ÖLÇÜ ÇİZGİSİ
  // =========================================================================
  const tezgahProj = buildTemplateSample('tezgah');
  const mockInteractive = createMockWebGLScene();
  const ctrl = U.createController(mockInteractive, tezgahProj);

  // Seçim
  const sel = ctrl.selectPart('P02#1');
  assert(sel.ok === true && ctrl.getState().selectedPartId === 'P02#1', 'selectPart: P02#1 (Alt Alet Rafı) seçildi');

  // İzolasyon (dim) ve geri alma (null)
  const iso = ctrl.isolatePart('A01');
  assert(iso.ok === true && iso.visibleIds.length === 4 && iso.dimmedIds.length === 11, 'isolatePart: A01 (4 ayak) izole edildi, diğer 11 parça soluklaştırıldı');
  const isoClear = ctrl.isolatePart(null);
  assert(isoClear.ok === true && isoClear.dimmedIds.length === 0 && isoClear.visibleIds.length === 15, 'isolatePart(null): tüm 15 parça normal görünüme döndü');

  // Taşıma + Döndürme + Undo yığını
  const beforePos = ctrl.getPartState('P02#1').effectivePos;
  const mv = ctrl.movePart('P02#1', 35, 15, -20);
  const afterMv = ctrl.getPartState('P02#1').effectivePos;
  assert(
   mv.ok === true && mv.undoDepth === 1 &&
   afterMv.x === Number((beforePos.x + 35).toFixed(2)) &&
   afterMv.y === Number((beforePos.y + 15).toFixed(2)) &&
   afterMv.z === Number((beforePos.z - 20).toFixed(2)),
   'movePart: P02#1 (35, 15, -20) mm taşındı ve undo yığını arttı'
  );

  const rot = ctrl.rotatePart('P02#1', 0, 45, 0);
  assert(rot.ok === true && rot.undoDepth === 2 && ctrl.getPartState('P02#1').effectiveRot.ry === 45, 'rotatePart: P02#1 Y ekseninde 45° döndürüldü');

  const u1 = ctrl.undo();
  assert(u1.ok === true && u1.undone === true && u1.action === 'rotate' && ctrl.getPartState('P02#1').effectiveRot.ry === 0 && u1.undoDepth === 1, 'undo #1: son döndürme geri alındı');

  const u2 = ctrl.undo();
  const afterUndoPos = ctrl.getPartState('P02#1').effectivePos;
  assert(u2.ok === true && u2.undone === true && u2.action === 'move' && afterUndoPos.x === beforePos.x && afterUndoPos.y === beforePos.y && u2.undoDepth === 0, 'undo #2: taşıma geri alındı ve başlangıç konumuna dönüldü');

  const uEmpty = ctrl.undo();
  assert(uEmpty.ok === false && uEmpty.undone === false && uEmpty.undoDepth === 0, 'undo (boş yığın): güvenli şekilde undone=false döndü');

  // Patlatma (exploded view 0..1)
  const p01BeforeEx = ctrl.getPartState('P01#2').effectivePos.y;
  const exRes = ctrl.setExploded(0.75);
  const p01AfterEx = ctrl.getPartState('P01#2').effectivePos.y;
  assert(exRes.ok === true && exRes.exploded === 0.75 && p01AfterEx > p01BeforeEx + 100, 'setExploded(0.75): üst tabla patlatma yönünde yumuşakça ayrıldı');

  // Montaj adımı (setAssemblyStep / stepForward / stepBack)
  const s0 = ctrl.setAssemblyStep(0);
  assert(s0.ok === true && s0.step === 0 && s0.visibleCount === 1, 'setAssemblyStep(0): yalnızca ilk montaj parçası görünür');
  const sf = ctrl.stepForward();
  assert(sf.ok === true && sf.step === 1 && sf.visibleCount === 2, 'stepForward: 2. montaj adımına geçildi (2 parça görünür)');
  const sb = ctrl.stepBack();
  assert(sb.ok === true && sb.step === 0 && sb.visibleCount === 1, 'stepBack: 1. montaj adımına geri dönüldü');

  // Referans yüz vurgulama (localFaces.refFace) ve ölçü çizgileri
  ctrl.setAssemblyStep(14);
  const rfOn = ctrl.toggleReferenceFace(true);
  assert(rfOn.ok === true && rfOn.referenceFace === true && rfOn.highlightedFaces.length === 15 && rfOn.highlightedFaces.every(f => !!f.refFace), 'toggleReferenceFace(true): tüm parçaların localFaces.refFace yüzleri vurgulandı');
  const dlOn = ctrl.toggleDimensionLines(true);
  assert(dlOn.ok === true && dlOn.dimensionLines === true && dlOn.count >= 3 && mockInteractive._spy.dimArrows.length >= 3, 'toggleDimensionLines(true): 3D ölçü çizgileri ve okları çizildi');

  // Reset
  ctrl.movePart('P02#1', 100, 0, 0);
  ctrl.isolatePart('P01');
  const rst = ctrl.reset();
  assert(
   rst.ok === true &&
   rst.state.exploded === 0 &&
   rst.state.isolatedPartId === null &&
   rst.state.selectedPartId === null &&
   rst.state.undoDepth === 0 &&
   ctrl.getPartState('P02#1').userOffset.x === 0,
   'reset(): tüm taşıma/döndürme, patlatma, izolasyon ve undo yığını temizlendi'
  );

  // Kamera önayarları + mobil/dokunmatik viewport güvenliği
  ['on', 'arka', 'ust', 'yakin_bosluk', 'izometrik'].forEach(preset => {
   const camR = ctrl.setCameraPreset(preset);
   assert(camR.ok === true && camR.preset === preset && ctrl.getState().cameraPreset === preset, 'setCameraPreset("' + preset + '"): uygulandı');
  });
  const mobSafe = ctrl.getViewportSafety({ width: 390, height: 844, isTouch: true, devicePixelRatio: 3 });
  assert(mobSafe.isMobile === true && mobSafe.isTouch === true && mobSafe.minHitTargetPx >= 44 && mobSafe.pixelRatioCap <= 1.5 && mobSafe.cameraDistMultiplier > 1, 'getViewportSafety: mobil/dokunmatik ekran güvenli dokunma hedefi ve kamera çarpanı hesaplandı');

  ctrl.dispose();

  // =========================================================================
  // 3. ÖZEL 18 -> 16 MM RAF BOŞLUK YAKIN ÇEKİM HESABI (+4 MM EKSTRA BOŞLUK!)
  // =========================================================================
  const rafGapProj = buildTemplateSample('raf');
  S.updateMeasurement(rafGapProj, 'yan_kalinlik', 16, 'kullanici');
  if(G && typeof G.solve === 'function'){
   G.solve(rafGapProj);
  }
  const gapDirect = U.inspectThicknessChangeGap(rafGapProj, 762);
  assert(
   gapDirect.innerOpening === 768 &&
   gapDirect.newShelf === 766 &&
   gapDirect.oldShelf === 762 &&
   gapDirect.extraGapMm === 4 &&
   gapDirect.extraGapPerSideMm === 2 &&
   gapDirect.totalGapWithOldShelfMm === 6 &&
   gapDirect.totalGapPerSideMm === 3,
   '18 → 16 mm raf boşluk hesabı: innerOpening=768, newShelf=766, oldShelf=762, extraGapMm=+4 mm (her yanda +2 mm)'
  );

  const mockGapScene = createMockWebGLScene();
  const ctrlGap = U.createController(mockGapScene, rafGapProj);
  const gapCtrlRes = ctrlGap.inspectThicknessChangeGap(762);
  assert(
   gapCtrlRes.extraGapMm === 4 &&
   ctrlGap.getState().cameraPreset === 'yakin_bosluk' &&
   mockGapScene._spy.callouts.some(c => /\+4 mm/i.test(c.title)) &&
   mockGapScene._spy.boxes.some(b => b.mat === 'bad'),
   'inspectThicknessChangeGap (kontrolcü): yakin_bosluk kamerasına odaklandı, 3D boşluk bloğu ve +4 mm etiketleri eklendi'
  );
  ctrlGap.dispose();

  // =========================================================================
  // 4. VERİ GÜDÜMLÜ DONANIM İŞARETLERİ (SIFIR UYDURMA + TEMSİLİ ETİKETLEME)
  // =========================================================================
  const bareProj = S.createProject({
   id: 'test-bare-hw',
   title: 'Donanımsız Raf',
   templateId: 'raf',
   isTrial: true,
   measurements: {
    dis_en: S.createMeasurement({ id: 'dis_en', valueMm: 800, source: 'kullanici' }),
    dis_boy: S.createMeasurement({ id: 'dis_boy', valueMm: 900, source: 'kullanici' }),
    derinlik: S.createMeasurement({ id: 'derinlik', valueMm: 280, source: 'kullanici' }),
    yan_kalinlik: S.createMeasurement({ id: 'yan_kalinlik', valueMm: 18, source: 'kullanici' })
   },
   parts: [
    S.createPart({ id: 'P01', name: 'Yan Panel', quantity: 2, material: 'mdf_lam', netSizeMm: { length: 900, width: 280, thickness: 18 }, holes: [] }),
    S.createPart({ id: 'P02', name: 'Ara Raf', quantity: 2, material: 'mdf_lam', netSizeMm: { length: 762, width: 278, thickness: 18 }, holes: [] })
   ],
   joints: [],
   tools: ['metre', 'gonye', 'el_testere'] // Genel el aletleri donanim sayilmaz!
  });
  const emptyHw = U.buildHardwareMarkers(bareProj);
  assert(Array.isArray(emptyHw) && emptyHw.length === 0, 'Veri güdümlü donanım: joints/holes/donanım boşken SIFIR uydurma donanım üretildi');

  // Doğrulanmamış + Doğrulanmış donanım testi
  const mixedHwProj = S.createProject({
   id: 'test-mixed-hw',
   title: 'Karma Donanım Testi',
   templateId: 'cekmece',
   isTrial: true,
   measurements: {
    w: S.createMeasurement({ id: 'w', valueMm: 615, source: 'kullanici' }),
    r: S.createMeasurement({ id: 'r', valueMm: 12.5, source: 'kullanici' }),
    t: S.createMeasurement({ id: 't', valueMm: 18, source: 'kullanici' }),
    derinlik: S.createMeasurement({ id: 'derinlik', valueMm: 450, source: 'kullanici' }),
    yukseklik: S.createMeasurement({ id: 'yukseklik', valueMm: 140, source: 'kullanici' })
   },
   parts: [
    S.createPart({
     id: 'P01', name: 'Yan Panel', quantity: 2, material: 'hus_kontrplak',
     netSizeMm: { length: 450, width: 140, thickness: 18 },
     holes: [{ id: 'h-1', face: 'ic', depth: 12, diameter: 8, verified: false }]
    })
   ],
   joints: [
    { id: 'j-unv', type: 'kavela', parts: ['P01'], verified: false },
    { id: 'j-ver', type: 'ray_ve_kutu', parts: ['P01'], verified: true }
   ],
   tools: [
    { id: 'hw-hinge', category: 'donanim', type: 'mentese', name: 'Tas menteşe', verified: false }
   ]
  });
  const mixedHw = U.buildHardwareMarkers(mixedHwProj);
  const unverifiedItems = mixedHw.filter(m => m.representative === true);
  const verifiedItems = mixedHw.filter(m => m.verified === true);
  assert(mixedHw.length === 4, 'Veri güdümlü donanım: 2 joint + 1 hole + 1 donanım tool = tam 4 işaret üretildi');
  assert(
   unverifiedItems.length === 3 && unverifiedItems.every(m => m.label === 'Temsili donanım — doğrulanmamış'),
   'Doğrulanmamış donanımlar "Temsili donanım — doğrulanmamış" ve representative:true ile damgalandı'
  );
  assert(verifiedItems.length === 1 && verifiedItems[0].representative === false, 'Doğrulanmış ray donanımı verified:true ve representative:false olarak işaretlendi');

  // =========================================================================
  // 5. GÖRSEL HATA AÇIKLAMALARI (delik_hiza, kesim_tarafi, kuru_prova, aciklik_hatasi)
  // =========================================================================
  const errReport = U.explainVisualErrors(rafGapProj);
  const requiredCodes = ['delik_hiza', 'kesim_tarafi', 'kuru_prova', 'aciklik_hatasi'];
  assert(
   errReport.ok === true &&
   requiredCodes.every(c => errReport.byCode[c] && errReport.byCode[c].title && errReport.byCode[c].summary && errReport.byCode[c].callout && Array.isArray(errReport.byCode[c].anchorMm)),
   'explainVisualErrors: 4 hata kodu (delik_hiza, kesim_tarafi, kuru_prova, aciklik_hatasi) Türkçe açıklama ve 3D etiket çapasıyla hazır'
  );
  assert(errReport.byCode.aciklik_hatasi.detected === true, 'explainVisualErrors: 18 → 16 mm raf üzerinde aciklik_hatasi otomatik tespit edildi');

  // =========================================================================
  // 6. MATEMATİKSEL AABB ÇARPIŞMA DENETİMİ (GÖRSELDEN AYRI) + DISPOSE BELLEK TEMİZLİĞİ
  // =========================================================================
  // A) Doğrudan raw parts[].netSizeMm + transform üzerinde çakışma (görsel sahne yok!)
  const rawOverlapProj = S.createProject({
   id: 'test-aabb-overlap',
   title: 'AABB Çakışma Testi',
   templateId: 'serbest',
   isTrial: true,
   measurements: {},
   parts: [
    S.createPart({ id: 'A', name: 'Parça A', quantity: 1, netSizeMm: { length: 200, width: 100, thickness: 20 }, transform: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } }),
    S.createPart({ id: 'B', name: 'Parça B', quantity: 1, netSizeMm: { length: 200, width: 100, thickness: 20 }, transform: { x: 50, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } })
   ]
  });
  const colOverlap = U.checkCollisions(rawOverlapProj);
  assert(
   colOverlap.hasCollision === true &&
   colOverlap.pairs.length === 1 &&
   colOverlap.method === 'matematiksel_aabb' &&
   colOverlap.visualOnly === false &&
   colOverlap.pairs[0].overlapMm.x === 150,
   'Matematiksel AABB: çakışan 2 parça görsel sahne olmadan yakalandı (overlap X = 150 mm, visualOnly=false)'
  );

  // B) Ayrık parçalar → çakışma yok
  rawOverlapProj.parts[1].transform.x = 250;
  const colSeparated = U.checkCollisions(rawOverlapProj);
  assert(colSeparated.hasCollision === false && colSeparated.pairs.length === 0 && colSeparated.method === 'matematiksel_aabb', 'Matematiksel AABB: ayrık parçalarda sıfır çakışma doğrulandı');

  // C) Yedek moddaki raf kontrolcüsünde rafı sağ yan panelin içine sürükleyince çakışma tespiti
  const rafMoveProj = buildTemplateSample('raf');
  const ctrlCol = U.createController(null, rafMoveProj);
  assert(ctrlCol.checkCollisions().hasCollision === false, 'Raf başlangıçta (WebGL yok yedek modda) çakışmasız');
  ctrlCol.movePart('P02#1', 25, 0, 0);
  const colAfterMove = ctrlCol.checkCollisions();
  assert(colAfterMove.hasCollision === true && colAfterMove.pairs.some(p => (p.partA === 'P01' && p.partB === 'P02') || (p.partA === 'P02' && p.partB === 'P01')), 'Raf P02#1 +25 mm kaydırılınca P01 yan panelle AABB çakışması tespit edildi');

  // D) dispose() bellek temizliği ve idempotent güvenlik
  const spyScene = createMockWebGLScene();
  const ctrlMem = U.createController(spyScene, buildTemplateSample('raf'), { disposeScene: true });
  ctrlMem.toggleDimensionLines(true);
  const d1 = ctrlMem.dispose();
  const d2 = ctrlMem.dispose();
  const afterDisposeRender = ctrlMem.renderScene();
  assert(
   d1.ok === true && d1.disposed === true && d1.stageCleared === true && d1.calloutsCleared === true && d1.sceneDisposed === true &&
   spyScene._spy.disposed === true && spyScene._spy.callouts.length === 0 &&
   ctrlMem.isDisposed() === true && d2.alreadyDisposed === true && afterDisposeRender.disposed === true,
   'dispose(): sahne temizlendi, etiketler boşaltıldı, kaynaklar serbest bırakıldı ve tekrar çağrı güvenli (idempotent)'
  );
  ctrlCol.dispose();

 }catch(err){
  errors.push('✗ Beklenmeyen çalışma hatası: ' + (err && err.message ? err.message : String(err)));
 }

 const passed = errors.length === 0;
 const report = {
  id: 'p05',
  name: 'Paket 05 · 3D Tasarım ve Dijital Montaj',
  ok: passed,
  passed,
  total: results.length + errors.length,
  passedCount: results.length,
  failedCount: errors.length,
  results,
  errors
 };

 if(!passed && opts && opts.throwOnFail){
  throw new Error('P05 TEST BAŞARISIZ:\n' + errors.join('\n'));
 }
 return report;
};
